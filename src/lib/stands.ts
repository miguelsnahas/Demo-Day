import type { Startup } from './api/types';

/**
 * Stands do Showcase na planta em L, olhando para o palco:
 * 5 na lateral esquerda (do palco para o fundo) e o restante no fundo da plateia (da esquerda para a direita).
 */
export const STAND_COUNT = 12;
export const SIDE_COUNT = 5;

export interface StandBox {
  n: number; // 1..STAND_COUNT
  x: number;
  y: number;
  w: number;
  h: number;
  side: 'left' | 'back';
}

/** Medidas da planta, em unidades do viewBox do SVG. Todos os stands são quadrados do mesmo tamanho. */
export const PLAN = { width: 340, pad: 12, gap: 6, label: 16 };

const sideCountOf = (count: number) => Math.min(SIDE_COUNT, count);
const backCountOf = (count: number) => Math.max(0, count - SIDE_COUNT);

/** Lado de cada stand: a fileira do fundo ocupa a largura toda. */
export const tileSize = (count = STAND_COUNT) => {
  const { width, pad, gap } = PLAN;
  const n = Math.max(backCountOf(count), 1);
  return (width - 2 * pad - (n - 1) * gap) / n;
};

/** Topo da fileira do fundo. */
export const backY = (count = STAND_COUNT) => {
  const { pad, label } = PLAN;
  const t = tileSize(count);
  return pad + sideCountOf(count) * (t + label) + 6;
};

/** Altura total da planta. */
export const planHeight = (count = STAND_COUNT) => backY(count) + tileSize(count) + PLAN.label + PLAN.pad - 4;

/** Área do palco e da plateia: à direita da lateral, acima do fundo. */
export function hallArea(count = STAND_COUNT) {
  const { width, pad } = PLAN;
  const x = pad + tileSize(count) + 18;
  return { x, y: pad, w: width - pad - x, h: backY(count) - 12 - pad };
}

export function standLayout(count = STAND_COUNT): StandBox[] {
  const { pad, gap, label } = PLAN;
  const t = tileSize(count);
  const y = backY(count);
  const boxes: StandBox[] = [];
  for (let i = 0; i < sideCountOf(count); i++) boxes.push({ n: i + 1, side: 'left', x: pad, y: pad + i * (t + label), w: t, h: t });
  for (let k = 0; k < backCountOf(count); k++) boxes.push({ n: SIDE_COUNT + k + 1, side: 'back', x: pad + k * (t + gap), y, w: t, h: t });
  return boxes;
}

/** Startup de cada stand ocupado. */
export function standOccupants(startups: Startup[]): Map<number, Startup> {
  const m = new Map<number, Startup>();
  for (const s of startups) if (s.stand != null) m.set(s.stand, s);
  return m;
}
