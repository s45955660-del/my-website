import { motion } from 'framer-motion';

export interface ActivityRingProps {
  value: number;
  max: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  trackColor?: string;
  label: string;
  detail?: string;
  centerPrimary: string;
  centerSecondary?: string;
  /** 进入页面时圆环填充动画延迟（秒） */
  delay?: number;
}

export default function ActivityRing({
  value,
  max,
  size = 92,
  strokeWidth = 9,
  color = '#FF7020',
  trackColor = 'rgba(255,112,32,0.14)',
  label,
  detail,
  centerPrimary,
  centerSecondary,
  delay = 0,
}: ActivityRingProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
  const targetOffset = circumference * (1 - progress);

  return (
    <motion.div
      className="flex flex-col items-center gap-1.5"
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.45, delay, ease: [0.33, 1, 0.68, 1] }}
    >
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90" aria-hidden>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={trackColor}
            strokeWidth={strokeWidth}
          />
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: targetOffset }}
            transition={{
              duration: 1.15,
              ease: [0.33, 1, 0.68, 1],
              delay: delay + 0.08,
            }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center leading-tight">
          <span className="text-lg font-bold tabular-nums text-ink">{centerPrimary}</span>
          {centerSecondary && (
            <span className="text-[10px] font-medium text-ink-muted">{centerSecondary}</span>
          )}
        </div>
      </div>
      <p className="max-w-[5.5rem] text-center text-xs font-bold text-ink">{label}</p>
      {detail && <p className="max-w-[6rem] text-center text-[10px] leading-snug text-ink-muted">{detail}</p>}
    </motion.div>
  );
}
