import type { Startup } from '../lib/api';
import { initials, pad } from '../lib/lineup';
import { STAND_COUNT, PLAN, hallArea, planHeight, standLayout, standOccupants } from '../lib/stands';

interface Props {
  startups: Startup[];
  /** Stand destacado (ex.: veio de "Ver no mapa"). */
  focus?: number | null;
  onPick?: (s: Startup) => void;
}

/** Planta baixa em L: só os logos, com o número do stand embaixo (os nomes ficam na legenda). */
export function StandMap({ startups, focus, onPick }: Props) {
  const boxes = standLayout(STAND_COUNT);
  const who = standOccupants(startups);
  const { width } = PLAN;
  const height = planHeight(STAND_COUNT);
  const hall = hallArea(STAND_COUNT);
  const stageH = 34;
  const audTop = hall.y + stageH + 10;
  const audH = hall.h - stageH - 10;
  const rows = 6;

  return (
    <svg className="plan" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Planta do Showcase em L com ${STAND_COUNT} stands: 5 na lateral esquerda e 7 no fundo da plateia`}>
      <rect x={1} y={1} width={width - 2} height={height - 2} rx={16} className="plan-hall" />

      <rect x={hall.x} y={hall.y} width={hall.w} height={stageH} rx={9} className="plan-stage" />
      <text x={hall.x + hall.w / 2} y={hall.y + stageH / 2 + 4} className="plan-stage-label" textAnchor="middle">
        Palco
      </text>
      <rect x={hall.x} y={audTop} width={hall.w} height={audH} rx={10} className="plan-floor" />
      {Array.from({ length: rows }, (_, i) => {
        const y = audTop + 18 + (i * (audH - 52)) / (rows - 1);
        return <line key={i} x1={hall.x + 18} y1={y} x2={hall.x + hall.w - 18} y2={y} className="plan-seats" />;
      })}
      <text x={hall.x + hall.w / 2} y={audTop + audH - 12} className="plan-label" textAnchor="middle">
        Plateia
      </text>

      {boxes.map((b) => {
        const s = who.get(b.n);
        const on = focus === b.n;
        const cls = 'stand' + (s ? ' taken' : '') + (on ? ' focus' : '') + (s && onPick ? ' clickable' : '');
        const label = s ? `Stand ${pad(b.n)}: ${s.name}` : `Stand ${pad(b.n)}: livre`;
        const inset = 3;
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
            <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={10} className="tile" />
            {s &&
              (s.logo_url ? (
                <>
                  <clipPath id={clipId}>
                    <rect x={b.x + inset} y={b.y + inset} width={b.w - 2 * inset} height={b.h - 2 * inset} rx={7} />
                  </clipPath>
                  <image href={s.logo_url} x={b.x + inset} y={b.y + inset} width={b.w - 2 * inset} height={b.h - 2 * inset} clipPath={`url(#${clipId})`} preserveAspectRatio="xMidYMid meet" />
                </>
              ) : (
                <text x={b.x + b.w / 2} y={b.y + b.h / 2 + 4} className="stand-initials" textAnchor="middle">
                  {initials(s.name)}
                </text>
              ))}
            <text x={b.x + b.w / 2} y={b.y + b.h + 11} className="stand-n" textAnchor="middle">
              {pad(b.n)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
