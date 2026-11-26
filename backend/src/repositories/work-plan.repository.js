import { db } from '../config/database.js';

export const workPlanRepository = {
  listForExport(userId) {
    return db
      .prepare(
        'SELECT id,activity_type,title,description,start_date,end_date,start_time,end_time,color FROM work_plans WHERE user_id=? ORDER BY start_date,start_time,id',
      )
      .all(userId);
  },
  list(userId, firstDate, lastDate) {
    return db
      .prepare(
        'SELECT p.*,u.name AS user_name FROM work_plans p JOIN users u ON u.id=p.user_id WHERE p.user_id=? AND p.start_date<=? AND p.end_date>=? ORDER BY p.start_date,p.start_time,p.id',
      )
      .all(userId, lastDate, firstDate);
  },
  listAll(firstDate, lastDate) {
    return db
      .prepare(
        'SELECT p.*,u.name AS user_name FROM work_plans p JOIN users u ON u.id=p.user_id WHERE p.start_date<=? AND p.end_date>=? ORDER BY p.start_date,p.start_time,u.name,p.id',
      )
      .all(lastDate, firstDate);
  },
  find(id, userId) {
    return db.prepare('SELECT * FROM work_plans WHERE id=? AND user_id=?').get(id, userId);
  },
  create(userId, plan) {
    const result = db
      .prepare(
        'INSERT INTO work_plans (user_id,activity_type,title,description,start_date,end_date,start_time,end_time,color) VALUES (?,?,?,?,?,?,?,?,?)',
      )
      .run(
        userId,
        plan.activityType,
        plan.title,
        plan.description,
        plan.startDate,
        plan.endDate,
        plan.startTime,
        plan.endTime,
        plan.color,
      );
    return this.find(result.lastInsertRowid, userId);
  },
  update(id, userId, plan) {
    const result = db
      .prepare(
        "UPDATE work_plans SET activity_type=?,title=?,description=?,start_date=?,end_date=?,start_time=?,end_time=?,color=?,updated_at=datetime('now','localtime') WHERE id=? AND user_id=?",
      )
      .run(
        plan.activityType,
        plan.title,
        plan.description,
        plan.startDate,
        plan.endDate,
        plan.startTime,
        plan.endTime,
        plan.color,
        id,
        userId,
      );
    return result.changes ? this.find(id, userId) : null;
  },
  delete(id, userId) {
    return (
      db.prepare('DELETE FROM work_plans WHERE id=? AND user_id=?').run(id, userId).changes > 0
    );
  },
};
