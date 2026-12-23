# ---- Etapa 1: build da aplicação Angular ----
FROM node:24-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY . .
RUN npm run build

# ---- Etapa 2: nginx sem root servindo os arquivos estáticos ----
FROM nginxinc/nginx-unprivileged:1.27-alpine AS runtime

COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --chmod=755 docker/entrypoint.sh /docker-entrypoint.d/00-entrypoint-config.sh
COPY --from=build --chown=101:0 /app/dist/geo-search-web/browser /usr/share/nginx/html

# O entrypoint (usuário 101, sem root) precisa escrever o config.json nesta pasta.
USER root
RUN chown 101:0 /usr/share/nginx/html && chmod 775 /usr/share/nginx/html
USER 101

ENV API_BASE_URL=http://localhost:3000/api
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1:8080/healthz || exit 1
