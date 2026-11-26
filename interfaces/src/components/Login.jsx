import { useState } from 'react';
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Eye,
  EyeOff,
  Fingerprint,
  LockKeyhole,
  MoreHorizontal,
  ShieldCheck,
  UsersRound,
} from 'lucide-react';
import Brand from './Brand.jsx';

export default function Login({ onLogin }) {
  const [form, setForm] = useState({ username: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await onLogin(form);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <main className="login-page">
      <aside className="login-aside">
        <div className="aside-top">
          <Brand />
          <div className="secure-pill">
            <span className="status-dot" /> ระบบพร้อมใช้งาน
          </div>
        </div>
        <div className="aside-content">
          <div className="aside-kicker">
            <span /> WORK PLACEMENT PORTAL
          </div>
          <h1>
            ทุกชั่วโมงของการเรียนรู้
            <br />
            มีความหมาย<span>.</span>
          </h1>
          <p>จัดการเวลาและติดตามชั่วโมงฝึกงานของคุณ ได้ง่ายและครบถ้วนในที่เดียว</p>
          <div className="preview-card">
            <div className="preview-card-top">
              <span>
                <span className="preview-dot" /> ภาพรวมการฝึกงาน
              </span>
              <MoreHorizontal size={20} />
            </div>
            <div className="preview-hours">
              <strong>128</strong>
              <span>ชม.</span>
              <div className="preview-growth">
                <Activity size={14} /> +12.5%
              </div>
            </div>
            <div className="preview-caption">ชั่วโมงฝึกงานสะสมในเดือนนี้</div>
            <div className="preview-chart">
              <div className="chart-grid">
                <span />
                <span />
                <span />
              </div>
              <svg viewBox="0 0 450 88" preserveAspectRatio="none" aria-label="กราฟชั่วโมงฝึกงาน">
                <defs>
                  <linearGradient id="fill" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="#bdd3c4" stopOpacity=".57" />
                    <stop offset="100%" stopColor="#bdd3c4" stopOpacity=".02" />
                  </linearGradient>
                </defs>
                <path
                  d="M0 73 C26 73 32 55 58 59 S95 69 119 45 S151 51 178 45 S217 52 242 30 S273 40 298 36 S326 44 351 18 S383 34 403 20 S433 14 450 5 L450 88 L0 88Z"
                  fill="url(#fill)"
                />
                <path
                  d="M0 73 C26 73 32 55 58 59 S95 69 119 45 S151 51 178 45 S217 52 242 30 S273 40 298 36 S326 44 351 18 S383 34 403 20 S433 14 450 5"
                  fill="none"
                  stroke="#8db29b"
                  strokeWidth="2.5"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
            </div>
            <div className="chart-labels">
              <span>1 พ.ย.</span>
              <span>8 พ.ย.</span>
              <span>15 พ.ย.</span>
              <span>22 พ.ย.</span>
              <span>30 พ.ย.</span>
            </div>
          </div>
        </div>
        <div className="aside-footer">
          <span>© 2026 InternTrack</span>
          <span>
            ระบบบันทึกเวลาฝึกงาน <span className="footer-separator">·</span> ปลอดภัยและเป็นส่วนตัว
          </span>
        </div>
      </aside>
      <section className="login-main">
        <div className="mobile-brand">
          <Brand compact />
        </div>
        <div className="login-wrap">
          <div className="login-heading">
            <div className="login-symbol">
              <LockKeyhole size={20} />
            </div>
            <div className="login-welcome">ยินดีต้อนรับกลับมา</div>
            <h2>เข้าสู่ระบบ</h2>
            <p>กรอกข้อมูลบัญชีของคุณเพื่อเข้าสู่ระบบ</p>
          </div>
          <form className="login-form" onSubmit={submit}>
            <label htmlFor="username">ชื่อผู้ใช้</label>
            <div className="input-wrap">
              <UsersRound size={18} />
              <input
                id="username"
                autoComplete="username"
                placeholder="กรอกชื่อผู้ใช้"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                required
              />
            </div>
            <div className="password-label">
              <label htmlFor="password">รหัสผ่าน</label>
              <span>ติดต่อผู้ดูแลระบบหากลืมรหัสผ่าน</span>
            </div>
            <div className="input-wrap">
              <LockKeyhole size={18} />
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="กรอกรหัสผ่าน"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required
              />
              <button
                type="button"
                className="icon-button password-toggle"
                aria-label="แสดงหรือซ่อนรหัสผ่าน"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {error && <div className="alert-error">{error}</div>}
            <button className="button button-primary login-submit" type="submit" disabled={busy}>
              {busy ? (
                'กำลังเข้าสู่ระบบ…'
              ) : (
                <>
                  เข้าสู่ระบบ <ArrowRight size={17} />
                </>
              )}
            </button>
          </form>
          <div className="login-divider">
            <span />
            <span>สิทธิ์การเข้าถึง</span>
            <span />
          </div>
          <div className="role-info">
            <div>
              <ShieldCheck size={16} />
              <span>บัญชีผู้ดูแลระบบ</span>
            </div>
            <div>
              <UsersRound size={16} />
              <span>บัญชีผู้ฝึกงาน</span>
            </div>
          </div>
          <div className="admin-note">
            <LockKeyhole size={15} />
            <span>การสร้างบัญชีดำเนินการโดยผู้ดูแลระบบเท่านั้น</span>
          </div>
        </div>
        <div className="login-bottom">
          <span>ต้องการความช่วยเหลือ?</span>
          <a href="mailto:admin@interntrack.local">
            ติดต่อผู้ดูแลระบบ <ArrowUpRight size={13} />
          </a>
        </div>
      </section>
    </main>
  );
}
