import { useState } from 'react';
import { INVESTOR_OPTIONS, NETWORK_OPTIONS, toggleInvestor, type AttendeeProfile, type MyProfile } from '../lib/api';
import { errorMessage } from '../lib/errors';
import { Check } from '../ui';

interface Props {
  initial: MyProfile | null;
  /** Primeira vez (logo depois de entrar) ou edição pelo link "Perfil". */
  firstTime: boolean;
  onSave: (p: AttendeeProfile) => Promise<void>;
  onClose: () => void;
}

const EMPTY: AttendeeProfile = { phone: '', job_title: '', company: '', investor_profiles: [], link_network: null, link_capital_interest: null };

/** Complemento de perfil: camada sobre a ordem dos pitchs depois do primeiro acesso. */
export function Profile({ initial, firstTime, onSave, onClose }: Props) {
  const [p, setP] = useState<AttendeeProfile>(() => ({ ...EMPTY, ...stripNulls(initial) }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (patch: Partial<AttendeeProfile>) => {
    setP((v) => ({ ...v, ...patch }));
    setError('');
  };

  const filled = !!p.phone?.trim() && !!p.job_title?.trim() && !!p.company?.trim() && p.investor_profiles.length > 0 && !!p.link_network && p.link_capital_interest != null;

  const submit = async () => {
    if (!filled) {
      setError('Responda todas as perguntas para salvar.');
      return;
    }
    setBusy(true);
    try {
      await onSave(p);
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  };

  return (
    <div className="sheet-backdrop" role="presentation">
      <form
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-title"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <div className="sheet-body">
          <p className="mono">{firstTime ? 'Antes de começar' : 'Seu perfil'}</p>
          <h2 id="profile-title">Complete seu perfil</h2>
          <p className="sheet-lead">Leva menos de um minuto e ajuda a Link a conectar você às startups certas.</p>

          <label className="q" htmlFor="pf-phone">
            Número de telefone
          </label>
          <input
            id="pf-phone"
            className="field"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="(11) 99999-9999"
            maxLength={40}
            value={p.phone ?? ''}
            onChange={(e) => set({ phone: e.target.value.replace(/[^\d+()\-\s]/g, '') })}
          />

          <fieldset className="q-group">
            <legend className="q">Você é investidor de startups?</legend>
            <p className="q-help">Pode marcar mais de uma opção.</p>
            <div className="opts">
              {INVESTOR_OPTIONS.map((o) => {
                const on = p.investor_profiles.includes(o.id);
                return (
                  <button key={o.id} type="button" className="opt check" aria-pressed={on} onClick={() => set({ investor_profiles: toggleInvestor(p.investor_profiles, o.id) })}>
                    <span aria-hidden="true" className="box">
                      {on && <Check size={14} />}
                    </span>
                    {o.label}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <label className="q" htmlFor="pf-role">
            Qual o seu cargo?
          </label>
          <input id="pf-role" className="field" autoComplete="organization-title" placeholder="Ex.: Sócia, Diretor de inovação" maxLength={120} value={p.job_title ?? ''} onChange={(e) => set({ job_title: e.target.value })} />

          <label className="q" htmlFor="pf-company">
            Qual a sua empresa?
          </label>
          <input id="pf-company" className="field" autoComplete="organization" placeholder="Nome da empresa" maxLength={160} value={p.company ?? ''} onChange={(e) => set({ company: e.target.value })} />

          <fieldset className="q-group">
            <legend className="q">Você é mentor da Link Network?</legend>
            <p className="q-help">Rede de mentores das startups da Link Ventures.</p>
            <div className="opts row3">
              {NETWORK_OPTIONS.map((o) => (
                <button key={o.id} type="button" className="opt" aria-pressed={p.link_network === o.id} onClick={() => set({ link_network: o.id })}>
                  {o.label}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="q-group">
            <legend className="q">Você tem interesse em ser investidor do Link Capital?</legend>
            <p className="q-help">Veículo de investimento em startups da Link.</p>
            <div className="opts row2">
              {[true, false].map((v) => (
                <button key={String(v)} type="button" className="opt" aria-pressed={p.link_capital_interest === v} onClick={() => set({ link_capital_interest: v })}>
                  {v ? 'Sim' : 'Não'}
                </button>
              ))}
            </div>
          </fieldset>
        </div>

        <div className="sheet-foot">
          {error && (
            <p role="alert" className="inline-error">
              {error}
            </p>
          )}
          <button type="submit" className="cta" disabled={busy}>
            {busy ? 'Salvando…' : firstTime ? 'Salvar e continuar' : 'Salvar'}
          </button>
          <button type="button" className="linkbtn sheet-skip" onClick={onClose} disabled={busy}>
            {firstTime ? 'Agora não' : 'Cancelar'}
          </button>
        </div>
      </form>
    </div>
  );
}

function stripNulls(p: MyProfile | null): Partial<AttendeeProfile> {
  if (!p) return {};
  const out: Partial<AttendeeProfile> = {};
  for (const [k, v] of Object.entries(p)) if (v != null && k !== 'completed_at') (out as Record<string, unknown>)[k] = v;
  return out;
}
