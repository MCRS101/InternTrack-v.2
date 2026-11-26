import { entryRepository } from '../repositories/entry.repository.js';
import { userRepository } from '../repositories/user.repository.js';
import { bangkokDate, bangkokDateOffset } from '../utils/attendance-time.js';
export const dashboardService = {
  getFor(user) {
    const attendance = entryRepository.getSettings();
    if (user.role === 'admin')
      return {
        users: userRepository.countActiveInterns(),
        today: entryRepository.countToday(),
        hours: Number(entryRepository.totalHoursThisMonth().toFixed(1)),
        pending: entryRepository.pendingCount(bangkokDateOffset(-3)),
        attendance,
      };
    const today = entryRepository.findForUserAndDate(user.id, bangkokDate());
    return {
      hours: Number(entryRepository.totalHoursForUser(user.id).toFixed(1)),
      monthDays: entryRepository.countThisMonthForUser(user.id),
      today: today || null,
      attendance,
    };
  },
};
