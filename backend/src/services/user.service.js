import bcrypt from 'bcryptjs';
import { sessionRepository } from '../repositories/session.repository.js';
import { userRepository } from '../repositories/user.repository.js';
import { HttpError } from '../utils/http-error.js';
import { publicUser, cleanText } from '../utils/text.js';

export const userService = {
  listForExport() {
    return userRepository.listForExport();
  },
  list() {
    return userRepository.list();
  },
  get(id) {
    const user = userRepository.findById(id);
    if (!user) throw new HttpError(404, 'ไม่พบบัญชีผู้ใช้');
    return publicUser(user);
  },
  create(input) {
    const username = cleanText(input.username, 64);
    const name = cleanText(input.name, 120);
    const password = typeof input.password === 'string' ? input.password : '';
    const role = input.role === 'admin' ? 'admin' : 'user';
    const department = cleanText(input.department, 120);
    const academicYear = role === 'user' ? cleanText(input.academic_year, 32) : '';
    if (!username || !/^[\p{L}\p{N}_.-]+$/u.test(username))
      throw new HttpError(400, 'กรุณากรอกชื่อผู้ใช้ให้ถูกต้อง');
    if (!name) throw new HttpError(400, 'กรุณากรอกชื่อ-นามสกุล');
    if (password.length < 8) throw new HttpError(400, 'รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร');
    try {
      return publicUser(
        userRepository.create({
          username,
          name,
          passwordHash: bcrypt.hashSync(password, 12),
          role,
          department,
          academicYear,
        }),
      );
    } catch (error) {
      if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') throw new HttpError(409, 'ชื่อผู้ใช้นี้ถูกใช้แล้ว');
      throw error;
    }
  },
  update(id, input, actor) {
    const user = userRepository.findById(id);
    if (!user) throw new HttpError(404, 'ไม่พบบัญชีผู้ใช้');
    if (id === actor.id && input.active === false)
      throw new HttpError(400, 'ไม่สามารถปิดบัญชีที่กำลังใช้งานได้');
    const name = input.name === undefined ? user.name : cleanText(input.name, 120);
    const department =
      input.department === undefined ? user.department : cleanText(input.department, 120);
    const active = input.active === undefined ? user.active : input.active ? 1 : 0;
    const role = ['admin', 'user'].includes(input.role) ? input.role : user.role;
    const academicYear =
      role === 'user' ? cleanText(input.academic_year ?? user.academic_year, 32) : '';
    if (
      user.role === 'admin' &&
      user.active &&
      (active === 0 || role !== 'admin') &&
      userRepository.countActiveAdmins() <= 1
    )
      throw new HttpError(400, 'ไม่สามารถปิดใช้งานหรือเปลี่ยนสิทธิ์ของผู้ดูแลระบบคนสุดท้ายได้');
    return publicUser(
      userRepository.update(id, {
        name: name || user.name,
        department,
        academicYear,
        active,
        role,
      }),
    );
  },
  delete(id, actor) {
    const user = userRepository.findById(id);
    if (!user) throw new HttpError(404, 'ไม่พบบัญชีผู้ใช้');
    if (id === actor.id) throw new HttpError(400, 'ไม่สามารถลบบัญชีที่กำลังใช้งานได้');
    if (user.role === 'admin' && user.active && userRepository.countActiveAdmins() <= 1)
      throw new HttpError(400, 'ไม่สามารถลบผู้ดูแลระบบคนสุดท้ายได้');
    if (!userRepository.delete(id)) throw new HttpError(404, 'ไม่พบบัญชีผู้ใช้');
    return { ok: true };
  },
  updateProfile(id, input) {
    const user = userRepository.findById(id);
    if (!user) throw new HttpError(404, 'ไม่พบบัญชีผู้ใช้');
    const name = cleanText(input.name ?? user.name, 120);
    const isAdmin = user.role === 'admin';
    const position = isAdmin ? cleanText(input.position ?? user.position, 120) : '';
    const department = cleanText(input.department ?? user.department, 120);
    const branch = isAdmin ? '' : cleanText(input.branch ?? user.branch, 120);
    const faculty = isAdmin ? '' : cleanText(input.faculty ?? user.faculty, 120);
    const academicYear = isAdmin ? '' : cleanText(input.academic_year ?? user.academic_year, 32);
    const skills = isAdmin ? '' : cleanText(input.skills ?? user.skills, 2000);
    const internshipGoals = isAdmin
      ? ''
      : cleanText(input.internship_goals ?? user.internship_goals, 2000);
    const expectedOutcomes = isAdmin
      ? ''
      : cleanText(input.expected_outcomes ?? user.expected_outcomes, 2000);
    const avatarData = input.avatar_data ?? user.avatar_data ?? '';
    if (!name) throw new HttpError(400, 'กรุณากรอกชื่อ-นามสกุล');
    if (
      typeof avatarData !== 'string' ||
      avatarData.length > 2_100_000 ||
      (avatarData &&
        !/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(avatarData))
    )
      throw new HttpError(400, 'รูปโปรไฟล์ต้องเป็น PNG, JPG หรือ WebP และมีขนาดไม่เกิน 1.5 MB');
    return publicUser(
      userRepository.updateProfile(id, {
        name,
        position,
        department,
        branch,
        faculty,
        academicYear,
        avatarData,
        skills,
        internshipGoals,
        expectedOutcomes,
      }),
    );
  },
  setPassword(id, password) {
    if (typeof password !== 'string' || password.length < 8)
      throw new HttpError(400, 'รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร');
    if (!userRepository.updatePassword(id, bcrypt.hashSync(password, 12)))
      throw new HttpError(404, 'ไม่พบบัญชีผู้ใช้');
    sessionRepository.deleteForUser(id);
  },
};
