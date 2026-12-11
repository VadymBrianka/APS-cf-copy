'use client';

import { useState } from 'react';
import { useSelector } from 'react-redux';
import {
  useCreateAdminUserMutation,
  useCreateFarmMutation,
  useCreateHoldingMutation,
  useCreateRoleTemplateMutation,
  useDeleteAdminUserMutation,
  useDeleteFarmMutation,
  useDeleteHoldingMutation,
  useDeleteRoleTemplateMutation,
  useGetAdminUsersQuery,
  useGetFarmsQuery,
  useGetHoldingsQuery,
  useGetRoleTemplatesQuery,
  useUpdateAdminUserMutation,
  useUpdateFarmMutation,
  useUpdateHoldingMutation,
  useUpdateRoleTemplateMutation,
  type RootState,
} from '@farm/store';
import type {
  AccessLevel,
  Farm,
  Holding,
  Permission,
  RoleTemplate,
  User,
} from '@farm/types';
import { ACCESS_LEVEL_LABELS, PERMISSION_LABELS } from '@farm/ui';
import { DashboardShell } from '@/components/DashboardShell';

export default function AdminPage() {
  const currentUser = useSelector((s: RootState) => s.auth.user);
  const isSystemAdmin = currentUser?.accessLevel === 'SYSTEM_ADMIN';

  const { data: holdings } = useGetHoldingsQuery();
  const { data: farms } = useGetFarmsQuery();
  const { data: roles } = useGetRoleTemplatesQuery();
  const { data: users } = useGetAdminUsersQuery();

  const [createHolding] = useCreateHoldingMutation();
  const [updateHolding] = useUpdateHoldingMutation();
  const [deleteHolding] = useDeleteHoldingMutation();

  const [createFarm] = useCreateFarmMutation();
  const [updateFarm] = useUpdateFarmMutation();
  const [deleteFarm] = useDeleteFarmMutation();

  const [createRole] = useCreateRoleTemplateMutation();
  const [updateRole] = useUpdateRoleTemplateMutation();
  const [deleteRole] = useDeleteRoleTemplateMutation();

  const [createUser] = useCreateAdminUserMutation();
  const [updateUser] = useUpdateAdminUserMutation();
  const [deleteUser] = useDeleteAdminUserMutation();

  const [tab, setTab] = useState<'holdings' | 'roles' | 'users'>('holdings');
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  // Create forms
  const [hName, setHName] = useState('');
  const [hCode, setHCode] = useState('');
  const [fHoldingId, setFHoldingId] = useState('');
  const [fName, setFName] = useState('');
  const [fCode, setFCode] = useState('');
  const [fAddr, setFAddr] = useState('');

  const [rName, setRName] = useState('');
  const [rLevel, setRLevel] = useState<AccessLevel>('USER');
  const [rPerms, setRPerms] = useState<Permission[]>(['VIEW_REPORTS']);

  const [uPhone, setUPhone] = useState('');
  const [uEmail, setUEmail] = useState('');
  const [uFullName, setUFullName] = useState('');
  const [uShortName, setUShortName] = useState('');
  const [uPassword, setUPassword] = useState('');
  const [uLevel, setULevel] = useState<AccessLevel>('USER');
  const [uHoldingId, setUHoldingId] = useState('');
  const [uFarmId, setUFarmId] = useState('');
  const [uRoleId, setURoleId] = useState('');

  // Edit modals/inline state
  const [editHolding, setEditHolding] = useState<Holding | null>(null);
  const [editFarm, setEditFarm] = useState<Farm | null>(null);
  const [editRole, setEditRole] = useState<RoleTemplate | null>(null);
  const [editUser, setEditUser] = useState<User | null>(null);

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
        Повне редагування та видалення холдингів, ферм, ролей і користувачів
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
            {isSystemAdmin ? (
              <>
                <form
                  onSubmit={handleCreateHolding}
                  className="rounded-xl border border-slate-200 bg-white p-5"
                >
                  <h2 className="font-bold text-slate-900">
                    Створити холдинг (System Admin)
                  </h2>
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
                  <h2 className="font-bold text-slate-900">
                    Додати ферму в холдинг (System Admin)
                  </h2>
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
                      placeholder="Адреса"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                    <button className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white">
                      Створити ферму
                    </button>
                  </div>
                </form>
              </>
            ) : (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
                Створювати та редагувати холдинги і ферми може лише{' '}
                <strong>Адміністратор системи</strong>.
              </div>
            )}
          </div>

          <div className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="font-bold text-slate-900">Холдинги</h2>
              {editHolding && (
                <div className="my-3 flex gap-2 rounded-lg bg-sky-50 p-3">
                  <input
                    value={editHolding.name}
                    onChange={(e) =>
                      setEditHolding({ ...editHolding, name: e.target.value })
                    }
                    className="flex-1 rounded border px-2 py-1 text-sm"
                  />
                  <input
                    value={editHolding.code}
                    onChange={(e) =>
                      setEditHolding({ ...editHolding, code: e.target.value })
                    }
                    className="w-28 rounded border px-2 py-1 text-sm"
                  />
                  <button
                    onClick={async () => {
                      await updateHolding({
                        id: editHolding.id,
                        data: { name: editHolding.name, code: editHolding.code },
                      }).unwrap();
                      setEditHolding(null);
                      setMsg('Холдинг оновлено');
                    }}
                    className="rounded bg-sky-700 px-3 py-1 text-xs font-semibold text-white"
                  >
                    Зберегти
                  </button>
                </div>
              )}
              <ul className="mt-3 space-y-2 text-sm">
                {holdings?.map((h) => (
                  <li
                    key={h.id}
                    className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2"
                  >
                    <div>
                      <span className="font-semibold">{h.name}</span>
                      <span className="ml-2 text-xs text-slate-500">
                        {h.code} • Ферм: {h.farmsCount ?? 0}
                      </span>
                    </div>
                    {isSystemAdmin && (
                      <div className="flex gap-2 text-xs">
                        <button
                          onClick={() => setEditHolding(h)}
                          className="text-sky-700 hover:underline"
                        >
                          Редагувати
                        </button>
                        <button
                          onClick={() => deleteHolding(h.id)}
                          className="text-red-600 hover:underline"
                        >
                          Видалити
                        </button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="font-bold text-slate-900">Ферми</h2>
              {editFarm && (
                <div className="my-3 grid gap-2 rounded-lg bg-sky-50 p-3">
                  <input
                    value={editFarm.name}
                    onChange={(e) =>
                      setEditFarm({ ...editFarm, name: e.target.value })
                    }
                    className="rounded border px-2 py-1 text-sm"
                  />
                  <div className="flex gap-2">
                    <input
                      value={editFarm.code}
                      onChange={(e) =>
                        setEditFarm({ ...editFarm, code: e.target.value })
                      }
                      className="w-28 rounded border px-2 py-1 text-sm"
                    />
                    <input
                      value={editFarm.address ?? ''}
                      onChange={(e) =>
                        setEditFarm({ ...editFarm, address: e.target.value })
                      }
                      placeholder="Адреса"
                      className="flex-1 rounded border px-2 py-1 text-sm"
                    />
                    <button
                      onClick={async () => {
                        await updateFarm({
                          id: editFarm.id,
                          data: {
                            name: editFarm.name,
                            code: editFarm.code,
                            address: editFarm.address,
                          },
                        }).unwrap();
                        setEditFarm(null);
                        setMsg('Ферму оновлено');
                      }}
                      className="rounded bg-sky-700 px-3 py-1 text-xs font-semibold text-white"
                    >
                      Зберегти
                    </button>
                  </div>
                </div>
              )}
              <ul className="mt-3 space-y-2 text-sm">
                {farms?.map((f) => (
                  <li
                    key={f.id}
                    className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2"
                  >
                    <div>
                      <span className="font-semibold">{f.name}</span>
                      <span className="ml-2 text-xs text-slate-500">
                        {f.code}
                      </span>
                      <p className="text-xs text-slate-500">
                        {f.holdingName} {f.address ? `• ${f.address}` : ''}
                      </p>
                    </div>
                    {isSystemAdmin && (
                      <div className="flex gap-2 text-xs">
                        <button
                          onClick={() => setEditFarm(f)}
                          className="text-sky-700 hover:underline"
                        >
                          Редагувати
                        </button>
                        <button
                          onClick={() => deleteFarm(f.id)}
                          className="text-red-600 hover:underline"
                        >
                          Видалити
                        </button>
                      </div>
                    )}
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
            {editRole && (
              <div className="my-3 flex gap-2 rounded-lg bg-sky-50 p-3">
                <input
                  value={editRole.name}
                  onChange={(e) =>
                    setEditRole({ ...editRole, name: e.target.value })
                  }
                  className="flex-1 rounded border px-2 py-1 text-sm"
                />
                <button
                  onClick={async () => {
                    await updateRole({
                      id: editRole.id,
                      data: { name: editRole.name },
                    }).unwrap();
                    setEditRole(null);
                    setMsg('Роль оновлено');
                  }}
                  className="rounded bg-sky-700 px-3 py-1 text-xs font-semibold text-white"
                >
                  Зберегти
                </button>
              </div>
            )}
            <div className="mt-3 space-y-3">
              {roles?.map((r) => (
                <div key={r.id} className="rounded-lg bg-slate-50 p-3 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">{r.name}</span>
                    <div className="flex gap-2 text-xs">
                      <span className="text-slate-500">
                        {ACCESS_LEVEL_LABELS[r.level]}
                      </span>
                      <button
                        onClick={() => setEditRole(r)}
                        className="text-sky-700 hover:underline"
                      >
                        Редагувати
                      </button>
                      <button
                        onClick={() => deleteRole(r.id)}
                        className="text-red-600 hover:underline"
                      >
                        Видалити
                      </button>
                    </div>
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
              Права не можуть перевищувати ваш власний рівень доступу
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
            {editUser && (
              <div className="my-3 grid gap-2 rounded-lg bg-sky-50 p-3">
                <input
                  value={editUser.fullName}
                  onChange={(e) =>
                    setEditUser({ ...editUser, fullName: e.target.value })
                  }
                  placeholder="ПІП"
                  className="rounded border px-2 py-1 text-sm"
                />
                <div className="flex gap-2">
                  <input
                    value={editUser.shortName ?? ''}
                    onChange={(e) =>
                      setEditUser({ ...editUser, shortName: e.target.value })
                    }
                    placeholder="Скорочене імʼя"
                    className="flex-1 rounded border px-2 py-1 text-sm"
                  />
                  <input
                    value={editUser.phone ?? ''}
                    onChange={(e) =>
                      setEditUser({ ...editUser, phone: e.target.value })
                    }
                    placeholder="Телефон"
                    className="flex-1 rounded border px-2 py-1 text-sm"
                  />
                  <button
                    onClick={async () => {
                      await updateUser({
                        id: editUser.id,
                        data: {
                          fullName: editUser.fullName,
                          shortName: editUser.shortName ?? undefined,
                          phone: editUser.phone ?? undefined,
                        },
                      }).unwrap();
                      setEditUser(null);
                      setMsg('Користувача оновлено');
                    }}
                    className="rounded bg-sky-700 px-3 py-1 text-xs font-semibold text-white"
                  >
                    Зберегти
                  </button>
                </div>
              </div>
            )}
            <div className="mt-3 space-y-3">
              {users?.map((u) => (
                <div key={u.id} className="rounded-lg bg-slate-50 p-3 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-bold">
                      {u.fullName} ({u.shortName})
                    </span>
                    <div className="flex gap-2 text-xs">
                      <span className="text-emerald-700">
                        {ACCESS_LEVEL_LABELS[u.accessLevel]}
                      </span>
                      <button
                        onClick={() => setEditUser(u)}
                        className="text-sky-700 hover:underline"
                      >
                        Редагувати
                      </button>
                      <button
                        onClick={() => deleteUser(u.id)}
                        className="text-red-600 hover:underline"
                      >
                        Видалити
                      </button>
                    </div>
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
