import Database from 'better-sqlite3';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { readFileSync } from 'node:fs';
import bcrypt from 'bcryptjs';
import { env } from './env.js';

mkdirSync(dirname(env.databasePath), { recursive: true });
export const db = new Database(env.databasePath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.pragma('busy_timeout = 5000');
if (env.autoMigrate) {
  const hasEntries = Boolean(
    db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='time_entries'").get(),
  );
  if (hasEntries) {
    const columns = new Set(
      db
        .prepare('PRAGMA table_info(time_entries)')
        .all()
        .map((column) => column.name),
    );
    if (!columns.has('approval_status'))
      db.exec(
        "ALTER TABLE time_entries ADD COLUMN approval_status TEXT NOT NULL DEFAULT 'approved'",
      );
    if (!columns.has('approved_by'))
      db.exec(
        'ALTER TABLE time_entries ADD COLUMN approved_by INTEGER REFERENCES users(id) ON DELETE SET NULL',
      );
    if (!columns.has('approved_at'))
      db.exec('ALTER TABLE time_entries ADD COLUMN approved_at TEXT');
    if (!columns.has('approval_note'))
      db.exec("ALTER TABLE time_entries ADD COLUMN approval_note TEXT NOT NULL DEFAULT ''");
    if (!columns.has('pause_started_at'))
      db.exec('ALTER TABLE time_entries ADD COLUMN pause_started_at TEXT');
    if (!columns.has('paused_seconds'))
      db.exec('ALTER TABLE time_entries ADD COLUMN paused_seconds INTEGER NOT NULL DEFAULT 0');
  }
  const hasUsers = Boolean(
    db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='users'").get(),
  );
  if (hasUsers) {
    const userColumns = new Set(
      db.prepare('PRAGMA table_info(users)').all().map((column) => column.name),
    );
    if (!userColumns.has('position'))
      db.exec("ALTER TABLE users ADD COLUMN position TEXT NOT NULL DEFAULT ''");
    if (!userColumns.has('branch'))
      db.exec("ALTER TABLE users ADD COLUMN branch TEXT NOT NULL DEFAULT ''");
    if (!userColumns.has('faculty'))
      db.exec("ALTER TABLE users ADD COLUMN faculty TEXT NOT NULL DEFAULT ''");
    if (!userColumns.has('academic_year'))
      db.exec("ALTER TABLE users ADD COLUMN academic_year TEXT NOT NULL DEFAULT ''");
    if (!userColumns.has('avatar_data'))
      db.exec("ALTER TABLE users ADD COLUMN avatar_data TEXT NOT NULL DEFAULT ''");
    if (!userColumns.has('skills'))
      db.exec("ALTER TABLE users ADD COLUMN skills TEXT NOT NULL DEFAULT ''");
    if (!userColumns.has('internship_goals'))
      db.exec("ALTER TABLE users ADD COLUMN internship_goals TEXT NOT NULL DEFAULT ''");
    if (!userColumns.has('expected_outcomes'))
      db.exec("ALTER TABLE users ADD COLUMN expected_outcomes TEXT NOT NULL DEFAULT ''");
  }
  const hasWorkPlans = Boolean(
    db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='work_plans'").get(),
  );
  if (hasWorkPlans) {
    const planColumns = new Set(
      db.prepare('PRAGMA table_info(work_plans)').all().map((column) => column.name),
    );
    if (!planColumns.has('activity_type'))
      db.exec("ALTER TABLE work_plans ADD COLUMN activity_type TEXT NOT NULL DEFAULT 'other'");
  }
  db.exec(readFileSync(new URL('../../schema.sql', import.meta.url), 'utf8'));
} else {
  const existing = new Set(
    db
      .prepare("SELECT name FROM sqlite_master WHERE type='table'")
      .all()
      .map((table) => table.name),
  );
  const required = [
    'users',
    'time_entries',
    'sessions',
    'system_settings',
    'work_plans',
    'work_plan_attachments',
    'registration_requests',
    'class_schedules',
  ];
  const missing = required.filter((table) => !existing.has(table));
  if (missing.length)
    throw new Error(
      `ไม่พบตาราง ${missing.join(', ')} ในฐานข้อมูล ${env.databasePath}; เปิด DB_AUTO_MIGRATE=true หรือรัน backend/schema.sql ใน Navicat`,
    );
  const entryColumns = new Set(
    db
      .prepare('PRAGMA table_info(time_entries)')
      .all()
      .map((column) => column.name),
  );
  if (
    ![
      'approval_status',
      'approved_by',
      'approved_at',
      'approval_note',
      'pause_started_at',
      'paused_seconds',
    ].every((column) =>
      entryColumns.has(column),
    )
  )
    throw new Error(
      'ตาราง time_entries ยังไม่มีคอลัมน์อนุมัติ; สำรองฐานข้อมูลก่อน แล้วรัน backend/schema.sql หรือเปิด DB_AUTO_MIGRATE=true',
    );
  const profileColumns = new Set(
    db.prepare('PRAGMA table_info(users)').all().map((column) => column.name),
  );
  if (
    ![
      'position',
      'branch',
      'faculty',
      'academic_year',
      'avatar_data',
      'skills',
      'internship_goals',
      'expected_outcomes',
    ].every((column) =>
      profileColumns.has(column),
    )
  )
    throw new Error(
      'ตาราง users ยังไม่มีคอลัมน์โปรไฟล์; เปิด DB_AUTO_MIGRATE=true หรือรัน backend/schema.sql ใน Navicat',
    );
  const planColumns = new Set(
    db.prepare('PRAGMA table_info(work_plans)').all().map((column) => column.name),
  );
  if (!planColumns.has('activity_type'))
    throw new Error(
      'ตาราง work_plans ยังไม่มีคอลัมน์ประเภทงาน; เปิด DB_AUTO_MIGRATE=true หรือรัน backend/schema.sql ใน Navicat',
    );
}

if (!db.prepare("SELECT 1 FROM users WHERE role = 'admin' LIMIT 1").get()) {
  db.prepare('INSERT INTO users (username, name, password_hash, role) VALUES (?, ?, ?, ?)').run(
    env.adminUsername,
    env.adminName,
    bcrypt.hashSync(env.adminPassword, 12),
    'admin',
  );
  console.log(`สร้างบัญชี admin เริ่มต้น: ${env.adminUsername}`);
}
export function closeDatabase() {
  if (db.open) db.close();
}
