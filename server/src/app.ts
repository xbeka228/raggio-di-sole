import express from 'express';
import cors from 'cors';
import { env } from './config/env';
import routes from './routes';
import { errorHandler } from './middleware/errors';

export const app = express();
app.use(cors({ origin: env.clientUrl }));
app.use(express.json());
app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.use('/api', routes);
app.use('/api', (_req, res) => res.status(404).json({ message: 'Маршрут не найден' }));
app.use(errorHandler);
