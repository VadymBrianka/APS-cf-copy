import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const ALL_PERMISSIONS = [
  'MANAGE_HOLDINGS',
  'MANAGE_FARMS',
  'MANAGE_ROLES',
  'MANAGE_USERS',
  'MANAGE_STRUCTURE',
  'MANAGE_DICTIONARIES',
  'MANAGE_BATCHES',
  'TRANSFER_BETWEEN_FARMS',
  'RECORD_MORTALITY',
  'RECORD_MEDICAL',
  'VIEW_REPORTS',
];

async function main() {
  let org = await prisma.organization.findUnique({
    where: { slug: 'demo-agro' },
    include: { users: true },
  });

  if (!org) {
    const passwordHash = await bcrypt.hash('DemoPass123', 12);
    org = await prisma.organization.create({
      data: {
        name: 'АгроСвинокомплекс "Поділля"',
        slug: 'demo-agro',
        plan: 'PRO',
        users: {
          create: {
            email: 'demo@agropulse.ua',
            phone: '+380671234567',
            passwordHash,
            fullName: 'Коваленко Олександр Іванович',
            shortName: 'О. Коваленко',
            role: 'OWNER',
            accessLevel: 'SYSTEM_ADMIN',
          },
        },
      },
      include: { users: true },
    });
  }

  const user = org.users[0];
  if (user && user.accessLevel !== 'SYSTEM_ADMIN') {
    await prisma.user.update({
      where: { id: user.id },
      data: {
        accessLevel: 'SYSTEM_ADMIN',
        phone: user.phone ?? '+380671234567',
        shortName: user.shortName ?? 'О. Коваленко',
      },
    });
  }

  const existingHolding = await prisma.holding.findFirst({
    where: { organizationId: org.id },
  });
  if (existingHolding) {
    console.log('Seed data (holdings/farms/units) already exists, skipping.');
    return;
  }

  const holding = await prisma.holding.create({
    data: {
      organizationId: org.id,
      name: 'АгроХолдинг "Поділля"',
      code: 'HLD-PODILLYA',
    },
  });

  const farm1 = await prisma.farm.create({
    data: {
      holdingId: holding.id,
      name: 'Ферма №1 (Репродуктор та Дорощування)',
      code: 'FRM-01',
      address: 'Вінницька обл., с. Яблунівка',
    },
  });

  const farm2 = await prisma.farm.create({
    data: {
      holdingId: holding.id,
      name: 'Ферма №2 (Відгодівельний комплекс)',
      code: 'FRM-02',
      address: 'Вінницька обл., с. Степове',
    },
  });

  const sysRole = await prisma.roleTemplate.create({
    data: {
      name: 'Адміністратор системи',
      description: 'Повний доступ до всіх холдингів, ферм, ролей та довідників',
      level: 'SYSTEM_ADMIN',
      holdingId: holding.id,
      permissions: ALL_PERMISSIONS,
    },
  });

  await prisma.roleTemplate.createMany({
    data: [
      {
        name: 'Адміністратор холдингу',
        description: 'Керування фермами, користувачами та довідниками холдингу',
        level: 'HOLDING_ADMIN',
        holdingId: holding.id,
        permissions: [
          'MANAGE_FARMS',
          'MANAGE_ROLES',
          'MANAGE_USERS',
          'MANAGE_STRUCTURE',
          'MANAGE_DICTIONARIES',
          'MANAGE_BATCHES',
          'TRANSFER_BETWEEN_FARMS',
          'RECORD_MORTALITY',
          'RECORD_MEDICAL',
          'VIEW_REPORTS',
        ],
      },
      {
        name: 'Адміністратор ферми',
        description: 'Структура ферми, користувачі ферми, партії та переміщення',
        level: 'FARM_ADMIN',
        holdingId: holding.id,
        permissions: [
          'MANAGE_USERS',
          'MANAGE_STRUCTURE',
          'MANAGE_BATCHES',
          'TRANSFER_BETWEEN_FARMS',
          'RECORD_MORTALITY',
          'RECORD_MEDICAL',
          'VIEW_REPORTS',
        ],
      },
      {
        name: 'Ветлікар',
        description: 'Ветеринарні обробки, падіж, довідники захворювань',
        level: 'USER',
        holdingId: holding.id,
        permissions: ['RECORD_MORTALITY', 'RECORD_MEDICAL', 'VIEW_REPORTS'],
      },
      {
        name: 'Економіст / Бухгалтер',
        description: 'Перегляд звітів, конверсії корму та міжфермових переміщень',
        level: 'USER',
        holdingId: holding.id,
        permissions: ['VIEW_REPORTS'],
      },
    ],
  });

  await prisma.userAccessGrant.create({
    data: {
      userId: user.id,
      holdingId: holding.id,
      roleTemplateId: sysRole.id,
    },
  });

  // Hierarchical structure for Farm 1
  const f1Territory = await prisma.farmUnit.create({
    data: {
      farmId: farm1.id,
      name: 'Виробнича зона А',
      code: 'F1-TER-A',
      unitType: 'TERRITORY',
      animalType: 'NURSERY',
      capacity: 1500,
      qrCode: 'AGRO:UNIT:F1-TER-A',
    },
  });

  const f1Building = await prisma.farmUnit.create({
    data: {
      farmId: farm1.id,
      parentId: f1Territory.id,
      name: 'Корпус Дорощування №1',
      code: 'F1-BLD-1',
      unitType: 'BUILDING',
      animalType: 'NURSERY',
      capacity: 1000,
      qrCode: 'AGRO:UNIT:F1-BLD-1',
    },
  });

  const f1Barn = await prisma.farmUnit.create({
    data: {
      farmId: farm1.id,
      parentId: f1Building.id,
      name: 'Стайня 1.1',
      code: 'F1-BRN-11',
      unitType: 'BARN',
      animalType: 'NURSERY',
      capacity: 500,
      qrCode: 'AGRO:UNIT:F1-BRN-11',
    },
  });

  const f1Sec1 = await prisma.farmUnit.create({
    data: {
      farmId: farm1.id,
      parentId: f1Barn.id,
      name: 'Сектор S1',
      code: 'F1-SEC-S1',
      unitType: 'SECTOR',
      animalType: 'NURSERY',
      capacity: 250,
      qrCode: 'AGRO:UNIT:F1-SEC-S1',
    },
  });

  const f1Sec2 = await prisma.farmUnit.create({
    data: {
      farmId: farm1.id,
      parentId: f1Barn.id,
      name: 'Сектор S2',
      code: 'F1-SEC-S2',
      unitType: 'SECTOR',
      animalType: 'NURSERY',
      capacity: 250,
      qrCode: 'AGRO:UNIT:F1-SEC-S2',
    },
  });

  // Hierarchical structure for Farm 2
  const f2Building = await prisma.farmUnit.create({
    data: {
      farmId: farm2.id,
      name: 'Корпус Відгодівлі №1',
      code: 'F2-BLD-1',
      unitType: 'BUILDING',
      animalType: 'FINISHING',
      capacity: 2000,
      qrCode: 'AGRO:UNIT:F2-BLD-1',
    },
  });

  const f2Sec1 = await prisma.farmUnit.create({
    data: {
      farmId: farm2.id,
      parentId: f2Building.id,
      name: 'Сектор Відгодівлі A',
      code: 'F2-SEC-A',
      unitType: 'SECTOR',
      animalType: 'FINISHING',
      capacity: 600,
      qrCode: 'AGRO:UNIT:F2-SEC-A',
    },
  });

  const f2Sec2 = await prisma.farmUnit.create({
    data: {
      farmId: farm2.id,
      parentId: f2Building.id,
      name: 'Сектор Відгодівлі B',
      code: 'F2-SEC-B',
      unitType: 'SECTOR',
      animalType: 'FINISHING',
      capacity: 600,
      qrCode: 'AGRO:UNIT:F2-SEC-B',
    },
  });

  // Dictionaries
  await prisma.dictionaryItem.createMany({
    data: [
      { organizationId: org.id, holdingId: holding.id, type: 'MORTALITY_TYPE', name: 'Респіраторна інфекція', code: 'M-RESP' },
      { organizationId: org.id, holdingId: holding.id, type: 'MORTALITY_TYPE', name: 'Травма / Задавлення', code: 'M-INJ' },
      { organizationId: org.id, holdingId: holding.id, type: 'MORTALITY_TYPE', name: 'Гіпотрофія / Слабкість', code: 'M-WEAK' },
      { organizationId: org.id, holdingId: holding.id, type: 'DISEASE', name: 'ПРРС (PRRS)', code: 'D-PRRS' },
      { organizationId: org.id, holdingId: holding.id, type: 'DISEASE', name: 'Мікоплазмоз', code: 'D-MYCO' },
      { organizationId: org.id, holdingId: holding.id, type: 'PIG_CATEGORY', name: 'Поросята на дорощуванні (7-30 кг)', code: 'CAT-NUR' },
      { organizationId: org.id, holdingId: holding.id, type: 'PIG_CATEGORY', name: 'Свині на відгодівлі (30-115 кг)', code: 'CAT-FIN' },
      { organizationId: org.id, holdingId: holding.id, type: 'INSEMINATION_TYPE', name: 'Штучне осіменіння (ШО)', code: 'INS-AI' },
      { organizationId: org.id, holdingId: holding.id, type: 'OFFSPRING_TYPE', name: 'Товарний гібрид F1/F2', code: 'OFF-HYB' },
    ],
  });

  const now = new Date();
  const daysAgo = (days: number) =>
    new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

  const nurseryBatch = await prisma.batch.upsert({
    where: {
      organizationId_code: { organizationId: org.id, code: 'NUR-2026-01' },
    },
    update: {
      farmId: farm1.id,
      placements: {
        create: [
          { unitId: f1Sec1.id, headcount: 140 },
          { unitId: f1Sec2.id, headcount: 136 },
        ],
      },
    },
    create: {
      organizationId: org.id,
      farmId: farm1.id,
      code: 'NUR-2026-01',
      name: 'Партія Дорощування #01 (DanBred)',
      stage: 'NURSERY',
      status: 'ACTIVE',
      genetics: 'DanBred YL x Duroc',
      initialCount: 280,
      currentCount: 276,
      mortalityCount: 4,
      avgStartWeightKg: 7.2,
      currentAvgWeightKg: 24.5,
      targetWeightKg: 30.0,
      totalFeedConsumedKg: 6450,
      startDate: daysAgo(32),
      expectedEndDate: daysAgo(-14),
      placements: {
        create: [
          { unitId: f1Sec1.id, headcount: 140 },
          { unitId: f1Sec2.id, headcount: 136 },
        ],
      },
    },
  });

  await prisma.batch.upsert({
    where: {
      organizationId_code: { organizationId: org.id, code: 'FIN-2026-04' },
    },
    update: {
      farmId: farm2.id,
      placements: {
        create: [
          { unitId: f2Sec1.id, headcount: 224 },
          { unitId: f2Sec2.id, headcount: 220 },
        ],
      },
    },
    create: {
      organizationId: org.id,
      farmId: farm2.id,
      code: 'FIN-2026-04',
      name: 'Партія Відгодівлі #04 (PIC)',
      stage: 'FINISHING',
      status: 'ACTIVE',
      genetics: 'PIC 337 x Camborough',
      initialCount: 450,
      currentCount: 444,
      mortalityCount: 6,
      avgStartWeightKg: 29.5,
      currentAvgWeightKg: 86.4,
      targetWeightKg: 115.0,
      totalFeedConsumedKg: 67800,
      startDate: daysAgo(62),
      expectedEndDate: daysAgo(-28),
      placements: {
        create: [
          { unitId: f2Sec1.id, headcount: 224 },
          { unitId: f2Sec2.id, headcount: 220 },
        ],
      },
    },
  });

  await prisma.interFarmTransfer.create({
    data: {
      fromFarmId: farm1.id,
      fromUnitId: f1Sec1.id,
      fromBatchId: nurseryBatch.id,
      sourceBatchName: nurseryBatch.name,
      toFarmId: farm2.id,
      animalType: 'NURSERY',
      pigCategory: 'Поросята на дорощуванні (7-30 кг)',
      sentCount: 60,
      sentTotalWeightKg: 1680,
      sentAvgWeightKg: 28.0,
      status: 'PENDING',
      notes: 'Планове відвантаження на відгодівлю у Ферму №2',
      createdById: user.id,
    },
  });

  console.log('Extended seed completed successfully.');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
