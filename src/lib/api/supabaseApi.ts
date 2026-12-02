import { createClient, type PostgrestError } from '@supabase/supabase-js';
import { ApiError, type Api, type ApiErrorCode, type Attendee, type AttendeeSession, type MyProfile, type MyRating, type PortfolioCompany, type PublicData, type Rating, type Startup } from './types';

const KNOWN: ApiErrorCode[] = ['not_registered', 'invalid_session', 'voting_closed', 'invalid_code', 'code_expired', 'too_many_attempts', 'rate_limited'];

// Tabelas no projeto do portfolio, prefixadas para não colidir (ver supabase/migrations).
const T = {
  settings: 'demoday_app_settings',
  blocks: 'demoday_app_blocks',
  startups: 'demoday_app_startups',
  jurors: 'demoday_app_jurors',
  attendees: 'demoday_app_attendees',
  ratings: 'demoday_app_ratings',
} as const;

// No banco o bloco da startup é `block_id`; no app, `category_id`.
const STARTUP_COLS = 'id, category_id:block_id, position, name, tagline, summary, logo_url, founders, stand, portfolio_company_id, website_url, instagram_url';
const toRow = ({ category_id, ...s }: Partial<Startup>) => ({ ...s, ...(category_id ? { block_id: category_id } : {}) });

function fail(error: PostgrestError | Error | null): never {
  const msg = error?.message ?? 'unknown';
  const code = KNOWN.find((k) => msg.includes(k));
  if (code) throw new ApiError(code, msg);
  if ('code' in (error ?? {}) && (error as PostgrestError).code === '23505') throw new ApiError(msg.includes('stand') ? 'stand_taken' : 'slot_taken', msg);
  throw new ApiError('unknown', msg);
}

function ok<T>({ data, error }: { data: T | null; error: PostgrestError | null }): T {
  if (error) fail(error);
  return data as T;
}

/**
 * O Supabase devolve no máximo 1.000 linhas por consulta (limite do servidor, que ignora um
 * .range maior). Lê em páginas até a última vir incompleta, numa ordem estável.
 */
const PAGE = 1000;
export async function fetchAll<R>(page: (from: number, to: number) => PromiseLike<{ data: unknown; error: PostgrestError | null }>): Promise<R[]> {
  const out: R[] = [];
  for (let from = 0; ; from += PAGE) {
    const rows = ok(await page(from, from + PAGE - 1)) as R[];
    out.push(...rows);
    if (rows.length < PAGE) return out;
  }
}

