import type { FastifyReply, FastifyRequest } from 'fastify';
import type { AccessLevel, Permission, UserRole } from '@farm/types';
import { prisma } from '../lib/prisma.js';

export interface JwtUserPayload {
  sub: string;
  email: string;
  role: UserRole;
  accessLevel: AccessLevel;
  organizationId: string;
}

declare module '@fastify/jwt' {
  interface FastifyJWT {
    payload: JwtUserPayload;
    user: JwtUserPayload;
  }
}

export const ACCESS_LEVEL_RANK: Record<AccessLevel, number> = {
  SYSTEM_ADMIN: 4,
  HOLDING_ADMIN: 3,
  FARM_ADMIN: 2,
  USER: 1,
};

export const ALL_PERMISSIONS: Permission[] = [
  'MANAGE_HOLDINGS',
  'MANAGE_FARMS',
  'MANAGE_ROLES',
  'MANAGE_USERS',
  'MANAGE_STRUCTURE',
  'MANAGE_DICTIONARIES',
  'MANAGE_BATCHES',
  'TRANSFER_BETWEEN_FARMS',
  'RECORD_MORTALITY',
  'RECORD_MEDICAL',
  'VIEW_REPORTS',
];

export async function authenticate(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  try {
    await request.jwtVerify();
  } catch {
    return reply.status(401).send({ error: 'Unauthorized' });
  }
}

export function requireRole(allowed: UserRole[]) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    await authenticate(request, reply);
    if (reply.sent) return;
    if (
      request.user.accessLevel === 'SYSTEM_ADMIN' ||
      request.user.accessLevel === 'HOLDING_ADMIN'
    ) {
      return;
    }
    if (!allowed.includes(request.user.role)) {
      return reply.status(403).send({ error: 'Insufficient permissions' });
    }
  };
}

export async function getUserEffectivePermissions(
  userId: string,
  accessLevel: AccessLevel,
): Promise<Permission[]> {
  if (accessLevel === 'SYSTEM_ADMIN') {
    return ALL_PERMISSIONS;
  }
  const grants = await prisma.userAccessGrant.findMany({
    where: { userId },
    include: { roleTemplate: true },
  });
  const set = new Set<Permission>();
  for (const g of grants) {
    for (const p of g.roleTemplate.permissions) {
      set.add(p as Permission);
    }
  }
  return Array.from(set);
}

export function requirePermission(permission: Permission) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    await authenticate(request, reply);
    if (reply.sent) return;
    const perms = await getUserEffectivePermissions(
      request.user.sub,
      request.user.accessLevel,
    );
    if (!perms.includes(permission)) {
      return reply
        .status(403)
        .send({ error: `Відсутнє право доступу: ${permission}` });
    }
  };
}
