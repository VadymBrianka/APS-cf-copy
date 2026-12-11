import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const existingOrg = await prisma.organization.findUnique({
    where: { slug: 'demo-agro' },
  });

  if (existingOrg) {
    console.log('Seed data already exists, skipping.');
    return;
  }

  const passwordHash = await bcrypt.hash('DemoPass123', 12);

  const org = await prisma.organization.create({
    data: {
      name: 'АгроСвинокомплекс "Поділля"',
      slug: 'demo-agro',
      plan: 'PRO',
      users: {
        create: {
          email: 'demo@agropulse.ua',
          passwordHash,
          fullName: 'Олександр Коваленко',
          role: 'OWNER',
        },
      },
    },
    include: { users: true },
  });

  const user = org.users[0];

  const nurseryBarn = await prisma.barn.create({
    data: {
      organizationId: org.id,
      name: 'Корпус Дорощування №1',
      code: 'NUR-01',
      type: 'NURSERY',
      capacity: 1200,
      pens: {
        create: [
          { code: 'N1-S1', qrCode: 'AGRO:PEN:N1-S1', capacity: 300 },
          { code: 'N1-S2', qrCode: 'AGRO:PEN:N1-S2', capacity: 300 },
        ],
      },
    },
    include: { pens: true },
  });

  const finishingBarn = await prisma.barn.create({
    data: {
      organizationId: org.id,
      name: 'Корпус Відгодівлі №2',
      code: 'FIN-02',
      type: 'FINISHING',
      capacity: 2000,
      pens: {
        create: [
          { code: 'F2-S1', qrCode: 'AGRO:PEN:F2-S1', capacity: 500 },
          { code: 'F2-S2', qrCode: 'AGRO:PEN:F2-S2', capacity: 500 },
        ],
      },
    },
    include: { pens: true },
  });

  const now = new Date();
  const daysAgo = (days: number) =>
    new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

  await prisma.batch.create({
    data: {
      organizationId: org.id,
      code: 'NUR-2026-01',
      name: 'Партія Дорощування #01 (DanBred)',
      stage: 'NURSERY',
      status: 'ACTIVE',
      genetics: 'DanBred YL x Duroc',
      barnId: nurseryBarn.id,
      penId: nurseryBarn.pens[0].id,
      initialCount: 280,
      currentCount: 276,
      mortalityCount: 4,
      avgStartWeightKg: 7.2,
      currentAvgWeightKg: 21.8,
      targetWeightKg: 30.0,
      totalFeedConsumedKg: 6450,
      startDate: daysAgo(32),
      expectedEndDate: daysAgo(-14),
      weights: {
        create: [
          {
            sampleCount: 30,
            avgWeightKg: 14.1,
            minWeightKg: 11.8,
            maxWeightKg: 16.5,
            recordedById: user.id,
            recordedAt: daysAgo(16),
          },
          {
            sampleCount: 35,
            avgWeightKg: 21.8,
            minWeightKg: 18.9,
            maxWeightKg: 24.4,
            recordedById: user.id,
            recordedAt: daysAgo(2),
          },
        ],
      },
      feeds: {
        create: [
          {
            feedType: 'Престартер ДК-51',
            quantityKg: 2450,
            costPerKg: 24.5,
            recordedById: user.id,
            recordedAt: daysAgo(20),
          },
          {
            feedType: 'Стартер ДК-52',
            quantityKg: 4000,
            costPerKg: 18.2,
            recordedById: user.id,
            recordedAt: daysAgo(5),
          },
        ],
      },
    },
  });

  await prisma.batch.create({
    data: {
      organizationId: org.id,
      code: 'FIN-2026-04',
      name: 'Партія Відгодівлі #04 (PIC)',
      stage: 'FINISHING',
      status: 'ACTIVE',
      genetics: 'PIC 337 x Camborough',
      barnId: finishingBarn.id,
      penId: finishingBarn.pens[0].id,
      initialCount: 450,
      currentCount: 444,
      mortalityCount: 6,
      avgStartWeightKg: 29.5,
      currentAvgWeightKg: 86.4,
      targetWeightKg: 115.0,
      totalFeedConsumedKg: 67800,
      startDate: daysAgo(62),
      expectedEndDate: daysAgo(-28),
      weights: {
        create: [
          {
            sampleCount: 40,
            avgWeightKg: 58.2,
            minWeightKg: 52.0,
            maxWeightKg: 64.5,
            recordedById: user.id,
            recordedAt: daysAgo(30),
          },
          {
            sampleCount: 45,
            avgWeightKg: 86.4,
            minWeightKg: 79.1,
            maxWeightKg: 94.0,
            recordedById: user.id,
            recordedAt: daysAgo(3),
          },
        ],
      },
      feeds: {
        create: [
          {
            feedType: 'Гроуер КК-55',
            quantityKg: 32800,
            costPerKg: 13.8,
            recordedById: user.id,
            recordedAt: daysAgo(32),
          },
          {
            feedType: 'Фінішер КК-58',
            quantityKg: 35000,
            costPerKg: 12.6,
            recordedById: user.id,
            recordedAt: daysAgo(4),
          },
        ],
      },
    },
  });

  console.log('Seed completed successfully. Demo login: demo@agropulse.ua / DemoPass123');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
