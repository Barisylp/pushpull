import { Router } from 'express';
import type { NetworkInfo } from '@pushpull/shared';
import { env } from '../config/env.js';
import { getLocalIpv4 } from '../utils/network.js';

export function createHealthRouter(): Router {
  const router = Router();

  router.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      uptime: Math.floor(process.uptime()),
      timestamp: Date.now(),
    });
  });

  router.get('/network-info', (_req, res) => {
    const info: NetworkInfo = {
      localIp: getLocalIpv4(),
      publicUrl: env.PUBLIC_URL,
    };
    res.json(info);
  });

  return router;
}
