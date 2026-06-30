import type { CSSProperties } from 'react';
import { COSTUMES } from '../../types';
import type { CostumeSlot } from '../../types';

const COSTUME_EMOJI: Record<string, string> = {
  'straw-hat': '👒',
  'grad-cap': '🎓',
  crown: '👑',
  'red-scarf': '🧣',
  'blue-scarf': '🧣',
  'reading-glasses': '👓',
  'star-glasses': '🕶️',
  'honor-medal': '🏅',
};

const SLOT_STYLE: Record<CostumeSlot, string> = {
  hat: 'left-1/2 top-0 -translate-x-1/2 -translate-y-[35%] text-[length:var(--costume-size)]',
  glasses: 'left-1/2 top-[32%] -translate-x-1/2 text-[length:var(--costume-size)]',
  scarf: 'left-1/2 bottom-[8%] -translate-x-1/2 text-[length:var(--costume-size)]',
  medal: 'right-[6%] bottom-[18%] text-[length:calc(var(--costume-size)*0.75)]',
};

interface PetCostumeOverlayProps {
  costumeIds: string[];
  size: number;
}

export default function PetCostumeOverlay({ costumeIds, size }: PetCostumeOverlayProps) {
  const costumes = costumeIds
    .map((id) => COSTUMES.find((c) => c.id === id))
    .filter((c): c is (typeof COSTUMES)[number] => !!c);

  const bySlot = new Map<CostumeSlot, (typeof COSTUMES)[number]>();
  for (const c of costumes) {
    bySlot.set(c.slot, c);
  }

  const emojiSize = Math.max(16, Math.round(size * 0.22));

  return (
    <div
      className="pointer-events-none absolute inset-0"
      style={{ '--costume-size': `${emojiSize}px` } as CSSProperties}
    >
      {Array.from(bySlot.entries()).map(([slot, costume]) => (
        <span
          key={costume.id}
          className={`absolute drop-shadow-sm ${SLOT_STYLE[slot]}`}
          title={costume.name}
        >
          {COSTUME_EMOJI[costume.id] ?? '✨'}
        </span>
      ))}
    </div>
  );
}
