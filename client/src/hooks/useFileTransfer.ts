import { useCallback, useState } from 'react';
import { MAX_FILE_SIZE_BYTES } from '@pushpull/shared';
import { relayFileTransport } from '../services/fileApi';

export interface ActiveUpload {
  id: string;
  fileName: string;
  fileSize: number;
  progress: number;
  error: string | null;
}

export function useFileTransfer(
  roomCode: string | null,
  sessionToken: string | null,
) {
  const [uploads, setUploads] = useState<ActiveUpload[]>([]);

  const dismissUpload = useCallback((id: string) => {
    setUploads((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const uploadFiles = useCallback(
    async (fileList: FileList | File[]) => {
      if (!roomCode || !sessionToken) return;
      const files = Array.from(fileList);
      if (files.length === 0) return;

      const maxMb = Math.round(MAX_FILE_SIZE_BYTES / (1024 * 1024));

      await Promise.all(
        files.map(async (file) => {
          const uploadId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

          if (file.size > MAX_FILE_SIZE_BYTES) {
            setUploads((prev) => [
              ...prev,
              {
                id: uploadId,
                fileName: file.name,
                fileSize: file.size,
                progress: 0,
                error: `File exceeds the ${maxMb} MB limit.`,
              },
            ]);
            return;
          }

          setUploads((prev) => [
            ...prev,
            {
              id: uploadId,
              fileName: file.name,
              fileSize: file.size,
              progress: 0,
              error: null,
            },
          ]);

          try {
            await relayFileTransport.upload({
              roomCode,
              sessionToken,
              file,
              onProgress: (percent) => {
                setUploads((prev) =>
                  prev.map((item) =>
                    item.id === uploadId ? { ...item, progress: percent } : item,
                  ),
                );
              },
            });

            setUploads((prev) => prev.filter((item) => item.id !== uploadId));
          } catch (err) {
            const message =
              err instanceof Error ? err.message : 'File upload failed.';
            setUploads((prev) =>
              prev.map((item) =>
                item.id === uploadId ? { ...item, error: message } : item,
              ),
            );
          }
        }),
      );
    },
    [roomCode, sessionToken],
  );

  return { uploads, uploadFiles, dismissUpload };
}
