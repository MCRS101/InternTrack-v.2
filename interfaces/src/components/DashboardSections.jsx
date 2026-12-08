import { useState } from 'react';
import {
  Activity,
  ArrowDownToLine,
  ArrowUpRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  LockKeyhole,
  Pause,
  Play,
  Plus,
  ShieldCheck,
  UsersRound,
} from 'lucide-react';
import Modal from './Modal.jsx';
import { monthKey, timeLabel } from '../lib/formatters.js';
import MetricCard from './MetricCard.jsx';
import Calendar from './Calendar.jsx';
import AdminToday from './AdminToday.jsx';
import { EntryTable } from './EntryTable.jsx';

export function MetricGrid({ isAdmin, metrics, user, todayEntry }) {
  return (
    <div className="metric-grid">
      {isAdmin ? (
        <>
          <MetricCard
            title="บัญชีผู้ฝึกงาน"
            value={metrics?.users ?? '–'}
            suffix="คน"
            icon={<UsersRound size={19} />}
            accent="sage"
            meta="บัญชีที่เปิดใช้งาน"
          />
          <MetricCard
            title="บันทึกเวลาวันนี้"
            value={metrics?.today ?? '–'}
            suffix="รายการ"
            icon={<Clock3 size={19} />}
            accent="sky"
            meta="รายการลงเวลาของวันนี้"
          />
          <MetricCard
            title="ชั่วโมงเดือนนี้"
            value={metrics?.hours ?? '–'}
            suffix="ชม."
            icon={<Activity size={19} />}
            accent="peach"
            meta="เฉพาะชั่วโมงที่อนุมัติ"
          />
          <MetricCard
            title="รออนุมัติ"
            value={metrics?.pending ?? '–'}
            suffix="รายการ"
            icon={<ShieldCheck size={19} />}
            accent="lavender"
            meta="ย้อนอนุมัติได้ไม่เกิน 3 วัน"
          />
        </>
      ) : (
        <>
          <MetricCard
            title="ชั่วโมงฝึกงานสะสม"
            value={metrics?.hours ?? '–'}
            suffix="ชม."
            icon={<Activity size={19} />}
            accent="sage"
            meta="เฉพาะชั่วโมงที่ admin อนุมัติ"
          />
          <MetricCard
            title="วันที่ลงเวลาเดือนนี้"
            value={metrics?.monthDays ?? '–'}
            suffix="วัน"
            icon={<CalendarDays size={19} />}
            accent="sky"
            meta="วันที่มีรายการบันทึกเวลา"
          />
          <MetricCard
            title="สถานะวันนี้"
            value={
              todayEntry
                ? todayEntry.clock_out
                  ? todayEntry.approval_status === 'approved'
                    ? 'อนุมัติแล้ว'
                    : todayEntry.approval_status === 'rejected'
                      ? 'ไม่อนุมัติ'
                      : 'รออนุมัติ'
                  : todayEntry.pause_started_at
                    ? 'พักอยู่'
                    : 'กำลังฝึก'
                : 'ยังไม่ลง'
            }
            icon={<Clock3 size={19} />}
            accent="peach"
            meta={
              todayEntry
                ? `${timeLabel(todayEntry.clock_in)} น. — ${timeLabel(todayEntry.clock_out)} น.`
                : 'ลงเวลาเข้าเพื่อเริ่มวันฝึกงาน'
            }
            status={Boolean(todayEntry)}
          />
          <MetricCard
            title="บทบาทในระบบ"
            value="ผู้ฝึกงาน"
            icon={<ShieldCheck size={19} />}
            accent="lavender"
            meta={user.department || 'บัญชีผู้ใช้งาน'}
            compact
          />
        </>
      )}
    </div>
  );
}

