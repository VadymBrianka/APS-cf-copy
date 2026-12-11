import type { FastifyInstance } from 'fastify';
import {
  createFarmUnitSchema,
  updateFarmUnitSchema,
} from '@farm/validation';
import { prisma } from '../lib/prisma.js';
import { authenticate, requirePermission } from '../middleware/auth.js';

async function checkUnitHasLinkedRecords(unitId: string): Promise<boolean> {
  const [placements, mortalities, transfers, childrenCount] =
    await Promise.all([
      prisma.batchPlacement.count({ where: { unitId } }),
      prisma.mortalityRecord.count({ where: { unitId } }),
      prisma.interFarmTransfer.count({ where: { fromUnitId: unitId } }),
      prisma.farmUnit.count({ where: { parentId: unitId } }),
    ]);
  return placements + mortalities + transfers + childrenCount > 0;
}

export async function structureRoutes(app: FastifyInstance): Promise<void> {
  app.addHook('preHandler', authenticate);

  app.get('/', async (request) => {
    const query = request.query as { farmId?: string };
    const units = await prisma.farmUnit.findMany({
      where: {
        farm: { holding: { organizationId: request.user.organizationId } },
        ...(query.farmId ? { farmId: query.farmId } : {}),
      },
      include: {
        placements: {
          where: { batch: { status: 'ACTIVE' } },
          select: { headcount: true },
        },
        _count: {
          select: {
            placements: true,
            mortalities: true,
            outgoingTransfers: true,
            children: true,
          },
        },
      },
      orderBy: [{ createdAt: 'asc' }],
    });

    return units.map((u) => ({
      id: u.id,
      farmId: u.farmId,
      parentId: u.parentId,
      name: u.name,
      code: u.code,
      unitType: u.unitType,
      animalType: u.animalType,
      capacity: u.capacity,
      qrCode: u.qrCode,
      occupiedCount: u.placements.reduce((s, p) => s + p.headcount, 0),
      hasLinkedRecords:
        u._count.placements +
          u._count.mortalities +
          u._count.outgoingTransfers +
          u._count.children >
        0,
    }));
  });

  app.post(
    '/',
    { preHandler: requirePermission('MANAGE_STRUCTURE') },
    async (request, reply) => {
      const parsed = createFarmUnitSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({ error: parsed.error.flatten() });
      }
      const data = parsed.data;

      const farm = await prisma.farm.findFirst({
        where: {
          id: data.farmId,
          holding: { organizationId: request.user.organizationId },
        },
      });
      if (!farm) {
        return reply.status(404).send({ error: 'Ферму не знайдено' });
      }

      if (data.parentId) {
        const parent = await prisma.farmUnit.findFirst({
          where: { id: data.parentId, farmId: farm.id },
        });
        if (!parent) {
          return reply
            .status(404)
            .send({ error: 'Батьківське відділення не знайдено на цій фермі' });
        }
      }

      const codeUpper = data.code.toUpperCase();
      const created = await prisma.farmUnit.create({
        data: {
          farmId: farm.id,
          parentId: data.parentId ?? null,
          name: data.name,
          code: codeUpper,
          unitType: data.unitType,
          animalType: data.animalType,
          capacity: data.capacity,
          qrCode: `AGRO:UNIT:${farm.code}:${codeUpper}`,
        },
      });

      return reply.status(201).send({
        ...created,
        occupiedCount: 0,
        hasLinkedRecords: false,
      });
    },
  );

  app.patch(
    '/:id',
    { preHandler: requirePermission('MANAGE_STRUCTURE') },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const parsed = updateFarmUnitSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({ error: parsed.error.flatten() });
      }

      const unit = await prisma.farmUnit.findFirst({
        where: {
          id,
          farm: { holding: { organizationId: request.user.organizationId } },
        },
      });
      if (!unit) {
        return reply.status(404).send({ error: 'Відділення не знайдено' });
      }

      const hasLinked = await checkUnitHasLinkedRecords(id);
      if (hasLinked) {
        return reply.status(409).send({
          error:
            'Неможливо редагувати відділення: у базі є повʼязані записи (розміщення партій, смерті, переміщення або дочірні відділення). Спочатку видаліть повʼязані записи.',
        });
      }

      const updated = await prisma.farmUnit.update({
        where: { id },
        data: {
          ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
          ...(parsed.data.code !== undefined
            ? { code: parsed.data.code.toUpperCase() }
            : {}),
          ...(parsed.data.unitType !== undefined
            ? { unitType: parsed.data.unitType }
            : {}),
          ...(parsed.data.animalType !== undefined
            ? { animalType: parsed.data.animalType }
            : {}),
          ...(parsed.data.capacity !== undefined
            ? { capacity: parsed.data.capacity }
            : {}),
          ...(parsed.data.parentId !== undefined
            ? { parentId: parsed.data.parentId }
            : {}),
        },
      });

      return {
        ...updated,
        occupiedCount: 0,
        hasLinkedRecords: false,
      };
    },
  );

  app.delete(
    '/:id',
    { preHandler: requirePermission('MANAGE_STRUCTURE') },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const unit = await prisma.farmUnit.findFirst({
        where: {
          id,
          farm: { holding: { organizationId: request.user.organizationId } },
        },
      });
      if (!unit) {
        return reply.status(404).send({ error: 'Відділення не знайдено' });
      }

      const hasLinked = await checkUnitHasLinkedRecords(id);
      if (hasLinked) {
        return reply.status(409).send({
          error:
            'Неможливо видалити відділення: у базі є повʼязані записи або дочірні відділення. Спочатку видаліть їх.',
        });
      }

      await prisma.farmUnit.delete({ where: { id } });
      return { deleted: true, id };
    },
  );
}
