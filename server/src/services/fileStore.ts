import fs from 'node:fs';
import fsPromises from 'node:fs/promises';

export interface StoredFile {
  id: string;
  roomCode: string;
  diskPath: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  expiresAt: number;
}

interface InternalStoredFile extends StoredFile {
  timer: NodeJS.Timeout;
}

export class FileStore {
  private readonly files = new Map<string, InternalStoredFile>();
  private readonly onExpire?: (roomCode: string, fileId: string) => void;

  constructor(
    public readonly uploadDir: string,
    private readonly ttlMs: number,
    onExpire?: (roomCode: string, fileId: string) => void,
  ) {
    fs.mkdirSync(this.uploadDir, { recursive: true });
    this.onExpire = onExpire;
  }

  register(input: Omit<StoredFile, 'expiresAt'>): StoredFile {
    const expiresAt = Date.now() + this.ttlMs;
    const timer = setTimeout(() => {
      void this.deleteFile(input.id, true);
    }, this.ttlMs);
    timer.unref();

    const record: InternalStoredFile = {
      ...input,
      expiresAt,
      timer,
    };

    this.files.set(input.id, record);
    const { timer: _timer, ...publicFile } = record;
    return publicFile;
  }

  get(roomCode: string, fileId: string): StoredFile | null {
    const record = this.files.get(fileId);
    if (!record || record.roomCode !== roomCode) {
      return null;
    }
    if (record.expiresAt <= Date.now()) {
      void this.deleteFile(fileId, true);
      return null;
    }
    const { timer: _timer, ...publicFile } = record;
    return publicFile;
  }

  async deleteFile(fileId: string, notifyExpire = false): Promise<void> {
    const record = this.files.get(fileId);
    if (!record) return;

    clearTimeout(record.timer);
    this.files.delete(fileId);

    try {
      await fsPromises.unlink(record.diskPath);
    } catch {
      // Ignore if file was already removed.
    }

    if (notifyExpire && this.onExpire) {
      this.onExpire(record.roomCode, record.id);
    }
  }

  async deleteRoomFiles(roomCode: string): Promise<void> {
    const matchingIds: string[] = [];
    for (const [id, record] of this.files.entries()) {
      if (record.roomCode === roomCode) {
        matchingIds.push(id);
      }
    }
    await Promise.all(matchingIds.map((id) => this.deleteFile(id, false)));
  }

  async dispose(): Promise<void> {
    const allIds = Array.from(this.files.keys());
    await Promise.all(allIds.map((id) => this.deleteFile(id, false)));
  }
}
