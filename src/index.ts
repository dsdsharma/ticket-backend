import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import { connectDB } from './config/db';
import authRoutes from './routes/auth';
import userRoutes from './routes/user';
import ticketRoutes from './routes/tickets';
import { error } from './utils/response';

connectDB();

const app = express();

const corsOrigin = process.env.CORS_ORIGIN ?? 'http://localhost:5173';
app.use(
  cors({
    origin: corsOrigin.includes(',') ? corsOrigin.split(',').map((o) => o.trim()) : corsOrigin,
    credentials: true,
  })
);
app.use(express.json());
app.use(cookieParser());

app.use('/auth', authRoutes);
app.use('/user', userRoutes);
app.use('/tickets', ticketRoutes);

app.get('/health', (_req: Request, res: Response) => {
  res.json({
    success: true,
    message: 'OK',
    data: null,
    meta: { pagination: null, hasMore: false },
  });
});

app.use((_req: Request, res: Response) => {
  error(res, 'Not found', 404);
});

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err);
  error(res, err.message || 'Internal server error', 500);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('Server listening on port', PORT));
