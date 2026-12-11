import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import bcrypt from 'bcryptjs';
import {
  assignUserAccessSchema,
  createAdminUserSchema,
  createFarmSchema,
  createHoldingSchema,
  createRoleTemplateSchema,
} from '@farm/validation';
import { prisma } from '../lib/prisma.js';
import {
  ACCESS_LEVEL_RANK,
  authenticate,
  getUserEffectivePermissions,
  requirePermission,
} from '../middleware/auth.js';

async function requireSystemAdmin(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  if (request.user.accessLevel !== 'SYSTEM_ADMIN') {
    return reply.status(403).send({
      error: 'Створювати та змінювати холдинги і ферми може лише адміністратор системи',
    });
  }
}

export async function adminRoutes(app: FastifyInstance): Promise<void> {
  app.addHook('preHandler', authenticate);

  app.get('/holdings', async (request) => {
    const holdings = await prisma.holding.findMany({
      where: { organizationId: request.user.organizationId },
      include: { _count: { select: { farms: true } } },
      orderBy: { name: 'asc' },
    });
    return holdings.map((h) => ({
      id: h.id,
      name: h.name,
      code: h.code,
      createdAt: h.createdAt.toISOString(),
      farmsCount: h._count.farms,
    }));
  });

  app.post(
    '/holdings',
    { preHandler: requireSystemAdmin },
    async (request, reply) => {
      const parsed = createHoldingSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({ error: parsed.error.flatten() });
      }
      const created = await prisma.holding.create({
        data: {
          organizationId: request.user.organizationId,
          name: parsed.data.name,
          code: parsed.data.code.toUpperCase(),
        },
      });
      return reply.status(201).send({
        ...created,
        createdAt: created.createdAt.toISOString(),
      });
    },
  );

  app.patch(
    '/roles/:id',
    { preHandler: requirePermission('MANAGE_ROLES') },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const parsed = createRoleTemplateSchema.partial().safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({ error: parsed.error.flatten() });
      }
      const updated = await prisma.roleTemplate.update({
        where: { id },
        data: {
          ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
          ...(parsed.data.description !== undefined
            ? { description: parsed.data.description }
            : {}),
          ...(parsed.data.permissions !== undefined
            ? { permissions: parsed.data.permissions }
            : {}),
        },
      });
      return { ...updated, createdAt: updated.createdAt.toISOString() };
    },
  );

  app.delete(
    '/roles/:id',
    { preHandler: requirePermission('MANAGE_ROLES') },
    async (request) => {
      const { id } = request.params as { id: string };
      await prisma.roleTemplate.delete({ where: { id } });
      return { deleted: true };
    },
  );

  app.patch(
    '/holdings/:id',
    { preHandler: requireSystemAdmin },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const parsed = createHoldingSchema.partial().safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({ error: parsed.error.flatten() });
      }
      const updated = await prisma.holding.update({
        where: { id },
        data: {
          ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
          ...(parsed.data.code !== undefined
            ? { code: parsed.data.code.toUpperCase() }
            : {}),
        },
      });
      return { ...updated, createdAt: updated.createdAt.toISOString() };
    },
  );

  app.delete(
    '/holdings/:id',
    { preHandler: requireSystemAdmin },
    async (request) => {
      const { id } = request.params as { id: string };
      await prisma.holding.delete({ where: { id } });
      return { deleted: true };
    },
  );

  app.get('/farms', async (request) => {
    const query = request.query as { holdingId?: string };
    const farms = await prisma.farm.findMany({
      where: {
        holding: { organizationId: request.user.organizationId },
        ...(query.holdingId ? { holdingId: query.holdingId } : {}),
      },
      include: { holding: { select: { name: true } } },
      orderBy: { name: 'asc' },
    });
    return farms.map((f) => ({
      id: f.id,
      holdingId: f.holdingId,
      holdingName: f.holding.name,
      name: f.name,
      code: f.code,
      address: f.address,
      createdAt: f.createdAt.toISOString(),
    }));
  });

  app.post(
    '/farms',
    { preHandler: requireSystemAdmin },
    async (request, reply) => {
      const parsed = createFarmSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({ error: parsed.error.flatten() });
      }
      const holding = await prisma.holding.findFirst({
        where: {
          id: parsed.data.holdingId,
          organizationId: request.user.organizationId,
        },
      });
      if (!holding) {
        return reply.status(404).send({ error: 'Холдинг не знайдено' });
      }
      const created = await prisma.farm.create({
        data: {
          holdingId: holding.id,
          name: parsed.data.name,
          code: parsed.data.code.toUpperCase(),
          address: parsed.data.address ?? null,
        },
        include: { holding: { select: { name: true } } },
      });
      return reply.status(201).send({
        id: created.id,
        holdingId: created.holdingId,
        holdingName: created.holding.name,
        name: created.name,
        code: created.code,
        address: created.address,
        createdAt: created.createdAt.toISOString(),
      });
    },
  );

  app.patch(
    '/farms/:id',
    { preHandler: requireSystemAdmin },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const parsed = createFarmSchema.partial().safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({ error: parsed.error.flatten() });
      }
      const updated = await prisma.farm.update({
        where: { id },
        data: {
          ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
          ...(parsed.data.code !== undefined
            ? { code: parsed.data.code.toUpperCase() }
            : {}),
          ...(parsed.data.address !== undefined
            ? { address: parsed.data.address }
            : {}),
        },
        include: { holding: { select: { name: true } } },
      });
      return {
        id: updated.id,
        holdingId: updated.holdingId,
        holdingName: updated.holding.name,
        name: updated.name,
        code: updated.code,
        address: updated.address,
        createdAt: updated.createdAt.toISOString(),
      };
    },
  );

  app.delete(
    '/farms/:id',
    { preHandler: requireSystemAdmin },
    async (request) => {
      const { id } = request.params as { id: string };
      await prisma.farm.delete({ where: { id } });
      return { deleted: true };
    },
  );

  app.get('/roles', async (request) => {
    const roles = await prisma.roleTemplate.findMany({
      where: {
        OR: [
          { holding: { organizationId: request.user.organizationId } },
          { farm: { holding: { organizationId: request.user.organizationId } } },
        ],
      },
      orderBy: { createdAt: 'asc' },
    });
    return roles.map((r) => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
    }));
  });

  app.post(
    '/roles',
    { preHandler: requirePermission('MANAGE_ROLES') },
    async (request, reply) => {
      const parsed = createRoleTemplateSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({ error: parsed.error.flatten() });
      }
      const data = parsed.data;
      const actorRank = ACCESS_LEVEL_RANK[request.user.accessLevel];
      const targetRank = ACCESS_LEVEL_RANK[data.level];
      if (targetRank > actorRank) {
        return reply.status(403).send({
          error: 'Не можна створити роль з рівнем вищим за ваш власний',
        });
      }

      const actorPerms = new Set(
        await getUserEffectivePermissions(
          request.user.sub,
          request.user.accessLevel,
        ),
      );
      const unauthorizedPerm = data.permissions.find((p) => !actorPerms.has(p));
      if (unauthorizedPerm) {
        return reply.status(403).send({
          error: `Ви не можете надати право ${unauthorizedPerm}, якого не маєте самі`,
        });
      }

      const created = await prisma.roleTemplate.create({
        data: {
          name: data.name,
          description: data.description ?? null,
          level: data.level,
          holdingId: data.holdingId ?? null,
          farmId: data.farmId ?? null,
          permissions: data.permissions,
        },
      });
      return reply.status(201).send({
        ...created,
        createdAt: created.createdAt.toISOString(),
      });
    },
  );

  app.patch(
    '/roles/:id',
    { preHandler: requirePermission('MANAGE_ROLES') },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const parsed = createRoleTemplateSchema.partial().safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({ error: parsed.error.flatten() });
      }
      const updated = await prisma.roleTemplate.update({
        where: { id },
        data: {
          ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
          ...(parsed.data.description !== undefined
            ? { description: parsed.data.description }
            : {}),
          ...(parsed.data.permissions !== undefined
            ? { permissions: parsed.data.permissions }
            : {}),
        },
      });
      return { ...updated, createdAt: updated.createdAt.toISOString() };
    },
  );

  app.delete(
    '/roles/:id',
    { preHandler: requirePermission('MANAGE_ROLES') },
    async (request) => {
      const { id } = request.params as { id: string };
      await prisma.roleTemplate.delete({ where: { id } });
      return { deleted: true };
    },
  );

  app.get('/users', async (request) => {
    const users = await prisma.user.findMany({
      where: { organizationId: request.user.organizationId },
      include: {
        grants: {
          include: {
            holding: { select: { name: true } },
            farm: { select: { name: true } },
            roleTemplate: { select: { name: true, permissions: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return users.map((u) => ({
      id: u.id,
      email: u.email,
      phone: u.phone,
      fullName: u.fullName,
      shortName: u.shortName,
      role: u.role,
      accessLevel: u.accessLevel,
      organizationId: u.organizationId,
      grants: u.grants.map((g) => ({
        id: g.id,
        userId: g.userId,
        holdingId: g.holdingId,
        holdingName: g.holding?.name ?? null,
        farmId: g.farmId,
        farmName: g.farm?.name ?? null,
        roleTemplateId: g.roleTemplateId,
        roleTemplateName: g.roleTemplate.name,
        permissions: g.roleTemplate.permissions,
      })),
    }));
  });

  app.post(
    '/users',
    { preHandler: requirePermission('MANAGE_USERS') },
    async (request, reply) => {
      const parsed = createAdminUserSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({ error: parsed.error.flatten() });
      }
      const data = parsed.data;

      const actorRank = ACCESS_LEVEL_RANK[request.user.accessLevel];
      const targetRank = ACCESS_LEVEL_RANK[data.accessLevel];
      if (targetRank > actorRank) {
        return reply.status(403).send({
          error: 'Не можна створити користувача з правами вищими за ваші власні',
        });
      }

      const roleTemplate = await prisma.roleTemplate.findUnique({
        where: { id: data.roleTemplateId },
      });
      if (!roleTemplate) {
        return reply.status(404).send({ error: 'Заготовлену роль не знайдено' });
      }

      const actorPerms = new Set(
        await getUserEffectivePermissions(
          request.user.sub,
          request.user.accessLevel,
        ),
      );
      const exceeded = roleTemplate.permissions.find(
        (p) => !actorPerms.has(p as never),
      );
      if (exceeded) {
        return reply.status(403).send({
          error: `Роль містить право ${exceeded}, яке перевищує ваші повноваження`,
        });
      }

      const existing = await prisma.user.findUnique({
        where: { email: data.email },
      });
      if (existing) {
        return reply.status(409).send({ error: 'Email вже використовується' });
      }

      const passwordHash = await bcrypt.hash(data.password, 12);
      const mappedRole =
        data.accessLevel === 'SYSTEM_ADMIN' || data.accessLevel === 'HOLDING_ADMIN'
          ? 'OWNER'
          : data.accessLevel === 'FARM_ADMIN'
            ? 'MANAGER'
            : 'OPERATOR';

      const created = await prisma.user.create({
        data: {
          organizationId: request.user.organizationId,
          email: data.email,
          phone: data.phone,
          fullName: data.fullName,
          shortName: data.shortName,
          passwordHash,
          role: mappedRole,
          accessLevel: data.accessLevel,
          grants: {
            create: {
              holdingId: data.holdingId ?? null,
              farmId: data.farmId ?? null,
              roleTemplateId: roleTemplate.id,
            },
          },
        },
        include: {
          grants: {
            include: {
              holding: { select: { name: true } },
              farm: { select: { name: true } },
              roleTemplate: { select: { name: true, permissions: true } },
            },
          },
        },
      });

      return reply.status(201).send({
        id: created.id,
        email: created.email,
        phone: created.phone,
        fullName: created.fullName,
        shortName: created.shortName,
        role: created.role,
        accessLevel: created.accessLevel,
        organizationId: created.organizationId,
        grants: created.grants.map((g) => ({
          id: g.id,
          userId: g.userId,
          holdingId: g.holdingId,
          holdingName: g.holding?.name ?? null,
          farmId: g.farmId,
          farmName: g.farm?.name ?? null,
          roleTemplateId: g.roleTemplateId,
          roleTemplateName: g.roleTemplate.name,
          permissions: g.roleTemplate.permissions,
        })),
      });
    },
  );

  app.post(
    '/users/:id/grants',
    { preHandler: requirePermission('MANAGE_USERS') },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const parsed = assignUserAccessSchema.safeParse({
        ...(request.body as object),
        userId: id,
      });
      if (!parsed.success) {
        return reply.status(400).send({ error: parsed.error.flatten() });
      }
      const data = parsed.data;

      const roleTemplate = await prisma.roleTemplate.findUnique({
        where: { id: data.roleTemplateId },
      });
      if (!roleTemplate) {
        return reply.status(404).send({ error: 'Роль не знайдено' });
      }

      if (
        ACCESS_LEVEL_RANK[roleTemplate.level] >
        ACCESS_LEVEL_RANK[request.user.accessLevel]
      ) {
        return reply.status(403).send({
          error: 'Не можна призначити роль вищого рівня',
        });
      }

      const grant = await prisma.userAccessGrant.create({
        data: {
          userId: id,
          holdingId: data.holdingId ?? null,
          farmId: data.farmId ?? null,
          roleTemplateId: data.roleTemplateId,
        },
      });
      return reply.status(201).send(grant);
    },
  );

  app.patch(
    '/users/:id',
    { preHandler: requirePermission('MANAGE_USERS') },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const body = request.body as {
        fullName?: string;
        shortName?: string;
        phone?: string;
        email?: string;
        accessLevel?: 'SYSTEM_ADMIN' | 'HOLDING_ADMIN' | 'FARM_ADMIN' | 'USER';
      };
      if (
        body.accessLevel &&
        ACCESS_LEVEL_RANK[body.accessLevel] >
          ACCESS_LEVEL_RANK[request.user.accessLevel]
      ) {
        return reply
          .status(403)
          .send({ error: 'Не можна встановити рівень вищий за ваш власний' });
      }
      const updated = await prisma.user.update({
        where: { id },
        data: {
          ...(body.fullName !== undefined ? { fullName: body.fullName } : {}),
          ...(body.shortName !== undefined ? { shortName: body.shortName } : {}),
          ...(body.phone !== undefined ? { phone: body.phone } : {}),
          ...(body.email !== undefined ? { email: body.email } : {}),
          ...(body.accessLevel !== undefined
            ? { accessLevel: body.accessLevel }
            : {}),
        },
      });
      return updated;
    },
  );

  app.delete(
    '/users/:id',
    { preHandler: requirePermission('MANAGE_USERS') },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      if (id === request.user.sub) {
        return reply
          .status(400)
          .send({ error: 'Не можна видалити власний обліковий запис' });
      }
      await prisma.user.delete({ where: { id } });
      return { deleted: true };
    },
  );

  app.delete(
    '/grants/:grantId',
    { preHandler: requirePermission('MANAGE_USERS') },
    async (request) => {
      const { grantId } = request.params as { grantId: string };
      await prisma.userAccessGrant.delete({ where: { id: grantId } });
      return { deleted: true };
    },
  );
}
