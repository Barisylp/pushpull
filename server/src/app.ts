import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { Server as SocketIOServer } from 'socket.io';
import {
  MAX_FILE_SIZE_BYTES,
  type ClientToServerEvents,
  type ServerToClientEvents,
} from '@pushpull/shared';
import { env } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { apiRateLimiter } from './middleware/rateLimiter.js';
import { createFilesRouter } from './routes/files.js';
import { createHealthRouter } from './routes/health.js';
import { FileStore } from './services/fileStore.js';
import { RoomManager } from './services/roomManager.js';
import { registerSocketHandlers } from './socket/index.js';

export interface CreateAppOptions {
  enableRateLimit?: boolean;
  uploadDir?: string;
  fileTtlMs?: number;
  maxFileSizeBytes?: number;
  clientDistDir?: string | null;
}

function buildCorsOrigin(): cors.CorsOptions['origin'] {
  if (env.NODE_ENV === 'development' || env.NODE_ENV === 'test') {
    // Allow local network devices (e.g. phones hitting LAN IP) in development.
    return true;
  }

  const allowed = env.CORS_ORIGIN.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  return allowed.length > 0 ? allowed : false;
}

export function createApp(options: CreateAppOptions = {}) {
  const app = express();
  const httpServer = http.createServer(app);
  const corsOrigin = buildCorsOrigin();

  app.disable('x-powered-by');
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: false,
    }),
  );
  app.use(cors({ origin: corsOrigin }));
  app.use(express.json({ limit: '100kb' }));

  if (options.enableRateLimit ?? env.NODE_ENV !== 'test') {
    app.use('/api', apiRateLimiter);
  }

  const roomManager = new RoomManager();

  const io = new SocketIOServer<ClientToServerEvents, ServerToClientEvents>(
    httpServer,
    {
      cors: {
        origin: corsOrigin,
        methods: ['GET', 'POST'],
      },
      maxHttpBufferSize: 1 * 1024 * 1024, // Text & control events only; files use HTTP streaming
    },
  );

  registerSocketHandlers(io, roomManager);

  const fileStore = new FileStore(
    options.uploadDir ?? env.UPLOAD_DIR,
    options.fileTtlMs ?? env.FILE_TTL_MS,
    (roomCode, fileId) => {
      roomManager.removeItem(roomCode, fileId);
      io.to(roomCode).emit('transfer:expired', { itemId: fileId });
    },
  );

  roomManager.onRoomEmpty((roomCode) => {
    void fileStore.deleteRoomFiles(roomCode);
  });

  app.use('/api', createHealthRouter());
  app.use(
    '/api',
    createFilesRouter(
      roomManager,
      fileStore,
      io,
      options.maxFileSizeBytes ?? MAX_FILE_SIZE_BYTES,
    ),
  );

  const clientDistDir = options.clientDistDir ?? env.CLIENT_DIST_DIR;
  if (clientDistDir && fs.existsSync(clientDistDir)) {
    app.use(express.static(clientDistDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api') || req.path.startsWith('/socket.io')) {
        next();
        return;
      }
      res.sendFile(path.join(clientDistDir, 'index.html'));
    });
  }

  app.use(errorHandler);

  return { app, httpServer, io, roomManager, fileStore };
}
