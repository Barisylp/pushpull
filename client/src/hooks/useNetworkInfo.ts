import { useEffect, useMemo, useState } from 'react';
import type { NetworkInfo } from '@pushpull/shared';

function isLocalhost(hostname: string): boolean {
  return (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '[::1]'
  );
}

export function useNetworkInfo() {
  const [info, setInfo] = useState<NetworkInfo | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/network-info')
      .then((res) => (res.ok ? (res.json() as Promise<NetworkInfo>) : null))
      .then((data) => {
        if (!cancelled && data) {
          setInfo(data);
        }
      })
      .catch(() => {
        // Fallback silently to window.location.origin.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const pairingBaseUrl = useMemo(() => {
    if (info?.publicUrl) {
      return info.publicUrl;
    }

    const { protocol, hostname, port, origin } = window.location;
    if (isLocalhost(hostname) && info?.localIp) {
      const portPart = port ? `:${port}` : '';
      return `${protocol}//${info.localIp}${portPart}`;
    }

    return origin;
  }, [info]);

  const isUsingLanOverride = useMemo(() => {
    return (
      !info?.publicUrl &&
      Boolean(info?.localIp) &&
      isLocalhost(window.location.hostname)
    );
  }, [info]);

  return { pairingBaseUrl, isUsingLanOverride };
}
