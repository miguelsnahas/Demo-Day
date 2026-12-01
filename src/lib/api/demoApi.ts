import { SEED_ATTENDEES, SEED_CATEGORIES, SEED_EXAMPLE_PEOPLE, SEED_EXAMPLE_RATINGS, SEED_JURORS, SEED_SETTINGS, SEED_STARTUPS } from './seed';
import { ApiError, type AdminData, type Api, type Attendee, type Rating } from './types';

/**
 * Backend local (localStorage) com as mesmas regras do banco, para testar o
 * app sem Supabase configurado. Os dados ficam só neste navegador.
 */
// v16: dados do portfolio de 29/11, com a NaoeumMapa atualizada (v15: 29/11 cedo).
const KEY = 'dd-demo-db-v29';

interface Db extends AdminData {
  sessions: Record<string, string>; // token → attendee_id
  codes?: Record<string, { code: string; expires: number; attempts: number }>; // e-mail → código pendente
  admin: string | null;
}

/**
 * Imagens embutidas numa prévia publicada onde a página não pode carregar imagens de
 * outros endereços (o build da prévia injeta window.__DD_DEMO_IMAGES__ com data URLs).
 * Chave = nome da startup; fotos por nome completo do founder.
 */
type DemoImages = Record<string, { logo: string | null; photos: Record<string, string> }>;

function applyDemoImages(d: Db) {
  const g = globalThis as { __DD_DEMO_IMAGES__?: DemoImages; __DD_DEMO_JUROR_PHOTOS__?: Record<string, string> };
  // Jurados: troca o caminho relativo (/demoday/…) pela foto embutida.
  for (const j of d.jurors) {
    const photo = g.__DD_DEMO_JUROR_PHOTOS__?.[j.name];
    if (photo && (!j.photo_url || j.photo_url.startsWith('/'))) j.photo_url = photo;
  }
  const imgs = g.__DD_DEMO_IMAGES__;
  if (!imgs) return;
  for (const s of d.startups) {
    const i = imgs[s.name];
    if (!i) continue;
    s.logo_url ??= i.logo;
    for (const f of s.founders) f.photo_url ??= i.photos[f.name] ?? null;
  }
}

const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36));
const now = () => new Date().toISOString();

function fresh(): Db {
  const created = now();
  const ago = (min: number) => new Date(Date.now() - min * 60_000).toISOString();
  const examples: Attendee[] = SEED_EXAMPLE_PEOPLE.map((p, i) => ({ id: uid(), ...p, created_at: created, last_login_at: ago(45 - i * 3) }));
  const byEmail = new Map(examples.map((a) => [a.email, a.id]));
  const ratings: Rating[] = SEED_EXAMPLE_RATINGS.filter(([, sid]) => SEED_STARTUPS.some((s) => s.id === sid)).map(([email, startup_id, score, interests, min, comment]) => ({
    attendee_id: byEmail.get(email)!,
    startup_id,
    score,
    interests: [...interests].sort(),
    comment: comment ?? null,
    created_at: ago(min),
    updated_at: ago(min),
  }));
  const db: Db = {
    settings: { ...SEED_SETTINGS },
    categories: SEED_CATEGORIES.map((c) => ({ ...c })),
    startups: SEED_STARTUPS.map((s) => ({ ...s, founders: [...s.founders] })),
    jurors: SEED_JURORS.map((j) => ({ ...j })),
    attendees: [
      ...SEED_ATTENDEES.map((email) => ({ id: uid(), email, name: null, company: null, created_at: created, last_login_at: null })),
      ...examples,
    ],
    ratings,
    sessions: {},
    admin: null,
  };
  applyDemoImages(db);
  return db;
}

function load(): Db {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      // Quem já abriu uma versão anterior da prévia também recebe os e-mails liberados depois.
      const d = JSON.parse(raw) as Db;
      for (const s of d.startups) s.stand ??= null;
      applyDemoImages(d);
      for (const email of SEED_ATTENDEES)
        if (!d.attendees.some((a) => a.email === email))
          d.attendees.push({ id: uid(), email, name: null, company: null, created_at: now(), last_login_at: null });
      return d;
    }
  } catch {
    /* storage indisponível: segue em memória */
  }
  return fresh();
}

let mem: Db | null = null;
const db = () => (mem ??= load());
// Admin e público em abas diferentes: relê quando a outra aba grava.
if (typeof window !== 'undefined') window.addEventListener('storage', (e) => e.key === KEY && (mem = null));
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(mem));
  } catch {
    /* ignora */
  }
}
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
const pub = () => {
  const d = db();
  return clone({ settings: d.settings, categories: d.categories, startups: d.startups, jurors: d.jurors });
};
const attendeeFor = (token: string) => {
  const id = db().sessions[token];
  if (!id || !db().attendees.some((a) => a.id === id)) throw new ApiError('invalid_session');
  return id;
};
const delay = () => new Promise((r) => setTimeout(r, 120));

