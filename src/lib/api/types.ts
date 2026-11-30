export type InterestId = 'invest' | 'biz' | 'partner' | 'mentor' | 'news';

export const INTERESTS: { id: InterestId; label: string; wide?: boolean }[] = [
  { id: 'invest', label: 'Investir' },
  { id: 'biz', label: 'Fazer negócio' },
  { id: 'partner', label: 'Ser parceiro' },
  { id: 'mentor', label: 'Ser mentor' },
  { id: 'news', label: 'Ficar informado', wide: true },
];

export const interestLabel = (id: string) => INTERESTS.find((i) => i.id === id)?.label ?? id;

export interface EventSettings {
  name: string;
  tagline: string;
  voting_open: boolean;
}

export interface Category {
  id: string;
  name: string;
  position: number;
  slots: number;
}

export interface Founder {
  name: string;
  role: string;
  /** Foto vinda do portfolio (bucket público profile-photos), ou ausente. */
  photo_url?: string | null;
}

/** Empresa do portfolio que pode ser ligada a uma startup do Demo Day. */
export interface PortfolioCompany {
  id: string;
  name: string;
  has_logo: boolean;
  founders: number;
}

export interface Startup {
  id: string;
  category_id: string;
  position: number;
  name: string;
  tagline: string;
  summary: string;
  logo_url: string | null;
  founders: Founder[];
  /** Stand no mapa do Showcase (1–12), ou null. */
  stand: number | null;
  /** Empresa no portfolio de onde vêm logo, descrição e founders. */
  portfolio_company_id?: string | null;
  website_url?: string | null;
  instagram_url?: string | null;
}

export interface Juror {
  id: string;
  name: string;
  role: string;
  company: string;
  /** Descrição exibida em "Conheça os jurados". */
  bio: string;
  photo_url: string | null;
  linkedin_url: string | null;
  position: number;
  /** Jurado no portfolio (demoday_juror) de onde vêm nome, empresa, foto, cargo e bio. */
  portfolio_juror_id?: string | null;
}

/** "Investor · Maya Capital", ou só a parte que existir. */
export const jurorTitle = (j: Pick<Juror, 'role' | 'company'>) => [j.role, j.company].map((s) => s.trim()).filter(Boolean).join(' · ');

export interface PublicData {
  settings: EventSettings;
  categories: Category[];
  startups: Startup[];
  jurors: Juror[];
}

export interface AttendeeSession {
  token: string;
  email: string;
  name: string | null;
}

export interface MyRating {
  startup_id: string;
  score: number | null;
  interests: InterestId[];
  comment?: string | null;
  updated_at: string;
}

export type InvestorProfile = 'angel' | 'funds' | 'vc' | 'interested' | 'no';
export type LinkNetwork = 'yes' | 'no' | 'interested';

export const INVESTOR_OPTIONS: { id: InvestorProfile; label: string }[] = [
  { id: 'angel', label: 'Sou investidor anjo' },
  { id: 'funds', label: 'Invisto em fundos' },
  { id: 'vc', label: 'Trabalho com venture capital' },
  { id: 'interested', label: 'Não, mas tenho interesse' },
  { id: 'no', label: 'Não' },
];

export const NETWORK_OPTIONS: { id: LinkNetwork; label: string }[] = [
  { id: 'yes', label: 'Sim' },
  { id: 'no', label: 'Não' },
  { id: 'interested', label: 'Tenho interesse' },
];

export const investorLabel = (id: string | null | undefined) => INVESTOR_OPTIONS.find((o) => o.id === id)?.label ?? '';
/** "Sou investidor anjo; Invisto em fundos", na ordem das opções. */
export const investorLabels = (ids: readonly string[] | null | undefined) =>
  INVESTOR_OPTIONS.filter((o) => ids?.includes(o.id)).map((o) => o.label).join('; ');
/** "Não" e "Não, mas tenho interesse" excluem as outras opções (e uma à outra). */
export const EXCLUSIVE_INVESTOR: InvestorProfile[] = ['interested', 'no'];
export function toggleInvestor(cur: readonly InvestorProfile[], id: InvestorProfile): InvestorProfile[] {
  if (cur.includes(id)) return cur.filter((x) => x !== id);
  if (EXCLUSIVE_INVESTOR.includes(id)) return [id];
  return [...cur.filter((x) => !EXCLUSIVE_INVESTOR.includes(x)), id];
}
export const networkLabel = (id: string | null | undefined) => NETWORK_OPTIONS.find((o) => o.id === id)?.label ?? '';
export const yesNo = (v: boolean | null | undefined) => (v == null ? '' : v ? 'Sim' : 'Não');

