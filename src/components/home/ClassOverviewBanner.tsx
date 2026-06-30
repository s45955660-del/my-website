import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import { getClassWeeklyTotal } from '../../utils/engagement';
import {
  computeWeeklyHonors,
  getHonorsForWeek,
  HONOR_CATEGORY_ORDER,
  MAX_SEMESTER_WEEK,
} from '../../utils/weekTracker';
import WeeklyGloryHistoryModal from './WeeklyGloryHistoryModal';
import WeeklyHonorBoard from './WeeklyHonorBoard';

function CalendarIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect x="3" y="5" width="18" height="16" rx="2" stroke="currentColor" strokeWidth="1.8" />
      <path d="M3 9h18M8 3v4M16 3v4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export default function ClassOverviewBanner() {
  const { students, weekState, setCurrentWeek } = useApp();
  const [showHistory, setShowHistory] = useState(false);
  const [honorsExpanded, setHonorsExpanded] = useState(false);
  const { currentWeek, starHistory } = weekState;

  const total = getClassWeeklyTotal(students, currentWeek);

  const currentHonors = useMemo(() => {
    const saved = getHonorsForWeek(starHistory, currentWeek);
    if (saved && saved.honors.length > 0) return saved.honors;
    return computeWeeklyHonors(students, currentWeek, currentWeek).honors;
  }, [starHistory, currentWeek, students]);

  const visibleCategoryCount = useMemo(
    () =>
      HONOR_CATEGORY_ORDER.filter((cat) =>
        currentHonors.some((h) => h.category === cat)
      ).length,
    [currentHonors]
  );

  const needsHonorCollapse = visibleCategoryCount >= 2;

  return (
    <>
      <section className="mb-6 overflow-hidden rounded-[24px] border border-white/60 bg-gradient-to-r from-brand-400/15 via-white/55 to-brand-300/20 p-5 backdrop-blur-md">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-full bg-brand-500 px-3 py-1 text-sm font-bold text-white">
              本学期第 {currentWeek} 周
            </span>
            <span className="text-xs text-ink-muted">每周一自动进入新的一周</span>
            <label className="flex items-center gap-2 text-sm text-ink-soft">
              校正周次
              <select
                value={currentWeek}
                onChange={(e) => setCurrentWeek(Number(e.target.value))}
                className="rounded-lg border border-brand-200 bg-white/80 px-2 py-1 text-ink outline-none"
                title="假期或调休时可手动校正，校正后仍按日历自动推进"
              >
                {Array.from({ length: MAX_SEMESTER_WEEK }, (_, i) => i + 1).map((w) => (
                  <option key={w} value={w}>
                    第 {w} 周
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-brand-600">全班本周成长粮</p>
            <p className="text-3xl font-bold text-brand-500">
              {total}
              <span className="ml-1 text-base font-normal text-ink-muted">份</span>
            </p>
            <p className="mt-1 text-sm text-ink-muted">
              {total > 0
                ? '成长、进步、坚持、荣誉——多种方式都能闪耀 ✨'
                : '本周还没有添加成长粮，点击右下角「快速录入」开始吧～'}
            </p>
          </div>

          <div className="flex min-w-[280px] max-w-md flex-1 flex-col gap-2 sm:max-w-lg">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-brand-500">本周荣耀小伙伴</p>
              <button
                type="button"
                onClick={() => setShowHistory(true)}
                className="flex items-center gap-1 rounded-xl border border-brand-200/60 bg-white/60 px-3 py-1.5 text-xs font-semibold text-brand-600 transition hover:bg-white/80 hover:shadow-sm"
                title="查看周记录"
              >
                <CalendarIcon />
                周记录
              </button>
            </div>

            <div className="relative">
              <div
                className={`transition-[max-height] duration-300 ease-out ${
                  needsHonorCollapse && !honorsExpanded
                    ? 'max-h-[5.75rem] overflow-hidden'
                    : ''
                }`}
              >
                <WeeklyHonorBoard honors={currentHonors} compact showRewards />
              </div>

              {needsHonorCollapse && !honorsExpanded && (
                <div
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-white/95 via-white/55 to-transparent backdrop-blur-[1px]"
                  aria-hidden
                />
              )}
            </div>

            {needsHonorCollapse && (
              <button
                type="button"
                onClick={() => setHonorsExpanded((v) => !v)}
                className="flex w-full items-center justify-center gap-1 rounded-xl py-1.5 text-xs font-semibold text-brand-600 transition hover:bg-white/50"
                aria-expanded={honorsExpanded}
              >
                <span>{honorsExpanded ? '收起' : '展开全部'}</span>
                <motion.span
                  animate={{ rotate: honorsExpanded ? 180 : 0 }}
                  transition={{ duration: 0.25 }}
                  className="inline-block text-sm leading-none"
                >
                  ▾
                </motion.span>
              </button>
            )}
          </div>
        </div>
      </section>

      <WeeklyGloryHistoryModal
        open={showHistory}
        onClose={() => setShowHistory(false)}
        students={students}
        weekState={weekState}
      />
    </>
  );
}
