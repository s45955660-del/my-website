import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import type { Student } from '../../types';
import { useApp } from '../../context/AppContext';
import { getMoodLabel, getPetMood } from '../../utils/engagement';
import { getGrowthStage, getWeeklyFoodForWeek, hasFedThisWeek } from '../../utils/petLogic';
import { PixelPetAvatar } from '../pets/PixelPet';
import PetUpgradeIndicator from '../pets/PetUpgradeIndicator';

interface PetCardProps {
  student: Student;
  index: number;
  celebrate?: boolean;
  celebrateFood?: number;
  upgradePulse?: boolean;
}

export default function PetCard({ student, index, celebrate, celebrateFood, upgradePulse }: PetCardProps) {
  const { weekState } = useApp();
  const { currentWeek } = weekState;
  const stage = getGrowthStage(student.pet.totalFood);
  const fedThisWeek = hasFedThisWeek(student.pet, currentWeek, currentWeek);
  const weeklyFood = getWeeklyFoodForWeek(student.pet, currentWeek, currentWeek);
  const mood = getPetMood(student.pet, currentWeek);
  const pendingUpgrade = student.pet.pendingUpgrade;
  const hasUpgrade = pendingUpgrade && !pendingUpgrade.seen;
  const [showBurst, setShowBurst] = useState(false);

  useEffect(() => {
    if (upgradePulse) setShowBurst(true);
  }, [upgradePulse]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={
        celebrate
          ? { opacity: 1, y: 0, scale: [1, 1.06, 1] }
          : { opacity: 1, y: 0, scale: 1 }
      }
      transition={{ delay: index * 0.05, scale: { duration: 0.5 } }}
    >
      <Link
        to={`/pet/${student.id}`}
        className={`group relative block rounded-[24px] border border-white/70 bg-white/55 p-4 shadow-sm backdrop-blur-md transition hover:-translate-y-1 hover:bg-white/70 hover:shadow-lg hover:shadow-brand-500/10 ${
          hasUpgrade ? 'border-amber-300/80 shadow-amber-200/30' : ''
        } ${upgradePulse ? 'animate-pulse-glow' : ''}`}
      >
        {hasUpgrade && pendingUpgrade && (
          <PetUpgradeIndicator toStage={pendingUpgrade.toStage} compact />
        )}

        <span
          className={`absolute left-3 top-3 rounded-full px-2 py-0.5 text-[10px] font-semibold backdrop-blur-sm ${
            mood === 'waiting'
              ? 'bg-white/90 text-ink-muted'
              : 'bg-white/80 text-brand-600'
          }`}
        >
          {getMoodLabel(mood)}
        </span>

        {hasUpgrade && (
          <motion.span
            className="absolute bottom-3 right-3 z-10 text-lg text-amber-500 opacity-80"
            animate={{ x: [0, 4, 0], opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
            aria-hidden
          >
            →
          </motion.span>
        )}

        <AnimatePresence>
          {celebrate && celebrateFood !== undefined && celebrateFood > 0 && (
            <motion.span
              className="absolute right-3 top-10 z-10 text-lg font-bold text-brand-500"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: -24 }}
              exit={{ opacity: 0 }}
            >
              +{celebrateFood} 🌾
            </motion.span>
          )}
        </AnimatePresence>

        <div className="flex flex-col items-center pt-4 text-center">
          <PixelPetAvatar
            pet={student.pet}
            size={88}
            showUpgradeRing={!!hasUpgrade}
            showUpgradeBurst={showBurst}
            onUpgradeBurstComplete={() => setShowBurst(false)}
          />
          <h3 className="mt-3 text-lg font-bold text-ink">{student.name}</h3>
          <p className="text-sm text-ink-muted">{student.pet.nickname}</p>
          <span
            className={`mt-2 inline-block rounded-full px-3 py-1 text-xs font-semibold ${
              hasUpgrade
                ? 'bg-gradient-to-r from-amber-100 to-brand-100 text-brand-700'
                : 'bg-brand-50/90 text-brand-600'
            }`}
          >
            {hasUpgrade && pendingUpgrade
              ? `↑ ${pendingUpgrade.toStage}`
              : stage.label}
          </span>
          <p className="mt-2 text-sm text-ink-muted">
            本周成长粮{' '}
            <span className={`font-bold ${fedThisWeek ? 'text-brand-500' : 'text-ink-muted'}`}>
              {fedThisWeek ? `${weeklyFood} 份` : '尚未添加'}
            </span>
          </p>
        </div>
      </Link>
    </motion.div>
  );
}