export function createDemoApi(): Api {
  return {
    mode: 'demo',
    async getPublicData() {
      await delay();
      return pub();
    },
    async requestCode(email) {
      await delay();
      const e = email.trim().toLowerCase();
      if (!db().attendees.some((x) => x.email === e)) throw new ApiError('not_registered');
      // Sem envio de e-mail aqui: o código volta para a tela mostrar.
      const code = String(Math.floor(Math.random() * 1_000_000)).padStart(6, '0');
      (db().codes ??= {})[e] = { code, expires: Date.now() + 10 * 60_000, attempts: 0 };
      save();
      return { demoCode: code };
    },
    async verifyCode(email, code) {
      await delay();
      const e = email.trim().toLowerCase();
      const a = db().attendees.find((x) => x.email === e);
      if (!a) throw new ApiError('not_registered');
      const c = db().codes?.[e];
      if (!c || c.expires < Date.now()) throw new ApiError('code_expired');
      if (c.attempts >= 5) throw new ApiError('too_many_attempts');
      if (c.code !== code.replace(/\D/g, '')) {
        c.attempts += 1;
        save();
        throw new ApiError(c.attempts >= 5 ? 'too_many_attempts' : 'invalid_code');
      }
      delete db().codes![e];
      const token = uid();
      db().sessions[token] = a.id;
      a.last_login_at = now();
      save();
      return { token, email: a.email, name: a.name };
    },
    async myRatings(token) {
      await delay();
      const id = attendeeFor(token);
      return clone(db().ratings.filter((r) => r.attendee_id === id));
    },
    async submitRating(token, startupId, score, interests, comment) {
      await delay();
      const id = attendeeFor(token);
      if (!db().settings.voting_open) throw new ApiError('voting_closed');
      const clean = [...new Set(interests)].sort();
      const note = comment.trim().slice(0, 1000) || null;
      if (score == null && !clean.length && !note) throw new ApiError('unknown', 'Avaliação vazia');
      const existing = db().ratings.find((r) => r.attendee_id === id && r.startup_id === startupId);
      if (existing) Object.assign(existing, { score, interests: clean, comment: note, updated_at: now() });
      else db().ratings.push({ attendee_id: id, startup_id: startupId, score, interests: clean, comment: note, created_at: now(), updated_at: now() });
      save();
    },
    async myProfile(token) {
      await delay();
      const a = db().attendees.find((x) => x.id === attendeeFor(token))!;
      return {
        phone: a.phone ?? null,
        job_title: a.job_title ?? null,
        company: a.company,
        investor_profiles: a.investor_profiles ?? [],
        link_network: a.link_network ?? null,
        link_capital_interest: a.link_capital_interest ?? null,
        completed_at: a.profile_completed_at ?? null,
      };
    },
    async saveProfile(token, p) {
      await delay();
      const a = db().attendees.find((x) => x.id === attendeeFor(token))!;
      const t = (v: string | null) => v?.trim() || null;
      Object.assign(a, {
        phone: t(p.phone),
        job_title: t(p.job_title),
        company: t(p.company) ?? a.company,
        investor_profiles: [...new Set(p.investor_profiles)],
        link_network: p.link_network,
        link_capital_interest: p.link_capital_interest,
        profile_completed_at: now(),
      });
      save();
    },

    async adminSignIn(email) {
      await delay();
      db().admin = email.trim().toLowerCase() || 'admin@demo';
      save();
    },
    async adminSignOut() {
      db().admin = null;
      save();
    },
    async adminCurrent() {
      return db().admin;
    },
    async getAdminData() {
      await delay();
      const d = db();
      return { ...pub(), attendees: clone(d.attendees), ratings: clone(d.ratings) };
    },
    async upsertAttendees(rows) {
      const d = db();
      for (const r of rows) {
        const email = r.email.trim().toLowerCase();
        const a = d.attendees.find((x) => x.email === email);
        if (a) {
          if (r.name) a.name = r.name;
          if (r.company) a.company = r.company;
        } else {
          const n: Attendee = { id: uid(), email, name: r.name ?? null, company: r.company ?? null, created_at: now(), last_login_at: null };
          d.attendees.push(n);
        }
      }
      save();
      return rows.length;
    },
    async deleteAttendees(ids) {
      const d = db();
      d.attendees = d.attendees.filter((a) => !ids.includes(a.id));
      d.ratings = d.ratings.filter((r: Rating) => !ids.includes(r.attendee_id));
      save();
    },
    async saveStartup(s) {
      const d = db();
      if (d.startups.some((x) => x.id !== s.id && x.category_id === s.category_id && x.position === s.position)) throw new ApiError('slot_taken');
      if (s.stand != null && d.startups.some((x) => x.id !== s.id && x.stand === s.stand)) throw new ApiError('stand_taken');
      const id = s.id ?? uid();
      if (s.id) Object.assign(d.startups.find((x) => x.id === s.id)!, s);
      else d.startups.push({ ...s, id });
      save();
      return id;
    },
    async deleteStartup(id) {
      const d = db();
      d.startups = d.startups.filter((x) => x.id !== id);
      d.ratings = d.ratings.filter((r) => r.startup_id !== id);
      save();
    },
    async saveJuror(j) {
      const d = db();
      if (j.id) Object.assign(d.jurors.find((x) => x.id === j.id)!, j);
      else d.jurors.push({ ...j, id: uid() });
      save();
    },
    async deleteJuror(id) {
      db().jurors = db().jurors.filter((x) => x.id !== id);
      save();
    },
    async saveCategory(c) {
      const d = db();
      const i = d.categories.findIndex((x) => x.id === c.id);
      if (i >= 0) d.categories[i] = c;
      else d.categories.push(c);
      save();
    },
    async deleteCategory(id) {
      const d = db();
      if (d.startups.some((s) => s.category_id === id)) throw new ApiError('unknown', 'Bloco ainda tem startups');
      d.categories = d.categories.filter((c) => c.id !== id);
      save();
    },
    async saveSettings(s) {
      db().settings = { ...s };
      save();
    },
  };
}
