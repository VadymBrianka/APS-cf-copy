'use client';

import { useState } from 'react';
import {
  useCreateFarmUnitMutation,
  useDeleteFarmUnitMutation,
  useGetFarmUnitsQuery,
  useGetFarmsQuery,
  useUpdateFarmUnitMutation,
} from '@farm/store';
import type { AnimalType, FarmUnit, FarmUnitType } from '@farm/types';
import { ANIMAL_TYPE_LABELS, FARM_UNIT_TYPE_LABELS } from '@farm/ui';
import { DashboardShell } from '@/components/DashboardShell';

export default function StructurePage() {
  const { data: farms } = useGetFarmsQuery();
  const [selectedFarmId, setSelectedFarmId] = useState('');
  const activeFarmId = selectedFarmId || farms?.[0]?.id || '';

  const { data: units } = useGetFarmUnitsQuery(
    activeFarmId ? { farmId: activeFarmId } : undefined,
    { skip: !activeFarmId },
  );
  const [createUnit] = useCreateFarmUnitMutation();
  const [updateUnit] = useUpdateFarmUnitMutation();
  const [deleteUnit] = useDeleteFarmUnitMutation();

  const [parentId, setParentId] = useState('');
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [unitType, setUnitType] = useState<FarmUnitType>('SECTOR');
  const [animalType, setAnimalType] = useState<AnimalType>('NURSERY');
  const [capacity, setCapacity] = useState('250');

  const [editingUnit, setEditingUnit] = useState<FarmUnit | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setErr(null);
    try {
      await createUnit({
        farmId: activeFarmId,
        parentId: parentId || null,
        name,
        code,
        unitType,
        animalType,
        capacity: Number(capacity),
      }).unwrap();
      setName('');
      setCode('');
      setMsg('Відділення додано до структури');
    } catch (e: unknown) {
      setErr((e as { data?: { error?: string } })?.data?.error ?? 'Помилка');
    }
  }

  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!editingUnit) return;
    setMsg(null);
    setErr(null);
    try {
      await updateUnit({
        id: editingUnit.id,
        data: {
          name: editingUnit.name,
          code: editingUnit.code,
          unitType: editingUnit.unitType,
          animalType: editingUnit.animalType,
          capacity: editingUnit.capacity,
        },
      }).unwrap();
      setEditingUnit(null);
      setMsg('Відділення оновлено');
    } catch (e: unknown) {
      setErr((e as { data?: { error?: string } })?.data?.error ?? 'Заблоковано');
    }
  }

  async function handleDelete(id: string) {
    setMsg(null);
    setErr(null);
    try {
      await deleteUnit(id).unwrap();
      setMsg('Відділення видалено');
    } catch (e: unknown) {
      setErr((e as { data?: { error?: string } })?.data?.error ?? 'Заблоковано');
    }
  }

  function renderTree(parent: string | null, depth = 0): React.ReactNode {
    const children = (units ?? []).filter((u) => (u.parentId ?? null) === parent);
    if (children.length === 0) return null;
    return children.map((u) => (
      <div key={u.id} style={{ marginLeft: depth * 20 }} className="mt-2">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm">
          <div>
            <span className="mr-2 rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
              {FARM_UNIT_TYPE_LABELS[u.unitType]}
            </span>
            <span className="font-bold text-slate-900">{u.name}</span>
            <span className="ml-2 text-xs text-slate-500">({u.code})</span>
            <div className="mt-1 text-xs text-slate-500">
              Тварини: <strong>{ANIMAL_TYPE_LABELS[u.animalType]}</strong> •
              Зайнято: {u.occupiedCount}/{u.capacity} • QR: {u.qrCode}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {u.hasLinkedRecords ? (
              <span className="rounded bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800">
                🔒 Є повʼязані записи
              </span>
            ) : (
              <>
                <button
                  onClick={() => setEditingUnit(u)}
                  className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium hover:bg-slate-50"
                >
                  Редагувати
                </button>
                <button
                  onClick={() => handleDelete(u.id)}
                  className="rounded border border-red-200 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                >
                  Видалити
                </button>
              </>
            )}
          </div>
        </div>
        {renderTree(u.id, depth + 1)}
      </div>
    ));
  }

  return (
    <DashboardShell>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Ієрархічна структура ферми
          </h1>
          <p className="text-sm text-slate-500">
            Територія → Корпус → Стайня → Сектор → Місце (будь-який тип на будь-якому рівні)
          </p>
        </div>
        <select
          value={activeFarmId}
          onChange={(e) => setSelectedFarmId(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium"
        >
          {farms?.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name}
            </option>
          ))}
        </select>
      </div>

      {msg && (
        <div className="mb-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
          {msg}
        </div>
      )}
      {err && (
        <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {err}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <form
          onSubmit={handleCreate}
          className="h-fit rounded-xl border border-slate-200 bg-white p-5"
        >
          <h2 className="font-bold text-slate-900">Додати відділення</h2>
          <div className="mt-3 space-y-3">
            <select
              value={parentId}
              onChange={(e) => setParentId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="">Корінь ферми (верхній рівень)</option>
              {units?.map((u) => (
                <option key={u.id} value={u.id}>
                  Усередині: {u.name} ({FARM_UNIT_TYPE_LABELS[u.unitType]})
                </option>
              ))}
            </select>
            <select
              value={unitType}
              onChange={(e) => setUnitType(e.target.value as FarmUnitType)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {Object.entries(FARM_UNIT_TYPE_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  Тип відділення: {v}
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
                  Тип тварин: {v}
                </option>
              ))}
            </select>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Назва (напр. Сектор 3)"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              required
            />
            <input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Код (напр. SEC-03)"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              required
            />
            <input
              type="number"
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
              placeholder="Місткість (голів)"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <button className="w-full rounded-lg bg-emerald-700 py-2 text-sm font-semibold text-white">
              Додати відділення
            </button>
          </div>
        </form>

        <div className="lg:col-span-2">
          {editingUnit && (
            <form
              onSubmit={handleUpdate}
              className="mb-4 rounded-xl border border-sky-300 bg-sky-50 p-4"
            >
              <h3 className="font-bold text-sky-900">
                Редагування: {editingUnit.name}
              </h3>
              <div className="mt-3 grid gap-3 md:grid-cols-3">
                <input
                  value={editingUnit.name}
                  onChange={(e) =>
                    setEditingUnit({ ...editingUnit, name: e.target.value })
                  }
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <select
                  value={editingUnit.animalType}
                  onChange={(e) =>
                    setEditingUnit({
                      ...editingUnit,
                      animalType: e.target.value as AnimalType,
                    })
                  }
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {Object.entries(ANIMAL_TYPE_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  value={editingUnit.capacity}
                  onChange={(e) =>
                    setEditingUnit({
                      ...editingUnit,
                      capacity: Number(e.target.value),
                    })
                  }
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div className="mt-3 flex gap-2">
                <button className="rounded-lg bg-sky-700 px-4 py-1.5 text-xs font-semibold text-white">
                  Зберегти
                </button>
                <button
                  type="button"
                  onClick={() => setEditingUnit(null)}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-1.5 text-xs"
                >
                  Скасувати
                </button>
              </div>
            </form>
          )}
          <div>{renderTree(null)}</div>
        </div>
      </div>
    </DashboardShell>
  );
}
