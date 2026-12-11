'use client';

import Link from 'next/link';
import { useSelector } from 'react-redux';
import {
  useGetBatchesQuery,
  useGetDashboardKpiQuery,
  type RootState,
} from '@farm/store';
import {
  STAGE_LABELS,
  formatAdgGrams,
  formatFcr,
  formatPercent,
  formatWeightKg,
} from '@farm/ui';
import { DashboardShell } from '@/components/DashboardShell';

export default function DashboardPage() {
  const { selectedHoldingId, selectedFarmId } = useSelector(
    (s: RootState) => s.auth,
  );
  const scopeParams = {
    holdingId: selectedHoldingId ?? undefined,
    farmId: selectedFarmId ?? undefined,
  };
  const { data: kpi, isLoading: kpiLoading } = useGetDashboardKpiQuery(scopeParams);
  const { data: batches } = useGetBatchesQuery(scopeParams);

  return (
    <DashboardShell>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Аналітика господарства
          </h1>
          <p className="text-sm text-slate-500">
            Оперативні показники дорощування та відгодівлі
          </p>
        </div>
        <div className="flex gap-3">
          <Link
            href="/dashboard/nursery"
            className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700"
          >
            + Партія дорощування
          </Link>
          <Link
            href="/dashboard/finishing"
            className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700"
          >
            Відгодівля
          </Link>
        </div>
      </div>

      {kpiLoading ? (
        <div className="grid gap-4 md:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : kpi ? (
        <div className="grid gap-4 md:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-medium uppercase text-slate-500">
              Загальне поголівʼя
            </p>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {kpi.totalHeadcount} гол.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Дорощ.: {kpi.nurseryHeadcount} • Відгод.: {kpi.finishingHeadcount}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-medium uppercase text-slate-500">
              ADG (Середньодобовий приріст)
            </p>
            <p className="mt-2 text-2xl font-bold text-emerald-700">
              {formatAdgGrams(kpi.avgAdgFinishingGrams)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Дорощування: {formatAdgGrams(kpi.avgAdgNurseryGrams)}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-medium uppercase text-slate-500">
              FCR (Конверсія корму)
            </p>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {formatFcr(kpi.avgFcrFinishing)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Дорощування: {formatFcr(kpi.avgFcrNursery)}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-medium uppercase text-slate-500">
              Падіж / Каренція
            </p>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {formatPercent(kpi.overallMortalityRate)}
            </p>
            <p className="mt-1 text-xs text-amber-600">
              Активних каренцій: {kpi.activeWithdrawalAlerts}
            </p>
          </div>
        </div>
      ) : null}

      <div className="mt-8 rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="text-base font-bold text-slate-900">Активні партії</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Код / Назва</th>
                <th className="px-5 py-3">Етап</th>
                <th className="px-5 py-3">Поголівʼя</th>
                <th className="px-5 py-3">Середня вага</th>
                <th className="px-5 py-3">ADG</th>
                <th className="px-5 py-3">FCR</th>
                <th className="px-5 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {batches?.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50">
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-slate-900">{b.code}</p>
                    <p className="text-xs text-slate-500">{b.name}</p>
                  </td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        b.stage === 'NURSERY'
                          ? 'bg-sky-100 text-sky-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {STAGE_LABELS[b.stage]}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 font-medium">{b.currentCount} гол.</td>
                  <td className="px-5 py-3.5">
                    {formatWeightKg(b.currentAvgWeightKg)} / {b.targetWeightKg} кг
                  </td>
                  <td className="px-5 py-3.5 text-emerald-700">
                    {formatAdgGrams(b.adgGrams)}
                  </td>
                  <td className="px-5 py-3.5">{formatFcr(b.fcr)}</td>
                  <td className="px-5 py-3.5 text-right">
                    <Link
                      href={`/dashboard/batches/${b.id}`}
                      className="font-semibold text-emerald-700 hover:underline"
                    >
                      Відкрити →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardShell>
  );
}
