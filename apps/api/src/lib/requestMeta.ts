import type { FastifyRequest } from 'fastify';
import type { ClientPlatform } from '@prisma/client';
import { prisma } from './prisma.js';

export function getClientPlatform(request: FastifyRequest): ClientPlatform {
  const raw = String(request.headers['x-client-platform'] || 'WEB').toUpperCase();
  if (raw === 'IOS' || raw === 'ANDROID' || raw === 'WEB') {
    return raw;
  }
  return 'WEB';
}

export async function getActorName(userId: string): Promise<string> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { shortName: true, fullName: true, email: true },
  });
  return user?.shortName || user?.fullName || user?.email || userId;
}
