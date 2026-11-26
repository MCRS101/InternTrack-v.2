import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const backendRoot = fileURLToPath(new URL('../../', import.meta.url));
const projectRoot = resolve(backendRoot, '..');
const requiredSecret = (name, fallback) => {
  const value = process.env[name] || fallback;
  if (process.env.NODE_ENV === 'production' && value === fallback)
    throw new Error(`${name} ต้องถูกกำหนดใน production`);
  return value;
};
export const env = Object.freeze({
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 4000),
  projectRoot,
  databasePath: resolve(projectRoot, process.env.DB_PATH || 'backend/data/internship.sqlite'),
  autoMigrate: process.env.DB_AUTO_MIGRATE !== 'false',
  jwtSecret: requiredSecret('JWT_SECRET', 'local-dev-secret-change-before-deployment'),
  adminUsername: process.env.ADMIN_USERNAME || 'admin',
  adminPassword: process.env.ADMIN_PASSWORD || 'admin1234',
  adminName: process.env.ADMIN_NAME || 'ผู้ดูแลระบบ',
});
