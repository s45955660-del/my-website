import type { PetType } from '../types';
import { getGrowthStage } from './petLogic';

export type StageId = 'egg' | 'baby' | 'growth' | 'shine' | 'glory' | 'legend';

/** 文件夹名 → 1~6 对应成长蛋到传奇期 */
export const PET_FOLDERS: Record<PetType, string> = {
  cat: '小猫',
  dog: '小狗',
  rabbit: '小兔',
};

export const STAGE_TO_FILE: Record<StageId, number> = {
  egg: 1,
  baby: 2,
  growth: 3,
  shine: 4,
  glory: 5,
  legend: 6,
};

export function getPetStageImage(type: PetType, totalFood: number): string {
  const stage = getGrowthStage(totalFood);
  const folder = PET_FOLDERS[type];
  const num = STAGE_TO_FILE[stage.id as StageId] ?? 1;
  return `/assets/pets/${encodeURIComponent(folder)}/${num}.jpg`;
}

export function getPetStageImageById(type: PetType, stageId: StageId): string {
  const folder = PET_FOLDERS[type];
  const num = STAGE_TO_FILE[stageId];
  return `/assets/pets/${encodeURIComponent(folder)}/${num}.jpg`;
}

export const ALLOWED_PET_TYPES: PetType[] = ['cat', 'dog', 'rabbit'];

export function normalizePetType(type: string): PetType {
  if (ALLOWED_PET_TYPES.includes(type as PetType)) return type as PetType;
  return 'cat';
}
