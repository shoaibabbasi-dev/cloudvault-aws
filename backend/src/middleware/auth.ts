import type { Request, Response, NextFunction } from 'express';
import { verifyAuthToken } from '../utils/jwt';
import { unauthorized } from '../utils/errors';

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: number;
        email: string;
      };
    }
  }
}

export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    next(unauthorized('Missing or invalid Authorization header'));
    return;
  }

  const token = header.slice('Bearer '.length).trim();
  if (!token) {
    next(unauthorized('Missing authentication token'));
    return;
  }

  try {
    const payload = verifyAuthToken(token);
    req.user = { id: payload.userId, email: payload.email };
    next();
  } catch {
    next(unauthorized('Session expired or invalid token'));
  }
}
