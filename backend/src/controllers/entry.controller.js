import { entryService } from '../services/entry.service.js';
export const entryController = {
  exportForUser(req, res, next) {
    try {
      const requestedId = req.query.userId === undefined ? undefined : Number(req.query.userId);
      if (requestedId !== undefined && !Number.isInteger(requestedId)) {
        return res.status(400).json({ error: 'รหัสผู้ใช้งานไม่ถูกต้อง' });
      }
      res.json({ report: entryService.exportForUser(req.user, requestedId) });
    } catch (error) {
      next(error);
    }
  },
  list(req, res) {
    entryService.autoCloseOverdue();
    res.json({ entries: entryService.list(req.user, req.query) });
  },
  clockIn(req, res, next) {
    try {
      res.status(201).json({ entry: entryService.clockIn(req.user) });
    } catch (error) {
      next(error);
    }
  },
  clockOut(req, res, next) {
    try {
      res.json({ entry: entryService.clockOut(req.user, req.body?.note) });
    } catch (error) {
      next(error);
    }
  },
  pause(req, res, next) {
    try {
      res.json({ entry: entryService.pause(req.user) });
    } catch (error) {
      next(error);
    }
  },
  resume(req, res, next) {
    try {
      res.json({ entry: entryService.resume(req.user) });
    } catch (error) {
      next(error);
    }
  },
  approve(req, res, next) {
    try {
      res.json({ entry: entryService.approve(Number(req.params.id), req.user, req.body || {}) });
    } catch (error) {
      next(error);
    }
  },
  reject(req, res, next) {
    try {
      res.json({ entry: entryService.reject(Number(req.params.id), req.user, req.body?.note) });
    } catch (error) {
      next(error);
    }
  },
};
