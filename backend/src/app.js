import express from 'express';
import { db } from './config/database.js';
import { authRouter } from './routes/auth.routes.js';
import { dashboardRouter } from './routes/dashboard.routes.js';
import { entryRouter } from './routes/entry.routes.js';
import { userRouter } from './routes/user.routes.js';
import { settingsRouter } from './routes/settings.routes.js';
import { workPlanRouter } from './routes/work-plan.routes.js';
import { classScheduleRouter } from './routes/class-schedule.routes.js';
import { errorHandler } from './middleware/error-handler.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.setHeader(
      'Access-Control-Allow-Origin',
      process.env.CORS_ORIGIN || 'http://localhost:5173',
    );
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-File-Name, X-File-Type');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    next();
  });
  app.use(express.json({ limit: '3mb' }));
  app.get('/api/health', (_req, res) => {
    const tables = db
      .prepare(
        "SELECT name FROM sqlite_master WHERE type='table' AND name IN ('users','time_entries','sessions') ORDER BY name",
      )
      .all()
      .map((row) => row.name);
    res.json({ status: 'ok', database: 'connected', tables });
  });
  app.use('/api/auth', authRouter);
  app.use('/api/dashboard', dashboardRouter);
  app.use('/api/users', userRouter);
  app.use('/api/settings', settingsRouter);
  app.use('/api/entries', entryRouter);
  app.use('/api/plans', workPlanRouter);
  app.use('/api/schedules', classScheduleRouter);
  app.use((_req, res) => res.status(404).json({ error: 'ไม่พบ API ที่เรียกใช้งาน' }));
  app.use(errorHandler);
  return app;
}
