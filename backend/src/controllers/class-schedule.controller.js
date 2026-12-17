import { classScheduleService } from '../services/class-schedule.service.js';

export const classScheduleController = {
  list(req, res, next) {
    try {
      res.json({ schedules: classScheduleService.list(req.user, req.query.user_id) });
    } catch (error) {
      next(error);
    }
  },
  create(req, res, next) {
    try {
      res.status(201).json({ schedule: classScheduleService.create(req.user, req.body || {}) });
    } catch (error) {
      next(error);
    }
  },
  update(req, res, next) {
    try {
      res.json({ schedule: classScheduleService.update(req.user, Number(req.params.id), req.body || {}) });
    } catch (error) {
      next(error);
    }
  },
  delete(req, res, next) {
    try {
      res.json(classScheduleService.delete(req.user, Number(req.params.id)));
    } catch (error) {
      next(error);
    }
  },
};
