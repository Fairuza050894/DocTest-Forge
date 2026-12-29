-- Phase 8 (Forensic QA Behavior Studio & Legacy/Vendor Brownfield Takeover Lab):
-- Extends existing FORCE ROW LEVEL SECURITY tables without weakening isolation
-- or altering existing table policies.

alter table qa_automation_journeys
  add column behavior_mode text not null default 'standard_journey' check (
    behavior_mode in (
      'standard_journey',
      'adversarial_monkey',
      'accessibility_keyboard',
      'slow_network_chaos',
      'exploratory_crawler'
    )
  ),
  add column forensics_json jsonb not null default '{}'::jsonb;

alter table brownfield_discoveries
  add column artifact_kind text not null default 'url_only' check (
    artifact_kind in (
      'url_only',
      'html_dom',
      'har_trace',
      'openapi_spec',
      'curl_script',
      'live_sandbox_crawl'
    )
  ),
  add column handover_verdict text not null default 'conditional_remediation' check (
    handover_verdict in (
      'takeover_ready',
      'conditional_remediation',
      'reject_vendor_handover'
    )
  ),
  add column forensics_json jsonb not null default '{}'::jsonb;
