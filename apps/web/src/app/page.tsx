import Link from 'next/link';
import { PublicNavbar } from '@/components/PublicNavbar';
import { BarChart3, QrCode, ShieldCheck, Smartphone, WifiOff } from 'lucide-react';

export default function HomePage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'AgroPulse',
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web, iOS, Android',
    description:
      'Альтернатива CloudFarms для управління дорощуванням та відгодівлею свиней з офлайн-додатком.',
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <PublicNavbar />

      <main>
        <section className="mx-auto max-w-6xl px-4 py-16 md:py-24">
          <div className="max-w-3xl">
            <span className="inline-block rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-emerald-800">
              Сучасна альтернатива CloudFarms
            </span>
            <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-slate-900 md:text-5xl">
              Точний облік <span className="text-emerald-700">дорощування</span> та{' '}
              <span className="text-amber-600">відгодівлі</span> в єдиній системі
            </h1>
            <p className="mt-5 text-lg text-slate-600">
              Контролюйте ADG, конверсію корму (FCR), падіж, ветеринарні обробки та
              переміщення партій між корпусами. Веб-кабінет для керівництва та
              офлайн-додаток для операторів у свинарнику.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                href="/register"
                className="rounded-xl bg-emerald-700 px-6 py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800"
              >
                Створити господарство
              </Link>
              <Link
                href="/login"
                className="rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                Демо-кабінет
              </Link>
            </div>
          </div>
        </section>

        <section className="border-t border-slate-200 bg-white py-16">
          <div className="mx-auto grid max-w-6xl gap-6 px-4 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 p-6">
              <BarChart3 className="h-8 w-8 text-emerald-700" />
              <h2 className="mt-4 text-lg font-bold text-slate-900">
                Дорощування та Відгодівля
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Автоматичний розрахунок ADG (г/доба), FCR, збереженості та безшовне
                переведення партій з дорощування на відгодівлю.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 p-6">
              <WifiOff className="h-8 w-8 text-sky-600" />
              <h2 className="mt-4 text-lg font-bold text-slate-900">
                Офлайн-робота в корпусах
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Вносьте зважування, витрату корму та падіж навіть без інтернету.
                Ідемпотентна синхронізація автоматично відправить дані при появі
                мережі.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 p-6">
              <QrCode className="h-8 w-8 text-amber-600" />
              <h2 className="mt-4 text-lg font-bold text-slate-900">
                QR-сканер, GPS та Пуші
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Мобільний додаток на Expo фіксує координати подій, сканує QR-коди
                станків та попереджає про терміни каренції.
              </p>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-14">
          <div className="flex flex-col items-start justify-between gap-6 rounded-2xl bg-slate-900 p-8 text-white md:flex-row md:items-center">
            <div className="flex items-start gap-4">
              <ShieldCheck className="mt-1 h-8 w-8 shrink-0 text-emerald-400" />
              <div>
                <h3 className="text-xl font-bold">Мультитенантна безпека та Docker</h3>
                <p className="mt-1 text-sm text-slate-300">
                  Ізоляція даних кожного господарства, ролі (Owner, Manager, Vet,
                  Operator), аудит-лог та розгортання в Docker за 1 хвилину.
                </p>
              </div>
            </div>
            <Link
              href="/features"
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-500"
            >
              <Smartphone className="h-4 w-4" />
              Детальніше про платформу
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
