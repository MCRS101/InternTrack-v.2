import { useMemo, useState } from 'react';
import { Search, Trash2 } from 'lucide-react';
import { api } from '../lib/api.js';
import { formatThaiDate, initials } from '../lib/formatters.js';
import { EmptyState } from '../components/EntryTable.jsx';

export default function UserManagement({
  users,
  currentUser,
  token,
  onReload,
  onPassword,
  onEdit,
  onViewProfile,
  onDelete,
  onNotice,
}) {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const filtered = useMemo(
    () =>
      users.filter(
        (person) =>
          `${person.name} ${person.username} ${person.department} ${person.academic_year}`
            .toLowerCase()
            .includes(search.toLowerCase()) &&
          (roleFilter === 'all' || person.role === roleFilter),
      ),
    [users, search, roleFilter],
  );
  return (
    <section className="panel users-panel">
      <div className="user-toolbar">
        <div>
          <h2>
            บัญชีทั้งหมด <span className="total-count">{filtered.length}</span>
          </h2>
          <p>บัญชีที่ผู้ดูแลระบบสร้างและจัดการ</p>
        </div>
        <div className="toolbar-filters">
          <div className="search-field">
            <Search size={17} />
            <input
              aria-label="ค้นหาบัญชี"
              placeholder="ค้นหาชื่อหรือชื่อผู้ใช้"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <kbd>/</kbd>
          </div>
          <select
            aria-label="กรองตามสิทธิ์"
            className="filter-select"
            value={roleFilter}
            onChange={(event) => setRoleFilter(event.target.value)}
          >
            <option value="all">ทุกสิทธิ์</option>
            <option value="admin">ผู้ดูแลระบบ</option>
            <option value="user">ผู้ฝึกงาน</option>
          </select>
        </div>
      </div>
      <div className="table-scroll">
        <table className="data-table users-table">
          <thead>
            <tr>
              <th>ชื่อผู้ใช้งาน</th>
              <th>ชื่อผู้ใช้</th>
              <th>สิทธิ์</th>
              <th>แผนก / สถานที่ฝึก</th>
              <th>ข้อมูลฝึกงาน</th>
              <th>สถานะ</th>
              <th>วันที่สร้าง</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {filtered.map((person) => (
              <tr
                key={person.id}
                className="account-row"
                tabIndex={0}
                aria-label={`ดูรายละเอียดบัญชี ${person.name}`}
                onClick={() => onViewProfile(person)}
                onKeyDown={(event) => {
                  if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) {
                    event.preventDefault();
                    onViewProfile(person);
                  }
                }}
              >
                <td>
                  <div className="person-cell">
                    <div className={`avatar ${person.role === 'admin' ? 'avatar-admin' : ''}`}>
                      {initials(person.name)}
                    </div>
                    <div>
                      <strong>{person.name}</strong>
                      <span>ID-{String(person.id).padStart(4, '0')}</span>
                    </div>
                  </div>
                </td>
                <td className="username-cell">@{person.username}</td>
                <td>
                  <span
                    className={`role-pill ${person.role === 'admin' ? 'role-admin' : 'role-user'}`}
                  >
                    <span />
                    {person.role === 'admin' ? 'ผู้ดูแลระบบ' : 'ผู้ฝึกงาน'}
                  </span>
                </td>
                <td>{person.department || <span className="muted">ยังไม่ระบุ</span>}</td>
                <td>
                  <button
                    type="button"
                    className="profile-summary profile-summary-button"
                    onClick={() => onViewProfile(person)}
                    aria-label={`ดูรายละเอียดบัญชี ${person.name}`}
                    title="คลิกเพื่อดูรายละเอียดบัญชี"
                  >
                    {person.position && <span title={person.position}><b>ตำแหน่ง:</b> {person.position}</span>}
                    {person.skills && <span title={person.skills}><b>ทักษะ:</b> {person.skills}</span>}
                    {person.faculty && <span title={`${person.faculty}${person.branch ? ` · ${person.branch}` : ''}`}><b>การศึกษา:</b> {person.faculty}{person.branch ? ` · ${person.branch}` : ''}{person.academic_year ? ` · ปี ${person.academic_year}` : ''}</span>}
                    {!person.faculty && person.academic_year && <span title={person.academic_year}><b>ปีการศึกษา:</b> {person.academic_year}</span>}
                    {person.internship_goals && <span title={person.internship_goals}><b>อยากทำ:</b> {person.internship_goals}</span>}
                    {person.expected_outcomes && <span title={person.expected_outcomes}><b>คาดหวัง:</b> {person.expected_outcomes}</span>}
                    {!person.position && !person.skills && !person.faculty && !person.academic_year && !person.internship_goals && !person.expected_outcomes && (
                      <span className="muted">ยังไม่ได้กรอกโปรไฟล์</span>
                    )}
                  </button>
                </td>
                <td>
                  <span className={`active-pill ${person.active ? '' : 'inactive'}`}>
                    <span />
                    {person.active ? 'ใช้งาน' : 'ปิดใช้งาน'}
                  </span>
                </td>
                <td className="date-cell">{formatThaiDate(new Date(person.created_at))}</td>
                <td>
                  <div className="row-actions">
                    <button className="text-action" onClick={(event) => { event.stopPropagation(); onPassword(person); }}>
                      ตั้งรหัสผ่าน
                    </button>
                    <button className="text-action" onClick={(event) => { event.stopPropagation(); onEdit(person); }}>
                      แก้ไขข้อมูลผู้ใช้งาน
                    </button>
                    <button
                      className="text-action text-action-danger"
                      disabled={person.id === currentUser.id}
                      title={person.id === currentUser.id ? 'ไม่สามารถลบบัญชีที่กำลังใช้งานได้' : 'ลบบัญชีถาวร'}
                      onClick={(event) => { event.stopPropagation(); onDelete(person); }}
                    >
                      <Trash2 size={12} /> ลบบัญชี
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <EmptyState text={users.length ? 'ไม่พบบัญชีที่ตรงกับคำค้นหา' : 'ยังไม่มีบัญชีในระบบ'} />
        )}
      </div>
      <div className="table-footer">
        <span>
          แสดง <strong>{filtered.length}</strong> จาก <strong>{users.length}</strong> บัญชี
        </span>
        <div>
          <span className="footer-status-dot" /> อัปเดตข้อมูลแล้ว
        </div>
      </div>
    </section>
  );
}
