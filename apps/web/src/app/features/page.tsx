import type { Metadata } from 'next';
import { PublicNavbar } from '@/components/PublicNavbar';

export const metadata: Metadata = {
  title: 'Можливості платформи',
  description:
    'Облік дорощування, відгодівлі, кормоконверсії FCR, ветеринарії та офлайн-синхронізація.',
};

export default function FeaturesPage() {
  const items = [
    {
      title: 'Етап Дорощування (Nursery)',
      desc: 'Контроль адаптації поросят після відлучення (7–30 кг), престартерні та стартерні раціони, щотижневі контрольні зважування.',
    },
    {
      title: 'Етап Відгодівлі (Finishing)',
      desc: 'Транзакційне переведення партій з дорощування на відгодівлю (30–115+ кг), моніторинг FCR та прогнозування дати реалізації.',
    },
    {
      title: 'Ветеринарний контроль та каренція',
      desc: 'Реєстрація вакцинацій та лікувань із автоматичним розрахунком терміну очікування (withdrawal period) перед забоєм.',
    },
    {
      title: 'Мобільні нативні функції',
      desc: 'QR-сканування станків камерою, геолокація операцій, Apple Pay / Google Pay для підписок та офлайн-черга мутацій.',
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNavbar />
      <main className="mx-auto max-w-5xl px-4 py-14">
        <h1 className="text-3xl font-extrabold text-slate-900">
          Можливості AgroPulse
        </h1>
        <p className="mt-3 text-slate-600">
          Спроєктовано спеціально для промислового вирощування та відгодівлі свиней.
        </p>
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {items.map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-slate-200 bg-white p-6"
            >
              <h2 className="text-lg font-bold text-slate-900">{item.title}</h2>
              <p className="mt-2 text-sm text-slate-600">{item.desc}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
