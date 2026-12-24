-- security invoker: RLS pemanggil tetap berlaku.

create function report_summary(p_period uuid) returns table (total_in bigint, total_out bigint)
language sql stable security invoker set search_path = public as $$
  select coalesce(sum(t.amount) filter (where t.type = 'income'), 0)::bigint,
         coalesce(sum(t.amount) filter (where t.type = 'expense'), 0)::bigint
  from periods p
  left join transactions t on t.user_id = p.user_id and t.deleted_at is null
    and (t.occurred_at at time zone 'Asia/Jakarta')::date between p.start_date and p.end_date
  where p.id = p_period
$$;

create function report_by_category(p_period uuid) returns table (category text, spent bigint, limit_amount bigint)
language sql stable security invoker set search_path = public as $$
  select b.category, coalesce(sum(t.amount), 0)::bigint, b.limit_amount
  from periods p
  join category_budgets b on b.period_id = p.id
  left join transactions t on t.user_id = p.user_id and t.category = b.category and t.type = 'expense' and t.deleted_at is null
    and (t.occurred_at at time zone 'Asia/Jakarta')::date between p.start_date and p.end_date
  where p.id = p_period
  group by b.category, b.limit_amount
$$;

-- spent = belanja harian di luar pembayaran kebutuhan wajib, supaya sebanding dengan batas aman.
create function report_daily(p_period uuid) returns table (day date, spent bigint)
language sql stable security invoker set search_path = public as $$
  select d::date, coalesce(sum(t.amount), 0)::bigint
  from periods p
  cross join lateral generate_series(p.start_date::timestamp, p.end_date::timestamp, interval '1 day') d
  left join transactions t on t.user_id = p.user_id and t.type = 'expense' and t.deleted_at is null and t.obligation_due is null
    and (t.occurred_at at time zone 'Asia/Jakarta')::date = d::date
  where p.id = p_period
  group by d
  order by d
$$;

revoke execute on function report_summary(uuid), report_by_category(uuid), report_daily(uuid) from public, anon;
grant execute on function report_summary(uuid), report_by_category(uuid), report_daily(uuid) to authenticated;
