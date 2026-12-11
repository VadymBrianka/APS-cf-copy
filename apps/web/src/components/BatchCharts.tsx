'use client';

import type { BatchDetail } from '@farm/types';

interface Point {
  label: string;
  value: number;
}

function SimpleSvgChart({
  title,
  unit,
  color,
  points,
}: {
  title: string;
  unit: string;
  color: string;
  points: Point[];
}) {
  if (points.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
        {title}: недостатньо даних для побудови графіка.
      </div>
    );
  }

  const width = 560;
  const height = 220;
  const padX = 44;
  const padY = 28;
  const values = points.map((p) => p.value);
  const minV = Math.min(...values);
  const maxV = Math.max(...values);
  const span = maxV - minV || 1;

  const coords = points.map((p, idx) => {
    const x =
      points.length === 1
        ? width / 2
        : padX + (idx / (points.length - 1)) * (width - padX * 2);
    const y =
      height - padY - ((p.value - minV) / span) * (height - padY * 2);
    return { x, y, ...p };
  });

  const polyline = coords.map((c) => `${c.x},${c.y}`).join(' ');

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-bold text-slate-900">{title}</h3>
        <span className="text-xs text-slate-500">Одиниця: {unit}</span>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full overflow-visible">
        <line
          x1={padX}
          y1={height - padY}
          x2={width - padX}
          y2={height - padY}
          stroke="#cbd5e1"
        />
        <line x1={padX} y1={padY} x2={padX} y2={height - padY} stroke="#cbd5e1" />
        <polyline
          fill="none"
          stroke={color}
          strokeWidth="3"
          points={polyline}
        />
        {coords.map((c, i) => (
          <g key={i}>
            <circle cx={c.x} cy={c.y} r="4.5" fill={color} />
            <text
              x={c.x}
              y={c.y - 10}
              textAnchor="middle"
              fontSize="10"
              fill="#334155"
              fontWeight="600"
            >
              {c.value}
            </text>
            <text
              x={c.x}
              y={height - 8}
              textAnchor="middle"
              fontSize="9"
              fill="#64748b"
            >
              {c.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

export function BatchCharts({ batch }: { batch: BatchDetail }) {
  const fmtDate = (iso: string) =>
    new Date(iso).toLocaleDateString('uk-UA', {
      day: '2-digit',
      month: '2-digit',
    });

  const weightPoints: Point[] = [
    { label: fmtDate(batch.startDate), value: batch.avgStartWeightKg },
    ...[...batch.weights]
      .sort(
        (a, b) =>
          new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime(),
      )
      .map((w) => ({
        label: fmtDate(w.recordedAt),
        value: Number(w.avgWeightKg.toFixed(1)),
      })),
  ];

  // Build headcount timeline from start + events
  const events: Array<{ time: number; delta: number }> = [
    ...batch.mortalities.map((m) => ({
      time: new Date(m.recordedAt).getTime(),
      delta: -m.count,
    })),
    ...batch.sales.map((s) => ({
      time: new Date(s.saleDate).getTime(),
      delta: -s.count,
    })),
    ...batch.movements.map((mv) => ({
      time: new Date(mv.movementDate).getTime(),
      delta: mv.targetBatchId === batch.id ? mv.count : -mv.count,
    })),
  ].sort((a, b) => a.time - b.time);

  let running = batch.initialCount;
  const headPoints: Point[] = [
    { label: fmtDate(batch.startDate), value: running },
  ];
  for (const ev of events) {
    running = Math.max(0, running + ev.delta);
    headPoints.push({
      label: fmtDate(new Date(ev.time).toISOString()),
      value: running,
    });
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <SimpleSvgChart
        title="Динаміка приросту ваги тварин"
        unit="кг"
        color="#15803d"
        points={weightPoints}
      />
      <SimpleSvgChart
        title="Динаміка кількості тварин у партії"
        unit="голів"
        color="#0284c7"
        points={headPoints}
      />
    </div>
  );
}
