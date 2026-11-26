import { useEffect, useMemo, useState } from 'react';
import { Download, FileSpreadsheet, FileText, UsersRound } from 'lucide-react';
import { api } from '../lib/api.js';
import { formatThaiDate } from '../lib/formatters.js';

const statusLabel = (status) =>
  status === 'approved' ? 'อนุมัติแล้ว' : status === 'rejected' ? 'ไม่อนุมัติ' : 'รออนุมัติ';

function escapeXml(value) {
  return String(value ?? '').replace(
    /[&<>"']/g,
    (character) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&apos;',
      })[character],
  );
}

function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function makeZip(files) {
  const encoder = new TextEncoder();
  const crc32 = (bytes) => {
    let crc = 0xffffffff;
    for (const byte of bytes) {
      crc ^= byte;
      for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
    return (crc ^ 0xffffffff) >>> 0;
  };
  const chunks = [];
  const directory = [];
  let offset = 0;
  for (const [name, content] of files) {
    const filename = encoder.encode(name);
    const data = encoder.encode(content);
    const crc = crc32(data);
    const local = new Uint8Array(30 + filename.length + data.length);
    const header = new DataView(local.buffer);
    header.setUint32(0, 0x04034b50, true);
    header.setUint16(4, 20, true);
    header.setUint16(6, 0x0800, true);
    header.setUint32(14, crc, true);
    header.setUint32(18, data.length, true);
    header.setUint32(22, data.length, true);
    header.setUint16(26, filename.length, true);
    local.set(filename, 30);
    local.set(data, 30 + filename.length);
    chunks.push(local);
    const central = new Uint8Array(46 + filename.length);
    const centralHeader = new DataView(central.buffer);
    centralHeader.setUint32(0, 0x02014b50, true);
    centralHeader.setUint16(4, 20, true);
    centralHeader.setUint16(6, 20, true);
    centralHeader.setUint16(8, 0x0800, true);
    centralHeader.setUint32(16, crc, true);
    centralHeader.setUint32(20, data.length, true);
    centralHeader.setUint32(24, data.length, true);
    centralHeader.setUint16(28, filename.length, true);
    centralHeader.setUint32(42, offset, true);
    central.set(filename, 46);
    directory.push(central);
    offset += local.length;
  }
  const directorySize = directory.reduce((sum, chunk) => sum + chunk.length, 0);
  const end = new Uint8Array(22);
  const endHeader = new DataView(end.buffer);
  endHeader.setUint32(0, 0x06054b50, true);
  endHeader.setUint16(8, files.length, true);
  endHeader.setUint16(10, files.length, true);
  endHeader.setUint32(12, directorySize, true);
  endHeader.setUint32(16, offset, true);
  return new Blob([...chunks, ...directory, end], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}

function exportExcel(report) {
  const rows = [
    ['วันที่', 'เวลาเข้า', 'เวลาออก', 'เวลาพัก (นาที)', 'ชั่วโมงสุทธิ', 'สถานะ', 'หมายเหตุ', 'ผู้อนุมัติ'],
    ...report.entries.map((entry) => [
      formatThaiDate(new Date(`${entry.work_date}T12:00:00`)),
      entry.clock_in || '',
      entry.clock_out || '',
      Math.round((entry.paused_seconds || 0) / 60),
      entry.worked_hours == null ? '' : Number(entry.worked_hours.toFixed(2)),
      statusLabel(entry.approval_status),
      entry.note || entry.approval_note || '',
      entry.approver_name || '',
    ]),
  ];
  const planRows = [
    ['งานที่ปฏิบัติ', 'วันที่เริ่ม', 'วันที่สิ้นสุด', 'เวลาเริ่ม', 'เวลาสิ้นสุด', 'สีปฏิทิน', 'รายละเอียด'],
    ...(report.plans || []).map((plan) => [
      plan.title,
      formatThaiDate(new Date(`${plan.start_date}T12:00:00`)),
      formatThaiDate(new Date(`${plan.end_date}T12:00:00`)),
      plan.start_time,
      plan.end_time,
      plan.color,
      plan.description || '',
    ]),
  ];
  const columns = (index) => {
    let value = index + 1;
    let label = '';
    while (value) {
      value -= 1;
      label = String.fromCharCode(65 + (value % 26)) + label;
      value = Math.floor(value / 26);
    }
    return label;
  };
  const sheetXml = (data) =>
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${data.map((row, rowIndex) => `<row r="${rowIndex + 1}">${row.map((cell, cellIndex) => (typeof cell === 'number' ? `<c r="${columns(cellIndex)}${rowIndex + 1}"><v>${cell}</v></c>` : `<c r="${columns(cellIndex)}${rowIndex + 1}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(cell)}</t></is></c>`)).join('')}</row>`).join('')}</sheetData></worksheet>`;
  const summary = [
    ['รายงานเวลาฝึกงาน'],
    ['ชื่อ', report.user.name],
    ['ชื่อผู้ใช้', report.user.username],
    ['แผนก', report.user.department],
    ['คณะ', report.user.faculty],
    ['สาขา', report.user.branch],
    ['ปีการศึกษา', report.user.academic_year],
    ['วันที่อนุมัติ', report.summary.approved_days],
    ['ชั่วโมงที่อนุมัติ', report.summary.approved_hours],
    ['แผนงานในปฏิทิน', (report.plans || []).length],
  ];
  const workbook =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Summary" sheetId="1" r:id="rId1"/><sheet name="Attendance" sheetId="2" r:id="rId2"/><sheet name="Calendar plans" sheetId="3" r:id="rId3"/></sheets></workbook>';
  const relationships =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet3.xml"/></Relationships>';
  const contentTypes =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet3.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>';
  const rootRels =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>';
  const blob = makeZip([
    ['[Content_Types].xml', contentTypes],
    ['_rels/.rels', rootRels],
    ['xl/workbook.xml', workbook],
    ['xl/_rels/workbook.xml.rels', relationships],
    ['xl/worksheets/sheet1.xml', sheetXml(summary)],
    ['xl/worksheets/sheet2.xml', sheetXml(rows)],
    ['xl/worksheets/sheet3.xml', sheetXml(planRows)],
  ]);
  saveBlob(blob, `interntrack-${report.user.username}-report.xlsx`);
}

function exportPdf(report) {
  const popup = window.open('', '_blank');
  if (!popup) throw new Error('เบราว์เซอร์บล็อกหน้าพิมพ์ กรุณาอนุญาตป๊อปอัปแล้วลองใหม่');
  const rows = report.entries
    .map(
      (entry) =>
        `<tr><td>${escapeXml(formatThaiDate(new Date(`${entry.work_date}T12:00:00`)))}</td><td>${escapeXml(entry.clock_in || '—')}</td><td>${escapeXml(entry.clock_out || '—')}</td><td>${entry.worked_hours == null ? '—' : `${entry.worked_hours.toFixed(2)} ชม.`}</td><td>${escapeXml(statusLabel(entry.approval_status))}</td><td>${escapeXml(entry.note || entry.approval_note || '—')}</td></tr>`,
    )
    .join('');
  const planRows = (report.plans || [])
    .map(
      (plan) =>
        `<tr><td>${escapeXml(plan.title)}</td><td>${escapeXml(formatThaiDate(new Date(`${plan.start_date}T12:00:00`)))}</td><td>${escapeXml(formatThaiDate(new Date(`${plan.end_date}T12:00:00`)))}</td><td>${escapeXml(plan.start_time)}–${escapeXml(plan.end_time)} น.</td><td>${escapeXml(plan.description || '—')}</td></tr>`,
    )
    .join('');
  popup.document.write(
    `<!doctype html><html lang="th"><meta charset="utf-8"><title>รายงานเวลาฝึกงาน ${escapeXml(report.user.name)}</title><style>@page{size:A4 landscape;margin:14mm}body{font:12px Arial,sans-serif;color:#26352a}h1{font-size:21px;margin:0 0 12px}h2{font-size:15px;margin:24px 0 8px}p{margin:5px 0}.summary{margin:16px 0;padding:12px;background:#eef4ed;border-radius:8px}table{width:100%;border-collapse:collapse;margin-top:12px}th,td{border:1px solid #cfd8d0;padding:7px;text-align:left}th{background:#edf2ed}td{vertical-align:top}.section{break-inside:avoid}@media print{body{print-color-adjust:exact;-webkit-print-color-adjust:exact}}</style><h1>รายงานเวลาฝึกงาน</h1><p><b>ชื่อ:</b> ${escapeXml(report.user.name)}　<b>ชื่อผู้ใช้:</b> ${escapeXml(report.user.username)}</p><p><b>ปีการศึกษา:</b> ${escapeXml(report.user.academic_year || 'ไม่ระบุ')}　<b>แผนก:</b> ${escapeXml(report.user.department || '—')}</p><div class="summary"><b>วันที่อนุมัติ:</b> ${report.summary.approved_days} วัน　 <b>ชั่วโมงที่อนุมัติ:</b> ${report.summary.approved_hours.toFixed(2)} ชั่วโมง　 <b>จำนวนรายการ:</b> ${report.entries.length}　 <b>แผนงานปฏิทิน:</b> ${(report.plans || []).length}</div><section class="section"><h2>รายการลงเวลา</h2><table><thead><tr><th>วันที่</th><th>เวลาเข้า</th><th>เวลาออก</th><th>ชั่วโมงสุทธิ</th><th>สถานะ</th><th>หมายเหตุ</th></tr></thead><tbody>${rows || '<tr><td colspan="6">ไม่มีรายการลงเวลา</td></tr>'}</tbody></table></section><section class="section"><h2>แผนงานในปฏิทิน</h2><table><thead><tr><th>งานที่ปฏิบัติ</th><th>วันที่เริ่ม</th><th>วันที่สิ้นสุด</th><th>เวลา</th><th>รายละเอียด</th></tr></thead><tbody>${planRows || '<tr><td colspan="5">ไม่มีแผนงานในปฏิทิน</td></tr>'}</tbody></table></section><script>window.addEventListener('load',()=>window.print())<\/script></html>`,
  );
  popup.document.close();
}

export default function ExportPage({ user, isAdmin, token, calendarPlans = [] }) {
  const [selectedYear, setSelectedYear] = useState(isAdmin ? '' : user.academic_year || '');
  const [selectedId, setSelectedId] = useState(isAdmin ? '' : String(user.id));
  const [users, setUsers] = useState([]);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState('');
  useEffect(() => {
    if (!isAdmin) return;
    api('/users/export-options', { token })
      .then((data) => setUsers(data.users))
      .catch((err) => setError(err.message));
  }, [isAdmin, token]);
  const years = useMemo(
    () =>
      [
        ...new Set(
          users
            .filter((person) => person.role === 'user' && person.academic_year)
            .map((person) => person.academic_year),
        ),
      ].sort((a, b) => b.localeCompare(a, 'th', { numeric: true })),
    [users],
  );
  const availableUsers = useMemo(
    () => users.filter((person) => person.role === 'user' && person.academic_year === selectedYear),
    [users, selectedYear],
  );

  useEffect(() => {
    setSelectedId('');
    setReport(null);
  }, [selectedYear]);

  const loadReport = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    setReport(null);
    try {
      const query = isAdmin ? `?userId=${encodeURIComponent(selectedId)}` : '';
      const data = await api(`/entries/export${query}`, { token });
      const visibleCalendarPlans = isAdmin
        ? calendarPlans.filter((plan) => String(plan.user_id) === String(selectedId))
        : calendarPlans;
      const plansById = new Map(
        [...(data.report.plans || []), ...visibleCalendarPlans].map((plan) => [plan.id, plan]),
      );
      setReport({ ...data.report, plans: [...plansById.values()] });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const download = async (format) => {
    if (!report) return;
    setDownloading(format);
    setError('');
    try {
      if (format === 'excel') exportExcel(report);
      else exportPdf(report);
    } catch (err) {
      setError(err.message);
    } finally {
      setDownloading('');
    }
  };

  return (
    <section className="panel export-panel">
      <div className="panel-heading">
        <div>
          <h2>รายงานเวลาฝึกงาน</h2>
          <span>
            {isAdmin ? 'เลือกปีการศึกษาและผู้ฝึกงานเพื่อดูหรือส่งออกรายงาน' : 'ส่งออกรายงานบันทึกเวลาในบัญชีของคุณ'}
          </span>
        </div>
      </div>
      <form className="export-filters" onSubmit={loadReport}>
        {isAdmin && (
          <>
            <label className="field">
              <span>ปีการศึกษา</span>
              <select
                required
                value={selectedYear}
                onChange={(event) => setSelectedYear(event.target.value)}
              >
                <option value="">เลือกปีการศึกษา</option>
                {years.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>ชื่อผู้ฝึกงาน</span>
              <select
                required
                value={selectedId}
                onChange={(event) => setSelectedId(event.target.value)}
                disabled={!selectedYear}
              >
                <option value="">{selectedYear ? 'เลือกผู้ฝึกงาน' : 'เลือกปีการศึกษาก่อน'}</option>
                {availableUsers.map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.name}
                    {person.active ? '' : ' (ปิดใช้งาน)'}
                  </option>
                ))}
              </select>
            </label>
          </>
        )}
        <button
          className="button button-primary"
          type="submit"
          disabled={loading || (isAdmin && !selectedId)}
        >
          <UsersRound size={15} />
          {loading ? 'กำลังโหลด…' : 'แสดงรายงาน'}
        </button>
      </form>
      {error && (
        <p className="export-error" role="alert">
          {error}
        </p>
      )}
      {report && (
        <>
          <div className="export-summary">
            <div>
              <span>ผู้ฝึกงาน</span>
              <strong>{report.user.name}</strong>
            </div>
            <div>
              <span>ปีการศึกษา</span>
              <strong>{report.user.academic_year || 'ไม่ระบุ'}</strong>
            </div>
            <div>
              <span>วันที่อนุมัติ</span>
              <strong>{report.summary.approved_days} วัน</strong>
            </div>
            <div>
              <span>ชั่วโมงที่อนุมัติ</span>
              <strong>{report.summary.approved_hours.toFixed(2)} ชม.</strong>
            </div>
          </div>
          <div className="export-toolbar">
            <span>รายการลงเวลา {report.entries.length} รายการ</span>
            <div>
              <button
                className="button button-outline"
                type="button"
                onClick={() => download('pdf')}
                disabled={Boolean(downloading)}
              >
                <FileText size={15} />
                {downloading === 'pdf' ? 'กำลังเตรียม PDF…' : 'Export PDF'}
              </button>
              <button
                className="button button-primary"
                type="button"
                onClick={() => download('excel')}
                disabled={Boolean(downloading)}
              >
                <FileSpreadsheet size={15} />
                {downloading === 'excel' ? 'กำลังเตรียม Excel…' : 'Export Excel'}
              </button>
            </div>
          </div>
          <div className="table-scroll">
            <table className="data-table export-table">
              <thead>
                <tr>
                  <th>วันที่</th>
                  <th>เวลาเข้า</th>
                  <th>เวลาออก</th>
                  <th>เวลาพัก</th>
                  <th>ชั่วโมงสุทธิ</th>
                  <th>สถานะ</th>
                  <th>หมายเหตุ</th>
                </tr>
              </thead>
              <tbody>
                {report.entries.map((entry) => (
                  <tr key={entry.id}>
                    <td>{formatThaiDate(new Date(`${entry.work_date}T12:00:00`))}</td>
                    <td>{entry.clock_in || '—'}</td>
                    <td>{entry.clock_out || '—'}</td>
                    <td>{Math.round((entry.paused_seconds || 0) / 60)} นาที</td>
                    <td>
                      {entry.worked_hours == null ? '—' : `${entry.worked_hours.toFixed(2)} ชม.`}
                    </td>
                    <td>{statusLabel(entry.approval_status)}</td>
                    <td>{entry.note || entry.approval_note || '—'}</td>
                  </tr>
                ))}
                {!report.entries.length && (
                  <tr>
                    <td colSpan="7" className="export-empty">
                      ไม่มีรายการลงเวลา
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="export-calendar-heading">
            <h3>แผนงานในปฏิทิน</h3>
            <span>{(report.plans || []).length} แผนงาน</span>
          </div>
          <div className="table-scroll">
            <table className="data-table export-table">
              <thead>
                <tr>
                  <th>งานที่ปฏิบัติ</th>
                  <th>วันที่เริ่ม</th>
                  <th>วันที่สิ้นสุด</th>
                  <th>เวลา</th>
                  <th>รายละเอียด</th>
                </tr>
              </thead>
              <tbody>
                {(report.plans || []).map((plan) => (
                  <tr key={plan.id}>
                    <td>{plan.title}</td>
                    <td>{formatThaiDate(new Date(`${plan.start_date}T12:00:00`))}</td>
                    <td>{formatThaiDate(new Date(`${plan.end_date}T12:00:00`))}</td>
                    <td>
                      {plan.start_time}–{plan.end_time} น.
                    </td>
                    <td>{plan.description || '—'}</td>
                  </tr>
                ))}
                {!(report.plans || []).length && (
                  <tr>
                    <td colSpan="5" className="export-empty">
                      ไม่มีแผนงานในปฏิทิน
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
      {!report && !loading && !error && (
        <div className="export-placeholder">
          <Download size={19} />
          <span>{isAdmin ? 'เลือกปีและผู้ฝึกงานเพื่อแสดงรายงาน' : 'กดแสดงรายงานเพื่อดูข้อมูลของคุณ'}</span>
        </div>
      )}
    </section>
  );
}
