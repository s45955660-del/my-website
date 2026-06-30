import type { Student } from '../types';
import { getWeeklyFoodForWeek } from './petLogic';
import {
  computeWeeklyHonors,
  type WeeklyHonorRecord,
} from './weeklyHonors';

export type {
  WeeklyHonorCategory,
  WeeklyHonorRecord,
  WeeklyHonorWinner,
} from './weeklyHonors';
export {
  HONOR_CATEGORY_META,
  HONOR_CATEGORY_ORDER,
  computeWeeklyHonors,
  getHonorsForWeek,
  groupHonorsByCategory,
} from './weeklyHonors';

export const WEEK_STATE_KEY = 'pet-net-week-state';
export const MAX_SEMESTER_WEEK = 20;

/** @deprecated 旧版单条记录，仅用于迁移 */
interface LegacyWeeklyStarRecord {
  week: number;
  studentId: string;
  studentName: string;
  petNickname: string;
  weeklyFood: number;
  reward: string;
}

export interface WeekState {
  currentWeek: number;
  starHistory: WeeklyHonorRecord[];
  /** 第 1 周所在周的周一（YYYY-MM-DD），用于按日历自动推进周次 */
  semesterStartDate?: string;
}

function pad2(n: number) {
  return String(n).padStart(2, '0');
}

export function formatDateISO(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function parseDateISO(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** 获取 date 所在周的周一（本地时区） */
export function getWeekMonday(date: Date): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d;
}

/** 根据学期起始日与今天，计算当前是第几周（1–20） */
export function computeSemesterWeek(semesterStartDate: string, today = new Date()): number {
  const startMonday = getWeekMonday(parseDateISO(semesterStartDate));
  const todayMonday = getWeekMonday(today);
  const diffDays = Math.round((todayMonday.getTime() - startMonday.getTime()) / 86400000);
  const week = Math.floor(diffDays / 7) + 1;
  return Math.min(MAX_SEMESTER_WEEK, Math.max(1, week));
}

/** 让「今天」对应学期第 targetWeek 周，反推第 1 周的周一 */
export function semesterStartDateForWeek(targetWeek: number, today = new Date()): string {
  const next = Math.min(MAX_SEMESTER_WEEK, Math.max(1, targetWeek));
  const mondayThisWeek = getWeekMonday(today);
  const start = new Date(mondayThisWeek);
  start.setDate(start.getDate() - (next - 1) * 7);
  return formatDateISO(start);
}

function inferSemesterStartDate(currentWeek: number, today = new Date()): string {
  return semesterStartDateForWeek(currentWeek, today);
}

/** 按日历同步 currentWeek；补全缺失的 semesterStartDate */
export function resolveWeekState(state: WeekState, today = new Date()): WeekState {
  const semesterStartDate =
    state.semesterStartDate ?? inferSemesterStartDate(state.currentWeek, today);
  const currentWeek = computeSemesterWeek(semesterStartDate, today);
  if (currentWeek === state.currentWeek && semesterStartDate === state.semesterStartDate) {
    return state;
  }
  return { ...state, semesterStartDate, currentWeek };
}

/** 手动校正周次（会同步调整学期起始日，之后仍按日历自动推进） */
export function setSemesterWeek(state: WeekState, targetWeek: number, today = new Date()): WeekState {
  const next = Math.min(MAX_SEMESTER_WEEK, Math.max(1, targetWeek));
  const semesterStartDate = semesterStartDateForWeek(next, today);
  return { ...state, semesterStartDate, currentWeek: next };
}

function migrateHonorHistory(raw: unknown[]): WeeklyHonorRecord[] {
  const result: WeeklyHonorRecord[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    if (Array.isArray(rec.honors)) {
      result.push(item as WeeklyHonorRecord);
      continue;
    }
    if (typeof rec.week === 'number' && typeof rec.studentId === 'string') {
      const leg = item as LegacyWeeklyStarRecord;
      result.push({
        week: leg.week,
        honors: [
          {
            category: 'growth',
            studentId: leg.studentId,
            studentName: leg.studentName,
            petNickname: leg.petNickname,
            metric: leg.weeklyFood,
            metricLabel: `${leg.weeklyFood} 份成长粮`,
            reward: leg.reward,
          },
        ],
      });
    }
  }
  return result;
}

export function loadWeekState(): WeekState {
  try {
    const raw = localStorage.getItem(WEEK_STATE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as WeekState;
      if (parsed.currentWeek >= 1 && Array.isArray(parsed.starHistory)) {
        return resolveWeekState({
          currentWeek: Math.min(MAX_SEMESTER_WEEK, Math.max(1, parsed.currentWeek)),
          starHistory: migrateHonorHistory(parsed.starHistory),
          semesterStartDate: parsed.semesterStartDate,
        });
      }
    }
  } catch {
    /* ignore */
  }
  return resolveWeekState({ currentWeek: 1, starHistory: [] });
}

export function saveWeekState(state: WeekState) {
  localStorage.setItem(WEEK_STATE_KEY, JSON.stringify(state));
}

export function buildHonorHistory(students: Student[], currentWeek: number): WeeklyHonorRecord[] {
  const history: WeeklyHonorRecord[] = [];
  for (let w = 1; w <= currentWeek; w++) {
    history.push(computeWeeklyHonors(students, w, currentWeek));
  }
  return history;
}

export function mergeStarHistory(
  existing: WeeklyHonorRecord[],
  students: Student[],
  currentWeek: number
): WeeklyHonorRecord[] {
  const computed = buildHonorHistory(students, currentWeek);
  const byWeek = new Map<number, WeeklyHonorRecord>();

  for (const r of migrateHonorHistory(existing)) {
    byWeek.set(r.week, r);
  }

  for (const r of computed) {
    const prev = byWeek.get(r.week);
    if (!prev) {
      byWeek.set(r.week, r);
      continue;
    }
    const prevRewards = new Map(
      prev.honors.map((h) => [`${h.category}:${h.studentId}`, h.reward])
    );
    byWeek.set(r.week, {
      week: r.week,
      honors: r.honors.map((h) => ({
        ...h,
        reward: prevRewards.get(`${h.category}:${h.studentId}`) ?? h.reward,
      })),
    });
  }

  return Array.from(byWeek.values()).sort((a, b) => a.week - b.week);
}

export function getClassWeeklyTotalForWeek(
  students: Student[],
  week: number,
  semesterCurrentWeek?: number
): number {
  return students.reduce(
    (sum, s) => sum + getWeeklyFoodForWeek(s.pet, week, semesterCurrentWeek),
    0
  );
}

export function getMaxWeeklyFoodInClass(
  students: Student[],
  week: number,
  semesterCurrentWeek?: number
): number {
  return students.reduce(
    (max, s) => Math.max(max, getWeeklyFoodForWeek(s.pet, week, semesterCurrentWeek)),
    0
  );
}

export function getStudentWeeklyTrend(student: Student, currentWeek: number) {
  return Array.from({ length: currentWeek }, (_, i) => ({
    week: i + 1,
    food: getWeeklyFoodForWeek(student.pet, i + 1, currentWeek),
  }));
}
