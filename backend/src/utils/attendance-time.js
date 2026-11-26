const bangkokParts = (date, options) =>
  Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Bangkok', ...options })
      .formatToParts(date)
      .filter((part) => part.type !== 'literal')
      .map(({ type, value }) => [type, value]),
  );

export const bangkokDate = (date = new Date()) => {
  const parts = bangkokParts(date, { year: 'numeric', month: '2-digit', day: '2-digit' });
  return `${parts.year}-${parts.month}-${parts.day}`;
};

export const bangkokDateOffset = (days) => {
  const date = new Date(`${bangkokDate()}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};

export const bangkokTime = (date = new Date()) => {
  const parts = bangkokParts(date, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  return `${parts.hour}:${parts.minute}`;
};

export const bangkokDateTime = (date = new Date()) =>
  `${bangkokDate(date)} ${bangkokTime(date)}:${String(date.getSeconds()).padStart(2, '0')}`;

export function pauseSecondsOutsideLunch(workDate, pauseStart, pauseEnd) {
  if (!pauseStart || !pauseEnd) return 0;
  const startDate = pauseStart.slice(0, 10);
  const startTime = pauseStart.slice(11, 19);
  const endDate = pauseEnd.slice(0, 10);
  const endTime = pauseEnd.slice(11, 19);
  const toSeconds = (time) => {
    const [hour, minute, second = 0] = time.split(':').map(Number);
    return hour * 3600 + minute * 60 + second;
  };
  const startSeconds = toSeconds(startTime);
  const endSeconds = toSeconds(endTime) + (endDate > startDate ? 86400 : 0);
  const totalSeconds = Math.max(0, endSeconds - startSeconds);
  if (workDate !== startDate || workDate !== endDate) return totalSeconds;
  const lunchOverlap = Math.max(
    0,
    Math.min(endSeconds, 13 * 3600) - Math.max(startSeconds, 12 * 3600),
  );
  return Math.max(0, totalSeconds - lunchOverlap);
}

export function workedSeconds(workDate, clockIn, clockOut, pausedSeconds = 0) {
  if (!clockIn || !clockOut) return 0;
  const toSeconds = (time) => {
    const [hour, minute] = time.slice(0, 5).split(':').map(Number);
    return hour * 3600 + minute * 60;
  };
  const start = toSeconds(clockIn);
  const end = toSeconds(clockOut);
  const gross = Math.max(0, end - start);
  const lunch = Math.max(0, Math.min(end, 13 * 3600) - Math.max(start, 12 * 3600));
  return Math.max(0, gross - lunch - Math.max(0, pausedSeconds || 0));
}
