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

/** Medidas da planta, em unidades do viewBox do SVG. */
export const PLAN = { width: 340, pad: 10, gap: 6, sideW: 118, sideH: 56, backH: 74 };

const backCountOf = (count: number) => Math.max(0, count - SIDE_COUNT);
const sideCountOf = (count: number) => Math.min(SIDE_COUNT, count);
/** Topo da fileira do fundo. */
export const backY = (count = STAND_COUNT) => {
  const { pad, gap, sideH } = PLAN;
  const side = sideCountOf(count);
  return pad + side * sideH + side * gap;
};

/** Altura total da planta. */
export const planHeight = (count = STAND_COUNT) => backY(count) + PLAN.backH + PLAN.pad;

/** Área do palco e da plateia: à direita da lateral, acima do fundo. */
export function hallArea(count = STAND_COUNT) {
  const { width, pad, gap, sideW } = PLAN;
  const x = pad + sideW + gap * 2;
  return { x, y: pad, w: width - pad - x, h: backY(count) - gap * 2 - pad };
}

export function standLayout(count = STAND_COUNT): StandBox[] {
  const { width, pad, gap, sideW, sideH, backH } = PLAN;
  const side = sideCountOf(count);
  const back = backCountOf(count);
  const backW = back ? (width - 2 * pad - (back - 1) * gap) / back : 0;
  const y = backY(count);
  const boxes: StandBox[] = [];
  for (let i = 0; i < side; i++) boxes.push({ n: i + 1, side: 'left', x: pad, y: pad + i * (sideH + gap), w: sideW, h: sideH });
  for (let k = 0; k < back; k++) boxes.push({ n: side + k + 1, side: 'back', x: pad + k * (backW + gap), y, w: backW, h: backH });
  return boxes;
}

/** Startup de cada stand ocupado. */
export function standOccupants(startups: Startup[]): Map<number, Startup> {
  const m = new Map<number, Startup>();
  for (const s of startups) if (s.stand != null) m.set(s.stand, s);
  return m;
}
