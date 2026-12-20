import os from 'node:os';

function isPrivateLanIpv4(address: string): boolean {
  if (address.startsWith('192.168.')) return true;
  if (address.startsWith('10.')) return true;
  const parts = address.split('.').map(Number);
  return parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31;
}

/**
 * Finds the best local LAN IPv4 address for QR code pairing.
 * Prefers RFC1918 private LAN addresses over link-local or virtual interfaces.
 */
export function getLocalIpv4(): string | null {
  const interfaces = os.networkInterfaces();
  let fallback: string | null = null;

  for (const entries of Object.values(interfaces)) {
    if (!entries) continue;
    for (const entry of entries) {
      if (entry.family !== 'IPv4' || entry.internal) continue;
      if (entry.address.startsWith('169.254.')) continue;

      if (isPrivateLanIpv4(entry.address)) {
        return entry.address;
      }
      if (!fallback) {
        fallback = entry.address;
      }
    }
  }

  return fallback;
}
