# Multi-stage production Dockerfile for AgroPulse API (@farm/api)
FROM node:22-alpine AS base
RUN apk add --no-cache openssl
WORKDIR /app

# 1. Install workspace dependencies & build shared packages + API
FROM base AS builder
COPY package.json tsconfig.base.json turbo.json ./
COPY packages/types/package.json ./packages/types/
COPY packages/validation/package.json ./packages/validation/
COPY packages/store/package.json ./packages/store/
COPY packages/ui/package.json ./packages/ui/
COPY apps/api/package.json ./apps/api/

RUN npm install --workspaces --include-workspace-root

COPY packages ./packages
COPY apps/api ./apps/api

RUN npm run build --workspace=@farm/types \
 && npm run build --workspace=@farm/validation \
 && npm run db:generate --workspace=@farm/api \
 && npm run build --workspace=@farm/api

# 2. Production runner with non-root user
FROM base AS runner
ENV NODE_ENV=production
WORKDIR /app

RUN addgroup --system --gid 1001 nodejs \
 && adduser --system --uid 1001 apiuser

COPY --from=builder /app/package.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages/types ./packages/types
COPY --from=builder /app/packages/validation ./packages/validation
COPY --from=builder /app/apps/api/package.json ./apps/api/
COPY --from=builder /app/apps/api/dist ./apps/api/dist
COPY --from=builder /app/apps/api/prisma ./apps/api/prisma

USER apiuser
EXPOSE 4000

HEALTHCHECK --interval=15s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:4000/health || exit 1

CMD ["sh", "-c", "npx prisma db push --schema=apps/api/prisma/schema.prisma --skip-generate && node apps/api/dist/server.js"]
