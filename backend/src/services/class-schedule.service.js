import { classScheduleRepository } from '../repositories/class-schedule.repository.js';
import { userRepository } from '../repositories/user.repository.js';
import { cleanText } from '../utils/text.js';
import { HttpError } from '../utils/http-error.js';

const validTime = (value) => typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
const validate = (input, current = {}) => {
  const weekday = Number(input.weekday ?? current.weekday);
  const courseName = cleanText(input.course_name ?? current.course_name, 160);
  const startTime = input.start_time ?? current.start_time;
  const endTime = input.end_time ?? current.end_time;
  const location = cleanText(input.location ?? current.location, 160);
  const note = cleanText(input.note ?? current.note, 1000);
  if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6)
    throw new HttpError(400, 'กรุณาเลือกวันเรียนให้ถูกต้อง');
  if (!courseName) throw new HttpError(400, 'กรุณากรอกชื่อวิชา');
  if (!validTime(startTime) || !validTime(endTime) || endTime <= startTime)
    throw new HttpError(400, 'กรุณากรอกเวลาเริ่มและเลิกให้ถูกต้อง');
  return { weekday, courseName, startTime, endTime, location, note };
};

export const classScheduleService = {
  list(user, requestedUserId) {
    if (user.role !== 'admin') return classScheduleRepository.list(user.id);
    if (requestedUserId === undefined || requestedUserId === '' || requestedUserId === 'all')
      return classScheduleRepository.list();
    const userId = Number(requestedUserId);
    const target = userRepository.findById(userId);
    if (!Number.isInteger(userId) || !target || target.role !== 'user')
      throw new HttpError(404, 'ไม่พบผู้ฝึกงานที่เลือก');
    return classScheduleRepository.list(userId);
  },
  create(user, input) {
    if (user.role !== 'user') throw new HttpError(403, 'เฉพาะผู้ฝึกงานเท่านั้นที่เพิ่มตารางเรียนได้');
    return classScheduleRepository.create(user.id, validate(input));
  },
  update(user, id, input) {
    if (user.role !== 'user') throw new HttpError(403, 'เฉพาะเจ้าของตารางเท่านั้นที่แก้ไขได้');
    const current = classScheduleRepository.find(id, user.id);
    if (!current) throw new HttpError(404, 'ไม่พบรายการตารางเรียนนี้');
    return classScheduleRepository.update(id, user.id, validate(input, current));
  },
  delete(user, id) {
    if (user.role !== 'user') throw new HttpError(403, 'เฉพาะเจ้าของตารางเท่านั้นที่ลบได้');
    if (!classScheduleRepository.delete(id, user.id)) throw new HttpError(404, 'ไม่พบรายการตารางเรียนนี้');
    return { ok: true };
  },
};
