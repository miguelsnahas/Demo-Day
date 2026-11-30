-- Demo Day app: complemento de perfil (onboarding) preenchido pelo público depois de entrar.
-- Empresa reaproveita a coluna `company` (o que a pessoa responde substitui o que veio da planilha).

alter table public.demoday_app_attendees
  add column phone text check (phone is null or char_length(phone) <= 40),
  add column job_title text check (job_title is null or char_length(job_title) <= 120),
  add column investor_profile text check (investor_profile in ('angel', 'funds', 'vc', 'interested', 'no')),
  add column link_network text check (link_network in ('yes', 'no', 'interested')),
  add column link_capital_interest boolean,
  add column profile_completed_at timestamptz;

comment on column public.demoday_app_attendees.investor_profile is
  'Investidor de startups? angel = anjo · funds = investe em fundos · vc = trabalha com VC · interested = não, mas tem interesse · no = não';
comment on column public.demoday_app_attendees.link_network is 'Mentor da Link Network? yes · no · interested';
comment on column public.demoday_app_attendees.link_capital_interest is 'Interesse em investir no Link Capital';
comment on column public.demoday_app_attendees.profile_completed_at is 'Quando a pessoa salvou o complemento de perfil no app (null = ainda não respondeu)';

create function public.demoday_app_my_profile(p_token uuid) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'phone', a.phone, 'job_title', a.job_title, 'company', a.company,
    'investor_profile', a.investor_profile, 'link_network', a.link_network,
    'link_capital_interest', a.link_capital_interest, 'completed_at', a.profile_completed_at)
  from public.demoday_app_attendees a
  where a.id = public._demoday_app_attendee(p_token);
$$;

create function public.demoday_app_save_profile(
  p_token uuid, p_phone text, p_job_title text, p_company text,
  p_investor_profile text, p_link_network text, p_link_capital_interest boolean
) returns void
language plpgsql volatile security definer set search_path = public as $$
declare v uuid := public._demoday_app_attendee(p_token);
begin
  update public.demoday_app_attendees set
    phone = nullif(left(btrim(coalesce(p_phone, '')), 40), ''),
    job_title = nullif(left(btrim(coalesce(p_job_title, '')), 120), ''),
    company = coalesce(nullif(left(btrim(coalesce(p_company, '')), 160), ''), company),
    investor_profile = p_investor_profile,
    link_network = p_link_network,
    link_capital_interest = p_link_capital_interest,
    profile_completed_at = now()
  where id = v;
end $$;

revoke all on function public.demoday_app_my_profile(uuid) from public;
revoke all on function public.demoday_app_save_profile(uuid, text, text, text, text, text, boolean) from public;
grant execute on function public.demoday_app_my_profile(uuid) to anon, authenticated;
grant execute on function public.demoday_app_save_profile(uuid, text, text, text, text, text, boolean) to anon, authenticated;
