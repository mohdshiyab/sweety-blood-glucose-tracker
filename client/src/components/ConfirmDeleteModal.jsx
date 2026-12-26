import { useEffect } from 'react';
import { Trash2 } from 'lucide-react';
import { formatDisplayDate } from '../utils/dates.js';

export function ConfirmDeleteModal({ reading, onConfirm, onClose, deleting = false }) {
  useEffect(() => {
    if (!reading) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [reading, onClose]);

  if (!reading) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#14211E]/35 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-sm rounded-2xl border border-[#E5E8E4] bg-white p-6 shadow-xl">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-50 text-rose-600">
            <Trash2 className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 id="delete-modal-title" className="text-base font-bold text-[#14211E]">
              Delete reading?
            </h2>
            <p className="mt-1 text-sm text-[#556560]">
              Remove <span className="font-semibold text-[#14211E]">{reading.slotLabel}</span> (
              <span className="tabular-nums font-semibold text-[#14211E]">
                {reading.value} mg/dl
              </span>
              ) on {formatDisplayDate(reading.date)}? This cannot be undone.
            </p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#E5E8E4] bg-white px-4 py-2 text-sm font-medium text-[#556560] hover:bg-[#F1F3F0] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={deleting}
            className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60 cursor-pointer"
          >
            {deleting ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  );
}
