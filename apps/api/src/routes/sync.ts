import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import {
  feedRecordSchema,
  mortalityRecordSchema,
  weightRecordSchema,
} from '@farm/validation';
import { prisma } from '../lib/prisma.js';
import { authenticate } from '../middleware/auth.js';

const offlineSyncSchema = z.object({
  mutations: z.array(
    z.object({
      clientMutationId: z.string().min(1),
      type: z.enum([
        'RECORD_WEIGHT',
        'RECORD_FEED',
        'RECORD_MORTALITY',
        'RECORD_MEDICAL',
      ]),
      batchId: z.string().min(1),
      payload: z.record(z.unknown()),
      createdAt: z.string(),
    }),
  ),
});

export async function syncRoutes(app: FastifyInstance): Promise<void> {
  app.addHook('preHandler', authenticate);

  app.post('/offline', async (request, reply) => {
    const parsed = offlineSyncSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: parsed.error.flatten() });
    }

    const syncedIds: string[] = [];
    const failed: Array<{ clientMutationId: string; error: string }> = [];
    const orgId = request.user.organizationId;

    for (const mut of parsed.data.mutations) {
      try {
        const alreadySynced = await prisma.offlineSyncLog.findUnique({
          where: { clientMutationId: mut.clientMutationId },
        });
        if (alreadySynced) {
          syncedIds.push(mut.clientMutationId);
          continue;
        }

        const batch = await prisma.batch.findFirst({
          where: { id: mut.batchId, organizationId: orgId },
        });
        if (!batch) {
          failed.push({
            clientMutationId: mut.clientMutationId,
            error: 'Партію не знайдено',
          });
          continue;
        }

        await prisma.$transaction(async (tx) => {
          if (mut.type === 'RECORD_WEIGHT') {
            const data = weightRecordSchema.parse(mut.payload);
            await tx.weightRecord.create({
              data: {
                batchId: mut.batchId,
                sampleCount: data.sampleCount,
                avgWeightKg: data.avgWeightKg,
                latitude: data.location?.latitude ?? null,
                longitude: data.location?.longitude ?? null,
                notes: data.notes ?? null,
                recordedById: request.user.sub,
                recordedAt: new Date(mut.createdAt),
              },
            });
            await tx.batch.update({
              where: { id: mut.batchId },
              data: { currentAvgWeightKg: data.avgWeightKg },
            });
          } else if (mut.type === 'RECORD_FEED') {
            const data = feedRecordSchema.parse(mut.payload);
            await tx.feedRecord.create({
              data: {
                batchId: mut.batchId,
                feedType: data.feedType,
                quantityKg: data.quantityKg,
                latitude: data.location?.latitude ?? null,
                longitude: data.location?.longitude ?? null,
                notes: data.notes ?? null,
                recordedById: request.user.sub,
                recordedAt: new Date(mut.createdAt),
              },
            });
            await tx.batch.update({
              where: { id: mut.batchId },
              data: { totalFeedConsumedKg: { increment: data.quantityKg } },
            });
          } else if (mut.type === 'RECORD_MORTALITY') {
            const data = mortalityRecordSchema.parse(mut.payload);
            await tx.mortalityRecord.create({
              data: {
                batchId: mut.batchId,
                count: data.count,
                reason: data.reason,
                latitude: data.location?.latitude ?? null,
                longitude: data.location?.longitude ?? null,
                notes: data.notes ?? null,
                recordedById: request.user.sub,
                recordedAt: new Date(mut.createdAt),
              },
            });
            await tx.batch.update({
              where: { id: mut.batchId },
              data: {
                currentCount: { decrement: data.count },
                mortalityCount: { increment: data.count },
              },
            });
          }

          await tx.offlineSyncLog.create({
            data: {
              clientMutationId: mut.clientMutationId,
              organizationId: orgId,
              userId: request.user.sub,
              mutationType: mut.type,
            },
          });
        });

        syncedIds.push(mut.clientMutationId);
      } catch (err) {
        failed.push({
          clientMutationId: mut.clientMutationId,
          error: err instanceof Error ? err.message : 'Sync failed',
        });
      }
    }

    return { syncedIds, failed };
  });
}
