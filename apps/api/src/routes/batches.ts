import type { FastifyInstance } from 'fastify';
import {
  batchMovementSchema,
  changeBatchStageSchema,
  createBatchSchema,
  feedRecordSchema,
  medicalEventSchema,
  mortalityRecordSchema,
  moveAnimalsSchema,
  saleRecordSchema,
  transferToFinishingSchema,
  weightRecordSchema,
} from '@farm/validation';
import { prisma } from '../lib/prisma.js';
import { computeBatchMetrics } from '../lib/metrics.js';
import { getActorName, getClientPlatform } from '../lib/requestMeta.js';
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
      holdingId?: string;
    };
    const batches = await prisma.batch.findMany({
      where: {
        organizationId: request.user.organizationId,
        ...(query.stage ? { stage: query.stage } : {}),
        ...(query.farmId
          ? { farmId: query.farmId }
          : query.holdingId
            ? { farm: { holdingId: query.holdingId } }
            : {}),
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
        weights: { orderBy: { recordedAt: 'desc' }, take: 100 },
        feeds: { orderBy: { recordedAt: 'desc' }, take: 100 },
        mortalities: {
          orderBy: { recordedAt: 'desc' },
          take: 100,
          include: { unit: { select: { name: true } } },
        },
        sales: { orderBy: { saleDate: 'desc' }, take: 100 },
        outgoingMovements: {
          orderBy: { movementDate: 'desc' },
          take: 100,
          include: {
            sourceBatch: { select: { code: true, name: true } },
            targetBatch: { select: { code: true, name: true } },
          },
        },
        incomingMovements: {
          orderBy: { movementDate: 'desc' },
          take: 100,
          include: {
            sourceBatch: { select: { code: true, name: true } },
            targetBatch: { select: { code: true, name: true } },
          },
        },
        medicalEvents: { orderBy: { recordedAt: 'desc' }, take: 50 },
      },
    });

    if (!batch) {
      return reply.status(404).send({ error: 'Партію не знайдено' });
    }

    const movements = [
      ...batch.outgoingMovements,
      ...batch.incomingMovements,
    ].sort(
      (a, b) => b.movementDate.getTime() - a.movementDate.getTime(),
    );

    return {
      ...computeBatchMetrics(batch),
      weights: batch.weights.map((w) => ({
        ...w,
        recordedAt: w.recordedAt.toISOString(),
        createdAt: w.createdAt.toISOString(),
        updatedAt: w.updatedAt.toISOString(),
        location:
          w.latitude != null && w.longitude != null
            ? { latitude: w.latitude, longitude: w.longitude }
            : null,
      })),
      feeds: batch.feeds.map((f) => ({
        ...f,
        recordedAt: f.recordedAt.toISOString(),
        createdAt: f.createdAt.toISOString(),
        updatedAt: f.updatedAt.toISOString(),
        location:
          f.latitude != null && f.longitude != null
            ? { latitude: f.latitude, longitude: f.longitude }
            : null,
      })),
      mortalities: batch.mortalities.map((m) => ({
        ...m,
        unitName: m.unit?.name ?? null,
        recordedAt: m.recordedAt.toISOString(),
        createdAt: m.createdAt.toISOString(),
        updatedAt: m.updatedAt.toISOString(),
        location:
          m.latitude != null && m.longitude != null
            ? { latitude: m.latitude, longitude: m.longitude }
            : null,
      })),
      sales: batch.sales.map((s) => ({
        ...s,
        saleDate: s.saleDate.toISOString(),
        createdAt: s.createdAt.toISOString(),
        updatedAt: s.updatedAt.toISOString(),
      })),
      movements: movements.map((mv) => ({
        id: mv.id,
        sourceBatchId: mv.sourceBatchId,
        sourceBatchCode: mv.sourceBatch.code,
        sourceBatchName: mv.sourceBatch.name,
        targetBatchId: mv.targetBatchId,
        targetBatchCode: mv.targetBatch.code,
        targetBatchName: mv.targetBatch.name,
        sourceUnitId: mv.sourceUnitId,
        targetUnitId: mv.targetUnitId,
        count: mv.count,
        totalWeightKg: mv.totalWeightKg,
        avgWeightKg: mv.avgWeightKg,
        notes: mv.notes,
        movementDate: mv.movementDate.toISOString(),
        recordedById: mv.recordedById,
        createdByName: mv.createdByName,
        updatedById: mv.updatedById,
        updatedByName: mv.updatedByName,
        createdPlatform: mv.createdPlatform,
        updatedPlatform: mv.updatedPlatform,
        createdAt: mv.createdAt.toISOString(),
        updatedAt: mv.updatedAt.toISOString(),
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

      const updated = await prisma.batch.update({
        where: { id },
        data: {
          stage: data.targetStage,
          ...(data.targetWeightKg
            ? { targetWeightKg: data.targetWeightKg }
            : {}),
        },
        include: batchIncludes,
      });

      return computeBatchMetrics(updated);
    },
  );

  // Batch-to-Batch & Unit-to-Unit Movements (with full audit + edit/delete)
  app.post('/movements', async (request, reply) => {
    const parsed = batchMovementSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: parsed.error.flatten() });
    }
    const data = parsed.data;
    const orgId = request.user.organizationId;
    const platform = getClientPlatform(request);
    const actorName = await getActorName(request.user.sub);

    const [src, tgt] = await Promise.all([
      prisma.batch.findFirst({ where: { id: data.sourceBatchId, organizationId: orgId } }),
      prisma.batch.findFirst({ where: { id: data.targetBatchId, organizationId: orgId } }),
    ]);
    if (!src || !tgt) {
      return reply.status(404).send({ error: 'Партію не знайдено' });
    }
    if (src.currentCount < data.count) {
      return reply.status(400).send({ error: 'Недостатньо голів у партії-джерелі' });
    }

    const mvDate = data.movementDate ? new Date(data.movementDate) : new Date();
    const avgW =
      data.avgWeightKg ??
      (data.totalWeightKg ? Number((data.totalWeightKg / data.count).toFixed(2)) : src.currentAvgWeightKg);
    const totalW = data.totalWeightKg ?? Number((avgW * data.count).toFixed(2));

    const created = await prisma.$transaction(async (tx) => {
      if (data.sourceUnitId) {
        const sp = await tx.batchPlacement.findUnique({
          where: { batchId_unitId: { batchId: src.id, unitId: data.sourceUnitId } },
        });
        if (sp) {
          const rem = Math.max(0, sp.headcount - data.count);
          if (rem === 0) await tx.batchPlacement.delete({ where: { id: sp.id } });
          else await tx.batchPlacement.update({ where: { id: sp.id }, data: { headcount: rem } });
        }
      }

      if (data.targetUnitId) {
        await tx.batchPlacement.upsert({
          where: { batchId_unitId: { batchId: tgt.id, unitId: data.targetUnitId } },
          update: { headcount: { increment: data.count } },
          create: { batchId: tgt.id, unitId: data.targetUnitId, headcount: data.count },
        });
      }

      if (src.id !== tgt.id) {
        const remSrc = src.currentCount - data.count;
        await tx.batch.update({
          where: { id: src.id },
          data: { currentCount: remSrc, status: remSrc === 0 ? 'CLOSED' : 'ACTIVE' },
        });
        await tx.batch.update({
          where: { id: tgt.id },
          data: { currentCount: { increment: data.count }, initialCount: { increment: data.count } },
        });
      }

      return tx.batchMovement.create({
        data: {
          organizationId: orgId,
          sourceBatchId: src.id,
          targetBatchId: tgt.id,
          sourceUnitId: data.sourceUnitId ?? null,
          targetUnitId: data.targetUnitId ?? null,
          count: data.count,
          totalWeightKg: totalW,
          avgWeightKg: avgW,
          notes: data.notes ?? null,
          movementDate: mvDate,
          recordedById: request.user.sub,
          createdByName: actorName,
          updatedById: request.user.sub,
          updatedByName: actorName,
          createdPlatform: platform,
          updatedPlatform: platform,
        },
        include: {
          sourceBatch: { select: { code: true, name: true } },
          targetBatch: { select: { code: true, name: true } },
        },
      });
    });

    return reply.status(201).send({
      ...created,
      sourceBatchCode: created.sourceBatch.code,
      sourceBatchName: created.sourceBatch.name,
      targetBatchCode: created.targetBatch.code,
      targetBatchName: created.targetBatch.name,
      movementDate: created.movementDate.toISOString(),
      createdAt: created.createdAt.toISOString(),
      updatedAt: created.updatedAt.toISOString(),
    });
  });

  app.patch('/movements/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const body = request.body as { count?: number; notes?: string; totalWeightKg?: number; avgWeightKg?: number };
    const existing = await prisma.batchMovement.findFirst({
      where: { id, organizationId: request.user.organizationId },
    });
    if (!existing) return reply.status(404).send({ error: 'Запис не знайдено' });

    const platform = getClientPlatform(request);
    const actorName = await getActorName(request.user.sub);
    const nextCount = body.count ?? existing.count;
    const diff = nextCount - existing.count;

    const updated = await prisma.$transaction(async (tx) => {
      if (diff !== 0 && existing.sourceBatchId !== existing.targetBatchId) {
        await tx.batch.update({
          where: { id: existing.sourceBatchId },
          data: { currentCount: { decrement: diff } },
        });
        await tx.batch.update({
          where: { id: existing.targetBatchId },
          data: { currentCount: { increment: diff }, initialCount: { increment: diff } },
        });
      }
      return tx.batchMovement.update({
        where: { id },
        data: {
          count: nextCount,
          ...(body.totalWeightKg !== undefined ? { totalWeightKg: body.totalWeightKg } : {}),
          ...(body.avgWeightKg !== undefined ? { avgWeightKg: body.avgWeightKg } : {}),
          ...(body.notes !== undefined ? { notes: body.notes } : {}),
          updatedById: request.user.sub,
          updatedByName: actorName,
          updatedPlatform: platform,
        },
      });
    });
    return {
      ...updated,
      movementDate: updated.movementDate.toISOString(),
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
    };
  });

  app.delete('/movements/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const existing = await prisma.batchMovement.findFirst({
      where: { id, organizationId: request.user.organizationId },
    });
    if (!existing) return reply.status(404).send({ error: 'Запис не знайдено' });

    await prisma.$transaction(async (tx) => {
      if (existing.sourceBatchId !== existing.targetBatchId) {
        await tx.batch.update({
          where: { id: existing.sourceBatchId },
          data: { currentCount: { increment: existing.count }, status: 'ACTIVE' },
        });
        await tx.batch.update({
          where: { id: existing.targetBatchId },
          data: {
            currentCount: { decrement: existing.count },
            initialCount: { decrement: existing.count },
          },
        });
      }
      await tx.batchMovement.delete({ where: { id } });
    });
    return { deleted: true };
  });

  app.post('/move', async (request, reply) => {
    const parsed = moveAnimalsSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: parsed.error.flatten() });
    }
    const data = parsed.data;
    const orgId = request.user.organizationId;
    const platform = getClientPlatform(request);
    const actorName = await getActorName(request.user.sub);

    await prisma.$transaction(async (tx) => {
      const sp = await tx.batchPlacement.findUnique({
        where: { batchId_unitId: { batchId: data.sourceBatchId, unitId: data.sourceUnitId } },
      });
      if (!sp || sp.headcount < data.count) {
        throw new Error('Недостатньо голів у вибраному відділенні');
      }
      const remUnit = sp.headcount - data.count;
      if (remUnit === 0) await tx.batchPlacement.delete({ where: { id: sp.id } });
      else await tx.batchPlacement.update({ where: { id: sp.id }, data: { headcount: remUnit } });

      await tx.batchPlacement.upsert({
        where: { batchId_unitId: { batchId: data.targetBatchId, unitId: data.targetUnitId } },
        update: { headcount: { increment: data.count } },
        create: { batchId: data.targetBatchId, unitId: data.targetUnitId, headcount: data.count },
      });

      if (data.sourceBatchId !== data.targetBatchId) {
        await tx.batch.update({
          where: { id: data.sourceBatchId },
          data: { currentCount: { decrement: data.count } },
        });
        await tx.batch.update({
          where: { id: data.targetBatchId },
          data: { currentCount: { increment: data.count }, initialCount: { increment: data.count } },
        });
      }

      await tx.batchMovement.create({
        data: {
          organizationId: orgId,
          sourceBatchId: data.sourceBatchId,
          targetBatchId: data.targetBatchId,
          sourceUnitId: data.sourceUnitId,
          targetUnitId: data.targetUnitId,
          count: data.count,
          notes: data.notes ?? null,
          recordedById: request.user.sub,
          createdByName: actorName,
          updatedById: request.user.sub,
          updatedByName: actorName,
          createdPlatform: platform,
          updatedPlatform: platform,
        },
      });
    });

    return { moved: true, count: data.count };
  });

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
          },
          include: batchIncludes,
        });

        return { updatedSource, createdTarget };
      });

      return reply.status(201).send({
        sourceBatch: computeBatchMetrics(result.updatedSource),
        targetBatch: computeBatchMetrics(result.createdTarget),
      });
    },
  );

  // WEIGHTS (Group Weighing + Auto Calculations + Edit/Delete)
  app.post('/:id/weights', async (request, reply) => {
    const { id } = request.params as { id: string };
    const parsed = weightRecordSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: parsed.error.flatten() });
    }
    const data = parsed.data;
    const batch = await prisma.batch.findFirst({
      where: { id, organizationId: request.user.organizationId },
      include: { weights: { orderBy: { recordedAt: 'desc' }, take: 1 } },
    });
    if (!batch) return reply.status(404).send({ error: 'Партію не знайдено' });

    const platform = getClientPlatform(request);
    const actorName = await getActorName(request.user.sub);
    const recDate = data.recordedAt ? new Date(data.recordedAt) : new Date();
    const prevWeight = batch.weights[0];
    const prevDate = prevWeight ? prevWeight.recordedAt : batch.startDate;
    const prevAvg = prevWeight ? prevWeight.avgWeightKg : batch.avgStartWeightKg;

    const daysSincePrev = Math.max(
      1,
      Math.round((recDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24)),
    );
    const avgGainPerPigKg = Number((data.avgWeightKg - prevAvg).toFixed(2));
    const adgGrams = Math.round((avgGainPerPigKg * 1000) / daysSincePrev);
    const totalWeightKg =
      data.totalWeightKg ?? Number((data.avgWeightKg * data.sampleCount).toFixed(2));
    const totalGainKg = Number((avgGainPerPigKg * data.sampleCount).toFixed(2));

    const record = await prisma.$transaction(async (tx) => {
      const created = await tx.weightRecord.create({
        data: {
          batchId: id,
          sampleCount: data.sampleCount,
          totalWeightKg,
          avgWeightKg: data.avgWeightKg,
          minWeightKg: data.minWeightKg ?? null,
          maxWeightKg: data.maxWeightKg ?? null,
          daysSincePrev,
          avgGainPerPigKg,
          adgGrams,
          totalGainKg,
          latitude: data.location?.latitude ?? null,
          longitude: data.location?.longitude ?? null,
          notes: data.notes ?? null,
          recordedAt: recDate,
          recordedById: request.user.sub,
          createdByName: actorName,
          updatedById: request.user.sub,
          updatedByName: actorName,
          createdPlatform: platform,
          updatedPlatform: platform,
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
      createdAt: record.createdAt.toISOString(),
      updatedAt: record.updatedAt.toISOString(),
    });
  });

  app.patch('/weights/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const parsed = weightRecordSchema.partial().safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: parsed.error.flatten() });
    }
    const existing = await prisma.weightRecord.findUnique({ where: { id } });
    if (!existing) return reply.status(404).send({ error: 'Запис не знайдено' });

    const platform = getClientPlatform(request);
    const actorName = await getActorName(request.user.sub);
    const sampleCount = parsed.data.sampleCount ?? existing.sampleCount;
    const avgWeightKg = parsed.data.avgWeightKg ?? existing.avgWeightKg;
    const totalWeightKg =
      parsed.data.totalWeightKg ?? Number((sampleCount * avgWeightKg).toFixed(2));

    const updated = await prisma.weightRecord.update({
      where: { id },
      data: {
        sampleCount,
        avgWeightKg,
        totalWeightKg,
        ...(parsed.data.notes !== undefined ? { notes: parsed.data.notes } : {}),
        ...(parsed.data.recordedAt ? { recordedAt: new Date(parsed.data.recordedAt) } : {}),
        updatedById: request.user.sub,
        updatedByName: actorName,
        updatedPlatform: platform,
      },
    });
    return {
      ...updated,
      recordedAt: updated.recordedAt.toISOString(),
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
    };
  });

  app.delete('/weights/:id', async (request) => {
    const { id } = request.params as { id: string };
    await prisma.weightRecord.delete({ where: { id } });
    return { deleted: true };
  });

  // FEEDS (Create + Edit + Delete)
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

    const platform = getClientPlatform(request);
    const actorName = await getActorName(request.user.sub);

    const record = await prisma.$transaction(async (tx) => {
      const created = await tx.feedRecord.create({
        data: {
          batchId: id,
          feedType: data.feedType,
          quantityKg: data.quantityKg,
          costPerKg: data.costPerKg ?? null,
          energyMj: data.energyMj ?? null,
          latitude: data.location?.latitude ?? null,
          longitude: data.location?.longitude ?? null,
          notes: data.notes ?? null,
          recordedAt: data.recordedAt ? new Date(data.recordedAt) : new Date(),
          recordedById: request.user.sub,
          createdByName: actorName,
          updatedById: request.user.sub,
          updatedByName: actorName,
          createdPlatform: platform,
          updatedPlatform: platform,
        },
      });
      await tx.batch.update({
        where: { id },
        data: { totalFeedConsumedKg: { increment: data.quantityKg } },
      });
      return created;
    });

    return reply.status(201).send({
      ...record,
      recordedAt: record.recordedAt.toISOString(),
      createdAt: record.createdAt.toISOString(),
      updatedAt: record.updatedAt.toISOString(),
    });
  });

  app.patch('/feeds/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const parsed = feedRecordSchema.partial().safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: parsed.error.flatten() });
    }
    const existing = await prisma.feedRecord.findUnique({ where: { id } });
    if (!existing) return reply.status(404).send({ error: 'Запис не знайдено' });

    const platform = getClientPlatform(request);
    const actorName = await getActorName(request.user.sub);
    const nextQty = parsed.data.quantityKg ?? existing.quantityKg;
    const diff = nextQty - existing.quantityKg;

    const updated = await prisma.$transaction(async (tx) => {
      if (diff !== 0) {
        await tx.batch.update({
          where: { id: existing.batchId },
          data: { totalFeedConsumedKg: { increment: diff } },
        });
      }
      return tx.feedRecord.update({
        where: { id },
        data: {
          ...(parsed.data.feedType !== undefined ? { feedType: parsed.data.feedType } : {}),
          quantityKg: nextQty,
          ...(parsed.data.costPerKg !== undefined ? { costPerKg: parsed.data.costPerKg } : {}),
          ...(parsed.data.energyMj !== undefined ? { energyMj: parsed.data.energyMj } : {}),
          ...(parsed.data.notes !== undefined ? { notes: parsed.data.notes } : {}),
          updatedById: request.user.sub,
          updatedByName: actorName,
          updatedPlatform: platform,
        },
      });
    });

    return {
      ...updated,
      recordedAt: updated.recordedAt.toISOString(),
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
    };
  });

  app.delete('/feeds/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const existing = await prisma.feedRecord.findUnique({ where: { id } });
    if (!existing) return reply.status(404).send({ error: 'Запис не знайдено' });

    await prisma.$transaction(async (tx) => {
      await tx.batch.update({
        where: { id: existing.batchId },
        data: { totalFeedConsumedKg: { decrement: existing.quantityKg } },
      });
      await tx.feedRecord.delete({ where: { id } });
    });
    return { deleted: true };
  });

  // MORTALITY (Create + Edit + Delete with dictionary type & cause, age, total & avg weight)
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

    const platform = getClientPlatform(request);
    const actorName = await getActorName(request.user.sub);
    const avgW =
      data.avgWeightKg ??
      (data.totalWeightKg ? Number((data.totalWeightKg / data.count).toFixed(2)) : null);
    const totalW =
      data.totalWeightKg ??
      (avgW != null ? Number((avgW * data.count).toFixed(2)) : null);

    const record = await prisma.$transaction(async (tx) => {
      if (data.unitId) {
        const placement = await tx.batchPlacement.findUnique({
          where: { batchId_unitId: { batchId: id, unitId: data.unitId } },
        });
        if (placement) {
          const nextHead = Math.max(0, placement.headcount - data.count);
          if (nextHead === 0) await tx.batchPlacement.delete({ where: { id: placement.id } });
          else await tx.batchPlacement.update({ where: { id: placement.id }, data: { headcount: nextHead } });
        }
      }

      const created = await tx.mortalityRecord.create({
        data: {
          batchId: id,
          unitId: data.unitId ?? null,
          count: data.count,
          reason: data.reason,
          mortalityTypeName: data.mortalityTypeName ?? null,
          mortalityCauseName: data.mortalityCauseName ?? null,
          ageDays: data.ageDays ?? null,
          totalWeightKg: totalW,
          avgWeightKg: avgW,
          latitude: data.location?.latitude ?? null,
          longitude: data.location?.longitude ?? null,
          notes: data.notes ?? null,
          recordedAt: data.recordedAt ? new Date(data.recordedAt) : new Date(),
          recordedById: request.user.sub,
          createdByName: actorName,
          updatedById: request.user.sub,
          updatedByName: actorName,
          createdPlatform: platform,
          updatedPlatform: platform,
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
      createdAt: record.createdAt.toISOString(),
      updatedAt: record.updatedAt.toISOString(),
    });
  });

  app.patch('/mortality/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const parsed = mortalityRecordSchema.partial().safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: parsed.error.flatten() });
    }
    const existing = await prisma.mortalityRecord.findUnique({ where: { id } });
    if (!existing) return reply.status(404).send({ error: 'Запис не знайдено' });

    const platform = getClientPlatform(request);
    const actorName = await getActorName(request.user.sub);
    const nextCount = parsed.data.count ?? existing.count;
    const diff = nextCount - existing.count;

    const updated = await prisma.$transaction(async (tx) => {
      if (diff !== 0) {
        await tx.batch.update({
          where: { id: existing.batchId },
          data: {
            currentCount: { decrement: diff },
            mortalityCount: { increment: diff },
          },
        });
      }
      return tx.mortalityRecord.update({
        where: { id },
        data: {
          count: nextCount,
          ...(parsed.data.mortalityTypeName !== undefined
            ? { mortalityTypeName: parsed.data.mortalityTypeName }
            : {}),
          ...(parsed.data.mortalityCauseName !== undefined
            ? { mortalityCauseName: parsed.data.mortalityCauseName }
            : {}),
          ...(parsed.data.ageDays !== undefined ? { ageDays: parsed.data.ageDays } : {}),
          ...(parsed.data.totalWeightKg !== undefined
            ? { totalWeightKg: parsed.data.totalWeightKg }
            : {}),
          ...(parsed.data.avgWeightKg !== undefined
            ? { avgWeightKg: parsed.data.avgWeightKg }
            : {}),
          ...(parsed.data.notes !== undefined ? { notes: parsed.data.notes } : {}),
          updatedById: request.user.sub,
          updatedByName: actorName,
          updatedPlatform: platform,
        },
      });
    });

    return {
      ...updated,
      recordedAt: updated.recordedAt.toISOString(),
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
    };
  });

  app.delete('/mortality/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const existing = await prisma.mortalityRecord.findUnique({ where: { id } });
    if (!existing) return reply.status(404).send({ error: 'Запис не знайдено' });

    await prisma.$transaction(async (tx) => {
      await tx.batch.update({
        where: { id: existing.batchId },
        data: {
          currentCount: { increment: existing.count },
          mortalityCount: { decrement: existing.count },
        },
      });
      await tx.mortalityRecord.delete({ where: { id } });
    });
    return { deleted: true };
  });

  // SALES (Create + Edit + Delete)
  app.post('/:id/sales', async (request, reply) => {
    const { id } = request.params as { id: string };
    const parsed = saleRecordSchema.safeParse(request.body);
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
        .send({ error: 'Кількість продажу перевищує поточне поголівʼя' });
    }

    const platform = getClientPlatform(request);
    const actorName = await getActorName(request.user.sub);
    const totalAmount =
      data.totalAmount ??
      (data.pricePerKg != null
        ? Number((data.pricePerKg * data.totalWeightKg).toFixed(2))
        : null);

    const record = await prisma.$transaction(async (tx) => {
      const created = await tx.saleRecord.create({
        data: {
          batchId: id,
          count: data.count,
          totalWeightKg: data.totalWeightKg,
          avgWeightKg: data.avgWeightKg,
          pricePerKg: data.pricePerKg ?? null,
          totalAmount,
          buyerName: data.buyerName ?? null,
          notes: data.notes ?? null,
          saleDate: data.saleDate ? new Date(data.saleDate) : new Date(),
          recordedById: request.user.sub,
          createdByName: actorName,
          updatedById: request.user.sub,
          updatedByName: actorName,
          createdPlatform: platform,
          updatedPlatform: platform,
        },
      });
      const rem = batch.currentCount - data.count;
      await tx.batch.update({
        where: { id },
        data: {
          currentCount: rem,
          status: rem === 0 ? 'CLOSED' : 'ACTIVE',
        },
      });
      return created;
    });

    return reply.status(201).send({
      ...record,
      saleDate: record.saleDate.toISOString(),
      createdAt: record.createdAt.toISOString(),
      updatedAt: record.updatedAt.toISOString(),
    });
  });

  app.patch('/sales/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const parsed = saleRecordSchema.partial().safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: parsed.error.flatten() });
    }
    const existing = await prisma.saleRecord.findUnique({ where: { id } });
    if (!existing) return reply.status(404).send({ error: 'Запис не знайдено' });

    const platform = getClientPlatform(request);
    const actorName = await getActorName(request.user.sub);
    const nextCount = parsed.data.count ?? existing.count;
    const diff = nextCount - existing.count;

    const updated = await prisma.$transaction(async (tx) => {
      if (diff !== 0) {
        await tx.batch.update({
          where: { id: existing.batchId },
          data: { currentCount: { decrement: diff } },
        });
      }
      return tx.saleRecord.update({
        where: { id },
        data: {
          count: nextCount,
          ...(parsed.data.totalWeightKg !== undefined
            ? { totalWeightKg: parsed.data.totalWeightKg }
            : {}),
          ...(parsed.data.avgWeightKg !== undefined
            ? { avgWeightKg: parsed.data.avgWeightKg }
            : {}),
          ...(parsed.data.pricePerKg !== undefined
            ? { pricePerKg: parsed.data.pricePerKg }
            : {}),
          ...(parsed.data.buyerName !== undefined
            ? { buyerName: parsed.data.buyerName }
            : {}),
          ...(parsed.data.notes !== undefined ? { notes: parsed.data.notes } : {}),
          updatedById: request.user.sub,
          updatedByName: actorName,
          updatedPlatform: platform,
        },
      });
    });

    return {
      ...updated,
      saleDate: updated.saleDate.toISOString(),
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
    };
  });

  app.delete('/sales/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const existing = await prisma.saleRecord.findUnique({ where: { id } });
    if (!existing) return reply.status(404).send({ error: 'Запис не знайдено' });

    await prisma.$transaction(async (tx) => {
      await tx.batch.update({
        where: { id: existing.batchId },
        data: { currentCount: { increment: existing.count }, status: 'ACTIVE' },
      });
      await tx.saleRecord.delete({ where: { id } });
    });
    return { deleted: true };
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
