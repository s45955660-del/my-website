import type { Student } from '../types';

export interface Session {
  teacherName: string;
  classLabel: string;
}

export const SESSION_KEY = 'pet-net-session';

export function loadSession(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Session;
    if (parsed.teacherName && parsed.classLabel) return parsed;
  } catch {
    /* ignore */
  }
  return null;
}

export function saveSession(session: Session) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  window.dispatchEvent(new Event('pet-net-session-changed'));
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}

/** 老师登录时填写的班级（如 302、102） */
export function getSessionClassInfo(): { label: string } | null {
  const session = loadSession();
  if (!session?.classLabel.trim()) return null;
  return { label: session.classLabel.trim() };
}

export function getTeacherClassLabel(): string {
  return getSessionClassInfo()?.label ?? '';
}

/** 展示用班级：已登录时一律用老师登录的班级，与学生旧字段无关 */
export function getStudentClassLabel(student: {
  classLabel?: string;
  grade?: number;
  className?: string;
}): string {
  const teacherClass = getTeacherClassLabel();
  if (teacherClass) return teacherClass;

  if (student.classLabel?.trim()) return student.classLabel.trim();
  if (student.grade != null && student.className) {
    return `${student.grade}年级${student.className}`;
  }
  return student.className?.trim() || '—';
}

export function syncStudentToTeacherClass(student: Student): Student {
  const teacherClass = getTeacherClassLabel();
  if (!teacherClass) {
    const fallback =
      student.classLabel?.trim() ||
      (student.grade != null && student.className
        ? `${student.grade}年级${student.className}`
        : student.className?.trim() || '');
    return { ...student, classLabel: fallback || student.classLabel || '' };
  }
  if (student.classLabel === teacherClass && student.grade == null && student.className == null) {
    return student;
  }
  return {
    ...student,
    classLabel: teacherClass,
    grade: undefined,
    className: undefined,
  };
}

export function syncStudentsToTeacherClass(students: Student[]): Student[] {
  return students.map((s) => syncStudentToTeacherClass(s));
}
