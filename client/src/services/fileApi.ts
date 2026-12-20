import { MAX_FILE_SIZE_BYTES, type FileTransferItem } from '@pushpull/shared';

export interface UploadFileOptions {
  roomCode: string;
  sessionToken: string;
  file: File;
  onProgress?: (percent: number) => void;
}

/**
 * Abstract transport contract so server-relayed transfers can be swapped
 * for WebRTC DataChannel peer-to-peer transfers in a future release.
 */
export interface FileTransferTransport {
  upload(options: UploadFileOptions): Promise<FileTransferItem>;
}

export const relayFileTransport: FileTransferTransport = {
  upload({ roomCode, sessionToken, file, onProgress }: UploadFileOptions) {
    return new Promise<FileTransferItem>((resolve, reject) => {
      if (file.size > MAX_FILE_SIZE_BYTES) {
        const maxMb = Math.round(MAX_FILE_SIZE_BYTES / (1024 * 1024));
        reject(new Error(`File exceeds the ${maxMb} MB limit.`));
        return;
      }

      const xhr = new XMLHttpRequest();
      const url = `/api/rooms/${encodeURIComponent(roomCode)}/files`;

      xhr.open('POST', url, true);
      xhr.setRequestHeader('x-session-token', sessionToken);

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && onProgress) {
          const percent = Math.min(100, Math.round((event.loaded / event.total) * 100));
          onProgress(percent);
        }
      };

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            const parsed = JSON.parse(xhr.responseText) as { item: FileTransferItem };
            onProgress?.(100);
            resolve(parsed.item);
          } catch {
            reject(new Error('Invalid response from server.'));
          }
          return;
        }

        try {
          const parsed = JSON.parse(xhr.responseText) as { error?: string };
          reject(new Error(parsed.error || 'File upload failed.'));
        } catch {
          reject(new Error(`Upload failed (HTTP ${xhr.status}).`));
        }
      };

      xhr.onerror = () => {
        reject(new Error('Network error while uploading file.'));
      };

      const formData = new FormData();
      formData.append('file', file, file.name);
      xhr.send(formData);
    });
  },
};

/** Appends the room session token so native browser downloads stream without buffering in RAM. */
export function buildAuthorizedDownloadUrl(
  downloadUrl: string,
  sessionToken: string,
): string {
  const separator = downloadUrl.includes('?') ? '&' : '?';
  return `${downloadUrl}${separator}token=${encodeURIComponent(sessionToken)}`;
}
