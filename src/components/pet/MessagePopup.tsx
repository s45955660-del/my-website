import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import TypewriterText from '../ui/TypewriterText';

interface MessagePopupProps {
  message: string;
  petName: string;
  visible: boolean;
  onRefresh: () => void;
  onDismiss?: () => void;
}

export default function MessagePopup({
  message,
  petName,
  visible,
  onRefresh,
  onDismiss,
}: MessagePopupProps) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (visible) {
      const t = setTimeout(() => setShow(true), 400);
      return () => clearTimeout(t);
    }
    setShow(false);
    return undefined;
  }, [visible, message]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="fixed bottom-6 right-4 z-40 max-w-sm sm:right-8"
          initial={{ opacity: 0, y: 40, scale: 0.85, rotate: -2 }}
          animate={{ opacity: 1, y: 0, scale: 1, rotate: 0 }}
          exit={{ opacity: 0, y: 20, scale: 0.9 }}
          transition={{ type: 'spring', stiffness: 320, damping: 22 }}
        >
          <div className="relative rounded-3xl border border-white/70 bg-white/85 p-5 shadow-[0_16px_40px_rgba(255,112,32,0.15)] backdrop-blur-xl">
            <span className="absolute -left-1 -top-2 text-4xl text-brand-300">"</span>
            <motion.span
              className="absolute -right-2 -top-3 text-2xl"
              animate={{ scale: [1, 1.2, 1], rotate: [0, 8, 0] }}
              transition={{ duration: 1.5, repeat: Infinity }}
            >
              💛
            </motion.span>
            <TypewriterText
              text={message}
              className="min-h-[3rem] text-base leading-relaxed text-ink-soft"
            />
            <div className="mt-4 flex items-center justify-between gap-3">
              <span className="text-xs font-medium text-brand-500">{petName} 对你说</span>
              <button
                type="button"
                onClick={onRefresh}
                className="text-sm font-semibold text-brand-500 hover:text-brand-600"
              >
                换一句鼓励 →
              </button>
            </div>
            {onDismiss && (
              <button
                type="button"
                onClick={onDismiss}
                className="absolute right-3 top-3 text-ink-muted/50 hover:text-ink-muted"
                aria-label="关闭"
              >
                ×
              </button>
            )}
          </div>
          <div className="absolute -bottom-2 right-12 h-4 w-4 rotate-45 border border-white/70 bg-white/85 backdrop-blur-xl" />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
