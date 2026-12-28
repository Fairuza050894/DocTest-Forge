-- Phase 4 & 5 orchestration, test runs, quality gates, and UAT sign-off ledger.
-- Every row carries explicit tenant_id and composite ownership foreign keys,
-- with forced row-level security matching Phases 0-3.

create table test_runs (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants (id) on delete cascade,
  project_id uuid not null,
  suite_name text not null check (char_length(btrim(suite_name)) between 1 and 200),
  environment text not null check (environment in ('sandbox', 'staging', 'pre_prod_apac')),
  status text not null check (status in ('passed', 'failed', 'blocked')),
  total_cases integer not null check (total_cases >= 0),
  passed_cases integer not null check (passed_cases >= 0),
  failed_cases integer not null check (failed_cases >= 0),
  blocked_cases integer not null check (blocked_cases >= 0),
  evidence_digest char(64) not null check (evidence_digest ~ '^[a-f0-9]{64}$'),
  gate_summary jsonb not null default '{}'::jsonb,
  executed_by uuid not null,
  executed_at timestamptz not null default now(),
  foreign key (tenant_id, project_id) references projects (tenant_id, id) on delete cascade,
  foreign key (tenant_id, executed_by) references users (tenant_id, id),
  unique (tenant_id, id),
  unique (tenant_id, project_id, id),
  check (passed_cases + failed_cases + blocked_cases = total_cases)
);

create index test_runs_tenant_project_executed_idx
  on test_runs (tenant_id, project_id, executed_at desc, id desc);

create table uat_signoffs (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants (id) on delete cascade,
  project_id uuid not null,
  test_run_id uuid not null,
  release_tag text not null check (char_length(btrim(release_tag)) between 1 and 80),
  decision text not null check (decision in ('approved', 'changes_requested', 'rejected')),
  notes text not null check (char_length(btrim(notes)) between 1 and 4000),
  evidence_snapshot_digest char(64) not null check (evidence_snapshot_digest ~ '^[a-f0-9]{64}$'),
  decided_by uuid not null,
  decided_at timestamptz not null default now(),
  foreign key (tenant_id, project_id) references projects (tenant_id, id) on delete cascade,
  foreign key (tenant_id, project_id, test_run_id)
    references test_runs (tenant_id, project_id, id) on delete cascade,
  foreign key (tenant_id, decided_by) references users (tenant_id, id),
  unique (tenant_id, id),
  unique (tenant_id, project_id, id)
);

create index uat_signoffs_tenant_project_decided_idx
  on uat_signoffs (tenant_id, project_id, decided_at desc, id desc);

do $$
declare
  table_name text;
begin
  foreach table_name in array array['test_runs', 'uat_signoffs']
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
