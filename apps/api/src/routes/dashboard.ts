import type { FastifyInstance } from 'fastify';
import { prisma } from '../lib/prisma.js';
import { computeBatchMetrics } from '../lib/metrics.js';
import { authenticate } from '../middleware/auth.js';
import type { DashboardKpi } from '@farm/types';

export async function dashboardRoutes(app: FastifyInstance): Promise<void> {
  app.addHook('preHandler', authenticate);

  app.get('/kpi', async (request): Promise<DashboardKpi> => {
    const orgId = request.user.organizationId;
    const query = request.query as { holdingId?: string; farmId?: string };

    const batches = await prisma.batch.findMany({
      where: {
        organizationId: orgId,
        status: 'ACTIVE',
        ...(query.farmId
          ? { farmId: query.farmId }
          : query.holdingId
            ? { farm: { holdingId: query.holdingId } }
            : {}),
      },
    });

    const computed = batches.map((b) => computeBatchMetrics(b));
    const nursery = computed.filter((b) => b.stage === 'NURSERY');
    const finishing = computed.filter((b) => b.stage === 'FINISHING');

    const avg = (nums: number[]) =>
      nums.length > 0
        ? Number((nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(2))
        : 0;

    const activeWithdrawalAlerts = await prisma.medicalEvent.count({
      where: {
        batch: { organizationId: orgId, status: 'ACTIVE' },
        withdrawalUntil: { gt: new Date() },
      },
    });

    const pendingTransfersCount = await prisma.interFarmTransfer.count({
      where: {
        toFarm: { holding: { organizationId: orgId } },
        status: 'PENDING',
      },
    });

    const totalInitial = batches.reduce((acc, b) => acc + b.initialCount, 0);
    const totalMortality = batches.reduce((acc, b) => acc + b.mortalityCount, 0);

    return {
      activeBatchesCount: batches.length,
      nurseryBatchesCount: nursery.length,
      finishingBatchesCount: finishing.length,
      totalHeadcount: batches.reduce((acc, b) => acc + b.currentCount, 0),
      nurseryHeadcount: nursery.reduce((acc, b) => acc + b.currentCount, 0),
      finishingHeadcount: finishing.reduce((acc, b) => acc + b.currentCount, 0),
      avgAdgNurseryGrams: Math.round(avg(nursery.map((b) => b.adgGrams))),
      avgAdgFinishingGrams: Math.round(avg(finishing.map((b) => b.adgGrams))),
      avgFcrNursery: avg(nursery.filter((b) => b.fcr > 0).map((b) => b.fcr)),
      avgFcrFinishing: avg(finishing.filter((b) => b.fcr > 0).map((b) => b.fcr)),
      overallMortalityRate:
        totalInitial > 0
          ? Number(((totalMortality / totalInitial) * 100).toFixed(2))
          : 0,
      activeWithdrawalAlerts,
      pendingTransfersCount,
    };
  });
}
