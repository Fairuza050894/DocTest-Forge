create table design_artifacts (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants (id) on delete cascade,
  project_id uuid not null,
  kind text not null check (
    kind in (
      'architecture', 'flow', 'erd_ddl', 'api_draft',
      'test_strategy', 'test_scenario', 'test_case'
    )
  ),
  title text not null check (char_length(title) between 1 and 200),
  body text not null check (char_length(body) between 1 and 20000),
  state text not null default 'draft' check (state in ('draft', 'active', 'archived')),
  version integer not null default 1 check (version > 0),
  created_by uuid not null,
  updated_by uuid not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (tenant_id, project_id) references projects (tenant_id, id) on delete cascade,
  foreign key (tenant_id, created_by) references users (tenant_id, id),
  foreign key (tenant_id, updated_by) references users (tenant_id, id),
  unique (tenant_id, id),
  unique (tenant_id, project_id, id)
);

create index design_artifacts_tenant_project_created_idx
  on design_artifacts (tenant_id, project_id, created_at desc, id desc);

create table design_artifact_requirements (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants (id) on delete cascade,
  project_id uuid not null,
  artifact_id uuid not null,
  requirement_id uuid not null,
  linked_requirement_version integer not null check (linked_requirement_version > 0),
  linked_by uuid not null,
  linked_at timestamptz not null default now(),
  foreign key (tenant_id, project_id, artifact_id)
    references design_artifacts (tenant_id, project_id, id) on delete cascade,
  foreign key (tenant_id, project_id, requirement_id)
    references requirements (tenant_id, project_id, id) on delete cascade,
  foreign key (tenant_id, linked_by) references users (tenant_id, id),
  unique (tenant_id, artifact_id, requirement_id)
);

create index design_artifact_requirements_tenant_requirement_idx
  on design_artifact_requirements (tenant_id, requirement_id);
create index design_artifact_requirements_tenant_artifact_idx
  on design_artifact_requirements (tenant_id, artifact_id);

create table design_artifact_create_idempotency (
  tenant_id uuid not null references tenants (id) on delete cascade,
  project_id uuid not null,
  actor_id uuid not null,
  operation text not null check (operation = 'design_artifact.create'),
  idempotency_key text not null,
  request_hash char(64) not null check (request_hash ~ '^[a-f0-9]{64}$'),
  artifact_id uuid,
  response_status integer,
  response_body jsonb,
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  primary key (tenant_id, project_id, actor_id, operation, idempotency_key),
  foreign key (tenant_id, project_id) references projects (tenant_id, id) on delete cascade,
  foreign key (tenant_id, actor_id) references users (tenant_id, id),
  foreign key (tenant_id, project_id, artifact_id)
    references design_artifacts (tenant_id, project_id, id) on delete cascade,
  check (
    (artifact_id is null and response_status is null and response_body is null and completed_at is null)
    or
    (artifact_id is not null and response_status = 201 and response_body is not null and completed_at is not null)
  )
);

-- Match existing tenant isolation policies: missing/empty context fails closed,
-- and FORCE ensures table-owner application connections remain policy-bound.
do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'design_artifacts', 'design_artifact_requirements', 'design_artifact_create_idempotency'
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
