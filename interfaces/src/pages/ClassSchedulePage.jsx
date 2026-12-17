import { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarDays, Clock3, Pencil, Plus, Trash2 } from 'lucide-react';
import { api } from '../lib/api.js';
import Modal from '../components/Modal.jsx';

const weekdays = [[1, 'วันจันทร์'], [2, 'วันอังคาร'], [3, 'วันพุธ'], [4, 'วันพฤหัสบดี'], [5, 'วันศุกร์'], [6, 'วันเสาร์'], [0, 'วันอาทิตย์']];
const blankForm = { weekday: '1', course_name: '', start_time: '09:00', end_time: '12:00', location: '', note: '' };

export default function ClassSchedulePage({ token, isAdmin, users, onNotice }) {
  const [selectedUser, setSelectedUser] = useState('all');
  const [schedules, setSchedules] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(blankForm);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const reload = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const query = isAdmin && selectedUser !== 'all' ? `?user_id=${selectedUser}` : '';
      const result = await api(`/schedules${query}`, { token });
      setSchedules(result.schedules);
    } catch (reason) {
      setError(reason.message);
    } finally {
      setLoading(false);
    }
  }, [isAdmin, selectedUser, token]);
  useEffect(() => { reload(); }, [reload]);
  const ordered = useMemo(() => {
    const order = new Map(weekdays.map(([day], index) => [day, index]));
    return [...schedules].sort((a, b) =>
      order.get(a.weekday) - order.get(b.weekday) || a.start_time.localeCompare(b.start_time) || a.course_name.localeCompare(b.course_name, 'th'),
    );
  }, [schedules]);
  const openCreate = () => { setEditing(null); setForm(blankForm); setError(''); setModalOpen(true); };
  const openEdit = (schedule) => {
    setEditing(schedule);
    setForm({ weekday: String(schedule.weekday), course_name: schedule.course_name, start_time: schedule.start_time, end_time: schedule.end_time, location: schedule.location || '', note: schedule.note || '' });
    setError('');
    setModalOpen(true);
  };
  const save = async (event) => {
    event.preventDefault(); setBusy(true); setError('');
    try {
      await api(editing ? `/schedules/${editing.id}` : '/schedules', { token, method: editing ? 'PATCH' : 'POST', body: JSON.stringify(form) });
      setModalOpen(false); await reload(); onNotice(editing ? 'แก้ไขตารางเรียนแล้ว' : 'เพิ่มตารางเรียนแล้ว');
    } catch (reason) { setError(reason.message); }
    finally { setBusy(false); }
  };
  const remove = async (schedule) => {
    if (!window.confirm(`ลบวิชา “${schedule.course_name}” ออกจากตารางเรียนใช่หรือไม่?`)) return;
    setError('');
    try { await api(`/schedules/${schedule.id}`, { token, method: 'DELETE' }); await reload(); onNotice('ลบรายการตารางเรียนแล้ว'); }
    catch (reason) { setError(reason.message); }
  };

  return (
    <>
      <section className="panel class-schedule-panel">
        <div className="class-schedule-heading">
          <div><h2><CalendarDays size={18} /> ตารางเรียนประจำสัปดาห์</h2><p>{isAdmin ? 'เลือกผู้ฝึกงานเพื่อดูตารางเรียน หรือดูรายการทั้งหมด' : 'เพิ่มและจัดการตารางเรียนประจำสัปดาห์ของคุณ'}</p></div>
          {isAdmin ? (
            <select className="class-schedule-user-filter" value={selectedUser} onChange={(event) => setSelectedUser(event.target.value)} aria-label="เลือกผู้ฝึกงาน">
              <option value="all">ผู้ฝึกงานทั้งหมด</option>
              {users.filter((person) => person.role === 'user').map((person) => <option value={person.id} key={person.id}>{person.name}</option>)}
            </select>
          ) : <button className="button button-primary" onClick={openCreate}><Plus size={16} /> เพิ่มวิชา</button>}
        </div>
        {error && !modalOpen && <div className="page-error class-schedule-error">{error}</div>}
        {loading ? <div className="class-schedule-empty">กำลังโหลดตารางเรียน…</div> : ordered.length ? (
          <div className="table-scroll">
            <table className="data-table class-schedule-table">
              <thead><tr>{isAdmin && selectedUser === 'all' && <th>ผู้ฝึกงาน</th>}<th>วัน</th><th>วิชา</th><th>เวลา</th><th>ห้อง / สถานที่</th><th>หมายเหตุ</th>{!isAdmin && <th>จัดการ</th>}</tr></thead>
              <tbody>{ordered.map((schedule) => (
                <tr key={schedule.id}>
                  {isAdmin && selectedUser === 'all' && <td>{schedule.user_name}</td>}
                  <td><span className="class-schedule-day">{weekdays.find(([day]) => day === schedule.weekday)?.[1]}</span></td>
                  <td><strong className="class-schedule-course">{schedule.course_name}</strong></td>
                  <td><span className="class-schedule-time"><Clock3 size={14} /> {schedule.start_time}–{schedule.end_time}</span></td>
                  <td>{schedule.location || '—'}</td><td>{schedule.note || '—'}</td>
                  {!isAdmin && <td><div className="class-schedule-actions"><button className="button button-quiet" onClick={() => openEdit(schedule)}><Pencil size={13} /> แก้ไข</button><button className="button button-delete-plan" onClick={() => remove(schedule)}><Trash2 size={13} /> ลบ</button></div></td>}
                </tr>
              ))}</tbody>
            </table>
          </div>
        ) : <div className="class-schedule-empty">{isAdmin ? 'ยังไม่มีตารางเรียนของผู้ฝึกงาน' : 'ยังไม่มีตารางเรียน กด “เพิ่มวิชา” เพื่อเริ่มต้น'}</div>}
      </section>
      {modalOpen && <Modal title={editing ? 'แก้ไขตารางเรียน' : 'เพิ่มตารางเรียน'} description="กำหนดวันและเวลาที่เรียนเป็นประจำ" onClose={() => setModalOpen(false)}>
        <form className="modal-form" onSubmit={save}>
          <div className="form-grid">
            <div className="field field-full"><label htmlFor="class-course">ชื่อวิชา</label><input id="class-course" autoFocus required maxLength={160} placeholder="เช่น การจัดการฐานข้อมูล" value={form.course_name} onChange={(event) => setForm({ ...form, course_name: event.target.value })} /></div>
            <div className="field field-full"><label htmlFor="class-weekday">วันเรียน</label><select id="class-weekday" value={form.weekday} onChange={(event) => setForm({ ...form, weekday: event.target.value })}>{weekdays.map(([day, label]) => <option key={day} value={day}>{label}</option>)}</select></div>
            <div className="field"><label htmlFor="class-start">เวลาเริ่ม</label><input id="class-start" type="time" required value={form.start_time} onChange={(event) => setForm({ ...form, start_time: event.target.value })} /></div>
            <div className="field"><label htmlFor="class-end">เวลาเลิก</label><input id="class-end" type="time" required value={form.end_time} onChange={(event) => setForm({ ...form, end_time: event.target.value })} /></div>
            <div className="field field-full"><label htmlFor="class-location">ห้องเรียน / สถานที่ <span className="optional">(ไม่บังคับ)</span></label><input id="class-location" maxLength={160} placeholder="เช่น ห้อง 302 หรือเรียนออนไลน์" value={form.location} onChange={(event) => setForm({ ...form, location: event.target.value })} /></div>
            <div className="field field-full"><label htmlFor="class-note">หมายเหตุ <span className="optional">(ไม่บังคับ)</span></label><textarea id="class-note" rows={3} maxLength={1000} placeholder="รายละเอียดเพิ่มเติม" value={form.note} onChange={(event) => setForm({ ...form, note: event.target.value })} /></div>
          </div>
          {error && <div className="alert-error">{error}</div>}
          <div className="modal-actions"><button type="button" className="button button-quiet" onClick={() => setModalOpen(false)}>ยกเลิก</button><button type="submit" className="button button-primary" disabled={busy}>{busy ? 'กำลังบันทึก…' : editing ? 'บันทึกการแก้ไข' : 'เพิ่มตารางเรียน'}</button></div>
        </form>
      </Modal>}
    </>
  );
}
