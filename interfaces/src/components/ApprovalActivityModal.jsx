import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, Clock3, FileText } from 'lucide-react';
import Modal from './Modal.jsx';
import PlanAttachment from './PlanAttachment.jsx';
import { api } from '../lib/api.js';
import { formatThaiDate } from '../lib/formatters.js';

export default function ApprovalActivityModal({ entry, token, onClose }) {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const showError = useCallback((message) => setError(message), []);
  useEffect(() => {
    let cancelled = false;
    api(`/plans?month=${entry.work_date.slice(0, 7)}`, { token })
      .then(({ plans: allPlans }) => {
        if (!cancelled)
          setPlans(
            allPlans.filter(
              (plan) =>
                plan.user_id === entry.user_id &&
                plan.start_date <= entry.work_date &&
                plan.end_date >= entry.work_date,
            ),
          );
      })
      .catch((reason) => {
        if (!cancelled) setError(reason.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [entry.user_id, entry.work_date, token]);

  return (
    <Modal
      title={`กิจกรรมของ ${entry.user_name}`}
      description={formatThaiDate(new Date(`${entry.work_date}T12:00:00`))}
      onClose={onClose}
      wide
    >
      <div className="approval-activity-modal">
        <section className="approval-activity-section">
          <h3><Clock3 size={16} /> เวลาที่ลงบันทึก</h3>
          <div className="approval-activity-time">
            <span>เข้า <strong>{entry.clock_in || '—'}</strong></span>
            <span>ออก <strong>{entry.clock_out || '—'}</strong></span>
          </div>
          <div className="approval-activity-note">
            <FileText size={15} />
            <span>{entry.note || 'ไม่มีหมายเหตุแนบกับรายการลงเวลา'}</span>
          </div>
        </section>

        <section className="approval-activity-section">
          <h3><CalendarDays size={16} /> แผนกิจกรรมของวันนั้น</h3>
          {loading ? (
            <p className="approval-activity-empty">กำลังโหลดกิจกรรม…</p>
          ) : error ? (
            <p className="approval-activity-error">{error}</p>
          ) : plans.length ? (
            <div className="approval-activity-list">
              {plans.map((plan) => (
                <article className="approval-activity-item" key={plan.id}>
                  <div className={`plan-day-color calendar-plan-${plan.color}`} />
                  <div>
                    <strong>{plan.title}</strong>
                    <span>{plan.start_time}–{plan.end_time} น.</span>
                    {plan.description && <p>{plan.description}</p>}
                    {plan.attachments?.map((attachment) => (
                      <PlanAttachment
                        key={attachment.id}
                        token={token}
                        planId={plan.id}
                        attachment={attachment}
                        onError={showError}
                      />
                    ))}
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="approval-activity-empty">ไม่มีแผนกิจกรรมบันทึกไว้ในวันนี้</p>
          )}
        </section>
      </div>
    </Modal>
  );
}
