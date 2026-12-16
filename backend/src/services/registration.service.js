import bcrypt from 'bcryptjs';
import { registrationRepository } from '../repositories/registration.repository.js';
import { userRepository } from '../repositories/user.repository.js';
import { cleanText, publicUser } from '../utils/text.js';
import { HttpError } from '../utils/http-error.js';

export const registrationService = {
  submit(input) {
    const username = cleanText(input.username, 64);
    const name = cleanText(input.name, 120);
    const password = typeof input.password === 'string' ? input.password : '';
    const department = cleanText(input.department, 120);
    const academicYear = cleanText(input.academic_year, 32);
    if (!username || !/^[\p{L}\p{N}_.-]+$/u.test(username))
      throw new HttpError(400, 'กรุณากรอกชื่อผู้ใช้ให้ถูกต้อง');
    if (!name) throw new HttpError(400, 'กรุณากรอกชื่อ-นามสกุล');
    if (password.length < 8) throw new HttpError(400, 'รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร');
    if (registrationRepository.usernameExists(username))
      throw new HttpError(409, 'ชื่อผู้ใช้นี้ถูกใช้หรืออยู่ระหว่างรออนุมัติแล้ว');
    registrationRepository.create({
      username,
      name,
      passwordHash: bcrypt.hashSync(password, 12),
      department,
      academicYear,
    });
    return { ok: true, message: 'ส่งคำขอสมัครแล้ว กรุณารอผู้ดูแลระบบอนุมัติ' };
  },
  list() {
    return registrationRepository.list();
  },
  approve(id) {
    const request = registrationRepository.find(id);
    if (!request) throw new HttpError(404, 'ไม่พบคำขอสมัครนี้');
    try {
      const userId = registrationRepository.approve(id);
      if (!userId) throw new HttpError(404, 'ไม่พบคำขอสมัครนี้');
      return publicUser(userRepository.findById(userId));
    } catch (error) {
      if (error.code === 'SQLITE_CONSTRAINT_UNIQUE')
        throw new HttpError(409, 'ชื่อผู้ใช้นี้ถูกใช้แล้ว กรุณาปฏิเสธคำขอนี้');
      throw error;
    }
  },
  reject(id) {
    if (!registrationRepository.reject(id)) throw new HttpError(404, 'ไม่พบคำขอสมัครนี้');
    return { ok: true };
  },
};
