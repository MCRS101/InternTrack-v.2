import { entryRepository } from '../repositories/entry.repository.js';
import { userRepository } from '../repositories/user.repository.js';
import { workPlanRepository } from '../repositories/work-plan.repository.js';
import { cleanText } from '../utils/text.js';
import { HttpError } from '../utils/http-error.js';
import {
  bangkokDate,
  bangkokDateOffset,
  bangkokDateTime,
  bangkokTime,
  pauseSecondsOutsideLunch,
  workedSeconds,
} from '../utils/attendance-time.js';

const today = () => bangkokDate();
const timeNow = () => bangkokTime();
const dateWithinApprovalWindow = (workDate) => {
  const oldest = bangkokDateOffset(-3);
  return workDate >= oldest && workDate <= today();
};
const assertAttendanceOpen = () => {
  const settings = entryRepository.getSettings();
  if (!settings.attendance_enabled) throw new HttpError(403, 'ผู้ดูแลระบบปิดรับลงเวลาอยู่');
  const now = timeNow();
  if (now < settings.attendance_start || now > settings.attendance_end)
    throw new HttpError(
      403,
      `ลงเวลาได้ระหว่าง ${settings.attendance_start} ถึง ${settings.attendance_end} น.`,
    );
};
export const entryService = {
  autoCloseOverdue() {
    const currentDate = today();
    const currentTime = timeNow();
    for (const entry of entryRepository.listOpenEntries()) {
      if (
        entry.work_date > currentDate ||
        (entry.work_date === currentDate && currentTime < '18:30')
      )
        continue;
      const pauseEnd = `${entry.work_date} 16:00:00`;
      const pausedSeconds = pauseSecondsOutsideLunch(
        entry.work_date,
        entry.pause_started_at,
        pauseEnd,
      );
      entryRepository.clockOut(entry.id, '16:00', '', pausedSeconds);
    }
  },
  list(user, query) {
    entryService.autoCloseOverdue();
    const month = /^\d{4}-\d{2}$/.test(query.month || '') ? query.month : undefined;
    const requestedId = Number(query.userId);
    const userId = user.role === 'admin' ? requestedId || undefined : user.id;
    return entryRepository.list({ userId, month });
  },
  exportForUser(user, requestedId) {
    if (user.role === 'admin' && !Number.isInteger(requestedId))
      throw new HttpError(400, 'กรุณาเลือกผู้ใช้งาน');
    const userId = user.role === 'admin' ? requestedId : user.id;
    const target = userRepository.findById(userId);
    if (!target || (user.role === 'admin' && target.role !== 'user'))
      throw new HttpError(404, 'ไม่พบบัญชีผู้ใช้งาน');
    const entries = entryRepository.listForExport({ userId });
    const plans = workPlanRepository.listForExport(userId);
    return {
      user: {
        name: target.name,
        username: target.username,
        role: target.role,
        department: target.department,
        faculty: target.faculty,
        branch: target.branch,
        academic_year: target.academic_year,
      },
      entries,
      plans,
      summary: {
        approved_days: entries.filter((entry) => entry.approval_status === 'approved').length,
        approved_hours: Number(
          entries
            .reduce(
              (sum, entry) =>
                sum + (entry.approval_status === 'approved' ? entry.worked_hours || 0 : 0),
              0,
            )
            .toFixed(2),
        ),
      },
    };
  },
  clockIn(user) {
    if (timeNow() >= '18:30') throw new HttpError(403, 'หมดเวลาลงงานวันนี้ ระบบปิดรายการเวลาแล้ว');
    assertAttendanceOpen();
    try {
      return entryRepository.createClockIn(user.id, today(), timeNow(), '');
    } catch (error) {
      if (error.code === 'SQLITE_CONSTRAINT_UNIQUE')
        throw new HttpError(409, 'คุณลงเวลาเข้างานวันนี้แล้ว');
      throw error;
    }
  },
  clockOut(user, note) {
    // Do not strand a user who clocked in before an admin closed attendance.
    const now = new Date();
    const workDate = bangkokDate(now);
    const entry = entryRepository.findForUserAndDate(user.id, workDate);
    if (!entry?.clock_in) throw new HttpError(400, 'กรุณาลงเวลาเข้างานก่อน');
    if (entry.clock_out) throw new HttpError(409, 'คุณลงเวลาออกงานวันนี้แล้ว');
    const actualTime = bangkokTime(now);
    const clockOutTime = actualTime >= '18:30' ? '16:00' : actualTime;
    const pauseEnd = `${workDate} ${clockOutTime}:00`;
    const pausedSeconds = pauseSecondsOutsideLunch(workDate, entry.pause_started_at, pauseEnd);
    return entryRepository.clockOut(entry.id, clockOutTime, cleanText(note, 500), pausedSeconds);
  },
  pause(user) {
    entryService.autoCloseOverdue();
    const entry = entryRepository.findForUserAndDate(user.id, today());
    if (!entry?.clock_in) throw new HttpError(400, 'กรุณาลงเวลาเข้างานก่อน');
    if (entry.clock_out) throw new HttpError(409, 'รายการวันนี้สิ้นสุดแล้ว');
    if (entry.pause_started_at) throw new HttpError(409, 'กำลังพักอยู่แล้ว');
    if (!entryRepository.pause(entry.id, bangkokDateTime()))
      throw new HttpError(409, 'ไม่สามารถเริ่มพักได้ กรุณาลองใหม่');
    return entryRepository.findForUserAndDate(user.id, today());
  },
  resume(user) {
    entryService.autoCloseOverdue();
    const entry = entryRepository.findForUserAndDate(user.id, today());
    if (!entry?.clock_in) throw new HttpError(400, 'กรุณาลงเวลาเข้างานก่อน');
    if (entry.clock_out) throw new HttpError(409, 'รายการวันนี้สิ้นสุดแล้ว');
    if (!entry.pause_started_at) throw new HttpError(409, 'ขณะนี้ไม่ได้อยู่ระหว่างพัก');
    const pausedSeconds = pauseSecondsOutsideLunch(
      entry.work_date,
      entry.pause_started_at,
      bangkokDateTime(),
    );
    if (!entryRepository.resume(entry.id, pausedSeconds))
      throw new HttpError(409, 'ไม่สามารถเริ่มฝึกต่อได้ กรุณาลองใหม่');
    return entryRepository.findForUserAndDate(user.id, today());
  },
  approve(id, admin, times = {}) {
    const entry = entryRepository.findById(id);
    if (!entry) throw new HttpError(404, 'ไม่พบบันทึกเวลา');
    if (!entry.clock_out) throw new HttpError(400, 'ต้องรอให้ผู้ใช้ลงเวลาออกก่อนจึงอนุมัติได้');
    if (entry.approval_status !== 'pending') throw new HttpError(409, 'รายการนี้ไม่ได้อยู่ระหว่างรออนุมัติ');
    if (!dateWithinApprovalWindow(entry.work_date))
      throw new HttpError(400, 'อนุมัติย้อนหลังได้ไม่เกิน 3 วัน');
    const clockIn = times.clock_in ?? entry.clock_in;
    const clockOut = times.clock_out ?? entry.clock_out;
    const validTime = /^([01]\d|2[0-3]):[0-5]\d$/;
    if (!validTime.test(clockIn || '') || !validTime.test(clockOut || ''))
      throw new HttpError(400, 'กรุณาระบุเวลาเข้าและออกในรูปแบบ HH:mm');
    if (clockOut <= clockIn) throw new HttpError(400, 'เวลาออกต้องอยู่หลังเวลาเข้า');
    if (workedSeconds(entry.work_date, clockIn, clockOut, entry.paused_seconds) <= 0)
      throw new HttpError(400, 'ช่วงเวลาฝึกต้องมากกว่าเวลาพักรวม');
    if (!entryRepository.approve(id, admin.id, clockIn, clockOut))
      throw new HttpError(409, 'รายการนี้ไม่ได้อยู่ระหว่างรออนุมัติ');
    return entryRepository.findById(id);
  },
  reject(id, admin, note) {
    const entry = entryRepository.findById(id);
    if (!entry) throw new HttpError(404, 'ไม่พบบันทึกเวลา');
    if (entry.approval_status !== 'pending') throw new HttpError(409, 'รายการนี้ไม่ได้อยู่ระหว่างรออนุมัติ');
    if (!dateWithinApprovalWindow(entry.work_date))
      throw new HttpError(400, 'ดำเนินการย้อนหลังได้ไม่เกิน 3 วัน');
    entryRepository.reject(id, admin.id, cleanText(note, 500));
    return entryRepository.findById(id);
  },
  getSettings() {
    return entryRepository.getSettings();
  },
  updateSettings(input) {
    const validTime = /^([01]\d|2[0-3]):[0-5]\d$/;
    if (
      !validTime.test(input.start || '') ||
      !validTime.test(input.end || '') ||
      input.start >= input.end
    )
      throw new HttpError(400, 'กรุณากำหนดเวลาแบบ HH:mm และเวลาเริ่มต้องก่อนเวลาปิด');
    return entryRepository.updateSettings({
      enabled: input.enabled === true,
      start: input.start,
      end: input.end,
    });
  },
};
