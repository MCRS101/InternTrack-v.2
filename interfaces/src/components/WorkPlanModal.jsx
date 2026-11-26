import { useState } from 'react';
import { CalendarPlus, Check, Trash2 } from 'lucide-react';
import { api } from '../lib/api.js';
import Modal from './Modal.jsx';

const activities = [
  ['documents', 'ส่งเอกสาร'],
  ['copy_documents', 'ถ่ายเอกสาร / สแกนเอกสาร'],
  ['filing', 'จัดเรียงและจัดเก็บเอกสาร'],
  ['data_entry', 'คีย์ข้อมูล'],
  ['coordination', 'ประสานงาน / รับโทรศัพท์'],
  ['service', 'ต้อนรับ / ให้บริการ'],
  ['project_support', 'ช่วยงานโครงการ'],
  ['meeting', 'เข้าร่วมประชุม / อบรม'],
  ['other', 'อื่นๆ'],
];
const activityColors = {
  documents: 'sage',
  copy_documents: 'blue',
  filing: 'amber',
  data_entry: 'purple',
  coordination: 'blue',
  service: 'rose',
  project_support: 'sage',
  meeting: 'amber',
  other: 'purple',
};
const colorLabels = { sage: 'เขียว', blue: 'ฟ้า', amber: 'เหลือง', purple: 'ม่วง', rose: 'ชมพู' };
const workPeriods = {
  all_day: { label: 'ทั้งวัน (09:00–16:00)', start_time: '09:00', end_time: '16:00' },
  morning: { label: 'เช้า (09:00–12:00)', start_time: '09:00', end_time: '12:00' },
  afternoon: { label: 'บ่าย (13:00–16:00)', start_time: '13:00', end_time: '16:00' },
};
const inferWorkPeriod = (plan) =>
  Object.entries(workPeriods).find(
    ([, period]) => period.start_time === plan?.start_time && period.end_time === plan?.end_time,
  )?.[0] || 'all_day';

export default function WorkPlanModal({ token, plan, initialDate, onClose, onSaved, onDeleted }) {
  const [form, setForm] = useState({
    activity_type: plan?.activity_type || 'documents',
    title: plan?.title || (plan ? '' : activities[0][1]),
    description: plan?.description || '',
    start_date: plan?.start_date || initialDate,
    end_date: plan?.end_date || initialDate,
    start_time: workPeriods[inferWorkPeriod(plan)].start_time,
    end_time: workPeriods[inferWorkPeriod(plan)].end_time,
    work_period: inferWorkPeriod(plan),
    color: plan?.color || 'sage',
    has_end_date: plan ? plan.end_date !== plan.start_date : false,
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));
  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api(plan ? `/plans/${plan.id}` : '/plans', {
        token,
        method: plan ? 'PATCH' : 'POST',
        body: JSON.stringify(form),
      });
      await onSaved();
    } catch (reason) {
      setError(reason.message);
    } finally {
      setBusy(false);
    }
  };
  const remove = async () => {
    if (!window.confirm(`ลบแผนงาน “${plan.title}” ใช่หรือไม่?`)) return;
    setBusy(true);
    setError('');
    try {
      await api(`/plans/${plan.id}`, { token, method: 'DELETE' });
      await onDeleted();
    } catch (reason) {
      setError(reason.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      title={plan ? 'แก้ไขแผนงาน' : 'เพิ่มแผนงานในปฏิทิน'}
      description="กำหนดแผนงานจะแสดงบนปฏิทินของคุณ"
      onClose={onClose}
      wide
    >
      <form className="modal-form" onSubmit={submit}>
        <div className="form-grid">
          <div className="field field-full">
            <label htmlFor="plan-activity">งานที่ปฏิบัติ</label>
            <select
              id="plan-activity"
              autoFocus
              value={form.activity_type}
              onChange={(event) => {
                const activityType = event.target.value;
                setForm((current) => ({
                  ...current,
                  activity_type: activityType,
                  title: activities.find(([value]) => value === activityType)?.[1] || '',
                  color: activityColors[activityType] || 'sage',
                }));
              }}
            >
              {activities.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            <small className="plan-activity-color">
              <i className={`plan-color-swatch plan-color-swatch-${form.color}`} />
              สีปฏิทิน: {colorLabels[form.color] || colorLabels.sage}
            </small>
          </div>
          {form.activity_type === 'other' && (
            <div className="field field-full">
              <label htmlFor="plan-title">ระบุรายละเอียดงาน</label>
              <input
                id="plan-title"
                required
                maxLength={160}
                placeholder="ระบุว่าวันนั้นทำอะไร"
                value={form.title}
                onChange={(event) => update('title', event.target.value)}
              />
            </div>
          )}
          <div className="field plan-date-field">
            <label htmlFor="plan-start-date">วันที่เริ่ม</label>
            <input
              className="plan-date-input"
              id="plan-start-date"
              type="date"
              required
              readOnly
              value={form.start_date}
            />
          </div>
          <div className="field field-full">
            <label htmlFor="plan-work-period">ช่วงเวลาปฏิบัติงาน</label>
            <select
              id="plan-work-period"
              value={form.work_period}
              onChange={(event) => {
                const workPeriod = event.target.value;
                const period = workPeriods[workPeriod];
                setForm((current) => ({
                  ...current,
                  work_period: workPeriod,
                  start_time: period.start_time,
                  end_time: period.end_time,
                }));
              }}
            >
              {Object.entries(workPeriods).map(([value, period]) => (
                <option key={value} value={value}>
                  {period.label}
                </option>
              ))}
            </select>
          </div>
          <label className="plan-end-date-toggle">
            <input
              type="checkbox"
              checked={form.has_end_date}
              onChange={(event) => {
                const hasEndDate = event.target.checked;
                setForm((current) => ({
                  ...current,
                  has_end_date: hasEndDate,
                  end_date: hasEndDate ? current.end_date : current.start_date,
                }));
              }}
            />
            <span>กำหนดวันสิ้นสุด</span>
          </label>
          {form.has_end_date && (
            <div className="field plan-date-field">
              <label htmlFor="plan-end-date">วันที่สิ้นสุด</label>
              <input
                className="plan-date-input"
                id="plan-end-date"
                type="date"
                required
                min={form.start_date}
                value={form.end_date}
                onChange={(event) => update('end_date', event.target.value)}
              />
            </div>
          )}
          <div className="field field-full">
            <label htmlFor="plan-description">
              รายละเอียดเพิ่มเติม <span className="optional">(ไม่บังคับ)</span>
            </label>
            <textarea
              id="plan-description"
              rows={3}
              maxLength={2000}
              placeholder="บันทึกรายละเอียดหรือสิ่งที่ต้องเตรียม"
              value={form.description}
              onChange={(event) => update('description', event.target.value)}
            />
          </div>
        </div>
        {error && <div className="alert-error">{error}</div>}
        <div className="modal-actions plan-modal-actions">
          {plan && (
            <button
              type="button"
              className="button button-delete-plan"
              onClick={remove}
              disabled={busy}
            >
              <Trash2 size={15} /> ลบแผนงาน
            </button>
          )}
          <div />
          <button type="button" className="button button-quiet" onClick={onClose}>
            ยกเลิก
          </button>
          <button className="button button-primary" disabled={busy} type="submit">
            {plan ? <Check size={16} /> : <CalendarPlus size={16} />}
            {busy ? 'กำลังบันทึก…' : plan ? 'บันทึกการแก้ไข' : 'เพิ่มแผนงาน'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
