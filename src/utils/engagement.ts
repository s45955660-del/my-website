import type { Student, Pet } from '../types';
import { ACHIEVEMENTS } from '../types';
import { getWeeklyFoodForWeek, hasFedThisWeek } from './petLogic';

export type PetMood = 'happy' | 'calm' | 'thinking' | 'waiting';

export interface DiaryEntry {
  week: number;
  food: number;
  text: string;
  isCurrentWeek: boolean;
}

const DAILY_VISIT_PREFIX = 'pet-net-daily-visit';

const ACHIEVEMENT_ICON: Record<string, string> = {
  book: '📖',
  star: '⭐',
  math: '🔢',
  heart: '💛',
  shield: '🛡️',
  bow: '🎀',
  fire: '🔥',
  medal: '🏅',
  rocket: '🚀',
};

export function isFirstVisitToday(petId: string): boolean {
  const today = new Date().toDateString();
  return localStorage.getItem(`${DAILY_VISIT_PREFIX}-${petId}`) !== today;
}

export function markDailyVisit(petId: string) {
  localStorage.setItem(`${DAILY_VISIT_PREFIX}-${petId}`, new Date().toDateString());
}

export function getDailyGreeting(nickname: string): string {
  return `今天也来啦！${nickname}一直在等你呢～`;
}

export function getPetMood(pet: Pet, currentWeek: number): PetMood {
  if (!hasFedThisWeek(pet, currentWeek, currentWeek)) return 'waiting';
  const food = getWeeklyFoodForWeek(pet, currentWeek, currentWeek);
  if (food >= 5) return 'happy';
  if (food <= 2) return 'thinking';
  return 'calm';
}

const MOOD_LABEL: Record<PetMood, string> = {
  happy: '本周超开心',
  calm: '温柔陪伴中',
  thinking: '在等你回来',
  waiting: '这周在等你',
};

export function getMoodLabel(mood: PetMood) {
  return MOOD_LABEL[mood];
}

export function buildDiaryEntry(
  pet: Pet,
  weekIndex: number,
  food: number,
  isCurrentWeek: boolean,
  semesterCurrentWeek?: number
): DiaryEntry {
  const name = pet.nickname || '小伙伴';
  let text: string;
  if (isCurrentWeek && !hasFedThisWeek(pet, weekIndex, semesterCurrentWeek ?? weekIndex)) {
    text = `第 ${weekIndex} 周：${name}在等你来添粮，这周还没有成长粮哦～`;
  } else if (food >= 6) {
    text = `第 ${weekIndex} 周：${name}收获满满，觉得自己又强大了一点！`;
  } else if (food >= 4) {
    text = `第 ${weekIndex} 周：${name}因为小主人的努力，开心地长大啦～`;
  } else if (food > 0) {
    text = `第 ${weekIndex} 周：${name}也收到一些成长粮，下周继续一起加油！`;
  } else {
    text = `第 ${weekIndex} 周：${name}一直在这里，温柔地陪着你。`;
  }
  return { week: weekIndex, food, text, isCurrentWeek };
}

export function getGrowthDiary(pet: Pet, currentWeek: number): DiaryEntry[] {
  const entries: DiaryEntry[] = [];
  for (let w = 1; w <= currentWeek; w++) {
    const food = getWeeklyFoodForWeek(pet, w, currentWeek);
    entries.push(buildDiaryEntry(pet, w, food, w === currentWeek, currentWeek));
  }
  return entries;
}

export function getClassWeeklyTotal(students: Student[], currentWeek: number): number {
  return students.reduce(
    (sum, s) => sum + getWeeklyFoodForWeek(s.pet, currentWeek, currentWeek),
    0
  );
}

export function getBadgeName(id: string) {
  return ACHIEVEMENTS.find((a) => a.id === id)?.name ?? '新荣誉';
}

export function getAchievementIcon(iconKey: string) {
  return ACHIEVEMENT_ICON[iconKey] ?? '🏆';
}
