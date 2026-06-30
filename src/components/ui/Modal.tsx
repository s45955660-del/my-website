import { motion, AnimatePresence } from 'framer-motion';
import { createPortal } from 'react-dom';
import { useEffect, type ReactNode } from 'react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  wide?: boolean;
}

export default function Modal({ open, onClose, title, children, wide }: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const html = document.documentElement;
    const body = document.body;
    const prevHtmlOverflow = html.style.overflow;
    const prevBodyOverflow = body.style.overflow;
    html.style.overflow = 'hidden';
    body.style.overflow = 'hidden';
    return () => {
      html.style.overflow = prevHtmlOverflow;
      body.style.overflow = prevBodyOverflow;
    };
  }, [open]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[200] flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="absolute inset-0 bg-ink/25 backdrop-blur-sm" onClick={onClose} />
          <motion.div
            className={`relative z-10 max-h-[min(90vh,calc(100dvh-2rem))] w-full overflow-y-auto rounded-3xl border border-white/70 bg-white/95 shadow-2xl backdrop-blur-md ${
              wide ? 'max-w-4xl' : 'max-w-lg'
            }`}
            initial={{ scale: 0.94, y: 16 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.94, y: 16 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 flex items-center justify-between border-b border-brand-100 bg-white/95 px-6 py-4 backdrop-blur-sm">
              <h2 className="text-xl font-bold text-ink">{title}</h2>
              <button
                type="button"
                onClick={onClose}
                className="rounded-full bg-brand-50 px-3 py-1 text-sm font-semibold text-brand-600 hover:bg-brand-100"
              >
                关闭
              </button>
            </div>
            <div className="p-6">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

export function Toast({ message }: { message: string | null }) {
  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {message && (
        <motion.div
          className="fixed left-1/2 top-6 z-[220] max-w-[90vw] -translate-x-1/2 rounded-2xl bg-brand-500 px-6 py-3 text-center text-base font-bold text-white shadow-xl sm:text-lg"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
        >
          {message}
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
