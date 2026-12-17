import { useCallback, useEffect, useState } from 'react';
import { BadgeCheck, RefreshCw } from 'lucide-react';
import { api } from '../lib/api.js';
import { EntryTable } from '../components/EntryTable.jsx';
import ApprovalActivityModal from '../components/ApprovalActivityModal.jsx';

export default function ApprovalQueue({ token, onNotice }) {
  const [entries, setEntries] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [editedTimes, setEditedTimes] = useState({});
  const [activityEntry, setActivityEntry] = useState(null);
  const refresh = useCallback(async () => {
    setError('');
    try {
      const result = await api('/entries', { token });
      setEntries(
        result.entries.filter((entry) => entry.approval_status === 'pending' && entry.clock_out),
      );
      setEditedTimes((current) => {
        const pendingIds = new Set(
          result.entries
            .filter((entry) => entry.approval_status === 'pending' && entry.clock_out)
            .map((entry) => entry.id),
        );
        return Object.fromEntries(Object.entries(current).filter(([id]) => pendingIds.has(Number(id))));
      });
    } catch (reason) {
      setError(reason.message);
    }
  }, [token]);
  useEffect(() => {
    refresh();
  }, [refresh]);
  const decide = async (entry, decision) => {
    setBusy(true);
    setError('');
    try {
      await api(`/entries/${entry.id}/${decision}`, {
        token,
        method: 'POST',
        body: JSON.stringify(
          decision === 'approve'
            ? { clock_in: entry.clock_in, clock_out: entry.clock_out }
            : {},
        ),
      });
      setEditedTimes((current) => {
        const next = { ...current };
        delete next[entry.id];
        return next;
      });
      await refresh();
      onNotice(decision === 'approve' ? 'ลงเวลารายการนี้ได้รับอนุมัติแล้ว' : 'ปฏิเสธรายการลงเวลาแล้ว');
    } catch (reason) {
      setError(reason.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="panel table-panel approval-panel">
      <div className="approval-intro">
        <div className="setting-icon">
          <BadgeCheck size={20} />
        </div>
        <div>
          <h2>
            รายการรออนุมัติ <span className="total-count">{entries.length}</span>
          </h2>
          <p>อนุมัติหรือไม่อนุมัติรายการได้ภายใน 3 วันนับจากวันที่ลงเวลา</p>
        </div>
        <button className="button button-quiet" disabled={busy} onClick={refresh}>
          <RefreshCw size={15} /> รีเฟรช
        </button>
      </div>
      {error && <div className="page-error approval-error">{error}</div>}
      <EntryTable
        entries={entries}
        admin
        onViewActivities={setActivityEntry}
        onApprove={(entry) => decide(entry, 'approve')}
        onReject={(entry) => {
          const confirmed = window.confirm(
            `ยืนยันไม่อนุมัติรายการลงเวลาของ ${entry.user_name} วันที่ ${entry.work_date} หรือไม่?`,
          );
          if (confirmed) decide(entry, 'reject');
        }}
        editedTimes={editedTimes}
        onTimeChange={(entry, field, value) =>
          setEditedTimes((current) => ({
            ...current,
            [entry.id]: {
              clock_in: current[entry.id]?.clock_in ?? entry.clock_in,
              clock_out: current[entry.id]?.clock_out ?? entry.clock_out,
              [field]: value,
            },
          }))
        }
      />
      <div className="settings-footnote">นับชั่วโมงสะสมเฉพาะรายการที่ admin อนุมัติแล้ว</div>
      {activityEntry && (
        <ApprovalActivityModal
          entry={activityEntry}
          token={token}
          onClose={() => setActivityEntry(null)}
        />
      )}
    </section>
  );
}
