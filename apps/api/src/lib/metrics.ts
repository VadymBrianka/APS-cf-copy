import type { Batch as PrismaBatch } from '@prisma/client';
import type { Batch } from '@farm/types';

export function computeBatchMetrics(
  b: PrismaBatch & { barn?: { name: string }; pen?: { code: string } | null },
): Batch {
  const daysElapsed = Math.max(
    1,
    Math.floor((Date.now() - b.startDate.getTime()) / (1000 * 60 * 60 * 24)),
  );
  const weightGainKg = Math.max(0, b.currentAvgWeightKg - b.avgStartWeightKg);
  const adgGrams = Math.round((weightGainKg * 1000) / daysElapsed);

  const totalWeightGainedKg = weightGainKg * b.currentCount;
  const fcr =
    totalWeightGainedKg > 0 && b.totalFeedConsumedKg > 0
      ? Number((b.totalFeedConsumedKg / totalWeightGainedKg).toFixed(2))
      : 0;

  const mortalityRate =
    b.initialCount > 0
      ? Number(((b.mortalityCount / b.initialCount) * 100).toFixed(2))
      : 0;

  return {
    id: b.id,
    code: b.code,
    name: b.name,
    stage: b.stage,
    status: b.status,
    genetics: b.genetics,
    barnId: b.barnId,
    barnName: b.barn?.name,
    penId: b.penId,
    penCode: b.pen?.code ?? null,
    initialCount: b.initialCount,
    currentCount: b.currentCount,
    mortalityCount: b.mortalityCount,
    avgStartWeightKg: b.avgStartWeightKg,
    currentAvgWeightKg: b.currentAvgWeightKg,
    targetWeightKg: b.targetWeightKg,
    totalFeedConsumedKg: b.totalFeedConsumedKg,
    startDate: b.startDate.toISOString(),
    expectedEndDate: b.expectedEndDate ? b.expectedEndDate.toISOString() : null,
    adgGrams,
    fcr,
    mortalityRate,
    createdAt: b.createdAt.toISOString(),
    updatedAt: b.updatedAt.toISOString(),
  };
}
