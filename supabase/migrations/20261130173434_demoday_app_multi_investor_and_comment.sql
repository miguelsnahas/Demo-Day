-- Demo Day app: "Você é investidor de startups?" com múltipla escolha e comentário opcional na avaliação.

-- ── Perfil: investor_profile (text) → investor_profiles (text[]) ──
alter table public.demoday_app_attendees add column investor_profiles text[]
  check (investor_profiles <@ array['angel', 'funds', 'vc', 'interested', 'no']::text[]);
update public.demoday_app_attendees set investor_profiles = array[investor_profile] where investor_profile is not null;
comment on column public.demoday_app_attendees.investor_profiles is
  'Investidor de startups? (múltipla escolha) angel = anjo · funds = investe em fundos · vc = trabalha com VC · interested = não, mas tem interesse · no = não';

create or replace function public.demoday_app_my_profile(p_token uuid) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'phone', a.phone, 'job_title', a.job_title, 'company', a.company,
    'investor_profiles', coalesce(a.investor_profiles, '{}'),
    'investor_profile', a.investor_profiles[1],
    'link_network', a.link_network,
    'link_capital_interest', a.link_capital_interest, 'completed_at', a.profile_completed_at)
  from public.demoday_app_attendees a
  where a.id = public._demoday_app_attendee(p_token);
$$;

create function public.demoday_app_save_profile(
  p_token uuid, p_phone text, p_job_title text, p_company text,
  p_investor_profiles text[], p_link_network text, p_link_capital_interest boolean
) returns void
language plpgsql volatile security definer set search_path = public as $$
declare v uuid := public._demoday_app_attendee(p_token);
begin
  update public.demoday_app_attendees set
    phone = nullif(left(btrim(coalesce(p_phone, '')), 40), ''),
    job_title = nullif(left(btrim(coalesce(p_job_title, '')), 120), ''),
    company = coalesce(nullif(left(btrim(coalesce(p_company, '')), 160), ''), company),
    investor_profiles = (select nullif(coalesce(array_agg(distinct i order by i), '{}'), '{}') from unnest(coalesce(p_investor_profiles, '{}')) i),
    link_network = p_link_network,
    link_capital_interest = p_link_capital_interest,
    profile_completed_at = now()
  where id = v;
end $$;

-- Versão anterior (escolha única) segue aceita até o site novo ser publicado.
create or replace function public.demoday_app_save_profile(
  p_token uuid, p_phone text, p_job_title text, p_company text,
  p_investor_profile text, p_link_network text, p_link_capital_interest boolean
) returns void
language sql volatile security definer set search_path = public as $$
  select public.demoday_app_save_profile(p_token, p_phone, p_job_title, p_company,
    case when p_investor_profile is null then null else array[p_investor_profile] end, p_link_network, p_link_capital_interest);
$$;

alter table public.demoday_app_attendees drop column investor_profile;

revoke all on function public.demoday_app_save_profile(uuid, text, text, text, text[], text, boolean) from public;
grant execute on function public.demoday_app_save_profile(uuid, text, text, text, text[], text, boolean) to anon, authenticated;

-- ── Avaliação: comentário opcional ──
alter table public.demoday_app_ratings add column comment text check (comment is null or char_length(comment) <= 1000);
comment on column public.demoday_app_ratings.comment is 'Comentário opcional da pessoa sobre a startup';
alter table public.demoday_app_ratings drop constraint demoday_app_ratings_check;
alter table public.demoday_app_ratings add constraint demoday_app_ratings_check
  check (score is not null or cardinality(interests) > 0 or comment is not null);

drop function public.demoday_app_my_ratings(uuid);
create function public.demoday_app_my_ratings(p_token uuid)
returns table (startup_id uuid, score smallint, interests text[], comment text, updated_at timestamptz)
language sql stable security definer set search_path = public as $$
  select r.startup_id, r.score, r.interests, r.comment, r.updated_at
  from public.demoday_app_ratings r
  where r.attendee_id = public._demoday_app_attendee(p_token);
$$;

drop function public.demoday_app_submit_rating(uuid, uuid, smallint, text[]);
-- p_comment opcional: chamadas sem ele (versão anterior do app) mantêm o comentário que já existia.
create function public.demoday_app_submit_rating(
  p_token uuid, p_startup_id uuid, p_score smallint, p_interests text[], p_comment text default null
) returns void
language plpgsql volatile security definer set search_path = public as $$
declare
  v_attendee uuid := public._demoday_app_attendee(p_token);
  v_interests text[];
  v_comment text := nullif(left(btrim(coalesce(p_comment, '')), 1000), '');
begin
  if not (select voting_open from public.demoday_app_settings where id = 1) then
    raise exception 'voting_closed' using errcode = 'P0001';
  end if;
  select coalesce(array_agg(distinct i order by i), '{}') into v_interests
  from unnest(coalesce(p_interests, '{}')) as i;

  insert into public.demoday_app_ratings as r (attendee_id, startup_id, score, interests, comment)
  values (v_attendee, p_startup_id, p_score, v_interests, v_comment)
  on conflict (attendee_id, startup_id) do update
    set score = excluded.score, interests = excluded.interests,
        comment = case when p_comment is null then r.comment else excluded.comment end,
        updated_at = now();
end $$;

revoke all on function public.demoday_app_my_ratings(uuid) from public;
revoke all on function public.demoday_app_submit_rating(uuid, uuid, smallint, text[], text) from public;
grant execute on function public.demoday_app_my_ratings(uuid) to anon, authenticated;
grant execute on function public.demoday_app_submit_rating(uuid, uuid, smallint, text[], text) to anon, authenticated;
