import { useEffect } from 'react';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

export interface WorkspaceConfirmRequest {
  title: string;
  description: string;
  details?: string[];
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'warning' | 'danger' | 'primary';
}

interface WorkspaceConfirmDialogProps {
  request: WorkspaceConfirmRequest | null;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function WorkspaceConfirmDialog({
  request,
  busy = false,
  onConfirm,
  onCancel,
}: WorkspaceConfirmDialogProps) {
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!request || busy) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [request, busy, onCancel]);

  const isDanger = request?.tone === 'danger';
  const confirmBg = isDanger
    ? 'bg-[#DC2626] hover:bg-[#B91C1C] text-white'
    : 'bg-[#1E3A8A] hover:bg-[#172554] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] text-white';

  return (
    <AnimatePresence>
      {request && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={request.title}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0.01 : 0.15, ease: 'easeOut' }}
          style={{ willChange: 'opacity' }}
          onClick={(e) => {
            if (!busy && e.target === e.currentTarget) onCancel();
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4"
        >
          <motion.div
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: 8 }}
            animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 4 }}
            transition={{
              duration: prefersReducedMotion ? 0.01 : 0.17,
              ease: [0.16, 1, 0.3, 1],
            }}
            style={{ willChange: 'transform, opacity' }}
            className="w-full max-w-md rounded-2xl border border-[#DCE6F2] dark:border-[#334155] bg-white dark:bg-[#1E293B] p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div
                  className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                    isDanger
                      ? 'bg-[#FEE2E2] dark:bg-red-950/60 text-[#DC2626] dark:text-red-300'
                      : 'bg-[#E0F2FE] dark:bg-sky-950/60 text-[#0284C7] dark:text-sky-300'
                  }`}
                >
                  {isDanger ? (
                    <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                  ) : (
                    <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                  )}
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    {request.title}
                  </h3>
                  <p className="mt-1 text-sm text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                    {request.description}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onCancel}
                disabled={busy}
                aria-label="ปิดหน้าต่างยืนยัน"
                className="rounded-lg p-1 text-[#64748B] dark:text-[#94A3B8] hover:bg-[#F4F8FC] dark:hover:bg-[#334155] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {request.details && request.details.length > 0 && (
              <ul className="rounded-xl border border-[#DCE6F2] dark:border-[#334155] bg-[#F4F8FC] dark:bg-[#0F172A] px-4 py-3 space-y-1.5 text-xs text-[#334155] dark:text-[#CBD5E1]">
                {request.details.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-[#2563EB] dark:text-[#7DD3FC] font-bold">•</span>
                    <span className="break-all">{item}</span>
                  </li>
                ))}
              </ul>
            )}

            <div className="flex flex-wrap justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={onCancel}
                disabled={busy}
                className="rounded-xl border border-[#CBD5E1] dark:border-[#475569] bg-white dark:bg-[#0F172A] px-4 py-2 text-xs font-semibold text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F4F8FC] dark:hover:bg-[#334155] transition-colors disabled:opacity-60"
              >
                {request.cancelLabel || 'ยกเลิก'}
              </button>
              <button
                type="button"
                onClick={onConfirm}
                disabled={busy}
                className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors disabled:opacity-60 ${confirmBg}`}
              >
                {busy ? 'กำลังดำเนินการ...' : request.confirmLabel || 'ยืนยันดำเนินการ'}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
