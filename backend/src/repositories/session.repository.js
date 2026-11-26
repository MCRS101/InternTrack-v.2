import { db } from '../config/database.js';
export const sessionRepository = {
  create(userId, token) {
    db.prepare(
      "INSERT INTO sessions (user_id, token_hash, expires_at) VALUES (?, ?, datetime('now','localtime','+12 hours'))",
    ).run(userId, token);
  },
  isValid(userId, token) {
    return Boolean(
      db
        .prepare(
          "SELECT id FROM sessions WHERE user_id=? AND token_hash=? AND expires_at>datetime('now','localtime')",
        )
        .get(userId, token),
    );
  },
  deleteToken(token) {
    db.prepare('DELETE FROM sessions WHERE token_hash=?').run(token);
  },
  deleteForUser(userId) {
    db.prepare('DELETE FROM sessions WHERE user_id=?').run(userId);
  },
};
