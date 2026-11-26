import { MoreHorizontal } from 'lucide-react';
export default function MetricCard({ title, value, suffix, icon, accent, meta, status, compact }) {
  return (
    <article className="metric-card">
      <div className={`metric-icon icon-${accent}`}>{icon}</div>
      <span className="metric-more">
        <MoreHorizontal size={18} />
      </span>
      <div
        className={`metric-value ${compact ? 'metric-compact' : ''} ${status ? 'metric-status' : ''}`}
      >
        {value}
        {suffix && <span>{suffix}</span>}
      </div>
      <div className="metric-title">{title}</div>
      <div className="metric-meta">{meta}</div>
    </article>
  );
}
