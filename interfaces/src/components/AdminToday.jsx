import { UsersRound } from 'lucide-react';
import { initials, timeLabel } from '../lib/formatters.js';
export default function AdminToday({ entries, users }) {
  const list = entries.slice(0, 4);
  return (
    <div className="admin-today">
      <div className="admin-today-summary">
        <div className="admin-summary-icon">
          <UsersRound size={18} />
        </div>
        <div>
          <strong>
            {entries.length}{' '}
            <span>/ {users.filter((user) => user.role === 'user' && user.active).length}</span>
          </strong>
          <span>คนลงเวลาแล้ววันนี้</span>
        </div>
      </div>
      {list.length ? (
        list.map((entry) => (
          <div className="admin-entry" key={entry.id}>
            <div className="avatar avatar-mini">{initials(entry.user_name)}</div>
            <div>
              <strong>{entry.user_name}</strong>
              <span>เข้า {timeLabel(entry.clock_in)} น.</span>
            </div>
            <span className={`entry-state ${entry.clock_out ? 'entry-done' : ''}`}>
              <i />
              {entry.clock_out ? 'กลับแล้ว' : entry.pause_started_at ? 'พักอยู่' : 'กำลังฝึก'}
            </span>
          </div>
        ))
      ) : (
        <div className="admin-empty">ยังไม่มีรายการลงเวลาวันนี้</div>
      )}
      <div className="admin-today-foot">
        <span>รายการลงเวลาประจำวัน</span>
        <span>
          อัปเดตแล้ว <span className="footer-status-dot" />
        </span>
      </div>
    </div>
  );
}
