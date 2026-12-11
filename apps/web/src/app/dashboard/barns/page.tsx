'use client';

import { useGetBarnsQuery } from '@farm/store';
import { DashboardShell } from '@/components/DashboardShell';

export default function BarnsPage() {
  const { data: barns, isLoading } = useGetBarnsQuery();

  return (
    <DashboardShell>
      <h1 className="text-2xl font-bold text-slate-900">Корпуси та секції (QR)</h1>
      <p className="mt-1 text-sm text-slate-500">
        Заповнюваність приміщень та QR-коди для мобільного сканера
      </p>

      {isLoading ? (
        <p className="mt-6 text-sm text-slate-500">Завантаження...</p>
      ) : (
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          {barns?.map((barn) => (
            <div
              key={barn.id}
              className="rounded-xl border border-slate-200 bg-white p-6"
            >
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold text-slate-500">
                    {barn.code} • {barn.type}
                  </span>
                  <h2 className="text-lg font-bold text-slate-900">{barn.name}</h2>
                </div>
                <span className="rounded-lg bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
                  {barn.occupiedCount} / {barn.capacity} гол.
                </span>
              </div>
              <div className="mt-4 space-y-2">
                {barn.pens.map((pen) => (
                  <div
                    key={pen.id}
                    className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs"
                  >
                    <span className="font-semibold text-slate-800">
                      Секція {pen.code}
                    </span>
                    <span className="font-mono text-slate-500">{pen.qrCode}</span>
                    <span className="font-medium text-slate-700">
                      {pen.currentCount}/{pen.capacity}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
