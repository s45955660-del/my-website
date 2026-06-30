import type { Pet } from '../../types';
import { GROWTH_STAGES } from '../../types';
import { getPetStageImageById, type StageId } from '../../utils/petAssets';
import { getGrowthStage } from '../../utils/petLogic';

interface GrowthStageGalleryProps {
  pet: Pet;
}

export default function GrowthStageGallery({ pet }: GrowthStageGalleryProps) {
  const current = getGrowthStage(pet.totalFood);

  return (
    <section className="mt-8 rounded-[28px] border border-white/60 bg-white/50 p-6 backdrop-blur-md">
      <h3 className="mb-1 text-xl font-bold text-ink">成长图鉴</h3>
      <p className="mb-4 text-sm text-ink-muted">收集六个成长阶段，见证小伙伴一点点长大</p>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
        {GROWTH_STAGES.map((stage) => {
          const unlocked = pet.totalFood >= stage.min;
          const isCurrent = stage.id === current.id;
          const src = getPetStageImageById(pet.type, stage.id as StageId);

          return (
            <div
              key={stage.id}
              className={`relative rounded-2xl p-2 text-center transition ${
                unlocked
                  ? 'border border-brand-200/60 bg-brand-50/60'
                  : 'border border-dashed border-brand-100 bg-white/30 opacity-50 grayscale'
              } ${isCurrent ? 'ring-2 ring-brand-400 ring-offset-1' : ''}`}
            >
              {isCurrent && (
                <span className="absolute -right-1 -top-1 rounded-full bg-brand-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                  当前
                </span>
              )}
              <div className="mx-auto flex h-14 w-14 items-center justify-center overflow-hidden rounded-xl bg-white/70">
                <img
                  src={src}
                  alt={stage.label}
                  className="h-12 w-12 object-contain"
                  style={{ imageRendering: 'pixelated' }}
                  draggable={false}
                />
              </div>
              <p className="mt-1.5 text-xs font-bold text-ink">{stage.label}</p>
              {!unlocked && (
                <p className="text-[10px] text-ink-muted">≥{stage.min} 粮</p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
