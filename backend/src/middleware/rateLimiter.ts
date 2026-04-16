import { Request, Response, NextFunction } from 'express';

interface AttemptRecord {
  count: number;
  lockedUntil: number | null;
  firstAttempt: number;
}

// In-memory store for the demo (use Redis in production)
const store = new Map<string, AttemptRecord>();

const MAX_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000; // 15 minutes
const WINDOW_MS = 60 * 60 * 1000; // 1 hour window to reset count

export function codeAttemptLimiter(req: Request, res: Response, next: NextFunction) {
  const ip = req.ip ?? req.socket.remoteAddress ?? 'unknown';
  const now = Date.now();
  const record = store.get(ip);

  if (record) {
    // Check if locked
    if (record.lockedUntil && now < record.lockedUntil) {
      const retryAfter = Math.ceil((record.lockedUntil - now) / 1000);
      return res.status(429).json({ error: 'RATE_LIMITED', retryAfter });
    }

    // Reset if outside window
    if (now - record.firstAttempt > WINDOW_MS) {
      store.set(ip, { count: 1, lockedUntil: null, firstAttempt: now });
      return next();
    }

    // Check if this attempt would exceed max
    if (record.count >= MAX_ATTEMPTS) {
      const lockedUntil = now + LOCK_DURATION_MS;
      store.set(ip, { ...record, lockedUntil });
      return res.status(429).json({ error: 'RATE_LIMITED', retryAfter: LOCK_DURATION_MS / 1000 });
    }

    store.set(ip, { ...record, count: record.count + 1 });
  } else {
    store.set(ip, { count: 1, lockedUntil: null, firstAttempt: now });
  }

  next();
}
