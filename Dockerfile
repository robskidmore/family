# One image, four commands (web, worker, realtime, migrate) dispatched by
# docker/entrypoint.sh. Compose runs each as its own service.

FROM node:24-alpine AS base
RUN corepack enable

FROM base AS deps
WORKDIR /app
COPY . .
RUN pnpm install --frozen-lockfile

FROM deps AS builder
WORKDIR /app
# Skips env-var validation at build time (see apps/web/src/env.ts); nothing
# here talks to a database.
ENV CI=true
RUN pnpm turbo run build --filter=@family/web

FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV HOSTNAME=0.0.0.0
ENV PORT=3000
RUN addgroup --system --gid 1001 family && \
    adduser --system --uid 1001 family

COPY --from=builder /app/apps/web/.next/standalone ./
COPY --from=builder /app/apps/web/.next/static ./apps/web/.next/static
COPY --from=builder /app/apps/web/public ./apps/web/public
# The standalone output above is self-contained for `web`, but `migrate`,
# `worker` and `realtime` run their TypeScript straight through tsx, so they
# need the full install and the workspace source alongside it.
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages ./packages
COPY docker/entrypoint.sh ./docker/entrypoint.sh
RUN chmod +x ./docker/entrypoint.sh && chown -R family:family /app

USER family
EXPOSE 3000
ENTRYPOINT ["./docker/entrypoint.sh"]
CMD ["web"]
