import type { Metadata } from 'next';
import Link from 'next/link';
import { PublicNavbar } from '@/components/PublicNavbar';

export const metadata: Metadata = {
  title: 'Тарифи',
  description: 'Прозорі тарифи для ферм різного масштабу з підтримкою Apple Pay та Google Pay.',
};

const plans = [
  {
    name: 'Starter',
    price: '$49/міс',
    desc: 'До 2 000 голів на дорощуванні та відгодівлі',
    features: ['Веб-кабінет + SEO-портал', 'Мобільний додаток (Offline)', 'До 5 користувачів'],
  },
  {
    name: 'Pro',
    price: '$149/міс',
    desc: 'До 15 000 голів, мультикорпусний облік',
    features: ['Усе зі Starter', 'QR-сканування станків', 'Ветеринарні алерти каренції', 'Apple / Google Pay'],
    highlighted: true,
  },
  {
    name: 'Enterprise',
    price: 'Індивідуально',
    desc: 'Необмежене поголівʼя та власний Docker-контур',
    features: ['On-premise Docker / K8s', 'Аудит-лог та SSO', 'Пріоритетна підтримка'],
  },
];

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNavbar />
      <main className="mx-auto max-w-6xl px-4 py-14">
        <h1 className="text-center text-3xl font-extrabold text-slate-900">
          Тарифні плани
        </h1>
        <p className="mt-3 text-center text-slate-600">
          Оплата карткою, безготівково або через Apple Pay / Google Pay у мобільному додатку.
        </p>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {plans.map((p) => (
            <div
              key={p.name}
              className={`rounded-2xl border bg-white p-6 ${
                p.highlighted
                  ? 'border-emerald-600 ring-2 ring-emerald-600/20'
                  : 'border-slate-200'
              }`}
            >
              <h2 className="text-lg font-bold text-slate-900">{p.name}</h2>
              <p className="mt-2 text-3xl font-extrabold text-emerald-700">{p.price}</p>
              <p className="mt-2 text-sm text-slate-600">{p.desc}</p>
              <ul className="mt-6 space-y-2 text-sm text-slate-700">
                {p.features.map((f) => (
                  <li key={f}>✓ {f}</li>
                ))}
              </ul>
              <Link
                href="/register"
                className="mt-6 block rounded-xl bg-slate-900 py-2.5 text-center text-sm font-semibold text-white hover:bg-slate-800"
              >
                Обрати {p.name}
              </Link>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
