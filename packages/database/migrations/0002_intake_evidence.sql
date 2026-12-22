-- Phase 1 intake and evidence schema. Every tenant-owned row carries an
-- explicit tenant_id and composite foreign keys prevent references across
-- tenant boundaries, matching the Phase 0 conventions in 0001_initial.sql.

create table sources (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants (id) on delete cascade,
  project_id uuid not null,
  file_name text not null check (
    length(file_name) between 1 and 255
    and position('/' in file_name) = 0
    and position(chr(92) in file_name) = 0
  ),
  content_type text not null check (content_type in (
    'text/markdown', 'text/plain', 'application/json', 'text/csv', 'text/html',
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  )),
  latest_version integer not null default 1 check (latest_version > 0),
  sha256 char(64) not null check (sha256 ~ '^[a-f0-9]{64}$'),
  byte_size integer not null check (byte_size >= 0),
  status text not null default 'processing'
    check (status in ('processing', 'ready', 'failed', 'deleted')),
  legal_hold boolean not null default false,
  created_by uuid not null,
  created_at timestamptz not null default now(),
  deleted_at timestamptz,
  foreign key (tenant_id, project_id) references projects (tenant_id, id) on delete cascade,
  foreign key (tenant_id, created_by) references users (tenant_id, id),
  unique (tenant_id, project_id, id),
  unique (tenant_id, id)
);

create index sources_tenant_project_idx on sources (tenant_id, project_id, created_at desc);

create table source_versions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants (id) on delete cascade,
  source_id uuid not null,
  project_id uuid not null,
  version integer not null check (version > 0),
  sha256 char(64) not null check (sha256 ~ '^[a-f0-9]{64}$'),
  byte_size integer not null check (byte_size >= 0),
  content_type text not null,
  storage_key text not null check (length(storage_key) between 1 and 1024),
  parser_id text not null check (length(btrim(parser_id)) between 1 and 60),
  parser_version text not null check (length(btrim(parser_version)) between 1 and 60),
  created_at timestamptz not null default now(),
  foreign key (tenant_id, source_id) references sources (tenant_id, id) on delete cascade,
  foreign key (tenant_id, project_id) references projects (tenant_id, id) on delete cascade,
  unique (tenant_id, source_id, version),
  unique (tenant_id, id)
);

create index source_versions_tenant_source_idx on source_versions (tenant_id, source_id, version desc);

create table source_chunks (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants (id) on delete cascade,
  source_id uuid not null,
  source_version_id uuid not null,
  ordinal integer not null check (ordinal >= 0),
  text text not null check (length(text) > 0),
  sha256 char(64) not null check (sha256 ~ '^[a-f0-9]{64}$'),
  byte_start integer not null check (byte_start >= 0),
  byte_end integer not null,
  char_start integer not null check (char_start >= 0),
  char_end integer not null,
  created_at timestamptz not null default now(),
  foreign key (tenant_id, source_id) references sources (tenant_id, id) on delete cascade,
  foreign key (tenant_id, source_version_id) references source_versions (tenant_id, id) on delete cascade,
  unique (tenant_id, source_version_id, ordinal),
  unique (tenant_id, id),
  check (byte_start < byte_end),
  check (char_start < char_end)
);

create index source_chunks_tenant_version_idx on source_chunks (tenant_id, source_version_id, ordinal);

create table evidence_links (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants (id) on delete cascade,
  source_version_id uuid not null,
  chunk_id uuid,
  kind text not null check (kind in ('source-hash', 'chunk-hash', 'offset-map')),
  digest char(64) not null check (digest ~ '^[a-f0-9]{64}$'),
  created_at timestamptz not null default now(),
  foreign key (tenant_id, source_version_id) references source_versions (tenant_id, id) on delete cascade,
  foreign key (tenant_id, chunk_id) references source_chunks (tenant_id, id) on delete cascade,
  unique (tenant_id, id)
);

create index evidence_links_tenant_version_idx on evidence_links (tenant_id, source_version_id);

create table ingestion_jobs (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants (id) on delete cascade,
  project_id uuid not null,
  source_version_id uuid not null,
  state text not null default 'queued'
    check (state in ('queued', 'running', 'succeeded', 'failed', 'cancelled')),
  attempts integer not null default 0 check (attempts >= 0),
  lease_owner text check (lease_owner is null or length(lease_owner) <= 120),
  lease_expires_at timestamptz,
  last_error text check (last_error is null or length(last_error) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (tenant_id, project_id) references projects (tenant_id, id) on delete cascade,
  foreign key (tenant_id, source_version_id) references source_versions (tenant_id, id) on delete cascade,
  unique (tenant_id, id),
  check ((lease_owner is null) = (lease_expires_at is null))
);

-- One active job per source version: finished jobs may repeat.
create unique index ingestion_jobs_active_version_idx
  on ingestion_jobs (tenant_id, source_version_id)
  where state in ('queued', 'running');
create index ingestion_jobs_queue_idx on ingestion_jobs (state, created_at) where state = 'queued';
create index ingestion_jobs_tenant_project_idx on ingestion_jobs (tenant_id, project_id, created_at desc);

-- Row-level security is forced so even the table owner is subject to policy
-- outside a superuser/BYPASSRLS administrative connection.
do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'sources', 'source_versions', 'source_chunks', 'evidence_links', 'ingestion_jobs'
  ]
  loop
    execute format('alter table %I enable row level security', table_name);
    execute format('alter table %I force row level security', table_name);
    execute format(
      'create policy %I on %I using (tenant_id = nullif(current_setting(''app.tenant_id'', true), '''')::uuid) with check (tenant_id = nullif(current_setting(''app.tenant_id'', true), '''')::uuid)',
      table_name || '_tenant_isolation', table_name
    );
  end loop;
end
$$;
