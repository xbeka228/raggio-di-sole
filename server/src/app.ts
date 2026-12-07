import express from 'express';
import fs from 'fs';
import path from 'path';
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

// Продакшен (Render): один сервис отдаёт и API, и собранный фронтенд (client/dist)
const clientDist = process.env.CLIENT_DIST || path.resolve(process.cwd(), '../client/dist');
if (fs.existsSync(path.join(clientDist, 'index.html'))) {
  app.use(express.static(clientDist, { maxAge: '1h', index: false }));
  app.get(/^\/(?!api\/).*/, (_req, res) => res.sendFile(path.join(clientDist, 'index.html')));
}
