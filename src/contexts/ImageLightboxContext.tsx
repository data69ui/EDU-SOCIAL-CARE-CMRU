import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { ExternalLink, X, ZoomIn } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { buildDriveImagePreviewUrl } from '../services/googleSheetsDb';

export interface LightboxImagePayload {
  src: string;
  alt?: string;
  originalUrl?: string;
  driveFileId?: string;
}

interface ImageLightboxContextValue {
  openImage: (payload: LightboxImagePayload) => void;
  closeImage: () => void;
}

const ImageLightboxContext = createContext<ImageLightboxContextValue | null>(null);

export function ImageLightboxProvider({ children }: { children: ReactNode }) {
  const [active, setActive] = useState<LightboxImagePayload | null>(null);
  const [displaySrc, setDisplaySrc] = useState('');
  const prefersReducedMotion = useReducedMotion();

  const openImage = useCallback((payload: LightboxImagePayload) => {
    const resolved = buildDriveImagePreviewUrl(payload.src, payload.driveFileId);
    setDisplaySrc(resolved || payload.src);
    setActive(payload);
  }, []);

  const closeImage = useCallback(() => {
    setActive(null);
  }, []);

  useEffect(() => {
    if (!active) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeImage();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [active, closeImage]);

  const originalLink = active?.originalUrl || active?.src;

  return (
    <ImageLightboxContext.Provider value={{ openImage, closeImage }}>
      {children}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {active && (
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-label={active.alt || 'ดูภาพขนาดใหญ่'}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: prefersReducedMotion ? 0.01 : 0.16, ease: 'easeOut' }}
                onClick={(e) => {
                  if (e.target === e.currentTarget) closeImage();
                }}
                className="no-print fixed inset-0 z-[120] flex flex-col items-center justify-center bg-slate-950/90 backdrop-blur-xs p-3 sm:p-6"
              >
                <div className="mb-3 flex w-full max-w-5xl items-center justify-between gap-3 rounded-xl border border-slate-700/70 bg-slate-900/90 px-4 py-2.5 text-white shadow-lg">
                  <div className="flex min-w-0 items-center gap-2">
                    <ZoomIn className="h-4 w-4 shrink-0 text-sky-400" aria-hidden="true" />
                    <span className="truncate text-xs sm:text-sm font-medium">
                      {active.alt || 'ภาพถ่ายขนาดเต็ม'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {originalLink && (
                      <a
                        href={originalLink}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-600 bg-slate-800 px-3 py-1.5 text-xs font-medium text-sky-300 hover:bg-slate-700 transition-colors"
                      >
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>เปิดต้นฉบับ</span>
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={closeImage}
                      aria-label="ปิดหน้าต่างดูภาพ"
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-800 hover:bg-slate-700 px-3 py-1.5 text-xs font-medium text-white transition-colors"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                      <span>ปิด</span>
                    </button>
                  </div>
                </div>

                <motion.div
                  initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
                  animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
                  exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
                  transition={{
                    duration: prefersReducedMotion ? 0.01 : 0.18,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  onClick={(e) => e.stopPropagation()}
                  className="relative flex max-h-[82vh] max-w-5xl items-center justify-center overflow-hidden rounded-2xl border border-slate-700/60 bg-slate-900 p-2 shadow-2xl"
                >
                  <img
                    src={displaySrc}
                    alt={active.alt || 'ภาพขนาดเต็ม'}
                    referrerPolicy="no-referrer"
                    onError={() => {
                      if (active.src && displaySrc !== active.src) {
                        setDisplaySrc(active.src);
                      }
                    }}
                    className="max-h-[78vh] w-auto max-w-full rounded-xl object-contain"
                  />
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </ImageLightboxContext.Provider>
  );
}

export function useImageLightbox() {
  const ctx = useContext(ImageLightboxContext);
  if (!ctx) {
    return {
      openImage: () => {},
      closeImage: () => {},
    };
  }
  return ctx;
}
