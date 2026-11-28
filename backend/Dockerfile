FROM node:22-alpine AS builder
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml* package-lock.json* ./
RUN if [ -f pnpm-lock.yaml ]; then pnpm install --frozen-lockfile; else npm ci; fi
COPY . .
RUN npm run build
RUN if [ -f pnpm-lock.yaml ]; then pnpm prune --prod; else npm prune --omit=dev; fi

FROM node:22-alpine AS runner
ENV NODE_ENV=production \
    UPLOAD_DIR=/app/storage/uploads
WORKDIR /app
COPY --from=builder --chown=node:node /app/package.json ./package.json
COPY --from=builder --chown=node:node /app/node_modules ./node_modules
COPY --from=builder --chown=node:node /app/dist ./dist
RUN mkdir -p /app/storage/uploads && chown -R node:node /app/storage
USER node
CMD ["node", "dist/main.js"]
