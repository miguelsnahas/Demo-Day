import type { Startup } from '../lib/api';
import { initials, pad } from '../lib/lineup';
import { PLAN, STAND_COUNT, hallArea, planHeight, standLayout, standOccupants } from '../lib/stands';

const fit = (name: string, max: number) => (name.length > max ? name.slice(0, max - 1) + '…' : name);

interface Props {
  startups: Startup[];
  /** Stand destacado (ex.: veio de "Ver no mapa"). */
  focus?: number | null;
  onPick?: (s: Startup) => void;
}

/** Planta baixa em L: lateral esquerda do palco e fundo da plateia. */
export function StandMap({ startups, focus, onPick }: Props) {
  const boxes = standLayout(STAND_COUNT);
  const who = standOccupants(startups);
  const { width } = PLAN;
  const height = planHeight(STAND_COUNT);
  const hall = hallArea(STAND_COUNT);
  const stageH = 40;
  const rows = 5;
  const audTop = hall.y + stageH + 14;
  const audH = hall.h - stageH - 14;

  return (
    <svg className="plan" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Planta do Showcase em L com ${STAND_COUNT} stands: 5 na lateral esquerda e 7 no fundo da plateia`}>
      <rect x={1} y={1} width={width - 2} height={height - 2} rx={14} className="plan-hall" />

      {/* palco e plateia */}
      <rect x={hall.x} y={hall.y} width={hall.w} height={stageH} rx={8} className="plan-stage" />
      <text x={hall.x + hall.w / 2} y={hall.y + stageH / 2 + 4} className="plan-stage-label" textAnchor="middle">
        Palco
      </text>
      <rect x={hall.x} y={audTop} width={hall.w} height={audH} rx={10} className="plan-floor" />
      {Array.from({ length: rows }, (_, i) => {
        const y = audTop + 16 + (i * (audH - 44)) / (rows - 1);
        return <line key={i} x1={hall.x + 16} y1={y} x2={hall.x + hall.w - 16} y2={y} className="plan-seats" />;
      })}
      <text x={hall.x + hall.w / 2} y={audTop + audH - 12} className="plan-label" textAnchor="middle">
        Plateia
      </text>

      {boxes.map((b) => {
        const s = who.get(b.n);
        const on = focus === b.n;
        const cls = 'stand' + (s ? ' taken' : '') + (on ? ' focus' : '') + (s && onPick ? ' clickable' : '');
        const label = s ? `Stand ${pad(b.n)}: ${s.name}` : `Stand ${pad(b.n)}: livre`;
        const logo = 26;
        // Lateral: número em cima, logo e nome lado a lado. Fundo: número em cima e logo centralizado.
        const lx = b.side === 'left' ? b.x + 8 : b.x + (b.w - logo) / 2;
        const ly = b.side === 'left' ? b.y + 22 : b.y + 24;
        const clipId = `stand-logo-${b.n}`;
        return (
          <g
            key={b.n}
            className={cls}
            role={s && onPick ? 'button' : undefined}
            tabIndex={s && onPick ? 0 : undefined}
            aria-label={label}
            onClick={() => s && onPick?.(s)}
            onKeyDown={(e) => {
              if (s && onPick && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                onPick(s);
              }
            }}
          >
            <title>{label}</title>
            <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={8} />
            <text x={b.side === 'left' ? b.x + 8 : b.x + b.w / 2} y={b.y + 14} className="stand-n" textAnchor={b.side === 'left' ? 'start' : 'middle'}>
              {pad(b.n)}
            </text>
            {s ? (
              <>
                <clipPath id={clipId}>
                  <rect x={lx} y={ly} width={logo} height={logo} rx={6} />
                </clipPath>
                <rect x={lx} y={ly} width={logo} height={logo} rx={6} className="stand-logo-bg" />
                {s.logo_url ? (
                  <image href={s.logo_url} x={lx} y={ly} width={logo} height={logo} clipPath={`url(#${clipId})`} preserveAspectRatio="xMidYMid meet" />
                ) : (
                  <text x={lx + logo / 2} y={ly + logo / 2 + 4} className="stand-initials" textAnchor="middle">
                    {initials(s.name)}
                  </text>
                )}
                {b.side === 'left' && (
                  <text x={lx + logo + 8} y={ly + logo / 2 + 4} className="stand-name">
                    {fit(s.name, 10)}
                  </text>
                )}
              </>
            ) : (
              <text x={b.x + b.w / 2} y={b.y + b.h / 2 + 10} className="stand-name" textAnchor="middle">
                Livre
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
