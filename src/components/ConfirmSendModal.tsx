import React from 'react';
import { Mail, X } from 'lucide-react';
import { PendingEmailDraft } from '../types/agribot';

interface ConfirmSendModalProps {
  draft: PendingEmailDraft | null;
  isSending: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export const ConfirmSendModal: React.FC<ConfirmSendModalProps> = ({
  draft,
  isSending,
  onCancel,
  onConfirm,
}) => {
  if (!draft) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B2E1B]/65 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-send-title"
    >
      <div className="glass-panel-solid w-full max-w-lg rounded-2xl p-6 text-[#0B2E1B]">
        <div className="flex items-start justify-between gap-4 border-b border-[#228B45]/15 pb-4">
          <div className="flex items-center gap-2.5">
            <Mail className="h-5 w-5 text-[#228B45]" />
            <h2 id="confirm-send-title" className="font-display text-lg font-semibold">
              Send email via Gmail?
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={isSending}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#3E5C4A] hover:bg-[#F4F7F4]"
            aria-label="Cancel email send"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-3 text-sm">
          <div>
            <p className="text-xs font-medium text-[#3E5C4A]">Recipient</p>
            <p className="mt-0.5 font-medium text-[#0B2E1B]">{draft.to}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-[#3E5C4A]">Subject</p>
            <p className="mt-0.5 font-medium text-[#0B2E1B]">{draft.subject}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-[#3E5C4A]">Message preview</p>
            <pre className="mt-1 max-h-48 overflow-y-auto whitespace-pre-wrap rounded-xl bg-[#F4F7F4] p-3 font-sans text-xs leading-relaxed text-[#123D26]">
              {draft.body}
            </pre>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3 border-t border-[#228B45]/15 pt-4">
          <button
            type="button"
            onClick={onCancel}
            disabled={isSending}
            className="rounded-xl border border-[#228B45]/20 bg-white px-4 py-2 text-sm font-semibold text-[#123D26] hover:bg-[#F4F7F4] disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isSending}
            className="btn-agri-primary rounded-xl px-5 py-2 text-sm font-semibold whitespace-nowrap"
          >
            {isSending ? 'Sending...' : 'Confirm & Send'}
          </button>
        </div>
      </div>
    </div>
  );
};
