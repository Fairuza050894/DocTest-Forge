# Local development topology

Development-only Compose stack for DocTest Forge: PostgreSQL, Redis, Temporal,
S3-compatible MinIO, API, worker, and web.

## Safety

- All published ports bind to `127.0.0.1`.
- Credentials are non-production placeholders; override them via `.env`.
- Containers run with `no-new-privileges`; the API and worker use read-only
  filesystems with a writable `/tmp` tmpfs.
- No production secret or production PII belongs in this stack.

## Commands

```sh
docker compose -f infra/compose/docker-compose.yml --env-file .env config
docker compose -f infra/compose/docker-compose.yml --env-file .env up -d postgres redis temporal minio
docker compose -f infra/compose/docker-compose.yml --env-file .env up --build api worker web
```

The Docker daemon is not required for repository tests; manifest tests parse
the YAML statically.
