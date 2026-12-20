import crypto from 'node:crypto';
import fs from 'node:fs';
import { Router, type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import { MAX_FILE_SIZE_BYTES, type FileTransferItem } from '@pushpull/shared';
import { createUploadMiddleware, UploadValidationError } from '../middleware/upload.js';
import type { FileStore } from '../services/fileStore.js';
import type { RoomManager } from '../services/roomManager.js';
import type { TypedSocketServer } from '../socket/index.js';
import { normalizeRoomCode } from '../utils/roomCode.js';
import { sanitizeFilename } from '../utils/sanitize.js';

function getRouteParam(req: Request, key: string): string {
  const value = req.params[key];
  return Array.isArray(value) ? (value[0] ?? '') : (value ?? '');
}

function extractSessionToken(req: Request): string {
  const headerToken = req.header('x-session-token');
  if (typeof headerToken === 'string' && headerToken.trim().length > 0) {
    return headerToken.trim();
  }
  const queryToken = req.query.token;
  if (typeof queryToken === 'string' && queryToken.trim().length > 0) {
    return queryToken.trim();
  }
  return '';
}

function buildContentDisposition(fileName: string): string {
  const asciiFallback = fileName.replace(/[^\x20-\x7E]/g, '_').replace(/["\\]/g, '_');
  const encoded = encodeURIComponent(fileName);
  return `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encoded}`;
}

export function createFilesRouter(
  roomManager: RoomManager,
  fileStore: FileStore,
  io: TypedSocketServer,
  maxFileSizeBytes: number = MAX_FILE_SIZE_BYTES,
): Router {
  const router = Router();
  const upload = createUploadMiddleware(fileStore.uploadDir, maxFileSizeBytes);

  router.post(
    '/rooms/:code/files',
    (req: Request, res: Response, next: NextFunction) => {
      const roomCode = normalizeRoomCode(getRouteParam(req, 'code'));
      const token = extractSessionToken(req);
      const sender = roomManager.verifySession(roomCode, token);

      if (!sender) {
        res.status(401).json({ error: 'Invalid or expired room session.' });
        return;
      }

      upload.single('file')(req, res, (err: unknown) => {
        if (err) {
          if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
            res.status(413).json({
              error: `File exceeds the maximum allowed size of ${Math.round(maxFileSizeBytes / (1024 * 1024))} MB.`,
            });
            return;
          }
          if (err instanceof UploadValidationError) {
            res.status(err.status).json({ error: err.message });
            return;
          }
          next(err);
          return;
        }

        const file = req.file;
        if (!file) {
          res.status(400).json({ error: 'No file was provided.' });
          return;
        }

        const fileId = crypto.randomUUID();
        const safeName = sanitizeFilename(file.originalname);
        const stored = fileStore.register({
          id: fileId,
          roomCode,
          diskPath: file.path,
          fileName: safeName,
          fileSize: file.size,
          mimeType: file.mimetype || 'application/octet-stream',
        });

        const item: FileTransferItem = {
          id: fileId,
          kind: 'file',
          roomCode,
          senderId: sender.id,
          senderNickname: sender.nickname,
          fileName: stored.fileName,
          fileSize: stored.fileSize,
          mimeType: stored.mimeType,
          downloadUrl: `/api/rooms/${roomCode}/files/${fileId}`,
          expiresAt: stored.expiresAt,
          createdAt: Date.now(),
        };

        const added = roomManager.addFileItem(roomCode, item);
        if (!added) {
          void fileStore.deleteFile(fileId, false);
          res.status(404).json({ error: 'Room no longer exists.' });
          return;
        }

        io.to(roomCode).emit('transfer:item', { item });
        res.status(201).json({ item });
      });
    },
  );

  router.get('/rooms/:code/files/:fileId', (req: Request, res: Response) => {
    const roomCode = normalizeRoomCode(getRouteParam(req, 'code'));
    const token = extractSessionToken(req);
    const device = roomManager.verifySession(roomCode, token);

    if (!device) {
      res.status(401).json({ error: 'Invalid or expired room session.' });
      return;
    }

    const stored = fileStore.get(roomCode, getRouteParam(req, 'fileId'));
    if (!stored || !fs.existsSync(stored.diskPath)) {
      res.status(404).json({ error: 'File not found or has expired.' });
      return;
    }

    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', stored.mimeType || 'application/octet-stream');
    res.setHeader('Content-Length', String(stored.fileSize));
    res.setHeader('Content-Disposition', buildContentDisposition(stored.fileName));

    const stream = fs.createReadStream(stored.diskPath);
    stream.on('error', () => {
      if (!res.headersSent) {
        res.status(500).json({ error: 'Failed to read file.' });
      } else {
        res.end();
      }
    });
    stream.pipe(res);
  });

  return router;
}
