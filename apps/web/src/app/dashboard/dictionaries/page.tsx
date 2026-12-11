'use client';

import { useState } from 'react';
import {
  useCreateDictionaryItemMutation,
  useDeleteDictionaryItemMutation,
  useGetDictionariesQuery,
  useUpdateDictionaryItemMutation,
} from '@farm/store';
import type { DictionaryItem, DictionaryType } from '@farm/types';
import { DICTIONARY_TYPE_LABELS } from '@farm/ui';
import { DashboardShell } from '@/components/DashboardShell';

export default function DictionariesPage() {
  const [activeType, setActiveType] =
    useState<DictionaryType>('MORTALITY_TYPE');
  const { data: items } = useGetDictionariesQuery({ type: activeType });
  const [createItem] = useCreateDictionaryItemMutation();
  const [updateItem] = useUpdateDictionaryItemMutation();
  const [deleteItem] = useDeleteDictionaryItemMutation();

  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [editing, setEditing] = useState<DictionaryItem | null>(null);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    await createItem({
      type: activeType,
      name,
      code: code || null,
      description: description || null,
    }).unwrap();
    setName('');
    setCode('');
    setDescription('');
  }

  return (
    <DashboardShell>
      <h1 className="text-2xl font-bold text-slate-900">Довідники системи</h1>
      <p className="mt-1 text-sm text-slate-500">
        Типи смертей, причини смертей, захворювання, категорії свиней, тип
        осіменіння та потомства
      </p>

      <div className="mt-6 flex flex-wrap gap-2">
        {Object.entries(DICTIONARY_TYPE_LABELS).map(([k, label]) => (
          <button
            key={k}
            onClick={() => {
              setActiveType(k as DictionaryType);
              setEditing(null);
            }}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold ${
              activeType === k
                ? 'bg-emerald-700 text-white'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-3">
        <form
          onSubmit={handleAdd}
          className="h-fit rounded-xl border border-slate-200 bg-white p-5"
        >
          <h2 className="font-bold text-slate-900">
            Додати в «{DICTIONARY_TYPE_LABELS[activeType]}»
          </h2>
          <div className="mt-3 space-y-3">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Назва запису"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              required
            />
            <input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Код (необовʼязково)"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Опис"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <button className="w-full rounded-lg bg-emerald-700 py-2 text-sm font-semibold text-white">
              Додати запис
            </button>
          </div>
        </form>

        <div className="rounded-xl border border-slate-200 bg-white p-5 md:col-span-2">
          <h2 className="font-bold text-slate-900">
            {DICTIONARY_TYPE_LABELS[activeType]}
          </h2>
          {editing && (
            <div className="my-3 flex gap-2 rounded-lg bg-sky-50 p-3">
              <input
                value={editing.name}
                onChange={(e) =>
                  setEditing({ ...editing, name: e.target.value })
                }
                className="flex-1 rounded border px-2 py-1 text-sm"
              />
              <input
                value={editing.code ?? ''}
                onChange={(e) =>
                  setEditing({ ...editing, code: e.target.value })
                }
                placeholder="Код"
                className="w-24 rounded border px-2 py-1 text-sm"
              />
              <button
                onClick={async () => {
                  await updateItem({
                    id: editing.id,
                    data: { name: editing.name, code: editing.code },
                  }).unwrap();
                  setEditing(null);
                }}
                className="rounded bg-sky-700 px-3 py-1 text-xs font-semibold text-white"
              >
                Зберегти
              </button>
            </div>
          )}
          <div className="mt-3 divide-y divide-slate-100">
            {items?.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between py-3 text-sm"
              >
                <div>
                  <span className="font-semibold text-slate-900">
                    {item.name}
                  </span>
                  {item.code && (
                    <span className="ml-2 text-xs text-slate-500">
                      ({item.code})
                    </span>
                  )}
                  {item.description && (
                    <p className="text-xs text-slate-500">{item.description}</p>
                  )}
                </div>
                <div className="flex gap-3 text-xs font-medium">
                  <button
                    onClick={() => setEditing(item)}
                    className="text-sky-700 hover:underline"
                  >
                    Редагувати
                  </button>
                  <button
                    onClick={() => deleteItem(item.id)}
                    className="text-red-600 hover:underline"
                  >
                    Видалити
                  </button>
                </div>
              </div>
            ))}
            {items?.length === 0 && (
              <p className="py-4 text-sm text-slate-500">
                Записів у цьому довіднику ще немає.
              </p>
            )}
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