export function createSupabaseApi(url: string, key: string): Api {
  const db = createClient(url, key, { auth: { persistSession: true, storageKey: 'dd-admin-auth' } });

  const getPublicData = async (): Promise<PublicData> => {
    const [settings, categories, startups, jurors] = await Promise.all([
      db.from(T.settings).select('name, tagline, voting_open').eq('id', 1).single(),
      db.from(T.blocks).select('*').order('position'),
      db.from(T.startups).select(STARTUP_COLS).order('position'),
      db.from(T.jurors).select('*').order('position'),
    ]);
    return { settings: ok(settings), categories: ok(categories), startups: ok(startups) as unknown as Startup[], jurors: ok(jurors) };
  };

  return {
    mode: 'supabase',
    getPublicData,

    async requestCode(email) {
      // A edge function responde 200 com { ok } ou { error: código conhecido }.
      const { data, error } = await db.functions.invoke('demoday-app-send-code', { body: { email } });
      if (error) throw new ApiError('email_unavailable', error.message);
      const err = (data as { error?: ApiErrorCode } | null)?.error;
      if (err) throw new ApiError(err);
      return {};
    },
    async verifyCode(email, code) {
      const res = ok(await db.rpc('demoday_app_verify_code', { p_email: email, p_code: code })) as AttendeeSession & { error?: ApiErrorCode };
      // Código errado volta como resultado (não como erro) para a tentativa ficar registrada.
      if (res.error) throw new ApiError(res.error);
      return res;
    },
    async myRatings(token) {
      return ok(await db.rpc('demoday_app_my_ratings', { p_token: token })) as MyRating[];
    },
    async submitRating(token, startupId, score, interests, comment) {
      ok(await db.rpc('demoday_app_submit_rating', { p_token: token, p_startup_id: startupId, p_score: score, p_interests: interests, p_comment: comment }));
    },
    async myProfile(token) {
      return ok(await db.rpc('demoday_app_my_profile', { p_token: token })) as MyProfile;
    },
    async saveProfile(token, p) {
      ok(
        await db.rpc('demoday_app_save_profile', {
          p_token: token,
          p_phone: p.phone,
          p_job_title: p.job_title,
          p_company: p.company,
          p_investor_profiles: p.investor_profiles,
          p_link_network: p.link_network,
          p_link_capital_interest: p.link_capital_interest,
        }),
      );
    },

    async adminSignIn(email, password) {
      const { error } = await db.auth.signInWithPassword({ email: email.trim(), password });
      if (error) fail(error);
      if (!ok(await db.rpc('demoday_app_is_admin'))) {
        await db.auth.signOut();
        throw new ApiError('not_admin');
      }
    },
    async adminSignInWithGoogle() {
      // Mesmo login do portfolio-hub. A URL de volta precisa estar em Auth → URL Configuration → Redirect URLs.
      const { error } = await db.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + '/admin' } });
      if (error) fail(error);
    },
    async adminSignOut() {
      await db.auth.signOut();
    },
    async adminCurrent() {
      const { data } = await db.auth.getSession();
      if (!data.session) return null;
      const isAdmin = await db.rpc('demoday_app_is_admin');
      if (isAdmin.data) return data.session.user.email ?? null;
      // Logou (ex.: voltou do Google) mas não é admin/link_staff no portfolio.
      await db.auth.signOut();
      throw new ApiError('not_admin');
    },
    async getAdminData() {
      const [pub, attendees, ratings] = await Promise.all([
        getPublicData(),
        fetchAll<Attendee>((from, to) => db.from(T.attendees).select('*').order('email').order('id').range(from, to)),
        fetchAll<Rating>((from, to) =>
          db.from(T.ratings).select('*').order('updated_at', { ascending: false }).order('attendee_id').order('startup_id').range(from, to),
        ),
      ]);
      return { ...pub, attendees, ratings };
    },
    async upsertAttendees(rows) {
      if (!rows.length) return 0;
      // Não apaga nome/empresa já cadastrados quando a nova planilha vem só com e-mails.
      const withInfo = rows.filter((r) => r.name || r.company);
      const bare = rows.filter((r) => !r.name && !r.company);
      if (withInfo.length) ok(await db.from(T.attendees).upsert(withInfo, { onConflict: 'email' }));
      if (bare.length) ok(await db.from(T.attendees).upsert(bare.map((r) => ({ email: r.email })), { onConflict: 'email', ignoreDuplicates: true }));
      return rows.length;
    },
    async deleteAttendees(ids) {
      ok(await db.from(T.attendees).delete().in('id', ids));
    },
    async saveStartup({ id, ...s }) {
      if (id) {
        ok(await db.from(T.startups).update(toRow(s)).eq('id', id));
        return id;
      }
      return (ok(await db.from(T.startups).insert(toRow(s)).select('id').single()) as { id: string }).id;
    },
    async listPortfolioCompanies() {
      return ok(await db.rpc('demoday_app_portfolio_companies')) as PortfolioCompany[];
    },
    async syncJurorsFromPortfolio() {
      return ok(await db.rpc('demoday_app_sync_jurors_from_portfolio')) as number;
    },
    async syncFromPortfolio(startupId) {
      return ok(await db.rpc('demoday_app_sync_from_portfolio', startupId ? { p_startup_id: startupId } : {})) as number;
    },
    async deleteStartup(id) {
      ok(await db.from(T.startups).delete().eq('id', id));
    },
    async saveJuror({ id, ...j }) {
      ok(id ? await db.from(T.jurors).update(j).eq('id', id) : await db.from(T.jurors).insert(j));
    },
    async deleteJuror(id) {
      ok(await db.from(T.jurors).delete().eq('id', id));
    },
    async saveCategory(c) {
      ok(await db.from(T.blocks).upsert(c));
    },
    async deleteCategory(id) {
      ok(await db.from(T.blocks).delete().eq('id', id));
    },
    async saveSettings(s) {
      ok(await db.from(T.settings).update({ ...s, updated_at: new Date().toISOString() }).eq('id', 1));
    },
  };
}
