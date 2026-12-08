import { db } from '../config/database.js';
export const userRepository = {
  findActiveByUsername(username) {
    return db.prepare('SELECT * FROM users WHERE username = ? AND active = 1').get(username);
  },
  findActiveById(id) {
    return db.prepare('SELECT * FROM users WHERE id = ? AND active = 1').get(id);
  },
  findById(id) {
    return db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  },
  list() {
    return db
      .prepare(
        'SELECT id, username, name, role, position, department, branch, faculty, academic_year, skills, internship_goals, expected_outcomes, active, created_at FROM users ORDER BY role, name',
      )
      .all();
  },
  listForExport() {
    return db
      .prepare(
        "SELECT id, username, name, role, academic_year, active FROM users WHERE role='user' ORDER BY academic_year DESC, name",
      )
      .all();
  },
  countActiveInterns() {
    return db.prepare("SELECT COUNT(*) AS count FROM users WHERE role='user' AND active=1").get()
      .count;
  },
  hourSummaryRows() {
    return db
      .prepare(
        `SELECT u.id AS user_id,u.name,u.username,u.active,u.academic_year,
          e.work_date,e.clock_in,e.clock_out,e.paused_seconds,e.approval_status
        FROM users u
        LEFT JOIN time_entries e ON e.user_id=u.id
        WHERE u.role='user'
        ORDER BY u.name,e.work_date,e.id`,
      )
      .all();
  },
  countActiveAdmins() {
    return db.prepare("SELECT COUNT(*) AS count FROM users WHERE role='admin' AND active=1").get()
      .count;
  },
  create({ username, name, passwordHash, role, department, academicYear }) {
    const result = db
      .prepare(
        'INSERT INTO users (username, name, password_hash, role, department, academic_year) VALUES (?, ?, ?, ?, ?, ?)',
      )
      .run(username, name, passwordHash, role, department, academicYear);
    return this.findById(result.lastInsertRowid);
  },
  update(id, { name, department, academicYear, active, role }) {
    db.prepare(
      'UPDATE users SET name=?, department=?, academic_year=?, active=?, role=? WHERE id=?',
    ).run(name, department, academicYear, active, role, id);
    return this.findById(id);
  },
  delete(id) {
    return db.prepare('DELETE FROM users WHERE id=?').run(id).changes > 0;
  },
  updateProfile(
    id,
    {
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
    },
  ) {
    db.prepare(
      'UPDATE users SET name=?,position=?,department=?,branch=?,faculty=?,academic_year=?,avatar_data=?,skills=?,internship_goals=?,expected_outcomes=? WHERE id=?',
    ).run(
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
      id,
    );
    return this.findById(id);
  },
  updatePassword(id, hash) {
    return db.prepare('UPDATE users SET password_hash=? WHERE id=?').run(hash, id).changes > 0;
  },
};
