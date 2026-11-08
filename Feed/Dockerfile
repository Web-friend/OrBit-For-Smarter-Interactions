# syntax=docker/dockerfile:1

FROM docker.io/oven/bun:1.4.1 AS build
WORKDIR /app

COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

COPY . .

# Vite inlines $env/static/public at build time, so these must be provided:
#   docker build --build-arg PUBLIC_SUPABASE_URL=... --build-arg PUBLIC_SUPABASE_PUBLISHABLE_KEY=...
ARG PUBLIC_SUPABASE_URL
ARG PUBLIC_SUPABASE_PUBLISHABLE_KEY
ENV PUBLIC_SUPABASE_URL=$PUBLIC_SUPABASE_URL
ENV PUBLIC_SUPABASE_PUBLISHABLE_KEY=$PUBLIC_SUPABASE_PUBLISHABLE_KEY

# These are only needed to satisfy module-level configuration checks while
# building. They are not copied into the runtime stage; real values are
# supplied to the container at run time.
ARG DATABASE_URL=postgresql://build:build@localhost:5432/build
ARG SESSION_PASSWORD=build-only-session-password-at-least-32-characters
ARG VALKEY_URL=redis://localhost:6379
ENV DATABASE_URL=$DATABASE_URL
ENV SESSION_PASSWORD=$SESSION_PASSWORD
ENV VALKEY_URL=$VALKEY_URL

RUN bun run build

FROM docker.io/oven/bun:1.4.1 AS runtime
WORKDIR /app

ENV NODE_ENV=production
ENV BODY_SIZE_LIMIT=6M

# The adapter-node output externalises its runtime packages, so the
# production image needs the installed modules as well as the build output.
COPY --from=build /app/package.json ./package.json
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/build ./build

EXPOSE 3000

CMD ["bun", "build/index.js"]
