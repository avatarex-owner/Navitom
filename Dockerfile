FROM registry.red-soft.ru/ubi8/nodejs-20:latest AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

FROM base AS deps
COPY package.json package-lock.json ./
RUN npm ci

FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN mkdir -p public
RUN npm run db:generate
RUN npm run build

FROM registry.red-soft.ru/ubi8/nodejs-20:latest AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=80
ENV HOSTNAME=0.0.0.0

COPY --from=deps /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/storage ./storage

USER 0
RUN mkdir -p /app/storage/uploads && chown -R 1001:0 /app
USER 1001

EXPOSE 80

CMD ["sh", "-c", "./node_modules/.bin/prisma migrate deploy && node server.js"]
