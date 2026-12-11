import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4">
      <h1 className="text-3xl font-bold text-slate-900">404 — Сторінку не знайдено</h1>
      <p className="mt-2 text-sm text-slate-600">
        Запитана сторінка не існує або була переміщена.
      </p>
      <Link
        href="/"
        className="mt-6 rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
      >
        На головну
      </Link>
    </div>
  );
}
