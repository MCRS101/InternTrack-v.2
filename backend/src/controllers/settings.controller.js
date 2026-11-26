import { entryService } from '../services/entry.service.js';
export const settingsController = {
  get(_req, res) {
    res.json({ settings: entryService.getSettings() });
  },
  update(req, res, next) {
    try {
      res.json({ settings: entryService.updateSettings(req.body || {}) });
    } catch (error) {
      next(error);
    }
  },
};
