import type { FastifyInstance } from 'fastify';
import { createDictionaryItemSchema } from '@farm/validation';
import { prisma } from '../lib/prisma.js';
import { authenticate, requirePermission } from '../middleware/auth.js';
import type { DictionaryType } from '@farm/types';

export async function dictionaryRoutes(app: FastifyInstance): Promise<void> {
  app.addHook('preHandler', authenticate);

  app.get('/', async (request) => {
    const query = request.query as { type?: DictionaryType };
    const items = await prisma.dictionaryItem.findMany({
      where: {
        organizationId: request.user.organizationId,
        ...(query.type ? { type: query.type } : {}),
      },
      orderBy: [{ type: 'asc' }, { name: 'asc' }],
    });
    return items;
  });

  app.post(
    '/',
    { preHandler: requirePermission('MANAGE_DICTIONARIES') },
    async (request, reply) => {
      const parsed = createDictionaryItemSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({ error: parsed.error.flatten() });
      }
      const created = await prisma.dictionaryItem.create({
        data: {
          organizationId: request.user.organizationId,
          holdingId: parsed.data.holdingId ?? null,
          type: parsed.data.type,
          name: parsed.data.name,
          code: parsed.data.code ?? null,
          description: parsed.data.description ?? null,
        },
      });
      return reply.status(201).send(created);
    },
  );

  app.patch(
    '/:id',
    { preHandler: requirePermission('MANAGE_DICTIONARIES') },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const parsed = createDictionaryItemSchema.partial().safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({ error: parsed.error.flatten() });
      }
      const item = await prisma.dictionaryItem.findFirst({
        where: { id, organizationId: request.user.organizationId },
      });
      if (!item) {
        return reply.status(404).send({ error: 'Запис довідника не знайдено' });
      }
      const updated = await prisma.dictionaryItem.update({
        where: { id },
        data: {
          ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
          ...(parsed.data.code !== undefined ? { code: parsed.data.code } : {}),
          ...(parsed.data.description !== undefined
            ? { description: parsed.data.description }
            : {}),
        },
      });
      return updated;
    },
  );

  app.delete(
    '/:id',
    { preHandler: requirePermission('MANAGE_DICTIONARIES') },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const item = await prisma.dictionaryItem.findFirst({
        where: { id, organizationId: request.user.organizationId },
      });
      if (!item) {
        return reply.status(404).send({ error: 'Запис довідника не знайдено' });
      }
      await prisma.dictionaryItem.delete({ where: { id } });
      return { deleted: true, id };
    },
  );
}
