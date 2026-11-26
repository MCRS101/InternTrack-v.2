import { workPlanService } from '../services/work-plan.service.js';

export const workPlanController = {
  list(req, res, next) {
    try {
      res.json({ plans: workPlanService.list(req.user, req.query.month) });
    } catch (error) {
      next(error);
    }
  },
  create(req, res, next) {
    try {
      res.status(201).json({ plan: workPlanService.create(req.user, req.body || {}) });
    } catch (error) {
      next(error);
    }
  },
  update(req, res, next) {
    try {
      res.json({ plan: workPlanService.update(req.user, Number(req.params.id), req.body || {}) });
    } catch (error) {
      next(error);
    }
  },
  delete(req, res, next) {
    try {
      res.json(workPlanService.delete(req.user, Number(req.params.id)));
    } catch (error) {
      next(error);
    }
  },
};
