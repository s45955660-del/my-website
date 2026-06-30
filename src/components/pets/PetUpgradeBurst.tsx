import { motion } from 'framer-motion';
import { useEffect } from 'react';
import { playSound } from '../../utils/sound';

interface PetUpgradeBurstProps {
  active: boolean;
  scale?: number;
  onComplete?: () => void;
  className?: string;
}

export default function PetUpgradeBurst({
  active,
  scale = 1,
  onComplete,
  className = '',
}: PetUpgradeBurstProps) {
  useEffect(() => {
    if (!active) return;
    playSound('upgrade');
    const timer = setTimeout(() => onComplete?.(), 1200);
    return () => clearTimeout(timer);
  }, [active, onComplete]);

  if (!active) return null;

  const radius = 60 * scale;

  return (
    <div className={`pointer-events-none absolute inset-0 z-20 ${className}`}>
      <motion.div
        className="absolute inset-0 rounded-full bg-amber-300/35 blur-xl"
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: [0.8, 1.4, 1.2], opacity: [0, 0.85, 0] }}
        transition={{ duration: 1.2 }}
      />
      {[...Array(8)].map((_, i) => (
        <motion.span
          key={i}
          className="absolute left-1/2 top-1/2 text-xl text-amber-400"
          initial={{ opacity: 0, scale: 0, x: '-50%', y: '-50%' }}
          animate={{
            opacity: [1, 0],
            scale: [0.5, 1.6],
            x: `calc(-50% + ${Math.cos((i / 8) * Math.PI * 2) * radius}px)`,
            y: `calc(-50% + ${Math.sin((i / 8) * Math.PI * 2) * radius}px)`,
          }}
          transition={{ duration: 1, delay: i * 0.05 }}
        >
          ✦
        </motion.span>
      ))}
    </div>
  );
}
