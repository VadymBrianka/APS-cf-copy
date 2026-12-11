'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  useChangeBatchStageMutation,
  useCreateBatchMovementMutation,
  useDeleteBatchMovementMutation,
  useDeleteFeedMutation,
  useDeleteMortalityMutation,
  useDeleteSaleMutation,
  useDeleteWeightMutation,
  useGetBatchDetailQuery,
  useGetBatchesQuery,
  useGetDictionariesQuery,
  useGetFarmUnitsQuery,
  useRecordFeedMutation,
  useRecordMortalityMutation,
  useRecordSaleMutation,
  useRecordWeightMutation,
  useUpdateBatchMovementMutation,
  useUpdateFeedMutation,
  useUpdateMortalityMutation,
  useUpdateSaleMutation,
  useUpdateWeightMutation,
} from '@farm/store';
import type {
  BatchMovement,
  FeedRecord,
  MortalityRecord,
  SaleRecord,
  WeightRecord,
} from '@farm/types';
import { STAGE_LABELS, STATUS_LABELS } from '@farm/ui';
import { AuditBadge } from '@/components/AuditBadge';
import { BatchCharts } from '@/components/BatchCharts';
import { BatchOverviewTab } from '@/components/BatchOverviewTab';
import { DashboardShell } from '@/components/DashboardShell';

type TabKey =
  | 'chart'
  | 'overview'
  | 'ledger'
  | 'movements'
  | 'sales'
  | 'mortality'
  | 'weighing'
  | 'feed';

const TABS: Array<{ id: TabKey; label: string }> = [
  { id: 'chart', label: 'Діаграма' },
  { id: 'overview', label: 'Огляд' },
  { id: 'ledger', label: 'Рухи' },
  { id: 'movements', label: 'Переміщення' },
  { id: 'sales', label: 'Продаж' },
  { id: 'mortality', label: 'Смерть' },
  { id: 'weighing', label: 'Зважування' },
  { id: 'feed', label: 'Використання корму' },
];

