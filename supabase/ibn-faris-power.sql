-- ============================================================
-- قوة النموذج: خصم عملات حسب المستوى
--   السريع = عملة واحدة، المتوسط = 3 عملات
-- الدالتان v3 امتداد لـ v2 مع معامل p_units (عدد العملات المخصومة).
-- ============================================================

create or replace function public.ibnfaris_reserve_request_v3(
  p_visitor_hash text,
  p_visitor_limit integer,
  p_global_limit integer,
  p_global_budget_usd numeric,
  p_estimated_cost_usd numeric,
  p_units integer default 1
)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_today date := (now() at time zone 'Asia/Muscat')::date;
  v_guest public.ibnfaris_guest_usage%rowtype;
  v_total public.ibnfaris_daily_totals%rowtype;
  v_allowed boolean := false;
  v_reason text := null;
  v_effective_limit integer := greatest(coalesce(p_visitor_limit, 0), 0);
  v_override integer;
  v_global_limit integer := greatest(coalesce(p_global_limit, 0), 0);
  v_budget numeric := greatest(coalesce(p_global_budget_usd, 0), 0);
  v_estimate numeric := greatest(coalesce(p_estimated_cost_usd, 0), 0);
  v_units integer := greatest(1, least(coalesce(p_units, 1), 100));
begin
  if p_visitor_hash is null or char_length(p_visitor_hash) < 32 then
    raise exception 'invalid visitor hash';
  end if;

  -- بوابة القاعدة: المفتاح يجب أن يكون مستخدم Google مسجّلاً.
  perform public.ibnfaris_require_google_user(p_visitor_hash);

  insert into public.ibnfaris_daily_totals (usage_day)
  values (v_today)
  on conflict (usage_day) do nothing;

  select * into v_total
  from public.ibnfaris_daily_totals
  where usage_day = v_today
  for update;

  insert into public.ibnfaris_guest_usage (visitor_hash, usage_day)
  values (p_visitor_hash, v_today)
  on conflict (visitor_hash) do nothing;

  select * into v_guest
  from public.ibnfaris_guest_usage
  where visitor_hash = p_visitor_hash
  for update;

  if v_guest.usage_day <> v_today then
    v_guest.usage_day := v_today;
    v_guest.requests_used := 0;
    v_guest.prompt_tokens := 0;
    v_guest.completion_tokens := 0;
  end if;

  -- السقف المخصص من Table Editor يتقدّم على الافتراضي القادم من أسرار الدالة.
  if to_regclass('public.ibnfaris_visitor_limits') is not null then
    select daily_limit into v_override
    from public.ibnfaris_visitor_limits
    where visitor_hash = p_visitor_hash;

    if v_override is not null then
      v_effective_limit := greatest(v_override, 0);
    end if;
  end if;

  if v_global_limit <= 0 or v_total.requests_used >= v_global_limit then
    v_reason := 'global_limit';
  elsif v_budget > 0 and (v_total.cost_usd + v_estimate) > v_budget then
    v_reason := 'global_budget';
  elsif v_effective_limit <= 0 or v_guest.requests_used + v_units > v_effective_limit then
    v_reason := 'visitor_limit';
  else
    v_allowed := true;
    v_total.requests_used := v_total.requests_used + 1;
    v_total.cost_usd := v_total.cost_usd + v_estimate;
    v_guest.requests_used := v_guest.requests_used + v_units;
  end if;

  update public.ibnfaris_daily_totals
  set requests_used = v_total.requests_used,
      cost_usd = v_total.cost_usd,
      updated_at = now()
  where usage_day = v_today;

  update public.ibnfaris_guest_usage
  set usage_day = v_guest.usage_day,
      requests_used = v_guest.requests_used,
      prompt_tokens = v_guest.prompt_tokens,
      completion_tokens = v_guest.completion_tokens,
      updated_at = now()
  where visitor_hash = p_visitor_hash;

  return jsonb_build_object(
    'allowed', v_allowed,
    'reason', v_reason,
    'used', v_guest.requests_used,
    'limit', v_effective_limit,
    'remaining', greatest(v_effective_limit - v_guest.requests_used, 0),
    'cost', v_units,
    'global_used', v_total.requests_used,
    'global_limit', v_global_limit,
    'global_cost_usd', v_total.cost_usd,
    'global_budget_usd', v_budget,
    'global_remaining_usd', greatest(v_budget - v_total.cost_usd, 0),
    'reset_on', to_char(v_today, 'YYYY-MM-DD')
  );
end;
$function$;

create or replace function public.ibnfaris_release_request_v3(
  p_visitor_hash text,
  p_reserved_cost_usd numeric,
  p_units integer default 1
)
returns void
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_today date := (now() at time zone 'Asia/Muscat')::date;
  v_reserved numeric := greatest(coalesce(p_reserved_cost_usd, 0), 0);
  v_units integer := greatest(1, least(coalesce(p_units, 1), 100));
begin
  if p_visitor_hash is null or char_length(p_visitor_hash) < 32 then
    return;
  end if;

  update public.ibnfaris_daily_totals
  set requests_used = greatest(requests_used - 1, 0),
      cost_usd = greatest(cost_usd - v_reserved, 0),
      updated_at = now()
  where usage_day = v_today;

  update public.ibnfaris_guest_usage
  set requests_used = greatest(requests_used - v_units, 0),
      updated_at = now()
  where visitor_hash = p_visitor_hash
    and usage_day = v_today;
end;
$function$;
