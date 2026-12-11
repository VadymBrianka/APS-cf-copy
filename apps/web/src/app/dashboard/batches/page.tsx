'use client';

import Link from 'next/link';
import { useSelector } from 'react-redux';
import { useGetBatchesQuery, type RootState } from '@farm/store';
import {
  STAGE_LABELS,
  STATUS_LABELS,
  formatAdgGrams,
  formatFcr,
  formatPercent,
  formatWeightKg,
} from '@farm/ui';
import { DashboardShell } from '@/components/DashboardShell';

export default function BatchesListPage() {
  const { selectedHoldingId, selectedFarmId } = useSelector(
    (s: RootState) => s.auth,
  );
  const { data: batches, isLoading } = useGetBatchesQuery({
    holdingId: selectedHoldingId ?? undefined,
    farmId: selectedFarmId ?? undefined,
  });

  return (
    <DashboardShell>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Партії</h1>
          <p className="text-sm text-slate-500">
            Усі партії вибраної ферми або холдингу
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/dashboard/nursery"
            className="rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white"
          >
            + Дорощування
          </Link>
          <Link
            href="/dashboard/finishing"
            className="rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white"
          >
            + Відгодівля
          </Link>
        </div>
      </div>

      {isLoading ? (
        <p className="text-sm text-slate-500">Завантаження...</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Партія</th>
                <th className="px-4 py-3">Ферма</th>
                <th className="px-4 py-3">Тип / Статус</th>
                <th className="px-4 py-3">Кількість</th>
                <th className="px-4 py-3">Сер. вага</th>
                <th className="px-4 py-3">ADG</th>
                <th className="px-4 py-3">FCR</th>
                <th className="px-4 py-3">Падіж</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {batches?.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <Link
                      href={`/dashboard/batches/${b.id}`}
                      className="font-bold text-emerald-700 hover:underline"
                    >
                      {b.code}
                    </Link>
                    <p className="text-xs text-slate-500">{b.name}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {b.farmName ?? b.barnName ?? '—'}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <span
                      className={`mr-1 rounded-full px-2 py-0.5 font-semibold ${
                        b.stage === 'NURSERY'
                          ? 'bg-sky-100 text-sky-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {STAGE_LABELS[b.stage]}
                    </span>
                    <span className="text-slate-500">
                      {STATUS_LABELS[b.status]}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-semibold">{b.currentCount}</td>
                  <td className="px-4 py-3">
                    {formatWeightKg(b.currentAvgWeightKg)}
                  </td>
                  <td className="px-4 py-3 text-emerald-700">
                    {formatAdgGrams(b.adgGrams)}
                  </td>
                  <td className="px-4 py-3">{formatFcr(b.fcr)}</td>
                  <td className="px-4 py-3">{formatPercent(b.mortalityRate)}</td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/dashboard/batches/${b.id}`}
                      className="rounded bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-200"
                    >
                      Відкрити →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </DashboardShell>
  );
}
