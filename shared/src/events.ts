import type {
  Device,
  DeviceType,
  RoomSnapshot,
  SocketAck,
  TextTransferItem,
  TransferItem,
} from './types.js';

export interface CreateRoomPayload {
  nickname?: string;
  deviceType?: DeviceType;
}

export interface JoinRoomPayload {
  code: string;
  nickname?: string;
  deviceType?: DeviceType;
}

export interface RenameDevicePayload {
  nickname: string;
}

export interface SendTextPayload {
  content: string;
}

export interface ClientToServerEvents {
  'room:create': (
    payload: CreateRoomPayload,
    ack: (res: SocketAck<RoomSnapshot>) => void,
  ) => void;
  'room:join': (
    payload: JoinRoomPayload,
    ack: (res: SocketAck<RoomSnapshot>) => void,
  ) => void;
  'room:leave': () => void;
  'device:rename': (
    payload: RenameDevicePayload,
    ack: (res: SocketAck<{ device: Device }>) => void,
  ) => void;
  'transfer:text': (
    payload: SendTextPayload,
    ack: (res: SocketAck<{ item: TextTransferItem }>) => void,
  ) => void;
}

export interface ServerToClientEvents {
  'room:devices': (payload: { devices: Device[] }) => void;
  'transfer:item': (payload: { item: TransferItem }) => void;
  'transfer:expired': (payload: { itemId: string }) => void;
  'room:error': (payload: { message: string; code?: string }) => void;
}
