export type DeviceType = 'mobile' | 'tablet' | 'desktop' | 'unknown';

export interface Device {
  id: string;
  nickname: string;
  deviceType: DeviceType;
  joinedAt: number;
}

export interface TextTransferItem {
  id: string;
  kind: 'text';
  roomCode: string;
  senderId: string;
  senderNickname: string;
  content: string;
  detectedUrls: string[];
  createdAt: number;
}

export interface FileTransferItem {
  id: string;
  kind: 'file';
  roomCode: string;
  senderId: string;
  senderNickname: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  downloadUrl: string;
  expiresAt: number;
  createdAt: number;
}

export type TransferItem = TextTransferItem | FileTransferItem;

export interface RoomSnapshot {
  code: string;
  deviceId: string;
  sessionToken: string;
  devices: Device[];
  items: TransferItem[];
}

export interface NetworkInfo {
  localIp: string | null;
  publicUrl: string | null;
}

export type SocketAck<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; code?: string };
