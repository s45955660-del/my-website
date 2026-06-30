import type { Pet, Student, WeeklyBehavior } from '../types';
import { ACHIEVEMENTS, GROWTH_STAGES } from '../types';
import { normalizePetType } from './petAssets';

/** 单周成长粮上限（勾选 5 项表现 + 全勤奖励，最多 6 份） */
export const WEEKLY_FOOD_CAP = 6;

export function clampWeeklyFood(value: number): number {
  return Math.max(0, Math.min(WEEKLY_FOOD_CAP, Math.round(value)));
}

export function getGrowthStage(totalFood: number) {
  return GROWTH_STAGES.find((s) => totalFood >= s.min && totalFood <= s.max) ?? GROWTH_STAGES[0];
}

export function getStageProgress(totalFood: number) {
  const stage = getGrowthStage(totalFood);
  if (stage.max === Infinity) {
    return { percent: 100, remaining: 0, stage, nextStage: null };
  }

  const range = stage.max - stage.min + 1;
  const current = totalFood - stage.min;
  const percent = Math.min(100, Math.round((current / range) * 100));
  const remaining = Math.max(0, stage.max + 1 - totalFood);
  const nextIndex = GROWTH_STAGES.findIndex((s) => s.id === stage.id) + 1;
  const nextStage = GROWTH_STAGES[nextIndex] ?? null;

  return { percent, remaining, stage, nextStage };
}

export function calcWeeklyFood(behavior: WeeklyBehavior): number {
  const checks = [
    behavior.homework,
    behavior.listening,
    behavior.speaking,
    behavior.hygiene,
    behavior.discipline,
  ];
  const checkedCount = checks.filter(Boolean).length;
  const raw = checkedCount + (checkedCount > 0 ? 1 : 0);
  return clampWeeklyFood(raw);
}

export function emptyWeeklyBehavior(): WeeklyBehavior {
  return {
    homework: false,
    listening: false,
    speaking: false,
    hygiene: false,
    discipline: false,
    examProgress: false,
  };
}

export function getWeeklyBehaviorForWeek(pet: Pet, week: number): WeeklyBehavior | null {
  if (week < 1) return null;
  const saved = pet.weeklyBehaviors?.[week - 1];
  if (!saved) return null;
  return { ...saved };
}

export function hasWeeklyBehaviorRecord(pet: Pet, week: number): boolean {
  const behavior = getWeeklyBehaviorForWeek(pet, week);
  return !!behavior && Object.values(behavior).some(Boolean);
}

/** 某周是否已由老师手动录入喂养（本学期当前周必须有人工记录） */
export function hasFedThisWeek(pet: Pet, week: number, semesterCurrentWeek?: number): boolean {
  if (hasWeeklyBehaviorRecord(pet, week)) return true;
  if (semesterCurrentWeek != null && week === semesterCurrentWeek) return false;
  if (week <= (pet.weeklyLogs?.length ?? 0)) {
    return (pet.weeklyLogs[week - 1] ?? 0) > 0;
  }
  return false;
}

export function isWeeklyFeedLocked(pet: Pet, week: number, semesterCurrentWeek?: number): boolean {
  return hasFedThisWeek(pet, week, semesterCurrentWeek);
}

export function applyWeeklyBehaviorLog(
  pet: Pet,
  currentWeek: number,
  behavior: WeeklyBehavior
): WeeklyBehavior[] {
  const logs = [...(pet.weeklyBehaviors ?? [])];
  while (logs.length < currentWeek) logs.push(emptyWeeklyBehavior());
  logs[currentWeek - 1] = { ...behavior };
  return logs.slice(0, currentWeek);
}

export function getActiveCostumes(pet: Pet): string[] {
  const stage = getGrowthStage(pet.totalFood);
  const costumes = new Set(pet.unlockedCostumes);
  if (stage.autoCostume) costumes.add(stage.autoCostume);
  return Array.from(costumes);
}

