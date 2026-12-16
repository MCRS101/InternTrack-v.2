import { userService } from '../services/user.service.js';
import { registrationService } from '../services/registration.service.js';
export const userController = {
  listRegistrationRequests(_req, res) {
    res.json({ requests: registrationService.list() });
  },
  approveRegistration(req, res, next) {
    try {
      res.json({ user: registrationService.approve(Number(req.params.id)) });
    } catch (error) {
      next(error);
    }
  },
  rejectRegistration(req, res, next) {
    try {
      res.json(registrationService.reject(Number(req.params.id)));
    } catch (error) {
      next(error);
    }
  },
  listForExport(_req, res) {
    res.json({ users: userService.listForExport() });
  },
  get(req, res, next) {
    try {
      res.json({ user: userService.get(Number(req.params.id)) });
    } catch (error) {
      next(error);
    }
  },
  list(_req, res) {
    res.json({ users: userService.list() });
  },
  create(req, res, next) {
    try {
      res.status(201).json({ user: userService.create(req.body || {}) });
    } catch (error) {
      next(error);
    }
  },
  update(req, res, next) {
    try {
      res.json({ user: userService.update(Number(req.params.id), req.body || {}, req.user) });
    } catch (error) {
      next(error);
    }
  },
  delete(req, res, next) {
    try {
      res.json(userService.delete(Number(req.params.id), req.user));
    } catch (error) {
      next(error);
    }
  },
  updateProfile(req, res, next) {
    try {
      res.json({ user: userService.updateProfile(req.user.id, req.body || {}) });
    } catch (error) {
      next(error);
    }
  },
  setPassword(req, res, next) {
    try {
      userService.setPassword(Number(req.params.id), req.body?.password);
      res.json({ ok: true });
    } catch (error) {
      next(error);
    }
  },
};
