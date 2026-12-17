import { BadgeCheck, FileClock, X } from 'lucide-react';
import { formatThaiDate, initials, timeLabel } from '../lib/formatters.js';
import { workedHours } from '../lib/attendanceTime.js';
export function EmptyState({ text }) {
  return (
    <div className="empty-state">
      <div>
        <FileClock size={19} />
      </div>
      <span>{text}</span>
    </div>
  );
}
export function EntryTable({
  entries,
  admin,
  onApprove,
  onReject,
  onViewActivities,
  editedTimes = {},
  onTimeChange,
}) {
  const canReview = admin && onApprove;
  return (
    <div className="table-scroll">
      <table className="data-table">
        <thead>
          <tr>
            {admin && <th>ผู้ใช้งาน</th>}
            <th>วันที่</th>
            <th>เวลาเข้า</th>
            <th>เวลาออก</th>
            <th>รวมเวลา</th>
            <th>สถานะอนุมัติ</th>
            <th>หมายเหตุ</th>
            {canReview && <th>จัดการ</th>}
          </tr>
        </thead>
        <tbody>
          {entries.map((entry) => {
            const times = editedTimes[entry.id] || {};
            const clockIn = times.clock_in ?? entry.clock_in;
            const clockOut = times.clock_out ?? entry.clock_out;
            const hours = workedHours(clockIn, clockOut, entry.paused_seconds);
            const status = entry.approval_status || 'pending';
            const cutoff = new Date();
            cutoff.setHours(0, 0, 0, 0);
            cutoff.setDate(cutoff.getDate() - 3);
            const eligible = new Date(`${entry.work_date}T12:00:00`) >= cutoff;
            return (
              <tr
                key={entry.id}
                className={onViewActivities ? 'approval-row-clickable' : undefined}
                tabIndex={onViewActivities ? 0 : undefined}
                aria-label={onViewActivities ? `ดูกิจกรรมของ ${entry.user_name} วันที่ ${entry.work_date}` : undefined}
                onClick={(event) => {
                  if (!onViewActivities || event.target.closest('button,input,a,select,textarea')) return;
                  onViewActivities(entry);
                }}
                onKeyDown={(event) => {
                  if (onViewActivities && event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) {
                    event.preventDefault();
                    onViewActivities(entry);
                  }
                }}
              >
                {admin && (
                  <td>
                    <div className="table-person">
                      <div className="avatar avatar-mini">{initials(entry.user_name)}</div>
                      <strong>{entry.user_name}</strong>
                    </div>
                  </td>
                )}
                <td>{formatThaiDate(new Date(`${entry.work_date}T12:00:00`))}</td>
                <td>
                  {status === 'pending' && admin && onTimeChange ? (
                    <input
                      aria-label={`แก้เวลาเข้า ${entry.user_name}`}
                      className="approval-time-input"
                      type="time"
                      value={clockIn || ''}
                      disabled={eligible === false}
                      onChange={(event) => onTimeChange(entry, 'clock_in', event.target.value)}
                    />
                  ) : (
                    `${timeLabel(clockIn)} น.`
                  )}
                </td>
                <td>
                  {status === 'pending' && admin && onTimeChange ? (
                    <input
                      aria-label={`แก้เวลาออก ${entry.user_name}`}
                      className="approval-time-input"
                      type="time"
                      value={clockOut || ''}
                      disabled={eligible === false}
                      onChange={(event) => onTimeChange(entry, 'clock_out', event.target.value)}
                    />
                  ) : (
                    `${timeLabel(clockOut)}${clockOut ? ' น.' : ''}`
                  )}
                </td>
                <td>{hours ? `${hours.toFixed(1)} ชม.` : '—'}</td>
                <td>
                  <span className={`approval-pill approval-${status}`}>
                    <span />
                    {status === 'approved'
                      ? 'อนุมัติแล้ว'
                      : status === 'rejected'
                        ? 'ไม่อนุมัติ'
                        : entry.clock_out
                          ? 'รออนุมัติ'
                          : 'กำลังฝึก'}
                  </span>
                </td>
                <td>{entry.note || entry.approval_note || <span className="muted">—</span>}</td>
                {canReview && (
                  <td>
                    {status === 'pending' && entry.clock_out ? (
                      eligible ? (
                        <div className="approval-actions">
                          <button
                            className="button button-approve"
                            onClick={() => onApprove({ ...entry, ...times })}
                          >
                            <BadgeCheck size={15} /> อนุมัติ
                          </button>
                          <button
                            className="icon-button reject-action"
                            title="ไม่อนุมัติ"
                            onClick={() => onReject(entry)}
                          >
                            <X size={16} /> ไม่อนุมัติ
                          </button>
                        </div>
                      ) : (
                        <span className="muted">เกิน 3 วัน</span>
                      )
                    ) : (
                      <span className="muted">—</span>
                    )}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
      {!entries.length && <EmptyState text="ยังไม่มีประวัติการลงเวลา" />}
    </div>
  );
}
