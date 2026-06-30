import {

  createContext,

  useCallback,

  useContext,

  useEffect,

  useMemo,

  useState,

  type ReactNode,

} from 'react';

import type { Gender, PetType, Student, WeeklyBehavior } from '../types';

import { CURRENT_STUDENT_KEY, LEGACY_STORAGE_KEY, STORAGE_KEY } from '../types';

import {

  collectLocalSnapshot,

  persistLocalCache,

  syncClassroomOnLoad,

  touchLocalUpdatedAt,

  upsertClassroom,
  getClassroomKey,
} from '../utils/cloudSync';

import { isSupabaseConfigured } from '../lib/supabase';

import { getSessionClassInfo, loadSession, syncStudentToTeacherClass, syncStudentsToTeacherClass } from '../utils/session';

import {

  applyWeeklyBehaviorLog,

  applyWeeklyFoodLog,

  calcWeeklyFood,

  createDefaultPet,

  createSampleStudents,

  detectStageUpgrade,

  emptyWeeklyBehavior,

  generateId,

  migrateLegacyPet,

  updateBadgesAfterFeed,

} from '../utils/petLogic';

import {

  loadWeekState,

  mergeStarHistory,

  resolveWeekState,

  saveWeekState,

  setSemesterWeek,

  type WeekState,

} from '../utils/weekTracker';

const BULK_PET_TYPES: PetType[] = ['cat', 'dog', 'rabbit'];



export interface StudentUpdateData {

  name: string;

  classLabel: string;

  gender: Student['gender'];

  petNickname: string;

  petType: Student['pet']['type'];

}



export interface FeedResult {

  studentId: string;

  studentName: string;

  petNickname: string;

  weeklyFood: number;

  newBadgeIds: string[];

  stageUpgraded: boolean;

}



export interface BatchFeedSummary {

  results: FeedResult[];

  totalFood: number;

  fedCount: number;

}



interface AppContextValue {

  students: Student[];

  currentStudentId: string | null;

  currentStudent: Student | null;

  setCurrentStudentId: (id: string) => void;

  adoptStudent: (data: {

    name: string;

    classLabel: string;

    gender: Student['gender'];

    petType: Student['pet']['type'];

    nickname: string;

  }) => Student;

  adoptStudentsBatch: (rows: { name: string; gender: Gender }[]) => { added: number; skipped: number };

  updateStudent: (id: string, data: StudentUpdateData) => void;

  deleteStudent: (id: string) => void;

  submitWeeklyFeed: (studentId: string, behavior: WeeklyBehavior) => FeedResult | null;

  submitWeeklyFeedAll: (behaviors: Record<string, WeeklyBehavior>) => BatchFeedSummary;

  markUpgradeSeen: (studentId: string) => void;

  weekState: WeekState;

  setCurrentWeek: (week: number) => void;

  cloudReady: boolean;

  cloudEnabled: boolean;

}



const AppContext = createContext<AppContextValue | null>(null);



function normalizeStudent(student: Student): Student {

  return {

    ...syncStudentToTeacherClass(student),

    pet: migrateLegacyPet(student.pet),

  };

}



function normalizeStudents(raw: Student[]): Student[] {

  return raw.map(normalizeStudent);

}



function isLegacySampleStudents(students: Student[]): boolean {

  return students.length <= 3 && students.length > 0 && students.every((s) => s.id.startsWith('sample-'));

}



function loadStudentsLocal(): Student[] {

  const raw = localStorage.getItem(STORAGE_KEY);

  if (raw != null) {

    try {

      const parsed = JSON.parse(raw) as Student[];

      if (Array.isArray(parsed)) {

        if (parsed.length > 0) {

          if (isLegacySampleStudents(parsed)) {

            const fresh = normalizeStudents(createSampleStudents());

            localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));

            return fresh;

          }

          return normalizeStudents(parsed);

        }

        return [];

      }

    } catch {

      console.warn('[宠物伴读] 本地学生数据读取失败，请检查浏览器存储是否损坏');

      return [];

    }

  }



  try {

    const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);

    if (legacy) {

      const parsed = JSON.parse(legacy) as Student[];

      if (Array.isArray(parsed) && parsed.length > 0) {

        const migrated = normalizeStudents(parsed);

        localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));

        return migrated;

      }

    }

  } catch {

    /* ignore legacy parse errors */

  }



  const samples = normalizeStudents(createSampleStudents());

  localStorage.setItem(STORAGE_KEY, JSON.stringify(samples));

  return samples;

}



