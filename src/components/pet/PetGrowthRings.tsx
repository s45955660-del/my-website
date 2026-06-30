import { ACHIEVEMENTS } from '../../types';
import { WEEKLY_FOOD_CAP } from '../../utils/petLogic';
import ActivityRing from './ActivityRing';

interface PetGrowthRingsProps {
  weeklyFood: number;
  fedThisWeek?: boolean;
  stagePercent: number;
  upgradeRemaining: number;
  nextStageLabel: string | null;
  unlockedTypes: number;
  totalMedals: number;
}

const BADGE_TYPE_TOTAL = ACHIEVEMENTS.length;

export default function PetGrowthRings({
  weeklyFood,
  fedThisWeek = true,
  stagePercent,
  upgradeRemaining,
  nextStageLabel,
  unlockedTypes,
  totalMedals,
}: PetGrowthRingsProps) {
  const atMaxStage = !nextStageLabel;

  return (
    <div className="mt-6 rounded-2xl border border-white/60 bg-white/40 p-4 backdrop-blur-sm">
      <h3 className="mb-4 text-center text-sm font-bold text-ink">成长记录</h3>
      <div className="flex items-start justify-around gap-2">
        <ActivityRing
          value={fedThisWeek ? weeklyFood : 0}
          max={WEEKLY_FOOD_CAP}
          color="#FF7020"
          trackColor="rgba(255,112,32,0.14)"
          label="本周成长粮"
          detail={fedThisWeek ? `共 ${WEEKLY_FOOD_CAP} 份上限` : '录入表现后才会添粮'}
          centerPrimary={fedThisWeek ? `${weeklyFood}` : '—'}
          centerSecondary={fedThisWeek ? `/ ${WEEKLY_FOOD_CAP}` : '在等你'}
          delay={0}
        />
        <ActivityRing
          value={atMaxStage ? 100 : stagePercent}
          max={100}
          color="#6366F1"
          trackColor="rgba(99,102,241,0.14)"
          label="距离升级"
          detail={
            atMaxStage
              ? '已达最高阶段'
              : nextStageLabel
                ? `距 ${nextStageLabel}`
                : undefined
          }
          centerPrimary={atMaxStage ? '满级' : `${upgradeRemaining}`}
          centerSecondary={atMaxStage ? '传奇期' : '份'}
          delay={0.12}
        />
        <ActivityRing
          value={unlockedTypes}
          max={BADGE_TYPE_TOTAL}
          color="#22C55E"
          trackColor="rgba(34,197,94,0.14)"
          label="荣誉奖章"
          detail={`累计 ${totalMedals} 枚`}
          centerPrimary={`${unlockedTypes}`}
          centerSecondary={`/ ${BADGE_TYPE_TOTAL} 种`}
          delay={0.24}
        />
      </div>
    </div>
  );
}
