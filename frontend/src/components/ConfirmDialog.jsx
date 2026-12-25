import Modal from './Modal';
import { AlertTriangle } from 'lucide-react';

export default function ConfirmDialog({ open, onClose, onConfirm, title = 'Are you sure?', message, loading }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <>
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-danger" onClick={onConfirm} disabled={loading}>
            {loading ? 'Deleting...' : 'Yes, Delete'}
          </button>
        </>
      }
    >
      <div className="flex gap-3 items-start">
        <AlertTriangle className="text-amber-500 shrink-0 mt-0.5" size={22} />
        <p className="text-sm text-slate-600 dark:text-slate-300">{message || 'This action cannot be undone.'}</p>
      </div>
    </Modal>
  );
}
