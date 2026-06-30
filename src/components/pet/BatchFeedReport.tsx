import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { createPortal } from 'react-dom';
import type { BatchFeedSummary } from '../../context/AppContext';
import { getBadgeName } from '../../utils/engagement';
import { playSound } from '../../utils/sound';

interface BatchFeedReportProps {
  open: boolean;
  summary: BatchFeedSummary | null;
  onClose: () => void;
}

export default function BatchFeedReport({ open, summary, onClose }: BatchFeedReportProps) {
  const upgrades = summary?.results.filter((r) => r.stageUpgraded) ?? [];
  const badgeEntries =
    summary?.results.flatMap((r) =>
      r.newBadgeIds.map((id) => ({
        id,
        petNickname: r.petNickname,
        studentName: r.studentName,
      }))
    ) ?? [];

  useEffect(() => {
    if (open && summary && (upgrades.length > 0 || badgeEntries.length > 0)) {
      playSound(upgrades.length > 0 ? 'upgrade' : 'unlock');
    }
  }, [open, summary, upgrades.length, badgeEntries.length]);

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

  if (!summary || summary.fedCount === 0) return null;

  const hasHighlights = upgrades.length > 0 || badgeEntries.length > 0;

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
            className="relative max-h-[85vh] w-full max-w-md overflow-y-auto rounded-3xl border border-white/70 bg-white/95 p-6 shadow-2xl backdrop-blur-xl"
            initial={{ scale: 0.85, y: 24 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.92, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 280, damping: 22 }}
          >
            <motion.div
              className="mx-auto mb-3 text-5xl"
              animate={{ rotate: [0, -6, 6, 0] }}
              transition={{ duration: 0.7 }}
            >
              🎉
            </motion.div>
            <h3 className="text-center text-xl font-bold text-ink">本周喂养战报</h3>
            <p className="mt-2 text-center text-sm text-ink-muted">
              已为 <strong className="text-brand-500">{summary.fedCount}</strong> 位同学喂养，共获得{' '}
              <strong className="text-brand-500">{summary.totalFood}</strong> 份成长粮
            </p>

            {!hasHighlights && (
              <p className="mt-6 rounded-2xl bg-brand-50/80 px-4 py-3 text-center text-sm text-ink-soft">
                宠物们都在悄悄长大，继续加油～
              </p>
            )}

            {upgrades.length > 0 && (
              <div className="mt-6">
                <h4 className="mb-2 text-sm font-bold text-brand-600">✨ 升级小伙伴</h4>
                <ul className="space-y-2">
                  {upgrades.map((r) => (
                    <li
                      key={r.studentId}
                      className="animate-unlock rounded-xl bg-gradient-to-r from-amber-50 to-brand-50 px-4 py-2.5 text-sm font-medium text-ink"
                    >
                      <strong>{r.petNickname}</strong>
                      <span className="text-ink-muted">（{r.studentName}）</span> 成长阶段提升啦！
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {badgeEntries.length > 0 && (
              <div className="mt-6">
                <h4 className="mb-2 text-sm font-bold text-brand-600">🏅 新荣誉解锁</h4>
                <ul className="space-y-2">
                  {badgeEntries.map((entry, i) => (
                    <li
                      key={`${entry.id}-${i}`}
                      className="flex items-center justify-between rounded-xl bg-brand-50/80 px-4 py-2.5 text-sm"
                    >
                      <span className="font-semibold text-brand-600">{getBadgeName(entry.id)}</span>
                      <span className="text-ink-muted">
                        {entry.petNickname} · {entry.studentName}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              className="mt-6 w-full rounded-2xl bg-brand-500 py-3 font-bold text-white shadow-lg shadow-brand-500/25"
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
