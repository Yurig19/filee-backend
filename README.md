# Template Backend API

![CI](https://github.com/Yurig19/backend-template-v1/actions/workflows/ci.yml/badge.svg)
![Node](https://img.shields.io/badge/node-22+-brightgreen)
![License](https://img.shields.io/badge/license-MIT-blue)

Backend template em NestJS com arquitetura modular, CQRS, Prisma, PostgreSQL, autenticação JWT, upload de arquivos, auditoria, logs de erro, templates de e-mail e suíte de testes separada por tipo.

## Visão Geral

Este projeto foi estruturado para servir como base de APIs HTTP em NestJS com:

- organização por módulos de domínio
- separação entre camadas `application`, `domain`, `infrastructure` e `http`
- autenticação JWT com rotação de refresh token e lockout por tentativas falhas
- logs estruturados com Pino e métricas Prometheus via prom-client
- rate limiting distribuído com Redis e fallback em memória
- segurança HTTP com helmet (HSTS, CSP, X-Frame-Options)
- logs centralizados de erro com filtro global
- auditoria automática via interceptor
- suporte a upload local ou S3
- templates de e-mail com inicialização automática
- testes separados em `unit`, `integration` e `e2e`

## Stack

- `NestJS` — framework principal
- `TypeScript`
- `Prisma ORM`
- `PostgreSQL`
- `JWT` + `Passport`
- `CQRS`
- `Swagger` + `Scalar API Reference`
- `RabbitMQ` — eventos entre serviços
- `Redis` — rate limiting distribuído (opcional)
- `Pino` — logs estruturados JSON
- `prom-client` — métricas Prometheus
- `helmet` — headers de segurança HTTP
- `Jest` + `Testcontainers`
- `Docker Compose`
- `Biome` — linting e formatação

## Funcionalidades Principais

- `Auth`: login, registro, refresh token com rotação, logout por dispositivo, logout total, recuperação e reset de senha
- `Users`: criação, listagem, consulta por UUID, atualização e soft delete
- `Files`: upload, consulta, download e deleção lógica
- `Audits`: listagem de auditorias geradas pelo interceptor global
- `Error Logs`: persistência e listagem de erros tratados pelo filtro global
- `Email Template`: renderização e envio de templates SMTP
- `Notifications`: eventos em tempo real via WebSocket
- `Init`: bootstrap inicial de roles, admin e templates

## Arquitetura

```
┌─────────────────────────────────────────────────────────────┐
│                          Clientes                           │
│              Browser / Mobile / Servidor externo            │
└───────────────┬─────────────────────────┬───────────────────┘
                │ HTTP REST               │ WebSocket
                ▼                         ▼
┌──────────────────────┐     ┌────────────────────────────┐
│     API Gateway      │     │   Notifications Service    │
│  src/main.gateway.ts │     │ src/main.notifications.ts  │
│                      │     │                            │
│  - REST endpoints    │     │  - Consome eventos RMQ     │
│  - Swagger/Scalar    │     │  - Publica via WebSocket   │
│  - Autenticação JWT  │     │  - Porta 8090              │
│  - Rate limiting     │     └────────────┬───────────────┘
│  - CSRF / helmet     │                  │
└──────────┬───────────┘                  │
           │ Publica eventos              │ Consome eventos
           ▼                             ▼
┌──────────────────────────────────────────────────────────────┐
│                         RabbitMQ                             │
│              users.events      files.events                  │
└──────────────────────────────┬───────────────────────────────┘
                               │
                               ▼
┌──────────────────────────────────────────────────────────────┐
│                        PostgreSQL                            │
│  users  roles  files  audits  notifications  refreshTokens   │
│  passwordResets  errorLogs  emailTemplates                   │
└──────────────────────────────────────────────────────────────┘

           Redis (opcional)
           └─ Rate limiting distribuído entre réplicas
```

Execução em processos separados:

- `API Gateway` (`src/main.gateway.ts`): expõe HTTP/Swagger e publica eventos
- `Notifications Service` (`src/main.notifications.ts`): consome eventos RMQ, envia e-mails e publica notificações WebSocket

Comunicação entre processos:

- evento `user.created.v1` publicado pelo contexto de `Users`
- evento `file.created.v1` publicado pelo contexto de `Files`
- consumo no `Notifications Service` via RabbitMQ (`users.events` e `files.events`)
- broadcast em tempo real via namespace WebSocket `/notifications`

Detalhes do módulo de notificações:

- [src/modules/notifications/README.md](./src/modules/notifications/README.md)

Catálogo e política de contratos de evento:

- [docs/events.md](./docs/events.md)

Cada módulo segue o mesmo desenho:

```text
src/modules/<feature>/
├── application/
│   ├── commands/
│   ├── queries/
│   ├── dtos/
│   ├── services/
│   └── initializers/
├── domain/
│   ├── entities/
│   ├── interfaces/
│   ├── mappers/
│   ├── value-objects/
│   ├── enums/
│   └── constants/
├── infrastructure/
│   └── repositories/
├── http/
└── <feature>.module.ts
```

Camadas compartilhadas ficam em `src/core`:

- `config`: carregamento e validação de ambiente
- `decorators`: decorators HTTP e de autorização
- `filters`: tratamento global de exceções
- `guards`: JWT e roles
- `interceptors`: auditoria e observabilidade HTTP
- `observability`: Pino logger, métricas Prometheus, request context
- `security`: hash de senha, códigos de reset e helpers correlatos
- `database`: config e seeds

## Decisões Técnicas

### Por que CQRS?

O padrão separa operações que modificam estado (Commands) de operações que apenas leem (Queries). Isso torna cada caso de uso independente — um `AuthLoginHandler` não conhece nada do `ListUsersHandler`. O benefício prático é que adicionar, modificar ou testar um caso de uso não implica risco de quebrar outro. Em projetos que crescem com múltiplos desenvolvedores, essa independência reduz conflitos e facilita revisões de código.

### Por que dois processos separados?

O `API Gateway` e o `Notifications Service` têm responsabilidades e ciclos de vida diferentes. O gateway lida com requisições HTTP síncronas e precisa de baixa latência. O serviço de notificações processa eventos assíncronos do RabbitMQ e mantém conexões WebSocket abertas. Separar em processos distintos permite escalar cada um de forma independente, reiniciar um sem derrubar o outro e isolar falhas — uma queda no processamento de eventos não afeta a API principal.

### Por que Testcontainers em vez de mock do banco?

Mocks do Prisma/banco validam que o código chama os métodos corretos, mas não validam que a query SQL é válida, que os índices funcionam, que as constraints são respeitadas ou que uma migration não quebrou nada. Testcontainers sobe um PostgreSQL real efêmero a cada execução — o teste prova que o sistema funciona de ponta a ponta com um banco de verdade, sem depender de um serviço externo fixo em `localhost`.

### Por que refresh token no banco em vez de só JWT?

JWT stateless não pode ser revogado antes do vencimento. Se um token for comprometido ou o usuário fizer logout, o token continua válido até expirar. Persistir o refresh token no banco e verificá-lo a cada rotação permite revogar sessões específicas (logout por dispositivo) ou todas as sessões de uma vez (logout total) — algo impossível com JWT puro.

## Módulos Carregados

O [AppModule](./src/app.module.ts) registra:

- `InitModule`
- `UserModule`
- `AuthModule`
- `FileModule`
- `EmailTemplateModule`
- `AuditsModule`
- `LogsModule`

Também aplica globalmente:

- `BaseExceptionFilter`
- `AuditInterceptor`
- `HttpObservabilityInterceptor`
- `ThrottlerGuard`

## Requisitos

- `Node.js 22+`
- `pnpm`
- `PostgreSQL`
- opcionalmente `Docker` e `Docker Compose`
- opcionalmente `Redis` (para rate limiting distribuído)

## Instalação

```bash
pnpm install
```

## Configuração de Ambiente

Use o arquivo [`.example.env`](./.example.env) como base:

```bash
cp .example.env .env
```

### Variáveis principais

#### Aplicação

- `NODE_ENV`: `development`, `production`, `test` ou `homologation`
- `PORT`: porta HTTP da aplicação
- `API_VERSION`: prefixo da API, por padrão `v1`
- `APP_URL`: URL base da aplicação
- `FRONTEND_URL`: origem liberada no CORS

#### Banco

- `DB_HOST`
- `DB_PORT`
- `DB_USER`
- `DB_PASSWORD`
- `DB_NAME`
- `DB_SCHEMA`

#### Segurança

- `JWT_SECRET`: segredo do token (obrigatório — falha no startup se ausente)
- `CODE_SECRET`: segredo do código de recuperação de senha

#### Storage

- `STORAGE_DRIVER`: `local` ou `s3`
- `UPLOAD_PATH`: diretório local de uploads
- `AWS_ACCESS_KEY_ID`
- `AWS_SECRET_ACCESS_KEY`
- `AWS_REGION`
- `AWS_S3_BUCKET`
- `AWS_ENDPOINT`

#### SMTP

- `MAIL_FROM`
- `MAIL_MESSAGE_CONTACTUS`
- `SMTP_HOST`
- `SMTP_PORT`
- `SMTP_USER`
- `SMTP_PASS`
- `SMTP_SECURE`

#### Admin inicial

- `ADMIN_NAME`
- `ADMIN_EMAIL`
- `ADMIN_PASSWORD`

#### Observabilidade

- `METRICS_ALLOWED_IPS`: IPs autorizados a acessar `/metrics` em produção (separados por vírgula). Sem este valor, o endpoint fica aberto.

#### Cache / Rate limiting

- `REDIS_URL`: URL de conexão Redis (ex: `redis://localhost:6379`). Opcional — sem ele o rate limiting usa memória local.

#### Recursos opcionais

- `ENABLE_HTTPS`
- `HTTPS_KEY_PATH`
- `HTTPS_CERT_PATH`
- `ENABLE_NGROK`
- `NGROK_AUTHTOKEN`
- `RABBITMQ_URL`
- `RABBITMQ_USERS_QUEUE`
- `RABBITMQ_FILES_QUEUE`
- `RABBITMQ_REQUEUE_ON_ERROR`
- `RABBITMQ_MAX_RETRIES`
- `EVENTS_PUBLISH_REQUIRED`
- `NOTIFICATIONS_PORT`

## Exemplo de `.env`

```env
NODE_ENV="development"
PORT="8080"
NOTIFICATIONS_PORT="8090"
API_VERSION="v1"
APP_URL="http://localhost:8080"
FRONTEND_URL="http://localhost:5173"

DB_USER="admin"
DB_PASSWORD="admin"
DB_PORT="5434"
DB_NAME="template_dev"
DB_HOST="localhost"
DB_SCHEMA="public"

JWT_SECRET="change-me"
CODE_SECRET="change-me-too"

STORAGE_DRIVER="local"
UPLOAD_PATH="uploads"

MAIL_FROM="no-reply@example.com"
SMTP_HOST=""
SMTP_PORT=""
SMTP_USER=""
SMTP_PASS=""
SMTP_SECURE=false

ADMIN_NAME="admin"
ADMIN_EMAIL="admin@admin.com"
ADMIN_PASSWORD="Teste@1901"

ENABLE_HTTPS=false
ENABLE_NGROK=false
RABBITMQ_URL="amqp://guest:guest@localhost:5672"
RABBITMQ_USERS_QUEUE="users.events"
RABBITMQ_FILES_QUEUE="files.events"
RABBITMQ_REQUEUE_ON_ERROR=true
RABBITMQ_MAX_RETRIES=3
EVENTS_PUBLISH_REQUIRED=true

# Opcional — Redis para rate limiting distribuído
# REDIS_URL="redis://localhost:6379"

# Opcional — IPs do Prometheus scraper em produção
# METRICS_ALLOWED_IPS="10.0.0.5,10.0.0.6"
```

## Banco de Dados

### Subir PostgreSQL e RabbitMQ com Docker

```bash
docker compose up -d postgres rabbitmq
```

O [docker-compose.yml](./docker-compose.yml) expõe:

- Postgres usando os valores definidos no `.env`
- RabbitMQ em `5672` e painel de gestão em `15672`
- Notifications WS em `8090`

### Aplicar migrations

Ambiente local:

```bash
pnpm prisma migrate deploy
```

Ou, em desenvolvimento:

```bash
pnpm migrate
```

### Seeds

Os seeds estão em [src/core/database/seeds](./src/core/database/seeds) e cobrem:

- usuários
- auditorias
- logs de erro
- arquivos

Se quiser usar o seed configurado no Prisma:

```bash
pnpm prisma db seed
```

## Executando a Aplicação

### Desenvolvimento

```bash
pnpm start:dev:gateway
pnpm start:dev:notifications
```

### Debug

```bash
pnpm start:debug:gateway
pnpm start:debug:notifications
```

### Produção local

```bash
pnpm build
pnpm start:prod:gateway
pnpm start:prod:notifications
```

## Execução com Docker

Subir API Gateway + Notifications + infraestrutura:

```bash
docker compose up -d
```

Logs:

```bash
docker compose logs -f
```

Parar:

```bash
docker compose down
```

## Documentação da API

Quando a aplicação sobe, ela publica:

- Swagger JSON: `http://localhost:<PORT>/swagger.json`
- API docs: `http://localhost:<PORT>/api/<API_VERSION>/docs`
- Redoc/HTML: `http://localhost:<PORT>/api/<API_VERSION>/redoc`

Exemplo com valores padrão:

- `http://localhost:8080/swagger.json`
- `http://localhost:8080/api/v1/docs`
- `http://localhost:8080/api/v1/redoc`

Endpoints de observabilidade:

- Gateway: `GET /api/v1/health/live`, `GET /api/v1/health/ready`, `GET /api/v1/metrics`
- Notifications: `GET /health/live`, `GET /health/ready`

WebSocket de notificações:

- `ws://localhost:8090/notifications`
- autenticação obrigatória com JWT (`auth.token` ou header `Authorization: Bearer <token>`)

## Prefixo e CORS

- prefixo global: `api/<API_VERSION>`
- CORS liberado apenas para `FRONTEND_URL`

## Regras de Auth e Acesso

O projeto usa:

- `JwtStrategy`
- `JwtAuthGuard`
- `RoleGuard`

Observações importantes:

- `POST /auth/register` exige usuário autenticado com role `admin`
- rotas de `audits` e `logs` também exigem role `admin`
- `verify-token` exige token válido
- após 5 tentativas de login inválidas, a conta é bloqueada por 15 minutos

## Upload de Arquivos

O módulo de arquivos suporta:

- `storage local`
- `storage s3`

Com `local`, os arquivos ficam servidos estaticamente em:

```text
/<UPLOAD_PATH>/
```

Com `s3`, a URL pode ser pública ou assinada, dependendo do tipo do arquivo.

## Tratamento de Erros

O projeto possui um filtro global em [src/core/filters/exception.filter.ts](./src/core/filters/exception.filter.ts) que:

- padroniza o payload de erro HTTP
- traduz erros conhecidos do Prisma
- persiste logs na tabela `errorLogs`
- redige campos sensíveis em logs de request

## Auditoria

O interceptor global em [src/core/interceptors/audits.interceptor.ts](./src/core/interceptors/audits.interceptor.ts) registra eventos de auditoria para operações relevantes da API.

## Observabilidade

- **Logs**: Pino com JSON estruturado em produção e `pino-pretty` em desenvolvimento. O `requestId` é propagado automaticamente para todos os logs do mesmo request via `AsyncLocalStorage`.
- **Métricas**: endpoint `GET /api/v1/metrics` expõe contadores e histogramas no formato Prometheus. Inclui métricas padrão do processo Node.js (heap, CPU, event loop lag) via `collectDefaultMetrics`.
- **Health check**: `GET /api/v1/health/ready` verifica banco, RabbitMQ e Redis antes de sinalizar disponibilidade.

## Inicialização Automática

No startup, o `InitModule` executa:

- inicialização de roles
- criação de usuário admin inicial
- carga de templates de e-mail

Arquivos usados na inicialização:

- [src/modules/roles/application/initializers/init.json](./src/modules/roles/application/initializers/init.json)
- [src/modules/email-template/application/initializers/init.json](./src/modules/email-template/application/initializers/init.json)

## Testes

A suíte está separada por projeto do Jest:

- `unit`: helpers, filtro global e serviços isolados
- `integration`: handlers e casos de uso da camada `application` (banco real via Testcontainers)
- `e2e`: controllers HTTP com aplicação Nest real (banco real via Testcontainers)

### Scripts

```bash
pnpm test:unit
pnpm test:integration
pnpm test:contracts
pnpm test:distributed
pnpm test:e2e
pnpm test
pnpm test:cov
pnpm quality:gate
pnpm quality:gate:db
pnpm quality:gate:full
```

### Estrutura de testes

Helpers compartilhados:

- [src/test/setup/test-env.ts](./src/test/setup/test-env.ts)
- [src/test/setup/prisma.ts](./src/test/setup/prisma.ts)
- [src/test/setup/integration.ts](./src/test/setup/integration.ts)

E2E:

- [src/test/e2e/setup](./src/test/e2e/setup)
- [src/test/e2e/factories](./src/test/e2e/factories)

### Banco de teste

Os projetos `integration` e `e2e` sobem Postgres efêmero com Testcontainers automaticamente.

Arquivos:

- [src/test/setup/testcontainer.setup.ts](./src/test/setup/testcontainer.setup.ts)
- [src/test/setup/testcontainer.teardown.ts](./src/test/setup/testcontainer.teardown.ts)

Com isso, não há dependência fixa de `localhost:5434` para rodar essas suítes.

Observações:

- `quality:gate` não exige banco (lint + typecheck + unit + contracts + distributed)
- `quality:gate:db` roda `integration` + `e2e` e exige Docker disponível

## Scripts Disponíveis

```bash
pnpm build
pnpm start
pnpm start:dev
pnpm start:debug
pnpm start:prod
pnpm migrate
pnpm migrate:deploy
pnpm generate:entity
pnpm lint
pnpm format
pnpm test
pnpm test:unit
pnpm test:integration
pnpm test:e2e
pnpm test:cov
pnpm test:debug
pnpm test:clear
```

## Geração de Entidades

O projeto tem um gerador em [src/core/entity-generator/index.ts](./src/core/entity-generator/index.ts).

Exemplo:

```bash
pnpm generate:entity User
```

## Estrutura Resumida do Projeto

```text
.
├── prisma/
├── src/
│   ├── app.module.ts
│   ├── main.ts
│   ├── core/
│   ├── modules/
│   │   ├── audits/
│   │   ├── auth/
│   │   ├── email-template/
│   │   ├── error-logs/
│   │   ├── files/
│   │   ├── init/
│   │   ├── notifications/
│   │   ├── roles/
│   │   └── users/
│   └── test/
├── generated/
├── docker-compose.yml
├── jest.config.ts
├── jest.unit.config.ts
├── jest.integration.config.ts
├── jest.e2e.config.ts
└── README.md
```

## Observações

- o projeto usa `pnpm`
- o client do Prisma é gerado em `generated/prisma`
- o endpoint `/swagger.json` é gerado no runtime e também salvo na raiz do projeto
- o bootstrap possui suporte opcional a HTTPS e Ngrok
- logs em produção são JSON puro — use `| pino-pretty` localmente para leitura human-friendly

## Próximos Passos Sugeridos

1. copiar `.example.env` para `.env` e ajustar credenciais reais
2. subir o Postgres e aplicar as migrations
3. rodar `pnpm start:dev:gateway` e `pnpm start:dev:notifications`
4. validar a documentação em `/api/v1/docs`
5. rodar `pnpm test`

## CI/CD (Build, Release, Deploy e Rollback)

Foram adicionados workflows GitHub Actions para pipeline de produção:

- CI: [ci.yml](./.github/workflows/ci.yml)
  - lint, typecheck, unit, contracts, distributed, integration e e2e
- Release: [release.yml](./.github/workflows/release.yml)
  - build/push da imagem no GHCR com tags `vX.Y.Z`, `sha-*` e `latest`
  - criação de GitHub Release
- Deploy manual: [deploy.yml](./.github/workflows/deploy.yml)
  - faz pull da tag escolhida e sobe com `docker compose`
- Rollback manual: [rollback.yml](./.github/workflows/rollback.yml)
  - reaplica qualquer tag anterior

Arquivos de deploy:

- Compose de produção: [deploy/docker-compose.prod.yml](./deploy/docker-compose.prod.yml)
- Exemplo de env de produção: [deploy/.env.prod.example](./deploy/.env.prod.example)

### Secrets necessários no GitHub

- `GHCR_PAT`: token com permissão de leitura de packages no host de deploy
- `DEPLOY_HOST`
- `DEPLOY_PORT` (opcional, default `22`)
- `DEPLOY_USER`
- `DEPLOY_SSH_KEY`
- `DEPLOY_PATH` (diretório remoto onde o compose será aplicado)
- `DEPLOY_ENV_FILE` (conteúdo completo do `.env` de produção)

### Fluxo recomendado

1. Merge no `main` valida CI.
2. Criar tag `vX.Y.Z` dispara release e publica imagem.
3. Rodar workflow `Deploy` informando `image_tag` = `vX.Y.Z`.
4. Em incidente, rodar `Rollback` para uma tag estável anterior.
