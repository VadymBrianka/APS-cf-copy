'use client';

import type { BatchDetail } from '@farm/types';

export function BatchOverviewTab({ batch }: { batch: BatchDetail }) {
  const daysElapsed = Math.max(
    1,
    Math.floor(
      (Date.now() - new Date(batch.startDate).getTime()) / (1000 * 60 * 60 * 24),
    ),
  );

  const incomingMovements = batch.movements.filter(
    (m) => m.targetBatchId === batch.id,
  );
  const outgoingMovements = batch.movements.filter(
    (m) => m.sourceBatchId === batch.id,
  );

  const receivedCount =
    batch.initialCount +
    incomingMovements.reduce((s, m) => s + m.count, 0);
  const receivedTotalKg = Number(
    (
      batch.initialCount * batch.avgStartWeightKg +
      incomingMovements.reduce((s, m) => s + (m.totalWeightKg ?? 0), 0)
    ).toFixed(1),
  );
  const receivedAvgKg =
    receivedCount > 0
      ? Number((receivedTotalKg / receivedCount).toFixed(1))
      : 0;

  const salesCount = batch.sales.reduce((s, x) => s + x.count, 0);
  const salesKg = batch.sales.reduce((s, x) => s + x.totalWeightKg, 0);
  const outgoingCount =
    salesCount + outgoingMovements.reduce((s, m) => s + m.count, 0);
  const outgoingKg = Number(
    (
      salesKg +
      outgoingMovements.reduce((s, m) => s + (m.totalWeightKg ?? 0), 0)
    ).toFixed(1),
  );
  const outgoingAvgKg =
    outgoingCount > 0 ? Number((outgoingKg / outgoingCount).toFixed(1)) : 0;

  const currentTotalKg = Number(
    (batch.currentCount * batch.currentAvgWeightKg).toFixed(1),
  );
  const totalGainKg = Number(
    (
      Math.max(0, batch.currentAvgWeightKg - batch.avgStartWeightKg) *
      batch.currentCount
    ).toFixed(1),
  );
  const dailyFeedKg = Number(
    (batch.totalFeedConsumedKg / daysElapsed).toFixed(1),
  );
  const totalEnergyMj = Number(
    batch.feeds
      .reduce((s, f) => s + (f.energyMj ?? 0), 0)
      .toFixed(1),
  );

  const fmtDate = (iso?: string | null) =>
    iso ? new Date(iso).toLocaleDateString('uk-UA') : '—';

  const kpis = [
    { label: 'Кількість [№]', val: batch.currentCount.toLocaleString('uk-UA') },
    { label: 'Сер. вага [кг]', val: batch.currentAvgWeightKg.toFixed(1) },
    { label: 'Конверсія корму', val: batch.fcr.toFixed(2) },
    { label: 'Відсоток смертності [%]', val: batch.mortalityRate.toFixed(2) },
    { label: 'Добовий приріст [g]', val: Math.round(batch.adgGrams).toLocaleString('uk-UA') },
    { label: 'Загальний приріст [кг]', val: totalGainKg.toLocaleString('uk-UA') },
    { label: 'Днів у партії [days]', val: String(daysElapsed) },
    {
      label: 'Макс. вік падежу [дні]',
      val: String(
        Math.max(0, ...batch.mortalities.map((m) => m.ageDays ?? 0)) || '—',
      ),
    },
  ];

  return (
    <div className="space-y-5">
      {/* Top 8 KPI Cards */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-8">
        {kpis.map((k) => (
          <div
            key={k.label}
            className="rounded-lg border border-slate-200 bg-white p-3"
          >
            <p className="text-[11px] text-slate-500">{k.label}</p>
            <p className="mt-2 text-lg font-bold text-slate-900">{k.val}</p>
          </div>
        ))}
      </div>

      {/* Batch dates & Movement dates */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-lg border border-slate-200 bg-white">
          <div className="border-b border-slate-200 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700">
            Дати партії
          </div>
          <div className="divide-y divide-slate-100 text-xs">
            <div className="flex justify-between px-4 py-2">
              <span className="text-slate-600">Дата початку партії</span>
              <span className="font-semibold">{fmtDate(batch.startDate)}</span>
            </div>
            <div className="flex justify-between px-4 py-2">
              <span className="text-slate-600">Очікуване завершення</span>
              <span className="font-semibold">
                {fmtDate(batch.expectedEndDate)}
              </span>
            </div>
            <div className="flex justify-between px-4 py-2">
              <span className="text-slate-600">Тривалість партії (днів)</span>
              <span className="font-semibold">{daysElapsed}</span>
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white">
          <div className="border-b border-slate-200 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700">
            Дати переміщення свиней
          </div>
          <div className="divide-y divide-slate-100 text-xs">
            <div className="flex justify-between px-4 py-2">
              <span className="text-slate-600">Перше надходження</span>
              <span className="font-semibold">{fmtDate(batch.startDate)}</span>
            </div>
            <div className="flex justify-between px-4 py-2">
              <span className="text-slate-600">Останнє вибуття / продаж</span>
              <span className="font-semibold">
                {fmtDate(
                  batch.sales[0]?.saleDate ??
                    outgoingMovements[0]?.movementDate ??
                    null,
                )}
              </span>
            </div>
            <div className="flex justify-between px-4 py-2">
              <span className="text-slate-600">Цільова вага</span>
              <span className="font-semibold">{batch.targetWeightKg} кг</span>
            </div>
          </div>
        </div>
      </div>

      {/* Incoming / Outgoing Pig Flow Table */}
      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 font-bold text-slate-700">
            <tr>
              <th className="px-4 py-2.5">Надходження/вибуття свиней</th>
              <th className="px-4 py-2.5 text-right">Кількість [№]</th>
              <th className="px-4 py-2.5 text-right">Всього [кг]</th>
              <th className="px-4 py-2.5 text-right">Середнє [кг]</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            <tr className="bg-emerald-50 font-bold text-emerald-900">
              <td className="px-4 py-2.5">Статус (Поточне поголівʼя)</td>
              <td className="px-4 py-2.5 text-right">{batch.currentCount}</td>
              <td className="px-4 py-2.5 text-right">{currentTotalKg}</td>
              <td className="px-4 py-2.5 text-right">
                {batch.currentAvgWeightKg.toFixed(1)}
              </td>
            </tr>
            <tr>
              <td className="px-4 py-2.5">
                Прийняті свині, доставлені в партію
              </td>
              <td className="px-4 py-2.5 text-right">{receivedCount}</td>
              <td className="px-4 py-2.5 text-right">{receivedTotalKg}</td>
              <td className="px-4 py-2.5 text-right">{receivedAvgKg}</td>
            </tr>
            <tr>
              <td className="px-4 py-2.5">Всього свиней вибуло з партії</td>
              <td className="px-4 py-2.5 text-right">{outgoingCount}</td>
              <td className="px-4 py-2.5 text-right">{outgoingKg}</td>
              <td className="px-4 py-2.5 text-right">{outgoingAvgKg}</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Mortality, Feed Metrics, Batch Indicators */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-4">
          <div className="rounded-lg border border-slate-200 bg-white">
            <div className="flex justify-between border-b border-slate-200 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700">
              <span>Огляд смертності</span>
              <span>Heads</span>
            </div>
            <div className="flex justify-between px-4 py-2.5 text-xs">
              <span>Загальний падіж</span>
              <span className="font-bold text-red-600">
                {batch.mortalityCount}
              </span>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white">
            <div className="grid grid-cols-3 border-b border-slate-200 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700">
              <span>Feed metrics</span>
              <span className="text-right">Вага [кг]</span>
              <span className="text-right">Енергія [МДж]</span>
            </div>
            <div className="divide-y divide-slate-100 text-xs">
              <div className="grid grid-cols-3 px-4 py-2">
                <span>Загальне споживання корму</span>
                <span className="text-right font-semibold">
                  {batch.totalFeedConsumedKg}
                </span>
                <span className="text-right font-semibold">{totalEnergyMj}</span>
              </div>
              <div className="grid grid-cols-3 px-4 py-2">
                <span>Конверсія корму (FCR)</span>
                <span className="text-right font-semibold">
                  {batch.fcr.toFixed(2)}
                </span>
                <span className="text-right font-semibold">—</span>
              </div>
              <div className="grid grid-cols-3 px-4 py-2">
                <span>Щоденне використання корму</span>
                <span className="text-right font-semibold">{dailyFeedKg}</span>
                <span className="text-right font-semibold">—</span>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white">
          <div className="flex justify-between border-b border-slate-200 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700">
            <span>Показники партії</span>
            <span>Одиниця</span>
          </div>
          <div className="divide-y divide-slate-100 text-xs">
            <div className="flex justify-between px-4 py-2">
              <span>Кількість [№]</span>
              <span className="font-semibold">{batch.currentCount}</span>
            </div>
            <div className="flex justify-between px-4 py-2">
              <span>Сер. вага</span>
              <span className="font-semibold">
                {batch.currentAvgWeightKg.toFixed(1)} кг
              </span>
            </div>
            <div className="flex justify-between px-4 py-2">
              <span>Відсоток смертності</span>
              <span className="font-semibold">
                {batch.mortalityRate.toFixed(2)}%
              </span>
            </div>
            <div className="flex justify-between px-4 py-2">
              <span>Добовий приріст</span>
              <span className="font-semibold">{batch.adgGrams} g</span>
            </div>
            <div className="flex justify-between px-4 py-2">
              <span>Загальний приріст</span>
              <span className="font-semibold">{totalGainKg} кг</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
