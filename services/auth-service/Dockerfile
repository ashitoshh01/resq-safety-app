# =============================================
# Auth Service — Multi-stage Docker build
# Non-root user, production-optimized
# =============================================

# --- Stage 1: Build ---
FROM node:22-alpine AS builder

WORKDIR /app

# Copy root workspace files
COPY package.json package-lock.json* ./
COPY packages/shared-types/package.json ./packages/shared-types/
COPY services/auth-service/package.json ./services/auth-service/

# Install dependencies
RUN npm install --workspace=@resq/auth-service --workspace=@resq/shared-types

# Copy source
COPY packages/shared-types/ ./packages/shared-types/
COPY services/auth-service/ ./services/auth-service/
COPY tsconfig.base.json ./

# Build shared-types first, then auth-service
RUN npm run build --workspace=@resq/shared-types
RUN npm run build --workspace=@resq/auth-service

# --- Stage 2: Production ---
FROM node:22-alpine AS production

# Security: run as non-root user
RUN addgroup -g 1001 -S resq && \
    adduser -S resq -u 1001 -G resq

WORKDIR /app

# Copy built artifacts
COPY --from=builder /app/packages/shared-types/dist ./packages/shared-types/dist
COPY --from=builder /app/packages/shared-types/package.json ./packages/shared-types/
COPY --from=builder /app/services/auth-service/dist ./services/auth-service/dist
COPY --from=builder /app/services/auth-service/package.json ./services/auth-service/
COPY --from=builder /app/services/auth-service/migrations ./services/auth-service/migrations
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./

# Switch to non-root user
USER resq

EXPOSE 3001

HEALTHCHECK --interval=30s --timeout=3s --retries=3 \
  CMD wget -qO- http://localhost:3001/v1/health || exit 1

CMD ["node", "services/auth-service/dist/main.js"]