/** Complemento de perfil que a pessoa responde no app depois de entrar. */
export interface AttendeeProfile {
  phone: string | null;
  job_title: string | null;
  company: string | null;
  /** Múltipla escolha. */
  investor_profiles: InvestorProfile[];
  link_network: LinkNetwork | null;
  link_capital_interest: boolean | null;
}

export interface MyProfile extends AttendeeProfile {
  completed_at: string | null;
}

export interface Attendee extends Partial<Omit<AttendeeProfile, 'company'>> {
  id: string;
  email: string;
  name: string | null;
  company: string | null;
  created_at: string;
  last_login_at: string | null;
  profile_completed_at?: string | null;
}

export interface AttendeeInput {
  email: string;
  name?: string | null;
  company?: string | null;
}

export interface Rating {
  attendee_id: string;
  startup_id: string;
  score: number | null;
  interests: InterestId[];
  /** Comentário opcional sobre a startup. */
  comment?: string | null;
  created_at: string;
  updated_at: string;
}

export interface AdminData extends PublicData {
  attendees: Attendee[];
  ratings: Rating[];
}

/** Erros de domínio que a UI traduz em mensagens. */
export type ApiErrorCode =
  | 'not_registered'
  | 'invalid_session'
  | 'voting_closed'
  | 'not_admin'
  | 'slot_taken'
  | 'stand_taken'
  | 'invalid_email'
  | 'rate_limited'
  | 'email_unavailable'
  | 'invalid_code'
  | 'code_expired'
  | 'too_many_attempts'
  | 'unknown';

export class ApiError extends Error {
  constructor(public code: ApiErrorCode, message?: string) {
    super(message ?? code);
  }
}

export interface Api {
  mode: 'supabase' | 'demo';

  // Público
  getPublicData(): Promise<PublicData>;
  /** Envia um código de 6 dígitos ao e-mail inscrito. No modo demonstração devolve o código para mostrar na tela. */
  requestCode(email: string): Promise<{ demoCode?: string }>;
  /** Confere o código e abre a sessão do público neste aparelho. */
  verifyCode(email: string, code: string): Promise<AttendeeSession>;
  myRatings(token: string): Promise<MyRating[]>;
  submitRating(token: string, startupId: string, score: number | null, interests: InterestId[], comment: string): Promise<void>;
  myProfile(token: string): Promise<MyProfile>;
  saveProfile(token: string, p: AttendeeProfile): Promise<void>;

  // Admin
  adminSignIn(email: string, password: string): Promise<void>;
  /** Login Google do portfolio; só existe com Supabase. Redireciona a página. */
  adminSignInWithGoogle?(): Promise<void>;
  /** Só com Supabase: empresas do portfolio, para ligar a uma startup. */
  listPortfolioCompanies?(): Promise<PortfolioCompany[]>;
  /** Só com Supabase: copia logo, descrição e founders do portfolio (uma startup ou todas as ligadas). */
  syncFromPortfolio?(startupId?: string): Promise<number>;
  /** Só com Supabase: copia os jurados publicados da edição do portfolio. */
  syncJurorsFromPortfolio?(): Promise<number>;
  adminSignOut(): Promise<void>;
  /** E-mail do admin logado, ou null. */
  adminCurrent(): Promise<string | null>;
  getAdminData(): Promise<AdminData>;
  upsertAttendees(rows: AttendeeInput[]): Promise<number>;
  deleteAttendees(ids: string[]): Promise<void>;
  /** Salva e devolve o id da startup. */
  saveStartup(s: Omit<Startup, 'id'> & { id?: string }): Promise<string>;
  deleteStartup(id: string): Promise<void>;
  saveJuror(j: Omit<Juror, 'id'> & { id?: string }): Promise<void>;
  deleteJuror(id: string): Promise<void>;
  saveCategory(c: Category): Promise<void>;
  deleteCategory(id: string): Promise<void>;
  saveSettings(s: EventSettings): Promise<void>;
}
