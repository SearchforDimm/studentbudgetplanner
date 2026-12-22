do $$
declare t text;
begin
  foreach t in array array['accounts', 'income_sources', 'academic_events', 'obligations', 'periods',
    'category_budgets', 'transactions', 'alert_settings', 'alert_events', 'app_events'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy owner on %I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
    execute format('revoke all on %I from anon', t);
    execute format('grant select, insert, update, delete on %I to authenticated', t);
  end loop;
end $$;

alter table profiles enable row level security;
create policy owner on profiles for all to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
revoke all on profiles from anon;
grant select, insert, update on profiles to authenticated;

alter table categories enable row level security;
create policy readable on categories for select to authenticated using (true);
revoke all on categories from anon, authenticated;
grant select on categories to authenticated;
