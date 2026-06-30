import { useMemo } from 'react';
import type { Student } from '../../types';
import { getStudentWeeklyTrend } from '../../utils/weekTracker';

interface StudentWeekLineChartProps {
  student: Student;
  currentWeek: number;
  width?: number;
  height?: number;
}

export default function StudentWeekLineChart({
  student,
  currentWeek,
  width = 280,
  height = 120,
}: StudentWeekLineChartProps) {
  const trend = useMemo(
    () => getStudentWeeklyTrend(student, currentWeek),
    [student, currentWeek]
  );
  const maxFood = Math.max(12, ...trend.map((t) => t.food));
  const padX = 28;
  const padY = 16;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const points = trend.map((t, i) => {
    const x = padX + (trend.length <= 1 ? innerW / 2 : (i / (trend.length - 1)) * innerW);
    const y = padY + innerH - (t.food / maxFood) * innerH;
    return { x, y, ...t };
  });

  const polyline = points.map((p) => `${p.x},${p.y}`).join(' ');

  return (
    <div className="rounded-2xl bg-white/80 p-3 ring-1 ring-brand-100/60">
      <p className="mb-2 text-sm font-bold text-ink">{student.name} · 每周成长粮走势</p>
      <svg width={width} height={height} className="mx-auto overflow-visible">
        {[0, 0.5, 1].map((ratio) => {
          const y = padY + innerH * (1 - ratio);
          return (
            <line
              key={ratio}
              x1={padX}
              x2={width - padX}
              y1={y}
              y2={y}
              stroke="#FFEAD6"
              strokeWidth="1"
            />
          );
        })}
        {points.length > 1 && (
          <polyline
            fill="none"
            stroke="#FF7020"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={polyline}
          />
        )}
        {points.map((p) => (
          <g key={p.week}>
            <circle cx={p.x} cy={p.y} r={4} fill="#FF7020" stroke="white" strokeWidth="2" />
            <text x={p.x} y={height - 2} textAnchor="middle" className="fill-ink-muted text-[10px]">
              W{p.week}
            </text>
            <text x={p.x} y={p.y - 8} textAnchor="middle" className="fill-brand-600 text-[10px] font-bold">
              {p.food}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
