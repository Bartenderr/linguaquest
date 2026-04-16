import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

export interface SessionPayload {
  sessionId: string;
  languageSetId: string;
}

export interface AdminPayload {
  adminId: string;
  email: string;
}

declare global {
  namespace Express {
    interface Request {
      session?: SessionPayload;
      admin?: AdminPayload;
    }
  }
}

export function requireSession(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'UNAUTHORIZED' });
  }
  const token = authHeader.slice(7);
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET!) as SessionPayload;
    req.session = payload;
    next();
  } catch {
    return res.status(401).json({ error: 'INVALID_TOKEN' });
  }
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const token = req.cookies?.adminToken;
  if (!token) {
    return res.status(401).json({ error: 'ADMIN_UNAUTHORIZED' });
  }
  try {
    const payload = jwt.verify(token, process.env.ADMIN_JWT_SECRET!) as AdminPayload;
    req.admin = payload;
    next();
  } catch {
    return res.status(401).json({ error: 'INVALID_ADMIN_TOKEN' });
  }
}
