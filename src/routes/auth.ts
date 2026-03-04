import express, { Request, Response } from 'express';
import { User } from '../models/User';
import { success, error } from '../utils/response';
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  hashToken,
  REFRESH_EXPIRY_MS,
} from '../utils/jwt';

const router = express.Router();

const isSecure = process.env.COOKIE_SECURE === 'true';
const cookieOptions = {
  httpOnly: true,
  secure: isSecure,
  sameSite: 'lax' as const,
  path: '/',
};
const refreshCookieOptions = {
  ...cookieOptions,
  path: '/auth',
  maxAge: REFRESH_EXPIRY_MS,
};

function setAuthCookies(res: Response, accessToken: string, refreshToken: string): void {
  res.cookie('accessToken', accessToken, { ...cookieOptions, maxAge: 15 * 60 * 1000 });
  res.cookie('refreshToken', refreshToken, refreshCookieOptions);
}

function clearAuthCookies(res: Response): void {
  res.clearCookie('accessToken', { path: '/' });
  res.clearCookie('refreshToken', { path: '/auth' });
}



router.post('/login', async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body as { email?: string; password?: string };
    if (!email || !password) {
      error(res, 'Email and password are required', 400);
      return;
    }
    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      error(res, 'Invalid email or password', 401);
      return;
    }
    const accessToken = signAccessToken({ userId: user._id.toString() });
    const refreshToken = signRefreshToken({ userId: user._id.toString() });
    const refreshHash = hashToken(refreshToken);
    const expiresAt = new Date(Date.now() + REFRESH_EXPIRY_MS);
    await User.findByIdAndUpdate(user._id, {
      $push: {
        session: { refreshTokenHash: refreshHash, expiresAt },
      },
    });
    setAuthCookies(res, accessToken, refreshToken);
    success(res, {
      user: { id: user._id, name: user.name, email: user.email },
      accessToken,
      refreshToken,
    });
  } catch (err) {
    error(res, (err as Error).message || 'Login failed', 500);
  }
});

router.post('/refresh', async (req: Request, res: Response): Promise<void> => {
  try {
    const token =
      (req.cookies?.refreshToken as string | undefined) ??
      (req.body as { refreshToken?: string }).refreshToken;
    if (!token) {
      error(res, 'Refresh token required', 401);
      return;
    }
    const decoded = verifyRefreshToken(token);
    const user = await User.findById(decoded.userId).select('+session');
    if (!user) {
      clearAuthCookies(res);
      error(res, 'User not found', 401);
      return;
    }
    const refreshHash = hashToken(token);
    const sessionEntry = user.session?.find(
      (s) => s.refreshTokenHash === refreshHash && new Date(s.expiresAt) > new Date()
    );
    if (!sessionEntry) {
      clearAuthCookies(res);
      error(res, 'Invalid or expired refresh token', 401);
      return;
    }
    const accessToken = signAccessToken({ userId: user._id.toString() });
    const newRefreshToken = signRefreshToken({ userId: user._id.toString() });
    const newHash = hashToken(newRefreshToken);
    const expiresAt = new Date(Date.now() + REFRESH_EXPIRY_MS);
    await User.findByIdAndUpdate(user._id, {
      $pull: { session: { refreshTokenHash: refreshHash } },
      $push: { session: { refreshTokenHash: newHash, expiresAt } },
    });
    setAuthCookies(res, accessToken, newRefreshToken);
    success(res, {
      user: { id: user._id, name: user.name, email: user.email },
      accessToken,
      refreshToken: newRefreshToken,
    });
  } catch (err) {
    clearAuthCookies(res);
    const e = err as { name?: string };
    if (e.name === 'JsonWebTokenError' || e.name === 'TokenExpiredError') {
      error(res, 'Invalid or expired refresh token', 401);
      return;
    }
    error(res, (err as Error).message || 'Refresh failed', 500);
  }
});

router.post('/logout', async (req: Request, res: Response): Promise<void> => {
  const token = req.cookies?.refreshToken as string | undefined;
  if (token) {
    const refreshHash = hashToken(token);
    try {
      await User.updateMany(
        { 'session.refreshTokenHash': refreshHash },
        { $pull: { session: { refreshTokenHash: refreshHash } } }
      );
    } catch {
      // ignore
    }
  }
  clearAuthCookies(res);
  success(res, null, 'Logged out');
});

export default router;
