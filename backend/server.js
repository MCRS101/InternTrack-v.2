import { env } from './src/config/env.js';
import { createApp } from './src/app.js';
import { closeDatabase } from './src/config/database.js';
import { entryService } from './src/services/entry.service.js';

const server = createApp().listen(env.port, () => {
  console.log(`API พร้อมใช้งานที่ http://localhost:${env.port}`);
  console.log(`Health check: http://localhost:${env.port}/api/health`);
});
const autoCheckoutTimer = setInterval(() => {
  try {
    entryService.autoCloseOverdue();
  } catch (error) {
    console.error('ไม่สามารถปิดรายการลงเวลาที่ค้างได้', error);
  }
}, 15_000);
autoCheckoutTimer.unref();

const shutdown = (signal) => {
  console.log(`\n${signal}: กำลังปิดระบบ...`);
  clearInterval(autoCheckoutTimer);
  server.close(() => {
    closeDatabase();
    process.exit(0);
  });
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
