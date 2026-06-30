export type PetType = 'cat' | 'dog' | 'rabbit';

export type Gender = '男' | '女';

export type AchievementCategory = 'learning' | 'character' | 'growth';

export type CostumeSlot = 'hat' | 'scarf' | 'glasses' | 'medal';

export interface Pet {
  type: PetType;
  nickname: string;
  totalFood: number;
  weeklyLogs: number[];
  badges: string[];
  badgeCounts: Record<string, number>;
  /** 徽章在哪几周获得（用于按学期周次封顶计数） */
  badgeWeeks?: Record<string, number[]>;
  hygieneCount: number;
  disciplineCount: number;
  listeningCount: number;
  homeworkCount: number;
  speakingCount: number;
  unlockedCostumes: string[];
  pendingUpgrade?: {
    fromStage: string;
    toStage: string;
    seen: boolean;
  } | null;
  /** 每周勾选的表现项，与 weeklyLogs 下标对应（第 N 周 → index N-1） */
  weeklyBehaviors?: WeeklyBehavior[];
}

export interface Student {
  id: string;
  name: string;
  classLabel: string;
  /** 兼容旧数据，展示请用 classLabel */
  grade?: number;
  className?: string;
  gender: Gender;
  pet: Pet;
}

export interface WeeklyBehavior {
  homework: boolean;
  listening: boolean;
  speaking: boolean;
  hygiene: boolean;
  discipline: boolean;
  examProgress: boolean;
}

export interface AchievementDef {
  id: string;
  name: string;
  description: string;
  category: AchievementCategory;
  icon: string;
  unlockCostume?: string;
}

export interface CostumeDef {
  id: string;
  name: string;
  slot: CostumeSlot;
  color?: string;
}

export interface GrowthStage {
  id: string;
  label: string;
  icon: string;
  min: number;
  max: number;
  scale: number;
  autoCostume?: string;
}

export interface PetTypeDef {
  type: PetType;
  label: string;
  bodyColor: string;
  accentColor: string;
  cheekColor: string;
}

export const STORAGE_KEY = 'pet-net-students-v2';
export const CURRENT_STUDENT_KEY = 'pet-net-current-student';
export const LEGACY_STORAGE_KEY = 'pet-net-students';

export const PET_TYPES: PetTypeDef[] = [
  { type: 'cat', label: '小猫咪', bodyColor: '#FFB347', accentColor: '#FF8C42', cheekColor: '#FFD6E0' },
  { type: 'dog', label: '小狗狗', bodyColor: '#D4A574', accentColor: '#B8860B', cheekColor: '#FFE4CC' },
  { type: 'rabbit', label: '小兔子', bodyColor: '#F5F0EB', accentColor: '#FFB6C1', cheekColor: '#FFD6E0' },
];

export const GROWTH_STAGES: GrowthStage[] = [
  { id: 'egg', label: '成长蛋', icon: 'egg', min: 0, max: 4, scale: 0.72 },
  { id: 'baby', label: '幼年期', icon: 'baby', min: 5, max: 14, scale: 0.85 },
  { id: 'growth', label: '成长期', icon: 'growth', min: 15, max: 29, scale: 1 },
  { id: 'shine', label: '闪耀期', icon: 'shine', min: 30, max: 49, scale: 1.1, autoCostume: 'red-scarf' },
  { id: 'glory', label: '荣耀期', icon: 'glory', min: 50, max: 74, scale: 1.15, autoCostume: 'honor-medal' },
  { id: 'legend', label: '传奇期', icon: 'legend', min: 75, max: Infinity, scale: 1.2, autoCostume: 'crown' },
];

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'reading-master', name: '阅读达人', description: '累计认真听讲 3 次', category: 'learning', icon: 'book', unlockCostume: 'reading-glasses' },
  { id: 'homework-star', name: '作业之星', description: '累计作业认真 3 次', category: 'learning', icon: 'star', unlockCostume: 'grad-cap' },
  { id: 'math-whiz', name: '数学小能手', description: '累计积极发言 3 次', category: 'learning', icon: 'math', unlockCostume: 'star-glasses' },
  { id: 'helpful', name: '乐于助人', description: '累计卫生认真 3 次', category: 'character', icon: 'heart', unlockCostume: 'straw-hat' },
  { id: 'civilized', name: '文明榜样', description: '累计遵守纪律 3 次', category: 'character', icon: 'shield' },
  { id: 'polite', name: '礼貌达人', description: '首次获得成长粮', category: 'character', icon: 'bow' },
  { id: 'persistent', name: '坚持达人', description: '连续 4 周每周 ≥10 份', category: 'growth', icon: 'fire', unlockCostume: 'blue-scarf' },
  { id: 'responsible', name: '负责小主人', description: '累计卫生认真 ≥4 次', category: 'growth', icon: 'medal' },
  { id: 'progress-star', name: '进步之星', description: '考试进步 ≥5 名', category: 'growth', icon: 'rocket', unlockCostume: 'crown' },
];

export const COSTUMES: CostumeDef[] = [
  { id: 'straw-hat', name: '草帽', slot: 'hat', color: '#F6E05E' },
  { id: 'grad-cap', name: '学士帽', slot: 'hat', color: '#2D3748' },
  { id: 'crown', name: '皇冠', slot: 'hat', color: '#FFD700' },
  { id: 'red-scarf', name: '红围巾', slot: 'scarf', color: '#FC8181' },
  { id: 'blue-scarf', name: '蓝围巾', slot: 'scarf', color: '#63B3ED' },
  { id: 'reading-glasses', name: '阅读眼镜', slot: 'glasses', color: '#4A5568' },
  { id: 'star-glasses', name: '星星眼镜', slot: 'glasses', color: '#FFD700' },
  { id: 'honor-medal', name: '荣誉勋章', slot: 'medal', color: '#FFD700' },
];

export const BEHAVIOR_ITEMS = [
  { key: 'homework' as const, label: '作业认真完成' },
  { key: 'listening' as const, label: '上课听讲认真' },
  { key: 'speaking' as const, label: '上课发言积极' },
  { key: 'hygiene' as const, label: '卫生打扫认真' },
  { key: 'discipline' as const, label: '遵守纪律不喧哗' },
];

export const ACHIEVEMENT_CATEGORIES: { id: AchievementCategory; label: string }[] = [
  { id: 'learning', label: '学习类' },
  { id: 'character', label: '品德类' },
  { id: 'growth', label: '成长类' },
];
