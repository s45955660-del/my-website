import { motion } from 'framer-motion';

interface PetUpgradeIndicatorProps {
  toStage: string;
  compact?: boolean;
}

export default function PetUpgradeIndicator({ toStage, compact }: PetUpgradeIndicatorProps) {
  return (
    <motion.div
      className={`absolute z-10 flex items-center gap-1 font-bold text-white shadow-lg ${
        compact
          ? '-right-1 -top-1 rounded-full bg-gradient-to-br from-amber-400 to-brand-500 px-2 py-0.5 text-[10px]'
          : 'right-2 top-2 rounded-full bg-gradient-to-br from-amber-400 to-brand-500 px-2.5 py-1 text-xs'
      }`}
      animate={{ y: [0, -3, 0] }}
      transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
    >
      <span>升级</span>
      <motion.span
        animate={{ x: [0, compact ? 2 : 3, 0] }}
        transition={{ duration: 0.9, repeat: Infinity, ease: 'easeInOut' }}
        aria-hidden
      >
        →
      </motion.span>
      {!compact && (
        <span className="ml-0.5 max-w-[4.5rem] truncate font-semibold opacity-95">{toStage}</span>
      )}
    </motion.div>
  );
}
