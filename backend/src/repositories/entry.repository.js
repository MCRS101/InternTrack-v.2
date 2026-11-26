import { db } from '../config/database.js';
import { bangkokDate, workedSeconds } from '../utils/attendance-time.js';
export const entryRepository = {
  countToday(date = bangkokDate()) {
    return db.prepare('SELECT COUNT(*) AS count FROM time_entries WHERE work_date=?').get(date)
      .count;
  },
  totalHoursThisMonth() {
    const rows = db
      .prepare(
        "SELECT work_date,clock_in,clock_out,paused_seconds FROM time_entries WHERE approval_status='approved' AND clock_in IS NOT NULL AND clock_out IS NOT NULL AND substr(work_date,1,7)>=?",
      )
      .all(bangkokDate().slice(0, 7));
    return rows.reduce(
      (total, entry) =>
        total +
        workedSeconds(entry.work_date, entry.clock_in, entry.clock_out, entry.paused_seconds) /
          3600,
      0,
    );
  },
  totalHoursForUser(userId) {
    const rows = db
      .prepare(
        "SELECT work_date,clock_in,clock_out,paused_seconds FROM time_entries WHERE user_id=? AND approval_status='approved' AND clock_in IS NOT NULL AND clock_out IS NOT NULL",
      )
      .all(userId);
    return rows.reduce(
      (total, entry) =>
        total +
        workedSeconds(entry.work_date, entry.clock_in, entry.clock_out, entry.paused_seconds) /
          3600,
      0,
    );
  },
  countThisMonthForUser(userId) {
    const month = bangkokDate().slice(0, 7);
    return db
      .prepare(
        "SELECT COUNT(*) AS count FROM time_entries WHERE user_id=? AND approval_status='approved' AND substr(work_date,1,7)=?",
      )
      .get(userId, month).count;
  },
  findForUserAndDate(userId, date) {
    return db
      .prepare('SELECT * FROM time_entries WHERE user_id=? AND work_date=?')
      .get(userId, date);
  },
  findById(id) {
    return db
      .prepare(
        'SELECT e.*,u.name AS user_name,approver.name AS approver_name FROM time_entries e JOIN users u ON u.id=e.user_id LEFT JOIN users approver ON approver.id=e.approved_by WHERE e.id=?',
      )
      .get(id);
  },
  list({ userId, month }) {
    const params = [];
    let query =
      'SELECT e.*, u.name AS user_name, u.username, approver.name AS approver_name FROM time_entries e JOIN users u ON u.id=e.user_id LEFT JOIN users approver ON approver.id=e.approved_by';
    if (userId) {
      query += ' WHERE e.user_id=?';
      params.push(userId);
    }
    if (month) {
      query += params.length ? ' AND' : ' WHERE';
      query += " strftime('%Y-%m',e.work_date)=?";
      params.push(month);
    }
    return db.prepare(`${query} ORDER BY e.work_date DESC, e.id DESC LIMIT 200`).all(...params);
  },
  listForExport({ userId }) {
    return db
      .prepare(
        `SELECT e.id,e.work_date,e.clock_in,e.clock_out,e.paused_seconds,e.note,e.approval_status,e.approval_note,e.approved_at,approver.name AS approver_name
        FROM time_entries e LEFT JOIN users approver ON approver.id=e.approved_by WHERE e.user_id=? ORDER BY e.work_date,e.id`,
      )
      .all(userId)
      .map((entry) => ({
        ...entry,
        worked_hours:
          entry.clock_in && entry.clock_out
            ? workedSeconds(
                entry.work_date,
                entry.clock_in,
                entry.clock_out,
                entry.paused_seconds,
              ) / 3600
            : null,
      }));
  },
  createClockIn(userId, date, time, note) {
    const result = db
      .prepare(
        "INSERT INTO time_entries (user_id,work_date,clock_in,note,approval_status) VALUES (?,?,?,?,'pending')",
      )
      .run(userId, date, time, note);
    return db.prepare('SELECT * FROM time_entries WHERE id=?').get(result.lastInsertRowid);
  },
  clockOut(id, time, note, addedPausedSeconds = 0) {
    db.prepare(
      "UPDATE time_entries SET clock_out=?,paused_seconds=paused_seconds+?,pause_started_at=NULL,note=CASE WHEN ?!='' THEN ? ELSE note END WHERE id=?",
    ).run(time, addedPausedSeconds, note, note, id);
    return db.prepare('SELECT * FROM time_entries WHERE id=?').get(id);
  },
  listOpenEntries() {
    return db
      .prepare(
        'SELECT id,work_date,clock_in,pause_started_at FROM time_entries WHERE clock_out IS NULL AND clock_in IS NOT NULL',
      )
      .all();
  },
  pause(id, timestamp) {
    return (
      db
        .prepare(
          'UPDATE time_entries SET pause_started_at=? WHERE id=? AND clock_out IS NULL AND pause_started_at IS NULL',
        )
        .run(timestamp, id).changes > 0
    );
  },
  resume(id, addedPausedSeconds) {
    return (
      db
        .prepare(
          'UPDATE time_entries SET paused_seconds=paused_seconds+?,pause_started_at=NULL WHERE id=? AND clock_out IS NULL AND pause_started_at IS NOT NULL',
        )
        .run(addedPausedSeconds, id).changes > 0
    );
  },
  pendingCount(oldestDate) {
    return db
      .prepare(
        "SELECT COUNT(*) AS count FROM time_entries WHERE approval_status='pending' AND clock_out IS NOT NULL AND work_date>=?",
      )
      .get(oldestDate).count;
  },
  approve(id, adminId, clockIn, clockOut) {
    return (
      db
        .prepare(
          "UPDATE time_entries SET clock_in=?,clock_out=?,approval_status='approved',approved_by=?,approved_at=datetime('now','localtime'),approval_note='' WHERE id=? AND approval_status='pending'",
        )
        .run(clockIn, clockOut, adminId, id).changes > 0
    );
  },
  reject(id, adminId, note) {
    return (
      db
        .prepare(
          "UPDATE time_entries SET approval_status='rejected',approved_by=?,approved_at=datetime('now','localtime'),approval_note=? WHERE id=? AND approval_status='pending'",
        )
        .run(adminId, note, id).changes > 0
    );
  },
  getSettings() {
    return db
      .prepare(
        'SELECT attendance_enabled,attendance_start,attendance_end,updated_at FROM system_settings WHERE id=1',
      )
      .get();
  },
  updateSettings({ enabled, start, end }) {
    db.prepare(
      "UPDATE system_settings SET attendance_enabled=?,attendance_start=?,attendance_end=?,updated_at=datetime('now','localtime') WHERE id=1",
    ).run(enabled ? 1 : 0, start, end);
    return this.getSettings();
  },
};
