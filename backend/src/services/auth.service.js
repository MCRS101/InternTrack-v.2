import bcrypt from 'bcryptjs';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { env } from '../config/env.js';
import { sessionRepository } from '../repositories/session.repository.js';
import { userRepository } from '../repositories/user.repository.js';
import { HttpError } from '../utils/http-error.js';
import { publicUser } from '../utils/text.js';

export const authService = {
  login(username, password) {
    const user = userRepository.findActiveByUsername(username);
    if (!user || !bcrypt.compareSync(password, user.password_hash))
      throw new HttpError(401, 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง');
    const issuedAt = Math.floor(Date.now() / 1000);
    const payload = Buffer.from(
      JSON.stringify({ sub: user.id, iat: issuedAt, exp: issuedAt + 12 * 60 * 60 }),
    ).toString('base64url');
    const signature = createHmac('sha256', env.jwtSecret).update(payload).digest('base64url');
    const token = `${payload}.${signature}`;
    sessionRepository.create(user.id, token);
    return { token, user: publicUser(user) };
  },
  logout(token) {
    sessionRepository.deleteToken(token);
  },
};
