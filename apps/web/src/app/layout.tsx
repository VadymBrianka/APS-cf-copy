import type { Metadata } from 'next';
import { StoreProvider } from '@/components/StoreProvider';
import './globals.css';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'AgroPulse — Альтернатива CloudFarms для дорощування та відгодівлі',
    template: '%s | AgroPulse',
  },
  description:
    'Професійна платформа управління свинокомплексом: облік дорощування та відгодівлі, ADG, FCR, падіж, ветеринарія та офлайн-мобільний додаток.',
  keywords: [
    'CloudFarms альтернатива',
    'дорощування свиней',
    'відгодівля свиней',
    'облік свиноферми',
    'FCR',
    'ADG',
  ],
  openGraph: {
    type: 'website',
    locale: 'uk_UA',
    url: siteUrl,
    siteName: 'AgroPulse',
    title: 'AgroPulse — Управління дорощуванням та відгодівлею',
    description:
      'Повний контроль партій, кормів, приростів та ветеринарії з веб-кабінетом і офлайн-додатком.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="uk">
      <body>
        <StoreProvider>{children}</StoreProvider>
      </body>
    </html>
  );
}