export function InternHoursSummary({ summaries = [] }) {
  const [year, setYear] = useState('all');
  const [showAll, setShowAll] = useState(false);
  const years = [...new Set(summaries.map((person) => person.academicYear).filter(Boolean))].sort(
    (a, b) => b.localeCompare(a, 'th', { numeric: true }),
  );
  const filtered = year === 'all' ? summaries : summaries.filter((person) => person.academicYear === year);
  const renderRows = (people) => people.length ? people.map((person) => (
    <tr key={person.id}>
      <td>
        <span className="intern-hours-name">{person.name}</span>
        <small className="intern-hours-username">{person.username}</small>
      </td>
      <td><strong className="intern-hours-total">{person.approvedHours.toFixed(1)} ชม.</strong></td>
      <td>{person.pendingCount} รายการ</td>
    </tr>
  )) : <tr><td colSpan="3" className="intern-hours-empty">ไม่พบผู้ฝึกงานในปีที่เลือก</td></tr>;
  return (
    <section className="panel intern-hours-summary">
      <div className="panel-heading">
        <div>
          <h2>ชั่วโมงสะสมรายผู้ฝึกงาน</h2>
          <span>รวมเฉพาะรายการที่อนุมัติแล้ว · {filtered.length} คน</span>
        </div>
        <label className="intern-hours-year">
          <span>ปี</span>
          <select value={year} onChange={(event) => setYear(event.target.value)} aria-label="เลือกปีผู้ฝึกงาน">
            <option value="all">ทุกปี</option>
            {years.map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
        </label>
      </div>
      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr><th>ผู้ฝึกงาน</th><th>ชั่วโมงสะสม</th><th>รายการรอตรวจสอบ</th></tr>
          </thead>
          <tbody>{renderRows(filtered.slice(0, 4))}</tbody>
        </table>
      </div>
      {filtered.length > 4 && (
        <div className="intern-hours-more-wrap">
          <button className="button button-quiet intern-hours-more" onClick={() => setShowAll(true)}>
            แสดงเพิ่มเติม ({filtered.length - 4})
          </button>
        </div>
      )}
      {showAll && (
        <Modal title="ชั่วโมงสะสมรายผู้ฝึกงาน" description={year === 'all' ? 'ทุกปี' : `ปี ${year}`} onClose={() => setShowAll(false)} wide>
          <div className="table-scroll intern-hours-popup-table">
            <table className="data-table">
              <thead><tr><th>ผู้ฝึกงาน</th><th>ชั่วโมงสะสม</th><th>รายการรอตรวจสอบ</th></tr></thead>
              <tbody>{renderRows(filtered)}</tbody>
            </table>
          </div>
        </Modal>
      )}
    </section>
  );
}

export function OverviewPanels({
  isAdmin,
  month,
  setMonth,
  firstDay,
  daysInMonth,
  entryMap,
  todayKey,
  entries,
  users,
  todayEntry,
  attendance,
  onClock,
  onPauseAction,
  plans = [],
  onPlanAdd,
  onPlanEdit,
  onPlanDaySelect,
}) {
  const title = new Intl.DateTimeFormat('th-TH', { month: 'long', year: 'numeric' }).format(month);
  const move = (amount) => setMonth(new Date(month.getFullYear(), month.getMonth() + amount, 1));
  return (
    <div className={`content-grid ${isAdmin ? 'admin-grid' : ''}`}>
      <section className="panel calendar-panel">
        <div className="panel-heading">
          <div>
            <h2>{isAdmin ? 'ปฏิทินงานผู้ฝึกงาน' : 'ปฏิทินงาน'}</h2>
            <span>
              {isAdmin ? 'คลิกวันที่เพื่อดูแผนงานของผู้ฝึกงาน' : 'คลิกวันที่หรือแถบแผนงานเพื่อดูรายการ เพิ่ม หรือแก้ไข'}
            </span>
          </div>
          <div className="calendar-switch">
            <button className="icon-button" aria-label="เดือนก่อน" onClick={() => move(-1)}>
              <ChevronLeft size={17} />
            </button>
            <strong>{title}</strong>
            <button className="icon-button" aria-label="เดือนถัดไป" onClick={() => move(1)}>
              <ChevronRight size={17} />
            </button>
          </div>
          {!isAdmin && (
            <button className="button button-quiet calendar-add-button" onClick={() => onPlanAdd()}>
              <Plus size={14} /> เพิ่มแผนงาน
            </button>
          )}
        </div>
        <Calendar
          month={month}
          firstDay={firstDay}
          daysInMonth={daysInMonth}
          entryMap={entryMap}
          todayKey={todayKey}
          plans={plans}
          showPlans={isAdmin}
          onSelectDate={onPlanDaySelect}
          onSelectPlan={(plan) => onPlanDaySelect?.(plan.start_date)}
          dateSelectLabel="ดูรายการแผนงานของวันนี้"
        />
      </section>
      <section className="panel attendance-panel">
        <div className="panel-heading">
          <div>
            <h2>ลงเวลาวันนี้</h2>
            <span>
              {new Intl.DateTimeFormat('th-TH', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              }).format(new Date())}
            </span>
          </div>
          <span className="today-indicator">
            <span /> TODAY
          </span>
        </div>
        {isAdmin ? (
          <AdminToday
            entries={entries.filter((entry) => entry.work_date === todayKey)}
            users={users}
          />
        ) : (
          <div className="clock-card">
            <div className="clock-time">
              {new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })}
              <span>น.</span>
            </div>
            <div className="attendance-window-note">
              {attendance?.attendance_enabled
                ? `เปิดลงเวลาเข้า ${attendance.attendance_start}–${attendance.attendance_end} น.`
                : 'ผู้ดูแลระบบปิดรับลงเวลาเข้า'}
            </div>
            <div className="clock-status-row">
              <span className={`attendance-status ${todayEntry ? 'status-active' : ''}`}>
                <span />
                {todayEntry
                  ? todayEntry.clock_out
                    ? todayEntry.approval_status === 'approved'
                      ? 'อนุมัติแล้ว'
                      : todayEntry.approval_status === 'rejected'
                        ? 'ไม่อนุมัติ'
                        : 'รอ admin อนุมัติ'
                    : todayEntry.pause_started_at
                      ? 'พักอยู่'
                      : 'กำลังฝึกงาน'
                  : 'ยังไม่ได้ลงเวลา'}
              </span>
            </div>
            <div className="clock-actions">
              {!todayEntry ? (
                <button
                  className="button button-primary"
                  disabled={!attendance?.attendance_enabled}
                  onClick={() => onClock('clock-in')}
                >
                  <ArrowDownToLine size={17} /> ลงเวลาเข้า
                </button>
              ) : (
                <>
                  <div className="time-point">
                    <span className="time-point-dot entry" />
                    <span>เข้างาน</span>
                    <strong>{timeLabel(todayEntry.clock_in)} น.</strong>
                  </div>
                  <div className="time-point">
                    <span
                      className={`time-point-dot ${todayEntry.clock_out ? 'exit' : 'pending'}`}
                    />
                    <span>ออกงาน</span>
                    <strong>
                      {todayEntry.clock_out ? `${timeLabel(todayEntry.clock_out)} น.` : '—'}
                    </strong>
                  </div>
                  {!todayEntry.clock_out && (
                    <>
                      <button
                        className="button button-outline"
                        onClick={() =>
                          onPauseAction(todayEntry.pause_started_at ? 'resume' : 'pause')
                        }
                      >
                        {todayEntry.pause_started_at ? <Play size={16} /> : <Pause size={16} />}
                        {todayEntry.pause_started_at ? 'เริ่มฝึกต่อ' : 'พักชั่วคราว'}
                      </button>
                      <button
                        className="button button-outline"
                        onClick={() => onClock('clock-out')}
                      >
                        <ArrowUpRight size={17} /> ลงเวลาออก
                      </button>
                    </>
                  )}
                </>
              )}
            </div>
            <div className="clock-footnote">
              {todayEntry?.pause_started_at ? (
                <>
                  <Pause size={13} /> พักอยู่ เวลาช่วงนี้จะไม่ถูกนับรวม
                </>
              ) : (
                <>
                  <LockKeyhole size={13} /> ปิดรับลงเวลาเข้าแล้ว ยังลงเวลาออกได้
                </>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

export function RecordsPanel({
  entries,
  admin,
  month,
  setMonth,
  title = 'ประวัติการลงเวลา',
  subtitle = 'รายการเวลาฝึกงานของคุณ',
}) {
  return (
    <section className="panel table-panel">
      <div className="panel-heading">
        <div>
          <h2>{title}</h2>
          <span>{subtitle}</span>
        </div>
        <div className="month-filter">
          <CalendarDays size={16} />
          <input
            aria-label="เลือกเดือน"
            type="month"
            value={monthKey(month)}
            onChange={(event) => {
              if (event.target.value) setMonth(new Date(`${event.target.value}-01T12:00:00`));
            }}
          />
        </div>
      </div>
      <EntryTable entries={entries} admin={admin} />
    </section>
  );
}
