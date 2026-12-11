'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useDispatch, useSelector } from 'react-redux';
import { logout, type RootState } from '@farm/store';
import { ACCESS_LEVEL_LABELS } from '@farm/ui';
import {
  ArrowLeftRight,
  BookOpen,
  Building2,
  LayoutDashboard,
  LogOut,
  PiggyBank,
  Shield,
  TrendingUp,
} from 'lucide-react';

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const dispatch = useDispatch();
  const { isAuthenticated, user } = useSelector((s: RootState) => s.auth);

  useEffect(() => {
    if (!isAuthenticated) {
      router.replace('/login');
    }
  }, [isAuthenticated, router]);

  if (!isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-slate-500">
        Перевірка авторизації...
      </div>
    );
  }

  const navItems = [
    { href: '/dashboard', label: 'Огляд KPI', icon: LayoutDashboard },
    { href: '/dashboard/nursery', label: 'Дорощування', icon: PiggyBank },
    { href: '/dashboard/finishing', label: 'Відгодівля', icon: TrendingUp },
    { href: '/dashboard/transfers', label: 'Міжфермові переміщення', icon: ArrowLeftRight },
    { href: '/dashboard/structure', label: 'Структура ферм', icon: Building2 },
    { href: '/dashboard/dictionaries', label: 'Довідники', icon: BookOpen },
    { href: '/dashboard/admin', label: 'Адміністрування', icon: Shield },
  ];

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="hidden w-64 flex-col border-r border-slate-200 bg-white md:flex">
        <div className="border-b border-slate-200 px-5 py-4">
          <Link href="/dashboard" className="text-lg font-bold text-emerald-700">
            AgroPulse
          </Link>
          <p className="truncate text-xs text-slate-500">
            {user?.organizationName || 'Господарство'}
          </p>
        </div>
        <nav className="flex-1 space-y-1 p-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${
                  active
                    ? 'bg-emerald-50 text-emerald-800'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-slate-200 p-4">
          <div className="mb-3 text-xs">
            <p className="font-semibold text-slate-800">
              {user?.shortName || user?.fullName}
            </p>
            <p className="text-slate-500">
              {user?.accessLevel
                ? ACCESS_LEVEL_LABELS[user.accessLevel]
                : user?.role}
            </p>
          </div>
          <button
            onClick={() => {
              dispatch(logout());
              router.push('/login');
            }}
            className="flex w-full items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <LogOut className="h-3.5 w-3.5" />
            Вийти
          </button>
        </div>
      </aside>

      <main className="flex-1 p-6 md:p-8">{children}</main>
    </div>
  );
}
