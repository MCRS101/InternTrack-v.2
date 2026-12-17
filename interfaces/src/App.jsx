import { useCallback, useEffect, useMemo, useState } from 'react';
import { Activity, LockKeyhole, Plus } from 'lucide-react';
import { api } from './lib/api.js';
import { monthKey } from './lib/formatters.js';
import Login from './components/Login.jsx';
import {
  ClockModal,
  CreateUserModal,
  DeleteUserModal,
  EditUserModal,
  PasswordModal,
  UserDetailModal,
} from './components/AccountModals.jsx';
import { AppShell, LoadingScreen, Toast } from './components/AppShell.jsx';
import { InternHoursSummary, MetricGrid, OverviewPanels, RecordsPanel } from './components/DashboardSections.jsx';
import UserManagement from './pages/UserManagement.jsx';
import ApprovalQueue from './pages/ApprovalQueue.jsx';
import AttendanceSettings from './pages/AttendanceSettings.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import ExportPage from './pages/ExportPage.jsx';
import ClassSchedulePage from './pages/ClassSchedulePage.jsx';
import WorkPlanModal from './components/WorkPlanModal.jsx';
import PlanDayModal from './components/PlanDayModal.jsx';

function App() {
  const [auth, setAuth] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('interntrack-auth') || 'null');
    } catch {
      return null;
    }
  });
  const [page, setPage] = useState('overview');
  const [busy, setBusy] = useState(Boolean(auth));
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [metrics, setMetrics] = useState(null);
  const [users, setUsers] = useState([]);
  const [registrationRequests, setRegistrationRequests] = useState([]);
  const [entries, setEntries] = useState([]);
  const [plans, setPlans] = useState([]);
  const [month, setMonth] = useState(new Date());
  const [modal, setModal] = useState('');
  const [target, setTarget] = useState(null);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [planDate, setPlanDate] = useState('');
  const [selectedPlanDay, setSelectedPlanDay] = useState('');
  const [mobileMenu, setMobileMenu] = useState(false);
  const user = auth?.user;
  const token = auth?.token;
  const isAdmin = user?.role === 'admin';
  const reload = useCallback(async () => {
    if (!auth?.token) return;
    setError('');
    try {
      const planRequest = api(`/plans?month=${monthKey(month)}`, { token: auth.token });
      const [dashboard, entryData, planData] = await Promise.all([
        api('/dashboard', { token: auth.token }),
        api(`/entries?month=${monthKey(month)}`, { token: auth.token }),
        planRequest,
      ]);
      setMetrics(dashboard.metrics);
      setEntries(entryData.entries);
      setPlans(planData.plans);
      if (auth.user.role === 'admin') {
        const [result, registrations] = await Promise.all([
          api('/users', { token: auth.token }),
          api('/users/registrations', { token: auth.token }),
        ]);
        setUsers(result.users);
        setRegistrationRequests(registrations.requests);
      }
    } catch (err) {
      setError(err.message);
      if (/เซสชัน|เข้าสู่ระบบ/.test(err.message)) {
        localStorage.removeItem('interntrack-auth');
        setAuth(null);
      }
    }
  }, [auth, month]);
  useEffect(() => {
    let cancelled = false;
    if (!auth?.token) {
      setBusy(false);
      return;
    }
    api('/auth/me', { token: auth.token })
      .then(({ user: verified }) => {
        if (cancelled) return;
        const next = { ...auth, user: verified };
        localStorage.setItem('interntrack-auth', JSON.stringify(next));
        setAuth(next);
      })
      .catch(() => {
        if (!cancelled) {
          localStorage.removeItem('interntrack-auth');
          setAuth(null);
        }
      })
      .finally(() => {
        if (!cancelled) setBusy(false);
      });
    return () => {
      cancelled = true;
    }; // authenticate only for the initial stored session
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (auth?.token) reload();
  }, [auth?.token, reload]);
  useEffect(() => {
    if (toast) {
      const id = window.setTimeout(() => setToast(''), 3200);
      return () => window.clearTimeout(id);
    }
  }, [toast]);
  const login = async (credentials) => {
    const result = await api('/auth/login', { method: 'POST', body: JSON.stringify(credentials) });
    const next = { token: result.token, user: result.user };
    localStorage.setItem('interntrack-auth', JSON.stringify(next));
    setAuth(next);
    setPage('overview');
    setBusy(false);
  };
  const logout = async () => {
    try {
      await api('/auth/logout', { token });
    } catch {
      /* local session can still be cleared */
    }
    localStorage.removeItem('interntrack-auth');
    setAuth(null);
    setMetrics(null);
    setUsers([]);
    setEntries([]);
    setPlans([]);
  };
  const entryMap = useMemo(
    () => Object.fromEntries(entries.map((entry) => [entry.work_date, entry])),
    [entries],
  );
  const todayKey = (() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  })();
  const todayEntry = isAdmin ? null : metrics?.today;
  const monthTitle = new Intl.DateTimeFormat('th-TH', { month: 'long', year: 'numeric' }).format(
    month,
  );
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const firstDay = new Date(month.getFullYear(), month.getMonth(), 1).getDay();
  if (busy) return <LoadingScreen />;
  if (!auth || !user)
    return (
      <Login
        onLogin={login}
        onRegister={(details) =>
          api('/auth/register', { method: 'POST', body: JSON.stringify(details) })
        }
      />
    );
  const sectionTitle =
    page === 'overview'
      ? 'ภาพรวม'
      : page === 'attendance'
        ? 'บันทึกเวลา'
        : page === 'schedule'
          ? 'ตารางเรียน'
        : page === 'profile'
          ? 'โปรไฟล์ของฉัน'
          : page === 'export'
            ? 'ส่งออกรายงาน'
            : page === 'users'
              ? 'จัดการบัญชี'
              : 'รายงานเวลา';
  return (
    <AppShell
      user={user}
      isAdmin={isAdmin}
      page={page}
      usersCount={users.length}
      pendingCount={metrics?.pending}
      mobileMenu={mobileMenu}
      onMenu={setMobileMenu}
      onPage={setPage}
      onLogout={logout}
    >
      <section className="page-content">
        <div className="page-heading">
          <div>
            <div className="eyebrow">
              <span className="eyebrow-dot" /> WORK PLACEMENT PORTAL
            </div>
            <h1>
              {sectionTitle}
              <span>.</span>
            </h1>
            <p>
              {page === 'profile'
                ? 'แนะนำทักษะและเป้าหมายการฝึกงานของคุณ'
                : page === 'users'
                  ? 'เพิ่มและจัดการบัญชีผู้ใช้งานในระบบ'
                  : page === 'attendance'
                    ? 'บันทึกและติดตามชั่วโมงการฝึกงาน'
                    : page === 'schedule'
                      ? isAdmin ? 'ดูตารางเรียนประจำสัปดาห์ของผู้ฝึกงาน' : 'จัดการตารางเรียนประจำสัปดาห์ของคุณ'
                    : page === 'reports'
                      ? 'ตรวจสอบและสรุปเวลาฝึกงานของทุกคน'
                      : page === 'approvals'
                        ? 'ตรวจสอบและอนุมัติรายการเวลาฝึกงาน'
                        : page === 'settings'
                          ? 'กำหนดช่วงเวลาและสถานะการเปิดรับลงเวลา'
                          : page === 'export'
                            ? 'เลือกปีการศึกษาและผู้ใช้งานเพื่อส่งออกรายงาน'
                            : 'ยินดีต้อนรับกลับมา นี่คือสรุปการฝึกงานของคุณ'}
            </p>
          </div>
          <div className="heading-actions">
            <span className="live-badge">
              <span /> ข้อมูลล่าสุด
            </span>
            {isAdmin && page === 'users' && (
              <button className="button button-primary" onClick={() => setModal('create')}>
                <Plus size={17} /> เพิ่มบัญชีใหม่
              </button>
            )}
          </div>
        </div>
        {error && (
          <div className="page-error">
            <span>{error}</span>
            <button className="icon-button" onClick={reload}>
              <Activity size={16} />
            </button>
          </div>
        )}
        {['overview', 'attendance', 'reports'].includes(page) && (
          <>
            <MetricGrid isAdmin={isAdmin} metrics={metrics} user={user} todayEntry={todayEntry} />
            {page === 'overview' && isAdmin && (
              <InternHoursSummary summaries={metrics?.hourSummary || []} />
            )}
            {page === 'overview' && (
              <OverviewPanels
                isAdmin={isAdmin}
                month={month}
                setMonth={setMonth}
                firstDay={firstDay}
                daysInMonth={daysInMonth}
                entryMap={entryMap}
                todayKey={todayKey}
                entries={entries}
                users={users}
                todayEntry={todayEntry}
                attendance={metrics?.attendance}
                onClock={setModal}
                onPauseAction={async (action) => {
                  try {
                    await api(`/entries/${action}`, {
                      token,
                      method: 'POST',
                      body: JSON.stringify({}),
                    });
                    await reload();
                    setToast(action === 'pause' ? 'เริ่มพักแล้ว ระบบหยุดนับชั่วโมงชั่วคราว' : 'เริ่มฝึกต่อแล้ว');
                  } catch (actionError) {
                    setToast(actionError.message);
                  }
                }}
                plans={plans}
                onPlanDaySelect={setSelectedPlanDay}
                onPlanAdd={(date = todayKey) => {
                  setSelectedPlan(null);
                  setPlanDate(date);
                  setModal('plan');
                }}
                onPlanEdit={(plan) => {
                  setSelectedPlan(plan);
                  setPlanDate(plan.start_date);
                  setModal('plan');
                }}
              />
            )}
            {page === 'attendance' && (
              <RecordsPanel entries={entries} admin={isAdmin} month={month} setMonth={setMonth} />
            )}
            {page === 'reports' && isAdmin && (
              <RecordsPanel
                entries={entries}
                admin
                month={month}
                setMonth={setMonth}
                title="รายงานการลงเวลา"
                subtitle={`รายชื่อบันทึกเวลาของเดือน ${monthTitle}`}
              />
            )}
          </>
        )}
        {page === 'users' && isAdmin && (
          <UserManagement
            users={users}
            registrationRequests={registrationRequests}
            currentUser={user}
            token={token}
            onReload={reload}
            onPassword={(person) => {
              setTarget(person);
              setModal('password');
            }}
            onEdit={(person) => {
              setTarget(person);
              setModal('edit-user');
            }}
            onViewProfile={(person) => {
              setTarget(person);
              setModal('user-details');
            }}
            onDelete={(person) => {
              setTarget(person);
              setModal('delete-user');
            }}
            onNotice={setToast}
          />
        )}
        {page === 'schedule' && (
          <ClassSchedulePage token={token} isAdmin={isAdmin} users={users} onNotice={setToast} />
        )}
        {page === 'profile' && (
          <ProfilePage
            user={user}
            token={token}
            onSaved={(updatedUser) => {
              const next = { ...auth, user: updatedUser };
              localStorage.setItem('interntrack-auth', JSON.stringify(next));
              setAuth(next);
              setToast('บันทึกโปรไฟล์เรียบร้อยแล้ว');
            }}
          />
        )}
        {page === 'approvals' && isAdmin && (
          <ApprovalQueue
            token={token}
            onNotice={(message) => {
              setToast(message);
              reload();
            }}
          />
        )}
        {page === 'settings' && isAdmin && <AttendanceSettings token={token} onNotice={setToast} />}
        {page === 'export' && (
          <ExportPage user={user} isAdmin={isAdmin} token={token} calendarPlans={plans} />
        )}
        <footer className="page-footer">
          <span>
            © 2026 InternTrack <span className="footer-separator">·</span> ระบบลงเวลาฝึกงาน
          </span>
          <span>
            ข้อมูลของคุณถูกจัดเก็บอย่างปลอดภัย <LockKeyhole size={13} />
          </span>
        </footer>
      </section>
      {modal === 'create' && (
        <CreateUserModal
          token={token}
          onClose={() => setModal('')}
          onCreated={() => {
            reload();
            setToast('สร้างบัญชีใหม่เรียบร้อยแล้ว');
          }}
        />
      )}
      {modal === 'password' && (
        <PasswordModal
          token={token}
          target={target}
          onClose={() => setModal('')}
          onSaved={() => setToast('เปลี่ยนรหัสผ่านเรียบร้อยแล้ว')}
        />
      )}
      {modal === 'edit-user' && (
        <EditUserModal
          token={token}
          target={target}
          onClose={() => setModal('')}
          onSaved={async () => {
            await reload();
            setToast('บันทึกข้อมูลผู้ใช้งานเรียบร้อยแล้ว');
          }}
        />
      )}
      {modal === 'user-details' && (
        <UserDetailModal token={token} target={target} onClose={() => setModal('')} />
      )}
      {modal === 'delete-user' && (
        <DeleteUserModal
          token={token}
          target={target}
          onClose={() => setModal('')}
          onDeleted={async () => {
            await reload();
            setModal('');
            setToast('ลบบัญชีและข้อมูลที่เกี่ยวข้องเรียบร้อยแล้ว');
          }}
        />
      )}
      {modal === 'plan' && !isAdmin && (
        <WorkPlanModal
          token={token}
          plan={selectedPlan}
          initialDate={planDate}
          onClose={() => setModal('')}
          onSaved={async () => {
            await reload();
            setModal('');
            setToast(selectedPlan ? 'แก้ไขแผนงานเรียบร้อยแล้ว' : 'เพิ่มแผนงานเรียบร้อยแล้ว');
          }}
          onDeleted={async () => {
            await reload();
            setModal('');
            setToast('ลบแผนงานเรียบร้อยแล้ว');
          }}
        />
      )}
      {selectedPlanDay && modal !== 'plan' && (
        <PlanDayModal
          date={selectedPlanDay}
          plans={plans}
          isAdmin={isAdmin}
          token={token}
          onAdd={() => {
            setSelectedPlan(null);
            setPlanDate(selectedPlanDay);
            setModal('plan');
          }}
          onEdit={(plan) => {
            setSelectedPlan(plan);
            setPlanDate(plan.start_date);
            setModal('plan');
          }}
          onDeleted={async () => {
            await reload();
            setToast('ลบแผนงานเรียบร้อยแล้ว');
          }}
          onClose={() => setSelectedPlanDay('')}
        />
      )}
      {(modal === 'clock-in' || modal === 'clock-out') && (
        <ClockModal
          mode={modal}
          token={token}
          onClose={() => setModal('')}
          onSaved={() => {
            reload();
            setToast('บันทึกเวลาเรียบร้อยแล้ว');
          }}
        />
      )}
      <Toast message={toast} onClose={() => setToast('')} />
    </AppShell>
  );
}

export default App;
