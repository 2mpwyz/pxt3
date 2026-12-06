do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'task_reports',
    'task_checklists',
    'task_checklist_items',
    'task_report_checklist_items',
    'task_evidence_submissions',
    'task_evidence_requirements',
    'task_issues',
    'worker_task_payments'
  ]
  loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = table_name
    ) then
      execute format('alter publication supabase_realtime add table public.%I', table_name);
    end if;
    execute format('alter table public.%I replica identity full', table_name);
  end loop;
end $$;
