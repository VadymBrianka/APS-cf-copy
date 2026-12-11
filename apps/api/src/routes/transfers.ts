import type { FastifyInstance } from 'fastify';
import {
  confirmInterFarmTransferSchema,
  createInterFarmTransferSchema,
} from '@farm/validation';
import { prisma } from '../lib/prisma.js';
import { authenticate, requirePermission } from '../middleware/auth.js';

export async function transferRoutes(app: FastifyInstance): Promise<void> {
  app.addHook('preHandler', authenticate);

  app.get('/', async (request) => {
    const query = request.query as { farmId?: string; status?: string };
    const orgId = request.user.organizationId;

    const transfers = await prisma.interFarmTransfer.findMany({
      where: {
        fromFarm: { holding: { organizationId: orgId } },
        ...(query.farmId
          ? {
              OR: [{ fromFarmId: query.farmId }, { toFarmId: query.farmId }],
            }
          : {}),
        ...(query.status ? { status: query.status as never } : {}),
      },
      include: {
        fromFarm: { select: { name: true } },
        toFarm: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return transfers.map((t) => ({
      id: t.id,
      fromFarmId: t.fromFarmId,
      fromFarmName: t.fromFarm.name,
      fromUnitId: t.fromUnitId,
      fromBatchId: t.fromBatchId,
      sourceBatchName: t.sourceBatchName,
      toFarmId: t.toFarmId,
      toFarmName: t.toFarm.name,
      animalType: t.animalType,
      pigCategory: t.pigCategory,
      sentCount: t.sentCount,
      sentTotalWeightKg: t.sentTotalWeightKg,
      sentAvgWeightKg: t.sentAvgWeightKg,
      receivedCount: t.receivedCount,
      receivedTotalWeightKg: t.receivedTotalWeightKg,
      receivedAvgWeightKg: t.receivedAvgWeightKg,
      transitMortalityCount: t.transitMortalityCount,
      status: t.status,
      notes: t.notes,
      createdById: t.createdById,
      confirmedById: t.confirmedById,
      createdAt: t.createdAt.toISOString(),
      confirmedAt: t.confirmedAt ? t.confirmedAt.toISOString() : null,
    }));
  });

  app.post(
    '/',
    { preHandler: requirePermission('TRANSFER_BETWEEN_FARMS') },
    async (request, reply) => {
      const parsed = createInterFarmTransferSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({ error: parsed.error.flatten() });
      }
      const data = parsed.data;
      const orgId = request.user.organizationId;

      if (data.fromFarmId === data.toFarmId) {
        return reply
          .status(400)
          .send({ error: 'Ферма-відправник та отримувач мають відрізнятися' });
      }

      const [fromFarm, toFarm] = await Promise.all([
        prisma.farm.findFirst({
          where: { id: data.fromFarmId, holding: { organizationId: orgId } },
        }),
        prisma.farm.findFirst({
          where: { id: data.toFarmId, holding: { organizationId: orgId } },
        }),
      ]);

      if (!fromFarm || !toFarm) {
        return reply.status(404).send({ error: 'Ферму не знайдено' });
      }

      let sourceBatchName = data.sourceBatchName ?? null;

      const created = await prisma.$transaction(async (tx) => {
        if (data.fromBatchId) {
          const batch = await tx.batch.findFirst({
            where: { id: data.fromBatchId, organizationId: orgId },
          });
          if (!batch) {
            throw new Error('Партію-відправник не знайдено');
          }
          if (batch.currentCount < data.sentCount) {
            throw new Error('Недостатньо голів у партії-відправнику');
          }
          sourceBatchName = sourceBatchName ?? batch.name;

          const remaining = batch.currentCount - data.sentCount;
          await tx.batch.update({
            where: { id: batch.id },
            data: {
              currentCount: remaining,
              status: remaining === 0 ? 'CLOSED' : 'ACTIVE',
            },
          });

          if (data.fromUnitId) {
            const placement = await tx.batchPlacement.findUnique({
              where: {
                batchId_unitId: {
                  batchId: batch.id,
                  unitId: data.fromUnitId,
                },
              },
            });
            if (placement) {
              const newHead = Math.max(0, placement.headcount - data.sentCount);
              if (newHead === 0) {
                await tx.batchPlacement.delete({ where: { id: placement.id } });
              } else {
                await tx.batchPlacement.update({
                  where: { id: placement.id },
                  data: { headcount: newHead },
                });
              }
            }
          }
        }

        return tx.interFarmTransfer.create({
          data: {
            fromFarmId: data.fromFarmId,
            fromUnitId: data.fromUnitId ?? null,
            fromBatchId: data.fromBatchId ?? null,
            sourceBatchName,
            toFarmId: data.toFarmId,
            animalType: data.animalType,
            pigCategory: data.pigCategory,
            sentCount: data.sentCount,
            sentTotalWeightKg: data.sentTotalWeightKg,
            sentAvgWeightKg: data.sentAvgWeightKg,
            notes: data.notes ?? null,
            createdById: request.user.sub,
          },
          include: {
            fromFarm: { select: { name: true } },
            toFarm: { select: { name: true } },
          },
        });
      });

      return reply.status(201).send({
        ...created,
        fromFarmName: created.fromFarm.name,
        toFarmName: created.toFarm.name,
        createdAt: created.createdAt.toISOString(),
        confirmedAt: null,
      });
    },
  );

  app.post(
    '/:id/confirm',
    { preHandler: requirePermission('TRANSFER_BETWEEN_FARMS') },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const parsed = confirmInterFarmTransferSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({ error: parsed.error.flatten() });
      }
      const data = parsed.data;
      const orgId = request.user.organizationId;

      const transfer = await prisma.interFarmTransfer.findFirst({
        where: {
          id,
          toFarm: { holding: { organizationId: orgId } },
        },
      });

      if (!transfer) {
        return reply.status(404).send({ error: 'Переміщення не знайдено' });
      }
      if (transfer.status !== 'PENDING') {
        return reply
          .status(400)
          .send({ error: 'Це переміщення вже опрацьоване' });
      }

      const placementSum = data.placements.reduce(
        (sum, p) => sum + p.headcount,
        0,
      );
      if (placementSum !== data.receivedCount) {
        return reply.status(400).send({
          error: `Сума голів по відділеннях (${placementSum}) має дорівнювати прийнятій кількості (${data.receivedCount})`,
        });
      }

      const result = await prisma.$transaction(async (tx) => {
        let targetBatchId = data.targetBatchId ?? null;

        if (data.mode === 'NEW_BATCH') {
          const code =
            data.newBatchCode?.trim().toUpperCase() ||
            `TRF-${Date.now().toString().slice(-6)}`;
          const name =
            data.newBatchName?.trim() ||
            transfer.sourceBatchName ||
            `Партія з переміщення ${code}`;

          const createdBatch = await tx.batch.create({
            data: {
              organizationId: orgId,
              farmId: transfer.toFarmId,
              code,
              name,
              stage: data.newBatchStage,
              status: 'ACTIVE',
              genetics: data.genetics,
              initialCount: data.receivedCount,
              currentCount: data.receivedCount,
              mortalityCount: data.transitMortalityCount,
              avgStartWeightKg: data.receivedAvgWeightKg,
              currentAvgWeightKg: data.receivedAvgWeightKg,
              targetWeightKg: data.targetWeightKg,
              startDate: new Date(),
              parentBatchId: transfer.fromBatchId,
            },
          });
          targetBatchId = createdBatch.id;
        } else if (targetBatchId) {
          const existingBatch = await tx.batch.findFirst({
            where: { id: targetBatchId, organizationId: orgId },
          });
          if (!existingBatch) {
            throw new Error('Цільову партію не знайдено');
          }
          await tx.batch.update({
            where: { id: existingBatch.id },
            data: {
              currentCount: { increment: data.receivedCount },
              initialCount: { increment: data.receivedCount },
            },
          });
        } else {
          throw new Error('Оберіть цільову партію або створіть нову');
        }

        for (const p of data.placements) {
          const unit = await tx.farmUnit.findFirst({
            where: { id: p.unitId, farmId: transfer.toFarmId },
          });
          if (!unit) {
            throw new Error('Одне з вибраних відділень не належить фермі-отримувачу');
          }
          await tx.batchPlacement.upsert({
            where: {
              batchId_unitId: { batchId: targetBatchId, unitId: p.unitId },
            },
            update: { headcount: { increment: p.headcount } },
            create: {
              batchId: targetBatchId,
              unitId: p.unitId,
              headcount: p.headcount,
            },
          });
        }

        if (data.transitMortalityCount > 0) {
          await tx.mortalityRecord.create({
            data: {
              batchId: targetBatchId,
              count: data.transitMortalityCount,
              reason: 'INJURY',
              mortalityTypeName: 'Падіж під час транспортування',
              avgWeightKg: data.receivedAvgWeightKg,
              notes: data.notes ?? 'Зафіксовано при прийманні переміщення',
              recordedById: request.user.sub,
            },
          });
        }

        const updatedTransfer = await tx.interFarmTransfer.update({
          where: { id: transfer.id },
          data: {
            status: 'CONFIRMED',
            receivedCount: data.receivedCount,
            receivedTotalWeightKg: data.receivedTotalWeightKg,
            receivedAvgWeightKg: data.receivedAvgWeightKg,
            transitMortalityCount: data.transitMortalityCount,
            notes: data.notes ?? transfer.notes,
            confirmedById: request.user.sub,
            confirmedAt: new Date(),
          },
          include: {
            fromFarm: { select: { name: true } },
            toFarm: { select: { name: true } },
          },
        });

        await tx.auditLog.create({
          data: {
            organizationId: orgId,
            userId: request.user.sub,
            action: 'INTER_FARM_TRANSFER_CONFIRMED',
            entityType: 'InterFarmTransfer',
            entityId: transfer.id,
            metadata: {
              receivedCount: data.receivedCount,
              transitMortalityCount: data.transitMortalityCount,
              targetBatchId,
            },
          },
        });

        return { updatedTransfer, targetBatchId };
      });

      return {
        transfer: {
          ...result.updatedTransfer,
          fromFarmName: result.updatedTransfer.fromFarm.name,
          toFarmName: result.updatedTransfer.toFarm.name,
          createdAt: result.updatedTransfer.createdAt.toISOString(),
          confirmedAt: result.updatedTransfer.confirmedAt?.toISOString() ?? null,
        },
        targetBatchId: result.targetBatchId,
      };
    },
  );
}
