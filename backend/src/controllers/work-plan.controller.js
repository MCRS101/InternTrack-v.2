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
  addAttachment(req, res, next) {
    try {
      let fileName = req.get('x-file-name') || '';
      try { fileName = decodeURIComponent(fileName); } catch {}
      res.status(201).json({
        attachment: workPlanService.addAttachment(req.user, Number(req.params.id), {
          fileName,
          mimeType: req.get('x-file-type'),
          fileData: req.body,
        }),
      });
    } catch (error) {
      next(error);
    }
  },
  getAttachment(req, res, next) {
    try {
      const attachment = workPlanService.getAttachment(
        req.user,
        Number(req.params.id),
        Number(req.params.attachmentId),
      );
      const safeName = encodeURIComponent(attachment.file_name).replace(/['()*!]/g, (char) =>
        `%${char.charCodeAt(0).toString(16)}`,
      );
      res.setHeader('Content-Type', attachment.mime_type);
      res.setHeader('Content-Length', attachment.file_size);
      res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${safeName}`);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.send(attachment.file_data);
    } catch (error) {
      next(error);
    }
  },
  deleteAttachment(req, res, next) {
    try {
      res.json(
        workPlanService.deleteAttachment(
          req.user,
          Number(req.params.id),
          Number(req.params.attachmentId),
        ),
      );
    } catch (error) {
      next(error);
    }
  },
};
