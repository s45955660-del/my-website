import type { Student } from '../types';
import {
  getBadgesEarnedInWeek,
  getConsecutiveFeedStreak,
  getWeeklyFoodForWeek,
  getWeeklyImprovement,
} from './petLogic';

export type WeeklyHonorCategory = 'growth' | 'improvement' | 'consistency' | 'badge';

export interface WeeklyHonorWinner {
  category: WeeklyHonorCategory;
  studentId: string;
  studentName: string;
  petNickname: string;
  metric: number;
  metricLabel: string;
  reward: string;
}

export interface WeeklyHonorRecord {
  week: number;
  honors: WeeklyHonorWinner[];
}

export const HONOR_CATEGORY_META: Record<
  WeeklyHonorCategory,
  { label: string; icon: string; hint: string }
> = {
  growth: { label: '成长之星', icon: '🌟', hint: '本周成长粮最多（每周最多 6 份）' },
  improvement: { label: '进步之星', icon: '📈', hint: '比上周进步最大' },
  consistency: { label: '坚持之星', icon: '🔥', hint: '连续多周坚持喂养' },
  badge: { label: '荣誉之星', icon: '🏅', hint: '本周解锁徽章最多' },
};

export const HONOR_CATEGORY_ORDER: WeeklyHonorCategory[] = [
  'growth',
  'improvement',
  'consistency',
  'badge',
];

const CATEGORY_REWARDS: Record<WeeklyHonorCategory, string[]> = {
  growth: ['获得「成长小明星」称号 ✨', '成长庆祝贴纸一张 🎉', '宠物装扮展示位一周 👑'],
  improvement: ['获得「进步小达人」表扬卡 📈', '进步飞跃小勋章 🚀', '老师亲笔鼓励信 💌'],
  consistency: ['获得「坚持小卫士」贴纸 🌟', '连续打卡小证书 📅', '温柔陪伴奖 💛'],
  badge: ['荣誉徽章展示位一周 🏅', '班级荣誉墙特写 ✨', '新装扮试用券 🎀'],
};

function rewardFor(category: WeeklyHonorCategory, week: number) {
  const pool = CATEGORY_REWARDS[category];
  return pool[week % pool.length];
}

function toWinner(
  category: WeeklyHonorCategory,
  student: Student,
  metric: number,
  metricLabel: string,
  week: number
): WeeklyHonorWinner {
  return {
    category,
    studentId: student.id,
    studentName: student.name,
    petNickname: student.pet.nickname,
    metric,
    metricLabel,
    reward: rewardFor(category, week),
  };
}

function growthHonors(
  students: Student[],
  week: number,
  semesterCurrentWeek?: number
): WeeklyHonorWinner[] {
  if (students.length === 0) return [];
  const scores = students.map((s) => getWeeklyFoodForWeek(s.pet, week, semesterCurrentWeek));
  const max = Math.max(...scores);
  if (max <= 0) return [];
  return students
    .filter((s) => getWeeklyFoodForWeek(s.pet, week, semesterCurrentWeek) === max)
    .map((s) => toWinner('growth', s, max, `${max} 份成长粮`, week));
}

function improvementHonors(
  students: Student[],
  week: number,
  semesterCurrentWeek?: number
): WeeklyHonorWinner[] {
  if (week <= 1 || students.length === 0) return [];
  const deltas = students.map((s) => getWeeklyImprovement(s.pet, week, semesterCurrentWeek));
  const maxDelta = Math.max(...deltas);
  if (maxDelta <= 0) return [];
  return students
    .filter((s) => getWeeklyImprovement(s.pet, week, semesterCurrentWeek) === maxDelta)
    .map((s) => toWinner('improvement', s, maxDelta, `比上周 +${maxDelta}`, week));
}

function consistencyHonors(
  students: Student[],
  week: number,
  semesterCurrentWeek?: number
): WeeklyHonorWinner[] {
  if (students.length === 0) return [];
  const streaks = students.map((s) => getConsecutiveFeedStreak(s.pet, week, semesterCurrentWeek));
  const maxStreak = Math.max(...streaks);
  if (maxStreak <= 0) return [];
  return students
    .filter((s) => getConsecutiveFeedStreak(s.pet, week, semesterCurrentWeek) === maxStreak)
    .map((s) => toWinner('consistency', s, maxStreak, `连续 ${maxStreak} 周`, week));
}

function badgeHonors(students: Student[], week: number): WeeklyHonorWinner[] {
  if (students.length === 0) return [];
  const counts = students.map((s) => getBadgesEarnedInWeek(s.pet, week));
  const max = Math.max(...counts);
  if (max <= 0) return [];
  return students
    .filter((s) => getBadgesEarnedInWeek(s.pet, week) === max)
    .map((s) => toWinner('badge', s, max, `${max} 枚徽章`, week));
}

/** 计算某周全部荣耀榜单（并列均上榜） */
export function computeWeeklyHonors(
  students: Student[],
  week: number,
  semesterCurrentWeek?: number
): WeeklyHonorRecord {
  const honors = [
    ...growthHonors(students, week, semesterCurrentWeek),
    ...improvementHonors(students, week, semesterCurrentWeek),
    ...consistencyHonors(students, week, semesterCurrentWeek),
    ...badgeHonors(students, week),
  ];
  return { week, honors };
}

export function getHonorsForWeek(
  history: WeeklyHonorRecord[],
  week: number
): WeeklyHonorRecord | null {
  return history.find((r) => r.week === week) ?? null;
}

export function groupHonorsByCategory(honors: WeeklyHonorWinner[]) {
  const map = new Map<WeeklyHonorCategory, WeeklyHonorWinner[]>();
  for (const cat of HONOR_CATEGORY_ORDER) map.set(cat, []);
  for (const h of honors) {
    map.get(h.category)?.push(h);
  }
  return map;
}
