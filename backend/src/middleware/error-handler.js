export function errorHandler(error, _req, res, _next) {
  console.error(error);
  if (error.status) return res.status(error.status).json({ error: error.message });
  res.status(500).json({ error: 'เกิดข้อผิดพลาดภายในระบบ' });
}
