# CRM Template

Base de CRM para clientes: funil Kanban de leads (7 etapas), contatos, interações, produtos, responsáveis e trilha de auditoria imutável. Next.js + PostgreSQL, com API REST em `/api/v1`.

## Como subir

Requisitos: Node 22+, pnpm, PostgreSQL 15+.

```bash
pnpm install
cp .env.example .env.local        # preencha DATABASE_URL e, em dev, DEV_USER_EMAIL
pnpm migrate                      # aplica migrations/*.sql
pnpm dev                          # http://localhost:3100
```

Para ver o painel com dados fictícios em desenvolvimento: `node scripts/seed-exemplo.mjs`. Não rode em produção.

Em dev, use `DEV_USER_EMAIL` com o e-mail de um usuário existente. Com a tabela `usuarios` vazia, defina `ADMIN_EMAIL` com o mesmo e-mail: o primeiro acesso cria o administrador.

## Variáveis de ambiente

Veja `.env.example`. As principais:

- `DATABASE_URL`: role de execução, só com DML.
- `DATABASE_URL_MIGRATE`: role dona das tabelas (usada só pelas migrations).
- `API_TOKEN`: token (32+ caracteres) para agentes e integrações, enviado em `Authorization: Bearer`.
- `CF_ACCESS_TEAM_DOMAIN` e `CF_ACCESS_AUD`: login em produção via Cloudflare Access. O e-mail precisa estar em `usuarios`.
- `NEXT_PUBLIC_APP_NAME`: nome mostrado no painel (padrão "CRM"). Defina antes do `pnpm build`.

## Produção (Docker)

```bash
docker build -t crm .
docker run -p 3000:3000 --env-file .env crm   # aplica as migrations e sobe o servidor
```

Healthcheck: `GET /api/health`.

## API

`GET/POST /api/v1/{recurso}` e `GET/PATCH/DELETE /api/v1/{recurso}/{id}`, com os recursos `usuarios`, `produtos`, `contatos`, `leads` e `interacoes`. Filtros por coluna via query string (ex.: `?etapa=proposta`). `GET /api/v1/meta` descreve os campos de cada recurso (JSON Schema). O token de agente não apaga registros e só lê `usuarios`.

Toda escrita é registrada em `auditoria` (quem, de onde, antes e depois), e a tabela não aceita update nem delete.

## Estrutura

- `src/app/(painel)/crm`: tela do funil, contatos e últimas interações.
- `src/lib/recursos.ts`: registro dos recursos; os formulários e a validação da API saem dele.
- `migrations/`: esquema do banco.
- `tests/`: testes de integração (`pnpm test`, com o app e o banco no ar).

## Personalizar para um cliente

Troque `NEXT_PUBLIC_APP_NAME`, ajuste as etapas em `src/app/(painel)/crm/page.tsx` e em `migrations/001_base.sql`, e acrescente recursos em `src/lib/recursos.ts`.
