import { db } from '../config/database.js';

const fields = `s.id,s.user_id,s.weekday,s.course_name,s.start_time,s.end_time,s.location,s.note,
  s.created_at,s.updated_at,u.name AS user_name,u.username`;

export const classScheduleRepository = {
  list(userId) {
    const query = userId
      ? db.prepare(`SELECT ${fields} FROM class_schedules s JOIN users u ON u.id=s.user_id WHERE s.user_id=? ORDER BY s.weekday,s.start_time,s.id`)
      : db.prepare(`SELECT ${fields} FROM class_schedules s JOIN users u ON u.id=s.user_id WHERE u.role='user' ORDER BY u.name,s.weekday,s.start_time,s.id`);
    return userId ? query.all(userId) : query.all();
  },
  find(id, userId) {
    return db.prepare('SELECT * FROM class_schedules WHERE id=? AND user_id=?').get(id, userId);
  },
  create(userId, schedule) {
    const result = db.prepare(
      'INSERT INTO class_schedules (user_id,weekday,course_name,start_time,end_time,location,note) VALUES (?,?,?,?,?,?,?)',
    ).run(userId, schedule.weekday, schedule.courseName, schedule.startTime, schedule.endTime, schedule.location, schedule.note);
    return this.getById(result.lastInsertRowid);
  },
  update(id, userId, schedule) {
    const result = db.prepare(
      "UPDATE class_schedules SET weekday=?,course_name=?,start_time=?,end_time=?,location=?,note=?,updated_at=datetime('now','localtime') WHERE id=? AND user_id=?",
    ).run(schedule.weekday, schedule.courseName, schedule.startTime, schedule.endTime, schedule.location, schedule.note, id, userId);
    return result.changes ? this.getById(id) : null;
  },
  getById(id) {
    return db.prepare(`SELECT ${fields} FROM class_schedules s JOIN users u ON u.id=s.user_id WHERE s.id=?`).get(id);
  },
  delete(id, userId) {
    return db.prepare('DELETE FROM class_schedules WHERE id=? AND user_id=?').run(id, userId).changes > 0;
  },
};
