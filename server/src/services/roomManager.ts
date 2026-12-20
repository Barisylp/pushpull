import crypto from 'node:crypto';
import {
  MAX_ROOM_DEVICES,
  MAX_ROOM_HISTORY,
  type Device,
  type DeviceType,
  type FileTransferItem,
  type RoomSnapshot,
  type TextTransferItem,
  type TransferItem,
} from '@pushpull/shared';
import {
  generateRoomCode,
  generateSessionToken,
  isValidRoomCode,
  normalizeRoomCode,
} from '../utils/roomCode.js';
import { extractSafeUrls, sanitizeNickname } from '../utils/sanitize.js';

interface InternalDevice extends Device {
  sessionToken: string;
}

interface InternalRoom {
  code: string;
  devices: Map<string, InternalDevice>;
  items: TransferItem[];
  createdAt: number;
}

export type JoinRoomResult =
  | { ok: true; snapshot: RoomSnapshot; devices: Device[] }
  | { ok: false; code: 'INVALID_CODE' | 'ROOM_NOT_FOUND' | 'ROOM_FULL'; error: string };

export class RoomManager {
  private readonly rooms = new Map<string, InternalRoom>();
  private readonly socketToRoom = new Map<string, string>();
  private readonly emptyListeners = new Set<(roomCode: string) => void>();

  onRoomEmpty(listener: (roomCode: string) => void): () => void {
    this.emptyListeners.add(listener);
    return () => this.emptyListeners.delete(listener);
  }

  private toPublicDevices(room: InternalRoom): Device[] {
    return Array.from(room.devices.values()).map(({ sessionToken: _token, ...device }) => device);
  }

  private generateUniqueCode(): string {
    for (let attempt = 0; attempt < 10; attempt++) {
      const candidate = generateRoomCode();
      if (!this.rooms.has(candidate)) {
        return candidate;
      }
    }
    throw new Error('Failed to generate a unique room code');
  }

  createRoom(
    socketId: string,
    options: { nickname?: string; deviceType?: DeviceType } = {},
  ): RoomSnapshot {
    this.leaveRoom(socketId);

    const code = this.generateUniqueCode();
    const device: InternalDevice = {
      id: socketId,
      nickname: sanitizeNickname(options.nickname),
      deviceType: options.deviceType ?? 'unknown',
      joinedAt: Date.now(),
      sessionToken: generateSessionToken(),
    };

    const room: InternalRoom = {
      code,
      devices: new Map([[socketId, device]]),
      items: [],
      createdAt: Date.now(),
    };

    this.rooms.set(code, room);
    this.socketToRoom.set(socketId, code);

    return {
      code,
      deviceId: socketId,
      sessionToken: device.sessionToken,
      devices: this.toPublicDevices(room),
      items: [...room.items],
    };
  }

  joinRoom(
    socketId: string,
    rawCode: string,
    options: { nickname?: string; deviceType?: DeviceType } = {},
  ): JoinRoomResult {
    const code = normalizeRoomCode(rawCode);
    if (!isValidRoomCode(code)) {
      return {
        ok: false,
        code: 'INVALID_CODE',
        error: 'Invalid room code format.',
      };
    }

    const room = this.rooms.get(code);
    if (!room) {
      return {
        ok: false,
        code: 'ROOM_NOT_FOUND',
        error: 'Room not found or has expired.',
      };
    }

    if (!room.devices.has(socketId) && room.devices.size >= MAX_ROOM_DEVICES) {
      return {
        ok: false,
        code: 'ROOM_FULL',
        error: 'This room has reached the maximum number of connected devices.',
      };
    }

    // Leave any previously joined room before entering the new one.
    const previousCode = this.socketToRoom.get(socketId);
    if (previousCode && previousCode !== code) {
      this.leaveRoom(socketId);
    }

    const device: InternalDevice = {
      id: socketId,
      nickname: sanitizeNickname(options.nickname),
      deviceType: options.deviceType ?? 'unknown',
      joinedAt: Date.now(),
      sessionToken: generateSessionToken(),
    };

    room.devices.set(socketId, device);
    this.socketToRoom.set(socketId, code);

    const devices = this.toPublicDevices(room);
    return {
      ok: true,
      devices,
      snapshot: {
        code,
        deviceId: socketId,
        sessionToken: device.sessionToken,
        devices,
        items: [...room.items],
      },
    };
  }

