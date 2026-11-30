import { useState } from 'react';
import type { EventSettings } from '../lib/api';
import { PLACE_INFO, WIFI } from '../lib/info';
import { Check, Chevron } from '../ui';

export function Info({ settings, onBack }: { settings: EventSettings; onBack: () => void }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(WIFI.password);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* sem permissão de área de transferência: a senha continua visível na tela */
    }
  };

  return (
    <div className="screen">
      <div className="topbar">
        <button type="button" className="backbtn" onClick={onBack}>
          <Chevron dir="left" size={20} />
          Ordem
        </button>
      </div>
      <div className="info">
        <p className="mono">{settings.name}</p>
        <h1 className="title">Informações úteis</h1>

        <section className="info-card wifi">
          <p className="mono">Wi-Fi</p>
          <dl>
            <dt>Rede</dt>
            <dd>{WIFI.network}</dd>
            <dt>Senha</dt>
            <dd className="pw">{WIFI.password}</dd>
          </dl>
          <button type="button" className="copy-btn" onClick={copy}>
            {copied ? (
              <>
                <Check size={16} color="#1E7A4D" /> Senha copiada
              </>
            ) : (
              'Copiar senha'
            )}
          </button>
        </section>

        {PLACE_INFO.map((i) => (
          <section key={i.title} className="info-card">
            <p className="mono">{i.title}</p>
            <p className="info-text">{i.text}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
