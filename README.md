# Template Backend API

Backend template em NestJS com arquitetura modular, CQRS, Prisma, PostgreSQL, autenticação JWT, upload de arquivos, auditoria, logs de erro, templates de e-mail e suíte de testes separada por tipo.

## Visão Geral

Este projeto foi estruturado para servir como base de APIs HTTP em NestJS com:

- organização por módulos de domínio
- separação entre camadas `application`, `domain`, `infrastructure` e `http`
- autenticação JWT e autorização por roles
- logs centralizados de erro com filtro global
- auditoria automática via interceptor
- suporte a upload local ou S3
- templates de e-mail com inicialização automática
- testes separados em `unit`, `integration` e `e2e`

## Stack

- `NestJS`
- `TypeScript`
- `Prisma ORM`
- `PostgreSQL`
- `JWT`
- `CQRS`
- `Swagger` + `Scalar API Reference`
- `Jest`
- `Docker Compose`

## Funcionalidades Principais

- `Auth`: login, registro, validação de token, recuperação e reset de senha
- `Users`: criação, listagem, consulta por UUID, atualização e soft delete
- `Files`: upload, consulta, download e deleção lógica
- `Audits`: listagem de auditorias geradas pelo interceptor global
- `Error Logs`: persistência e listagem de erros tratados pelo filtro global
- `Email Template`: renderização e envio de templates SMTP
- `Init`: bootstrap inicial de roles, admin e templates

## Arquitetura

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
- `interceptors`: auditoria
- `security`: hash de senha, códigos de reset e helpers correlatos
- `database`: config e seeds

## Módulos Carregados

O [`AppModule`](/home/yuri/dev/proj/code/projects/interno/template-backend/src/app.module.ts) registra:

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
- `ThrottlerGuard`

## Requisitos

- `Node.js 22+`
- `pnpm`
- `PostgreSQL`
- opcionalmente `Docker` e `Docker Compose`

## Instalação

```bash
pnpm install
```

## Configuração de Ambiente

Use o arquivo [`.example.env`](/home/yuri/dev/proj/code/projects/interno/template-backend/.example.env) como base:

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

- `JWT_SECRET`: segredo do token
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

#### Recursos opcionais

- `ENABLE_HTTPS`
- `HTTPS_KEY_PATH`
- `HTTPS_CERT_PATH`
- `ENABLE_NGROK`
- `NGROK_AUTHTOKEN`

## Exemplo de `.env`

```env
NODE_ENV="development"
PORT="8080"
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
```

## Banco de Dados

### Subir PostgreSQL com Docker

```bash
docker compose up -d postgres
```

O [`docker-compose.yml`](/home/yuri/dev/proj/code/projects/interno/template-backend/docker-compose.yml) expõe o Postgres usando os valores definidos no `.env`.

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

Os seeds estão em [`src/core/database/seeds`](/home/yuri/dev/proj/code/projects/interno/template-backend/src/core/database/seeds) e cobrem:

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
pnpm start:dev
```

### Debug

```bash
pnpm start:debug
```

### Produção local

```bash
pnpm build
pnpm start:prod
```

## Execução com Docker

Subir API + banco:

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

O projeto possui um filtro global em [`src/core/filters/exception.filter.ts`](/home/yuri/dev/proj/code/projects/interno/template-backend/src/core/filters/exception.filter.ts) que:

- padroniza o payload de erro HTTP
- traduz erros conhecidos do Prisma
- persiste logs na tabela `errorLogs`
- redige campos sensíveis em logs de request

## Auditoria

O interceptor global em [`src/core/interceptors/audits.interceptor.ts`](/home/yuri/dev/proj/code/projects/interno/template-backend/src/core/interceptors/audits.interceptor.ts) registra eventos de auditoria para operações relevantes da API.

## Inicialização Automática

No startup, o `InitModule` executa:

- inicialização de roles
- criação de usuário admin inicial
- carga de templates de e-mail

Arquivos usados na inicialização:

- [`src/modules/roles/application/initializers/init.json`](/home/yuri/dev/proj/code/projects/interno/template-backend/src/modules/roles/application/initializers/init.json)
- [`src/modules/email-template/application/initializers/init.json`](/home/yuri/dev/proj/code/projects/interno/template-backend/src/modules/email-template/application/initializers/init.json)

## Testes

A suíte está separada por projeto do Jest:

- `unit`: helpers, filtro global e serviços isolados
- `integration`: handlers e casos de uso da camada `application`
- `e2e`: controllers HTTP com aplicação Nest real

### Scripts

```bash
pnpm test:unit
pnpm test:integration
pnpm test:e2e
pnpm test
pnpm test:cov
```

### Estrutura de testes

Helpers compartilhados:

- [`src/test/setup/test-env.ts`](/home/yuri/dev/proj/code/projects/interno/template-backend/src/test/setup/test-env.ts)
- [`src/test/setup/prisma.ts`](/home/yuri/dev/proj/code/projects/interno/template-backend/src/test/setup/prisma.ts)
- [`src/test/setup/integration.ts`](/home/yuri/dev/proj/code/projects/interno/template-backend/src/test/setup/integration.ts)

E2E:

- [`src/test/e2e/setup`](/home/yuri/dev/proj/code/projects/interno/template-backend/src/test/e2e/setup)
- [`src/test/e2e/factories`](/home/yuri/dev/proj/code/projects/interno/template-backend/src/test/e2e/factories)

### Banco de teste

Os testes usam [`.env.test.local`](/home/yuri/dev/proj/code/projects/interno/template-backend/.env.test.local).

Se o banco de teste ainda não existir:

```bash
PGPASSWORD=admin psql -h localhost -p 5434 -U admin -d postgres -c "CREATE DATABASE template_test;"
```

Depois aplique as migrations nele:

```bash
set -a
. ./.env.test.local
set +a
pnpm prisma migrate deploy
pnpm prisma db seed
```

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

O projeto tem um gerador em [`src/core/entity-generator/index.ts`](/home/yuri/dev/proj/code/projects/interno/template-backend/src/core/entity-generator/index.ts).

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

## Próximos Passos Sugeridos

1. copiar `.example.env` para `.env` e ajustar credenciais reais
2. subir o Postgres e aplicar as migrations
3. rodar `pnpm start:dev`
4. validar a documentação em `/api/v1/docs`
5. rodar `pnpm test`
