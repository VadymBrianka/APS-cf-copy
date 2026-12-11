# AgroPulse — Альтернатива CloudFarms (Монорепозиторій)

Повноцінна платформа для обліку **дорощування** та **відгодівлі** свиней на базі **Turborepo**:
- **`apps/web`** — Next.js (App Router): публічні SEO-сторінки (`/`, `/features`, `/pricing`, `sitemap.xml`, `robots.txt`) + закритий кабінет (`/dashboard/*`).
- **`apps/mobile`** — Expo / React Native (Solito-ready): камера/QR-сканер, геолокація подій, Push-сповіщення, Apple Pay / Google Pay (`@stripe/stripe-react-native`), офлайн-черга мутацій з автоматичною синхронізацією.
- **`apps/api`** — Fastify + TypeScript + Prisma + PostgreSQL: мультитенантна ізоляція, JWT + RBAC (`OWNER`, `MANAGER`, `VET`, `OPERATOR`), Helmet, CORS, Rate Limiting, аудит-лог, ідемпотентний `/api/v1/sync/offline`.
- **`packages/`** — спільні пакети:
  - `@farm/types` — TypeScript типи та доменні моделі
  - `@farm/validation` — Zod-схеми форм та API
  - `@farm/store` — Redux Toolkit + RTK Query + Offline Queue
  - `@farm/ui` — дизайн-токени та форматери KPI (ADG, FCR, падіж)

## Швидкий старт у Docker (для сервера та локального тестування)

```bash
cp .env.example .env
docker compose up --build -d
```

Заповнення бази демо-даними (після підняття контейнерів):

```bash
docker compose exec api npx tsx apps/api/prisma/seed.ts
```

Демо-вхід: `demo@agropulse.ua` / `DemoPass123`

- Web (SEO + Кабінет): http://localhost:3000
- API Healthcheck: http://localhost:4000/health

## Локальна розробка без Docker для фронтенду

```bash
# Підняти лише PostgreSQL та Redis
docker compose up -d postgres redis

# Встановити залежності та згенерувати Prisma Client
npm install
npm run db:generate
npm run db:seed

# Запустити всі сервіси через Turborepo
npm run dev
```
