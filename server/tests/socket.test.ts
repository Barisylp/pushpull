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

describe('Server HTTP and Socket.IO integration', () => {
  let closeServer: () => Promise<void>;
  let baseUrl: string;
  let appInstance: ReturnType<typeof createApp>['app'];
  const clients: TestClient[] = [];

  beforeEach(async () => {
    const created = createApp({ enableRateLimit: false });
    appInstance = created.app;

    await new Promise<void>((resolve) => {
      created.httpServer.listen(0, '127.0.0.1', () => resolve());
    });

    const address = created.httpServer.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${address.port}`;

    closeServer = async () => {
      for (const client of clients) {
        client.disconnect();
      }
      clients.length = 0;
      await new Promise<void>((resolve) => created.io.close(() => resolve()));
    };
  });

  afterEach(async () => {
    await closeServer();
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

  it('responds to /api/health and /api/network-info', async () => {
    const health = await request(appInstance).get('/api/health');
    expect(health.status).toBe(200);
    expect(health.body.status).toBe('ok');

    const net = await request(appInstance).get('/api/network-info');
    expect(net.status).toBe(200);
    expect(net.body).toHaveProperty('localIp');
    expect(net.body).toHaveProperty('publicUrl');
  });

  it('pairs two devices in a room and syncs text/links in real time', async () => {
    const laptop = await connectClient();
    const phone = await connectClient();

    const created = await new Promise<SocketAck<RoomSnapshot>>((resolve) => {
      laptop.emit('room:create', { nickname: 'Laptop', deviceType: 'desktop' }, resolve);
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const devicesUpdated = new Promise<{ devices: RoomSnapshot['devices'] }>((resolve) => {
      laptop.once('room:devices', resolve);
    });

    const joined = await new Promise<SocketAck<RoomSnapshot>>((resolve) => {
      phone.emit(
        'room:join',
        { code: created.data.code, nickname: 'Phone', deviceType: 'mobile' },
        resolve,
      );
    });
    expect(joined.ok).toBe(true);

    const updatedList = await devicesUpdated;
    expect(updatedList.devices.map((d) => d.nickname)).toEqual(['Laptop', 'Phone']);

    const receivedItem = new Promise<{ item: TransferItem }>((resolve) => {
      laptop.once('transfer:item', resolve);
    });

    const sent = await new Promise<SocketAck<{ item: TransferItem }>>((resolve) => {
      phone.emit('transfer:text', { content: 'Check https://pushpull.dev' }, resolve);
    });
    expect(sent.ok).toBe(true);

    const broadcast = await receivedItem;
    expect(broadcast.item.kind).toBe('text');
    if (broadcast.item.kind === 'text') {
      expect(broadcast.item.content).toBe('Check https://pushpull.dev');
      expect(broadcast.item.detectedUrls).toEqual(['https://pushpull.dev/']);
    }
  });
});
