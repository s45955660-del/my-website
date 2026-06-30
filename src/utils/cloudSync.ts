import type { Student } from '../types';
import { CURRENT_STUDENT_KEY, LEGACY_STORAGE_KEY, STORAGE_KEY } from '../types';
import { getSupabase, isSupabaseConfigured } from '../lib/supabase';
import type { Session } from './session';
import { WEEK_STATE_KEY, resolveWeekState, type WeekState } from './weekTracker';

export interface ClassroomSnapshot {
  students: Student[];
  weekState: WeekState;
  currentStudentId: string | null;
}

interface ClassroomRow {
  id: string;
  teacher_name: string;
  class_label: string;
  current_student_id: string | null;
  current_week: number;
  star_history: WeekState['starHistory'];
  students: Student[];
  updated_at: string;
}

const LOCAL_UPDATED_KEY = 'pet-net-local-updated-at';

export function getClassroomKey(session: Session): string {
  const teacher = session.teacherName.trim().toLowerCase();
  const cls = session.classLabel.trim().toLowerCase();
  return `${teacher}::${cls}`;
}

export function collectLocalSnapshot(): ClassroomSnapshot {
  let students: Student[] = [];
  let weekState: WeekState = resolveWeekState({ currentWeek: 1, starHistory: [] });

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Student[];
      if (Array.isArray(parsed)) students = parsed;
    }
  } catch {
    /* ignore */
  }

  if (students.length === 0) {
    try {
      const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
      if (legacy) {
        const parsed = JSON.parse(legacy) as Student[];
        if (Array.isArray(parsed)) students = parsed;
      }
    } catch {
      /* ignore */
    }
  }

  try {
    const rawWeek = localStorage.getItem(WEEK_STATE_KEY);
    if (rawWeek) {
      const parsed = JSON.parse(rawWeek) as WeekState;
      if (parsed.currentWeek >= 1) weekState = resolveWeekState(parsed);
    }
  } catch {
    /* ignore */
  }

  const savedId = localStorage.getItem(CURRENT_STUDENT_KEY);
  const currentStudentId =
    savedId && students.some((s) => s.id === savedId) ? savedId : students[0]?.id ?? null;

  return { students, weekState, currentStudentId };
}

function rowToSnapshot(row: ClassroomRow): ClassroomSnapshot {
  return {
    students: Array.isArray(row.students) ? row.students : [],
    weekState: resolveWeekState({
      currentWeek: row.current_week,
      starHistory: Array.isArray(row.star_history) ? row.star_history : [],
    }),
    currentStudentId: row.current_student_id,
  };
}

export async function fetchClassroom(key: string): Promise<ClassroomSnapshot | null> {
  if (!isSupabaseConfigured()) return null;
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from('classrooms')
    .select('*')
    .eq('id', key)
    .maybeSingle();

  if (error) {
    console.warn('[宠物伴读] 读取云端失败', error.message);
    return null;
  }
  if (!data) return null;
  return rowToSnapshot(data as ClassroomRow);
}

export async function upsertClassroom(
  session: Session,
  snapshot: ClassroomSnapshot
): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;
  const supabase = getSupabase();
  const key = getClassroomKey(session);
  const payload = {
    id: key,
    teacher_name: session.teacherName.trim(),
    class_label: session.classLabel.trim(),
    current_student_id: snapshot.currentStudentId,
    current_week: snapshot.weekState.currentWeek,
    star_history: snapshot.weekState.starHistory,
    students: snapshot.students,
    updated_at: new Date().toISOString(),
  };

  const { error } = await supabase.from('classrooms').upsert(payload, { onConflict: 'id' });
  if (error) {
    console.warn('[宠物伴读] 写入云端失败', error.message);
    return false;
  }
  localStorage.setItem(LOCAL_UPDATED_KEY, payload.updated_at);
  return true;
}

function getLocalUpdatedAt(): number {
  const raw = localStorage.getItem(LOCAL_UPDATED_KEY);
  return raw ? Date.parse(raw) || 0 : 0;
}

/** 启动时：本地有数据则上传；云端已有则以较新的为准 */
export async function syncClassroomOnLoad(
  session: Session,
  local: ClassroomSnapshot
): Promise<ClassroomSnapshot> {
  const key = getClassroomKey(session);
  const cloud = await fetchClassroom(key);

  if (!cloud) {
    if (local.students.length > 0) {
      await upsertClassroom(session, local);
    }
    return local;
  }

  const localHasData = local.students.length > 0;
  const cloudHasData = cloud.students.length > 0;

  if (localHasData && !cloudHasData) {
    await upsertClassroom(session, local);
    return local;
  }

  if (cloudHasData && !localHasData) {
    persistLocalCache(cloud);
    return cloud;
  }

  if (localHasData && cloudHasData) {
    const localTs = getLocalUpdatedAt();
    const cloudTs = Date.parse(
      (await getCloudUpdatedAt(key)) ?? ''
    );
    if (localTs > cloudTs) {
      await upsertClassroom(session, local);
      return local;
    }
    persistLocalCache(cloud);
    return cloud;
  }

  return local;
}

async function getCloudUpdatedAt(key: string): Promise<string | null> {
  const supabase = getSupabase();
  const { data } = await supabase.from('classrooms').select('updated_at').eq('id', key).maybeSingle();
  return data?.updated_at ?? null;
}

export function persistLocalCache(snapshot: ClassroomSnapshot) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot.students));
  localStorage.setItem(
    WEEK_STATE_KEY,
    JSON.stringify(snapshot.weekState)
  );
  if (snapshot.currentStudentId) {
    localStorage.setItem(CURRENT_STUDENT_KEY, snapshot.currentStudentId);
  } else {
    localStorage.removeItem(CURRENT_STUDENT_KEY);
  }
}

export function touchLocalUpdatedAt() {
  localStorage.setItem(LOCAL_UPDATED_KEY, new Date().toISOString());
}
