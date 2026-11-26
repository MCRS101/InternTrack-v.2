import { useState } from 'react';
import { Check, ImagePlus, UserRound, X } from 'lucide-react';
import { api } from '../lib/api.js';

const MAX_IMAGE_BYTES = 1.5 * 1024 * 1024;

export default function ProfilePage({ user, token, onSaved }) {
  const isAdmin = user.role === 'admin';
  const [form, setForm] = useState({
    name: user.name || '',
    position: user.position || '',
    department: user.department || '',
    branch: user.branch || '',
    faculty: user.faculty || '',
    academic_year: user.academic_year || '',
    avatar_data: user.avatar_data || '',
    skills: user.skills || '',
    internship_goals: user.internship_goals || '',
    expected_outcomes: user.expected_outcomes || '',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));
  const selectImage = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setError('เลือกรูป PNG, JPG หรือ WebP');
      event.target.value = '';
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError('รูปโปรไฟล์ต้องมีขนาดไม่เกิน 1.5 MB');
      event.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      update('avatar_data', String(reader.result || ''));
      setError('');
    };
    reader.onerror = () => setError('อ่านไฟล์รูปไม่สำเร็จ กรุณาลองใหม่');
    reader.readAsDataURL(file);
  };
  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const result = await api('/users/me/profile', {
        token,
        method: 'PATCH',
        body: JSON.stringify(form),
      });
      onSaved(result.user);
    } catch (reason) {
      setError(reason.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="panel profile-panel">
      <div className="profile-intro">
        <div className="profile-avatar-wrap">
          {form.avatar_data ? (
            <img className="profile-avatar" src={form.avatar_data} alt="รูปโปรไฟล์" />
          ) : (
            <div className="profile-avatar profile-avatar-empty"><UserRound size={32} /></div>
          )}
          <label className="button button-quiet profile-photo-button">
            <ImagePlus size={15} /> เปลี่ยนรูป
            <input type="file" accept="image/png,image/jpeg,image/webp" onChange={selectImage} />
          </label>
          {form.avatar_data && (
            <button type="button" className="profile-remove-photo" onClick={() => update('avatar_data', '')}>
              <X size={13} /> ลบรูป
            </button>
          )}
        </div>
        <div>
          <span className="profile-kicker">{isAdmin ? 'โปรไฟล์ผู้ดูแลระบบ' : 'โปรไฟล์ผู้ฝึกงาน'}</span>
          <h2>{form.name || user.username}</h2>
          <p>@{user.username} · {user.role === 'admin' ? 'ผู้ดูแลระบบ' : 'ผู้ฝึกงาน'}</p>
        </div>
      </div>
      <form className="profile-form" onSubmit={submit}>
        <div className="profile-section-heading">
          <h3>ข้อมูลส่วนตัว</h3>
          <span>{isAdmin ? 'ข้อมูลสำหรับบัญชีผู้ดูแลระบบ' : 'ข้อมูลแนะนำตัวและวางแผนการฝึกงาน'}</span>
        </div>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="profile-name">ชื่อ-นามสกุล</label>
            <input id="profile-name" value={form.name} onChange={(event) => update('name', event.target.value)} required maxLength={120} />
          </div>
          {isAdmin && (
            <div className="field">
              <label htmlFor="profile-position">ตำแหน่ง</label>
              <input id="profile-position" value={form.position} onChange={(event) => update('position', event.target.value)} maxLength={120} placeholder="เช่น ผู้ดูแลระบบ" />
            </div>
          )}
          <div className="field">
            <label htmlFor="profile-department">แผนก / สถานที่ฝึกงาน</label>
            <input id="profile-department" value={form.department} onChange={(event) => update('department', event.target.value)} maxLength={120} />
          </div>
          {!isAdmin && (
            <>
              <div className="field">
                <label htmlFor="profile-faculty">คณะ</label>
                <input id="profile-faculty" value={form.faculty} onChange={(event) => update('faculty', event.target.value)} maxLength={120} placeholder="ชื่อคณะ" />
              </div>
              <div className="field">
                <label htmlFor="profile-branch">สาขาวิชา</label>
                <input id="profile-branch" value={form.branch} onChange={(event) => update('branch', event.target.value)} maxLength={120} placeholder="ชื่อสาขาวิชา" />
              </div>
              <div className="field">
                <label htmlFor="profile-year">ปีการศึกษา</label>
                <input id="profile-year" value={form.academic_year} onChange={(event) => update('academic_year', event.target.value)} maxLength={32} placeholder="เช่น 2569" />
              </div>
              <div className="field field-full">
                <label htmlFor="profile-skills">มีความสามารถหรือทักษะอะไรบ้าง</label>
                <textarea id="profile-skills" rows={3} maxLength={2000} placeholder="เช่น ใช้ Excel, ออกแบบกราฟิก, เขียนโปรแกรม, สื่อสารภาษาอังกฤษ" value={form.skills} onChange={(event) => update('skills', event.target.value)} />
              </div>
              <div className="field field-full">
                <label htmlFor="profile-goals">อยากทำอะไรระหว่างฝึกงาน</label>
                <textarea id="profile-goals" rows={3} maxLength={2000} placeholder="งานหรือประสบการณ์ที่อยากลองทำ" value={form.internship_goals} onChange={(event) => update('internship_goals', event.target.value)} />
              </div>
              <div className="field field-full">
                <label htmlFor="profile-outcomes">คิดว่าจะได้อะไรกลับไปจากการฝึกงานที่นี่</label>
                <textarea id="profile-outcomes" rows={3} maxLength={2000} placeholder="ความรู้ ทักษะ หรือประสบการณ์ที่คาดหวัง" value={form.expected_outcomes} onChange={(event) => update('expected_outcomes', event.target.value)} />
              </div>
            </>
          )}
        </div>
        {error && <div className="alert-error">{error}</div>}
        <div className="profile-actions">
          <span>รูปภาพรองรับ PNG, JPG และ WebP ขนาดไม่เกิน 1.5 MB</span>
          <button className="button button-primary" type="submit" disabled={busy}>
            <Check size={16} /> {busy ? 'กำลังบันทึก…' : 'บันทึกโปรไฟล์'}
          </button>
        </div>
      </form>
    </section>
  );
}
