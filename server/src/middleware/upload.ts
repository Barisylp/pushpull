import crypto from 'node:crypto';
import path from 'node:path';
import multer from 'multer';
import { MAX_FILE_SIZE_BYTES } from '@pushpull/shared';
import { isBlockedFileExtension } from '../utils/sanitize.js';

export class UploadValidationError extends Error {
  public readonly status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = 'UploadValidationError';
    this.status = status;
  }
}

export function createUploadMiddleware(
  uploadDir: string,
  maxFileSizeBytes: number = MAX_FILE_SIZE_BYTES,
) {
  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => {
      cb(null, uploadDir);
    },
    filename: (_req, _file, cb) => {
      // Store files under random UUIDs so user-supplied filenames never touch the filesystem.
      cb(null, `${crypto.randomUUID()}.bin`);
    },
  });

  return multer({
    storage,
    limits: {
      fileSize: maxFileSizeBytes,
      files: 1,
    },
    fileFilter: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      if (isBlockedFileExtension(file.originalname)) {
        cb(
          new UploadValidationError(
            `File type "${ext}" is not allowed for security reasons.`,
            400,
          ),
        );
        return;
      }
      cb(null, true);
    },
  });
}
