import { createApp } from './app.js';
import { env } from './config/env.js';
import { getLocalIpv4 } from './utils/network.js';

const { httpServer, io, fileStore } = createApp();

httpServer.listen(env.PORT, '0.0.0.0', () => {
  const localIp = getLocalIpv4();
  console.log(`PushPull server running on http://localhost:${env.PORT}`);
  if (localIp) {
    console.log(`LAN address: http://${localIp}:${env.PORT}`);
  }
});

const shutdown = async () => {
  await fileStore.dispose();
  io.close(() => {
    process.exit(0);
  });
};

process.on('SIGINT', () => void shutdown());
process.on('SIGTERM', () => void shutdown());
