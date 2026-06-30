import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Student } from '../../types';
import {
  computeWeeklyHonors,
  getHonorsForWeek,
  getMaxWeeklyFoodInClass,
  type WeekState,
} from '../../utils/weekTracker';
import { getWeeklyFoodForWeek } from '../../utils/petLogic';
import StudentWeekLineChart from './StudentWeekLineChart';
import WeeklyHonorBoard from './WeeklyHonorBoard';



interface WeeklyGloryHistoryModalProps {

  open: boolean;

  onClose: () => void;

  students: Student[];

  weekState: WeekState;

}



export default function WeeklyGloryHistoryModal({

  open,

  onClose,

  students,

  weekState,

}: WeeklyGloryHistoryModalProps) {

  const { currentWeek, starHistory } = weekState;

  const [viewWeek, setViewWeek] = useState(currentWeek);

  const [expandedId, setExpandedId] = useState<string | null>(null);



  useEffect(() => {

    if (open) setViewWeek(currentWeek);

  }, [open, currentWeek]);



  const honorsForWeek = useMemo(() => {

    const saved = getHonorsForWeek(starHistory, viewWeek);

    if (saved) return saved.honors;

    return computeWeeklyHonors(students, viewWeek, currentWeek).honors;

  }, [starHistory, viewWeek, students, currentWeek]);



  const maxFood = useMemo(

    () => Math.max(1, getMaxWeeklyFoodInClass(students, viewWeek, currentWeek)),

    [students, viewWeek, currentWeek]

  );



  useEffect(() => {
    if (!open) return;
    const html = document.documentElement;
    const body = document.body;
    const prevHtmlOverflow = html.style.overflow;
    const prevBodyOverflow = body.style.overflow;
    html.style.overflow = 'hidden';
    body.style.overflow = 'hidden';
    return () => {
      html.style.overflow = prevHtmlOverflow;
      body.style.overflow = prevBodyOverflow;
    };
  }, [open]);

  if (!open) return null;

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-ink/25 backdrop-blur-sm" onClick={onClose} />
      <div className="relative max-h-[min(90vh,calc(100dvh-2rem))] w-full max-w-lg overflow-y-auto rounded-3xl border border-white/70 bg-white/95 p-6 shadow-2xl">

        <div className="mb-4 flex items-start justify-between gap-3">

          <div>

            <h3 className="text-xl font-bold text-ink">周记录 · 荣耀小伙伴</h3>

            <p className="mt-1 text-sm text-ink-muted">成长 / 进步 / 坚持 / 荣誉，并列均会上榜</p>

          </div>

          <button

            type="button"

            onClick={onClose}

            className="rounded-full bg-brand-50 px-3 py-1 text-sm text-brand-600"

          >

            关闭

          </button>

        </div>



        <div className="mb-4">

          <div className="mb-2 flex items-center justify-between text-sm">

            <span className="font-semibold text-brand-600">第 {viewWeek} 周</span>

            <span className="text-ink-muted">本学期第 {currentWeek} 周</span>

          </div>

          <input

            type="range"

            min={1}

            max={currentWeek}

            value={viewWeek}

            onChange={(e) => {

              setViewWeek(Number(e.target.value));

              setExpandedId(null);

            }}

            className="h-2 w-full cursor-pointer accent-brand-500"

          />

          <div className="mt-1 flex justify-between text-xs text-ink-muted">

            <span>第 1 周</span>

            <span>第 {currentWeek} 周</span>

          </div>

        </div>



        <div className="mb-5">

          <WeeklyHonorBoard honors={honorsForWeek} showRewards />

        </div>



        <div className="space-y-3">

          <p className="text-sm font-bold text-ink">全班表现</p>

          {[...students]

            .sort(

              (a, b) =>

                getWeeklyFoodForWeek(b.pet, viewWeek, currentWeek) -
                getWeeklyFoodForWeek(a.pet, viewWeek, currentWeek)

            )

            .map((student) => {

              const food = getWeeklyFoodForWeek(student.pet, viewWeek, currentWeek);

              const pct = Math.round((food / maxFood) * 100);

              const expanded = expandedId === student.id;

              return (

                <div key={student.id} className="rounded-xl bg-brand-50/50 p-3">

                  <button

                    type="button"

                    className="w-full text-left"

                    onClick={() => setExpandedId(expanded ? null : student.id)}

                  >

                    <div className="mb-1 flex items-center justify-between text-sm">

                      <span className="font-semibold text-ink">{student.name}</span>

                      <span className="text-brand-600">{food} 份</span>

                    </div>

                    <div className="h-2 overflow-hidden rounded-full bg-white/80">

                      <div

                        className="h-full rounded-full bg-gradient-to-r from-brand-400 to-brand-500 transition-all"

                        style={{ width: `${pct}%` }}

                      />

                    </div>

                    <p className="mt-1 text-xs text-ink-muted">

                      {expanded ? '收起折线图 ▴' : '点击查看折线图 ▾'}

                    </p>

                  </button>

                  {expanded && (

                    <div className="mt-3">

                      <StudentWeekLineChart

                        student={student}

                        currentWeek={currentWeek}

                      />

                    </div>

                  )}

                </div>

              );

            })}

        </div>

      </div>
    </div>,
    document.body
  );
}


