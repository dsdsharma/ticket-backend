import type { Request, Response, NextFunction } from 'express';
import { verifyAccessToken } from '../utils/jwt';
import { User } from '../models/User';
import { error } from '../utils/response';

export async function authGuard(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const token =
    req.cookies?.accessToken ||
    (req.headers.authorization && req.headers.authorization.replace(/^Bearer\s+/i, ''));

  if (!token) {
    error(res, 'Unauthorized: no token provided', 401);
    return;
  }

  try {
    const decoded = verifyAccessToken(token);
    const user = await User.findById(decoded.userId).select('name email').lean();
    if (!user) {
      error(res, 'User not found', 401);
      return;
    }
    req.user = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
    };
    next();
  } catch {
    error(res, 'Unauthorized: invalid or expired token', 401);
  }
}
