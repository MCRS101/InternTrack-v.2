import { useEffect, useState } from 'react';
import { ArrowRight, Check, Clock3, Plus, Trash2 } from 'lucide-react';
import { api } from '../lib/api.js';
import { fullDate, currentTime, formatThaiDate, initials } from '../lib/formatters.js';
import Modal from './Modal.jsx';

export function CreateUserModal({ token, onClose, onCreated }) {
  const [form, setForm] = useState({
    username: '',
    name: '',
    department: '',
    academic_year: '',
    role: 'user',
    password: '',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api('/users', { token, method: 'POST', body: JSON.stringify(form) });
      onCreated();
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal title="เพิ่มบัญชีใหม่" description="กำหนดข้อมูลเข้าสู่ระบบและสิทธิ์การใช้งาน" onClose={onClose}>
      <form className="modal-form" onSubmit={submit}>
        <div className="form-grid">
          <div className="field">
            <label>ชื่อ-นามสกุล</label>
            <input
              autoFocus
              placeholder="เช่น กานต์พิชชา ใจดี"
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              required
            />
          </div>
          <div className="field">
            <label>ชื่อผู้ใช้</label>
            <input
              placeholder="เช่น kanpitcha"
              value={form.username}
              onChange={(event) => setForm({ ...form, username: event.target.value })}
              required
            />
          </div>
          <div className="field">
            <label>แผนก / สถานที่ฝึกงาน</label>
            <input
              placeholder="เช่น ฝ่ายเทคโนโลยีสารสนเทศ"
              value={form.department}
              onChange={(event) => setForm({ ...form, department: event.target.value })}
            />
          </div>
          {form.role === 'user' && (
            <div className="field">
              <label>ปีการศึกษา</label>
              <input
                placeholder="เช่น 2569"
                value={form.academic_year}
                onChange={(event) => setForm({ ...form, academic_year: event.target.value })}
                maxLength={32}
              />
            </div>
          )}
          <div className="field">
            <label>สิทธิ์การใช้งาน</label>
            <select
              value={form.role}
              onChange={(event) => setForm({ ...form, role: event.target.value })}
            >
              <option value="user">ผู้ฝึกงาน (User)</option>
              <option value="admin">ผู้ดูแลระบบ (Admin)</option>
            </select>
          </div>
          <div className="field field-full">
            <label>รหัสผ่านเริ่มต้น</label>
            <input
              type="password"
              placeholder="อย่างน้อย 8 ตัวอักษร"
              value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })}
              required
              minLength={8}
            />
            <small>ผู้ใช้สามารถเปลี่ยนรหัสผ่านได้โดยติดต่อผู้ดูแลระบบ</small>
          </div>
        </div>
        {error && <div className="alert-error">{error}</div>}
        <div className="modal-actions">
          <button type="button" className="button button-quiet" onClick={onClose}>
            ยกเลิก
          </button>
          <button className="button button-primary" disabled={busy} type="submit">
            <Plus size={16} /> {busy ? 'กำลังบันทึก…' : 'สร้างบัญชี'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function EditUserModal({ token, target, onClose, onSaved }) {
  const [form, setForm] = useState({
    name: target.name || '',
    department: target.department || '',
    academic_year: target.academic_year || '',
    role: target.role || 'user',
    active: Boolean(target.active),
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api(`/users/${target.id}`, {
        token,
        method: 'PATCH',
        body: JSON.stringify(form),
      });
      await onSaved();
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal title="แก้ไขข้อมูลผู้ใช้งาน" description={`บัญชี ${target.username}`} onClose={onClose}>
      <form className="modal-form" onSubmit={submit}>
        <div className="form-grid">
          <div className="field field-full">
            <label>ชื่อ-นามสกุล</label>
            <input autoFocus value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
          </div>
          <div className="field field-full">
            <label>แผนก / สถานที่ฝึกงาน</label>
            <input value={form.department} onChange={(event) => setForm({ ...form, department: event.target.value })} />
          </div>
          {form.role === 'user' && (
            <div className="field field-full">
              <label>ปีการศึกษา</label>
              <input
                value={form.academic_year}
                onChange={(event) => setForm({ ...form, academic_year: event.target.value })}
                maxLength={32}
                placeholder="เช่น 2569"
              />
            </div>
          )}
          <div className="field field-full">
            <label>สิทธิ์การใช้งาน</label>
            <select value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })}>
              <option value="user">ผู้ฝึกงาน (User)</option>
              <option value="admin">ผู้ดูแลระบบ (Admin)</option>
            </select>
          </div>
          <div className="field field-full">
            <label>สถานะบัญชี</label>
            <select
              value={form.active ? 'active' : 'inactive'}
              onChange={(event) => setForm({ ...form, active: event.target.value === 'active' })}
            >
              <option value="active">เปิดใช้งาน</option>
              <option value="inactive">ปิดบัญชี</option>
            </select>
          </div>
        </div>
        {error && <div className="alert-error">{error}</div>}
        <div className="modal-actions">
          <button type="button" className="button button-quiet" onClick={onClose}>ยกเลิก</button>
          <button className="button button-primary" disabled={busy} type="submit">
            <Check size={16} /> {busy ? 'กำลังบันทึก…' : 'บันทึกข้อมูล'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function UserDetailModal({ token, target, onClose }) {
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let cancelled = false;
    api(`/users/${target.id}`, { token })
      .then(({ user }) => {
        if (!cancelled) setDetail(user);
      })
      .catch((reason) => {
        if (!cancelled) setError(reason.message);
      });
    return () => {
      cancelled = true;
    };
  }, [target.id, token]);
  const value = (text) => text || <span className="muted">ยังไม่ระบุ</span>;
  return (
    <Modal
      title="รายละเอียดบัญชีผู้ใช้งาน"
      description={`บัญชี @${target.username}`}
      onClose={onClose}
      wide
    >
      {error ? (
        <div className="modal-form"><div className="alert-error">{error}</div></div>
      ) : !detail ? (
        <div className="account-detail-loading">กำลังโหลดข้อมูลบัญชี…</div>
      ) : (
        <div className="account-detail">
          <div className="account-detail-heading">
            <div className={`avatar account-detail-avatar ${detail.role === 'admin' ? 'avatar-admin' : ''}`}>
              {detail.avatar_data ? <img src={detail.avatar_data} alt="" /> : initials(detail.name)}
            </div>
            <div>
              <h3>{detail.name}</h3>
              <span>@{detail.username} · ID-{String(detail.id).padStart(4, '0')}</span>
            </div>
            <span className={`active-pill ${detail.active ? '' : 'inactive'}`}>
              <span />{detail.active ? 'ใช้งาน' : 'ปิดบัญชี'}
            </span>
          </div>
          <div className="account-detail-grid">
            <article><span>ประเภทบัญชี</span><strong>{detail.role === 'admin' ? 'ผู้ดูแลระบบ' : 'ผู้ฝึกงาน'}</strong></article>
            {detail.role === 'admin' && <article><span>ตำแหน่ง</span><strong>{value(detail.position)}</strong></article>}
            <article><span>แผนก / สถานที่ฝึก</span><strong>{value(detail.department)}</strong></article>
            {detail.role === 'user' && (
              <>
                <article><span>คณะ</span><strong>{value(detail.faculty)}</strong></article>
                <article><span>สาขาวิชา</span><strong>{value(detail.branch)}</strong></article>
                <article><span>ปีการศึกษา</span><strong>{value(detail.academic_year)}</strong></article>
                <article className="account-detail-wide"><span>ความสามารถและทักษะ</span><strong>{value(detail.skills)}</strong></article>
                <article className="account-detail-wide"><span>สิ่งที่อยากทำระหว่างฝึกงาน</span><strong>{value(detail.internship_goals)}</strong></article>
                <article className="account-detail-wide"><span>สิ่งที่คาดว่าจะได้รับจากการฝึกงาน</span><strong>{value(detail.expected_outcomes)}</strong></article>
              </>
            )}
            <article><span>วันที่สร้างบัญชี</span><strong>{formatThaiDate(new Date(detail.created_at))}</strong></article>
          </div>
          <div className="modal-actions">
            <button type="button" className="button button-quiet" onClick={onClose}>ปิด</button>
          </div>
        </div>
      )}
    </Modal>
  );
}

