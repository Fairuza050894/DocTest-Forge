-- Phase 7 (V2 Enterprise Board Expansion):
-- Tenant provisioning registry, QA Human-Behavior Automation Journeys,
-- Authorized Brownfield URL Discovery, and Datadog-style APM Monitoring.
-- Every tenant-owned table enforces composite ownership foreign keys and
-- FORCE ROW LEVEL SECURITY matching Phases 0-6.

-- Global non-RLS directory used for discovering dynamically provisioned tenants
-- during workspace switching without weakening FORCE RLS on `tenants`.
create table tenant_registry (
  id uuid primary key,
  slug text not null unique check (slug ~ '^[a-z0-9](?:[a-z0-9-]{1,62})$'),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  region text not null check (char_length(btrim(region)) between 1 and 60),
  industry text not null check (char_length(btrim(industry)) between 1 and 80),
  created_at timestamptz not null default now()
);

create index tenant_registry_created_idx on tenant_registry (created_at asc, id asc);

create table qa_automation_journeys (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants (id) on delete cascade,
  project_id uuid not null,
  title text not null check (char_length(btrim(title)) between 1 and 200),
  target_url text not null check (char_length(btrim(target_url)) between 1 and 500),
  intent_prompt text not null check (char_length(btrim(intent_prompt)) between 1 and 2000),
  persona_profile jsonb not null,
  status text not null check (status in ('passed', 'healed_passed', 'failed')),
  self_healed_count integer not null default 0 check (self_healed_count >= 0),
  confidence_pct numeric(5,2) not null check (confidence_pct >= 0 and confidence_pct <= 100),
  duration_ms integer not null check (duration_ms >= 0),
  steps_json jsonb not null default '[]'::jsonb,
  playwright_spec text not null check (char_length(playwright_spec) between 1 and 40000),
  linked_requirement_id uuid,
  evidence_digest char(64) not null check (evidence_digest ~ '^[a-f0-9]{64}$'),
  executed_by uuid not null,
  executed_at timestamptz not null default now(),
  foreign key (tenant_id, project_id) references projects (tenant_id, id) on delete cascade,
  foreign key (tenant_id, project_id, linked_requirement_id)
    references requirements (tenant_id, project_id, id) on delete set null (linked_requirement_id),
  foreign key (tenant_id, executed_by) references users (tenant_id, id),
  unique (tenant_id, id)
);

create index qa_automation_journeys_tenant_project_idx
  on qa_automation_journeys (tenant_id, project_id, executed_at desc, id desc);

create table brownfield_discoveries (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants (id) on delete cascade,
  project_id uuid not null,
  target_url text not null check (char_length(btrim(target_url)) between 1 and 500),
  target_label text not null check (char_length(btrim(target_label)) between 1 and 200),
  auth_mode text not null check (
    auth_mode in ('authorized_internal_division', 'vendor_written_consent', 'self_sandbox_probe')
  ),
  ownership_attested boolean not null check (ownership_attested = true),
  attestation_note text not null check (char_length(btrim(attestation_note)) between 1 and 500),
  inspection_mode text not null check (
    inspection_mode in ('live_safe_get_sandbox', 'blueprint_deconstruction')
  ),
  status text not null default 'completed' check (status in ('completed', 'promoted')),
  security_score integer not null check (security_score between 0 and 100),
  routes_json jsonb not null default '[]'::jsonb,
  inferred_requirements_json jsonb not null default '[]'::jsonb,
  architecture_blueprint text not null check (char_length(architecture_blueprint) between 1 and 40000),
  header_checks_json jsonb not null default '[]'::jsonb,
  qa_scenarios_json jsonb not null default '[]'::jsonb,
  evidence_digest char(64) not null check (evidence_digest ~ '^[a-f0-9]{64}$'),
  promoted_count integer not null default 0 check (promoted_count >= 0),
  discovered_by uuid not null,
  discovered_at timestamptz not null default now(),
  foreign key (tenant_id, project_id) references projects (tenant_id, id) on delete cascade,
  foreign key (tenant_id, discovered_by) references users (tenant_id, id),
  unique (tenant_id, id)
);

create index brownfield_discoveries_tenant_project_idx
  on brownfield_discoveries (tenant_id, project_id, discovered_at desc, id desc);

create table telemetry_services (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants (id) on delete cascade,
  project_id uuid not null,
  service_key text not null check (service_key ~ '^[a-z0-9][a-z0-9_-]{1,63}$'),
  service_name text not null check (char_length(btrim(service_name)) between 1 and 120),
  region text not null check (char_length(btrim(region)) between 1 and 60),
  tier text not null check (tier in ('edge', 'core_api', 'ledger', 'async_worker')),
  health_status text not null check (health_status in ('healthy', 'degraded', 'critical')),
  availability_pct numeric(6,3) not null check (availability_pct >= 0 and availability_pct <= 100),
  error_rate_pct numeric(5,2) not null check (error_rate_pct >= 0 and error_rate_pct <= 100),
  p50_ms integer not null check (p50_ms >= 0),
  p95_ms integer not null check (p95_ms >= 0),
  p99_ms integer not null check (p99_ms >= 0),
  rps integer not null check (rps >= 0),
  saturation_pct integer not null check (saturation_pct between 0 and 100),
  series_json jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  foreign key (tenant_id, project_id) references projects (tenant_id, id) on delete cascade,
  unique (tenant_id, id),
  unique (tenant_id, project_id, service_key)
);

create index telemetry_services_tenant_project_idx
  on telemetry_services (tenant_id, project_id, service_key asc);

create table telemetry_incidents (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants (id) on delete cascade,
  project_id uuid not null,
  service_id uuid not null,
  code text not null check (char_length(btrim(code)) between 1 and 40),
  title text not null check (char_length(btrim(title)) between 1 and 200),
  severity text not null check (severity in ('sev1', 'sev2', 'sev3')),
  status text not null default 'open' check (status in ('open', 'mitigating', 'resolved')),
  error_signature text not null check (char_length(btrim(error_signature)) between 1 and 300),
  trace_id text not null check (char_length(btrim(trace_id)) between 1 and 80),
  root_cause_note text not null check (char_length(btrim(root_cause_note)) between 1 and 2000),
  linked_requirement_id uuid,
  detected_at timestamptz not null default now(),
  resolved_at timestamptz,
  updated_by uuid not null,
  foreign key (tenant_id, project_id) references projects (tenant_id, id) on delete cascade,
  foreign key (tenant_id, service_id) references telemetry_services (tenant_id, id) on delete cascade,
  foreign key (tenant_id, project_id, linked_requirement_id)
    references requirements (tenant_id, project_id, id) on delete set null (linked_requirement_id),
  foreign key (tenant_id, updated_by) references users (tenant_id, id),
  unique (tenant_id, id),
  unique (tenant_id, project_id, code)
);

create index telemetry_incidents_tenant_project_idx
  on telemetry_incidents (tenant_id, project_id, detected_at desc, id desc);

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'qa_automation_journeys',
    'brownfield_discoveries',
    'telemetry_services',
    'telemetry_incidents'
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
