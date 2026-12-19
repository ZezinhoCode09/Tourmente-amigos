// Torneio Carmesim: regras, dados e simulação (sem gráficos).
// Roda igual no anfitrião e nos clientes: só usa + - * / e sqrt dentro da simulação.
(function (root) {
const DT = 0.05;
const ACTIVE_CAP = 70;
const MAX_T = 75;
const BONUS_T = 40;
const PCOL = ['#e03131', '#1c7ed6', '#2f9e44', '#f08c00', '#9c36b5', '#1098ad', '#e64980', '#a5a5a5'];
const PCN = ['Vermelho', 'Azul', 'Verde', 'Laranja', 'Roxo', 'Ciano', 'Rosa', 'Cinza'];
const BOTN = ['Aldric', 'Brana', 'Corvo', 'Dagna', 'Ewan', 'Fenna', 'Gorm', 'Hilda'];

const FACTIONS = {
  ferro: { n: 'Legião de Ferro', d: 'Infantaria disciplinada, curandeiras e balistas de longo alcance.', squads: [
    { k: 'lanc', n: 'Lanceiros', cost: 30, count: 6, u: { hp: 140, dmg: 11, as: 1.1, range: .8, speed: 3, shape: 'inf', size: 1 } },
    { k: 'best', n: 'Besteiros', cost: 40, count: 5, u: { hp: 70, dmg: 15, as: 1.5, range: 9, speed: 2.8, shape: 'archer', size: 1, proj: 1 } },
    { k: 'cour', n: 'Couraçados', cost: 90, count: 3, u: { hp: 650, dmg: 30, as: 1.5, range: 1, speed: 3.8, shape: 'beast', size: 1.25 } },
    { k: 'cler', n: 'Clérigas', cost: 60, count: 3, u: { hp: 70, dmg: 6, as: 1.5, range: 6, speed: 2.6, shape: 'caster', size: 1, proj: 1, heal: [26, 2, 8] } },
    { k: 'bali', n: 'Balistas', cost: 120, count: 1, u: { hp: 320, dmg: 75, as: 3.5, range: 18, speed: 2, shape: 'siege', size: 1, proj: 1, splash: [2.6, .75] } },
  ], upg: [
    { k: 'f1', n: 'Escudos de Torre', cost: 300, d: 'Corpo a corpo +30% vida', a: s => { if (s.range < 2) s.hp *= 1.3; } },
    { k: 'f2', n: 'Gatilho Rápido', cost: 350, d: 'À distância ataca 30% mais rápido', a: s => { if (s.range >= 2) s.as /= 1.3; } },
    { k: 'f3', n: 'Fé Inabalável', cost: 300, d: 'Curas valem 1,65x', a: s => { if (s.heal) s.heal = [s.heal[0] * 1.65, s.heal[1], s.heal[2]]; } },
  ] },
  cinza: { n: 'Clã Cinzento', d: 'Hordas baratas, brutamontes que esmagam em área e tambores de guerra.', squads: [
    { k: 'saq', n: 'Saqueadores', cost: 30, count: 8, u: { hp: 85, dmg: 10, as: 1, range: .8, speed: 3.4, shape: 'inf', size: 1 } },
    { k: 'mach', n: 'Lança-machados', cost: 45, count: 5, u: { hp: 95, dmg: 19, as: 1.9, range: 7.5, speed: 3, shape: 'archer', size: 1, proj: 1 } },
    { k: 'brut', n: 'Brutamontes', cost: 110, count: 2, u: { hp: 1050, dmg: 45, as: 1.8, range: 1.2, speed: 2.6, shape: 'giant', size: 1.6, splash: [1.8, .5] } },
    { k: 'tamb', n: 'Xamãs do Tambor', cost: 70, count: 2, u: { hp: 90, dmg: 8, as: 1.6, range: 6, speed: 2.6, shape: 'caster', size: 1, proj: 1, aura: { as: .15 } } },
    { k: 'lobo', n: 'Lobeiros', cost: 80, count: 4, u: { hp: 280, dmg: 22, as: 1.2, range: .9, speed: 5, shape: 'beast', size: 1.15, crit: [.15, 2] } },
  ], upg: [
    { k: 'c1', n: 'Fúria de Sangue', cost: 400, d: 'Todo o exército +12% dano', a: s => { s.dmg *= 1.12; } },
    { k: 'c2', n: 'Couro Grosso', cost: 300, d: 'Corpo a corpo +25% vida', a: s => { if (s.range < 2) s.hp *= 1.25; } },
    { k: 'c3', n: 'Machados Serrilhados', cost: 300, d: 'À distância: 12% de crítico ×2,5', a: s => { if (s.range >= 2 && !s.crit) s.crit = [.12, 2.5]; } },
  ] },
  palida: { n: 'Corte Pálida', d: 'Mortos famintos que roubam vida, golens enormes e espectros esquivos.', squads: [
    { k: 'carn', n: 'Carniçais', cost: 25, count: 8, u: { hp: 70, dmg: 9, as: .9, range: .8, speed: 3.6, shape: 'inf', size: .95, lifesteal: .22 } },
    { k: 'osso', n: 'Arqueiros Ossudos', cost: 35, count: 6, u: { hp: 55, dmg: 12, as: 1.5, range: 8, speed: 2.8, shape: 'archer', size: 1, proj: 1 } },
    { k: 'golem', n: 'Golem de Carne', cost: 120, count: 1, u: { hp: 1950, dmg: 50, as: 2, range: 1.4, speed: 2.2, shape: 'giant', size: 2, splash: [2, .4] } },
    { k: 'necr', n: 'Necrólogos', cost: 70, count: 2, u: { hp: 80, dmg: 12, as: 1.8, range: 7, speed: 2.6, shape: 'caster', size: 1, proj: 1, aura: { dmg: .12 } } },
    { k: 'espe', n: 'Espectros', cost: 90, count: 3, u: { hp: 230, dmg: 20, as: 1.3, range: 2.5, speed: 4.2, shape: 'flyer', size: 1, evade: .32, fly: 1 } },
  ], upg: [
    { k: 'p1', n: 'Fome Eterna', cost: 350, d: 'Corpo a corpo rouba +12% de vida', a: s => { if (s.range < 2) s.lifesteal = (s.lifesteal || 0) + .12; } },
    { k: 'p2', n: 'Ossos Endurecidos', cost: 400, d: 'Todo o exército +18% vida', a: s => { s.hp *= 1.18; } },
    { k: 'p3', n: 'Flechas Pútridas', cost: 300, d: 'Arqueiros causam dano em área', a: s => { if (s.shape === 'archer' && !s.splash) s.splash = [1.5, .5]; } },
  ] },
  verde: { n: 'Círculo Verde', d: 'Lâminas que ricocheteiam, guardiões com espinhos e druidas que curam.', squads: [
    { k: 'caca', n: 'Caçadoras', cost: 45, count: 4, u: { hp: 150, dmg: 14, as: 1.4, range: 4.5, speed: 3.8, shape: 'inf', size: 1, proj: 1, bounce: [2, .7] } },
    { k: 'dria', n: 'Dríades', cost: 40, count: 4, u: { hp: 80, dmg: 12, as: 1.3, range: 8, speed: 3.2, shape: 'archer', size: 1, proj: 1 } },
    { k: 'guar', n: 'Guardiões de Casca', cost: 100, count: 2, u: { hp: 1000, dmg: 28, as: 1.6, range: 1.2, speed: 2.4, shape: 'giant', size: 1.6, thorns: .25 } },
    { k: 'drui', n: 'Druidas', cost: 65, count: 3, u: { hp: 90, dmg: 7, as: 1.5, range: 6, speed: 2.6, shape: 'caster', size: 1, proj: 1, heal: [26, 2.2, 8] } },
    { k: 'mari', n: 'Mariposas Gigantes', cost: 110, count: 2, u: { hp: 420, dmg: 26, as: 1.6, range: 6, speed: 4, shape: 'flyer', size: 1.3, proj: 1, bounce: [3, .75], fly: 1 } },
  ], upg: [
    { k: 'v1', n: 'Seiva Viva', cost: 300, d: 'Todo o exército +15% vida', a: s => { s.hp *= 1.15; } },
    { k: 'v2', n: 'Pontaria Silvestre', cost: 400, d: 'À distância +2 alcance e +15% dano', a: s => { if (s.range >= 2) { s.range += 2; s.dmg *= 1.15; } } },
    { k: 'v3', n: 'Espinhos Maiores', cost: 250, d: 'Corpo a corpo reflete +20% do dano', a: s => { if (s.range < 2) s.thorns = (s.thorns || 0) + .2; } },
  ] },
};
const UPG = {};
for (const f of Object.values(FACTIONS)) for (const u of f.upg) UPG[u.k] = u;

// Campeões do torneio final, comprados com Sangue.
const CHAMPS = [
  // genéricos: qualquer facção compra
  { k: 'merc', n: 'Mercenários', cost: 120, count: 4, u: { hp: 380, dmg: 20, as: 1.1, range: .9, speed: 3.4, shape: 'inf', size: 1.1 } },
  { k: 'cacr', n: 'Caçadores de Recompensa', cost: 150, count: 3, u: { hp: 200, dmg: 22, as: 1.4, range: 10, speed: 3, shape: 'archer', size: 1.05, proj: 1, crit: [.1, 2] } },
  // Legião de Ferro
  { k: 'pala', fac: 'ferro', n: 'Paladino Grão-Mestre', cost: 275, count: 1, u: { hp: 1500, dmg: 30, as: 1.2, range: 1, speed: 3.2, shape: 'inf', size: 1.5, armor: .1, heal: [60, 1.6, 7] } },
  { k: 'cata', fac: 'ferro', n: 'Catapulta Rubra', cost: 400, count: 1, u: { hp: 320, dmg: 115, as: 4, range: 22, speed: 1.6, shape: 'siege', size: 1.3, proj: 1, splash: [3.5, .7] } },
  { k: 'grif', fac: 'ferro', n: 'Grifos Reais', cost: 500, count: 2, u: { hp: 1400, dmg: 55, as: 1.2, range: 1.2, speed: 5, shape: 'flyer', size: 1.6, fly: 1, crit: [.2, 2] } },
  { k: 'colo', fac: 'ferro', n: 'Colosso de Aço', cost: 700, count: 1, u: { hp: 7200, dmg: 45, as: 1, range: 1.4, speed: 1.8, shape: 'siege', size: 2.4, armor: .15 } },
  // Clã Cinzento
  { k: 'xama', fac: 'cinza', n: 'Grande Xamã', cost: 300, count: 1, u: { hp: 450, dmg: 20, as: 1.6, range: 7, speed: 2.6, shape: 'caster', size: 1.3, proj: 1, bounce: [4, .75], aura: { as: .15 } } },
  { k: 'chef', fac: 'cinza', n: 'Chefe de Guerra', cost: 625, count: 1, u: { hp: 1100, dmg: 55, as: 1.4, range: 1.2, speed: 3.6, shape: 'giant', size: 1.7, splash: [2, .6], aura: { dmg: .1 } } },
  { k: 'serp', fac: 'cinza', n: 'Serpe do Deserto', cost: 950, count: 1, u: { hp: 2000, dmg: 80, as: 1.8, range: 4, speed: 4, shape: 'flyer', size: 2.2, proj: 1, bounce: [5, .8], fly: 1 } },
  { k: 'tita', fac: 'cinza', n: 'Titã', cost: 1125, count: 1, u: { hp: 3800, dmg: 90, as: 1.4, range: 1.6, speed: 2.4, shape: 'giant', size: 2.6, splash: [2.2, .6] } },
  // Corte Pálida
  { k: 'ritu', fac: 'palida', n: 'Ritualista', cost: 200, count: 1, u: { hp: 350, dmg: 14, as: 1.5, range: 6, speed: 2.6, shape: 'caster', size: 1.3, proj: 1, aura: { as: .18 } } },
  { k: 'lich', fac: 'palida', n: 'Lich Ancestral', cost: 400, count: 1, u: { hp: 550, dmg: 55, as: 2, range: 9, speed: 2.4, shape: 'caster', size: 1.4, proj: 1, splash: [2.5, .6], aura: { dmg: .12 } } },
  { k: 'abom', fac: 'palida', n: 'Abominação', cost: 575, count: 1, u: { hp: 3200, dmg: 55, as: 1.6, range: 1.4, speed: 2.4, shape: 'giant', size: 2.2, splash: [1.8, .4], lifesteal: .2 } },
  { k: 'drag', fac: 'palida', n: 'Dragão de Ossos', cost: 775, count: 1, u: { hp: 2500, dmg: 85, as: 2, range: 6, speed: 3.6, shape: 'flyer', size: 2.3, proj: 1, splash: [3, .6], fly: 1 } },
  // Círculo Verde
  { k: 'fada', fac: 'verde', n: 'Rainha das Fadas', cost: 350, count: 1, u: { hp: 650, dmg: 24, as: 1.3, range: 6, speed: 4, shape: 'flyer', size: 1.2, proj: 1, fly: 1, evade: .25, heal: [60, 1.2, 9] } },
  { k: 'cent', fac: 'verde', n: 'Centauras Arqueiras', cost: 525, count: 2, u: { hp: 600, dmg: 32, as: 1.3, range: 10, speed: 4.5, shape: 'beast', size: 1.3, proj: 1, bounce: [2, .7] } },
  { k: 'urso', fac: 'verde', n: 'Urso Guardião', cost: 650, count: 1, u: { hp: 3000, dmg: 60, as: 1.3, range: 1.2, speed: 3.8, shape: 'beast', size: 2, crit: [.2, 2], thorns: .15 } },
  { k: 'anci', fac: 'verde', n: 'Ancião da Floresta', cost: 1300, count: 1, u: { hp: 4400, dmg: 70, as: 1.6, range: 1.6, speed: 2, shape: 'giant', size: 2.6, splash: [2.2, .5], thorns: .3, heal: [80, 2, 8] } },
];
// campeões que um jogador pode comprar: os genéricos e os da própria facção
const champsFor = fac => CHAMPS.filter(c => !c.fac || c.fac === fac);
const CHAMP = {}; for (const c of CHAMPS) CHAMP[c.k] = c;

const PEASANTS = [
  { n: 'Camponês', v: 5, u: { hp: 60, dmg: 5, as: 1.2, range: .8, speed: 3, shape: 'peasant', size: .85 } },
  { n: 'Camponês Blindado', v: 10, u: { hp: 180, dmg: 7, as: 1.2, range: .8, speed: 2.8, shape: 'peasant', size: .95 } },
  { n: 'Camponês Possuído', v: 25, u: { hp: 400, dmg: 14, as: 1.1, range: .9, speed: 3.2, shape: 'peasant', size: 1.15 } },
];

const SCHEDULE = [
  { t: 'vs', r: 1 }, { t: 'vs', r: 2 }, { t: 'bonus', r: 1 }, { t: 'vs', r: 3 }, { t: 'vs', r: 4 }, { t: 'vs', r: 5 },
  { t: 'bonus', r: 2 }, { t: 'vs', r: 6 }, { t: 'vs', r: 7 }, { t: 'final', r: 0 }, { t: 'final', r: 1 }, { t: 'final', r: 2 },
];
const FINAL_N = ['Quartas de final', 'Semifinais', 'Grande final'];
const GOLD = [100, 100, 125, 150, 175, 200, 300];
const EARLY = [350, 250, 150];
function stepLabel(s) {
  if (!s) return '';
  if (s.t === 'vs') return 'Rodada ' + s.r + ' de 7';
  if (s.t === 'bonus') return 'Bônus ' + s.r + ': Massacre de Camponeses';
  return FINAL_N[s.r];
}
function prepTime(step) {
  const s = SCHEDULE[step];
  if (step === 0) return 45;
  if (s.t === 'bonus') return 12;
  if (s.t === 'final') return s.r === 0 ? 80 : 15;
  return 30;
}

// Arenas: 8 plataformas em anel e o coliseu central (índice 8).
const RING = 125;
const PLATS = [];
for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; PLATS.push({ x: Math.round(Math.sin(a) * RING), z: Math.round(-Math.cos(a) * RING), hx: 30, hz: 18 }); }
PLATS.push({ x: 0, z: 0, hx: 36, hz: 22 });
// Área de construção: cada tropa comprada ocupa 1 quadrado. Coluna 0 é a frente (mais perto do inimigo).
const GRID = { cols: 8, rows: 12, cell: 3, front: 3 };
function cellLocal(c) { const col = c % GRID.cols, row = Math.floor(c / GRID.cols); return { d: GRID.front + col * GRID.cell + GRID.cell / 2, z: (row - (GRID.rows - 1) / 2) * GRID.cell, col, row }; }
const NCELLS = GRID.cols * GRID.rows;

// Heróis: qualquer herói com qualquer facção.
const HEROES = {
  miguel: { n: 'Miguel Jackinho Travesso', sp: 'Travadinha', area: 5, d: 'Você escolhe uma área de 5×5 quadrados: um gritinho trava os inimigos ali por 2s e depois eles atacam 25% mais devagar por mais 2s.' },
  igor: { n: 'I.G.O.R', full: 'Issac Gamote Otavius Roka', sp: 'Trambicagem', area: 0, d: 'Vale para o mapa todo. Tira 1 de 4 cartas: tropa básica extra; +12% de ataque ou vida por 6s; rouba 10% do ouro do inimigo (mín. 15); ou rouba 3% do Sangue dele depois da luta (mín. 30, máx. 150).' },
  axe: { n: 'Axé Rosa', sp: 'Welcome to the web world', area: 4, d: 'Você escolhe uma área de 4×4 quadrados: durante 5s caem 2 códigos por inimigo ali (mín. 10, máx. 24), 8 de dano cada (12 depois da 5ª rodada).' },
};
// Herói não luta: fica na beira da arena e solta o poder 1 vez por luta.
const SQ = 3; // tamanho de um quadrado em metros (igual à grade de construção)
function areaCenter(h, x, z, plat) {
  const n = HEROES[h].area; if (!n) return [0, 0];
  const half = n * SQ / 2;
  let cx = n % 2 ? (Math.floor(x / SQ) + .5) * SQ : Math.round(x / SQ) * SQ;
  let cz = n % 2 ? (Math.floor(z / SQ) + .5) * SQ : Math.round(z / SQ) * SQ;
  cx = Math.max(-plat.hx + half, Math.min(plat.hx - half, cx)); cz = Math.max(-plat.hz + half, Math.min(plat.hz - half, cz));
  return [cx, cz];
}

function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function finish(s) { s.r = .45 * s.size; s.mel = s.range < 2; s.mass = s.size * s.size; return s; }
// Monta o exército: herói e campeões primeiro, depois cada quadrado da frente para trás.
// Cada unidade sai com posição d (distância do centro, para o lado do dono) e z.
function lay(n, cd, cz, size) {
  const k = Math.ceil(Math.sqrt(n)), nr = Math.ceil(n / k), sp = Math.max(Math.min(GRID.cell / k, 1.2), size * .95), out = [];
  for (let i = 0; i < n; i++) { const r = Math.floor(i / k), c = i % k, nc = Math.min(k, n - r * k); out.push([cd + (r - (nr - 1) / 2) * sp, cz + (c - (nc - 1) / 2) * sp]); }
  return out;
}
function squadStats(sq, upg) { const s = Object.assign({}, sq.u, { name: sq.n }); for (const k of upg || []) if (UPG[k]) UPG[k].a(s); return finish(s); }
function buildArmy(d) {
  const f = FACTIONS[d.faction], out = [];
  const front = GRID.front - 1.5, back = GRID.front + GRID.cols * GRID.cell + 1.5;
  const cs = {};
  const champStats = k => cs[k] || (cs[k] = finish(Object.assign({}, CHAMP[k].u, { name: CHAMP[k].n, champ: 1 })));
  // campeões posicionados na grade entram primeiro (sempre em campo)
  for (const c of Object.keys(d.cells || {}).map(Number).sort((a, b) => (a % GRID.cols) - (b % GRID.cols) || a - b)) {
    const v = d.cells[c]; if (typeof v !== 'string' || v.slice(0, 2) !== 'c:' || !CHAMP[v.slice(2)]) continue;
    const C0 = CHAMP[v.slice(2)], s = champStats(C0.k), L = cellLocal(c);
    for (const [dd, zz] of lay(C0.count, L.d, L.z, s.size)) out.push({ s, value: C0.cost / 4, d: dd, z: zz });
  }
  // campeões sem quadrado (versões antigas): frente ou trás
  let zi = 0;
  for (const c of CHAMPS) {
    const placed = Object.values(d.cells || {}).filter(v => v === 'c:' + c.k).length;
    const n = Math.max(0, (d.champs && d.champs[c.k] || 0) - placed) * c.count; if (!n) continue;
    const s = champStats(c.k);
    for (let i = 0; i < n; i++) { zi++; out.push({ s, value: c.cost / 4, d: s.range >= 2 ? back : front, z: (zi % 2 ? 1 : -1) * Math.ceil(zi / 2) * 3 }); }
  }
  const cells = Object.keys(d.cells || {}).map(Number).sort((a, b) => (a % GRID.cols) - (b % GRID.cols) || a - b);
  const st = {};
  for (const c of cells) {
    const sq = f.squads.find(q => q.k === d.cells[c]); if (!sq) continue;
    const s = st[sq.k] || (st[sq.k] = squadStats(sq, d.upg));
    const L = cellLocal(c);
    for (const [dd, zz] of lay(sq.count, L.d, L.z, s.size)) out.push({ s, value: sq.cost / sq.count, d: dd, z: zz });
  }
  const b0 = f.squads[0];
  return { list: out, basic: { s: squadStats(b0, d.upg), value: b0.cost / b0.count, n: b0.count } };
}
function cat(s) { return s.mel ? 0 : (s.range >= 12 ? 2 : 1); }

class Arena {
  constructor(def, rng) {
    this.pi = def.plat; this.plat = PLATS[def.plat]; this.rng = rng;
    this.units = []; this.projs = []; this.ev = []; this.t = 0; this.done = false; this.winner = -1;
    this.fury = 1; this.kills = {}; this.peas = !!def.peasants; this.final = !!def.final; this.late = !!def.late; this.wave = 0; this.spawnT = 1.5; this.nid = 0; this.ndead = 0;
    this.sides = def.sides.map((d, i) => ({ pid: d ? d.pid : -1, reserve: [], alive: 0, aAS: 0, aDM: 0, sign: i ? 1 : -1 }));
    this.codes = []; this.steals = [];
    def.sides.forEach((d, i) => {
      if (!d) return;
      const A = buildArmy(d), S = this.sides[i];
      S.basic = A.basic; S.buffAtk = 0; S.web = 0; S.stole = false; S.hero = d.hero; S.used = false; S.auto = !!d.auto; S.autoT = 3 + rng() * 6; S.src = { pid: d.pid, side: i, dead: true, s: {} };
      S.reserve = A.list.slice(ACTIVE_CAP).reverse();
      for (const t of A.list.slice(0, ACTIVE_CAP)) this.add(t, i, S.sign * Math.min(this.plat.hx - .6, t.d), Math.max(-this.plat.hz + .6, Math.min(this.plat.hz - .6, t.z)));
    });
  }
  add(t, si, x, z) {
    const S = this.sides[si];
    const u = { id: this.nid++, s: t.s, value: t.value, pid: S.pid, side: si, x, z, px: x, pz: z, hp: t.s.hp, max: t.s.hp,
      cd: this.rng() * t.s.as, hcd: 1, rt: 0, scd: 3, stun: 0, shield: 0, shT: 0, tgt: null, fx: -S.sign, fz: 0, flash: 0, atk: 0, dead: false, born: this.t };
    this.units.push(u); S.alive++; return u;
  }
  reinforce(si) {
    const S = this.sides[si]; const t = S.reserve.pop(); if (!t) return;
    this.add(t, si, S.sign * (this.plat.hx - 1), (this.rng() * 2 - 1) * (this.plat.hz - 2));
  }
  remaining(si) { let v = 0; for (const u of this.units) if (!u.dead && u.side === si) v += u.value; for (const t of this.sides[si].reserve) v += t.value; return v; }
  nearest(u) {
    let best = null, bd = 1e18;
    for (const e of this.units) {
      if (e.dead || e.side === u.side) continue;
      const dx = e.x - u.x, dz = e.z - u.z, d = dx * dx + dz * dz;
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }
  dmg(t, d, src) {
    if (t.dead) return;
    if (t.s.armor) d *= 1 - t.s.armor;
    if (t.shield > 0) { const a = Math.min(t.shield, d); t.shield -= a; d -= a; }
    t.hp -= d; t.flash = .12;
    if (t.hp <= 0) this.kill(t, src);
  }
  kill(t, src) {
    t.dead = true; this.ndead++;
    const S = this.sides[t.side]; S.alive--;
    this.ev.push({ k: 'die', x: t.x, z: t.z, sz: t.s.size });
    if (src && src.pid >= 0 && src.side !== t.side) this.kills[src.pid] = (this.kills[src.pid] || 0) + t.value;
    this.reinforce(t.side);
  }
  hit(u, t, mult, primary) {
    if (t.dead) return;
    if (t.s.evade && this.rng() < t.s.evade) return;
    const S = this.sides[u.side]; const s = u.s;
    let d = s.dmg * mult * (1 + S.aDM) * this.fury * (S.buffAtk > 0 ? 1.12 : 1);
    if (s.crit && this.rng() < s.crit[0]) d *= s.crit[1];
    const tx = t.x, tz = t.z;
    this.dmg(t, d, u);
    if (s.lifesteal && !u.dead) u.hp = Math.min(u.max, u.hp + d * s.lifesteal);
    if (t.s.thorns && s.mel && !u.dead) this.dmg(u, d * t.s.thorns, t);
    if (!primary) return;
    if (s.splash) {
      const r2 = s.splash[0] * s.splash[0];
      for (const e of this.units) {
        if (e === t || e.dead || e.side === u.side) continue;
        const dx = e.x - tx, dz = e.z - tz; if (dx * dx + dz * dz <= r2) this.dmg(e, d * s.splash[1], u);
      }
    }
    if (s.bounce) {
      let cur = t, m = d, hitIds = [t.id];
      for (let b = 0; b < s.bounce[0]; b++) {
        let best = null, bd = 36;
        for (const e of this.units) {
          if (e.dead || e.side === u.side || hitIds.indexOf(e.id) >= 0) continue;
          const dx = e.x - cur.x, dz = e.z - cur.z, dd = dx * dx + dz * dz; if (dd < bd) { bd = dd; best = e; }
        }
        if (!best) break;
        m *= s.bounce[1]; hitIds.push(best.id);
        this.ev.push({ k: 'zap', x0: cur.x, z0: cur.z, x1: best.x, z1: best.z, fly: best.s.fly });
        this.dmg(best, m, u); cur = best;
      }
    }
  }
  step(dt) {
    if (this.done) return;
    this.t += dt;
    // Fúria: depois de 35s o dano cresce 8% por segundo e curas caem pela metade, para nenhuma luta travar.
    this.fury = this.t > 35 ? 1 + (this.t - 35) * .08 : 1;
    for (const S of this.sides) { S.aAS = 0; S.aDM = 0; if (S.buffAtk > 0) S.buffAtk -= dt; }
    this.webStep(dt);
    for (let i = 0; i < this.sides.length; i++) { const S = this.sides[i]; if (S.auto && !S.used && this.t >= S.autoT) this.autoCast(i); }
    for (const u of this.units) {
      if (u.dead || !u.s.aura) continue;
      const S = this.sides[u.side];
      if (u.s.aura.as) S.aAS = Math.min(.5, S.aAS + u.s.aura.as);
      if (u.s.aura.dmg) S.aDM = Math.min(.5, S.aDM + u.s.aura.dmg);
    }
    const us = this.units;
    for (let i = 0; i < us.length; i++) {
      const u = us[i]; if (u.dead) continue;
      const s = u.s;
      u.px = u.x; u.pz = u.z; u.flash -= dt; u.atk -= dt;
      if (u.shT > 0) { u.shT -= dt; if (u.shT <= 0) u.shield = 0; }
      if (u.stun > 0) { u.stun -= dt; continue; }
      if (u.slow > 0) { u.slow -= dt; u.cd -= dt * .75; } else u.cd -= dt;
      if (s.heal) {
        u.hcd -= dt;
        if (u.hcd <= 0) {
          let best = null, br = .97; const r2 = s.heal[2] * s.heal[2];
          for (const e of us) {
            if (e.dead || e.side !== u.side) continue;
            const q = e.hp / e.max; if (q >= br) continue;
            const dx = e.x - u.x, dz = e.z - u.z; if (dx * dx + dz * dz > r2) continue;
            br = q; best = e;
          }
          if (best) { best.hp = Math.min(best.max, best.hp + s.heal[0] * (this.t > 35 ? .5 : 1)); u.hcd = s.heal[1]; this.ev.push({ k: 'heal', x: best.x, z: best.z }); }
          else u.hcd = .3;
        }
      }
      u.rt -= dt;
      if (!u.tgt || u.tgt.dead || u.rt <= 0) { u.tgt = this.nearest(u); u.rt = .5; }
      const t = u.tgt; if (!t) continue;
      const dx = t.x - u.x, dz = t.z - u.z, d = Math.sqrt(dx * dx + dz * dz) || .001;
      const reach = s.range + s.r + t.s.r;
      u.fx = dx / d; u.fz = dz / d;
      if (d <= reach) {
        if (u.cd <= 0) {
          u.cd = s.as / (1 + this.sides[u.side].aAS); u.atk = .25;
          if (s.proj) this.projs.push({ x0: u.x, z0: u.z, src: u, tgt: t, t: 0, T: Math.max(.12, d / 24), y0: s.fly ? 2.4 : 1, big: s.splash ? 1 : 0 });
          else this.hit(u, t, 1, true);
        }
      } else {
        const st = Math.min(s.speed * dt, d - reach + .05);
        u.x += u.fx * st; u.z += u.fz * st;
      }
    }
    // separação: ninguém fica em cima de ninguém
    const hx = this.plat.hx - .5, hz = this.plat.hz - .5;
    for (let i = 0; i < us.length; i++) {
      const a = us[i]; if (a.dead) continue;
      for (let j = i + 1; j < us.length; j++) {
        const b = us[j]; if (b.dead || (a.s.fly | 0) !== (b.s.fly | 0)) continue;
        const rr = a.s.r + b.s.r; let dx = b.x - a.x; if (dx > rr || dx < -rr) continue;
        let dz = b.z - a.z; if (dz > rr || dz < -rr) continue;
        let d2 = dx * dx + dz * dz; if (d2 >= rr * rr) continue;
        if (d2 < 1e-6) { dx = (i & 1) ? .01 : -.01; dz = .005; d2 = dx * dx + dz * dz; }
        const d = Math.sqrt(d2), ov = rr - d, wa = b.s.mass / (a.s.mass + b.s.mass);
        a.x -= dx / d * ov * wa; a.z -= dz / d * ov * wa;
        b.x += dx / d * ov * (1 - wa); b.z += dz / d * ov * (1 - wa);
      }
    }
    for (const u of us) {
      if (u.dead) continue;
      if (u.x > hx) u.x = hx; else if (u.x < -hx) u.x = -hx;
      if (u.z > hz) u.z = hz; else if (u.z < -hz) u.z = -hz;
    }
    // projéteis
    for (let i = this.projs.length - 1; i >= 0; i--) {
      const p = this.projs[i]; p.t += dt;
      if (p.t >= p.T) { if (!p.tgt.dead) this.hit(p.src, p.tgt, 1, true); this.projs.splice(i, 1); }
    }
    if (this.peas) this.peasants(dt);
    if (this.ndead > 40) { this.units = this.units.filter(u => !u.dead); this.ndead = 0; }
    // fim da luta
    const S0 = this.sides[0], S1 = this.sides[1];
    const a0 = S0.alive + S0.reserve.length, a1 = S1.alive + S1.reserve.length;
    if (this.peas) {
      if (a0 === 0 || this.t >= BONUS_T) this.done = true;
    } else if (a0 === 0 || a1 === 0) {
      this.done = true; this.winner = a0 > 0 ? 0 : (a1 > 0 ? 1 : -1);
    } else if (this.t >= (this.final ? 90 : MAX_T)) {
      this.done = true; const r0 = this.remaining(0), r1 = this.remaining(1);
      this.winner = r0 > r1 ? 0 : (r1 > r0 ? 1 : -1);
    }
    if (this.done) { this.projs.length = 0; this.codes.length = 0; }
  }
  // Robôs: miram onde há mais inimigos juntos.
  autoCast(si) {
    const es = this.units.filter(e => !e.dead && e.side !== si); if (!es.length) return;
    let best = es[0], bn = -1;
    for (const a of es) { let n = 0; for (const b of es) { const dx = a.x - b.x, dz = a.z - b.z; if (dx * dx + dz * dz < 36) n++; } if (n > bn) { bn = n; best = a; } }
    this.cast(si, best.x, best.z);
  }
  inArea(si, cx, cz, half) { return this.units.filter(e => !e.dead && e.side !== si && Math.abs(e.x - cx) <= half && Math.abs(e.z - cz) <= half); }
  cast(si, x, z) {
    const S = this.sides[si]; if (!S || S.used || !HEROES[S.hero] || this.done) return false;
    S.used = true;
    const h = S.hero, O = this.sides[1 - si], H = HEROES[h];
    const [cx, cz] = areaCenter(h, x, z, this.plat), half = H.area * SQ / 2;
    if (h === 'miguel') {
      for (const e of this.inArea(si, cx, cz, half)) { e.stun = Math.max(e.stun, 2); e.slow = 4; }
      this.ev.push({ k: 'spell', h, x: cx, z: cz, half, pid: S.pid, side: si });
    } else if (h === 'igor') {
      let card = Math.floor(this.rng() * 4), txt = '';
      if (card >= 2 && (O.pid < 0 || S.stole)) card = 1;
      let ax = S.sign * (this.plat.hx * .5), az = 0, n = 0;
      for (const a of this.units) if (!a.dead && a.side === si) { if (!n) { ax = 0; az = 0; } ax += a.x; az += a.z; n++; }
      if (n) { ax /= n; az /= n; }
      if (card === 0) {
        const B = S.basic;
        for (let i = 0; i < B.n; i++) this.add({ s: B.s, value: B.value }, si, ax + (this.rng() * 2 - 1) * 2, az + (this.rng() * 2 - 1) * 2);
        txt = '+' + B.n + ' ' + B.s.name;
      } else if (card === 1) {
        if (this.rng() < .5) { S.buffAtk = 6; txt = '+12% ataque'; }
        else { for (const a of this.units) if (!a.dead && a.side === si) { a.shield = a.max * .12; a.shT = 6; } txt = '+12% vida'; }
      } else {
        const kind = card === 2 ? 'gold' : 'blood'; S.stole = true;
        this.steals.push({ from: O.pid, to: S.pid, kind }); txt = kind === 'gold' ? 'Roubou ouro!' : 'Roubou sangue!';
      }
      this.ev.push({ k: 'spell', h, x: ax, z: az, card, txt, pid: S.pid, side: si });
    } else if (h === 'axe') {
      const n = this.inArea(si, cx, cz, half).length;
      S.web = 5; S.wx = cx; S.wz = cz; S.whalf = half; S.wleft = Math.min(24, Math.max(10, n * 2)); S.wdmg = this.late ? 12 : 8; S.wacc = 0;
      this.ev.push({ k: 'spell', h, x: cx, z: cz, half, pid: S.pid, side: si });
    }
    return true;
  }
  // Chuva de código: os códigos caem em quadrados sorteados da área 4×4 e acertam todo inimigo daquele quadrado.
  webStep(dt) {
    this.sides.forEach((S, si) => {
      if (!(S.web > 0)) return;
      const rate = S.wleft / S.web; S.web -= dt; S.wacc += rate * dt;
      while (S.wacc >= 1 && S.wleft > 0) {
        S.wacc -= 1; S.wleft--;
        const n = Math.round(S.whalf * 2 / SQ), ci = Math.floor(this.rng() * n), cj = Math.floor(this.rng() * n);
        const qx = S.wx - S.whalf + (ci + .5) * SQ, qz = S.wz - S.whalf + (cj + .5) * SQ;
        this.codes.push({ x: qx + (this.rng() - .5) * 2, z: qz + (this.rng() - .5) * 2, qx, qz, t: .5, src: S.src, side: si, d: S.wdmg });
      }
    });
    for (let i = this.codes.length - 1; i >= 0; i--) {
      const c = this.codes[i]; c.t -= dt; if (c.t > 0) continue;
      this.codes.splice(i, 1);
      for (const e of this.units) if (!e.dead && e.side !== c.side && Math.abs(e.x - c.qx) <= SQ / 2 && Math.abs(e.z - c.qz) <= SQ / 2) this.dmg(e, c.d, c.src);
    }
  }
  peasants(dt) {
    this.spawnT -= dt; if (this.spawnT > 0) return;
    this.wave++; this.spawnT = 2.5;
    const S = this.sides[1]; if (S.alive > 80) return;
    const n = 5 + this.wave;
    for (let i = 0; i < n; i++) {
      const roll = this.rng() * this.wave;
      const k = roll > 9 ? 2 : (roll > 4 ? 1 : 0);
      const P = PEASANTS[k];
      if (!P.s) P.s = finish(Object.assign({ name: P.n }, P.u));
      this.add({ s: P.s, value: P.v }, 1, this.plat.hx - 1 - this.rng() * 3, (this.rng() * 2 - 1) * (this.plat.hz - 1));
    }
  }
}

class Battle {
  constructor(spec) {
    this.spec = spec; const rng = mulberry(spec.seed);
    this.arenas = spec.arenas.map(a => new Arena(a, rng));
    this.done = false; this.t = 0; this.tick = 0; this.pending = [];
  }
  // Poder pedido por um jogador: entra na simulação num tick combinado, igual em todos os computadores.
  queueCast(c) { this.pending.push(c); }
  step(dt) {
    if (this.done) return;
    this.tick++;
    for (let i = this.pending.length - 1; i >= 0; i--) { const c = this.pending[i]; if (c.tick <= this.tick) { this.pending.splice(i, 1); const A = this.arenas[c.a]; if (A) A.cast(c.side, c.x, c.z); } }
    this.t += dt; let all = true;
    for (const a of this.arenas) { a.step(dt); if (!a.done) all = false; }
    this.done = all;
  }
}

// ---------------- Partida (só roda no anfitrião) ----------------
function armyPts(p) { const f = FACTIONS[p.faction]; let v = 0; if (!f) return 0; for (const sq of f.squads) v += (p.squads[sq.k] || 0) * sq.cost; return v; }
function desc(p) { return { pid: p.pid, faction: p.faction, hero: p.hero, squads: Object.assign({}, p.squads), cells: Object.assign({}, p.cells), upg: p.upg.slice(), champs: Object.assign({}, p.champs) }; }
// Primeiro quadrado livre que combina com a tropa: corpo a corpo na frente, distância no meio, cerco atrás.
function autoCell(p, sq) {
  const pref = sq.u.range < 2 ? 0 : (sq.u.range >= 12 ? 6 : 3), order = [];
  for (let k = 0; k < GRID.cols; k++) { const c1 = pref + k, c2 = pref - k; if (c1 < GRID.cols) order.push(c1); if (k && c2 >= 0) order.push(c2); }
  const rows = []; for (let k = 0; k < GRID.rows; k++) rows.push(k); rows.sort((a, b) => Math.abs(a - 5.5) - Math.abs(b - 5.5) || a - b);
  for (const col of order) for (const row of rows) { const c = row * GRID.cols + col; if (p.cells[c] === undefined) return c; }
  return -1;
}

class Game {
  constructor(opts) {
    this.emit = opts.emit || (() => {});
    this.rand = opts.rand || Math.random;
    this.slots = Array(8).fill(null);
    this.phase = 'lobby'; this.step = -1; this.deadline = 0; this.speed = opts.speed || 1; this.donation = opts.donation !== false;
    this.mu = []; this.battle = null; this.champion = -1; this.dirty = true; this.lastEmit = 0; this.br = null;
  }
  newPlayer(pid, name, faction, bot) {
    return { pid, name: String(name || PCN[pid]).slice(0, 16), color: PCOL[pid], faction: faction || 'rand', bot: !!bot, gold: 0, blood: 0, bloodTotal: 0,
      squads: {}, cells: {}, hero: 'rand', upg: [], champs: {}, gain: 0, kills: 0, elim: false, place: 0, ready: false, hist: [], wins: 0 };
  }
  addHuman(name, faction) {
    if (this.phase !== 'lobby') return -1;
    const pid = this.slots.indexOf(null); if (pid < 0) return -1;
    this.slots[pid] = this.newPlayer(pid, name, faction, false); this.dirty = true; return pid;
  }
  leave(pid) {
    const p = this.slots[pid]; if (!p) return;
    if (this.phase === 'lobby') this.slots[pid] = null;
    else { p.bot = true; p.name = p.name + ' (bot)'; this.log([{ p: pid }, ' saiu; um bot assumiu o exército.']); this.botThink(p); }
    this.dirty = true;
  }
  get players() { return this.slots.filter(Boolean); }
  log(m) { this.emit({ t: 'log', m }); }
  start(now) {
    const keys = Object.keys(FACTIONS);
    for (let i = 0; i < 8; i++) if (!this.slots[i]) this.slots[i] = this.newPlayer(i, 'Bot ' + BOTN[i], 'rand', true);
    for (const p of this.slots) if (!FACTIONS[p.faction]) p.faction = keys[Math.floor(this.rand() * keys.length)];
    const hk = Object.keys(HEROES);
    for (const p of this.slots) if (!HEROES[p.hero]) p.hero = hk[Math.floor(this.rand() * hk.length)];
    this.log(['O Torneio Carmesim começou! Nas 7 rodadas você ganha ', { c: 'Sangue' }, '. Gaste no fim com campeões para o torneio final.']);
    this.nextStep(now);
  }
  roundRobin(r) {
    const a = []; for (let i = 0; i < 7; i++) a.push((i + r) % 7);
    return [[7, a[0]], [a[1], a[6]], [a[2], a[5]], [a[3], a[4]]];
  }
  nextStep(now) {
    this.step++; this.battle = null;
    if (this.step >= SCHEDULE.length) return this.end(now);
    const s = SCHEDULE[this.step];
    for (const p of this.slots) { p.ready = false; p.hist = []; p.gain = 0; p.kills = 0; }
    if (s.t === 'vs') {
      const g = GOLD[s.r - 1];
      for (const p of this.slots) p.gold += g;
      this.mu = this.roundRobin(s.r - 1).map((pr, i) => ({ plat: i * 2, p: pr }));
      this.log(['Prepare-se para a ', { c: stepLabel(s) }, '. Você recebeu ' + g + ' de ouro.']);
    } else if (s.t === 'bonus') {
      this.mu = this.slots.map((p, i) => ({ plat: i, p: [i] }));
      this.log([{ c: 'Rodada bônus!' }, ' Seu exército enfrenta ondas de camponeses por 40s. Cada abate vale Sangue.']);
    } else {
      if (s.r === 0) {
        const order = this.slots.slice().sort((a, b) => b.bloodTotal - a.bloodTotal || a.pid - b.pid).map(p => p.pid);
        this.br = { seeds: order, rounds: [[[order[0], order[7]], [order[3], order[4]], [order[1], order[6]], [order[2], order[5]]]] };
        this.log([{ c: 'Torneio final!' }, ' Gaste seu Sangue em campeões. Chaveamento pela pontuação: 1º contra 8º, 2º contra 7º...']);
      }
      const pairs = this.br.rounds[s.r];
      const plats = s.r === 0 ? [0, 2, 4, 6] : (s.r === 1 ? [2, 6] : [8]);
      this.mu = pairs.map((pr, i) => ({ plat: plats[i], p: pr }));
      if (s.r > 0) this.log(['Prepare-se: ', { c: FINAL_N[s.r] }, '!']);
    }
    this.phase = 'prep';
    this.deadline = now + prepTime(this.step) * 1000 / Math.max(1, this.speed * .75) + 5000;
    for (const p of this.slots) if (p.bot && !p.elim) this.botThink(p);
    this.dirty = true;
  }
  finalOpen() { const s = SCHEDULE[this.step]; return !!s && s.t === 'final'; }
  apply(pid, a) {
    const p = this.slots[pid]; if (!p || !a || typeof a.type !== 'string') return;
    if (this.phase === 'lobby') {
      if (a.type === 'faction' && (FACTIONS[a.f] || a.f === 'rand')) p.faction = a.f;
      if (a.type === 'hero' && (HEROES[a.h] || a.h === 'rand')) p.hero = a.h;
      if (a.type === 'name' && typeof a.n === 'string') p.name = a.n.slice(0, 16) || p.name;
      this.dirty = true; return;
    }
    if (a.type === 'cast' && this.phase === 'battle' && this.battle) {
      const B = this.battle;
      B.arenas.forEach((A, ai) => A.sides.forEach((S, si) => {
        if (S.pid !== pid || S.used || A.done || B.pending.some(c => c.a === ai && c.side === si)) return;
        const c = { tick: B.tick + 3, a: ai, side: si, x: +a.x || 0, z: +a.z || 0 };
        B.queueCast(c); this.emit({ t: 'cast', c });
      }));
      return;
    }
    if (this.phase !== 'prep' || p.elim) return;
    const f = FACTIONS[p.faction];
    if (a.type === 'buy') {
      const sq = f.squads.find(q => q.k === a.k);
      let c = Number.isInteger(a.c) && a.c >= 0 && a.c < NCELLS && p.cells[a.c] === undefined ? a.c : -1;
      if (sq && c < 0) c = autoCell(p, sq);
      if (sq && c >= 0 && p.gold >= sq.cost) { p.gold -= sq.cost; p.squads[sq.k] = (p.squads[sq.k] || 0) + 1; p.cells[c] = sq.k; p.hist.push(['buy', sq.k, sq.cost, c]); }
    } else if (a.type === 'move') {
      const fr = a.from, to = a.to;
      if (Number.isInteger(fr) && Number.isInteger(to) && fr >= 0 && to >= 0 && fr < NCELLS && to < NCELLS && p.cells[fr] !== undefined && fr !== to) {
        const tmp = p.cells[to]; p.cells[to] = p.cells[fr]; if (tmp === undefined) delete p.cells[fr]; else p.cells[fr] = tmp;
        for (const h of p.hist) if (h[0] === 'buy' || h[0] === 'champ') { if (h[3] === fr) h[3] = to; else if (h[3] === to) h[3] = fr; }
      }
    } else if (a.type === 'upg') {
      const u = f.upg.find(q => q.k === a.k);
      if (u && p.upg.indexOf(u.k) < 0 && p.blood >= u.cost) { p.blood -= u.cost; p.upg.push(u.k); p.hist.push(['upg', u.k, u.cost]); }
    } else if (a.type === 'champ') {
      const ch = CHAMP[a.k];
      let c = Number.isInteger(a.c) && a.c >= 0 && a.c < NCELLS && p.cells[a.c] === undefined ? a.c : -1;
      if (ch && c < 0) c = autoCell(p, ch);
      if (ch && (!ch.fac || ch.fac === p.faction) && c >= 0 && this.finalOpen() && p.blood >= ch.cost) { p.blood -= ch.cost; p.champs[ch.k] = (p.champs[ch.k] || 0) + 1; p.cells[c] = 'c:' + ch.k; p.hist.push(['champ', ch.k, ch.cost, c]); }
    } else if (a.type === 'undo') {
      const h = p.hist.pop();
      if (h) {
        if (h[0] === 'buy') { p.gold += h[2]; p.squads[h[1]]--; if (!p.squads[h[1]]) delete p.squads[h[1]]; if (p.cells[h[3]] === h[1]) delete p.cells[h[3]]; else { const c = Object.keys(p.cells).find(k => p.cells[k] === h[1]); if (c !== undefined) delete p.cells[c]; } }
        if (h[0] === 'upg') { p.blood += h[2]; p.upg.splice(p.upg.indexOf(h[1]), 1); }
        if (h[0] === 'champ') { p.blood += h[2]; p.champs[h[1]]--; if (!p.champs[h[1]]) delete p.champs[h[1]]; const v = 'c:' + h[1]; if (p.cells[h[3]] === v) delete p.cells[h[3]]; else { const c = Object.keys(p.cells).find(k => p.cells[k] === v); if (c !== undefined) delete p.cells[c]; } }
      }
    } else if (a.type === 'ready') p.ready = !p.ready;
    this.dirty = true;
  }
  botThink(p) {
    const f = FACTIONS[p.faction], R = this.rand, fin = this.finalOpen();
    for (const u of f.upg.slice().sort(() => R() - .5)) {
      if (p.upg.indexOf(u.k) >= 0) continue;
      if (p.blood >= u.cost + (fin ? 0 : 400) && R() < .55) { p.blood -= u.cost; p.upg.push(u.k); }
    }
    if (fin) {
      for (let g = 0; g < 30; g++) {
        const aff = champsFor(p.faction).filter(c => c.cost <= p.blood); if (!aff.length) break;
        let tot = 0; for (const x of aff) tot += x.cost; let r = R() * tot, c = aff[aff.length - 1]; for (const x of aff) { r -= x.cost; if (r <= 0) { c = x; break; } }
        const cell = autoCell(p, c); if (cell < 0) break;
        p.blood -= c.cost; p.champs[c.k] = (p.champs[c.k] || 0) + 1; p.cells[cell] = 'c:' + c.k;
      }
    }
    for (let g = 0; g < 60; g++) {
      const aff = f.squads.filter(q => q.cost <= p.gold); if (!aff.length) break;
      let best = null, bw = -1;
      for (const q of aff) { const w = R() * 3 / (1 + (p.squads[q.k] || 0) * q.cost / 100); if (w > bw) { bw = w; best = q; } }
      const c = autoCell(p, best); if (c < 0) break;
      p.gold -= best.cost; p.squads[best.k] = (p.squads[best.k] || 0) + 1; p.cells[c] = best.k;
    }
    p.ready = true;
  }
  startBattle(now) {
    const s = SCHEDULE[this.step];
    const dd = pid => Object.assign(desc(this.slots[pid]), { auto: this.slots[pid].bot });
    const arenas = this.mu.map(m => ({ plat: m.plat, peasants: s.t === 'bonus', final: s.t === 'final', late: this.step > 5, sides: s.t === 'bonus' ? [dd(m.p[0]), null] : m.p.map(dd) }));
    const spec = { seed: Math.floor(this.rand() * 2147483647), kind: s.t, speed: this.speed, arenas };
    this.battle = new Battle(spec); this.bLast = now; this.bAcc = 0;
    this.phase = 'battle'; this.dirty = true;
    this.emit({ t: 'battle', spec });
    this.log([{ c: 'LUTEM!' }]);
  }
  finishBattle(now) {
    const s = SCHEDULE[this.step], B = this.battle;
    for (const a of B.arenas) for (const k in a.kills) this.slots[k].kills += Math.round(a.kills[k]);
    const steal = kind => { for (const a of B.arenas) for (const st of a.steals) {
      if (st.kind !== kind) continue;
      const fr = this.slots[st.from], to = this.slots[st.to]; if (!fr || !to) continue;
      const amt = Math.min(fr[kind], kind === 'gold' ? Math.max(15, Math.round(fr.gold * .1)) : Math.min(150, Math.max(30, Math.round(fr.blood * .03)))); if (amt <= 0) continue;
      fr[st.kind] -= amt; to[st.kind] += amt;
      if (st.kind === 'blood') { fr.bloodTotal -= amt; to.bloodTotal += amt; }
      this.log([{ p: to.pid }, ' tirou a carta do roubo e levou ' + amt + (st.kind === 'gold' ? ' de ouro' : ' de Sangue') + ' de ', { p: fr.pid }, '!']);
    } };
    steal('gold');
    if (s.t === 'vs') {
      for (const a of B.arenas) {
        const [p0, p1] = [this.slots[a.sides[0].pid], this.slots[a.sides[1].pid]];
        for (const p of [p0, p1]) p.gain = armyPts(p) + p.kills;
        if (a.winner >= 0) {
          const w = a.winner ? p1 : p0, l = a.winner ? p0 : p1;
          const bonus = Math.round(a.remaining(a.winner)) + (s.r <= 3 ? EARLY[s.r - 1] : 0);
          w.gain += bonus; w.wins++;
          this.log([{ p: w.pid }, ' venceu ', { p: l.pid }, ' e levou +' + bonus + ' de Sangue de bônus.']);
        } else this.log([{ p: p0.pid }, ' e ', { p: p1.pid }, ' empataram.']);
      }
      for (const p of this.slots) { p.blood += p.gain; p.bloodTotal += p.gain; }
      if (this.donation) {
        const avg = this.slots.reduce((t, p) => t + p.bloodTotal, 0) / 8;
        for (const p of this.slots) if (p.bloodTotal < avg * .88) { const d = Math.round((avg - p.bloodTotal) * .22); p.blood += d; p.bloodTotal += d; p.gain += d; }
      }
    } else if (s.t === 'bonus') {
      let best = null;
      for (const p of this.slots) { p.gain = p.kills; p.blood += p.gain; p.bloodTotal += p.gain; if (!best || p.gain > best.gain) best = p; }
      this.log(['Bônus encerrado. Maior massacre: ', { p: best.pid }, ' com +' + best.gain + ' de Sangue.']);
    } else {
      const winners = [];
      B.arenas.forEach((a, i) => {
        const pr = this.mu[i].p; let wi = a.winner;
        if (wi < 0) wi = this.br.seeds.indexOf(pr[0]) < this.br.seeds.indexOf(pr[1]) ? 0 : 1;
        const w = this.slots[pr[wi]], l = this.slots[pr[1 - wi]];
        l.elim = true; l.place = s.r === 0 ? 5 : (s.r === 1 ? 3 : 2); winners.push(w.pid);
        this.log([{ p: w.pid }, ' eliminou ', { p: l.pid }, '!']);
      });
      if (s.r < 2) { const nx = []; for (let i = 0; i < winners.length; i += 2) nx.push([winners[i], winners[i + 1]]); this.br.rounds.push(nx); }
      else { this.champion = winners[0]; this.slots[winners[0]].place = 1; }
    }
    steal('blood');
    this.phase = 'results'; this.deadline = now + 5000 / Math.max(1, this.speed * .75); this.dirty = true;
    this.emit({ t: 'bend' });
  }
  end(now) {
    this.phase = 'end'; this.dirty = true; this.mu = [];
    if (this.champion >= 0) this.log([{ p: this.champion }, ' é o ', { c: 'Campeão do Torneio Carmesim' }, '!']);
  }
  update(now) {
    if (this.phase === 'prep') {
      const humans = this.slots.filter(p => !p.bot && !p.elim);
      const allReady = humans.length > 0 && humans.every(p => p.ready);
      if (allReady && this.deadline - now > 3000) { this.deadline = now + 3000; this.dirty = true; }
      if (now >= this.deadline) this.startBattle(now);
    } else if (this.phase === 'battle') {
      this.bAcc += Math.min(30, (now - this.bLast) / 1000) * this.speed; this.bLast = now;
      let n = 0; while (this.bAcc >= DT && n < 600 && !this.battle.done) { this.battle.step(DT); this.bAcc -= DT; n++; }
      if (this.battle.done) this.finishBattle(now);
    } else if (this.phase === 'results') {
      if (now >= this.deadline) this.nextStep(now);
    }
    if (this.dirty && now - this.lastEmit > 120) { this.dirty = false; this.lastEmit = now; this.emit({ t: 'state', s: this.pub(now) }); }
  }
  pub(now) {
    return { phase: this.phase, step: this.step, left: Math.max(0, this.deadline - now), speed: this.speed, champion: this.champion, donation: this.donation, mu: this.mu,
      players: this.slots.map(p => p && ({ pid: p.pid, name: p.name, color: p.color, faction: p.faction, bot: p.bot, gold: p.gold, blood: p.blood, bloodTotal: p.bloodTotal,
        squads: p.squads, cells: p.cells, hero: p.hero, upg: p.upg, champs: p.champs, gain: p.gain, kills: p.kills, elim: p.elim, place: p.place, ready: p.ready, wins: p.wins, army: armyPts(p), canUndo: p.hist.length > 0 })) };
  }
}

root.Core = { prepTime, GOLD, EARLY, PEASANTS, ACTIVE_CAP, MAX_T, BONUS_T, DT, SQ, areaCenter, RING, GRID, NCELLS, HEROES, cellLocal, autoCell, PCOL, PCN, FACTIONS, UPG, CHAMPS, CHAMP, champsFor, SCHEDULE, PLATS, stepLabel, Battle, Arena, Game, buildArmy, armyPts, desc, mulberry };
})(typeof window !== 'undefined' ? window : globalThis);
