import { Router } from 'express';
import { settingsController } from '../controllers/settings.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { requireAdmin } from '../middleware/require-admin.js';
export const settingsRouter = Router();
settingsRouter.use(authenticate, requireAdmin);
settingsRouter.get('/', settingsController.get);
settingsRouter.patch('/', settingsController.update);
