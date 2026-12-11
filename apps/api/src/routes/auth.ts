import type { FastifyInstance } from 'fastify';
import bcrypt from 'bcryptjs';
import { loginSchema, registerSchema } from '@farm/validation';
import { prisma } from '../lib/prisma.js';
import { authenticate, type JwtUserPayload } from '../middleware/auth.js';
import { env } from '../env.js';

function toSlug(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return `${base || 'farm'}-${Math.random().toString(36).slice(2, 6)}`;
}

export async function authRoutes(app: FastifyInstance): Promise<void> {
  app.post('/register', async (request, reply) => {
    const parsed = registerSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: parsed.error.flatten() });
    }

    const { organizationName, fullName, email, password } = parsed.data;
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return reply.status(409).send({ error: 'Email already registered' });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const org = await prisma.organization.create({
      data: {
        name: organizationName,
        slug: toSlug(organizationName),
        users: {
          create: {
            email,
            fullName,
            passwordHash,
            role: 'OWNER',
          },
        },
        barns: {
          create: [
            {
              name: 'Корпус Дорощування №1',
              code: 'NUR-01',
              type: 'NURSERY',
              capacity: 1000,
            },
            {
              name: 'Корпус Відгодівлі №1',
              code: 'FIN-01',
              type: 'FINISHING',
              capacity: 1500,
            },
          ],
        },
      },
      include: { users: true },
    });

    const user = org.users[0];
    const payload: JwtUserPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      organizationId: org.id,
    };

    const accessToken = app.jwt.sign(payload, {
      expiresIn: env.JWT_ACCESS_EXPIRES_IN,
    });
    const refreshToken = app.jwt.sign(payload, {
      expiresIn: env.JWT_REFRESH_EXPIRES_IN,
    });

    return reply.status(201).send({
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        organizationId: org.id,
        organizationName: org.name,
      },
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
    const user = await prisma.user.findUnique({
      where: { email },
      include: { organization: true },
    });

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return reply.status(401).send({ error: 'Невірний email або пароль' });
    }

    const payload: JwtUserPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      organizationId: user.organizationId,
    };

    const accessToken = app.jwt.sign(payload, {
      expiresIn: env.JWT_ACCESS_EXPIRES_IN,
    });
    const refreshToken = app.jwt.sign(payload, {
      expiresIn: env.JWT_REFRESH_EXPIRES_IN,
    });

    return {
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        organizationId: user.organizationId,
        organizationName: user.organization.name,
      },
      accessToken,
      refreshToken,
    };
  });

  app.get('/me', { preHandler: authenticate }, async (request, reply) => {
    const user = await prisma.user.findUnique({
      where: { id: request.user.sub },
      include: { organization: true },
    });
    if (!user) {
      return reply.status(404).send({ error: 'User not found' });
    }
    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      organizationId: user.organizationId,
      organizationName: user.organization.name,
    };
  });
}
