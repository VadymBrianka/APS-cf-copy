'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  useGetBarnsQuery,
  useGetBatchDetailQuery,
  useRecordFeedMutation,
  useRecordMortalityMutation,
  useRecordWeightMutation,
  useTransferBatchToFinishingMutation,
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
  const router = useRouter();
  const batchId = params.id;

  const { data: batch, isLoading } = useGetBatchDetailQuery(batchId);
  const { data: barns } = useGetBarnsQuery();
  const [recordWeight] = useRecordWeightMutation();
  const [recordFeed] = useRecordFeedMutation();
  const [recordMortality] = useRecordMortalityMutation();
  const [transferBatch] = useTransferBatchToFinishingMutation();

  const [sampleCount, setSampleCount] = useState('30');
  const [avgWeightKg, setAvgWeightKg] = useState('');
  const [feedType, setFeedType] = useState('Стартер ДК-52');
  const [quantityKg, setQuantityKg] = useState('');
  const [mortalityCount, setMortalityCount] = useState('1');
  const [mortalityReason, setMortalityReason] = useState<
    'DISEASE' | 'INJURY' | 'WEAKNESS' | 'CULLING' | 'UNKNOWN'
  >('WEAKNESS');
  const [targetBarnId, setTargetBarnId] = useState('');
  const [transferCount, setTransferCount] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  if (isLoading || !batch) {
    return (
      <DashboardShell>
        <p className="text-sm text-slate-500">Завантаження картки партії...</p>
      </DashboardShell>
    );
  }

  const finishingBarns = barns?.filter(
    (b) => b.type === 'FINISHING' || b.type === 'MIXED',
  );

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
    await recordMortality({
      batchId,
      data: {
        count: Number(mortalityCount),
        reason: mortalityReason,
      },
    }).unwrap();
    setFeedback('Запис про падіж додано.');
  }

  async function handleTransfer(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    const barn = targetBarnId || finishingBarns?.[0]?.id;
    if (!barn) return;
    const res = await transferBatch({
      batchId,
      data: {
        targetBarnId: barn,
        transferCount: Number(transferCount || batch?.currentCount || 0),
        avgWeightKg: batch?.currentAvgWeightKg ?? 30,
        targetFinishingWeightKg: 115,
      },
    }).unwrap();
    router.push(`/dashboard/batches/${res.targetBatch.id}`);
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
      </div>

      {feedback && (
        <div className="mb-6 rounded-lg bg-emerald-50 p-3 text-sm font-medium text-emerald-800">
          {feedback}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Поголівʼя</p>
          <p className="text-xl font-bold">{batch.currentCount} / {batch.initialCount}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Середня вага</p>
          <p className="text-xl font-bold">{formatWeightKg(batch.currentAvgWeightKg)}</p>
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
            <button className="w-full rounded-lg bg-emerald-700 py-2 text-sm font-semibold text-white hover:bg-emerald-800">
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
            <button className="w-full rounded-lg bg-sky-600 py-2 text-sm font-semibold text-white hover:bg-sky-700">
              Додати корм
            </button>
          </div>
        </form>

        <form
          onSubmit={handleMortality}
          className="rounded-xl border border-slate-200 bg-white p-5"
        >
          <h2 className="font-bold text-slate-900">Зафіксувати падіж</h2>
          <div className="mt-3 space-y-3">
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
            <button className="w-full rounded-lg bg-red-600 py-2 text-sm font-semibold text-white hover:bg-red-700">
              Зафіксувати падіж
            </button>
          </div>
        </form>
      </div>

      {batch.stage === 'NURSERY' && batch.status === 'ACTIVE' && (
        <form
          onSubmit={handleTransfer}
          className="mt-6 rounded-xl border border-amber-300 bg-amber-50 p-5"
        >
          <h2 className="font-bold text-amber-900">
            Перевести партію на Відгодівлю
          </h2>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <select
              value={targetBarnId || finishingBarns?.[0]?.id || ''}
              onChange={(e) => setTargetBarnId(e.target.value)}
              className="rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm"
            >
              {finishingBarns?.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
            <input
              type="number"
              value={transferCount}
              onChange={(e) => setTransferCount(e.target.value)}
              placeholder={`Голів (за замовч. ${batch.currentCount})`}
              className="rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm"
            />
            <button className="rounded-lg bg-amber-600 px-5 py-2 text-sm font-semibold text-white hover:bg-amber-700">
              Перевести на відгодівлю →
            </button>
          </div>
        </form>
      )}
    </DashboardShell>
  );
}