export function updateBadgesAfterFeed(
  pet: Pet,
  weeklyFood: number,
  behavior: WeeklyBehavior,
  currentWeek: number
): {
  badges: string[];
  badgeCounts: Record<string, number>;
  badgeWeeks: Record<string, number[]>;
  unlockedCostumes: string[];
  counts: Pick<Pet, 'hygieneCount' | 'listeningCount' | 'homeworkCount' | 'speakingCount' | 'disciplineCount'>;
} {
  const badgeWeeks: Record<string, number[]> = {};
  for (const [id, weeks] of Object.entries(pet.badgeWeeks ?? {})) {
    badgeWeeks[id] = weeks.filter((w) => w !== currentWeek);
  }

  const awardBadge = (id: string) => {
    const weeks = badgeWeeks[id] ?? [];
    if (!weeks.includes(currentWeek)) {
      badgeWeeks[id] = [...weeks, currentWeek].sort((a, b) => a - b);
    }
  };

  const costumes = new Set(pet.unlockedCostumes);
  const prevBehavior = getWeeklyBehaviorForWeek(pet, currentWeek) ?? emptyWeeklyBehavior();
  const hygieneCount =
    pet.hygieneCount +
    (behavior.hygiene && !prevBehavior.hygiene ? 1 : 0) -
    (!behavior.hygiene && prevBehavior.hygiene ? 1 : 0);
  const listeningCount =
    pet.listeningCount +
    (behavior.listening && !prevBehavior.listening ? 1 : 0) -
    (!behavior.listening && prevBehavior.listening ? 1 : 0);
  const homeworkCount =
    pet.homeworkCount +
    (behavior.homework && !prevBehavior.homework ? 1 : 0) -
    (!behavior.homework && prevBehavior.homework ? 1 : 0);
  const speakingCount =
    pet.speakingCount +
    (behavior.speaking && !prevBehavior.speaking ? 1 : 0) -
    (!behavior.speaking && prevBehavior.speaking ? 1 : 0);
  const newDisciplineCount =
    pet.disciplineCount +
    (behavior.discipline && !prevBehavior.discipline ? 1 : 0) -
    (!behavior.discipline && prevBehavior.discipline ? 1 : 0);

  if (weeklyFood > 0) awardBadge('polite');
  if (behavior.listening) awardBadge('reading-master');
  if (behavior.homework) awardBadge('homework-star');
  if (behavior.speaking) awardBadge('math-whiz');
  if (behavior.hygiene) awardBadge('helpful');
  if (behavior.discipline) awardBadge('civilized');
  if (hygieneCount >= 4 && behavior.hygiene) awardBadge('responsible');
  if (behavior.examProgress) awardBadge('progress-star');

  const weekLogs = applyWeeklyFoodLog(pet, currentWeek, weeklyFood);
  if (
    currentWeek >= 4 &&
    weekLogs.slice(currentWeek - 4, currentWeek).every((w) => w >= WEEKLY_FOOD_CAP)
  ) {
    awardBadge('persistent');
  }

  const badgeCounts: Record<string, number> = {};
  for (const [id, weeks] of Object.entries(badgeWeeks)) {
    badgeCounts[id] = weeks.filter((w) => w <= currentWeek).length;
  }
  const badges = Object.keys(badgeCounts).filter((id) => badgeCounts[id] > 0);

  for (const badgeId of badges) {
    const def = ACHIEVEMENTS.find((a) => a.id === badgeId);
    if (def?.unlockCostume) costumes.add(def.unlockCostume);
  }

  const prevWeekFood = pet.weeklyLogs[currentWeek - 1] ?? 0;
  const newTotal = pet.totalFood - prevWeekFood + weeklyFood;
  const stage = getGrowthStage(newTotal);
  if (stage.autoCostume) costumes.add(stage.autoCostume);

  return {
    badges,
    badgeCounts,
    badgeWeeks,
    unlockedCostumes: Array.from(costumes),
    counts: {
      hygieneCount,
      listeningCount,
      homeworkCount,
      speakingCount,
      disciplineCount: newDisciplineCount,
    },
  };
}

