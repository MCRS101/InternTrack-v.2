import { workPlanRepository } from '../repositories/work-plan.repository.js';
import { cleanText } from '../utils/text.js';
import { HttpError } from '../utils/http-error.js';

const validDate = (value) => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T12:00:00`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};
const validTime = (value) => typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
const colors = new Set(['sage', 'blue', 'amber', 'purple', 'rose']);
const activityLabels = {
  documents: 'ส่งเอกสาร',
  copy_documents: 'ถ่ายเอกสาร / สแกนเอกสาร',
  filing: 'จัดเรียงและจัดเก็บเอกสาร',
  data_entry: 'คีย์ข้อมูล',
  coordination: 'ประสานงาน / รับโทรศัพท์',
  service: 'ต้อนรับ / ให้บริการ',
  project_support: 'ช่วยงานโครงการ',
  meeting: 'เข้าร่วมประชุม / อบรม',
};
const activityTypes = new Set([...Object.keys(activityLabels), 'other']);
const assertUser = (user) => {
  if (user.role !== 'user') throw new HttpError(403, 'ปฏิทินแผนงานสำหรับบัญชีผู้ฝึกงานเท่านั้น');
};
const validate = (input, current = {}) => {
  const activityType = activityTypes.has(input.activity_type ?? current.activity_type)
    ? (input.activity_type ?? current.activity_type)
    : 'other';
  const title =
    activityType === 'other'
      ? cleanText(input.title ?? current.title, 160)
      : activityLabels[activityType];
  const description = cleanText(input.description ?? current.description, 2000);
  const startDate = input.start_date ?? current.start_date;
  const endDate = input.end_date ?? current.end_date;
  const startTime = input.start_time ?? current.start_time ?? '09:00';
  const endTime = input.end_time ?? current.end_time ?? '17:00';
  const color = colors.has(input.color ?? current.color) ? (input.color ?? current.color) : 'sage';
  if (!title) throw new HttpError(400, 'กรุณาระบุชื่องาน');
  if (!validDate(startDate) || !validDate(endDate)) throw new HttpError(400, 'กรุณาระบุวันที่ให้ถูกต้อง');
  if (endDate < startDate) throw new HttpError(400, 'วันสิ้นสุดต้องไม่อยู่ก่อนวันเริ่มต้น');
  if (!validTime(startTime) || !validTime(endTime) || endTime <= startTime)
    throw new HttpError(400, 'กรุณาระบุเวลาเริ่มและสิ้นสุดให้ถูกต้อง');
  return { activityType, title, description, startDate, endDate, startTime, endTime, color };
};
const monthRange = (value) => {
  const localMonth = new Date().toLocaleDateString('en-CA').slice(0, 7);
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(value || '') ? value : localMonth;
  const [year, monthNumber] = month.split('-').map(Number);
  const lastDay = new Date(year, monthNumber, 0).getDate();
  return { firstDate: `${month}-01`, lastDate: `${month}-${String(lastDay).padStart(2, '0')}` };
};

export const workPlanService = {
  list(user, month) {
    const { firstDate, lastDate } = monthRange(month);
    if (user.role === 'admin') return workPlanRepository.listAll(firstDate, lastDate);
    return workPlanRepository.list(user.id, firstDate, lastDate);
  },
  create(user, input) {
    assertUser(user);
    return workPlanRepository.create(user.id, validate(input));
  },
  update(user, id, input) {
    assertUser(user);
    const current = workPlanRepository.find(id, user.id);
    if (!current) throw new HttpError(404, 'ไม่พบแผนงานนี้');
    return workPlanRepository.update(id, user.id, validate(input, current));
  },
  delete(user, id) {
    assertUser(user);
    if (!workPlanRepository.delete(id, user.id)) throw new HttpError(404, 'ไม่พบแผนงานนี้');
    return { ok: true };
  },
  addAttachment(user, id, input) {
    assertUser(user);
    const plan = workPlanRepository.find(id, user.id);
    if (!plan) throw new HttpError(404, 'ไม่พบแผนงานนี้');
    const fileData = Buffer.isBuffer(input.fileData) ? input.fileData : Buffer.alloc(0);
    const mimeType = String(input.mimeType || '').toLowerCase();
    const allowedTypes = new Set([
      'image/jpeg', 'image/png', 'image/gif', 'image/webp', 'application/pdf', 'text/plain',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    ]);
    if (!fileData.length) throw new HttpError(400, 'ไฟล์ว่างหรืออ่านไฟล์ไม่สำเร็จ');
    if (fileData.length > 8 * 1024 * 1024) throw new HttpError(413, 'ไฟล์ต้องมีขนาดไม่เกิน 8 MB');
    if (!allowedTypes.has(mimeType)) throw new HttpError(400, 'รองรับรูปภาพ, PDF, Word, Excel และไฟล์ข้อความเท่านั้น');
    if (workPlanRepository.listAttachmentMetadata(id).length >= 5)
      throw new HttpError(400, 'แนบไฟล์ได้ไม่เกิน 5 ไฟล์ต่อแผนงาน');
    const fileName = cleanText(input.fileName, 160).replace(/[\\/:*?"<>|]/g, '_');
    if (!fileName) throw new HttpError(400, 'ชื่อไฟล์ไม่ถูกต้อง');
    return workPlanRepository.addAttachment(id, { fileName, mimeType, fileData });
  },
  getAttachment(user, planId, attachmentId) {
    const plan = user.role === 'admin'
      ? workPlanRepository.findAny(planId)
      : workPlanRepository.find(planId, user.id);
    if (!plan) throw new HttpError(404, 'ไม่พบแผนงานนี้');
    const attachment = workPlanRepository.findAttachment(attachmentId, planId);
    if (!attachment) throw new HttpError(404, 'ไม่พบไฟล์แนบนี้');
    return attachment;
  },
  deleteAttachment(user, planId, attachmentId) {
    assertUser(user);
    if (!workPlanRepository.find(planId, user.id)) throw new HttpError(404, 'ไม่พบแผนงานนี้');
    if (!workPlanRepository.deleteAttachment(attachmentId, planId))
      throw new HttpError(404, 'ไม่พบไฟล์แนบนี้');
    return { ok: true };
  },
};
