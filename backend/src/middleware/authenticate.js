import { createHmac, timingSafeEqual } from 'node:crypto';
import { env } from '../config/env.js';
import { sessionRepository } from '../repositories/session.repository.js';
import { userRepository } from '../repositories/user.repository.js';
import { publicUser } from '../utils/text.js';

export function authenticate(req, res, next) {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, '');
  if (!token) return res.status(401).json({ error: 'กรุณาเข้าสู่ระบบ' });
  try {
    const [encodedPayload, signature, extra] = token.split('.');
    if (!encodedPayload || !signature || extra)
      return res.status(401).json({ error: 'เซสชันไม่ถูกต้อง กรุณาเข้าสู่ระบบใหม่' });
    const expected = createHmac('sha256', env.jwtSecret).update(encodedPayload).digest();
    const received = Buffer.from(signature, 'base64url');
    if (received.length !== expected.length || !timingSafeEqual(received, expected))
      return res.status(401).json({ error: 'เซสชันไม่ถูกต้อง กรุณาเข้าสู่ระบบใหม่' });
    const payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'));
    if (
      !Number.isInteger(payload.sub) ||
      !Number.isInteger(payload.exp) ||
      payload.exp <= Math.floor(Date.now() / 1000)
    )
      return res.status(401).json({ error: 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่' });
    const user = userRepository.findActiveById(payload.sub);
    if (!user || !sessionRepository.isValid(payload.sub, token))
      return res.status(401).json({ error: 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่' });
    req.user = publicUser(user);
    req.token = token;
    next();
  } catch {
    return res.status(401).json({ error: 'เซสชันไม่ถูกต้อง กรุณาเข้าสู่ระบบใหม่' });
  }
}
