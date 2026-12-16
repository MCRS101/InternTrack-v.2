import { db } from '../config/database.js';

export const registrationRepository = {
  list() {
    return db
      .prepare(
        'SELECT id,username,name,department,academic_year,created_at FROM registration_requests ORDER BY created_at,id',
      )
      .all();
  },
  create({ username, name, passwordHash, department, academicYear }) {
    return db
      .prepare(
        'INSERT INTO registration_requests (username,name,password_hash,department,academic_year) VALUES (?,?,?,?,?)',
      )
      .run(username, name, passwordHash, department, academicYear).lastInsertRowid;
  },
  find(id) {
    return db.prepare('SELECT * FROM registration_requests WHERE id=?').get(id);
  },
  approve(id) {
    const approveTransaction = db.transaction((request) => {
      const result = db
        .prepare(
          "INSERT INTO users (username,name,password_hash,role,department,academic_year) VALUES (?,?,?,'user',?,?)",
        )
        .run(
          request.username,
          request.name,
          request.password_hash,
          request.department,
          request.academic_year,
        );
      db.prepare('DELETE FROM registration_requests WHERE id=?').run(id);
      return result.lastInsertRowid;
    });
    const request = this.find(id);
    if (!request) return null;
    return approveTransaction(request);
  },
  reject(id) {
    return db.prepare('DELETE FROM registration_requests WHERE id=?').run(id).changes > 0;
  },
  usernameExists(username) {
    return Boolean(
      db
        .prepare(
          'SELECT 1 FROM users WHERE username=? UNION ALL SELECT 1 FROM registration_requests WHERE username=? LIMIT 1',
        )
        .get(username, username),
    );
  },
};
