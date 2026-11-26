import { CalendarDays, Clock3, FileText } from 'lucide-react';
import Modal from './Modal.jsx';
import { formatThaiDate } from '../lib/formatters.js';

export default function PlanDayModal({ date, plans, onClose }) {
  const selectedDate = new Date(`${date}T12:00:00`);
  const dayPlans = plans.filter((plan) => plan.start_date <= date && plan.end_date >= date);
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
              </div>
            </article>
          ))
        ) : (
          <div className="plan-day-empty">ไม่มีแผนงานของผู้ฝึกงานในวันนี้</div>
        )}
      </div>
    </Modal>
  );
}