function loadCurrentId(students: Student[]): string | null {

  const saved = localStorage.getItem(CURRENT_STUDENT_KEY);

  if (saved && students.some((s) => s.id === saved)) return saved;

  return students[0]?.id ?? null;

}



function applyFeedToStudent(

  student: Student,

  behavior: WeeklyBehavior,

  currentWeek: number

): { student: Student; result: FeedResult } | null {

  const hasAnyCheck = Object.values(behavior).some(Boolean);

  const prevWeekFood = student.pet.weeklyLogs[currentWeek - 1] ?? 0;

  if (!hasAnyCheck && prevWeekFood === 0) return null;



  const weeklyFood = calcWeeklyFood(behavior);

  const oldBadgeCounts = { ...(student.pet.badgeCounts ?? {}) };

  const oldTotal = student.pet.totalFood;

  const badgeResult = updateBadgesAfterFeed(student.pet, weeklyFood, behavior, currentWeek);

  const newTotal = oldTotal - prevWeekFood + weeklyFood;

  const upgrade = detectStageUpgrade(oldTotal, newTotal);

  const newBadgeIds = Object.keys(badgeResult.badgeCounts).filter(

    (id) => (oldBadgeCounts[id] ?? 0) === 0 && badgeResult.badgeCounts[id] > 0

  );



  const result: FeedResult = {

    studentId: student.id,

    studentName: student.name,

    petNickname: student.pet.nickname,

    weeklyFood,

    newBadgeIds,

    stageUpgraded: !!upgrade,

  };



  const updated: Student = {

    ...student,

    pet: {

      ...student.pet,

      totalFood: newTotal,

      weeklyLogs: applyWeeklyFoodLog(student.pet, currentWeek, weeklyFood),

      weeklyBehaviors: applyWeeklyBehaviorLog(student.pet, currentWeek, behavior),

      badges: badgeResult.badges,

      badgeCounts: badgeResult.badgeCounts,

      badgeWeeks: badgeResult.badgeWeeks,

      unlockedCostumes: badgeResult.unlockedCostumes,

      hygieneCount: badgeResult.counts.hygieneCount,

      disciplineCount: badgeResult.counts.disciplineCount,

      listeningCount: badgeResult.counts.listeningCount,

      homeworkCount: badgeResult.counts.homeworkCount,

      speakingCount: badgeResult.counts.speakingCount,

      pendingUpgrade: upgrade ?? student.pet.pendingUpgrade,

    },

  };



  return { student: updated, result };

}



function readSessionKey(): string | null {

  const session = loadSession();

  return session ? getClassroomKey(session) : null;

}