  leaveRoom(
    socketId: string,
  ): { roomCode: string; devices: Device[]; roomEmptied: boolean } | null {
    const roomCode = this.socketToRoom.get(socketId);
    if (!roomCode) {
      return null;
    }

    this.socketToRoom.delete(socketId);
    const room = this.rooms.get(roomCode);
    if (!room) {
      return null;
    }

    room.devices.delete(socketId);
    const roomEmptied = room.devices.size === 0;

    if (roomEmptied) {
      this.rooms.delete(roomCode);
      for (const listener of this.emptyListeners) {
        listener(roomCode);
      }
      return { roomCode, devices: [], roomEmptied: true };
    }

    return {
      roomCode,
      devices: this.toPublicDevices(room),
      roomEmptied: false,
    };
  }

  renameDevice(
    socketId: string,
    rawNickname: string,
  ): { roomCode: string; device: Device; devices: Device[] } | null {
    const roomCode = this.socketToRoom.get(socketId);
    if (!roomCode) return null;

    const room = this.rooms.get(roomCode);
    const existing = room?.devices.get(socketId);
    if (!room || !existing) return null;

    existing.nickname = sanitizeNickname(rawNickname);
    const { sessionToken: _token, ...publicDevice } = existing;

    return {
      roomCode,
      device: publicDevice,
      devices: this.toPublicDevices(room),
    };
  }

  addTextItem(
    socketId: string,
    content: string,
  ): { roomCode: string; item: TextTransferItem } | null {
    const roomCode = this.socketToRoom.get(socketId);
    if (!roomCode) return null;

    const room = this.rooms.get(roomCode);
    const sender = room?.devices.get(socketId);
    if (!room || !sender) return null;

    const item: TextTransferItem = {
      id: crypto.randomUUID(),
      kind: 'text',
      roomCode,
      senderId: sender.id,
      senderNickname: sender.nickname,
      content,
      detectedUrls: extractSafeUrls(content),
      createdAt: Date.now(),
    };

    room.items.push(item);
    if (room.items.length > MAX_ROOM_HISTORY) {
      room.items.shift();
    }

    return { roomCode, item };
  }

  addFileItem(roomCode: string, item: FileTransferItem): boolean {
    const room = this.rooms.get(roomCode);
    if (!room) return false;

    room.items.push(item);
    if (room.items.length > MAX_ROOM_HISTORY) {
      room.items.shift();
    }
    return true;
  }

  removeItem(roomCode: string, itemId: string): boolean {
    const room = this.rooms.get(roomCode);
    if (!room) return false;

    const index = room.items.findIndex((i) => i.id === itemId);
    if (index === -1) return false;

    room.items.splice(index, 1);
    return true;
  }

  /** Verifies a room-scoped session token issued when a device joins a room. */
  verifySession(rawRoomCode: string, sessionToken: string): Device | null {
    const code = normalizeRoomCode(rawRoomCode);
    const room = this.rooms.get(code);
    if (!room || !sessionToken) return null;

    const providedBuf = Buffer.from(sessionToken);
    for (const device of room.devices.values()) {
      const expectedBuf = Buffer.from(device.sessionToken);
      if (
        providedBuf.length === expectedBuf.length &&
        crypto.timingSafeEqual(providedBuf, expectedBuf)
      ) {
        const { sessionToken: _token, ...publicDevice } = device;
        return publicDevice;
      }
    }

    return null;
  }

  getRoomCodeForSocket(socketId: string): string | undefined {
    return this.socketToRoom.get(socketId);
  }

  getRoomCount(): number {
    return this.rooms.size;
  }
}
