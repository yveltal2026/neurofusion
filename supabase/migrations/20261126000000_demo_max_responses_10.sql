-- ============================================================
-- Tope de 10 participantes por estudio en plan DEMO (claim_session y claim_battery_session)
-- ============================================================

create or replace function public.claim_session(
  p_study            uuid,
  p_device_id        uuid,
  p_ip_hash          text,
  p_user_agent       text,
  p_demographics     jsonb,
  p_explicit         text,
  p_consent_version  text,
  p_counterbalance   jsonb,
  p_input_mode       text,
  p_device_type      text,
  p_screen_width     integer,
  p_screen_height    integer
)
returns table (outcome text, new_session_id uuid)
language plpgsql
security definer
set search_path = public
as $$
declare
  s              public.studies%rowtype;
  org_plan       text;
  effective_max  integer;
  n              integer;
  dup            boolean := false;
  new_id         uuid;
begin
  select * into s from public.studies where id = p_study for update;
  if not found then
    return query select 'not_found'::text, null::uuid;
    return;
  end if;
  if s.status <> 'published' then
    return query select 'not_published'::text, null::uuid;
    return;
  end if;
  if s.closes_at is not null and s.closes_at <= now() then
    return query select 'closed'::text, null::uuid;
    return;
  end if;

  select o.plan_tier into org_plan
  from public.projects p
  join public.organizations o on o.id = p.org_id
  where p.id = s.project_id;

  effective_max := case
    when coalesce(org_plan, 'demo') = 'demo' then least(coalesce(s.max_responses, 10), 10)
    else s.max_responses
  end;

  -- Candado por dispositivo (cookie firmada con device_id).
  if s.duplicate_policy <> 'none' and p_device_id is not null then
    if exists (
      select 1 from public.sessions
      where study_id = s.id and device_id = p_device_id and status = 'completed'
    ) then
      return query select 'already_participated'::text, null::uuid;
      return;
    end if;
    update public.sessions set status = 'abandoned'
    where study_id = s.id and device_id = p_device_id and status = 'started';
  end if;

  -- Límite de respuestas: completadas + en curso recientes.
  if effective_max is not null then
    select count(*) into n from public.sessions
    where study_id = s.id
      and (status = 'completed' or (status = 'started' and started_at > now() - interval '2 hours'));
    if n >= effective_max then
      return query select 'full'::text, null::uuid;
      return;
    end if;
  end if;

  -- Huella de IP: no bloquea (en un salón de clase muchos comparten IP); sólo marca.
  if s.duplicate_policy = 'device_cookie_and_ip' and p_ip_hash is not null then
    dup := exists (
      select 1 from public.sessions
      where study_id = s.id
        and ip_hash = p_ip_hash
        and user_agent is not distinct from p_user_agent
        and status in ('started', 'completed')
    );
  end if;

  insert into public.sessions (
    study_id, participant_ref, demographics, explicit_preference, consent_version,
    counterbalance, input_mode, device_type, screen_width, screen_height,
    user_agent, device_id, ip_hash, duplicate_flag
  ) values (
    s.id, substr(replace(gen_random_uuid()::text, '-', ''), 1, 10), p_demographics,
    p_explicit, p_consent_version, p_counterbalance, p_input_mode, p_device_type,
    p_screen_width, p_screen_height, left(p_user_agent, 500), p_device_id, p_ip_hash, dup
  ) returning id into new_id;

  return query select 'ok'::text, new_id;
end;
$$;

revoke all on function public.claim_session(uuid, uuid, text, text, jsonb, text, text, jsonb, text, text, integer, integer)
  from public, anon, authenticated;
grant execute on function public.claim_session(uuid, uuid, text, text, jsonb, text, text, jsonb, text, text, integer, integer)
  to service_role;

create or replace function public.claim_battery_session(
  p_battery         uuid,
  p_device_id       uuid,
  p_ip_hash         text,
  p_user_agent      text,
  p_consent_version text,
  p_device_type     text
)
returns table (outcome text, new_session_id uuid)
language plpgsql
security definer
set search_path = public
as $$
declare
  b             public.batteries%rowtype;
  org_plan      text;
  effective_max integer;
  n             integer;
  steps_json    jsonb;
  sid           uuid;
begin
  select * into b from public.batteries where id = p_battery for update;
  if not found then
    return query select 'not_found'::text, null::uuid; return;
  end if;
  if b.status <> 'published' then
    return query select 'not_published'::text, null::uuid; return;
  end if;
  if b.closes_at is not null and b.closes_at <= now() then
    return query select 'closed'::text, null::uuid; return;
  end if;

  select o.plan_tier into org_plan
  from public.projects p
  join public.organizations o on o.id = p.org_id
  where p.id = b.project_id;

  effective_max := case
    when coalesce(org_plan, 'demo') = 'demo' then least(coalesce(b.max_responses, 10), 10)
    else b.max_responses
  end;

  select coalesce(jsonb_agg(study_id order by position), '[]'::jsonb) into steps_json
  from public.battery_steps where battery_id = b.id and enabled;
  if steps_json = '[]'::jsonb then
    return query select 'no_steps'::text, null::uuid; return;
  end if;

  if b.duplicate_policy <> 'none' and p_device_id is not null then
    if exists (
      select 1 from public.battery_sessions
      where battery_id = b.id and device_id = p_device_id and status = 'completed'
    ) then
      return query select 'already_participated'::text, null::uuid; return;
    end if;
    select id into sid from public.battery_sessions
    where battery_id = b.id and device_id = p_device_id and status = 'started'
    order by started_at desc limit 1;
    if found then
      return query select 'resumed'::text, sid; return;
    end if;
  end if;

  if effective_max is not null then
    select count(*) into n from public.battery_sessions
    where battery_id = b.id
      and (status = 'completed' or (status = 'started' and started_at > now() - interval '2 hours'));
    if n >= effective_max then
      return query select 'full'::text, null::uuid; return;
    end if;
  end if;

  insert into public.battery_sessions (
    battery_id, participant_ref, consent_version, run_order, device_id, ip_hash, user_agent, device_type
  ) values (
    b.id, substr(replace(gen_random_uuid()::text, '-', ''), 1, 10), p_consent_version, steps_json,
    p_device_id, p_ip_hash, left(p_user_agent, 500), p_device_type
  ) returning id into sid;

  return query select 'ok'::text, sid;
end;
$$;

revoke all on function public.claim_battery_session(uuid, uuid, text, text, text, text)
  from public, anon, authenticated;
grant execute on function public.claim_battery_session(uuid, uuid, text, text, text, text)
  to service_role;
