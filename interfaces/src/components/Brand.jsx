import { Fingerprint } from 'lucide-react';
export default function Brand({ compact = false }) {
  return (
    <div className={`brand ${compact ? 'brand-compact' : ''}`}>
      <div className="brand-mark">
        <Fingerprint size={21} strokeWidth={1.9} />
      </div>
      <div className="brand-copy">
        <strong>InternTrack</strong>
        <span>ระบบลงเวลาฝึกงาน</span>
      </div>
    </div>
  );
}
