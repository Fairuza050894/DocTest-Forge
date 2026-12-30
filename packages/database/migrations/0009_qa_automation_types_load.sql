-- Phase 9: Complete 8-Type Enterprise QA Automation Matrix (incl. Smoke, API Contract & Load/Performance)
do $$
declare
  c record;
begin
  for c in
    select conname
      from pg_constraint
     where conrelid = 'qa_automation_journeys'::regclass
       and contype = 'c'
       and pg_get_constraintdef(oid) ilike '%behavior_mode%'
  loop
    execute format('alter table qa_automation_journeys drop constraint %I', c.conname);
  end loop;
end $$;

alter table qa_automation_journeys
  add constraint qa_automation_journeys_behavior_mode_check check (
    behavior_mode in (
      'smoke_regression',
      'standard_journey',
      'api_contract',
      'load_performance',
      'adversarial_monkey',
      'accessibility_keyboard',
      'slow_network_chaos',
      'exploratory_crawler'
    )
  );
