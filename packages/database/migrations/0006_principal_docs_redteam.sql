-- Phase 6: Principal Documentation Publications & Red Team Penetration Testing.
-- Every table carries tenant_id, composite ownership foreign keys, strict CHECK
-- constraints, and FORCE ROW LEVEL SECURITY matching Phases 0-5.

create table documentation_publications (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants (id) on delete cascade,
  project_id uuid not null,
  doc_type text not null check (
    doc_type in ('srs_dossier', 'api_arch_handbook', 'operations_runbook', 'release_manual')
  ),
  title text not null check (char_length(btrim(title)) between 1 and 200),
  version integer not null check (version > 0),
  status text not null default 'draft' check (status in ('draft', 'published', 'superseded')),
  language text not null default 'bilingual' check (language in ('en', 'id', 'bilingual')),
  compiled_markdown text not null check (char_length(compiled_markdown) between 1 and 100000),
  source_manifest_sha256 char(64) not null check (source_manifest_sha256 ~ '^[a-f0-9]{64}$'),
  citation_count integer not null default 0 check (citation_count >= 0),
  published_by uuid not null,
  published_at timestamptz not null default now(),
  foreign key (tenant_id, project_id) references projects (tenant_id, id) on delete cascade,
  foreign key (tenant_id, published_by) references users (tenant_id, id),
  unique (tenant_id, id),
  unique (tenant_id, project_id, doc_type, version)
);

create index documentation_publications_tenant_project_idx
  on documentation_publications (tenant_id, project_id, published_at desc, id desc);

create table security_assessments (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants (id) on delete cascade,
  project_id uuid not null,
  campaign_name text not null check (char_length(btrim(campaign_name)) between 1 and 200),
  profile text not null check (
    profile in (
      'owasp_asvs_l2',
      'multi_tenant_rls_isolation',
      'api_auth_csrf_idempotency',
      'mas_trm_ojk_financial'
    )
  ),
  target_scope text not null check (char_length(btrim(target_scope)) between 1 and 200),
  vectors_executed integer not null check (vectors_executed >= 0),
  vectors_blocked integer not null check (vectors_blocked >= 0),
  open_findings_count integer not null check (open_findings_count >= 0),
  posture text not null check (
    posture in ('hardened', 'remediation_required', 'critical_exposure')
  ),
  probe_results jsonb not null default '[]'::jsonb,
  evidence_digest char(64) not null check (evidence_digest ~ '^[a-f0-9]{64}$'),
  assessed_by uuid not null,
  assessed_at timestamptz not null default now(),
  foreign key (tenant_id, project_id) references projects (tenant_id, id) on delete cascade,
  foreign key (tenant_id, assessed_by) references users (tenant_id, id),
  unique (tenant_id, id),
  check (vectors_blocked <= vectors_executed)
);

create index security_assessments_tenant_project_idx
  on security_assessments (tenant_id, project_id, assessed_at desc, id desc);

create table security_findings (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants (id) on delete cascade,
  project_id uuid not null,
  code text not null check (char_length(btrim(code)) between 1 and 40),
  title text not null check (char_length(btrim(title)) between 1 and 200),
  severity text not null check (severity in ('critical', 'high', 'medium', 'low', 'informational')),
  owasp_category text not null check (char_length(btrim(owasp_category)) between 1 and 120),
  cwe_id text not null check (char_length(btrim(cwe_id)) between 1 and 40),
  status text not null default 'open' check (
    status in ('open', 'remediated_pending_retest', 'verified_closed', 'accepted_risk')
  ),
  attack_vector text not null check (char_length(btrim(attack_vector)) between 1 and 2000),
  remediation_plan text not null check (char_length(btrim(remediation_plan)) between 1 and 2000),
  linked_requirement_id uuid,
  reported_by uuid not null,
  updated_by uuid not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (tenant_id, project_id) references projects (tenant_id, id) on delete cascade,
  foreign key (tenant_id, project_id, linked_requirement_id)
    references requirements (tenant_id, project_id, id) on delete set null (linked_requirement_id),
  foreign key (tenant_id, reported_by) references users (tenant_id, id),
  foreign key (tenant_id, updated_by) references users (tenant_id, id),
  unique (tenant_id, id),
  unique (tenant_id, project_id, code)
);

create index security_findings_tenant_project_idx
  on security_findings (tenant_id, project_id, created_at desc, id desc);

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'documentation_publications',
    'security_assessments',
    'security_findings'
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
