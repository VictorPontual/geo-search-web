#!/bin/sh
# Gera o config.json lido pelo Angular na inicialização.
# Executado pelo entrypoint oficial do nginx (pasta /docker-entrypoint.d).
# A mesma imagem serve qualquer ambiente: basta definir API_BASE_URL.
set -eu

API_BASE_URL="${API_BASE_URL:-http://localhost:3000/api}"
# Escapa aspas e barras invertidas para manter o JSON válido.
ESCAPED=$(printf '%s' "$API_BASE_URL" | sed 's/\\/\\\\/g; s/"/\\"/g')

printf '{ "apiBaseUrl": "%s" }\n' "$ESCAPED" > /usr/share/nginx/html/config.json
echo "config.json gerado com apiBaseUrl=$API_BASE_URL"

