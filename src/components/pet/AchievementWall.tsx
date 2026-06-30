import { ACHIEVEMENTS, ACHIEVEMENT_CATEGORIES } from '../../types';
import { getAchievementIcon } from '../../utils/engagement';
import { getEffectiveBadgeCounts } from '../../utils/petLogic';
import type { Pet } from '../../types';

interface AchievementWallProps {
  pet: Pet;
  currentWeek: number;
}

function MedalBadge({ count }: { count: number }) {
  if (count <= 1) return null;
  return (
    <span className="absolute -right-0.5 -top-0.5 flex h-[1.125rem] min-w-[1.125rem] items-center justify-center rounded-full bg-brand-500 px-0.5 text-[9px] font-bold leading-none text-white shadow-[0_2px_6px_rgba(255,112,32,0.45)] ring-[1.5px] ring-white">
      ×{count}
    </span>
  );
}

export default function AchievementWall({ pet, currentWeek }: AchievementWallProps) {
  const badgeCounts = getEffectiveBadgeCounts(pet, currentWeek);
  const unlockedTotal = Object.values(badgeCounts).reduce((sum, n) => sum + n, 0);

  return (
    <div className="space-y-8">
      {unlockedTotal > 0 && (
        <p className="text-sm text-ink-muted">
          已累计获得 <strong className="text-brand-500">{unlockedTotal}</strong> 枚荣誉奖章
        </p>
      )}

      {ACHIEVEMENT_CATEGORIES.map((cat) => (
        <div key={cat.id}>
          <h4 className="mb-4 text-base font-bold text-ink">{cat.label}</h4>
          <div className="grid grid-cols-3 gap-x-2 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {ACHIEVEMENTS.filter((a) => a.category === cat.id).map((badge) => {
              const count = badgeCounts[badge.id] ?? 0;
              const unlocked = count > 0;

              return (
                <div key={badge.id} className="flex flex-col items-center px-1 text-center">
                  <div
                    className={`relative flex h-[4.5rem] w-[4.5rem] items-center justify-center rounded-full transition ${
                      unlocked
                        ? 'bg-gradient-to-br from-amber-50 via-brand-50 to-amber-100 shadow-[0_8px_24px_rgba(255,112,32,0.28),inset_0_2px_4px_rgba(255,255,255,0.9)] ring-[2.5px] ring-amber-200/80'
                        : 'bg-gradient-to-br from-gray-100 to-gray-50 opacity-45 grayscale ring-1 ring-gray-200/80'
                    }`}
                  >
                    <span
                      className={`text-[1.75rem] drop-shadow-sm ${unlocked ? '' : 'opacity-60'}`}
                      aria-hidden
                    >
                      {getAchievementIcon(badge.icon)}
                    </span>
                    {unlocked && count > 0 && (
                      <>
                        <span
                          className="pointer-events-none absolute inset-1 rounded-full border border-white/50"
                          aria-hidden
                        />
                        <MedalBadge count={count} />
                      </>
                    )}
                  </div>
                  <p
                    className={`mt-2.5 text-xs font-bold leading-tight ${
                      unlocked ? 'text-ink' : 'text-ink-muted'
                    }`}
                  >
                    {badge.name}
                  </p>
                  <p className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-ink-muted">
                    {badge.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

export function getBadgeCountsFromPet(pet: { badges?: string[]; badgeCounts?: Record<string, number> }) {
  if (pet.badgeCounts && Object.keys(pet.badgeCounts).length > 0) {
    return pet.badgeCounts;
  }
  const counts: Record<string, number> = {};
  for (const id of pet.badges ?? []) {
    counts[id] = (counts[id] ?? 0) + 1;
  }
  return counts;
}

export function getTotalBadgeEarned(badgeCounts: Record<string, number>) {
  return Object.values(badgeCounts).reduce((sum, n) => sum + n, 0);
}

export function getUnlockedBadgeTypeCount(badgeCounts: Record<string, number>) {
  return Object.values(badgeCounts).filter((n) => n > 0).length;
}
