import { authService } from '../services/auth.service.js';
import { cleanText } from '../utils/text.js';
import { registrationService } from '../services/registration.service.js';
export const authController = {
  register(req, res, next) {
    try {
      res.status(201).json(registrationService.submit(req.body || {}));
    } catch (error) {
      next(error);
    }
  },
  login(req, res, next) {
    try {
      res.json(
        authService.login(
          cleanText(req.body?.username, 64),
          typeof req.body?.password === 'string' ? req.body.password : '',
        ),
      );
    } catch (error) {
      next(error);
    }
  },
  me(req, res) {
    res.json({ user: req.user });
  },
  logout(req, res) {
    authService.logout(req.token);
    res.json({ ok: true });
  },
};
