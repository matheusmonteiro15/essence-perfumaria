# ============================================================
# Dockerfile — ESSENCE API (Google Cloud Run / Docker)
# Build a partir da raiz do repositório:
#   docker build -t essence-api .
# ============================================================

# Estágio 1: instala apenas dependências de produção (sem Jest, Puppeteer, Nodemon)
FROM node:22-alpine AS deps
WORKDIR /app/backend

COPY backend/package.json backend/package-lock.json ./
RUN npm ci --omit=dev

# Estágio 2: imagem final enxuta e segura (usuário não-root)
FROM node:22-alpine AS runner
WORKDIR /app/backend

ENV NODE_ENV=production
ENV PORT=8080

# Copia dependências de produção já resolvidas
COPY --from=deps /app/backend/node_modules ./node_modules

# Copia código-fonte do backend + scripts utilitários de banco
COPY backend/package.json ./
COPY backend/src ./src
COPY backend/setup.js backend/run-seeds.js ./

# Copia Swagger e scripts SQL preservando caminhos relativos (../../docs e ../database)
COPY docs/swagger.json /app/docs/swagger.json
COPY database /app/database

# Ajusta permissões para usuário não-root fornecido pela imagem Node oficial
RUN chown -R node:node /app
USER node

# Cloud Run injeta a variável PORT automaticamente (padrão 8080)
EXPOSE 8080

CMD ["node", "src/server.js"]
