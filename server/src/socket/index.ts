import type { Server, Socket } from 'socket.io';
import { z } from 'zod';
import {
  MAX_NICKNAME_LENGTH,
  MAX_TEXT_LENGTH,
  type ClientToServerEvents,
  type ServerToClientEvents,
} from '@pushpull/shared';
import type { RoomManager } from '../services/roomManager.js';
import { SocketRateLimiter } from './throttle.js';

const deviceTypeSchema = z.enum(['mobile', 'tablet', 'desktop', 'unknown']).optional();

const createRoomSchema = z.object({
  nickname: z.string().max(MAX_NICKNAME_LENGTH * 2).optional(),
  deviceType: deviceTypeSchema,
});

const joinRoomSchema = z.object({
  code: z.string().min(1).max(32),
  nickname: z.string().max(MAX_NICKNAME_LENGTH * 2).optional(),
  deviceType: deviceTypeSchema,
});

const renameSchema = z.object({
  nickname: z.string().min(1).max(MAX_NICKNAME_LENGTH * 2),
});

const sendTextSchema = z.object({
  content: z
    .string()
    .refine((v) => v.trim().length > 0, 'Message cannot be empty.')
    .refine((v) => v.length <= MAX_TEXT_LENGTH, `Message exceeds ${MAX_TEXT_LENGTH} characters.`),
});

export type TypedSocketServer = Server<ClientToServerEvents, ServerToClientEvents>;
type TypedSocket = Socket<ClientToServerEvents, ServerToClientEvents>;

export function registerSocketHandlers(
  io: TypedSocketServer,
  roomManager: RoomManager,
): void {
  const rateLimiter = new SocketRateLimiter(30, 10_000);

  io.on('connection', (socket: TypedSocket) => {
    const leaveCurrentRoom = () => {
      const left = roomManager.leaveRoom(socket.id);
      if (!left) return;

      socket.leave(left.roomCode);
      if (!left.roomEmptied) {
        io.to(left.roomCode).emit('room:devices', { devices: left.devices });
      }
    };

    socket.on('room:create', (payload, ack) => {
      if (typeof ack !== 'function') return;
      if (!rateLimiter.allow(socket.id)) {
        ack({ ok: false, code: 'RATE_LIMITED', error: 'Too many requests. Please slow down.' });
        return;
      }

      const parsed = createRoomSchema.safeParse(payload ?? {});
      if (!parsed.success) {
        ack({ ok: false, code: 'INVALID_PAYLOAD', error: 'Invalid room creation payload.' });
        return;
      }

      leaveCurrentRoom();
      const snapshot = roomManager.createRoom(socket.id, parsed.data);
      socket.join(snapshot.code);
      ack({ ok: true, data: snapshot });
    });

    socket.on('room:join', (payload, ack) => {
      if (typeof ack !== 'function') return;
      if (!rateLimiter.allow(socket.id)) {
        ack({ ok: false, code: 'RATE_LIMITED', error: 'Too many requests. Please slow down.' });
        return;
      }

      const parsed = joinRoomSchema.safeParse(payload);
      if (!parsed.success) {
        ack({ ok: false, code: 'INVALID_PAYLOAD', error: 'Invalid room join payload.' });
        return;
      }

      const previousRoom = roomManager.getRoomCodeForSocket(socket.id);
      const result = roomManager.joinRoom(socket.id, parsed.data.code, {
        nickname: parsed.data.nickname,
        deviceType: parsed.data.deviceType,
      });

      if (!result.ok) {
        ack({ ok: false, code: result.code, error: result.error });
        return;
      }

      if (previousRoom && previousRoom !== result.snapshot.code) {
        socket.leave(previousRoom);
      }

      socket.join(result.snapshot.code);
      ack({ ok: true, data: result.snapshot });
      socket.to(result.snapshot.code).emit('room:devices', { devices: result.devices });
    });

    socket.on('room:leave', () => {
      leaveCurrentRoom();
    });

    socket.on('device:rename', (payload, ack) => {
      if (typeof ack !== 'function') return;
      if (!rateLimiter.allow(socket.id)) {
        ack({ ok: false, code: 'RATE_LIMITED', error: 'Too many requests. Please slow down.' });
        return;
      }

      const parsed = renameSchema.safeParse(payload);
      if (!parsed.success) {
        ack({ ok: false, code: 'INVALID_PAYLOAD', error: 'Nickname must not be empty.' });
        return;
      }

      const updated = roomManager.renameDevice(socket.id, parsed.data.nickname);
      if (!updated) {
        ack({ ok: false, code: 'NOT_IN_ROOM', error: 'You must join a room first.' });
        return;
      }

      ack({ ok: true, data: { device: updated.device } });
      io.to(updated.roomCode).emit('room:devices', { devices: updated.devices });
    });

    socket.on('transfer:text', (payload, ack) => {
      if (typeof ack !== 'function') return;
      if (!rateLimiter.allow(socket.id)) {
        ack({ ok: false, code: 'RATE_LIMITED', error: 'Too many requests. Please slow down.' });
        return;
      }

      const parsed = sendTextSchema.safeParse(payload);
      if (!parsed.success) {
        ack({
          ok: false,
          code: 'INVALID_PAYLOAD',
          error: parsed.error.issues[0]?.message ?? 'Invalid message payload.',
        });
        return;
      }

      const created = roomManager.addTextItem(socket.id, parsed.data.content);
      if (!created) {
        ack({ ok: false, code: 'NOT_IN_ROOM', error: 'You must join a room before sending.' });
        return;
      }

      ack({ ok: true, data: { item: created.item } });
      io.to(created.roomCode).emit('transfer:item', { item: created.item });
    });

    socket.on('disconnect', () => {
      leaveCurrentRoom();
      rateLimiter.clear(socket.id);
    });
  });
}
