'use client';

import { useState } from 'react';
import {
  useConfirmTransferMutation,
  useCreateTransferMutation,
  useGetBatchesQuery,
  useGetDictionariesQuery,
  useGetFarmUnitsQuery,
  useGetFarmsQuery,
  useGetTransfersQuery,
} from '@farm/store';
import type {
  AnimalType,
  InterFarmTransfer,
  ProductionStage,
} from '@farm/types';
import { ANIMAL_TYPE_LABELS } from '@farm/ui';
import { DashboardShell } from '@/components/DashboardShell';

export default function TransfersPage() {
  const { data: farms } = useGetFarmsQuery();
  const { data: batches } = useGetBatchesQuery();
  const { data: transfers } = useGetTransfersQuery();
  const { data: pigCategories } = useGetDictionariesQuery({
    type: 'PIG_CATEGORY',
  });
  const { data: allUnits } = useGetFarmUnitsQuery();

  const [createTransfer] = useCreateTransferMutation();
  const [confirmTransfer] = useConfirmTransferMutation();

  // Outgoing form state
  const [fromFarmId, setFromFarmId] = useState('');
  const [fromBatchId, setFromBatchId] = useState('');
  const [toFarmId, setToFarmId] = useState('');
  const [animalType, setAnimalType] = useState<AnimalType>('NURSERY');
  const [pigCategory, setPigCategory] = useState('');
  const [sentCount, setSentCount] = useState('50');
  const [sentTotalWeightKg, setSentTotalWeightKg] = useState('1400');

  // Confirmation state
  const [activeTransfer, setActiveTransfer] =
    useState<InterFarmTransfer | null>(null);
  const [receivedCount, setReceivedCount] = useState('');
  const [receivedTotalWeightKg, setReceivedTotalWeightKg] = useState('');
  const [transitMortalityCount, setTransitMortalityCount] = useState('0');
  const [mode, setMode] = useState<'NEW_BATCH' | 'EXISTING_BATCH'>('NEW_BATCH');
  const [newBatchName, setNewBatchName] = useState('');
  const [newBatchStage, setNewBatchStage] =
    useState<ProductionStage>('FINISHING');
  const [targetBatchId, setTargetBatchId] = useState('');
  const [placements, setPlacements] = useState<
    Array<{ unitId: string; headcount: string }>
  >([]);

  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const effectiveFromFarm = fromFarmId || farms?.[0]?.id || '';
  const effectiveToFarm =
    toFarmId || farms?.find((f) => f.id !== effectiveFromFarm)?.id || '';

  const fromFarmBatches = batches?.filter(
    (b) => b.farmId === effectiveFromFarm && b.status === 'ACTIVE',
  );

  function openConfirm(t: InterFarmTransfer) {
    setActiveTransfer(t);
    setReceivedCount(String(t.sentCount));
    setReceivedTotalWeightKg(String(t.sentTotalWeightKg));
    setTransitMortalityCount('0');
    setMode('NEW_BATCH');
    setNewBatchName(t.sourceBatchName ?? `Партія з ${t.fromFarmName ?? 'ферми'}`);
    setNewBatchStage('FINISHING');
    const receiverUnits =
      allUnits?.filter((u) => u.farmId === t.toFarmId) ?? [];
    setPlacements(
      receiverUnits[0]
        ? [{ unitId: receiverUnits[0].id, headcount: String(t.sentCount) }]
        : [],
    );
  }

  async function handleCreateTransfer(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setErr(null);
    const count = Number(sentCount);
    const totalW = Number(sentTotalWeightKg);
    const avgW = count > 0 ? Number((totalW / count).toFixed(2)) : 0;
    const selectedBatch = batches?.find((b) => b.id === fromBatchId);

    try {
      await createTransfer({
        fromFarmId: effectiveFromFarm,
        fromBatchId: fromBatchId || null,
        sourceBatchName: selectedBatch?.name ?? null,
        toFarmId: effectiveToFarm,
        animalType,
        pigCategory:
          pigCategory || pigCategories?.[0]?.name || 'Свині на дорощуванні',
        sentCount: count,
        sentTotalWeightKg: totalW,
        sentAvgWeightKg: avgW,
      }).unwrap();
      setMsg('Запис переміщення сформовано та надіслано фермі-отримувачу');
    } catch (e: unknown) {
      setErr((e as { data?: { error?: string } })?.data?.error ?? 'Помилка');
    }
  }

  async function handleConfirm(e: React.FormEvent) {
    e.preventDefault();
    if (!activeTransfer) return;
    setMsg(null);
    setErr(null);
    const recCount = Number(receivedCount);
    const recTotalW = Number(receivedTotalWeightKg);
    const recAvgW = recCount > 0 ? Number((recTotalW / recCount).toFixed(2)) : 0;

    try {
      await confirmTransfer({
        id: activeTransfer.id,
        data: {
          receivedCount: recCount,
          receivedTotalWeightKg: recTotalW,
          receivedAvgWeightKg: recAvgW,
          transitMortalityCount: Number(transitMortalityCount),
          mode,
          targetBatchId: mode === 'EXISTING_BATCH' ? targetBatchId : null,
          newBatchName: mode === 'NEW_BATCH' ? newBatchName : null,
          newBatchStage,
          genetics: 'DanBred / PIC',
          targetWeightKg: newBatchStage === 'NURSERY' ? 30 : 115,
          placements: placements.map((p) => ({
            unitId: p.unitId,
            headcount: Number(p.headcount),
          })),
        },
      }).unwrap();
      setActiveTransfer(null);
      setMsg('Приймання підтверджено, тварин розміщено по відділеннях!');
    } catch (e: unknown) {
      setErr((e as { data?: { error?: string } })?.data?.error ?? 'Помилка');
    }
  }

  const receiverUnits = activeTransfer
    ? (allUnits?.filter((u) => u.farmId === activeTransfer.toFarmId) ?? [])
    : [];
  const receiverBatches = activeTransfer
    ? (batches?.filter(
        (b) => b.farmId === activeTransfer.toFarmId && b.status === 'ACTIVE',
      ) ?? [])
    : [];

  return (
    <DashboardShell>
      <h1 className="text-2xl font-bold text-slate-900">
        Міжфермові переміщення
      </h1>
      <p className="mt-1 text-sm text-slate-500">
        Відправлення тварин з однієї ферми та підтвердження приймання на іншій
        (з урахуванням падежу в дорозі та мульти-розміщення)
      </p>

      {msg && (
        <div className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
          {msg}
        </div>
      )}
      {err && (
        <div className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {err}
        </div>
      )}

      {activeTransfer && (
        <form
          onSubmit={handleConfirm}
          className="mt-6 rounded-xl border-2 border-amber-400 bg-amber-50 p-6"
        >
          <h2 className="text-lg font-bold text-amber-900">
            Підтвердження приймання: {activeTransfer.fromFarmName} →{' '}
            {activeTransfer.toFarmName}
          </h2>
          <p className="text-xs text-amber-800">
            Відправлено: {activeTransfer.sentCount} гол.,{' '}
            {activeTransfer.sentTotalWeightKg} кг (сер.{' '}
            {activeTransfer.sentAvgWeightKg} кг) •{' '}
            {activeTransfer.sourceBatchName}
          </p>

          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <div>
              <label className="block text-xs font-medium">
                Фактично прийнято (голів)
              </label>
              <input
                type="number"
                value={receivedCount}
                onChange={(e) => setReceivedCount(e.target.value)}
                className="mt-1 w-full rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium">
                Фактична жива вага (кг)
              </label>
              <input
                type="number"
                step="0.1"
                value={receivedTotalWeightKg}
                onChange={(e) => setReceivedTotalWeightKg(e.target.value)}
                className="mt-1 w-full rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium">
                Загинуло в дорозі (голів)
              </label>
              <input
                type="number"
                value={transitMortalityCount}
                onChange={(e) => setTransitMortalityCount(e.target.value)}
                className="mt-1 w-full rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <div>
              <label className="block text-xs font-medium">Куди зарахувати</label>
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value as typeof mode)}
                className="mt-1 w-full rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm"
              >
                <option value="NEW_BATCH">
                  Створити нову партію (як на фермі-відправнику)
                </option>
                <option value="EXISTING_BATCH">Додати в існуючу партію</option>
              </select>
            </div>
            {mode === 'NEW_BATCH' ? (
              <>
                <div>
                  <label className="block text-xs font-medium">Назва партії</label>
                  <input
                    value={newBatchName}
                    onChange={(e) => setNewBatchName(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium">Тип партії</label>
                  <select
                    value={newBatchStage}
                    onChange={(e) =>
                      setNewBatchStage(e.target.value as ProductionStage)
                    }
                    className="mt-1 w-full rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="NURSERY">Дорощування</option>
                    <option value="FINISHING">Відгодівля</option>
                  </select>
                </div>
              </>
            ) : (
              <div>
                <label className="block text-xs font-medium">Існуюча партія</label>
                <select
                  value={targetBatchId || receiverBatches[0]?.id || ''}
                  onChange={(e) => setTargetBatchId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm"
                >
                  {receiverBatches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.code} — {b.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="mt-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-amber-900">
                Розміщення по відділеннях (сума має дорівнювати {receivedCount} гол.):
              </p>
              <button
                type="button"
                onClick={() =>
                  setPlacements((prev) => [
                    ...prev,
                    { unitId: receiverUnits[0]?.id ?? '', headcount: '0' },
                  ])
                }
                className="text-xs font-semibold text-amber-900 underline"
              >
                + Додати відділення
              </button>
            </div>
            <div className="mt-2 space-y-2">
              {placements.map((p, idx) => (
                <div key={idx} className="flex gap-2">
                  <select
                    value={p.unitId}
                    onChange={(e) => {
                      const next = [...placements];
                      next[idx].unitId = e.target.value;
                      setPlacements(next);
                    }}
                    className="flex-1 rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm"
                  >
                    {receiverUnits.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.code})
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    value={p.headcount}
                    onChange={(e) => {
                      const next = [...placements];
                      next[idx].headcount = e.target.value;
                      setPlacements(next);
                    }}
                    className="w-28 rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm"
                    placeholder="Голів"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 flex gap-3">
            <button className="rounded-lg bg-emerald-700 px-5 py-2 text-sm font-semibold text-white">
              Підтвердити приймання
            </button>
            <button
              type="button"
              onClick={() => setActiveTransfer(null)}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm"
            >
              Скасувати
            </button>
          </div>
        </form>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <form
          onSubmit={handleCreateTransfer}
          className="h-fit rounded-xl border border-slate-200 bg-white p-5"
        >
          <h2 className="font-bold text-slate-900">Відправити на іншу ферму</h2>
          <div className="mt-3 space-y-3">
            <select
              value={effectiveFromFarm}
              onChange={(e) => setFromFarmId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {farms?.map((f) => (
                <option key={f.id} value={f.id}>
                  З ферми: {f.name}
                </option>
              ))}
            </select>
            <select
              value={fromBatchId}
              onChange={(e) => setFromBatchId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="">Без привʼязки до партії</option>
              {fromFarmBatches?.map((b) => (
                <option key={b.id} value={b.id}>
                  Партія: {b.code} ({b.currentCount} гол.)
                </option>
              ))}
            </select>
            <select
              value={effectiveToFarm}
              onChange={(e) => setToFarmId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {farms
                ?.filter((f) => f.id !== effectiveFromFarm)
                .map((f) => (
                  <option key={f.id} value={f.id}>
                    На ферму: {f.name}
                  </option>
                ))}
            </select>
            <select
              value={animalType}
              onChange={(e) => setAnimalType(e.target.value as AnimalType)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {Object.entries(ANIMAL_TYPE_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  Тип: {v}
                </option>
              ))}
            </select>
            <select
              value={pigCategory || pigCategories?.[0]?.name || ''}
              onChange={(e) => setPigCategory(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {pigCategories?.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
            <input
              type="number"
              value={sentCount}
              onChange={(e) => setSentCount(e.target.value)}
              placeholder="Кількість голів"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              required
            />
            <input
              type="number"
              step="0.1"
              value={sentTotalWeightKg}
              onChange={(e) => setSentTotalWeightKg(e.target.value)}
              placeholder="Загальна жива вага (кг)"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              required
            />
            <button className="w-full rounded-lg bg-emerald-700 py-2 text-sm font-semibold text-white">
              Сформувати переміщення
            </button>
          </div>
        </form>

        <div className="lg:col-span-2 space-y-3">
          {transfers?.map((t) => (
            <div
              key={t.id}
              className="rounded-xl border border-slate-200 bg-white p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      t.status === 'PENDING'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {t.status === 'PENDING' ? 'Очікує підтвердження' : 'Підтверджено'}
                  </span>
                  <h3 className="mt-1 font-bold text-slate-900">
                    {t.fromFarmName} → {t.toFarmName}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {ANIMAL_TYPE_LABELS[t.animalType]} • {t.pigCategory}
                    {t.sourceBatchName ? ` • Партія: ${t.sourceBatchName}` : ''}
                  </p>
                </div>
                {t.status === 'PENDING' && (
                  <button
                    onClick={() => openConfirm(t)}
                    className="rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700"
                  >
                    Підтвердити приймання →
                  </button>
                )}
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-3 text-xs">
                <div>
                  Відправлено: <strong>{t.sentCount} гол.</strong>
                </div>
                <div>
                  Жива вага: <strong>{t.sentTotalWeightKg} кг</strong>
                </div>
                <div>
                  Середня вага: <strong>{t.sentAvgWeightKg} кг</strong>
                </div>
              </div>
              {t.status === 'CONFIRMED' && (
                <p className="mt-2 text-xs text-emerald-700">
                  Прийнято: {t.receivedCount} гол. ({t.receivedTotalWeightKg} кг),
                  падіж у дорозі: {t.transitMortalityCount} гол.
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    </DashboardShell>
  );
}
