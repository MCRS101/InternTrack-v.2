export function workedHours(clockIn, clockOut, pausedSeconds = 0) {
  if (!clockIn || !clockOut) return 0;
  const toMinutes = (value) => {
    const [hour, minute] = value.slice(0, 5).split(':').map(Number);
    return hour * 60 + minute;
  };
  const start = toMinutes(clockIn);
  const end = toMinutes(clockOut);
  const grossMinutes = Math.max(0, end - start);
  const lunchMinutes = Math.max(0, Math.min(end, 13 * 60) - Math.max(start, 12 * 60));
  return (
    Math.max(0, grossMinutes * 60 - lunchMinutes * 60 - Math.max(0, pausedSeconds || 0)) / 3600
  );
}