export function DeleteUserModal({ token, target, onClose, onDeleted }) {
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (event) => {
    event.preventDefault();
    if (username !== target.username) return;
    setBusy(true);
    setError('');
    try {
      await api(`/users/${target.id}`, { token, method: 'DELETE' });
      await onDeleted();
    } catch (reason) {
      setError(reason.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal
      title="ยืนยันการลบบัญชีถาวร"
      description={`บัญชี ${target.username} · ${target.name}`}
      onClose={onClose}
    >
      <form className="modal-form" onSubmit={submit}>
        <div className="delete-account-warning">
          <strong>การลบนี้ย้อนกลับไม่ได้</strong>
          <span>โปรไฟล์ ประวัติลงเวลา ข้อมูลอนุมัติ แผนงาน และเซสชันของบัญชีนี้จะถูกลบออกจากฐานข้อมูล</span>
        </div>
        <div className="field">
          <label htmlFor="confirm-delete-username">
            พิมพ์ชื่อผู้ใช้ <strong>{target.username}</strong> เพื่อยืนยัน
          </label>
          <input
            id="confirm-delete-username"
            autoFocus
            autoComplete="off"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            placeholder={target.username}
            required
          />
        </div>
        {error && <div className="alert-error">{error}</div>}
        <div className="modal-actions">
          <button type="button" className="button button-quiet" onClick={onClose}>ยกเลิก</button>
          <button
            type="submit"
            className="button button-danger"
            disabled={busy || username !== target.username}
          >
            <Trash2 size={15} /> {busy ? 'กำลังลบ…' : 'ลบบัญชีถาวร'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function PasswordModal({ token, target, onClose, onSaved }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api(`/users/${target.id}/password`, {
        token,
        method: 'PUT',
        body: JSON.stringify({ password }),
      });
      onSaved();
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal title="ตั้งรหัสผ่านใหม่" description={`บัญชี ${target.username}`} onClose={onClose}>
      <form className="modal-form" onSubmit={submit}>
        <div className="field">
          <label>รหัสผ่านใหม่</label>
          <input
            autoFocus
            type="password"
            minLength={8}
            required
            placeholder="อย่างน้อย 8 ตัวอักษร"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </div>
        {error && <div className="alert-error">{error}</div>}
        <div className="modal-actions">
          <button type="button" className="button button-quiet" onClick={onClose}>
            ยกเลิก
          </button>
          <button type="submit" disabled={busy} className="button button-primary">
            <Check size={16} /> {busy ? 'กำลังบันทึก…' : 'บันทึกรหัสผ่าน'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function ClockModal({ mode, token, onClose, onSaved }) {
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api(`/entries/${mode}`, { token, method: 'POST', body: JSON.stringify({ note }) });
      onSaved();
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal
      title={mode === 'clock-in' ? 'บันทึกเวลาเข้างาน' : 'บันทึกเวลาออกงาน'}
      description={fullDate}
      onClose={onClose}
    >
      <form className="modal-form" onSubmit={submit}>
        <div className="clock-confirm">
          <div className="clock-big">
            <Clock3 size={21} /> {currentTime()} น.
          </div>
          <div className="clock-confirm-sub">
            {mode === 'clock-in' ? 'เวลาที่ลงเข้างานวันนี้' : 'เวลาที่ลงออกงานวันนี้'}
          </div>
        </div>
        <div className="field">
          <label>
            บันทึกเพิ่มเติม <span className="optional">(ไม่บังคับ)</span>
          </label>
          <textarea
            rows={3}
            placeholder="รายละเอียดงานหรือหมายเหตุ"
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        </div>
        {error && <div className="alert-error">{error}</div>}
        <div className="modal-actions">
          <button type="button" className="button button-quiet" onClick={onClose}>
            ยกเลิก
          </button>
          <button type="submit" disabled={busy} className="button button-primary">
            {busy ? 'กำลังบันทึก…' : 'ยืนยันเวลา'} <ArrowRight size={16} />
          </button>
        </div>
      </form>
    </Modal>
  );
}
