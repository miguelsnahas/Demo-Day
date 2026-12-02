import { describe, expect, it } from 'vitest';
import { parseAttendees, toCsv } from './csv';
import { buildLineup, pitchIndex, shortName } from './lineup';
import { aggregate, connectionRows } from './results';
import { PLAN, hallArea, planHeight, standLayout, standOccupants } from './stands';
import { instagramLabel, normalizeUrl, siteLabel } from './links';
import { SEED_CATEGORIES, SEED_STARTUPS } from './api/seed';
import type { Rating } from './api/types';

describe('parseAttendees', () => {
  it('lê CSV com cabeçalho em qualquer ordem', () => {
    const r = parseAttendees('Nome;E-mail;Empresa\nAna Lima;ANA@Fundo.com ;Fundo X\n"Silva, Bruno";bruno@x.com.br;');
    expect(r.rows).toEqual([
      { email: 'ana@fundo.com', name: 'Ana Lima', company: 'Fundo X' },
      { email: 'bruno@x.com.br', name: 'Silva, Bruno', company: null },
    ]);
  });

  it('aceita lista crua de e-mails, ignora repetidos e aponta inválidos', () => {
    const r = parseAttendees('a@x.com\nb@y.com\nA@x.com\nnão é email\n\n');
    expect(r.rows.map((x) => x.email)).toEqual(['a@x.com', 'b@y.com']);
    expect(r.duplicates).toBe(1);
    expect(r.invalid).toEqual(['não é email']);
  });

  it('lê colagem do Excel (TAB) sem cabeçalho', () => {
    const r = parseAttendees('c@z.com\tCarla\tZ Corp');
    expect(r.rows).toEqual([{ email: 'c@z.com', name: 'Carla', company: 'Z Corp' }]);
  });
});

describe('buildLineup', () => {
  it('numera os pitchs em sequência entre blocos', () => {
    const blocks = buildLineup(SEED_CATEGORIES, SEED_STARTUPS);
    expect(blocks.map((b) => b.category.name)).toEqual(['Investment Round', 'Showcase']);
    expect(blocks.map((b) => b.info)).toEqual(['Pitchs 01–08', 'Pitchs 09–20']);
    expect(pitchIndex(blocks)).toMatchObject({ 'rodo-s': { num: '01' }, centra: { num: '04' }, dressy: { num: '08' }, groselia: { num: '09' }, 'auro-financas': { num: '20' } });
    expect(blocks.flatMap((b) => b.slots).every((s) => s.startup)).toBe(true);
  });

  it('alonga o bloco quando uma startup passa do número de posições', () => {
    const blocks = buildLineup([{ id: 'a', name: 'A', position: 1, slots: 1 }], [{ ...SEED_STARTUPS[0], category_id: 'a', position: 3 }]);
    expect(blocks[0].slots).toHaveLength(3);
  });
});

describe('aggregate', () => {
  const r = (attendee_id: string, startup_id: string, score: number | null, interests: Rating['interests'] = []): Rating => ({
    attendee_id, startup_id, score, interests, created_at: '2026-10-30T10:00:00Z', updated_at: '2026-10-30T10:0' + attendee_id.length + ':00Z',
  });
  const ratings = [r('a', 'dressy', 5, ['invest']), r('bb', 'dressy', 4), r('ccc', 'dressy', null, ['news', 'invest'])];

  it('calcula média só com quem deu nota e conta interesses', () => {
    const g = aggregate(SEED_STARTUPS, ratings).find((x) => x.startup.id === 'dressy')!;
    expect(g.avg).toBe(4.5);
    expect(g.votes).toBe(2);
    expect(g.responses).toBe(3);
    expect(g.dist).toEqual([0, 0, 0, 1, 1]);
    expect(g.interests.invest).toBe(2);
    expect(g.connections).toBe(2);
  });

  it('lista conexões só de quem marcou interesse, mais recentes primeiro', () => {
    const rows = connectionRows(ratings, [], SEED_STARTUPS);
    expect(rows.map((x) => x.rating.attendee_id)).toEqual(['ccc', 'a']);
  });
});

it('toCsv escapa separador e aspas', () => {
  expect(toCsv(['a', 'b'], [['x;y', 'diz "oi"']])).toBe('﻿a;b\r\n"x;y";"diz ""oi"""');
});

