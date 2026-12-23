# Geo Search Web

Frontend em **Angular 22 + TypeScript** para buscar lugares por proximidade. Ele consome o gateway
do projeto [geo-search-microservices](https://github.com/VictorPontual/geo-search-microservices)
(Node/TypeScript + serviço geo em Python/FastAPI com PostGIS).

O foco do projeto é mostrar uma aplicação Angular moderna, testada e pronta para rodar em
container/Kubernetes: componentes standalone, signals, reactive forms, HttpClient tipado,
testes unitários, lint, Docker multi-stage e CI.

## Funcionalidades

### Busca por proximidade (`/`)

- Formulário reativo com latitude, longitude, raio (m) e categoria opcional.
- Validação no cliente seguindo os limites da API: latitude em [-90, 90], longitude em
  [-180, 180], raio entre 1 e 50.000 m. As mensagens aparecem embaixo de cada campo.
- Botão **"Usar minha localização"** (Geolocation API do navegador).
- Lista de resultados com nome, categoria e distância formatada (`850 m`, `1,2 km`).
- Mapa Leaflet (OpenStreetMap) com o centro da busca, o círculo do raio e um marcador por
  resultado, cada um com popup. Clicar num item da lista destaca o marcador e abre o popup;
  clicar no marcador destaca o item da lista.
- Centro padrão do mapa: Brasília (-15.7939, -47.8828).

### Lista de lugares (`/lugares`)

- Tabela com todos os lugares cadastrados.
- Filtro por categoria e paginação (10 por página) usando `limit`/`offset` da API.

### Estados de carregamento e erro

- Indicadores de carregamento nas duas telas.
- Erros mostram o `error.message` devolvido pelo gateway.
- Quando o serviço geo está fora do ar (`502 GEO_UNAVAILABLE`), aparece uma mensagem específica.
- Falha de conexão com o gateway (status 0) também tem uma mensagem própria.

## Como rodar localmente

Pré-requisitos: Node.js 22+ e o gateway rodando (por padrão em `http://localhost:3000`).
Veja no repositório do backend como subir tudo com Docker Compose.

```bash
npm install
npm start
```

Acesse `http://localhost:4200`. A URL da API vem de `src/environments/environment*.ts`
(padrão `http://localhost:3000/api`). O gateway libera CORS por padrão (`CORS_ORIGIN=*`).

## Scripts

| Comando           | Descrição                                    |
| ----------------- | -------------------------------------------- |
| `npm start`       | Servidor de desenvolvimento (`ng serve`)     |
| `npm run build`   | Build de produção em `dist/geo-search-web`   |
| `npm test`        | Testes unitários em modo watch               |
| `npm run test:ci` | Testes unitários uma vez (headless), para CI |
| `npm run lint`    | ESLint com as regras do angular-eslint       |
| `npm run format`  | Prettier nos arquivos de `src/`              |

## Testes

Os testes usam o runner padrão do Angular CLI (**Vitest** com jsdom), então rodam sem navegador.

- `PlacesService`: parâmetros de query, mapeamento das respostas e propagação de erros, com
  `HttpTestingController`.
- `SearchPage`: valores iniciais, mensagens de validação, renderização dos resultados, item
  selecionado, estado vazio, mensagem de erro do gateway e o caso `502 GEO_UNAVAILABLE`.
  O mapa Leaflet é trocado por um stub no teste.
- `DistancePipe`: formatação em metros/quilômetros, arredondamento na fronteira e valores inválidos.
- `toUserMessage` e `loadAppConfig`: tradução de erros HTTP e leitura da configuração em
  tempo de execução.

## Docker

Build multi-stage: a primeira etapa (`node:24-alpine`) gera o build de produção e a segunda
usa `nginxinc/nginx-unprivileged` (sem root) para servir os arquivos na porta **8080**, com
fallback de SPA para as rotas do Angular.

```bash
docker build -t geo-search-web .
docker run --rm -p 8080:8080 -e API_BASE_URL=http://localhost:3000/api geo-search-web
```

### Configuração em tempo de execução

Para usar **a mesma imagem** em qualquer ambiente, a URL da API não fica fixa no bundle:

1. Na subida do container, `docker/entrypoint.sh` escreve `/config.json` a partir da variável
   `API_BASE_URL`.
2. Antes do bootstrap, `src/main.ts` busca `config.json` e registra o valor no token `APP_CONFIG`.
3. Se o arquivo não existir (por exemplo, no `ng serve`), vale a URL do `environment`.

No Kubernetes, basta definir a variável no Deployment:

```yaml
env:
  - name: API_BASE_URL
    value: https://geo.example.com/api
```

Se o pod usar `readOnlyRootFilesystem: true`, monte um `ConfigMap` em
`/usr/share/nginx/html/config.json` (com `subPath`) em vez de depender do entrypoint.

O nginx também expõe `/healthz`, que pode ser usado em liveness/readiness probes.

## CI

`.github/workflows/ci.yml` roda em push na `main` e em pull requests:

1. `npm ci`
2. `npm run lint`
3. `npm run test:ci`
4. `npm run build`
5. `docker build` e um smoke test da imagem (index, rota da SPA e `config.json`).

## Arquitetura

```
src/app/
├── core/
│   ├── config/      # APP_CONFIG + loadAppConfig (config.json em tempo de execução)
│   ├── models/      # Place, PlaceWithDistance, PlacesPage, ApiError, categorias
│   ├── services/    # PlacesService (HttpClient tipado)
│   └── utils/       # toUserMessage: HttpErrorResponse -> mensagem para o usuário
├── shared/
│   ├── components/  # PlacesMap (Leaflet)
│   └── pipes/       # distance, categoryLabel
└── features/
    ├── search/      # SearchPage: formulário + resultados + mapa
    └── places/      # PlacesListPage: tabela com filtro e paginação
```

Decisões principais:

- **Standalone + signals, sem zone.js**: o estado das telas fica em `signal`/`computed`, e o
  Angular atualiza a view sem precisar de zone.js.
- **Rotas com lazy loading**: cada tela é um chunk separado, então o Leaflet só é baixado na busca.
- **Mapa isolado em um componente** que recebe `center`, `radiusM`, `places` e `selectedId`
  como inputs e reage com `effect()`. Assim a página não conhece a API do Leaflet e o mapa
  pode ser trocado por um stub nos testes.
- **Marcadores com `circleMarker`**, que dispensam os ícones PNG do Leaflet (evita o problema
  clássico de assets quebrados no bundler).
- **Contrato da API tipado** em `core/models`, espelhando o `API_CONTRACT.md` do backend.

## Backend

Gateway, serviço geo, banco PostGIS e manifests Kubernetes:
[VictorPontual/geo-search-microservices](https://github.com/VictorPontual/geo-search-microservices).
