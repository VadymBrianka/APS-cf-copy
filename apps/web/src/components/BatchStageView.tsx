'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { ProductionStage } from '@farm/types';
import { createBatchSchema } from '@farm/validation';
import {
  useCreateBatchMutation,
  useGetBarnsQuery,
  useGetBatchesQuery,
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
  const { data: batches, isLoading } = useGetBatchesQuery({ stage });
  const { data: barns } = useGetBarnsQuery();
  const [createBatch, { isLoading: isCreating }] = useCreateBatchMutation();

  const [showForm, setShowForm] = useState(false);
  const [code, setCode] = useState(stage === 'NURSERY' ? 'NUR-2026-02' : 'FIN-2026-05');
  const [name, setName] = useState('');
  const [genetics, setGenetics] = useState('DanBred YL x Duroc');
  const [barnId, setBarnId] = useState('');
  const [initialCount, setInitialCount] = useState('300');
  const [avgStartWeightKg, setAvgStartWeightKg] = useState(
    stage === 'NURSERY' ? '7.5' : '30.0',
  );
  const [targetWeightKg, setTargetWeightKg] = useState(
    stage === 'NURSERY' ? '30.0' : '115.0',
  );
  const [error, setError] = useState<string | null>(null);

  const stageBarns = barns?.filter(
    (b) => b.type === stage || b.type === 'MIXED',
  );

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const selectedBarnId = barnId || stageBarns?.[0]?.id || '';
    const parsed = createBatchSchema.safeParse({
      code,
      name,
      stage,
      genetics,
      barnId: selectedBarnId,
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
              ? 'Облік поросят від відлучення до переведення на відгодівлю (~7–30 кг)'
              : 'Контроль росту та кормоконверсії до реалізації (~30–115 кг)'}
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
              <label className="block text-xs font-medium text-slate-600">Код</label>
              <input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">Назва</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Партія #02"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">Корпус</label>
              <select
                value={barnId || stageBarns?.[0]?.id || ''}
                onChange={(e) => setBarnId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {stageBarns?.map((barn) => (
                  <option key={barn.id} value={barn.id}>
                    {barn.name} ({barn.occupiedCount}/{barn.capacity})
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
                      {b.code} • {b.barnName}
                    </span>
                    <h3 className="text-lg font-bold text-slate-900">{b.name}</h3>
                  </div>
                  <Link
                    href={`/dashboard/batches/${b.id}`}
                    className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-200"
                  >
                    Деталі →
                  </Link>
                </div>

                <div className="mt-4 grid grid-cols-4 gap-2 text-center text-xs">
                  <div className="rounded-lg bg-slate-50 p-2">
                    <p className="text-slate-500">Голів</p>
                    <p className="mt-0.5 font-bold text-slate-900">{b.currentCount}</p>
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