export function applyWeeklyFoodLog(pet: Pet, currentWeek: number, weeklyFood: number): number[] {
  const logs = [...pet.weeklyLogs];
  while (logs.length < currentWeek) logs.push(0);
  logs[currentWeek - 1] = clampWeeklyFood(weeklyFood);
  return logs.slice(0, currentWeek);
}

export function getWeeklyFoodForWeek(
  pet: Pet,
  week: number,
  semesterCurrentWeek?: number
): number {
  if (week < 1) return 0;
  if (!hasFedThisWeek(pet, week, semesterCurrentWeek)) return 0;
  const fromLog = pet.weeklyLogs[week - 1];
  if (fromLog != null) return clampWeeklyFood(fromLog);
  const behavior = getWeeklyBehaviorForWeek(pet, week);
  return behavior ? calcWeeklyFood(behavior) : 0;
}

export function getWeeklyImprovement(
  pet: Pet,
  week: number,
  semesterCurrentWeek?: number
): number {
  if (week <= 1) return 0;
  return (
    getWeeklyFoodForWeek(pet, week, semesterCurrentWeek) -
    getWeeklyFoodForWeek(pet, week - 1, semesterCurrentWeek)
  );
}

export function getConsecutiveFeedStreak(
  pet: Pet,
  throughWeek: number,
  semesterCurrentWeek?: number
): number {
  if (throughWeek < 1) return 0;
  let streak = 0;
  for (let w = throughWeek; w >= 1; w--) {
    if (getWeeklyFoodForWeek(pet, w, semesterCurrentWeek) > 0) streak++;
    else break;
  }
  return streak;
}

export function getBadgesEarnedInWeek(pet: Pet, week: number): number {
  if (!pet.badgeWeeks) return 0;
  let count = 0;
  for (const weeks of Object.values(pet.badgeWeeks)) {
    if (weeks.includes(week)) count++;
  }
  return count;
}

export function getEffectiveBadgeCounts(pet: Pet, currentWeek: number): Record<string, number> {
  if (pet.badgeWeeks && Object.keys(pet.badgeWeeks).length > 0) {
    const counts: Record<string, number> = {};
    for (const [id, weeks] of Object.entries(pet.badgeWeeks)) {
      counts[id] = weeks.filter((w) => w <= currentWeek).length;
    }
    return counts;
  }
  const counts = { ...(pet.badgeCounts ?? {}) };
  for (const id of Object.keys(counts)) {
    counts[id] = Math.min(counts[id], currentWeek);
  }
  return counts;
}

export function detectStageUpgrade(oldTotal: number, newTotal: number) {
  const oldStage = getGrowthStage(oldTotal);
  const newStage = getGrowthStage(newTotal);
  if (oldStage.id !== newStage.id && newTotal > oldTotal) {
    return { fromStage: oldStage.label, toStage: newStage.label, seen: false };
  }
  return null;
}

export function getWeeklyFood(pet: Pet, currentWeek?: number): number {
  if (currentWeek != null) return getWeeklyFoodForWeek(pet, currentWeek, currentWeek);
  if (pet.weeklyLogs.length === 0) return 0;
  return pet.weeklyLogs[pet.weeklyLogs.length - 1];
}

