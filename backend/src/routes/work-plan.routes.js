import { Router } from 'express';
import express from 'express';
import { workPlanController } from '../controllers/work-plan.controller.js';
import { authenticate } from '../middleware/authenticate.js';

export const workPlanRouter = Router();
workPlanRouter.use(authenticate);
workPlanRouter.get('/', workPlanController.list);
workPlanRouter.post('/', workPlanController.create);
workPlanRouter.patch('/:id', workPlanController.update);
workPlanRouter.delete('/:id', workPlanController.delete);
workPlanRouter.post(
  '/:id/attachments',
  express.raw({ type: 'application/octet-stream', limit: '8mb' }),
  workPlanController.addAttachment,
);
workPlanRouter.get('/:id/attachments/:attachmentId', workPlanController.getAttachment);
workPlanRouter.delete('/:id/attachments/:attachmentId', workPlanController.deleteAttachment);
