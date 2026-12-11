'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import {
  useChangeBatchStageMutation,
  useGetBatchDetailQuery,
  useGetBatchesQuery,
  useGetDictionariesQuery,
  useGetFarmUnitsQuery,
  useMoveAnimalsMutation,
  useRecordFeedMutation,
  useRecordMortalityMutation,
  useRecordWeightMutation,
} from '@farm/store';
import {
  MORTALITY_REASON_LABELS,
  STAGE_LABELS,
  formatAdgGrams,
  formatFcr,
  formatPercent,
  formatWeightKg,
} from '@farm/ui';
import { DashboardShell } from '@/components/DashboardShell';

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

  const [recordWeight] = useRecordWeightMutation();
  const [recordFeed] = useRecordFeedMutation();
  const [recordMortality] = useRecordMortalityMutation();
  const [changeStage] = useChangeBatchStageMutation();
  const [moveAnimals] = useMoveAnimalsMutation();

  const [sampleCount, setSampleCount] = useState('30');
  const [avgWeightKg, setAvgWeightKg] = useState('');
  const [feedType, setFeedType] = useState('Стартер ДК-52');
  const [quantityKg, setQuantityKg] = useState('');
  const [mortalityCount, setMortalityCount] = useState('1');
  const [mortalityUnitId, setMortalityUnitId] = useState('');
  const [mortalityTypeName, setMortalityTypeName] = useState('');
  const [mortalityReason, setMortalityReason] = useState<
    'DISEASE' | 'INJURY' | 'WEAKNESS' | 'CULLING' | 'UNKNOWN'
  >('WEAKNESS');

  // Move animals state
  const [moveSourceUnitId, setMoveSourceUnitId] = useState('');
  const [moveTargetBatchId, setMoveTargetBatchId] = useState('');
  const [moveTargetUnitId, setMoveTargetUnitId] = useState('');
  const [moveCount, setMoveCount] = useState('10');

  const [feedback, setFeedback] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  if (isLoading || !batch) {
    return (
      <DashboardShell>
        <p className="text-sm text-slate-500">Завантаження картки партії...</p>
      </DashboardShell>
    );
  }

  async function handleWeight(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    await recordWeight({
      batchId,
      data: {
        sampleCount: Number(sampleCount),
        avgWeightKg: Number(avgWeightKg),
      },
    }).unwrap();
    setAvgWeightKg('');
    setFeedback('Зважування збережено!');
  }

  async function handleFeed(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    await recordFeed({
      batchId,
      data: {
        feedType,
        quantityKg: Number(quantityKg),
      },
    }).unwrap();
    setQuantityKg('');
    setFeedback('Витрату корму зафіксовано!');
  }

  async function handleMortality(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setErr(null);
    try {
      await recordMortality({
        batchId,
        data: {
          unitId:
            mortalityUnitId || batch?.placements?.[0]?.unitId || null,
          count: Number(mortalityCount),
          reason: mortalityReason,
          mortalityTypeName:
            mortalityTypeName || mortalityTypes?.[0]?.name || null,
        },
      }).unwrap();
      setFeedback('Падіж у відділенні зафіксовано.');
    } catch (e: unknown) {
      setErr((e as { data?: { error?: string } })?.data?.error ?? 'Помилка');
    }
  }

  async function handleStageChange() {
    if (!batch) return;
    setFeedback(null);
    const nextStage = batch.stage === 'NURSERY' ? 'FINISHING' : 'NURSERY';
    await changeStage({
      batchId,
      data: {
        targetStage: nextStage,
        targetWeightKg: nextStage === 'FINISHING' ? 115 : 30,
      },
    }).unwrap();
    setFeedback(`Тип партії змінено на ${STAGE_LABELS[nextStage]}!`);
  }

  async function handleMove(e: React.FormEvent) {
    e.preventDefault();
    if (!batch) return;
    setFeedback(null);
    setErr(null);
    try {
      await moveAnimals({
        sourceBatchId: batch.id,
        sourceUnitId:
          moveSourceUnitId || batch.placements?.[0]?.unitId || '',
        targetBatchId: moveTargetBatchId || batch.id,
        targetUnitId: moveTargetUnitId || units?.[0]?.id || '',
        count: Number(moveCount),
      }).unwrap();
      setFeedback('Переміщення свиней виконано!');
    } catch (e: unknown) {
      setErr((e as { data?: { error?: string } })?.data?.error ?? 'Помилка');
    }
  }

  return (
    <DashboardShell>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase text-slate-500">
            {batch.code} • {STAGE_LABELS[batch.stage]} • {batch.genetics}
          </span>
          <h1 className="text-2xl font-bold text-slate-900">{batch.name}</h1>
        </div>
        <button
          onClick={handleStageChange}
          className="rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700"
        >
          Змінити тип на{' '}
          {batch.stage === 'NURSERY' ? 'Відгодівля' : 'Дорощування'}
        </button>
      </div>

      {feedback && (
        <div className="mb-4 rounded-lg bg-emerald-50 p-3 text-sm font-medium text-emerald-800">
          {feedback}
        </div>
      )}
      {err && (
        <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {err}
        </div>
      )}

      {batch.placements && batch.placements.length > 0 && (
        <div className="mb-6 rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-bold uppercase text-slate-500">
            Розміщення партії по відділеннях
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {batch.placements.map((p) => (
              <div
                key={p.id}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
              >
                <span className="font-semibold">{p.unitName}</span> ({p.unitCode}):{' '}
                <strong className="text-emerald-700">{p.headcount} гол.</strong>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Поголівʼя</p>
          <p className="text-xl font-bold">
            {batch.currentCount} / {batch.initialCount}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Середня вага</p>
          <p className="text-xl font-bold">
            {formatWeightKg(batch.currentAvgWeightKg)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">ADG / FCR</p>
          <p className="text-xl font-bold text-emerald-700">
            {formatAdgGrams(batch.adgGrams)} • {formatFcr(batch.fcr)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Падіж</p>
          <p className="text-xl font-bold text-red-600">
            {batch.mortalityCount} гол. ({formatPercent(batch.mortalityRate)})
          </p>
        </div>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-3">
        <form
          onSubmit={handleWeight}
          className="rounded-xl border border-slate-200 bg-white p-5"
        >
          <h2 className="font-bold text-slate-900">Контрольне зважування</h2>
          <div className="mt-3 space-y-3">
            <input
              type="number"
              value={sampleCount}
              onChange={(e) => setSampleCount(e.target.value)}
              placeholder="Голів у вибірці"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              required
            />
            <input
              type="number"
              step="0.1"
              value={avgWeightKg}
              onChange={(e) => setAvgWeightKg(e.target.value)}
              placeholder="Середня вага (кг)"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              required
            />
            <button className="w-full rounded-lg bg-emerald-700 py-2 text-sm font-semibold text-white">
              Зберегти вагу
            </button>
          </div>
        </form>

        <form
          onSubmit={handleFeed}
          className="rounded-xl border border-slate-200 bg-white p-5"
        >
          <h2 className="font-bold text-slate-900">Витрата корму</h2>
          <div className="mt-3 space-y-3">
            <input
              value={feedType}
              onChange={(e) => setFeedType(e.target.value)}
              placeholder="Рецепт корму"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              required
            />
            <input
              type="number"
              step="0.1"
              value={quantityKg}
              onChange={(e) => setQuantityKg(e.target.value)}
              placeholder="Кількість (кг)"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              required
            />
            <button className="w-full rounded-lg bg-sky-600 py-2 text-sm font-semibold text-white">
              Додати корм
            </button>
          </div>
        </form>

        <form
          onSubmit={handleMortality}
          className="rounded-xl border border-slate-200 bg-white p-5"
        >
          <h2 className="font-bold text-slate-900">Падіж у відділенні</h2>
          <div className="mt-3 space-y-3">
            {batch.placements && batch.placements.length > 0 && (
              <select
                value={mortalityUnitId || batch.placements[0].unitId}
                onChange={(e) => setMortalityUnitId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {batch.placements.map((p) => (
                  <option key={p.id} value={p.unitId}>
                    {p.unitName} ({p.headcount} гол.)
                  </option>
                ))}
              </select>
            )}
            <input
              type="number"
              value={mortalityCount}
              onChange={(e) => setMortalityCount(e.target.value)}
              placeholder="Кількість голів"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              required
            />
            <select
              value={mortalityReason}
              onChange={(e) =>
                setMortalityReason(e.target.value as typeof mortalityReason)
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {Object.entries(MORTALITY_REASON_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
            {mortalityTypes && mortalityTypes.length > 0 && (
              <select
                value={mortalityTypeName || mortalityTypes[0].name}
                onChange={(e) => setMortalityTypeName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {mortalityTypes.map((m) => (
                  <option key={m.id} value={m.name}>
                    Довідник: {m.name}
                  </option>
                ))}
              </select>
            )}
            <button className="w-full rounded-lg bg-red-600 py-2 text-sm font-semibold text-white">
              Зафіксувати падіж
            </button>
          </div>
        </form>
      </div>

      {batch.placements && batch.placements.length > 0 && (
        <form
          onSubmit={handleMove}
          className="mt-6 rounded-xl border border-slate-200 bg-white p-5"
        >
          <h2 className="font-bold text-slate-900">
            Перемістити свиней між відділеннями / партіями
          </h2>
          <div className="mt-3 grid gap-3 md:grid-cols-5">
            <select
              value={moveSourceUnitId || batch.placements[0].unitId}
              onChange={(e) => setMoveSourceUnitId(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {batch.placements.map((p) => (
                <option key={p.id} value={p.unitId}>
                  Звідки: {p.unitName} ({p.headcount})
                </option>
              ))}
            </select>
            <select
              value={moveTargetBatchId || batch.id}
              onChange={(e) => setMoveTargetBatchId(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {allBatches?.map((b) => (
                <option key={b.id} value={b.id}>
                  У партію: {b.code}
                </option>
              ))}
            </select>
            <select
              value={moveTargetUnitId || units?.[0]?.id || ''}
              onChange={(e) => setMoveTargetUnitId(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {units?.map((u) => (
                <option key={u.id} value={u.id}>
                  Куди: {u.name}
                </option>
              ))}
            </select>
            <input
              type="number"
              value={moveCount}
              onChange={(e) => setMoveCount(e.target.value)}
              placeholder="Голів"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              required
            />
            <button className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white">
              Перемістити
            </button>
          </div>
        </form>
      )}
    </DashboardShell>
  );
}
