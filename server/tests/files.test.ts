import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { io as createClient, type Socket } from 'socket.io-client';
import type {
  ClientToServerEvents,
  RoomSnapshot,
  ServerToClientEvents,
  SocketAck,
  TransferItem,
} from '@pushpull/shared';
import { createApp } from '../src/app.js';

type TestClient = Socket<ServerToClientEvents, ClientToServerEvents>;

describe('File transfer API', () => {
  let uploadDir: string;
  let baseUrl: string;
  let appInstance: ReturnType<typeof createApp>['app'];
  let cleanup: () => Promise<void>;
  const clients: TestClient[] = [];

  beforeEach(async () => {
    uploadDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pushpull-test-'));
    const created = createApp({
      enableRateLimit: false,
      uploadDir,
      maxFileSizeBytes: 1024 * 64, // 64 KB limit for fast tests
    });
    appInstance = created.app;

    await new Promise<void>((resolve) => {
      created.httpServer.listen(0, '127.0.0.1', () => resolve());
    });
    const address = created.httpServer.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${address.port}`;

    cleanup = async () => {
      for (const client of clients) {
        client.disconnect();
      }
      clients.length = 0;
      await created.fileStore.dispose();
      await new Promise<void>((resolve) => created.io.close(() => resolve()));
      fs.rmSync(uploadDir, { recursive: true, force: true });
    };
  });

  afterEach(async () => {
    await cleanup();
  });

  function connectClient(): Promise<TestClient> {
    return new Promise((resolve, reject) => {
      const client: TestClient = createClient(baseUrl, {
        transports: ['websocket'],
      });
      clients.push(client);
      client.once('connect', () => resolve(client));
      client.once('connect_error', reject);
    });
  }

  it('rejects uploads without a valid room session token', async () => {
    const res = await request(appInstance)
      .post('/api/rooms/ABCDEFGH/files')
      .attach('file', Buffer.from('hello'), 'note.txt');

    expect(res.status).toBe(401);
  });

  it('uploads, broadcasts, downloads with safe headers, and cleans up on room empty', async () => {
    const sender = await connectClient();
    const receiver = await connectClient();

    const created = await new Promise<SocketAck<RoomSnapshot>>((resolve) => {
      sender.emit('room:create', { nickname: 'Desktop' }, resolve);
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const joined = await new Promise<SocketAck<RoomSnapshot>>((resolve) => {
      receiver.emit('room:join', { code: created.data.code, nickname: 'Phone' }, resolve);
    });
    expect(joined.ok).toBe(true);
    if (!joined.ok) return;

    const receivedEvent = new Promise<{ item: TransferItem }>((resolve) => {
      receiver.once('transfer:item', resolve);
    });

    const payload = Buffer.from('Hello PushPull file transfer!');
    const uploadRes = await request(appInstance)
      .post(`/api/rooms/${created.data.code}/files`)
      .set('x-session-token', created.data.sessionToken)
      .attach('file', payload, 'greeting.txt');

    expect(uploadRes.status).toBe(201);
    expect(uploadRes.body.item.fileName).toBe('greeting.txt');
    expect(uploadRes.body.item.fileSize).toBe(payload.length);

    const broadcast = await receivedEvent;
    expect(broadcast.item.kind).toBe('file');

    const downloadRes = await request(appInstance)
      .get(uploadRes.body.item.downloadUrl)
      .set('x-session-token', joined.data.sessionToken);

    expect(downloadRes.status).toBe(200);
    expect(downloadRes.headers['x-content-type-options']).toBe('nosniff');
    expect(downloadRes.headers['content-disposition']).toContain('attachment');
    expect(downloadRes.text).toBe('Hello PushPull file transfer!');

    // File should exist on disk before both devices leave.
    expect(fs.readdirSync(uploadDir).length).toBe(1);

    sender.disconnect();
    receiver.disconnect();

    // Give disconnect & async unlink a moment to settle.
    await new Promise((resolve) => setTimeout(resolve, 150));
    expect(fs.readdirSync(uploadDir).length).toBe(0);
  });

  it('rejects blocked executable file extensions and oversized uploads', async () => {
    const client = await connectClient();
    const created = await new Promise<SocketAck<RoomSnapshot>>((resolve) => {
      client.emit('room:create', { nickname: 'Desktop' }, resolve);
    });
    if (!created.ok) throw new Error('Failed to create room');

    const blockedRes = await request(appInstance)
      .post(`/api/rooms/${created.data.code}/files`)
      .set('x-session-token', created.data.sessionToken)
      .attach('file', Buffer.from('MZ...'), 'installer.exe');

    expect(blockedRes.status).toBe(400);

    const oversizedRes = await request(appInstance)
      .post(`/api/rooms/${created.data.code}/files`)
      .set('x-session-token', created.data.sessionToken)
      .attach('file', Buffer.alloc(1024 * 80, 1), 'too-large.bin');

    expect(oversizedRes.status).toBe(413);
  });
});