export function AppProvider({ children }: { children: ReactNode }) {

  const cloudEnabled = isSupabaseConfigured();

  const [cloudReady, setCloudReady] = useState(!cloudEnabled);

  const [sessionKey, setSessionKey] = useState<string | null>(() => readSessionKey());

  const [students, setStudents] = useState<Student[]>([]);

  const [weekState, setWeekState] = useState<WeekState>(() => loadWeekState());

  const [currentStudentId, setCurrentStudentIdState] = useState<string | null>(null);

  const [starHistoryMerged, setStarHistoryMerged] = useState(false);



  useEffect(() => {

    const onSessionChange = () => setSessionKey(readSessionKey());

    window.addEventListener('pet-net-session-changed', onSessionChange);

    return () => window.removeEventListener('pet-net-session-changed', onSessionChange);

  }, []);



  useEffect(() => {

    let cancelled = false;



    async function bootstrap() {

      if (cloudEnabled) setCloudReady(false);



      const session = loadSession();

      let nextStudents = loadStudentsLocal();

      let nextWeek = resolveWeekState(loadWeekState());

      let nextCurrentId = loadCurrentId(nextStudents);



      if (session && cloudEnabled) {

        try {

          const localSnapshot = collectLocalSnapshot();

          const localStudents =

            localSnapshot.students.length > 0 ? localSnapshot.students : nextStudents;

          const merged = await syncClassroomOnLoad(session, {

            students: normalizeStudents(localStudents),

            weekState: localSnapshot.weekState.starHistory.length

              ? localSnapshot.weekState

              : nextWeek,

            currentStudentId: localSnapshot.currentStudentId ?? nextCurrentId,

          });

          nextStudents = normalizeStudents(merged.students);

          nextWeek = resolveWeekState(merged.weekState);

          nextCurrentId = merged.currentStudentId ?? loadCurrentId(nextStudents);

          persistLocalCache({

            students: nextStudents,

            weekState: nextWeek,

            currentStudentId: nextCurrentId,

          });

        } catch (err) {

          console.warn('[宠物伴读] 云端同步失败，使用本地数据', err);

        }

      }



      if (cancelled) return;

      setStudents(nextStudents);

      setWeekState(nextWeek);

      setCurrentStudentIdState(nextCurrentId);

      if (cloudEnabled) setCloudReady(true);

    }



    bootstrap();

    return () => {

      cancelled = true;

    };

  }, [sessionKey, cloudEnabled]);



  useEffect(() => {

    if (!cloudReady) return;

    localStorage.setItem(STORAGE_KEY, JSON.stringify(students));

    touchLocalUpdatedAt();

  }, [students, cloudReady]);



  useEffect(() => {

    const syncWeekFromCalendar = () => {

      setWeekState((prev) => resolveWeekState(prev));

    };

    syncWeekFromCalendar();

    const onVisible = () => {

      if (document.visibilityState === 'visible') syncWeekFromCalendar();

    };

    document.addEventListener('visibilitychange', onVisible);

    return () => document.removeEventListener('visibilitychange', onVisible);

  }, []);



  useEffect(() => {

    if (!cloudReady) return;

    saveWeekState(weekState);

    touchLocalUpdatedAt();

  }, [weekState, cloudReady]);



  useEffect(() => {

    if (!cloudReady || starHistoryMerged) return;

    setWeekState((prev) => ({

      ...prev,

      starHistory: mergeStarHistory(prev.starHistory, students, prev.currentWeek),

    }));

    setStarHistoryMerged(true);

  }, [cloudReady, starHistoryMerged, students]);



  useEffect(() => {

    if (!cloudReady) return;

    const teacherClass = getSessionClassInfo()?.label;

    if (!teacherClass) return;

    setStudents((prev) => {

      const synced = syncStudentsToTeacherClass(prev);

      const changed = synced.some((s, i) => s.classLabel !== prev[i]?.classLabel);

      return changed ? synced : prev;

    });

  }, [cloudReady, sessionKey]);



  useEffect(() => {

    if (!cloudReady || !cloudEnabled) return;

    const session = loadSession();

    if (!session) return;



    const timer = setTimeout(() => {

      upsertClassroom(session, {

        students,

        weekState,

        currentStudentId,

      });

    }, 700);



    return () => clearTimeout(timer);

  }, [students, weekState, currentStudentId, cloudReady, cloudEnabled, sessionKey]);



  const setCurrentWeek = useCallback((week: number) => {

    setWeekState((prev) => setSemesterWeek(prev, week));

  }, []);



  const setCurrentStudentId = useCallback((id: string) => {

    setCurrentStudentIdState(id);

    localStorage.setItem(CURRENT_STUDENT_KEY, id);

  }, []);



  const currentStudent = useMemo(

    () => students.find((s) => s.id === currentStudentId) ?? null,

    [students, currentStudentId]

  );



  const adoptStudent = useCallback(

    (data: {

      name: string;

      classLabel: string;

      gender: Student['gender'];

      petType: Student['pet']['type'];

      nickname: string;

    }) => {

      const teacherClass = getSessionClassInfo()?.label ?? data.classLabel.trim();

      const student: Student = {

        id: generateId(),

        name: data.name,

        classLabel: teacherClass,

        gender: data.gender,

        pet: createDefaultPet(data.petType, data.nickname),

      };

      setStudents((prev) => [...prev, student]);

      setCurrentStudentId(student.id);

      return student;

    },

    [setCurrentStudentId]

  );

  const adoptStudentsBatch = useCallback(
    (rows: { name: string; gender: Gender }[]) => {
      const teacherClass = getSessionClassInfo()?.label ?? '';
      let added = 0;
      let skipped = 0;
      const newStudents: Student[] = [];

      setStudents((prev) => {
        const existing = new Set(prev.map((s) => s.name.trim()));
        const baseIndex = prev.length;
        for (const row of rows) {
          const name = row.name.trim();
          if (!name || existing.has(name)) {
            skipped++;
            continue;
          }
          existing.add(name);
          const petType = BULK_PET_TYPES[(baseIndex + added) % BULK_PET_TYPES.length];
          newStudents.push({
            id: generateId(),
            name,
            classLabel: teacherClass,
            gender: row.gender,
            pet: createDefaultPet(petType, `${name}的小伙伴`),
          });
          added++;
        }
        if (newStudents.length === 0) return prev;
        const next = [...prev, ...newStudents];
        setCurrentStudentIdState(newStudents[newStudents.length - 1].id);
        localStorage.setItem(CURRENT_STUDENT_KEY, newStudents[newStudents.length - 1].id);
        return next;
      });

      return { added, skipped };
    },
    []
  );

  const submitWeeklyFeed = useCallback(

    (studentId: string, behavior: WeeklyBehavior): FeedResult | null => {

      let feedResult: FeedResult | null = null;

      setStudents((prev) => {

        const week = weekState.currentWeek;

        const next = prev.map((s) => {

          if (s.id !== studentId) return s;

          const applied = applyFeedToStudent(s, behavior, week);

          if (!applied) return s;

          feedResult = applied.result;

          return applied.student;

        });

        setWeekState((ws) => ({

          ...ws,

          starHistory: mergeStarHistory(ws.starHistory, next, ws.currentWeek),

        }));

        return next;

      });

      return feedResult;

    },

    [weekState.currentWeek]

  );



  const submitWeeklyFeedAll = useCallback(

    (behaviors: Record<string, WeeklyBehavior>): BatchFeedSummary => {

      const results: FeedResult[] = [];

      let summary: BatchFeedSummary = { results: [], totalFood: 0, fedCount: 0 };

      setStudents((prev) => {

        const week = weekState.currentWeek;

        const next = prev.map((s) => {

          const behavior = behaviors[s.id] ?? emptyWeeklyBehavior();

          const applied = applyFeedToStudent(s, behavior, week);

          if (!applied) return s;

          results.push(applied.result);

          return applied.student;

        });

        summary = {

          results: [...results],

          totalFood: results.reduce((sum, r) => sum + r.weeklyFood, 0),

          fedCount: results.length,

        };

        setWeekState((ws) => ({

          ...ws,

          starHistory: mergeStarHistory(ws.starHistory, next, ws.currentWeek),

        }));

        return next;

      });

      return summary;

    },

    [weekState.currentWeek]

  );



  const markUpgradeSeen = useCallback((studentId: string) => {

    setStudents((prev) =>

      prev.map((s) =>

        s.id === studentId && s.pet.pendingUpgrade

          ? { ...s, pet: { ...s.pet, pendingUpgrade: { ...s.pet.pendingUpgrade!, seen: true } } }

          : s

      )

    );

  }, []);



  const updateStudent = useCallback((studentId: string, data: StudentUpdateData) => {

    setStudents((prev) =>

      prev.map((s) =>

        s.id === studentId

          ? {

              ...s,

              name: data.name,

              classLabel: getSessionClassInfo()?.label ?? data.classLabel.trim(),

              gender: data.gender,

              pet: { ...s.pet, nickname: data.petNickname, type: data.petType },

            }

          : s

      )

    );

  }, []);



  const deleteStudent = useCallback(

    (studentId: string) => {

      setStudents((prev) => {

        const next = prev.filter((s) => s.id !== studentId);

        if (currentStudentId === studentId) {

          const newId = next[0]?.id ?? null;

          setCurrentStudentIdState(newId);

          if (newId) localStorage.setItem(CURRENT_STUDENT_KEY, newId);

          else localStorage.removeItem(CURRENT_STUDENT_KEY);

        }

        return next;

      });

    },

    [currentStudentId]

  );



  const value = useMemo(

    () => ({

      students,

      currentStudentId,

      currentStudent,

      setCurrentStudentId,

      adoptStudent,

      adoptStudentsBatch,

      submitWeeklyFeed,

      submitWeeklyFeedAll,

      markUpgradeSeen,

      updateStudent,

      deleteStudent,

      weekState,

      setCurrentWeek,

      cloudReady,

      cloudEnabled,

    }),

    [

      students,

      currentStudentId,

      currentStudent,

      setCurrentStudentId,

      adoptStudent,

      adoptStudentsBatch,

      submitWeeklyFeed,

      submitWeeklyFeedAll,

      markUpgradeSeen,

      updateStudent,

      deleteStudent,

      weekState,

      setCurrentWeek,

      cloudReady,

      cloudEnabled,

    ]

  );



  if (!cloudReady) {

    return (

      <div className="flex min-h-screen flex-col items-center justify-center bg-[#FFF9F4] px-6 text-center">

        <p className="text-lg font-bold text-brand-600">正在同步云端数据…</p>

        <p className="mt-2 text-sm text-ink-muted">首次会把本机数据备份到 Supabase</p>

      </div>

    );

  }



  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;

}



export function useApp() {

  const ctx = useContext(AppContext);

  if (!ctx) throw new Error('useApp must be used within AppProvider');

  return ctx;

}