export function getPetMessage(pet: Pet, nickname: string, currentWeek?: number): string {
  const petName = nickname || '小伙伴';
  const progress = getStageProgress(pet.totalFood);

  if (currentWeek != null && !hasFedThisWeek(pet, currentWeek, currentWeek)) {
    return `${petName}轻轻探出头：这周还在等你添粮呢，录入表现后我就会长大啦～`;
  }

  const weeklyFood = currentWeek
    ? getWeeklyFoodForWeek(pet, currentWeek, currentWeek)
    : getWeeklyFood(pet);

  const highMessages = [
    `${petName}开心地转圈圈：小主人今天辛苦啦！我们一起又长大了一点点！`,
    `哇！这周收获好多成长粮，${petName}感觉自己更有力量了！`,
    `谢谢小主人这么用心，${petName}会一直陪着你一起变得更好！`,
  ];

  const lowMessages = [
    `主人，我知道你已经很努力了。${petName}会一直在这里等你。`,
    `这周我们也获得了一点成长呢，下周继续一起加油吧！`,
    `没关系的，${petName}最喜欢的不是粮食，是你愿意一直照顾我这件事。`,
    `我们慢慢来，${petName}会一直在的，一起向${progress.nextStage?.label ?? '下一阶段'}出发！`,
  ];

  const mediumMessages = [
    `我们离升级更近一步啦！还差 ${progress.remaining} 份成长粮就能进入下一阶段～`,
    `每一口成长粮都是小主人的努力，${petName}会好好长大回报你的～`,
    `${petName}轻轻蹭了蹭你：不管这周多少，有你陪着我就很开心啦！`,
  ];

  if (pet.weeklyLogs.length === 0) {
    return `${petName}眨眨眼睛：小主人，准备好和我一起开始成长冒险了吗？`;
  }
  if (weeklyFood >= 5) {
    return highMessages[Math.floor(Math.random() * highMessages.length)];
  }
  if (weeklyFood <= 2) {
    return lowMessages[Math.floor(Math.random() * lowMessages.length)];
  }
  return mediumMessages[Math.floor(Math.random() * mediumMessages.length)];
}

export function getClickReaction(nickname: string): string {
  const reactions = [
    `${nickname || '小伙伴'}开心地跳了起来！`,
    `${nickname || '小伙伴'}转了个小圈圈～`,
    `${nickname || '小伙伴'}对你眨了眨眼睛！`,
    `${nickname || '小伙伴'}送了你一个小爱心！`,
  ];
  return reactions[Math.floor(Math.random() * reactions.length)];
}

export function createDefaultPet(type: Pet['type'], nickname: string): Pet {
  return {
    type,
    nickname,
    totalFood: 0,
    weeklyLogs: [],
    badges: [],
    badgeCounts: {},
    badgeWeeks: {},
    hygieneCount: 0,
    disciplineCount: 0,
    listeningCount: 0,
    homeworkCount: 0,
    speakingCount: 0,
    unlockedCostumes: [],
    pendingUpgrade: null,
  };
}

function badgeCountsToWeeks(counts: Record<string, number>): Record<string, number[]> {
  const out: Record<string, number[]> = {};
  for (const [id, n] of Object.entries(counts)) {
    if (n > 0) out[id] = Array.from({ length: n }, (_, i) => i + 1);
  }
  return out;
}

function normalizePetWeeklyData(pet: Pet): Pet {
  const weeklyLogs = (pet.weeklyLogs ?? []).map(clampWeeklyFood);
  const weeklyBehaviors = (pet.weeklyBehaviors ?? []).map((b) => ({ ...emptyWeeklyBehavior(), ...b }));
  const totalFood =
    weeklyLogs.length > 0
      ? weeklyLogs.reduce((sum, w) => sum + w, 0)
      : clampWeeklyFood(pet.totalFood);
  return { ...pet, weeklyLogs, weeklyBehaviors, totalFood };
}

function samplePet(
  type: Pet['type'],
  nickname: string,
  weeklyLogs: number[],
  extra?: Partial<Omit<Pet, 'type' | 'nickname' | 'totalFood' | 'weeklyLogs'>>
): Pet {
  const base = createDefaultPet(type, nickname);
  const badgeCounts = extra?.badgeCounts ?? (weeklyLogs.length > 0 ? { polite: weeklyLogs.length } : {});
  const badgeWeeks = extra?.badgeWeeks ?? badgeCountsToWeeks(badgeCounts);
  const clampedLogs = weeklyLogs.map(clampWeeklyFood);
  return {
    ...base,
    totalFood: clampedLogs.reduce((sum, w) => sum + w, 0),
    weeklyLogs: clampedLogs,
    badges: extra?.badges ?? (weeklyLogs.length > 0 ? ['polite'] : []),
    badgeCounts,
    badgeWeeks,
    hygieneCount: extra?.hygieneCount ?? 0,
    disciplineCount: extra?.disciplineCount ?? 0,
    listeningCount: extra?.listeningCount ?? 0,
    homeworkCount: extra?.homeworkCount ?? 0,
    speakingCount: extra?.speakingCount ?? 0,
    unlockedCostumes: extra?.unlockedCostumes ?? [],
    pendingUpgrade: extra?.pendingUpgrade ?? null,
  };
}

