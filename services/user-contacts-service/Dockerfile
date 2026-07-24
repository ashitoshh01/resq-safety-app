# User/Contacts Service — Multi-stage Docker build
FROM node:22-alpine AS builder
WORKDIR /app
COPY package.json package-lock.json* ./
COPY packages/shared-types/package.json ./packages/shared-types/
COPY services/user-contacts-service/package.json ./services/user-contacts-service/
RUN npm install --workspace=@resq/user-contacts-service --workspace=@resq/shared-types
COPY packages/shared-types/ ./packages/shared-types/
COPY services/user-contacts-service/ ./services/user-contacts-service/
COPY tsconfig.base.json ./
RUN npm run build --workspace=@resq/shared-types
RUN npm run build --workspace=@resq/user-contacts-service

FROM node:22-alpine AS production
RUN addgroup -g 1001 -S resq && adduser -S resq -u 1001 -G resq
WORKDIR /app
COPY --from=builder /app/packages/shared-types/dist ./packages/shared-types/dist
COPY --from=builder /app/packages/shared-types/package.json ./packages/shared-types/
COPY --from=builder /app/services/user-contacts-service/dist ./services/user-contacts-service/dist
COPY --from=builder /app/services/user-contacts-service/package.json ./services/user-contacts-service/
COPY --from=builder /app/services/user-contacts-service/migrations ./services/user-contacts-service/migrations
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./
USER resq
EXPOSE 3002
HEALTHCHECK --interval=30s --timeout=3s --retries=3 \
  CMD wget -qO- http://localhost:3002/v1/health || exit 1
CMD ["node", "services/user-contacts-service/dist/main.js"]
