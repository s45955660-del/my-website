import { useEffect, useMemo, useState } from 'react';
import { useApp, type BatchFeedSummary } from '../../context/AppContext';
import { BEHAVIOR_ITEMS } from '../../types';
import type { Student, WeeklyBehavior } from '../../types';
import {
  calcWeeklyFood,
  emptyWeeklyBehavior,
  getWeeklyBehaviorForWeek,
  isWeeklyFeedLocked,
} from '../../utils/petLogic';
import { getTeacherClassLabel } from '../../utils/session';

function buildBehaviorsFromStudents(students: Student[], week: number): Record<string, WeeklyBehavior> {
  const map: Record<string, WeeklyBehavior> = {};
  for (const student of students) {
    map[student.id] = getWeeklyBehaviorForWeek(student.pet, week) ?? emptyWeeklyBehavior();
  }
  return map;
}

function isTableLocked(students: Student[], week: number): boolean {
  return students.some((s) => isWeeklyFeedLocked(s.pet, week, week));
}

interface QuickEntryTableProps {
  onComplete: (summary: BatchFeedSummary, message: string) => void;
}

export default function QuickEntryTable({ onComplete }: QuickEntryTableProps) {
  const { students, submitWeeklyFeedAll, weekState } = useApp();
  const currentWeek = weekState.currentWeek;
  const teacherClass = getTeacherClassLabel();

  const [behaviors, setBehaviors] = useState<Record<string, WeeklyBehavior>>(() =>
    buildBehaviorsFromStudents(students, currentWeek)
  );
  const [locked, setLocked] = useState(() => isTableLocked(students, currentWeek));

  useEffect(() => {
    setBehaviors(buildBehaviorsFromStudents(students, currentWeek));
    setLocked(isTableLocked(students, currentWeek));
  }, [currentWeek, students]);

  const getBehavior = (id: string) => behaviors[id] ?? emptyWeeklyBehavior();

  const toggle = (studentId: string, key: keyof WeeklyBehavior) => {
    if (locked) return;
    setBehaviors((prev) => {
      const current = prev[studentId] ?? emptyWeeklyBehavior();
      return { ...prev, [studentId]: { ...current, [key]: !current[key] } };
    });
  };

  const handleSubmitAll = () => {
    const summary = submitWeeklyFeedAll(behaviors);
    setLocked(true);
    const message =
      summary.fedCount > 0
        ? `已为 ${summary.fedCount} 位同学喂养，本周共获得 ${summary.totalFood} 份成长粮！`
        : '本周还没有勾选表现项，宠物们依然在温柔地等待～';
    onComplete(summary, message);
  };

  const hasAnyChecked = useMemo(
    () => Object.values(behaviors).some((b) => Object.values(b).some(Boolean)),
    [behaviors]
  );

  return (
    <div>
      {teacherClass && (
        <p className="mb-3 rounded-xl bg-brand-50/90 px-4 py-2 text-sm text-ink-soft">
          当前班级：<strong className="text-brand-600">{teacherClass}</strong>
          <span className="ml-2 text-ink-muted">（本班共 {students.length} 位同学）</span>
        </p>
      )}

      {locked && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-brand-100 bg-gray-50/90 px-4 py-2.5">
          <p className="text-sm text-ink-muted">本周已提交喂养，勾选为只读展示（灰色）</p>
          <button
            type="button"
            onClick={() => setLocked(false)}
            className="rounded-xl bg-white px-4 py-1.5 text-sm font-bold text-brand-600 shadow-sm ring-1 ring-brand-200 hover:bg-brand-50"
          >
            编辑
          </button>
        </div>
      )}

      <div className="overflow-x-auto rounded-2xl border border-brand-100 bg-white/80 backdrop-blur-sm">
        <table className="w-full min-w-[580px] text-left text-sm">
          <thead>
            <tr className="border-b border-brand-100 bg-brand-50/80 text-ink">
              <th className="sticky left-0 bg-brand-50/95 px-3 py-3 font-bold">姓名</th>
              {BEHAVIOR_ITEMS.map((item) => (
                <th key={item.key} className="px-2 py-3 text-center font-bold">
                  {item.label.slice(0, 4)}
                </th>
              ))}
              <th className="px-2 py-3 text-center font-bold">进步</th>
              <th className="px-3 py-3 text-right font-bold">预计</th>
            </tr>
          </thead>
          <tbody>
            {students.map((student) => {
              const behavior = getBehavior(student.id);
              const preview = calcWeeklyFood(behavior);
              const rowHasCheck = Object.values(behavior).some(Boolean);
              return (
                <tr
                  key={student.id}
                  className={`border-b border-brand-50 ${
                    locked && rowHasCheck ? 'bg-gray-50/80' : 'hover:bg-brand-50/40'
                  }`}
                >
                  <td
                    className={`sticky left-0 px-3 py-2 font-medium ${
                      locked && rowHasCheck ? 'bg-gray-50/95 text-ink-muted' : 'bg-white/90 text-ink'
                    }`}
                  >
                    {student.name}
                  </td>
                  {BEHAVIOR_ITEMS.map((item) => (
                    <td key={item.key} className="px-2 py-2 text-center">
                      <label
                        className={`inline-flex rounded-lg p-1 ${
                          locked && behavior[item.key]
                            ? 'bg-gray-200/80'
                            : behavior[item.key]
                              ? 'bg-brand-100/80'
                              : ''
                        } ${locked ? 'cursor-default' : 'cursor-pointer'}`}
                      >
                        <input
                          type="checkbox"
                          checked={behavior[item.key]}
                          disabled={locked}
                          onChange={() => toggle(student.id, item.key)}
                          className={`h-5 w-5 rounded ${
                            locked ? 'cursor-default accent-gray-400 opacity-70' : 'accent-brand-500'
                          }`}
                        />
                      </label>
                    </td>
                  ))}
                  <td className="px-2 py-2 text-center">
                    <label
                      className={`inline-flex rounded-lg p-1 ${
                        locked && behavior.examProgress
                          ? 'bg-gray-200/80'
                          : behavior.examProgress
                            ? 'bg-green-100/80'
                            : ''
                      } ${locked ? 'cursor-default' : 'cursor-pointer'}`}
                    >
                      <input
                        type="checkbox"
                        checked={behavior.examProgress}
                        disabled={locked}
                        onChange={() => toggle(student.id, 'examProgress')}
                        className={`h-5 w-5 rounded ${
                          locked ? 'cursor-default accent-gray-400 opacity-70' : 'accent-green-600'
                        }`}
                      />
                    </label>
                  </td>
                  <td
                    className={`px-3 py-2 text-right font-bold ${
                      locked ? 'text-ink-muted' : 'text-brand-500'
                    }`}
                  >
                    {preview} 份
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-muted">
          {locked
            ? '点击「编辑」可修改勾选后重新提交'
            : '每项 +1，有勾选额外 +1 基础陪伴粮'}
        </p>
        {!locked && (
          <button
            type="button"
            onClick={handleSubmitAll}
            disabled={!hasAnyChecked}
            className="rounded-2xl bg-gradient-to-r from-brand-400 to-brand-500 px-6 py-3 font-bold text-white shadow-lg shadow-brand-500/30 hover:scale-105 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100"
          >
            提交本周喂养
          </button>
        )}
      </div>
    </div>
  );
}
