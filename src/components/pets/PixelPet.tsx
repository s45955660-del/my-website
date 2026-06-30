import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { Pet } from '../../types';
import { getClickReaction } from '../../utils/petLogic';
import { getPetStageImage } from '../../utils/petAssets';
import PetUpgradeBurst from './PetUpgradeBurst';

interface PixelPetProps {
  pet: Pet;
  size?: number;
  interactive?: boolean;
  showUpgrade?: boolean;
  onClick?: () => void;
  onLongPress?: () => void;
  onUpgradeComplete?: () => void;
}

export default function PixelPet({
  pet,
  size = 160,
  interactive = true,
  showUpgrade = false,
  onClick,
  onLongPress,
  onUpgradeComplete,
}: PixelPetProps) {
  const [wiggle, setWiggle] = useState(false);
  const [bubble, setBubble] = useState<string | null>(null);
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const src = getPetStageImage(pet.type, pet.totalFood);

  const showBubble = (text: string, duration = 2200) => {
    setBubble(text);
    setTimeout(() => setBubble(null), duration);
  };

  const handleClick = () => {
    if (!interactive) return;
    setWiggle(true);
    setTimeout(() => setWiggle(false), 600);
    showBubble(getClickReaction(pet.nickname), 1800);
    onClick?.();
  };

  const startPress = () => {
    if (!interactive) return;
    pressTimer.current = setTimeout(() => {
      showBubble(`${pet.nickname}蹭了蹭你～`);
      setWiggle(true);
      setTimeout(() => setWiggle(false), 800);
      onLongPress?.();
    }, 550);
  };

  const endPress = () => {
    if (pressTimer.current) clearTimeout(pressTimer.current);
  };

  return (
    <div className="relative inline-flex items-end justify-center">
      <PetUpgradeBurst
        active={showUpgrade}
        scale={size / 160}
        onComplete={onUpgradeComplete}
      />

      <AnimatePresence>
        {bubble && (
          <motion.div
            className="absolute -top-2 left-1/2 z-10 max-w-[200px] -translate-x-1/2 whitespace-normal rounded-2xl bg-white/90 px-3 py-1.5 text-center text-sm font-medium text-brand-600 shadow-md backdrop-blur-sm"
            initial={{ opacity: 0, y: 8, scale: 0.9 }}
            animate={{ opacity: 1, y: -28, scale: 1 }}
            exit={{ opacity: 0, y: -40 }}
          >
            {bubble}
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        type="button"
        onClick={handleClick}
        onPointerDown={startPress}
        onPointerUp={endPress}
        onPointerLeave={endPress}
        className={`relative border-0 bg-transparent p-0 ${interactive ? 'cursor-pointer touch-none' : 'cursor-default'}`}
        animate={{ y: [0, -6, 0], rotate: wiggle ? [0, -5, 5, 0] : 0 }}
        transition={{
          y: { duration: 2.4, repeat: Infinity, ease: 'easeInOut' },
          rotate: { duration: 0.5 },
        }}
        whileTap={interactive ? { scale: 0.94 } : undefined}
        aria-label={`和${pet.nickname}互动`}
      >
        <div className="relative" style={{ width: size, height: size }}>
          <img
            src={src}
            alt={pet.nickname}
            width={size}
            height={size}
            className="object-contain drop-shadow-[0_10px_20px_rgba(255,112,32,0.28)]"
            style={{ width: size, height: size, imageRendering: 'pixelated' }}
            draggable={false}
          />
        </div>
      </motion.button>
    </div>
  );
}

interface PixelPetAvatarProps {
  pet: Pet;
  size?: number;
  showUpgradeRing?: boolean;
  showUpgradeBurst?: boolean;
  onUpgradeBurstComplete?: () => void;
}

export function PixelPetAvatar({
  pet,
  size = 80,
  showUpgradeRing = false,
  showUpgradeBurst = false,
  onUpgradeBurstComplete,
}: PixelPetAvatarProps) {
  const src = getPetStageImage(pet.type, pet.totalFood);

  return (
    <motion.div
      className={`relative flex items-center justify-center rounded-2xl bg-white/60 p-1.5 backdrop-blur-sm ${
        showUpgradeRing
          ? 'ring-2 ring-amber-400/80 ring-offset-2 ring-offset-white/50'
          : 'ring-1 ring-white/80'
      }`}
      animate={{ y: [0, -3, 0] }}
      transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
    >
      {showUpgradeRing && (
        <motion.span
          className="pointer-events-none absolute inset-0 rounded-2xl ring-2 ring-brand-400/40"
          animate={{ opacity: [0.35, 0.85, 0.35], scale: [1, 1.06, 1] }}
          transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
          aria-hidden
        />
      )}
      <PetUpgradeBurst
        active={showUpgradeBurst}
        scale={size / 160}
        onComplete={onUpgradeBurstComplete}
      />
      <div className="relative" style={{ width: size, height: size }}>
        <img
          src={src}
          alt={pet.nickname}
          className="object-contain"
          style={{ width: size, height: size, imageRendering: 'pixelated' }}
          draggable={false}
        />
      </div>
    </motion.div>
  );
}
