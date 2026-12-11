import type { FastifyInstance } from 'fastify';
import {
  changeBatchStageSchema,
  createBatchSchema,
  feedRecordSchema,
  medicalEventSchema,
  mortalityRecordSchema,
  moveAnimalsSchema,
  transferToFinishingSchema,
  weightRecordSchema,
} from '@farm/validation';
import { prisma } from '../lib/prisma.js';
import { computeBatchMetrics } from '../lib/metrics.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const batchIncludes = {
  farm: { select: { name: true } },
  barn: { select: { name: true } },
  pen: { select: { code: true } },
  placements: {
    include: {
      unit: { select: { name: true, code: true, unitType: true } },
    },
  },
};

export async function batchRoutes(app: FastifyInstance): Promise<void> {
  app.addHook('preHandler', authenticate);

  app.get('/', async (request) => {
    const query = request.query as {
      stage?: 'NURSERY' | 'FINISHING';
      farmId?: string;
    };
    const batches = await prisma.batch.findMany({
      where: {
        organizationId: request.user.organizationId,
        ...(query.stage ? { stage: query.stage } : {}),
        ...(query.farmId ? { farmId: query.farmId } : {}),
      },
      include: batchIncludes,
      orderBy: { createdAt: 'desc' },
    });

    return batches.map((b) => computeBatchMetrics(b));
  });

  app.get('/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const batch = await prisma.batch.findFirst({
      where: { id, organizationId: request.user.organizationId },
      include: {
        ...batchIncludes,
        weights: { orderBy: { recordedAt: 'desc' }, take: 50 },
        feeds: { orderBy: { recordedAt: 'desc' }, take: 50 },
        mortalities: {
          orderBy: { recordedAt: 'desc' },
          take: 50,
          include: { unit: { select: { name: true } } },
        },
        medicalEvents: { orderBy: { recordedAt: 'desc' }, take: 50 },
      },
    });

    if (!batch) {
      return reply.status(404).send({ error: 'Партію не знайдено' });
    }

    return {
      ...computeBatchMetrics(batch),
      weights: batch.weights.map((w) => ({
        ...w,
        recordedAt: w.recordedAt.toISOString(),
        location:
          w.latitude != null && w.longitude != null
            ? { latitude: w.latitude, longitude: w.longitude }
            : null,
      })),
      feeds: batch.feeds.map((f) => ({
        ...f,
        recordedAt: f.recordedAt.toISOString(),
        location:
          f.latitude != null && f.longitude != null
            ? { latitude: f.latitude, longitude: f.longitude }
            : null,
      })),
      mortalities: batch.mortalities.map((m) => ({
        ...m,
        unitName: m.unit?.name ?? null,
        recordedAt: m.recordedAt.toISOString(),
        location:
          m.latitude != null && m.longitude != null
            ? { latitude: m.latitude, longitude: m.longitude }
            : null,
      })),
      medicalEvents: batch.medicalEvents.map((me) => ({
        ...me,
        withdrawalUntil: me.withdrawalUntil
          ? me.withdrawalUntil.toISOString()
          : null,
        recordedAt: me.recordedAt.toISOString(),
      })),
    };
  });

  app.post(
    '/',
    { preHandler: requireRole(['OWNER', 'MANAGER']) },
    async (request, reply) => {
      const parsed = createBatchSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({ error: parsed.error.flatten() });
      }
      const data = parsed.data;
      const orgId = request.user.organizationId;

      if (data.placements && data.placements.length > 0) {
        const sum = data.placements.reduce((s, p) => s + p.headcount, 0);
        if (sum !== data.initialCount) {
          return reply.status(400).send({
            error: `Сума голів по відділеннях (${sum}) має дорівнювати початковому поголівʼю (${data.initialCount})`,
          });
        }
      }

      const created = await prisma.batch.create({
        data: {
          organizationId: orgId,
          farmId: data.farmId ?? null,
          code: data.code.toUpperCase(),
          name: data.name,
          stage: data.stage,
          genetics: data.genetics,
          barnId: data.barnId ?? null,
          penId: data.penId ?? null,
          initialCount: data.initialCount,
          currentCount: data.initialCount,
          avgStartWeightKg: data.avgStartWeightKg,
          currentAvgWeightKg: data.avgStartWeightKg,
          targetWeightKg: data.targetWeightKg,
          startDate: new Date(data.startDate),
          expectedEndDate: data.expectedEndDate
            ? new Date(data.expectedEndDate)
            : null,
          ...(data.placements && data.placements.length > 0
            ? {
                placements: {
                  create: data.placements.map((p) => ({
                    unitId: p.unitId,
                    headcount: p.headcount,
                  })),
                },
              }
            : {}),
        },
        include: batchIncludes,
      });

      await prisma.auditLog.create({
        data: {
          organizationId: orgId,
          userId: request.user.sub,
          action: 'BATCH_CREATED',
          entityType: 'Batch',
          entityId: created.id,
          metadata: { code: created.code, stage: created.stage },
        },
      });

      return reply.status(201).send(computeBatchMetrics(created));
    },
  );

  app.post(
    '/:id/stage',
    { preHandler: requireRole(['OWNER', 'MANAGER']) },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const parsed = changeBatchStageSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({ error: parsed.error.flatten() });
      }
      const data = parsed.data;
      const orgId = request.user.organizationId;

      const batch = await prisma.batch.findFirst({
        where: { id, organizationId: orgId },
      });
      if (!batch) {
        return reply.status(404).send({ error: 'Партію не знайдено' });
      }

      if (data.placements && data.placements.length > 0) {
        const sum = data.placements.reduce((s, p) => s + p.headcount, 0);
        if (sum !== batch.currentCount) {
          return reply.status(400).send({
            error: `Сума голів по відділеннях (${sum}) має дорівнювати поточному поголівʼю (${batch.currentCount})`,
          });
        }
      }

      const updated = await prisma.$transaction(async (tx) => {
        if (data.placements && data.placements.length > 0) {
          await tx.batchPlacement.deleteMany({ where: { batchId: id } });
          await tx.batchPlacement.createMany({
            data: data.placements.map((p) => ({
              batchId: id,
              unitId: p.unitId,
              headcount: p.headcount,
            })),
          });
        }
        return tx.batch.update({
          where: { id },
          data: {
            stage: data.targetStage,
            ...(data.targetWeightKg
              ? { targetWeightKg: data.targetWeightKg }
              : {}),
          },
          include: batchIncludes,
        });
      });

      return computeBatchMetrics(updated);
    },
  );

  app.post(
    '/move',
    { preHandler: requireRole(['OWNER', 'MANAGER']) },
    async (request, reply) => {
      const parsed = moveAnimalsSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({ error: parsed.error.flatten() });
      }
      const data = parsed.data;
      const orgId = request.user.organizationId;

      const [sourceBatch, targetBatch] = await Promise.all([
        prisma.batch.findFirst({
          where: { id: data.sourceBatchId, organizationId: orgId },
        }),
        prisma.batch.findFirst({
          where: { id: data.targetBatchId, organizationId: orgId },
        }),
      ]);

      if (!sourceBatch || !targetBatch) {
        return reply.status(404).send({ error: 'Партію не знайдено' });
      }

      const sourcePlacement = await prisma.batchPlacement.findUnique({
        where: {
          batchId_unitId: {
            batchId: data.sourceBatchId,
            unitId: data.sourceUnitId,
          },
        },
      });
      if (!sourcePlacement || sourcePlacement.headcount < data.count) {
        return reply.status(400).send({
          error: 'Недостатньо голів у вибраному відділенні партії-джерела',
        });
      }

      await prisma.$transaction(async (tx) => {
        const remUnit = sourcePlacement.headcount - data.count;
        if (remUnit === 0) {
          await tx.batchPlacement.delete({ where: { id: sourcePlacement.id } });
        } else {
          await tx.batchPlacement.update({
            where: { id: sourcePlacement.id },
            data: { headcount: remUnit },
          });
        }

        await tx.batchPlacement.upsert({
          where: {
            batchId_unitId: {
              batchId: data.targetBatchId,
              unitId: data.targetUnitId,
            },
          },
          update: { headcount: { increment: data.count } },
          create: {
            batchId: data.targetBatchId,
            unitId: data.targetUnitId,
            headcount: data.count,
          },
        });

        if (data.sourceBatchId !== data.targetBatchId) {
          const remBatch = sourceBatch.currentCount - data.count;
          await tx.batch.update({
            where: { id: data.sourceBatchId },
            data: {
              currentCount: remBatch,
              status: remBatch === 0 ? 'CLOSED' : 'ACTIVE',
            },
          });
          await tx.batch.update({
            where: { id: data.targetBatchId },
            data: {
              currentCount: { increment: data.count },
              initialCount: { increment: data.count },
            },
          });
        }

        await tx.auditLog.create({
          data: {
            organizationId: orgId,
            userId: request.user.sub,
            action: 'ANIMALS_MOVED',
            entityType: 'Batch',
            entityId: data.targetBatchId,
            metadata: data,
          },
        });
      });

      return { moved: true, count: data.count };
    },
  );

  app.post(
    '/:id/transfer',
    { preHandler: requireRole(['OWNER', 'MANAGER']) },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const parsed = transferToFinishingSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({ error: parsed.error.flatten() });
      }
      const data = parsed.data;
      const orgId = request.user.organizationId;

      const source = await prisma.batch.findFirst({
        where: { id, organizationId: orgId, status: 'ACTIVE' },
      });
      if (!source) {
        return reply.status(404).send({ error: 'Активну партію не знайдено' });
      }
      if (source.stage !== 'NURSERY') {
        return reply
          .status(400)
          .send({ error: 'Переведення можливе лише з етапу Дорощування' });
      }
      if (data.transferCount > source.currentCount) {
        return reply
          .status(400)
          .send({ error: 'Кількість переведення перевищує поточне поголівʼя' });
      }

      const result = await prisma.$transaction(async (tx) => {
        const remaining = source.currentCount - data.transferCount;
        const updatedSource = await tx.batch.update({
          where: { id: source.id },
          data: {
            currentCount: remaining,
            status: remaining === 0 ? 'CLOSED' : 'ACTIVE',
          },
          include: batchIncludes,
        });

        const suffix = Math.random().toString(36).slice(2, 5).toUpperCase();
        const createdTarget = await tx.batch.create({
          data: {
            organizationId: orgId,
            farmId: data.targetFarmId ?? source.farmId,
            code: `FIN-${source.code}-${suffix}`,
            name: `${source.name} → Відгодівля`,
            stage: 'FINISHING',
            status: 'ACTIVE',
            genetics: source.genetics,
            barnId: data.targetBarnId ?? null,
            penId: data.targetPenId ?? null,
            initialCount: data.transferCount,
            currentCount: data.transferCount,
            avgStartWeightKg: data.avgWeightKg,
            currentAvgWeightKg: data.avgWeightKg,
            targetWeightKg: data.targetFinishingWeightKg,
            startDate: new Date(),
            parentBatchId: source.id,
            ...(data.placements && data.placements.length > 0
              ? {
                  placements: {
                    create: data.placements.map((p) => ({
                      unitId: p.unitId,
                      headcount: p.headcount,
                    })),
                  },
                }
              : {}),
          },
          include: batchIncludes,
        });

        await tx.auditLog.create({
          data: {
            organizationId: orgId,
            userId: request.user.sub,
            action: 'BATCH_TRANSFERRED_TO_FINISHING',
            entityType: 'Batch',
            entityId: createdTarget.id,
            metadata: {
              sourceBatchId: source.id,
              transferCount: data.transferCount,
              avgWeightKg: data.avgWeightKg,
            },
          },
        });

        return { updatedSource, createdTarget };
      });

      return reply.status(201).send({
        sourceBatch: computeBatchMetrics(result.updatedSource),
        targetBatch: computeBatchMetrics(result.createdTarget),
      });
    },
  );

  app.post('/:id/weights', async (request, reply) => {
    const { id } = request.params as { id: string };
    const parsed = weightRecordSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: parsed.error.flatten() });
    }
    const data = parsed.data;
    const batch = await prisma.batch.findFirst({
      where: { id, organizationId: request.user.organizationId },
    });
    if (!batch) return reply.status(404).send({ error: 'Партію не знайдено' });

    const record = await prisma.$transaction(async (tx) => {
      const created = await tx.weightRecord.create({
        data: {
          batchId: id,
          sampleCount: data.sampleCount,
          avgWeightKg: data.avgWeightKg,
          minWeightKg: data.minWeightKg ?? null,
          maxWeightKg: data.maxWeightKg ?? null,
          latitude: data.location?.latitude ?? null,
          longitude: data.location?.longitude ?? null,
          notes: data.notes ?? null,
          recordedById: request.user.sub,
        },
      });
      await tx.batch.update({
        where: { id },
        data: { currentAvgWeightKg: data.avgWeightKg },
      });
      return created;
    });

    return reply.status(201).send({
      ...record,
      recordedAt: record.recordedAt.toISOString(),
    });
  });

  app.post('/:id/feeds', async (request, reply) => {
    const { id } = request.params as { id: string };
    const parsed = feedRecordSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: parsed.error.flatten() });
    }
    const data = parsed.data;
    const batch = await prisma.batch.findFirst({
      where: { id, organizationId: request.user.organizationId },
    });
    if (!batch) return reply.status(404).send({ error: 'Партію не знайдено' });

    const record = await prisma.$transaction(async (tx) => {
      const created = await tx.feedRecord.create({
        data: {
          batchId: id,
          feedType: data.feedType,
          quantityKg: data.quantityKg,
          costPerKg: data.costPerKg ?? null,
          latitude: data.location?.latitude ?? null,
          longitude: data.location?.longitude ?? null,
          notes: data.notes ?? null,
          recordedById: request.user.sub,
        },
      });
      await tx.batch.update({
        where: { id },
        data: {
          totalFeedConsumedKg: { increment: data.quantityKg },
        },
      });
      return created;
    });

    return reply.status(201).send({
      ...record,
      recordedAt: record.recordedAt.toISOString(),
    });
  });

  app.post('/:id/mortality', async (request, reply) => {
    const { id } = request.params as { id: string };
    const parsed = mortalityRecordSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: parsed.error.flatten() });
    }
    const data = parsed.data;
    const batch = await prisma.batch.findFirst({
      where: { id, organizationId: request.user.organizationId },
    });
    if (!batch) return reply.status(404).send({ error: 'Партію не знайдено' });

    if (data.count > batch.currentCount) {
      return reply
        .status(400)
        .send({ error: 'Кількість перевищує поточне поголівʼя' });
    }

    const record = await prisma.$transaction(async (tx) => {
      if (data.unitId) {
        const placement = await tx.batchPlacement.findUnique({
          where: { batchId_unitId: { batchId: id, unitId: data.unitId } },
        });
        if (placement) {
          const nextHead = Math.max(0, placement.headcount - data.count);
          if (nextHead === 0) {
            await tx.batchPlacement.delete({ where: { id: placement.id } });
          } else {
            await tx.batchPlacement.update({
              where: { id: placement.id },
              data: { headcount: nextHead },
            });
          }
        }
      }

      const created = await tx.mortalityRecord.create({
        data: {
          batchId: id,
          unitId: data.unitId ?? null,
          count: data.count,
          reason: data.reason,
          mortalityTypeName: data.mortalityTypeName ?? null,
          avgWeightKg: data.avgWeightKg ?? null,
          latitude: data.location?.latitude ?? null,
          longitude: data.location?.longitude ?? null,
          notes: data.notes ?? null,
          recordedById: request.user.sub,
        },
      });
      await tx.batch.update({
        where: { id },
        data: {
          currentCount: { decrement: data.count },
          mortalityCount: { increment: data.count },
        },
      });
      return created;
    });

    return reply.status(201).send({
      ...record,
      recordedAt: record.recordedAt.toISOString(),
    });
  });

  app.post(
    '/:id/medical',
    { preHandler: requireRole(['OWNER', 'MANAGER', 'VET']) },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const parsed = medicalEventSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({ error: parsed.error.flatten() });
      }
      const data = parsed.data;
      const batch = await prisma.batch.findFirst({
        where: { id, organizationId: request.user.organizationId },
      });
      if (!batch) return reply.status(404).send({ error: 'Партію не знайдено' });

      const withdrawalUntil =
        data.withdrawalDays > 0
          ? new Date(Date.now() + data.withdrawalDays * 24 * 60 * 60 * 1000)
          : null;

      const record = await prisma.medicalEvent.create({
        data: {
          batchId: id,
          eventType: data.eventType,
          medicationName: data.medicationName,
          dosage: data.dosage,
          withdrawalDays: data.withdrawalDays,
          withdrawalUntil,
          treatedCount: data.treatedCount,
          notes: data.notes ?? null,
          recordedById: request.user.sub,
        },
      });

      return reply.status(201).send({
        ...record,
        withdrawalUntil: record.withdrawalUntil
          ? record.withdrawalUntil.toISOString()
          : null,
        recordedAt: record.recordedAt.toISOString(),
      });
    },
  );
}
