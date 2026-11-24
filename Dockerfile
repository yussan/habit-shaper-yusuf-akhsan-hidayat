FROM node:22-bookworm-slim

ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0

RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates openssl \
 && rm -rf /var/lib/apt/lists/* \
 && corepack enable \
 && corepack prepare pnpm@10.34.5 --activate

WORKDIR /app

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .

# Prisma config resolves DATABASE_URL even for client generation. The URL below
# is build-time only; Compose injects the real MySQL service URL at runtime.
ARG BUILD_DATABASE_URL=mysql://root:build@localhost:3306/habit_sharper
RUN DATABASE_URL="$BUILD_DATABASE_URL" pnpm prisma:generate \
 && DATABASE_URL="$BUILD_DATABASE_URL" pnpm build

ENV NODE_ENV=production

EXPOSE 3000

CMD ["sh", "scripts/docker-entrypoint.sh"]
