import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { classScheduleController } from '../controllers/class-schedule.controller.js';

export const classScheduleRouter = Router();
classScheduleRouter.use(authenticate);
classScheduleRouter.get('/', classScheduleController.list);
classScheduleRouter.post('/', classScheduleController.create);
classScheduleRouter.patch('/:id', classScheduleController.update);
classScheduleRouter.delete('/:id', classScheduleController.delete);
