import { CalendarDays, Clock3, FileText, Pencil, Plus, Trash2 } from 'lucide-react';
import Modal from './Modal.jsx';
import PlanAttachment from './PlanAttachment.jsx';
import { formatThaiDate } from '../lib/formatters.js';
import { api, downloadPlanAttachment } from '../lib/api.js';
import { useState } from 'react';

export default function PlanDayModal({ date, plans, isAdmin, token, onAdd, onEdit, onDeleted, onClose }) {
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');
  const selectedDate = new Date(`${date}T12:00:00`);
  const dayPlans = plans.filter((plan) => plan.start_date <= date && plan.end_date >= date);
  const removePlan = async (plan) => {
    if (!window.confirm(`ลบแผนงาน “${plan.title}” ของวันที่เลือกใช่หรือไม่?`)) return;
    setBusyId(plan.id);
    setError('');
    try {
      await api(`/plans/${plan.id}`, { token, method: 'DELETE' });
      await onDeleted();
    } catch (reason) {
      setError(reason.message);
    } finally {
      setBusyId(null);
    }
  };
  return (
    <Modal
      title="แผนงานผู้ฝึกงาน"
      description={new Intl.DateTimeFormat('th-TH', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(selectedDate)}
      onClose={onClose}
      wide
    >
      <div className="plan-day-list">
        {!isAdmin && (
          <button className="button button-primary plan-day-add" onClick={onAdd}>
            <Plus size={15} /> เพิ่มแผนงานวันนี้
          </button>
        )}
        {error && <div className="alert-error">{error}</div>}
        {dayPlans.length ? (
          dayPlans.map((plan) => (
            <article className="plan-day-item" key={plan.id}>
              <div className={`plan-day-color calendar-plan-${plan.color}`} />
              <div className="plan-day-content">
                <div className="plan-day-title-row">
                  <h3>{plan.title}</h3>
                  <span className="plan-day-user">{plan.user_name}</span>
                </div>
                <p>
                  <CalendarDays size={14} />{' '}
                  {formatThaiDate(new Date(`${plan.start_date}T12:00:00`))} –{' '}
                  {formatThaiDate(new Date(`${plan.end_date}T12:00:00`))}
                </p>
                <p>
                  <Clock3 size={14} /> {plan.start_time}–{plan.end_time} น.
                </p>
                {plan.description && (
                  <p>
                    <FileText size={14} /> {plan.description}
                  </p>
                )}
                {plan.attachments?.length > 0 && (
                  <div className="plan-day-attachments">
                    {plan.attachments.map((attachment) => (
                      <PlanAttachment
                        key={attachment.id}
                        token={token}
                        planId={plan.id}
                        attachment={attachment}
                        onError={setError}
                      />
                    ))}
                  </div>
                )}
              </div>
              {!isAdmin && (
                <div className="plan-day-actions">
                  <button className="button button-quiet" onClick={() => onEdit(plan)}>
                    <Pencil size={14} /> แก้ไข
                  </button>
                  <button
                    className="button button-delete-plan"
                    onClick={() => removePlan(plan)}
                    disabled={busyId === plan.id}
                  >
                    <Trash2 size={14} /> {busyId === plan.id ? 'กำลังลบ…' : 'ลบ'}
                  </button>
                </div>
              )}
            </article>
          ))
        ) : (
          <div className="plan-day-empty">ไม่มีแผนงานของผู้ฝึกงานในวันนี้</div>
        )}
      </div>
    </Modal>
  );
}
