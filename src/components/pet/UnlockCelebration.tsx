import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { createPortal } from 'react-dom';
import { getAchievementIcon, getBadgeName } from '../../utils/engagement';
import { ACHIEVEMENTS } from '../../types';
import { playSound } from '../../utils/sound';

interface UnlockCelebrationProps {
  open: boolean;
  badgeIds: string[];
  petNickname: string;
  onClose: () => void;
}

export default function UnlockCelebration({ open, badgeIds, petNickname, onClose }: UnlockCelebrationProps) {
  useEffect(() => {
    if (open && badgeIds.length > 0) playSound('unlock');
  }, [open, badgeIds.length]);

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

  if (badgeIds.length === 0) return null;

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
          <div className="absolute inset-0 bg-ink/20 backdrop-blur-sm" onClick={onClose} />
          <motion.div
            className="relative max-w-sm rounded-3xl border border-white/70 bg-white/90 p-8 text-center shadow-2xl backdrop-blur-xl"
            initial={{ scale: 0.8, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 22 }}
          >
            <motion.div
              className="mx-auto mb-4 text-5xl"
              animate={{ rotate: [0, -8, 8, 0], scale: [1, 1.15, 1] }}
              transition={{ duration: 0.6 }}
            >
              ✨
            </motion.div>
            <h3 className="text-xl font-bold text-ink">新荣誉解锁！</h3>
            <p className="mt-2 text-sm text-ink-muted">{petNickname} 获得了</p>
            <ul className="mt-4 space-y-2">
              {badgeIds.map((id) => {
                const def = ACHIEVEMENTS.find((a) => a.id === id);
                return (
                <li
                  key={id}
                  className="flex items-center justify-center gap-2 rounded-xl bg-brand-50 px-4 py-2 font-semibold text-brand-600"
                >
                  <span>{def ? getAchievementIcon(def.icon) : '🏆'}</span>
                  {getBadgeName(id)}
                </li>
              );})}
            </ul>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 rounded-2xl bg-brand-500 px-8 py-2.5 font-bold text-white shadow-lg"
            >
              太棒了！
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
