import type { FastifyInstance } from 'fastify';
import { prisma } from '../lib/prisma.js';
import { authenticate } from '../middleware/auth.js';

export async function barnRoutes(app: FastifyInstance): Promise<void> {
  app.addHook('preHandler', authenticate);

  app.get('/', async (request) => {
    const barns = await prisma.barn.findMany({
      where: { organizationId: request.user.organizationId },
      include: {
        pens: true,
        batches: {
          where: { status: 'ACTIVE' },
          select: { penId: true, currentCount: true },
        },
      },
      orderBy: { code: 'asc' },
    });

    return barns.map((barn) => {
      const occupiedCount = barn.batches.reduce(
        (sum, b) => sum + b.currentCount,
        0,
      );
      return {
        id: barn.id,
        name: barn.name,
        code: barn.code,
        type: barn.type,
        capacity: barn.capacity,
        occupiedCount,
        pens: barn.pens.map((pen) => ({
          id: pen.id,
          barnId: pen.barnId,
          code: pen.code,
          qrCode: pen.qrCode,
          capacity: pen.capacity,
          currentCount: barn.batches
            .filter((b) => b.penId === pen.id)
            .reduce((sum, b) => sum + b.currentCount, 0),
        })),
      };
    });
  });
}
