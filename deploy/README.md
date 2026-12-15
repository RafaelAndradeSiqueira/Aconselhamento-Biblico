# Deploy na VPS (Docker + Caddy)

A stack tem três serviços: Postgres com pgvector, a API e a interface (nginx). Só a interface fica exposta, em `127.0.0.1:8091`. O nginx serve o site e repassa `/api/` para a API. O Caddy do host publica tudo em `/bible`.

## 1. Código e `.env`

```bash
mkdir -p /opt/bible && cd /opt/bible    # copie o repositório para cá
cp .env.example .env && chmod 600 .env
```

O `.env` de produção tem as mesmas chaves do `.env.example`, com estes valores próprios:

- `NODE_ENV=production`, `API_PORT=3000` (o nginx repassa para a porta 3000) e `COOKIE_SECURE=true`;
- `APP_URL=https://rafaeldeandradesiqueira.com.br/bible`, sem barra no fim (o cookie de sessão usa esse caminho);
- `POSTGRES_PASSWORD`, repetida dentro de `DATABASE_URL=postgresql://bible:<senha>@postgres:5432/bible`;
- `WEB_BASE=/bible/`, o caminho público usado no build da interface.

Para levar os relatos já gravados, a `DATA_ENCRYPTION_KEY` precisa ser a mesma do banco de origem.

## 2. Build e subida

```bash
docker compose -f deploy/docker-compose.prod.yml --env-file .env build
docker compose -f deploy/docker-compose.prod.yml --env-file .env up -d
```

O banco pode vir de uma cópia (`pg_dump -Fc`), o que evita refazer o enriquecimento e os embeddings:

```bash
docker compose -f deploy/docker-compose.prod.yml --env-file .env up -d postgres
docker compose -f deploy/docker-compose.prod.yml --env-file .env exec -T postgres pg_restore -U bible -d bible --no-owner --clean --if-exists < bible.dump
```

Num banco vazio, rode as migrações com `docker compose -f deploy/docker-compose.prod.yml --env-file .env run --rm api node dist/scripts/db/migrate.js`.

## 3. Caddy

```caddy
redir /bible /bible/ 308
handle_path /bible/* {
	reverse_proxy 127.0.0.1:8091
}
```

## Atualizar

Copie o código novo e rode de novo o `build` e o `up -d`. O volume `pgdata` preserva o banco.
