import { useEffect, useState } from 'react';
import { Download, Eye } from 'lucide-react';
import Modal from './Modal.jsx';
import { downloadPlanAttachment } from '../lib/api.js';

export default function PlanAttachment({ token, planId, attachment, onError }) {
  const isImage = attachment.mime_type?.startsWith('image/');
  const [url, setUrl] = useState('');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [loading, setLoading] = useState(isImage);
  useEffect(() => {
    if (!isImage) return undefined;
    let objectUrl;
    let cancelled = false;
    fetch(`/api/plans/${planId}/attachments/${attachment.id}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (response) => {
        if (!response.ok) {
          const data = await response.json().catch(() => ({}));
          throw new Error(data.error || 'เปิดรูปภาพไม่สำเร็จ');
        }
        return response.blob();
      })
      .then((blob) => {
        if (!cancelled) {
          objectUrl = URL.createObjectURL(blob);
          setUrl(objectUrl);
        }
      })
      .catch((reason) => !cancelled && onError?.(reason.message))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [attachment.id, isImage, onError, planId, token]);
  const download = async () => {
    try {
      await downloadPlanAttachment(token, planId, attachment);
    } catch (reason) {
      onError?.(reason.message);
    }
  };

  if (!isImage) {
    return (
      <button type="button" className="plan-day-attachment-link" onClick={download}>
        <Download size={13} /> {attachment.file_name}
      </button>
    );
  }
  return (
    <div className="plan-image-attachment">
      {url ? (
        <button type="button" className="plan-image-thumbnail" onClick={() => setPreviewOpen(true)} title="คลิกเพื่อดูรูปขนาดใหญ่">
          <img src={url} alt={attachment.file_name} />
          <span><Eye size={14} /> ดูรูป</span>
        </button>
      ) : (
        <div className="plan-image-loading">{loading ? 'กำลังโหลดรูป…' : 'เปิดรูปไม่ได้'}</div>
      )}
      <div className="plan-image-file-info">
        <button type="button" className="plan-day-attachment-link" title={`ดาวน์โหลด ${attachment.file_name}`} onClick={download}>
          <Download size={13} /> {attachment.file_name}
        </button>
      </div>
      {previewOpen && url && (
        <Modal title={attachment.file_name} description="ตัวอย่างรูปภาพ" onClose={() => setPreviewOpen(false)} extraWide>
          <div className="plan-image-viewer">
            <img src={url} alt={attachment.file_name} />
            <button type="button" className="button button-primary" onClick={download}>
              <Download size={15} /> ดาวน์โหลดรูป
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
