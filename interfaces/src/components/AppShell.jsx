import {
  Activity,
  ArrowUpRight,
  Bell,
  ChevronDown,
  ChevronRight,
  FileClock,
  Fingerprint,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  UsersRound,
  X,
  Clock3,
  CalendarDays,
  Settings,
  BadgeCheck,
} from 'lucide-react';
import Brand from './Brand.jsx';
import { initials, fullDate } from '../lib/formatters.js';

export function LoadingScreen() {
  return (
    <div className="loading-screen">
      <div className="loading-mark">
        <Fingerprint size={25} />
      </div>
      <span>กำลังเตรียมพื้นที่ทำงาน…</span>
    </div>
  );
}
export function Toast({ message, onClose }) {
  if (!message) return null;
  return (
    <div className="toast">
      <span>
        <ShieldCheck size={16} />
      </span>
      {message}
      <button onClick={onClose} className="icon-button" aria-label="ปิด">
        <X size={16} />
      </button>
    </div>
  );
}
export function AppShell({
  user,
  isAdmin,
  page,
  usersCount,
  pendingCount,
  mobileMenu,
  onMenu,
  onPage,
  onLogout,
  children,
}) {
  const title =
    page === 'overview'
      ? 'ภาพรวม'
      : page === 'attendance'
        ? 'บันทึกเวลา'
        : page === 'schedule'
          ? 'ตารางเรียน'
        : page === 'profile'
          ? 'โปรไฟล์ของฉัน'
          : page === 'users'
            ? 'จัดการบัญชี'
            : page === 'approvals'
              ? 'อนุมัติเวลา'
              : page === 'settings'
                ? 'ตั้งค่าการลงเวลา'
                : page === 'export'
                  ? 'ส่งออกรายงาน'
                  : 'หน้าต่างหลัก';
  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileMenu ? 'sidebar-open' : ''}`}>
        <div className="sidebar-top">
          <Brand />
          <button
            className="icon-button sidebar-close"
            onClick={() => onMenu(false)}
            aria-label="ปิดเมนู"
          >
            <X size={20} />
          </button>
        </div>
        <div className="workspace-switch">
          <div className="workspace-avatar">
            <Activity size={16} />
          </div>
          <div className="workspace-copy">
            <span>WORKSPACE</span>
            <strong>การฝึกงาน</strong>
          </div>
          <ChevronDown size={16} />
        </div>
        <div className="nav-label">เมนูหลัก</div>
        <nav className="side-nav">
          <NavItem
            icon={<LayoutDashboard size={18} />}
            label="ภาพรวม"
            page="overview"
            current={page}
            onPage={onPage}
            onMenu={onMenu}
          />
          <NavItem
            icon={<Clock3 size={18} />}
            label="บันทึกเวลา"
            page="attendance"
            current={page}
            onPage={onPage}
            onMenu={onMenu}
          />
          <NavItem
            icon={<CalendarDays size={18} />}
            label="ตารางเรียน"
            page="schedule"
            current={page}
            onPage={onPage}
            onMenu={onMenu}
          />
          <NavItem
            icon={<FileClock size={18} />}
            label="ส่งออกรายงาน"
            page="export"
            current={page}
            onPage={onPage}
            onMenu={onMenu}
          />
          {isAdmin && (
            <>
              <div className="nav-label nav-label-secondary">จัดการระบบ</div>
              <NavItem
                icon={<BadgeCheck size={18} />}
                label="อนุมัติเวลา"
                page="approvals"
                current={page}
                onPage={onPage}
                onMenu={onMenu}
                count={pendingCount || undefined}
              />
              <NavItem
                icon={<UsersRound size={18} />}
                label="บัญชีผู้ใช้งาน"
                page="users"
                current={page}
                onPage={onPage}
                onMenu={onMenu}
                count={usersCount || '–'}
              />
              <NavItem
                icon={<Settings size={18} />}
                label="ตั้งค่าการลงเวลา"
                page="settings"
                current={page}
                onPage={onPage}
                onMenu={onMenu}
              />
            </>
          )}
        </nav>
        <div className="sidebar-spacer" />
        <div className="help-card">
          <div className="help-icon">
            <ShieldCheck size={17} />
          </div>
          <strong>ต้องการความช่วยเหลือ?</strong>
          <span>ติดต่อผู้ดูแลระบบ</span>
          <a href="mailto:admin@interntrack.local">
            ส่งข้อความ <ArrowUpRight size={13} />
          </a>
          <div className="help-decoration" />
        </div>
        <div className="sidebar-account">
          <button
            type="button"
            className="sidebar-profile-trigger"
            aria-label="เปิดโปรไฟล์ของฉัน"
            onClick={() => {
              onPage('profile');
              onMenu(false);
            }}
          >
            <div className={`avatar ${isAdmin ? 'avatar-admin' : ''}`}>
              {user.avatar_data ? <img src={user.avatar_data} alt="" /> : initials(user.name)}
            </div>
            <div className="account-copy">
              <strong>{user.name}</strong>
              <span>{isAdmin ? 'ผู้ดูแลระบบ' : 'ผู้ฝึกงาน'}</span>
            </div>
          </button>
          <button onClick={onLogout} className="icon-button logout-button" title="ออกจากระบบ">
            <LogOut size={17} />
          </button>
        </div>
      </aside>
      {mobileMenu && (
        <button className="mobile-scrim" onClick={() => onMenu(false)} aria-label="ปิดเมนู" />
      )}
      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="icon-button mobile-menu-button"
              onClick={() => onMenu(true)}
              aria-label="เปิดเมนู"
            >
              <Menu size={20} />
            </button>
            <div className="breadcrumb">
              พื้นที่ทำงาน <ChevronRight size={14} />
              <strong>{title}</strong>
            </div>
          </div>
          <div className="topbar-right">
            <div className="topbar-date">
              <span>{fullDate}</span>
            </div>
            <span className="topbar-line" />
            <button className="icon-button notification-button" aria-label="การแจ้งเตือน">
              <Bell size={18} />
              <span />
            </button>
            <div className="topbar-user">
              <div className={`avatar avatar-small ${isAdmin ? 'avatar-admin' : ''}`}>
                {user.avatar_data ? <img src={user.avatar_data} alt="" /> : initials(user.name)}
              </div>
              <div className="topbar-user-copy">
                <strong>{user.name}</strong>
                <span>{isAdmin ? 'ผู้ดูแลระบบ' : 'ผู้ฝึกงาน'}</span>
              </div>
              <ChevronDown size={15} />
            </div>
          </div>
        </header>
        {children}
      </main>
    </div>
  );
}
function NavItem({ icon, label, page, current, onPage, onMenu, count }) {
  return (
    <button
      className={`nav-item ${page === current ? 'active' : ''}`}
      onClick={() => {
        onPage(page);
        onMenu(false);
      }}
    >
      {icon}
      <span>{label}</span>
      {count !== undefined && <span className="nav-count">{count}</span>}
      {page === current && <span className="active-indicator" />}
    </button>
  );
}
