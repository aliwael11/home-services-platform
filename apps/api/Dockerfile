# API image for staging (ADR-0008). Build from the repository root:
#   docker build -f apps/api/Dockerfile -t altamayoz-api .
# npm workspaces share one lockfile at the root, so the root is the build context.

FROM node:24-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY apps/dashboard/package.json apps/dashboard/
# --ignore-scripts: the root "prepare" (husky) is for developers only.
RUN npm ci --ignore-scripts -w apps/api
COPY apps/api apps/api
WORKDIR /app/apps/api
# prisma.config.ts reads DATABASE_URL; generating the client never connects to it.
RUN DATABASE_URL=postgresql://build@localhost/build npx prisma generate \
 && npm run build

FROM node:24-slim
ENV NODE_ENV=production
# Prisma's migration engine needs OpenSSL.
RUN apt-get update -y && apt-get install -y --no-install-recommends openssl \
 && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY apps/dashboard/package.json apps/dashboard/
# Install scripts stay off (husky), except Prisma's: it fetches the migration engine
# that `prisma migrate deploy` runs at start.
RUN npm ci --ignore-scripts --omit=dev -w apps/api \
 && npm rebuild prisma @prisma/engines \
 && npm cache clean --force
WORKDIR /app/apps/api
COPY apps/api/prisma.config.ts apps/api/docker-start.sh ./
COPY apps/api/prisma/schema.prisma prisma/
COPY apps/api/prisma/migrations prisma/migrations
COPY --from=build /app/apps/api/dist dist
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s \
  CMD node -e "fetch('http://localhost:'+(process.env.PORT||3000)+'/api/v1/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
CMD ["sh", "docker-start.sh"]