const SAMPLE_CLASS = '302';

export function createSampleStudents(): Student[] {
  return [
    {
      id: 'sample-1',
      name: '小明',
      classLabel: SAMPLE_CLASS,
      gender: '男',
      pet: samplePet('cat', '咪咪', [6, 6, 4], {
        badges: ['polite', 'homework-star', 'reading-master'],
        badgeCounts: { polite: 3, 'homework-star': 3, 'reading-master': 3 },
        listeningCount: 3,
        homeworkCount: 3,
        unlockedCostumes: ['reading-glasses', 'grad-cap'],
      }),
    },
    {
      id: 'sample-2',
      name: '小红',
      classLabel: SAMPLE_CLASS,
      gender: '女',
      pet: samplePet('rabbit', '跳跳', [6, 6, 6], {
        badges: ['polite', 'homework-star', 'reading-master', 'helpful', 'responsible'],
        badgeCounts: {
          polite: 3,
          'homework-star': 4,
          'reading-master': 4,
          helpful: 3,
          responsible: 1,
        },
        hygieneCount: 4,
        disciplineCount: 3,
        listeningCount: 4,
        homeworkCount: 4,
        speakingCount: 2,
        unlockedCostumes: ['reading-glasses', 'grad-cap', 'red-scarf'],
        pendingUpgrade: { fromStage: '成长期', toStage: '闪耀期', seen: false },
      }),
    },
    {
      id: 'sample-3',
      name: '小刚',
      classLabel: SAMPLE_CLASS,
      gender: '男',
      pet: samplePet('dog', '旺财', [3, 3], {
        badgeCounts: { polite: 2 },
        listeningCount: 1,
        homeworkCount: 1,
      }),
    },
    {
      id: 'sample-4',
      name: '小丽',
      classLabel: SAMPLE_CLASS,
      gender: '女',
      pet: samplePet('cat', '团团', [5, 6], {
        badgeCounts: { polite: 2, 'homework-star': 2 },
        homeworkCount: 2,
        listeningCount: 2,
        unlockedCostumes: ['reading-glasses'],
      }),
    },
    {
      id: 'sample-5',
      name: '小强',
      classLabel: SAMPLE_CLASS,
      gender: '男',
      pet: samplePet('dog', '豆豆', [6, 6, 5], {
        badgeCounts: { polite: 3, 'reading-master': 2, helpful: 2 },
        listeningCount: 2,
        hygieneCount: 2,
        unlockedCostumes: ['straw-hat'],
      }),
    },
    {
      id: 'sample-6',
      name: '小芳',
      classLabel: SAMPLE_CLASS,
      gender: '女',
      pet: samplePet('rabbit', '白白', [4, 5], {
        badgeCounts: { polite: 2 },
        hygieneCount: 1,
      }),
    },
    {
      id: 'sample-7',
      name: '小杰',
      classLabel: SAMPLE_CLASS,
      gender: '男',
      pet: samplePet('cat', '橘子', [6, 6, 5], {
        badges: ['polite', 'homework-star', 'math-whiz'],
        badgeCounts: { polite: 3, 'homework-star': 3, 'math-whiz': 2 },
        homeworkCount: 3,
        speakingCount: 2,
        unlockedCostumes: ['grad-cap', 'star-glasses'],
      }),
    },
    {
      id: 'sample-8',
      name: '小雯',
      classLabel: SAMPLE_CLASS,
      gender: '女',
      pet: samplePet('rabbit', '棉花', [6, 5], {
        badgeCounts: { polite: 2, 'reading-master': 2 },
        listeningCount: 2,
      }),
    },
    {
      id: 'sample-9',
      name: '小浩',
      classLabel: SAMPLE_CLASS,
      gender: '男',
      pet: samplePet('dog', '乐乐', [6, 6, 6], {
        badges: ['polite', 'homework-star', 'reading-master', 'civilized'],
        badgeCounts: { polite: 3, 'homework-star': 3, 'reading-master': 3, civilized: 2 },
        disciplineCount: 2,
        listeningCount: 3,
        unlockedCostumes: ['reading-glasses', 'grad-cap', 'red-scarf'],
        pendingUpgrade: { fromStage: '闪耀期', toStage: '荣耀期', seen: false },
      }),
    },
    {
      id: 'sample-10',
      name: '小悦',
      classLabel: SAMPLE_CLASS,
      gender: '女',
      pet: samplePet('cat', '糖糖', [2], { badgeCounts: { polite: 1 } }),
    },
    {
      id: 'sample-11',
      name: '小宇',
      classLabel: SAMPLE_CLASS,
      gender: '男',
      pet: samplePet('dog', '球球', [6, 5, 6], {
        badgeCounts: { polite: 3, helpful: 2 },
        hygieneCount: 2,
      }),
    },
    {
      id: 'sample-12',
      name: '欣怡',
      classLabel: SAMPLE_CLASS,
      gender: '女',
      pet: samplePet('rabbit', '咩咩', [5, 6], {
        badgeCounts: { polite: 2, 'homework-star': 1 },
        homeworkCount: 1,
      }),
    },
    {
      id: 'sample-13',
      name: '子轩',
      classLabel: SAMPLE_CLASS,
      gender: '男',
      pet: samplePet('cat', '小虎', [6, 6, 6], {
        badges: ['polite', 'homework-star', 'reading-master', 'helpful'],
        badgeCounts: { polite: 3, 'homework-star': 3, 'reading-master': 3, helpful: 3 },
        hygieneCount: 3,
        homeworkCount: 3,
        listeningCount: 3,
        unlockedCostumes: ['reading-glasses', 'grad-cap', 'red-scarf'],
      }),
    },
    {
      id: 'sample-14',
      name: '梓涵',
      classLabel: SAMPLE_CLASS,
      gender: '女',
      pet: samplePet('dog', '黑米', [3, 5], {
        badgeCounts: { polite: 2 },
        disciplineCount: 1,
      }),
    },
    {
      id: 'sample-15',
      name: '浩然',
      classLabel: SAMPLE_CLASS,
      gender: '男',
      pet: samplePet('rabbit', '灰灰', [6, 4, 6], {
        badgeCounts: { polite: 3, 'reading-master': 2 },
        listeningCount: 2,
        unlockedCostumes: ['reading-glasses'],
      }),
    },
  ];
}

