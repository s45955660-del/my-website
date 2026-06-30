import { Link } from 'react-router-dom';
import {
  HONOR_CATEGORY_META,
  HONOR_CATEGORY_ORDER,
  groupHonorsByCategory,
  type WeeklyHonorWinner,
} from '../../utils/weekTracker';

interface WeeklyHonorBoardProps {
  honors: WeeklyHonorWinner[];
  compact?: boolean;
  showRewards?: boolean;
}

function WinnerNames({ winners }: { winners: WeeklyHonorWinner[] }) {
  return (
    <span className="inline-flex flex-wrap gap-x-1 gap-y-0.5">
      {winners.map((w, i) => (
        <span key={`${w.category}-${w.studentId}`}>
          {i > 0 && <span className="text-ink-muted">、</span>}
          <Link to={`/pet/${w.studentId}`} className="font-semibold text-ink hover:text-brand-600">
            {w.petNickname}
          </Link>
          <span className="text-ink-muted">({w.studentName})</span>
        </span>
      ))}
    </span>
  );
}

export default function WeeklyHonorBoard({
  honors,
  compact = false,
  showRewards = false,
}: WeeklyHonorBoardProps) {
  const grouped = groupHonorsByCategory(honors);

  if (honors.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-brand-200 bg-brand-50/40 px-4 py-3 text-sm text-ink-muted">
        本周还没有荣耀记录，完成喂养后就会诞生小伙伴～
      </div>
    );
  }

  return (
    <div className={`space-y-2 ${compact ? '' : 'space-y-3'}`}>
      {HONOR_CATEGORY_ORDER.map((category) => {
        const winners = grouped.get(category) ?? [];
        if (winners.length === 0) return null;
        const meta = HONOR_CATEGORY_META[category];
        const metricLabel = winners[0].metricLabel;

        return (
          <div
            key={category}
            className="rounded-2xl border border-brand-200/60 bg-white/60 px-3 py-2.5 backdrop-blur-sm"
          >
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <span className="text-xs font-bold text-brand-600">
                {meta.icon} {meta.label}
              </span>
              {!compact && (
                <span className="text-[11px] text-ink-muted">（{meta.hint}，并列均上榜）</span>
              )}
            </div>
            <div className={`mt-1 ${compact ? 'text-sm' : 'text-sm leading-relaxed'}`}>
              <WinnerNames winners={winners} />
              <span className="ml-1 text-brand-600">· {metricLabel}</span>
            </div>
            {showRewards && (
              <div className="mt-2 space-y-1 border-t border-brand-100/80 pt-2">
                {winners.map((w) => (
                  <p key={w.studentId} className="text-xs text-ink-soft">
                    {w.petNickname}：🎁 {w.reward}
                  </p>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
