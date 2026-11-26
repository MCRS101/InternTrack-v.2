import { useEffect, useState } from 'react';
import { Clock3, Save, ShieldCheck } from 'lucide-react';
import { api } from '../lib/api.js';

export default function AttendanceSettings({ token, onNotice }) {
  const [settings, setSettings] = useState({
    attendance_enabled: 1,
    attendance_start: '08:00',
    attendance_end: '18:00',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    api('/settings', { token })
      .then(({ settings: value }) => setSettings(value))
      .catch((reason) => setError(reason.message));
  }, [token]);
  const update = async (next) => {
    setBusy(true);
    setError('');
    try {
      const result = await api('/settings', { token, method: 'PATCH', body: JSON.stringify(next) });
      setSettings(result.settings);
      onNotice('บันทึกการตั้งค่าการลงเวลาแล้ว');
    } catch (reason) {
      setError(reason.message);
    } finally {
      setBusy(false);
    }
  };
  const toggle = () =>
    update({
      enabled: !settings.attendance_enabled,
      start: settings.attendance_start,
      end: settings.attendance_end,
    });
  const saveHours = (event) => {
    event.preventDefault();
    update({
      enabled: Boolean(settings.attendance_enabled),
      start: settings.attendance_start,
      end: settings.attendance_end,
    });
  };
  return (
    <section className="settings-layout">
      <article className="panel setting-card">
        <div className="setting-icon">
          <ShieldCheck size={21} />
        </div>
        <div className="setting-heading">
          <h2>เปิดรับการลงเวลา</h2>
          <p>ปิดแล้วผู้ฝึกงานจะลงเวลาเข้าและออกไม่ได้ แต่ admin ยังอนุมัติรายการได้</p>
        </div>
        <button
          className={`switch ${settings.attendance_enabled ? 'switch-on' : ''}`}
          type="button"
          role="switch"
          aria-checked={Boolean(settings.attendance_enabled)}
          aria-label="เปิดหรือปิดการลงเวลา"
          onClick={toggle}
          disabled={busy}
        >
          <span />
        </button>
        <div
          className={`setting-state ${settings.attendance_enabled ? 'setting-open' : 'setting-closed'}`}
        >
          <i />
          {settings.attendance_enabled ? 'กำลังเปิดรับลงเวลา' : 'ปิดรับลงเวลาอยู่'}
        </div>
      </article>
      <article className="panel setting-card setting-hours">
        <div className="setting-icon setting-icon-blue">
          <Clock3 size={21} />
        </div>
        <div className="setting-heading">
          <h2>ช่วงเวลาที่อนุญาต</h2>
          <p>กำหนดเวลาที่ผู้ฝึกงานสามารถบันทึกเวลาเข้าและออกได้</p>
        </div>
        <form onSubmit={saveHours} className="setting-time-form">
          <label>
            เวลาเริ่ม
            <input
              type="time"
              value={settings.attendance_start}
              onChange={(event) =>
                setSettings({ ...settings, attendance_start: event.target.value })
              }
            />
          </label>
          <span>ถึง</span>
          <label>
            เวลาปิด
            <input
              type="time"
              value={settings.attendance_end}
              onChange={(event) => setSettings({ ...settings, attendance_end: event.target.value })}
            />
          </label>
          <button className="button button-primary" disabled={busy}>
            <Save size={16} /> {busy ? 'กำลังบันทึก…' : 'บันทึกเวลา'}
          </button>
        </form>
      </article>
      {error && <div className="page-error settings-error">{error}</div>}
      <p className="settings-footnote">
        เวลาถูกตรวจสอบโดย backend ทุกครั้งที่ผู้ใช้ลงเวลา การตั้งค่านี้มีผลทันทีหลังบันทึก
      </p>
    </section>
  );
}