export function generateId(): string {
  return `student-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function migrateLegacyPet(pet: Partial<Pet> & { type?: Pet['type'] }): Pet {
  const badgeMap: Record<string, string> = {
    'first-feed': 'polite',
    'baby-stage': 'polite',
    'food-20': 'homework-star',
    reliable: 'persistent',
    'progress-star': 'progress-star',
    responsibility: 'responsible',
  };

  const mappedBadges = (pet.badges ?? []).map((b) => badgeMap[b] ?? b);
  const base = createDefaultPet(pet.type ?? 'cat', pet.nickname ?? '小伙伴');

  let badgeCounts = pet.badgeCounts ?? {};
  if (Object.keys(badgeCounts).length === 0 && mappedBadges.length > 0) {
    badgeCounts = {};
    for (const id of mappedBadges) {
      badgeCounts[id] = (badgeCounts[id] ?? 0) + 1;
    }
  }
  const badgeWeeks = pet.badgeWeeks ?? badgeCountsToWeeks(badgeCounts);

  return normalizePetWeeklyData({
    ...base,
    ...pet,
    type: normalizePetType(pet.type ?? 'cat'),
    badges: [...new Set(mappedBadges.length ? mappedBadges : Object.keys(badgeCounts))],
    badgeCounts,
    badgeWeeks,
    disciplineCount: pet.disciplineCount ?? 0,
    listeningCount: pet.listeningCount ?? 0,
    homeworkCount: pet.homeworkCount ?? 0,
    speakingCount: pet.speakingCount ?? 0,
    unlockedCostumes: pet.unlockedCostumes ?? [],
    pendingUpgrade: pet.pendingUpgrade ?? null,
  });
}
