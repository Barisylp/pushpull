import { io, type Socket } from 'socket.io-client';
import type { ClientToServerEvents, ServerToClientEvents } from '@pushpull/shared';

export type AppSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

export function createAppSocket(): AppSocket {
  return io(window.location.origin, {
    autoConnect: true,
    transports: ['websocket', 'polling'],
  });
}
