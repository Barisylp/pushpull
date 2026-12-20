/**
 * Lightweight per-socket sliding-window rate limiter to protect against event floods.
 */
export class SocketRateLimiter {
  private readonly timestamps = new Map<string, number[]>();

  constructor(
    private readonly maxEvents: number = 30,
    private readonly windowMs: number = 10_000,
  ) {}

  allow(socketId: string, now: number = Date.now()): boolean {
    const cutoff = now - this.windowMs;
    const recent = (this.timestamps.get(socketId) ?? []).filter((ts) => ts > cutoff);

    if (recent.length >= this.maxEvents) {
      this.timestamps.set(socketId, recent);
      return false;
    }

    recent.push(now);
    this.timestamps.set(socketId, recent);
    return true;
  }

  clear(socketId: string): void {
    this.timestamps.delete(socketId);
  }
}
