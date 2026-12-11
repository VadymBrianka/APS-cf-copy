'use client';

import { useState } from 'react';
import {
  useCreateAdminUserMutation,
  useCreateFarmMutation,
  useCreateHoldingMutation,
  useCreateRoleTemplateMutation,
  useGetAdminUsersQuery,
  useGetFarmsQuery,
  useGetHoldingsQuery,
  useGetRoleTemplatesQuery,
} from '@farm/store';
import type { AccessLevel, Permission } from '@farm/types';
import { ACCESS_LEVEL_LABELS, PERMISSION_LABELS } from '@farm/ui';
import { DashboardShell } from '@/components/DashboardShell';

export default function AdminPage() {
  const { data: holdings } = useGetHoldingsQuery();
  const { data: farms } = useGetFarmsQuery();
  const { data: roles } = useGetRoleTemplatesQuery();
  const { data: users } = useGetAdminUsersQuery();

  const [createHolding] = useCreateHoldingMutation();
  const [createFarm] = useCreateFarmMutation();
  const [createRole] = useCreateRoleTemplateMutation();
  const [createUser] = useCreateAdminUserMutation();

  const [tab, setTab] = useState<'holdings' | 'roles' | 'users'>('holdings');
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  // Holding form
  const [hName, setHName] = useState('');
  const [hCode, setHCode] = useState('');

  // Farm form
  const [fHoldingId, setFHoldingId] = useState('');
  const [fName, setFName] = useState('');
  const [fCode, setFCode] = useState('');
  const [fAddr, setFAddr] = useState('');

  // Role form
  const [rName, setRName] = useState('');
  const [rLevel, setRLevel] = useState<AccessLevel>('USER');
  const [rPerms, setRPerms] = useState<Permission[]>(['VIEW_REPORTS']);

  // User form
  const [uPhone, setUPhone] = useState('');
  const [uEmail, setUEmail] = useState('');
  const [uFullName, setUFullName] = useState('');
  const [uShortName, setUShortName] = useState('');
  const [uPassword, setUPassword] = useState('');
  const [uLevel, setULevel] = useState<AccessLevel>('USER');
  const [uHoldingId, setUHoldingId] = useState('');
  const [uFarmId, setUFarmId] = useState('');
  const [uRoleId, setURoleId] = useState('');

  function togglePerm(p: Permission) {
    setRPerms((prev) =>
      prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p],
    );
  }

  async function handleCreateHolding(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setErr(null);
    try {
      await createHolding({ name: hName, code: hCode }).unwrap();
      setHName('');
      setHCode('');
      setMsg('Холдинг створено');
    } catch (e: unknown) {
      setErr((e as { data?: { error?: string } })?.data?.error ?? 'Помилка');
    }
  }

  async function handleCreateFarm(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setErr(null);
    try {
      await createFarm({
        holdingId: fHoldingId || holdings?.[0]?.id || '',
        name: fName,
        code: fCode,
        address: fAddr,
      }).unwrap();
      setFName('');
      setFCode('');
      setFAddr('');
      setMsg('Ферму створено');
    } catch (e: unknown) {
      setErr((e as { data?: { error?: string } })?.data?.error ?? 'Помилка');
    }
  }

  async function handleCreateRole(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setErr(null);
    try {
      await createRole({
        name: rName,
        level: rLevel,
        holdingId: holdings?.[0]?.id ?? null,
        permissions: rPerms,
      }).unwrap();
      setRName('');
      setMsg('Заготовлену роль створено');
    } catch (e: unknown) {
      setErr((e as { data?: { error?: string } })?.data?.error ?? 'Помилка');
    }
  }

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setErr(null);
    try {
      await createUser({
        phone: uPhone,
        email: uEmail,
        fullName: uFullName,
        shortName: uShortName,
        password: uPassword,
        accessLevel: uLevel,
        holdingId: uHoldingId || holdings?.[0]?.id || null,
        farmId: uFarmId || null,
        roleTemplateId: uRoleId || roles?.[0]?.id || '',
      }).unwrap();
      setUPhone('');
      setUEmail('');
      setUFullName('');
      setUShortName('');
      setUPassword('');
      setMsg('Користувача створено та надано доступ');
    } catch (e: unknown) {
      setErr((e as { data?: { error?: string } })?.data?.error ?? 'Помилка');
    }
  }

  return (
    <DashboardShell>
      <h1 className="text-2xl font-bold text-slate-900">
        Адміністрування системи
      </h1>
      <p className="mt-1 text-sm text-slate-500">
        Холдинги, ферми, заготовлені ролі та права доступу користувачів
      </p>

      <div className="mt-6 flex gap-2 border-b border-slate-200 pb-3">
        {[
          { id: 'holdings', label: 'Холдинги та ферми' },
          { id: 'roles', label: 'Заготовлені ролі' },
          { id: 'users', label: 'Користувачі та доступи' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as typeof tab)}
            className={`rounded-lg px-4 py-2 text-sm font-semibold ${
              tab === t.id
                ? 'bg-emerald-700 text-white'
                : 'bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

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

      {tab === 'holdings' && (
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <div className="space-y-6">
            <form
              onSubmit={handleCreateHolding}
              className="rounded-xl border border-slate-200 bg-white p-5"
            >
              <h2 className="font-bold text-slate-900">Створити холдинг</h2>
              <div className="mt-3 space-y-3">
                <input
                  value={hName}
                  onChange={(e) => setHName(e.target.value)}
                  placeholder="Назва холдингу"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  required
                />
                <input
                  value={hCode}
                  onChange={(e) => setHCode(e.target.value)}
                  placeholder="Код (напр. HLD-02)"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  required
                />
                <button className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white">
                  Створити холдинг
                </button>
              </div>
            </form>

            <form
              onSubmit={handleCreateFarm}
              className="rounded-xl border border-slate-200 bg-white p-5"
            >
              <h2 className="font-bold text-slate-900">Додати ферму в холдинг</h2>
              <div className="mt-3 space-y-3">
                <select
                  value={fHoldingId || holdings?.[0]?.id || ''}
                  onChange={(e) => setFHoldingId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  {holdings?.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name}
                    </option>
                  ))}
                </select>
                <input
                  value={fName}
                  onChange={(e) => setFName(e.target.value)}
                  placeholder="Назва ферми"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  required
                />
                <input
                  value={fCode}
                  onChange={(e) => setFCode(e.target.value)}
                  placeholder="Код (напр. FRM-03)"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  required
                />
                <input
                  value={fAddr}
                  onChange={(e) => setFAddr(e.target.value)}
                  placeholder="Адреса (необовʼязково)"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <button className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white">
                  Створити ферму
                </button>
              </div>
            </form>
          </div>

          <div className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="font-bold text-slate-900">Холдинги</h2>
              <ul className="mt-3 space-y-2 text-sm">
                {holdings?.map((h) => (
                  <li
                    key={h.id}
                    className="flex justify-between rounded-lg bg-slate-50 px-3 py-2"
                  >
                    <span className="font-semibold">{h.name}</span>
                    <span className="text-slate-500">
                      {h.code} • Ферм: {h.farmsCount ?? 0}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="font-bold text-slate-900">Ферми</h2>
              <ul className="mt-3 space-y-2 text-sm">
                {farms?.map((f) => (
                  <li
                    key={f.id}
                    className="rounded-lg bg-slate-50 px-3 py-2"
                  >
                    <div className="flex justify-between">
                      <span className="font-semibold">{f.name}</span>
                      <span className="text-slate-500">{f.code}</span>
                    </div>
                    <p className="text-xs text-slate-500">
                      {f.holdingName} {f.address ? `• ${f.address}` : ''}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {tab === 'roles' && (
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <form
            onSubmit={handleCreateRole}
            className="rounded-xl border border-slate-200 bg-white p-5"
          >
            <h2 className="font-bold text-slate-900">Створити заготовлену роль</h2>
            <div className="mt-3 space-y-3">
              <input
                value={rName}
                onChange={(e) => setRName(e.target.value)}
                placeholder="Назва ролі (напр. Зоотехнік)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                required
              />
              <select
                value={rLevel}
                onChange={(e) => setRLevel(e.target.value as AccessLevel)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {Object.entries(ACCESS_LEVEL_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
              <div className="space-y-1.5 pt-2">
                <p className="text-xs font-semibold text-slate-600">Права доступу:</p>
                {Object.entries(PERMISSION_LABELS).map(([perm, label]) => (
                  <label key={perm} className="flex items-center gap-2 text-xs">
                    <input
                      type="checkbox"
                      checked={rPerms.includes(perm as Permission)}
                      onChange={() => togglePerm(perm as Permission)}
                    />
                    {label}
                  </label>
                ))}
              </div>
              <button className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white">
                Зберегти роль
              </button>
            </div>
          </form>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="font-bold text-slate-900">Доступні ролі</h2>
            <div className="mt-3 space-y-3">
              {roles?.map((r) => (
                <div key={r.id} className="rounded-lg bg-slate-50 p-3 text-sm">
                  <div className="flex justify-between">
                    <span className="font-bold text-slate-900">{r.name}</span>
                    <span className="text-xs text-slate-500">
                      {ACCESS_LEVEL_LABELS[r.level]}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    {r.permissions.map((p) => PERMISSION_LABELS[p] ?? p).join(', ')}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'users' && (
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <form
            onSubmit={handleCreateUser}
            className="rounded-xl border border-slate-200 bg-white p-5"
          >
            <h2 className="font-bold text-slate-900">Створити користувача</h2>
            <p className="text-xs text-slate-500">
              Ви можете надавати права не вищі за ваш власний рівень
            </p>
            <div className="mt-3 space-y-3">
              <input
                value={uFullName}
                onChange={(e) => setUFullName(e.target.value)}
                placeholder="ПІП (Повністю)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                required
              />
              <input
                value={uShortName}
                onChange={(e) => setUShortName(e.target.value)}
                placeholder="Скорочене імʼя (напр. І. Петренко)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                required
              />
              <input
                value={uPhone}
                onChange={(e) => setUPhone(e.target.value)}
                placeholder="Телефон (+380...)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                required
              />
              <input
                type="email"
                value={uEmail}
                onChange={(e) => setUEmail(e.target.value)}
                placeholder="Email"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                required
              />
              <input
                type="password"
                value={uPassword}
                onChange={(e) => setUPassword(e.target.value)}
                placeholder="Пароль (мін. 8 символів)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                required
              />
              <select
                value={uLevel}
                onChange={(e) => setULevel(e.target.value as AccessLevel)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {Object.entries(ACCESS_LEVEL_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
              <select
                value={uRoleId || roles?.[0]?.id || ''}
                onChange={(e) => setURoleId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {roles?.map((r) => (
                  <option key={r.id} value={r.id}>
                    Роль: {r.name}
                  </option>
                ))}
              </select>
              <select
                value={uHoldingId || holdings?.[0]?.id || ''}
                onChange={(e) => setUHoldingId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {holdings?.map((h) => (
                  <option key={h.id} value={h.id}>
                    Холдинг: {h.name}
                  </option>
                ))}
              </select>
              <select
                value={uFarmId}
                onChange={(e) => setUFarmId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="">Весь холдинг (усі ферми)</option>
                {farms?.map((f) => (
                  <option key={f.id} value={f.id}>
                    Ферма: {f.name}
                  </option>
                ))}
              </select>
              <button className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white">
                Створити користувача
              </button>
            </div>
          </form>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="font-bold text-slate-900">Користувачі</h2>
            <div className="mt-3 space-y-3">
              {users?.map((u) => (
                <div key={u.id} className="rounded-lg bg-slate-50 p-3 text-sm">
                  <div className="flex justify-between">
                    <span className="font-bold">
                      {u.fullName} ({u.shortName})
                    </span>
                    <span className="text-xs text-emerald-700">
                      {ACCESS_LEVEL_LABELS[u.accessLevel]}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    {u.email} • {u.phone || 'Без телефону'}
                  </p>
                  {u.grants && u.grants.length > 0 && (
                    <p className="mt-1 text-xs text-slate-600">
                      Доступи:{' '}
                      {u.grants
                        .map(
                          (g) =>
                            `${g.roleTemplateName} (${g.farmName ?? g.holdingName ?? 'Система'})`,
                        )
                        .join('; ')}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