describe('standLayout', () => {
  const boxes = standLayout();

  it('distribui 12 stands em L: 5 na lateral esquerda e 7 no fundo', () => {
    expect(boxes).toHaveLength(12);
    expect(boxes.map((b) => b.side)).toEqual([...Array(5).fill('left'), ...Array(7).fill('back')]);
  });

  it('numera do palco para o fundo na lateral e da esquerda para a direita no fundo', () => {
    const left = boxes.filter((b) => b.side === 'left');
    const back = boxes.filter((b) => b.side === 'back');
    expect(left.map((b) => b.y)).toEqual([...left.map((b) => b.y)].sort((a, b) => a - b));
    expect(back.map((b) => b.x)).toEqual([...back.map((b) => b.x)].sort((a, b) => a - b));
    // o fundo fica abaixo de toda a lateral, e o palco/plateia não invade nenhum stand
    expect(Math.min(...back.map((b) => b.y))).toBeGreaterThan(Math.max(...left.map((b) => b.y + b.h)));
    const hall = hallArea();
    for (const b of boxes) expect(hall.x >= b.x + b.w || hall.y + hall.h <= b.y).toBe(true);
  });

  it('cabe na planta e nenhum stand encosta em outro', () => {
    for (const b of boxes) {
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(b.y).toBeGreaterThanOrEqual(0);
      expect(b.x + b.w).toBeLessThanOrEqual(PLAN.width);
      expect(b.y + b.h).toBeLessThanOrEqual(planHeight());
    }
    for (const a of boxes)
      for (const b of boxes)
        if (a !== b) expect(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y).toBe(true);
  });

  it('mapeia cada stand ocupado para a sua startup', () => {
    const m = standOccupants(SEED_STARTUPS.map((s) => ({ ...s, stand: s.id === 'drafted' ? 3 : null })));
    expect(m.get(3)?.name).toBe('Drafted');
    expect(m.size).toBe(1);
  });
});

it('shortName usa primeiro nome e último sobrenome', () => {
  expect(shortName('Gabriela Mascarenhas Robatine Vital')).toBe('Gabriela Vital');
  expect(shortName('João Manoel Ammar de Carvalho')).toBe('João Carvalho');
  expect(shortName('Izabela Varotti')).toBe('Izabela Varotti');
  expect(shortName('  Italo  ')).toBe('Italo');
});

describe('links', () => {
  it('completa site e Instagram digitados sem endereço', () => {
    expect(normalizeUrl('usesenia.com')).toBe('https://usesenia.com');
    expect(normalizeUrl('https://dressy.app.br')).toBe('https://dressy.app.br');
    expect(normalizeUrl('@drafted.ag', true)).toBe('https://www.instagram.com/drafted.ag/');
    expect(normalizeUrl('instagram.com/lits.social', true)).toBe('https://instagram.com/lits.social');
    expect(normalizeUrl('  ')).toBeNull();
  });

  it('mostra domínio e @perfil', () => {
    expect(siteLabel('https://www.centra.ia.br')).toBe('centra.ia.br');
    expect(instagramLabel('https://www.instagram.com/heyvitra?igsi=MXA0&utm_source=qr')).toBe('@heyvitra');
    expect(instagramLabel('https://www.instagram.com/try.dressy/')).toBe('@try.dressy');
  });
});

describe('toggleInvestor', () => {
  it('soma opções de investidor e deixa "Não" / "Tenho interesse" exclusivas', async () => {
    const { toggleInvestor } = await import('./api/types');
    expect(toggleInvestor(['angel'], 'funds')).toEqual(['angel', 'funds']);
    expect(toggleInvestor(['angel', 'funds'], 'angel')).toEqual(['funds']);
    expect(toggleInvestor(['angel', 'vc'], 'no')).toEqual(['no']);
    expect(toggleInvestor(['no'], 'interested')).toEqual(['interested']);
    expect(toggleInvestor(['interested'], 'vc')).toEqual(['vc']);
  });
});
it('fmtAvg mostra a média com duas casas', async () => { const { fmtAvg } = await import('./results'); expect(fmtAvg(4.5)).toBe('4,50'); expect(fmtAvg(3.666)).toBe('3,67'); expect(fmtAvg(null)).toBe('—'); });

it('fetchAll lê todas as páginas, além do limite de 1.000 linhas do Supabase', async () => {
  const { fetchAll } = await import('./api/supabaseApi');
  const rows = Array.from({ length: 2318 }, (_, i) => i);
  const calls: [number, number][] = [];
  const got = await fetchAll<number>(async (from, to) => {
    calls.push([from, to]);
    return { data: rows.slice(from, Math.min(to + 1, from + 1000)), error: null };
  });
  expect(got).toHaveLength(2318);
  expect(got[2317]).toBe(2317);
  expect(calls).toEqual([[0, 999], [1000, 1999], [2000, 2999]]);
});
