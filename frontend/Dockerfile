# Production image for the PlusOne Next.js frontend.
# Multi-stage: compile with full devDeps, then ship a slim runtime.
#
# We deliberately use `next build` + `next start` (instead of standalone
# output) because next.config.ts is loaded at server *startup*, so
# NEXT_PUBLIC_API_URL / BACKEND_URL are read from the container environment
# at runtime — the image stays portable across environments.

# ---- build stage ----
FROM node:22-alpine AS builder

WORKDIR /app

# Install dependencies first for better Docker layer caching
COPY package.json package-lock.json .npmrc ./
RUN npm ci

COPY . .
RUN npm run build

# ---- runtime stage ----
FROM node:22-alpine

WORKDIR /app

ENV NODE_ENV=production

# Production dependencies only
COPY package.json package-lock.json .npmrc ./
RUN npm ci --omit=dev

# Build artifacts + runtime config (rewrites/proxy read env at startup)
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/next.config.ts ./next.config.ts

# `next start` may write to .next/cache (cacheComponents) — keep it writable
RUN chown -R node:node /app
USER node

EXPOSE 3000

CMD ["npm", "run", "start"]