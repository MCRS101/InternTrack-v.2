import { entryRepository } from '../repositories/entry.repository.js';
import { userRepository } from '../repositories/user.repository.js';
import { bangkokDate, bangkokDateOffset } from '../utils/attendance-time.js';
import { workedSeconds } from '../utils/attendance-time.js';
export const dashboardService = {
  getFor(user) {
    const attendance = entryRepository.getSettings();
    if (user.role === 'admin') {
      const byUser = new Map();
      for (const row of userRepository.hourSummaryRows()) {
        if (!byUser.has(row.user_id))
          byUser.set(row.user_id, {
            id: row.user_id,
            name: row.name,
            username: row.username,
            academicYear: row.academic_year || '',
            active: Boolean(row.active),
            approvedHours: 0,
            pendingCount: 0,
          });
        const summary = byUser.get(row.user_id);
        if (!row.work_date || !row.clock_in || !row.clock_out) continue;
        if (row.approval_status === 'approved')
          summary.approvedHours +=
            workedSeconds(row.work_date, row.clock_in, row.clock_out, row.paused_seconds) / 3600;
        if (row.approval_status === 'pending') summary.pendingCount += 1;
      }
      return {
        users: userRepository.countActiveInterns(),
        today: entryRepository.countToday(),
        hours: Number(entryRepository.totalHoursThisMonth().toFixed(1)),
        pending: entryRepository.pendingCount(bangkokDateOffset(-3)),
        hourSummary: [...byUser.values()]
          .map((summary) => ({ ...summary, approvedHours: Number(summary.approvedHours.toFixed(1)) }))
          .sort((a, b) => b.approvedHours - a.approvedHours || a.name.localeCompare(b.name, 'th')),
        attendance,
      };
    }
    const today = entryRepository.findForUserAndDate(user.id, bangkokDate());
    return {
      hours: Number(entryRepository.totalHoursForUser(user.id).toFixed(1)),
      monthDays: entryRepository.countThisMonthForUser(user.id),
      today: today || null,
      attendance,
    };
  },
};
