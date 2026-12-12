import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

const AUTO_CLOSE_MS = 1800;

interface SaveSuccessPayload {
  id: number;
  title: string;
  message: string;
}

interface SaveSuccessContextValue {
  showSaveSuccess: (message?: string, title?: string) => void;
}

const SaveSuccessContext = createContext<SaveSuccessContextValue | null>(null);

export function SaveSuccessProvider({ children }: { children: ReactNode }) {
  const [popup, setPopup] = useState<SaveSuccessPayload | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [remainingMs, setRemainingMs] = useState(AUTO_CLOSE_MS);
  const idCounterRef = useRef(0);
  const timerStartRef = useRef<number>(0);
  const remainingRef = useRef<number>(AUTO_CLOSE_MS);
  const prefersReducedMotion = useReducedMotion();

  const showSaveSuccess = useCallback(
    (
      message = 'ข้อมูลถูกบันทึกลงในระบบเรียบร้อยแล้ว',
      title = 'บันทึกข้อมูลเสร็จสิ้นแล้ว'
    ) => {
      idCounterRef.current += 1;
      remainingRef.current = AUTO_CLOSE_MS;
      setRemainingMs(AUTO_CLOSE_MS);
      setIsPaused(false);
      setPopup({
        id: idCounterRef.current,
        title,
        message,
      });
    },
    []
  );

  const closePopup = useCallback(() => {
    setPopup(null);
    setIsPaused(false);
    remainingRef.current = AUTO_CLOSE_MS;
    setRemainingMs(AUTO_CLOSE_MS);
  }, []);

  useEffect(() => {
    if (!popup) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closePopup();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [popup, closePopup]);

  useEffect(() => {
    if (!popup) return;
    if (isPaused) return;

    timerStartRef.current = performance.now();
    const timeoutId = window.setTimeout(() => {
      closePopup();
    }, remainingRef.current);

    return () => {
      window.clearTimeout(timeoutId);
      const elapsed = performance.now() - timerStartRef.current;
      const nextRemaining = Math.max(0, remainingRef.current - elapsed);
      remainingRef.current = nextRemaining;
      setRemainingMs(nextRemaining);
    };
  }, [popup, isPaused, closePopup]);

  const toastNode = (
    <div className="no-print pointer-events-none fixed inset-x-0 top-4 z-[90] flex justify-center px-4">
      <AnimatePresence mode="wait">
        {popup && (
          <motion.div
            key={popup.id}
            role="status"
            aria-live="polite"
            aria-labelledby="save-success-modal-title"
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -12, scale: 0.97 }}
            animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.98 }}
            transition={{
              duration: prefersReducedMotion ? 0.01 : 0.12,
              ease: [0.16, 1, 0.3, 1],
            }}
            style={{ willChange: 'transform, opacity' }}
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            onFocusCapture={() => setIsPaused(true)}
            onBlurCapture={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                setIsPaused(false);
              }
            }}
            className="pointer-events-auto relative flex w-full max-w-md items-start gap-3 overflow-hidden rounded-2xl border border-[#DCE6F2] bg-white px-4 py-3.5 shadow-xl dark:border-[#334155] dark:bg-[#1E293B]"
          >
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#BBF7D0] bg-[#ECFDF5] text-[#16A34A] dark:border-[#166534] dark:bg-[#143322] dark:text-[#4ADE80]">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            </div>

            <div className="min-w-0 flex-1 pr-6">
              <h3
                id="save-success-modal-title"
                className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]"
              >
                {popup.title}
              </h3>
              <p className="mt-0.5 text-xs leading-relaxed text-[#475569] dark:text-[#CBD5E1]">
                {popup.message}
              </p>
            </div>

            <button
              type="button"
              onClick={closePopup}
              aria-label="ปิดการแจ้งเตือน"
              className="absolute right-2.5 top-2.5 rounded-lg p-1.5 text-[#64748B] hover:bg-[#F4F8FC] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:bg-[#334155] dark:hover:text-[#F1F5F9] transition-colors"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>

            <div
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-0.5 bg-[#E2E8F0] dark:bg-[#334155]"
            >
              <motion.div
                key={`bar-${popup.id}-${isPaused ? 'paused' : 'run'}`}
                initial={{ scaleX: Math.max(0, Math.min(1, remainingMs / AUTO_CLOSE_MS)) }}
                animate={{
                  scaleX: isPaused
                    ? Math.max(0, Math.min(1, remainingMs / AUTO_CLOSE_MS))
                    : 0,
                }}
                transition={{
                  duration: isPaused ? 0 : Math.max(0.05, remainingMs / 1000),
                  ease: 'linear',
                }}
                style={{ transformOrigin: 'left', willChange: 'transform' }}
                className="h-full w-full bg-[#16A34A] dark:bg-[#4ADE80]"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  return (
    <SaveSuccessContext.Provider value={{ showSaveSuccess }}>
      {children}
      {typeof document !== 'undefined' ? createPortal(toastNode, document.body) : toastNode}
    </SaveSuccessContext.Provider>
  );
}

export function useSaveSuccess(): SaveSuccessContextValue {
  const ctx = useContext(SaveSuccessContext);
  if (!ctx) {
    return {
      showSaveSuccess: () => {},
    };
  }
  return ctx;
}
