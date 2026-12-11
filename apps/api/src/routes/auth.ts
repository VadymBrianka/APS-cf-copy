import type { FastifyInstance } from 'fastify';
import bcrypt from 'bcryptjs';
import { loginSchema, registerSchema } from '@farm/validation';
import { prisma } from '../lib/prisma.js';
import {
  ALL_PERMISSIONS,
  authenticate,
  getUserEffectivePermissions,
  type JwtUserPayload,
} from '../middleware/auth.js';
import { env } from '../env.js';

function toSlug(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return `${base || 'farm'}-${Math.random().toString(36).slice(2, 6)}`;
}

async function buildUserProfile(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      organization: true,
      grants: {
        include: {
          holding: { select: { name: true } },
          farm: { select: { name: true } },
          roleTemplate: true,
        },
      },
    },
  });
  if (!user) return null;

  const permissions = await getUserEffectivePermissions(
    user.id,
    user.accessLevel,
  );

  return {
    id: user.id,
    email: user.email,
    phone: user.phone,
    fullName: user.fullName,
    shortName: user.shortName,
    role: user.role,
    accessLevel: user.accessLevel,
    organizationId: user.organizationId,
    organizationName: user.organization.name,
    permissions,
    grants: user.grants.map((g) => ({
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
  };
}

export async function authRoutes(app: FastifyInstance): Promise<void> {
  app.post('/register', async (request, reply) => {
    const parsed = registerSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: parsed.error.flatten() });
    }

    const { organizationName, fullName, shortName, phone, email, password } =
      parsed.data;
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return reply.status(409).send({ error: 'Email вже зареєстровано' });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const org = await prisma.organization.create({
      data: {
        name: organizationName,
        slug: toSlug(organizationName),
        users: {
          create: {
            email,
            phone: phone ?? null,
            fullName,
            shortName: shortName ?? fullName.split(' ').slice(0, 2).join(' '),
            passwordHash,
            role: 'OWNER',
            accessLevel: 'SYSTEM_ADMIN',
          },
        },
        holdings: {
          create: {
            name: organizationName,
            code: 'HLD-01',
            farms: {
              create: {
                name: 'Головна ферма №1',
                code: 'FRM-01',
              },
            },
          },
        },
      },
      include: { users: true },
    });

    const user = org.users[0];
    const holding = await prisma.holding.findFirst({
      where: { organizationId: org.id },
    });
    if (holding) {
      const roleTemplate = await prisma.roleTemplate.create({
        data: {
          name: 'Адміністратор системи',
          level: 'SYSTEM_ADMIN',
          holdingId: holding.id,
          permissions: ALL_PERMISSIONS,
        },
      });
      await prisma.userAccessGrant.create({
        data: {
          userId: user.id,
          holdingId: holding.id,
          roleTemplateId: roleTemplate.id,
        },
      });
    }

    const payload: JwtUserPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      accessLevel: user.accessLevel,
      organizationId: org.id,
    };

    const accessToken = app.jwt.sign(payload, {
      expiresIn: env.JWT_ACCESS_EXPIRES_IN,
    });
    const refreshToken = app.jwt.sign(payload, {
      expiresIn: env.JWT_REFRESH_EXPIRES_IN,
    });

    const profile = await buildUserProfile(user.id);
    return reply.status(201).send({
      user: profile,
      accessToken,
      refreshToken,
    });
  });

  app.post('/login', async (request, reply) => {
    const parsed = loginSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: parsed.error.flatten() });
    }

    const { email, password } = parsed.data;
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return reply.status(401).send({ error: 'Невірний email або пароль' });
    }

    const payload: JwtUserPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      accessLevel: user.accessLevel,
      organizationId: user.organizationId,
    };

    const accessToken = app.jwt.sign(payload, {
      expiresIn: env.JWT_ACCESS_EXPIRES_IN,
    });
    const refreshToken = app.jwt.sign(payload, {
      expiresIn: env.JWT_REFRESH_EXPIRES_IN,
    });

    const profile = await buildUserProfile(user.id);
    return {
      user: profile,
      accessToken,
      refreshToken,
    };
  });

  app.get('/me', { preHandler: authenticate }, async (request, reply) => {
    const profile = await buildUserProfile(request.user.sub);
    if (!profile) {
      return reply.status(404).send({ error: 'User not found' });
    }
    return profile;
  });
}
