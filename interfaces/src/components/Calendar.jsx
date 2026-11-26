import { timeLabel } from '../lib/formatters.js';

const labels = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];
const isoDate = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export default function Calendar({
  month,
  firstDay,
  daysInMonth,
  entryMap,
  todayKey,
  plans = [],
  showPlans = false,
  onSelectDate,
  onSelectPlan,
  dateSelectLabel,
}) {
  const slots = [
    ...Array.from({ length: firstDay }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];
  while (slots.length % 7) slots.push(null);
  const weeks = Array.from({ length: slots.length / 7 }, (_, index) =>
    slots.slice(index * 7, index * 7 + 7),
  );

  return (
    <div className="calendar">
      <div className="calendar-grid calendar-weekdays">
        {labels.map((day) => (
          <span key={day}>{day}</span>
        ))}
      </div>
      <div className="calendar-month-weeks">
        {weeks.map((week, weekIndex) => {
          const firstDayNumber = weekIndex * 7 - firstDay + 1;
          const weekStart = isoDate(
            new Date(month.getFullYear(), month.getMonth(), firstDayNumber),
          );
          const weekEnd = isoDate(
            new Date(month.getFullYear(), month.getMonth(), firstDayNumber + 6),
          );
          const lanes = [];
          const segments = plans
            .filter((plan) => plan.start_date <= weekEnd && plan.end_date >= weekStart)
            .sort(
              (a, b) =>
                a.start_date.localeCompare(b.start_date) ||
                (a.start_time || '').localeCompare(b.start_time || ''),
            )
            .map((plan) => {
              const startOffset = Math.max(
                0,
                Math.floor(
                  (new Date(`${plan.start_date}T12:00:00`) - new Date(`${weekStart}T12:00:00`)) /
                    86400000,
                ),
              );
              const endOffset = Math.min(
                6,
                Math.floor(
                  (new Date(`${plan.end_date}T12:00:00`) - new Date(`${weekStart}T12:00:00`)) /
                    86400000,
                ),
              );
              let lane = lanes.findIndex((lastEnd) => lastEnd < startOffset);
              if (lane < 0) lane = lanes.length;
              lanes[lane] = endOffset;
              return { plan, startOffset, endOffset, lane };
            });

          return (
            <div className="calendar-week" key={weekIndex}>
              <div className="calendar-grid calendar-days">
                {week.map((day, dayIndex) => {
                  if (!day)
                    return (
                      <span className="calendar-empty" key={`empty-${weekIndex}-${dayIndex}`} />
                    );
                  const date = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                  const entry = entryMap[date];
                  const className = `calendar-day ${date === todayKey ? 'calendar-today' : ''}`;
                  const contents = (
                    <>
                      <span>{day}</span>
                      {entry && <i className={entry.clock_out ? '' : 'calendar-pending'} />}
                    </>
                  );
                  return onSelectDate ? (
                    <button
                      type="button"
                      key={date}
                      className={className}
                      title={
                        entry
                          ? `${timeLabel(entry.clock_in)} - ${timeLabel(entry.clock_out)}`
                          : dateSelectLabel || 'เพิ่มแผนงานวันนี้'
                      }
                      onClick={() => onSelectDate(date)}
                    >
                      {contents}
                    </button>
                  ) : (
                    <div
                      key={date}
                      className={className}
                      title={
                        entry ? `${timeLabel(entry.clock_in)} - ${timeLabel(entry.clock_out)}` : ''
                      }
                    >
                      {contents}
                    </div>
                  );
                })}
              </div>
              {segments.length > 0 && (
                <div
                  className="calendar-event-grid"
                  style={{ gridTemplateRows: `repeat(${lanes.length}, 18px)` }}
                >
                  {segments.map(({ plan, startOffset, endOffset, lane }) => {
                    const startsThisWeek = plan.start_date >= weekStart;
                    const owner = plan.user_name ? `${plan.user_name} · ` : '';
                    const label = `${startsThisWeek ? `${plan.start_time || ''} ` : '↳ '}${owner}${plan.title}`;
                    const className = `calendar-plan calendar-plan-${plan.color}`;
                    const style = {
                      gridColumn: `${startOffset + 1} / ${endOffset + 2}`,
                      gridRow: lane + 1,
                    };
                    const details = `${plan.user_name ? `${plan.user_name} · ` : ''}${plan.title} · ${plan.start_date} ถึง ${plan.end_date} · ${plan.start_time || ''}–${plan.end_time || ''}${plan.description ? ` · ${plan.description}` : ''}`;
                    return onSelectPlan ? (
                      <button
                        type="button"
                        key={`${plan.id}-${weekIndex}`}
                        className={className}
                        style={style}
                        title={details}
                        onClick={() => onSelectPlan(plan)}
                      >
                        {label}
                      </button>
                    ) : (
                      <div
                        key={`${plan.id}-${weekIndex}`}
                        className={className}
                        style={style}
                        title={details}
                      >
                        {label}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div className="calendar-legend">
        <span>
          <i /> ลงเวลาครบแล้ว
        </span>
        <span>
          <i className="legend-pending" /> รอออกงาน
        </span>
        {(showPlans || onSelectDate || plans.length > 0) && (
          <span>
            <i className="legend-plan" /> แผนงาน
          </span>
        )}
        <span>
          <i className="legend-today" /> วันนี้
        </span>
      </div>
    </div>
  );
}
