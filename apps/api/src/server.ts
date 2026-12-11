import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import jwt from '@fastify/jwt';
import rateLimit from '@fastify/rate-limit';
import { env } from './env.js';
import { prisma } from './lib/prisma.js';
import { authRoutes } from './routes/auth.js';
import { adminRoutes } from './routes/admin.js';
import { barnRoutes } from './routes/barns.js';
import { batchRoutes } from './routes/batches.js';
import { dashboardRoutes } from './routes/dashboard.js';
import { dictionaryRoutes } from './routes/dictionaries.js';
import { structureRoutes } from './routes/structure.js';
import { syncRoutes } from './routes/sync.js';
import { transferRoutes } from './routes/transfers.js';

export async function buildServer() {
  const app = Fastify({
    logger: {
      level: env.NODE_ENV === 'production' ? 'info' : 'debug',
    },
    trustProxy: true,
  });

  await app.register(helmet, {
    contentSecurityPolicy: false,
  });

  const allowedOrigins = env.CORS_ORIGINS.split(',').map((o) => o.trim());
  await app.register(cors, {
    origin: allowedOrigins,
    credentials: true,
  });

  await app.register(rateLimit, {
    max: 120,
    timeWindow: '1 minute',
  });

  await app.register(jwt, {
    secret: env.JWT_ACCESS_SECRET,
  });

  app.get('/health', async (_request, reply) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      return { status: 'ok', timestamp: new Date().toISOString() };
    } catch {
      return reply.status(503).send({ status: 'unhealthy' });
    }
  });

  await app.register(authRoutes, { prefix: '/api/v1/auth' });
  await app.register(adminRoutes, { prefix: '/api/v1/admin' });
  await app.register(structureRoutes, { prefix: '/api/v1/structure' });
  await app.register(dictionaryRoutes, { prefix: '/api/v1/dictionaries' });
  await app.register(transferRoutes, { prefix: '/api/v1/transfers' });
  await app.register(dashboardRoutes, { prefix: '/api/v1/dashboard' });
  await app.register(barnsRoutes, { prefix: '/api/v1/barns' });
  await app.register(batchRoutes, { prefix: '/api/v1/batches' });
  await app.register(syncRoutes, { prefix: '/api/v1/sync' });

  return app;
}

async function start() {
  const app = await buildServer();
  try {
    await app.listen({ port: env.API_PORT, host: env.API_HOST });
    app.log.info(`AgroPulse API running on http://${env.API_HOST}:${env.API_PORT}`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}

start();
