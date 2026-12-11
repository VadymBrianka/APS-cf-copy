'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useSelector } from 'react-redux';
import type { ProductionStage } from '@farm/types';
import { createBatchSchema } from '@farm/validation';
import {
  useCreateBatchMutation,
  useGetBatchesQuery,
  useGetFarmUnitsQuery,
  useGetFarmsQuery,
  type RootState,
} from '@farm/store';
import {
  STAGE_LABELS,
  calculateProgressPercent,
  formatAdgGrams,
  formatFcr,
  formatPercent,
  formatWeightKg,
} from '@farm/ui';

export function BatchStageView({ stage }: { stage: ProductionStage }) {
  const { selectedHoldingId, selectedFarmId } = useSelector(
    (s: RootState) => s.auth,
  );
  const { data: batches, isLoading } = useGetBatchesQuery({
    stage,
    holdingId: selectedHoldingId ?? undefined,
    farmId: selectedFarmId ?? undefined,
  });
  const { data: farms } = useGetFarmsQuery();
  const [farmId, setFarmId] = useState('');
  const activeFarmId = farmId || selectedFarmId || farms?.[0]?.id || '';

  const { data: units } = useGetFarmUnitsQuery(
    activeFarmId ? { farmId: activeFarmId } : undefined,
    { skip: !activeFarmId },
  );
  const [createBatch, { isLoading: isCreating }] = useCreateBatchMutation();

  const [showForm, setShowForm] = useState(false);
  const [code, setCode] = useState(
    stage === 'NURSERY' ? 'NUR-2026-02' : 'FIN-2026-05',
  );
  const [name, setName] = useState('');
  const [genetics, setGenetics] = useState('DanBred YL x Duroc');
  const [initialCount, setInitialCount] = useState('300');
  const [avgStartWeightKg, setAvgStartWeightKg] = useState(
    stage === 'NURSERY' ? '7.5' : '30.0',
  );
  const [targetWeightKg, setTargetWeightKg] = useState(
    stage === 'NURSERY' ? '30.0' : '115.0',
  );
  const [placements, setPlacements] = useState<
    Array<{ unitId: string; headcount: string }>
  >([]);
  const [error, setError] = useState<string | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const validPlacements =
      placements.length > 0
        ? placements.map((p) => ({
            unitId: p.unitId,
            headcount: Number(p.headcount),
          }))
        : units?.[0]
          ? [{ unitId: units[0].id, headcount: Number(initialCount) }]
          : undefined;

    const parsed = createBatchSchema.safeParse({
      code,
      name,
      stage,
      genetics,
      farmId: activeFarmId || null,
      placements: validPlacements,
      initialCount,
      avgStartWeightKg,
      targetWeightKg,
      startDate: new Date().toISOString().slice(0, 10),
    });

    if (!parsed.success) {
      setError(parsed.error.errors[0]?.message ?? 'Помилка валідації');
      return;
    }

    try {
      await createBatch(parsed.data).unwrap();
      setShowForm(false);
      setName('');
      setPlacements([]);
    } catch (err: unknown) {
      const apiErr = err as { data?: { error?: string } };
      setError(apiErr?.data?.error ?? 'Не вдалося створити партію');
    }
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Етап: {STAGE_LABELS[stage]}
          </h1>
          <p className="text-sm text-slate-500">
            {stage === 'NURSERY'
              ? 'Партії дорощування з розміщенням в одному або декількох відділеннях'
              : 'Партії відгодівлі з контролем росту, FCR та переміщеннями'}
          </p>
        </div>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
        >
          {showForm ? 'Скасувати' : `+ Нова партія (${STAGE_LABELS[stage]})`}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="mb-8 rounded-xl border border-slate-200 bg-white p-6"
        >
          <h2 className="mb-4 text-base font-bold text-slate-900">
            Створити партію
          </h2>
          {error && (
            <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}
          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-600">
                Код
              </label>
              <input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">
                Назва
              </label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Партія #02"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">
                Ферма
              </label>
              <select
                value={activeFarmId}
                onChange={(e) => {
                  setFarmId(e.target.value);
                  setPlacements([]);
                }}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {farms?.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">
                Початкове поголівʼя
              </label>
              <input
                type="number"
                value={initialCount}
                onChange={(e) => setInitialCount(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">
                Середня вага старту (кг)
              </label>
              <input
                type="number"
                step="0.1"
                value={avgStartWeightKg}
                onChange={(e) => setAvgStartWeightKg(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">
                Цільова вага (кг)
              </label>
              <input
                type="number"
                step="0.1"
                value={targetWeightKg}
                onChange={(e) => setTargetWeightKg(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                required
              />
            </div>
          </div>

          <div className="mt-4 rounded-lg bg-slate-50 p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">
                Розміщення по приміщеннях (необовʼязково — можна в декількох):
              </span>
              <button
                type="button"
                onClick={() =>
                  setPlacements((prev) => [
                    ...prev,
                    { unitId: units?.[0]?.id ?? '', headcount: initialCount },
                  ])
                }
                className="text-xs font-semibold text-emerald-700 underline"
              >
                + Додати приміщення
              </button>
            </div>
            {placements.map((p, idx) => (
              <div key={idx} className="mt-2 flex gap-2">
                <select
                  value={p.unitId}
                  onChange={(e) => {
                    const next = [...placements];
                    next[idx].unitId = e.target.value;
                    setPlacements(next);
                  }}
                  className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                >
                  {units?.map((u) => (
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
                  className="w-28 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                />
              </div>
            ))}
          </div>

          <div className="mt-4 flex items-center justify-between">
            <input
              value={genetics}
              onChange={(e) => setGenetics(e.target.value)}
              placeholder="Генетика"
              className="w-64 rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={isCreating}
              className="rounded-lg bg-emerald-700 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
            >
              {isCreating ? 'Збереження...' : 'Зберегти партію'}
            </button>
          </div>
        </form>
      )}

      {isLoading ? (
        <p className="text-sm text-slate-500">Завантаження партій...</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {batches?.map((b) => {
            const progress = calculateProgressPercent(
              b.avgStartWeightKg,
              b.currentAvgWeightKg,
              b.targetWeightKg,
            );
            return (
              <div
                key={b.id}
                className="rounded-xl border border-slate-200 bg-white p-5"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-xs font-semibold text-slate-500">
                      {b.code} • {b.farmName ?? b.barnName}
                    </span>
                    <h3 className="text-lg font-bold text-slate-900">
                      {b.name}
                    </h3>
                  </div>
                  <Link
                    href={`/dashboard/batches/${b.id}`}
                    className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-200"
                  >
                    Деталі →
                  </Link>
                </div>

                {b.placements && b.placements.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {b.placements.map((p) => (
                      <span
                        key={p.id}
                        className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-700"
                      >
                        {p.unitName}: {p.headcount} гол.
                      </span>
                    ))}
                  </div>
                )}

                <div className="mt-4 grid grid-cols-4 gap-2 text-center text-xs">
                  <div className="rounded-lg bg-slate-50 p-2">
                    <p className="text-slate-500">Голів</p>
                    <p className="mt-0.5 font-bold text-slate-900">
                      {b.currentCount}
                    </p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-2">
                    <p className="text-slate-500">Вага</p>
                    <p className="mt-0.5 font-bold text-slate-900">
                      {formatWeightKg(b.currentAvgWeightKg)}
                    </p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-2">
                    <p className="text-slate-500">ADG</p>
                    <p className="mt-0.5 font-bold text-emerald-700">
                      {formatAdgGrams(b.adgGrams)}
                    </p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-2">
                    <p className="text-slate-500">FCR / Падіж</p>
                    <p className="mt-0.5 font-bold text-slate-900">
                      {formatFcr(b.fcr)} / {formatPercent(b.mortalityRate)}
                    </p>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="mb-1 flex justify-between text-xs text-slate-500">
                    <span>Прогрес до цілі ({b.targetWeightKg} кг)</span>
                    <span>{progress}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full ${
                        stage === 'NURSERY' ? 'bg-sky-600' : 'bg-amber-500'
                      }`}
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
