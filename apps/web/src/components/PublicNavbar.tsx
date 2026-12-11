import Link from 'next/link';

export function PublicNavbar() {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5">
        <Link href="/" className="flex items-center gap-2 font-bold text-slate-900">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-700 text-sm text-white">
            AP
          </span>
          <span className="text-lg">AgroPulse</span>
        </Link>
        <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex">
          <Link href="/features" className="hover:text-emerald-700">
            Можливості
          </Link>
          <Link href="/pricing" className="hover:text-emerald-700">
            Тарифи
          </Link>
          <Link href="/dashboard" className="hover:text-emerald-700">
            Кабінет
          </Link>
        </nav>
        <div className="flex items-center gap-3">
          <Link
            href="/login"
            className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Увійти
          </Link>
          <Link
            href="/register"
            className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
          >
            Спробувати
          </Link>
        </div>
      </div>
    </header>
  );
}
