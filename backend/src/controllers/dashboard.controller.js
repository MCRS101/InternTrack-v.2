import { dashboardService } from '../services/dashboard.service.js';
import { entryService } from '../services/entry.service.js';
export const dashboardController = {
  get(req, res) {
    entryService.autoCloseOverdue();
    res.json({ metrics: dashboardService.getFor(req.user) });
  },
};