export default function BatchDetailPage() {
  const params = useParams<{ id: string }>();
  const batchId = params.id;

  const { data: batch, isLoading } = useGetBatchDetailQuery(batchId);
  const { data: allBatches } = useGetBatchesQuery();
  const { data: units } = useGetFarmUnitsQuery(
    batch?.farmId ? { farmId: batch.farmId } : undefined,
  );
  const { data: mortalityTypes } = useGetDictionariesQuery({
    type: 'MORTALITY_TYPE',
  });
  const { data: mortalityCauses } = useGetDictionariesQuery({
    type: 'MORTALITY_CAUSE',
  });

  const [changeStage] = useChangeBatchStageMutation();
  const [createMovement] = useCreateBatchMovementMutation();
  const [updateMovement] = useUpdateBatchMovementMutation();
  const [deleteMovement] = useDeleteBatchMovementMutation();

  const [recordSale] = useRecordSaleMutation();
  const [updateSale] = useUpdateSaleMutation();
  const [deleteSale] = useDeleteSaleMutation();

  const [recordMortality] = useRecordMortalityMutation();
  const [updateMortality] = useUpdateMortalityMutation();
  const [deleteMortality] = useDeleteMortalityMutation();

  const [recordWeight] = useRecordWeightMutation();
  const [updateWeight] = useUpdateWeightMutation();
  const [deleteWeight] = useDeleteWeightMutation();

  const [recordFeed] = useRecordFeedMutation();
  const [updateFeed] = useUpdateFeedMutation();
  const [deleteFeed] = useDeleteFeedMutation();

  const [tab, setTab] = useState<TabKey>('overview');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  // Movement form
  const [mvDirection, setMvDirection] = useState<'OUT' | 'IN'>('OUT');
  const [mvOtherBatchId, setMvOtherBatchId] = useState('');
  const [mvCount, setMvCount] = useState('10');
  const [mvTotalKg, setMvTotalKg] = useState('');
  const [mvDate, setMvDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [mvNotes, setMvNotes] = useState('');
  const [editMv, setEditMv] = useState<BatchMovement | null>(null);

  // Sale form
  const [saleCount, setSaleCount] = useState('20');
  const [saleTotalKg, setSaleTotalKg] = useState('2200');
  const [salePrice, setSalePrice] = useState('68');
  const [saleBuyer, setSaleBuyer] = useState('');
  const [saleDate, setSaleDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [editSale, setEditSale] = useState<SaleRecord | null>(null);

  // Mortality form
  const [mCount, setMCount] = useState('1');
  const [mDate, setMDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [mUnitId, setMUnitId] = useState('');
  const [mTypeName, setMTypeName] = useState('');
  const [mCauseName, setMCauseName] = useState('');
  const [mAgeDays, setMAgeDays] = useState('90');
  const [mTotalKg, setMTotalKg] = useState('');
  const [mAvgKg, setMAvgKg] = useState('');
  const [editMort, setEditMort] = useState<MortalityRecord | null>(null);

  // Weight form
  const [wSampleCount, setWSampleCount] = useState('30');
  const [wTotalKg, setWTotalKg] = useState('');
  const [wAvgKg, setWAvgKg] = useState('');
  const [wDate, setWDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [editW, setEditW] = useState<WeightRecord | null>(null);

  // Feed form
  const [fType, setFType] = useState('Фінішер КК-58');
  const [fQty, setFQty] = useState('500');
  const [fCost, setFCost] = useState('13.5');
  const [fEnergy, setFEnergy] = useState('6500');
  const [fDate, setFDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [editF, setEditF] = useState<FeedRecord | null>(null);

  if (isLoading || !batch) {
    return (
      <DashboardShell>
        <p className="text-sm text-slate-500">Завантаження картки партії...</p>
      </DashboardShell>
    );
  }

  const otherBatches = (allBatches ?? []).filter((b) => b.id !== batch.id);

  function notify(msg: string) {
    setErr(null);
    setFeedback(msg);
  }

  function fail(e: unknown) {
    setFeedback(null);
    setErr((e as { data?: { error?: string } })?.data?.error ?? 'Помилка операції');
  }

  async function handleCreateMovement(e: React.FormEvent) {
    e.preventDefault();
    const otherId = mvOtherBatchId || otherBatches[0]?.id;
    if (!otherId || !batch) return;
    const cnt = Number(mvCount);
    const totalW = mvTotalKg ? Number(mvTotalKg) : undefined;
    try {
      await createMovement({
        sourceBatchId: mvDirection === 'OUT' ? batch.id : otherId,
        targetBatchId: mvDirection === 'OUT' ? otherId : batch.id,
        count: cnt,
        totalWeightKg: totalW,
        avgWeightKg: totalW && cnt > 0 ? Number((totalW / cnt).toFixed(2)) : undefined,
        movementDate: mvDate,
        notes: mvNotes || undefined,
      }).unwrap();
      setMvNotes('');
      notify('Переміщення виконано та синхронізовано між партіями');
    } catch (e) {
      fail(e);
    }
  }

  async function handleCreateSale(e: React.FormEvent) {
    e.preventDefault();
    const cnt = Number(saleCount);
    const totalKg = Number(saleTotalKg);
    try {
      await recordSale({
        batchId,
        data: {
          count: cnt,
          totalWeightKg: totalKg,
          avgWeightKg: cnt > 0 ? Number((totalKg / cnt).toFixed(2)) : 0,
          pricePerKg: salePrice ? Number(salePrice) : null,
          buyerName: saleBuyer || null,
          saleDate,
        },
      }).unwrap();
      setSaleBuyer('');
      notify('Продаж зареєстровано');
    } catch (e) {
      fail(e);
    }
  }

  async function handleCreateMortality(e: React.FormEvent) {
    e.preventDefault();
    const cnt = Number(mCount);
    const totalKg = mTotalKg ? Number(mTotalKg) : undefined;
    const avgKg = mAvgKg ? Number(mAvgKg) : undefined;
    try {
      await recordMortality({
        batchId,
        data: {
          unitId: mUnitId || batch?.placements?.[0]?.unitId || null,
          count: cnt,
          reason: 'DISEASE',
          mortalityTypeName: mTypeName || mortalityTypes?.[0]?.name || null,
          mortalityCauseName: mCauseName || mortalityCauses?.[0]?.name || null,
          ageDays: mAgeDays ? Number(mAgeDays) : null,
          totalWeightKg: totalKg ?? (avgKg ? Number((avgKg * cnt).toFixed(2)) : null),
          avgWeightKg: avgKg ?? (totalKg && cnt > 0 ? Number((totalKg / cnt).toFixed(2)) : null),
          recordedAt: mDate,
        },
      }).unwrap();
      notify('Запис про смерть додано');
    } catch (e) {
      fail(e);
    }
  }

  async function handleCreateWeight(e: React.FormEvent) {
    e.preventDefault();
    const cnt = Number(wSampleCount);
    const avg = Number(wAvgKg);
    const total = Number(wTotalKg);
    if (!cnt || (!avg && !total)) return;
    const finalAvg = avg || Number((total / cnt).toFixed(2));
    const finalTotal = total || Number((avg * cnt).toFixed(2));
    try {
      await recordWeight({
        batchId,
        data: {
          sampleCount: cnt,
          totalWeightKg: finalTotal,
          avgWeightKg: finalAvg,
          recordedAt: wDate,
        },
      }).unwrap();
      setWTotalKg('');
      setWAvgKg('');
      notify('Зважування групи збережено');
    } catch (e) {
      fail(e);
    }
  }

  async function handleCreateFeed(e: React.FormEvent) {
    e.preventDefault();
    try {
      await recordFeed({
        batchId,
        data: {
          feedType: fType,
          quantityKg: Number(fQty),
          costPerKg: fCost ? Number(fCost) : null,
          energyMj: fEnergy ? Number(fEnergy) : null,
          recordedAt: fDate,
        },
      }).unwrap();
      notify('Витрату корму додано');
    } catch (e) {
      fail(e);
    }
  }

  // Unified ledger for "Рухи" tab
  const ledgerItems = [
    ...batch.movements.map((m) => ({
      id: `mv-${m.id}`,
      date: m.movementDate,
      kind:
        m.targetBatchId === batch.id
          ? `Надходження з ${m.sourceBatchCode}`
          : `Переміщення у ${m.targetBatchCode}`,
      details: `${m.targetBatchId === batch.id ? '+' : '-'}${m.count} гол. (${m.totalWeightKg ?? 0} кг)`,
      audit: m,
    })),
    ...batch.sales.map((s) => ({
      id: `sl-${s.id}`,
      date: s.saleDate,
      kind: 'Продаж',
      details: `-${s.count} гол., ${s.totalWeightKg} кг (сер. ${s.avgWeightKg} кг) ${s.buyerName ? `• ${s.buyerName}` : ''}`,
      audit: s,
    })),
    ...batch.mortalities.map((m) => ({
      id: `mt-${m.id}`,
      date: m.recordedAt,
      kind: 'Смерть',
      details: `-${m.count} гол. (${m.mortalityTypeName ?? m.reason}${m.mortalityCauseName ? ` / ${m.mortalityCauseName}` : ''})`,
      audit: m,
    })),
    ...batch.weights.map((w) => ({
      id: `wt-${w.id}`,
      date: w.recordedAt,
      kind: 'Зважування групи',
      details: `${w.sampleCount} гол., сер. ${w.avgWeightKg} кг, ADG ${w.adgGrams ?? 0} г`,
      audit: w,
    })),
    ...batch.feeds.map((f) => ({
      id: `fd-${f.id}`,
      date: f.recordedAt,
      kind: 'Використання корму',
      details: `${f.feedType}: ${f.quantityKg} кг`,
      audit: f,
    })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <DashboardShell>
      {/* Header matching CloudFarms screenshot */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-extrabold text-slate-900">
              {batch.code} — {batch.name}
            </h1>
            <span className="rounded bg-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-800">
              {STAGE_LABELS[batch.stage]}
            </span>
            <span className="rounded bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800">
              {STATUS_LABELS[batch.status]}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Ферма: {batch.farmName ?? '—'} • Генетика: {batch.genetics} • Ціль:{' '}
            {batch.targetWeightKg} кг
          </p>
        </div>
        <button
          onClick={async () => {
            const next = batch.stage === 'NURSERY' ? 'FINISHING' : 'NURSERY';
            await changeStage({
              batchId,
              data: { targetStage: next, targetWeightKg: next === 'FINISHING' ? 115 : 30 },
            }).unwrap();
            notify(`Тип партії змінено на ${STAGE_LABELS[next]}`);
          }}
          className="rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-700"
        >
          Перевести тип у {batch.stage === 'NURSERY' ? 'Відгодівлю' : 'Дорощування'}
        </button>
      </div>

      {/* 8 Tabs Navigation */}
      <div className="mb-5 flex flex-wrap gap-1 border-b border-slate-200 pb-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              tab === t.id
                ? 'bg-emerald-700 text-white'
                : 'bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {feedback && (
        <div className="mb-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
          {feedback}
        </div>
      )}
      {err && (
        <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {err}
        </div>
      )}

      {/* TAB 1: Діаграма */}
      {tab === 'chart' && <BatchCharts batch={batch} />}

      {/* TAB 2: Огляд */}
      {tab === 'overview' && <BatchOverviewTab batch={batch} />}

      {/* TAB 3: Рухи (Unified Ledger) */}
      {tab === 'ledger' && (
        <div className="space-y-3">
          {ledgerItems.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-slate-200 bg-white p-4 text-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="mr-2 rounded bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700">
                    {item.kind}
                  </span>
                  <span className="font-semibold text-slate-900">
                    {item.details}
                  </span>
                </div>
                <span className="text-xs text-slate-500">
                  {new Date(item.date).toLocaleDateString('uk-UA')}
                </span>
              </div>
              <AuditBadge item={item.audit} />
            </div>
          ))}
        </div>
      )}

      {/* TAB 4: Переміщення */}
      {tab === 'movements' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-4">
            <form
              onSubmit={handleCreateMovement}
              className="rounded-xl border border-slate-200 bg-white p-5"
            >
              <h2 className="font-bold text-slate-900">
                Переміщення між партіями
              </h2>
              <div className="mt-3 space-y-3">
                <select
                  value={mvDirection}
                  onChange={(e) =>
                    setMvDirection(e.target.value as 'OUT' | 'IN')
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="OUT">Відправити З цієї партії в іншу (-)</option>
                  <option value="IN">Прийняти В цю партію з іншої (+)</option>
                </select>
                <select
                  value={mvOtherBatchId || otherBatches[0]?.id || ''}
                  onChange={(e) => setMvOtherBatchId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  {otherBatches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.code} — {b.name} ({b.currentCount} гол.)
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  value={mvCount}
                  onChange={(e) => setMvCount(e.target.value)}
                  placeholder="Кількість голів"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  required
                />
                <input
                  type="number"
                  step="0.1"
                  value={mvTotalKg}
                  onChange={(e) => setMvTotalKg(e.target.value)}
                  placeholder="Загальна вага (кг, необовʼязково)"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  type="date"
                  value={mvDate}
                  onChange={(e) => setMvDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  value={mvNotes}
                  onChange={(e) => setMvNotes(e.target.value)}
                  placeholder="Примітка"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <button className="w-full rounded-lg bg-emerald-700 py-2 text-sm font-semibold text-white">
                  Виконати переміщення
                </button>
              </div>
            </form>

            <Link
              href="/dashboard/transfers"
              className="block rounded-xl border border-amber-300 bg-amber-50 p-4 text-center text-xs font-bold text-amber-900 hover:bg-amber-100"
            >
              Відправити на іншу ферму (Міжфермове переміщення) →
            </Link>
          </div>

          <div className="space-y-3 lg:col-span-2">
            {editMv && (
              <div className="rounded-xl border border-sky-300 bg-sky-50 p-4">
                <p className="text-xs font-bold text-sky-900">
                  Редагування переміщення
                </p>
                <div className="mt-2 flex gap-2">
                  <input
                    type="number"
                    value={editMv.count}
                    onChange={(e) =>
                      setEditMv({ ...editMv, count: Number(e.target.value) })
                    }
                    className="w-28 rounded border bg-white px-2 py-1 text-sm"
                  />
                  <input
                    value={editMv.notes ?? ''}
                    onChange={(e) =>
                      setEditMv({ ...editMv, notes: e.target.value })
                    }
                    className="flex-1 rounded border bg-white px-2 py-1 text-sm"
                  />
                  <button
                    onClick={async () => {
                      await updateMovement({
                        id: editMv.id,
                        data: { count: editMv.count, notes: editMv.notes },
                      }).unwrap();
                      setEditMv(null);
                      notify('Переміщення оновлено');
                    }}
                    className="rounded bg-sky-700 px-3 py-1 text-xs font-semibold text-white"
                  >
                    Зберегти
                  </button>
                </div>
              </div>
            )}
            {batch.movements.map((mv) => {
              const isIncoming = mv.targetBatchId === batch.id;
              return (
                <div
                  key={mv.id}
                  className="rounded-xl border border-slate-200 bg-white p-4 text-sm"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <span
                        className={`mr-2 rounded px-2 py-0.5 text-xs font-bold ${
                          isIncoming
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {isIncoming ? `+${mv.count} гол.` : `-${mv.count} гол.`}
                      </span>
                      <span className="font-semibold">
                        {mv.sourceBatchCode} → {mv.targetBatchCode}
                      </span>
                      <span className="ml-2 text-xs text-slate-500">
                        {new Date(mv.movementDate).toLocaleDateString('uk-UA')}
                      </span>
                    </div>
                    <div className="flex gap-2 text-xs">
                      <button
                        onClick={() => setEditMv(mv)}
                        className="text-sky-700 hover:underline"
                      >
                        Редагувати
                      </button>
                      <button
                        onClick={() => deleteMovement(mv.id)}
                        className="text-red-600 hover:underline"
                      >
                        Видалити
                      </button>
                    </div>
                  </div>
                  <AuditBadge item={mv} />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 5: Продаж */}
      {tab === 'sales' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <form
            onSubmit={handleCreateSale}
            className="h-fit rounded-xl border border-slate-200 bg-white p-5"
          >
            <h2 className="font-bold text-slate-900">Новий продаж</h2>
            <div className="mt-3 space-y-3">
              <input
                type="date"
                value={saleDate}
                onChange={(e) => setSaleDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                required
              />
              <input
                type="number"
                value={saleCount}
                onChange={(e) => setSaleCount(e.target.value)}
                placeholder="Кількість голів"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                required
              />
              <input
                type="number"
                step="0.1"
                value={saleTotalKg}
                onChange={(e) => setSaleTotalKg(e.target.value)}
                placeholder="Загальна жива вага (кг)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                required
              />
              <input
                type="number"
                step="0.1"
                value={salePrice}
                onChange={(e) => setSalePrice(e.target.value)}
                placeholder="Ціна за кг (грн)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                value={saleBuyer}
                onChange={(e) => setSaleBuyer(e.target.value)}
                placeholder="Покупець / Мʼясокомбінат"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <button className="w-full rounded-lg bg-emerald-700 py-2 text-sm font-semibold text-white">
                Зареєструвати продаж
              </button>
            </div>
          </form>

          <div className="space-y-3 lg:col-span-2">
            {editSale && (
              <div className="rounded-xl border border-sky-300 bg-sky-50 p-4">
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={editSale.count}
                    onChange={(e) =>
                      setEditSale({
                        ...editSale,
                        count: Number(e.target.value),
                      })
                    }
                    className="w-24 rounded border bg-white px-2 py-1 text-sm"
                  />
                  <input
                    type="number"
                    value={editSale.totalWeightKg}
                    onChange={(e) =>
                      setEditSale({
                        ...editSale,
                        totalWeightKg: Number(e.target.value),
                      })
                    }
                    className="w-28 rounded border bg-white px-2 py-1 text-sm"
                  />
                  <input
                    value={editSale.buyerName ?? ''}
                    onChange={(e) =>
                      setEditSale({ ...editSale, buyerName: e.target.value })
                    }
                    className="flex-1 rounded border bg-white px-2 py-1 text-sm"
                  />
                  <button
                    onClick={async () => {
                      await updateSale({
                        id: editSale.id,
                        batchId,
                        data: {
                          count: editSale.count,
                          totalWeightKg: editSale.totalWeightKg,
                          buyerName: editSale.buyerName,
                        },
                      }).unwrap();
                      setEditSale(null);
                      notify('Продаж оновлено');
                    }}
                    className="rounded bg-sky-700 px-3 py-1 text-xs font-semibold text-white"
                  >
                    Зберегти
                  </button>
                </div>
              </div>
            )}
            {batch.sales.map((s) => (
              <div
                key={s.id}
                className="rounded-xl border border-slate-200 bg-white p-4 text-sm"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-bold text-slate-900">
                      {s.count} гол. • {s.totalWeightKg} кг (сер.{' '}
                      {s.avgWeightKg} кг)
                    </span>
                    <span className="ml-2 text-xs text-slate-500">
                      {new Date(s.saleDate).toLocaleDateString('uk-UA')} •{' '}
                      {s.buyerName || 'Покупець не вказаний'}
                    </span>
                  </div>
                  <div className="flex gap-2 text-xs">
                    <button
                      onClick={() => setEditSale(s)}
                      className="text-sky-700 hover:underline"
                    >
                      Редагувати
                    </button>
                    <button
                      onClick={() => deleteSale({ id: s.id, batchId })}
                      className="text-red-600 hover:underline"
                    >
                      Видалити
                    </button>
                  </div>
                </div>
                <AuditBadge item={s} />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 6: Смерть */}
      {tab === 'mortality' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <form
            onSubmit={handleCreateMortality}
            className="h-fit rounded-xl border border-slate-200 bg-white p-5"
          >
            <h2 className="font-bold text-slate-900">Реєстрація смерті</h2>
            <div className="mt-3 space-y-3">
              <input
                type="date"
                value={mDate}
                onChange={(e) => setMDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                required
              />
              {batch.placements && batch.placements.length > 0 && (
                <select
                  value={mUnitId || batch.placements[0].unitId}
                  onChange={(e) => setMUnitId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  {batch.placements.map((p) => (
                    <option key={p.id} value={p.unitId}>
                      Відділення: {p.unitName} ({p.headcount} гол.)
                    </option>
                  ))}
                </select>
              )}
              <select
                value={mTypeName || mortalityTypes?.[0]?.name || ''}
                onChange={(e) => setMTypeName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="">Тип смерті (довідник)</option>
                {mortalityTypes?.map((t) => (
                  <option key={t.id} value={t.name}>
                    {t.name}
                  </option>
                ))}
              </select>
              <select
                value={mCauseName || mortalityCauses?.[0]?.name || ''}
                onChange={(e) => setMCauseName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="">Причина смерті (довідник)</option>
                {mortalityCauses?.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  value={mCount}
                  onChange={(e) => setMCount(e.target.value)}
                  placeholder="Кількість"
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  required
                />
                <input
                  type="number"
                  value={mAgeDays}
                  onChange={(e) => setMAgeDays(e.target.value)}
                  placeholder="Вік (днів)"
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  step="0.1"
                  value={mTotalKg}
                  onChange={(e) => {
                    setMTotalKg(e.target.value);
                    const c = Number(mCount);
                    const v = Number(e.target.value);
                    if (c > 0 && v > 0) setMAvgKg((v / c).toFixed(2));
                  }}
                  placeholder="Заг. вага (кг)"
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  type="number"
                  step="0.1"
                  value={mAvgKg}
                  onChange={(e) => {
                    setMAvgKg(e.target.value);
                    const c = Number(mCount);
                    const v = Number(e.target.value);
                    if (c > 0 && v > 0) setMTotalKg((v * c).toFixed(2));
                  }}
                  placeholder="Сер. вага (кг)"
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <button className="w-full rounded-lg bg-red-600 py-2 text-sm font-semibold text-white">
                Зареєструвати смерть
              </button>
            </div>
          </form>

          <div className="space-y-3 lg:col-span-2">
            {editMort && (
              <div className="rounded-xl border border-sky-300 bg-sky-50 p-4">
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={editMort.count}
                    onChange={(e) =>
                      setEditMort({
                        ...editMort,
                        count: Number(e.target.value),
                      })
                    }
                    className="w-24 rounded border bg-white px-2 py-1 text-sm"
                  />
                  <input
                    type="number"
                    value={editMort.ageDays ?? 0}
                    onChange={(e) =>
                      setEditMort({
                        ...editMort,
                        ageDays: Number(e.target.value),
                      })
                    }
                    className="w-24 rounded border bg-white px-2 py-1 text-sm"
                  />
                  <button
                    onClick={async () => {
                      await updateMortality({
                        id: editMort.id,
                        batchId,
                        data: {
                          count: editMort.count,
                          ageDays: editMort.ageDays,
                        },
                      }).unwrap();
                      setEditMort(null);
                      notify('Запис про смерть оновлено');
                    }}
                    className="rounded bg-sky-700 px-3 py-1 text-xs font-semibold text-white"
                  >
                    Зберегти
                  </button>
                </div>
              </div>
            )}
            {batch.mortalities.map((m) => (
              <div
                key={m.id}
                className="rounded-xl border border-slate-200 bg-white p-4 text-sm"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-bold text-red-700">
                      -{m.count} гол.
                    </span>
                    <span className="ml-2 font-medium">
                      {m.mortalityTypeName || m.reason}
                      {m.mortalityCauseName ? ` • ${m.mortalityCauseName}` : ''}
                    </span>
                    <span className="ml-2 text-xs text-slate-500">
                      {new Date(m.recordedAt).toLocaleDateString('uk-UA')} • Вік:{' '}
                      {m.ageDays ?? '—'} дн. • Вага: {m.totalWeightKg ?? '—'} кг
                      (сер. {m.avgWeightKg ?? '—'} кг)
                    </span>
                  </div>
                  <div className="flex gap-2 text-xs">
                    <button
                      onClick={() => setEditMort(m)}
                      className="text-sky-700 hover:underline"
                    >
                      Редагувати
                    </button>
                    <button
                      onClick={() => deleteMortality({ id: m.id, batchId })}
                      className="text-red-600 hover:underline"
                    >
                      Видалити
                    </button>
                  </div>
                </div>
                <AuditBadge item={m} />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 7: Зважування (Group Weighing) */}
      {tab === 'weighing' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <form
            onSubmit={handleCreateWeight}
            className="h-fit rounded-xl border border-slate-200 bg-white p-5"
          >
            <h2 className="font-bold text-slate-900">
              Зважування контрольної групи
            </h2>
            <div className="mt-3 space-y-3">
              <input
                type="date"
                value={wDate}
                onChange={(e) => setWDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                required
              />
              <input
                type="number"
                value={wSampleCount}
                onChange={(e) => {
                  setWSampleCount(e.target.value);
                  const c = Number(e.target.value);
                  const avg = Number(wAvgKg);
                  if (c > 0 && avg > 0) setWTotalKg((c * avg).toFixed(2));
                }}
                placeholder="Кількість тварин у групі"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                required
              />
              <input
                type="number"
                step="0.1"
                value={wTotalKg}
                onChange={(e) => {
                  setWTotalKg(e.target.value);
                  const c = Number(wSampleCount);
                  const tot = Number(e.target.value);
                  if (c > 0 && tot > 0) setWAvgKg((tot / c).toFixed(2));
                }}
                placeholder="Жива вага групи (кг)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="number"
                step="0.1"
                value={wAvgKg}
                onChange={(e) => {
                  setWAvgKg(e.target.value);
                  const c = Number(wSampleCount);
                  const avg = Number(e.target.value);
                  if (c > 0 && avg > 0) setWTotalKg((c * avg).toFixed(2));
                }}
                placeholder="Середня вага 1 голови (кг)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <button className="w-full rounded-lg bg-emerald-700 py-2 text-sm font-semibold text-white">
                Зберегти зважування
              </button>
            </div>
          </form>

          <div className="space-y-3 lg:col-span-2">
            {editW && (
              <div className="rounded-xl border border-sky-300 bg-sky-50 p-4">
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={editW.sampleCount}
                    onChange={(e) =>
                      setEditW({
                        ...editW,
                        sampleCount: Number(e.target.value),
                      })
                    }
                    className="w-24 rounded border bg-white px-2 py-1 text-sm"
                  />
                  <input
                    type="number"
                    step="0.1"
                    value={editW.avgWeightKg}
                    onChange={(e) =>
                      setEditW({
                        ...editW,
                        avgWeightKg: Number(e.target.value),
                      })
                    }
                    className="w-28 rounded border bg-white px-2 py-1 text-sm"
                  />
                  <button
                    onClick={async () => {
                      await updateWeight({
                        id: editW.id,
                        batchId,
                        data: {
                          sampleCount: editW.sampleCount,
                          avgWeightKg: editW.avgWeightKg,
                        },
                      }).unwrap();
                      setEditW(null);
                      notify('Зважування оновлено');
                    }}
                    className="rounded bg-sky-700 px-3 py-1 text-xs font-semibold text-white"
                  >
                    Зберегти
                  </button>
                </div>
              </div>
            )}
            {batch.weights.map((w) => (
              <div
                key={w.id}
                className="rounded-xl border border-slate-200 bg-white p-4 text-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-slate-900">
                      {w.sampleCount} гол. • Вага групи:{' '}
                      {w.totalWeightKg ?? (w.sampleCount * w.avgWeightKg).toFixed(1)}{' '}
                      кг • Сер. {w.avgWeightKg} кг
                    </span>
                    <p className="mt-1 text-xs text-emerald-700">
                      Днів між зважуваннями: {w.daysSincePrev ?? '—'} • Сер. приріст 1
                      гол.: {w.avgGainPerPigKg ?? '—'} кг • ADG:{' '}
                      {w.adgGrams ?? '—'} г/доба • Заг. приріст:{' '}
                      {w.totalGainKg ?? '—'} кг
                    </p>
                  </div>
                  <div className="flex gap-2 text-xs">
                    <button
                      onClick={() => setEditW(w)}
                      className="text-sky-700 hover:underline"
                    >
                      Редагувати
                    </button>
                    <button
                      onClick={() => deleteWeight({ id: w.id, batchId })}
                      className="text-red-600 hover:underline"
                    >
                      Видалити
                    </button>
                  </div>
                </div>
                <AuditBadge item={w} />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 8: Використання корму */}
      {tab === 'feed' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <form
            onSubmit={handleCreateFeed}
            className="h-fit rounded-xl border border-slate-200 bg-white p-5"
          >
            <h2 className="font-bold text-slate-900">Витрата корму</h2>
            <div className="mt-3 space-y-3">
              <input
                type="date"
                value={fDate}
                onChange={(e) => setFDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                required
              />
              <input
                value={fType}
                onChange={(e) => setFType(e.target.value)}
                placeholder="Рецепт / Тип корму"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                required
              />
              <input
                type="number"
                step="0.1"
                value={fQty}
                onChange={(e) => setFQty(e.target.value)}
                placeholder="Кількість (кг)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                required
              />
              <input
                type="number"
                step="0.1"
                value={fCost}
                onChange={(e) => setFCost(e.target.value)}
                placeholder="Ціна за кг (грн)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="number"
                step="0.1"
                value={fEnergy}
                onChange={(e) => setFEnergy(e.target.value)}
                placeholder="Енергія (МДж)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <button className="w-full rounded-lg bg-sky-600 py-2 text-sm font-semibold text-white">
                Додати корм
              </button>
            </div>
          </form>

          <div className="space-y-3 lg:col-span-2">
            {editF && (
              <div className="rounded-xl border border-sky-300 bg-sky-50 p-4">
                <div className="flex gap-2">
                  <input
                    value={editF.feedType}
                    onChange={(e) =>
                      setEditF({ ...editF, feedType: e.target.value })
                    }
                    className="flex-1 rounded border bg-white px-2 py-1 text-sm"
                  />
                  <input
                    type="number"
                    step="0.1"
                    value={editF.quantityKg}
                    onChange={(e) =>
                      setEditF({
                        ...editF,
                        quantityKg: Number(e.target.value),
                      })
                    }
                    className="w-28 rounded border bg-white px-2 py-1 text-sm"
                  />
                  <button
                    onClick={async () => {
                      await updateFeed({
                        id: editF.id,
                        batchId,
                        data: {
                          feedType: editF.feedType,
                          quantityKg: editF.quantityKg,
                        },
                      }).unwrap();
                      setEditF(null);
                      notify('Запис корму оновлено');
                    }}
                    className="rounded bg-sky-700 px-3 py-1 text-xs font-semibold text-white"
                  >
                    Зберегти
                  </button>
                </div>
              </div>
            )}
            {batch.feeds.map((f) => (
              <div
                key={f.id}
                className="rounded-xl border border-slate-200 bg-white p-4 text-sm"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-bold text-slate-900">
                      {f.feedType}: {f.quantityKg} кг
                    </span>
                    <span className="ml-2 text-xs text-slate-500">
                      {new Date(f.recordedAt).toLocaleDateString('uk-UA')} •{' '}
                      {f.energyMj ? `${f.energyMj} МДж` : ''}
                    </span>
                  </div>
                  <div className="flex gap-2 text-xs">
                    <button
                      onClick={() => setEditF(f)}
                      className="text-sky-700 hover:underline"
                    >
                      Редагувати
                    </button>
                    <button
                      onClick={() => deleteFeed({ id: f.id, batchId })}
                      className="text-red-600 hover:underline"
                    >
                      Видалити
                    </button>
                  </div>
                </div>
                <AuditBadge item={f} />
              </div>
            ))}
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
