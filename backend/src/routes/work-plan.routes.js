import { Router } from 'express';
import { workPlanController } from '../controllers/work-plan.controller.js';
import { authenticate } from '../middleware/authenticate.js';

export const workPlanRouter = Router();
workPlanRouter.use(authenticate);
workPlanRouter.get('/', workPlanController.list);
workPlanRouter.post('/', workPlanController.create);
workPlanRouter.patch('/:id', workPlanController.update);
workPlanRouter.delete('/:id', workPlanController.delete);
