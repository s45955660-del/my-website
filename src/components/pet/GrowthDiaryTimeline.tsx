import { useApp } from '../../context/AppContext';
import type { Pet } from '../../types';
import { getGrowthDiary } from '../../utils/engagement';

interface GrowthDiaryTimelineProps {
  pet: Pet;
}

export default function GrowthDiaryTimeline({ pet }: GrowthDiaryTimelineProps) {
  const { weekState } = useApp();
  const entries = getGrowthDiary(pet, weekState.currentWeek);
  const current = entries.find((e) => e.isCurrentWeek);
  const past = entries.filter((e) => !e.isCurrentWeek).reverse();

  if (entries.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-brand-200/80 bg-brand-50/40 px-4 py-6 text-center text-sm text-ink-muted">
        还没有成长日记，完成第一次喂养后就会写下第一篇～
      </div>
    );
  }

  return (
    <section className="mt-8 rounded-[28px] border border-white/60 bg-white/50 p-6 backdrop-blur-md">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="text-xl font-bold text-ink">成长日记</h3>
          <p className="mt-1 text-sm text-ink-muted">共 {weekState.currentWeek} 周记录 · 本周高亮显示</p>
        </div>
      </div>

      {current && (
        <div className="rounded-2xl bg-gradient-to-br from-brand-100/80 to-white p-5 ring-2 ring-brand-300/50 shadow-sm">
          <div className="mb-2 flex items-center gap-2">
            <span className="rounded-full bg-brand-500 px-2.5 py-0.5 text-xs font-bold text-white">
              第 {current.week} 周 · 本周
            </span>
            {current.food > 0 ? (
              <span className="text-sm font-semibold text-brand-600">+{current.food} 份成长粮</span>
            ) : (
              <span className="text-sm font-semibold text-ink-muted">尚未添加成长粮</span>
            )}
          </div>
          <p className="leading-relaxed text-ink">{current.text}</p>
        </div>
      )}

      {past.length > 0 && (
        <div className="mt-4 space-y-2">
          <p className="text-xs font-semibold text-ink-muted">往期记录</p>
          {past.map((entry) => (
            <div
              key={entry.week}
              className="rounded-xl border border-brand-100/50 bg-white/40 px-4 py-3 opacity-55"
            >
              <div className="mb-1 flex items-center gap-2 text-sm">
                <span className="font-medium text-ink-soft">第 {entry.week} 周</span>
                <span className="text-brand-500/80">+{entry.food} 份</span>
              </div>
              <p className="text-sm leading-relaxed text-ink-muted">{entry.text}</p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
