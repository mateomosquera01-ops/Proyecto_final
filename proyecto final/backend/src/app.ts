import cors from 'cors';
import express, { Request, Response } from 'express';
import fs from 'fs';
import helmet from 'helmet';
import path from 'path';
import { corsOptions } from './config/cors';
import { errorMiddleware } from './middlewares/error.middleware';
import { apiRateLimiter } from './middlewares/rateLimit.middleware';
import { sanitizeBodyMiddleware } from './middlewares/validation.middleware';
import apiV1Routes from './routes';

const app = express();

app.set('trust proxy', 1);
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
    crossOriginOpenerPolicy: false,
    crossOriginResourcePolicy: false,
    frameguard: false,
  }),
);
app.use(cors(corsOptions));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(apiRateLimiter);
app.use(sanitizeBodyMiddleware);

app.use('/api/v1', apiV1Routes);

app.use('/api', (_req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: 'Ruta no encontrada en la API de Textech',
  });
});

const frontendDistPath = path.resolve(__dirname, '../../frontend/dist');
if (fs.existsSync(frontendDistPath)) {
  app.use(
    express.static(frontendDistPath, {
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('index.html')) {
          res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
        }
      },
    }),
  );
  app.get('*', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.sendFile(path.join(frontendDistPath, 'index.html'));
  });
}

app.use(errorMiddleware);

export default app;
