import { db } from '../config/database.js';

export const workPlanRepository = {
  listAttachmentMetadata(planId) {
    return db
      .prepare(
        'SELECT id,plan_id,file_name,mime_type,file_size,created_at FROM work_plan_attachments WHERE plan_id=? ORDER BY id',
      )
      .all(planId);
  },
  findAttachment(id, planId) {
    return db
      .prepare('SELECT * FROM work_plan_attachments WHERE id=? AND plan_id=?')
      .get(id, planId);
  },
  addAttachment(planId, { fileName, mimeType, fileData }) {
    const result = db
      .prepare(
        'INSERT INTO work_plan_attachments (plan_id,file_name,mime_type,file_size,file_data) VALUES (?,?,?,?,?)',
      )
      .run(planId, fileName, mimeType, fileData.length, fileData);
    return db
      .prepare('SELECT id,plan_id,file_name,mime_type,file_size,created_at FROM work_plan_attachments WHERE id=?')
      .get(result.lastInsertRowid);
  },
  deleteAttachment(id, planId) {
    return db
      .prepare('DELETE FROM work_plan_attachments WHERE id=? AND plan_id=?')
      .run(id, planId).changes > 0;
  },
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
      .all(userId, lastDate, firstDate)
      .map((plan) => ({ ...plan, attachments: this.listAttachmentMetadata(plan.id) }));
  },
  listAll(firstDate, lastDate) {
    return db
      .prepare(
        'SELECT p.*,u.name AS user_name FROM work_plans p JOIN users u ON u.id=p.user_id WHERE p.start_date<=? AND p.end_date>=? ORDER BY p.start_date,p.start_time,u.name,p.id',
      )
      .all(lastDate, firstDate)
      .map((plan) => ({ ...plan, attachments: this.listAttachmentMetadata(plan.id) }));
  },
  find(id, userId) {
    return db.prepare('SELECT * FROM work_plans WHERE id=? AND user_id=?').get(id, userId);
  },
  findAny(id) {
    return db.prepare('SELECT * FROM work_plans WHERE id=?').get(id);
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
