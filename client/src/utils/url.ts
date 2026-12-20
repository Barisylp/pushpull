import type { DeviceType } from '@pushpull/shared';

/** Validates that a URL uses an explicit http: or https: protocol. */
export function isSafeHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/** Best-effort detection of the current client form factor for device icons. */
export function detectDeviceType(): DeviceType {
  if (typeof navigator === 'undefined') return 'unknown';
  const ua = navigator.userAgent.toLowerCase();
  if (/ipad|tablet|playbook|silk|(android(?!.*mobi))/.test(ua)) {
    return 'tablet';
  }
  if (/mobi|iphone|ipod|android|blackberry|iemobile|opera mini/.test(ua)) {
    return 'mobile';
  }
  return 'desktop';
}
