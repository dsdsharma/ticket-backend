import express, { Response } from 'express';
import { authGuard } from '../middleware/authGuard';
import { success } from '../utils/response';

const router = express.Router();

router.get('/me', authGuard, (req, res: Response) => {
  success(res, req.user, 'OK');
});

export default router;
