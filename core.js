// Torneio Carmesim: regras, dados e simulação (sem gráficos).
// Roda igual no anfitrião e nos clientes: só usa + - * / e sqrt dentro da simulação.
(function (root) {
const DT = 0.05;
const ACTIVE_CAP = 140;
const MAX_T = 75;
const BONUS_T = 40;
const PCOL = ['#e03131', '#1c7ed6', '#2f9e44', '#f08c00', '#9c36b5', '#1098ad', '#e64980', '#a5a5a5'];
const PCN = ['Vermelho', 'Azul', 'Verde', 'Laranja', 'Roxo', 'Ciano', 'Rosa', 'Cinza'];
const BOTN = ['Aldric', 'Brana', 'Corvo', 'Dagna', 'Ewan', 'Fenna', 'Gorm', 'Hilda'];

// ======================= CONFIGURAÇÃO DE BALANCEAMENTO =======================
// Tudo o que foi pensado para ser ajustado fica aqui. Os textos da tela leem estes números.
const ECON = {
  winBonus: [120, 90, 60, 0, 0, 0, 0],     // Sangue fixo do vencedor nas rodadas 1 a 7
  surv: { rate: .5, cap: .3 },             // sobreviventes viram 50% do valor, até 30% do exército
  comp: { elig: .88, rate: .4, cap: .25 }, // compensação: abaixo de 88% da mediana, 40% da diferença, até 25% da mediana dos ganhos
  sell: .75,                               // reembolso da venda
  pts: { win: 3, draw: 1, loss: 0 },       // classificação
  botKeep: 400,                            // Sangue que os robôs guardam ao comprar melhorias antes do torneio final
};
const AI = {
  on: true,          // false = todo mundo ataca o mais próximo (como na 0.10)
  flank: 7,          // segundos que uma unidade móvel insiste em dar a volta
  kite: 1.2,         // segundos de recuo que cada atirador tem na luta inteira
  clus: .2,          // metros de preferência da artilharia por inimigo a mais no alvo
  hunt: { ass: 9, cav: 6 }, // metros de preferência de infiltradores e cavalaria pela retaguarda
  gform: 3,          // metros de preferência dos tanques por quem ameaça a retaguarda
  gfrac: 3,          // 1 em cada 3 tropas de defesa vira guarda na ordem Proteger retaguarda
  gpref: 4,          // metros de preferência por quem ameaça a retaguarda nessa ordem
  guard: 5,          // segundos que a guarda da retaguarda segura a posição
  chase: 5,          // segundos sem acertar ninguém antes de trocar para o alvo mais próximo
  idle: 3,           // segundos parada antes de ignorar a formação
  gap: { arq: .5, sup: 2.5, cur: 2, art: 5 }, // metros atrás da linha de frente
};
// Modificadores de arena: r = alcance à distância, h = cura, w = largura, s = velocidade, f = segundo em que a Fúria começa
const MODS = {
  trad: { n: 'Arena tradicional', d: 'Nenhuma alteração.' },
  nevoa: { n: 'Névoa de Guerra', d: 'Tropas à distância com 15% menos alcance.', r: .85 },
  eclipse: { n: 'Eclipse Carmesim', d: 'Curas 25% mais fracas.', h: .75 },
  estreita: { n: 'Arena Estreita', d: 'Arena 20% mais estreita nas laterais.', w: .8 },
  ventos: { n: 'Ventos da Guerra', d: 'Todos andam 15% mais rápido.', s: 1.15 },
  furia: { n: 'Fúria Antecipada', d: 'A Fúria começa aos 25 segundos.', f: 25 },
  cerco: { n: 'Cerco Prolongado', d: 'A Fúria começa só aos 45 segundos.', f: 45 },
};
const MOD_ROUNDS = [3, 5];
const FURY_T = 35;
// Ordens militares: só mudam o comportamento, nunca os números das tropas
const ORDERS = {
  agr: { n: 'Avanço agressivo', d: 'Todos avançam sem esperar. Tropas rápidas tentam dar a volta pelos lados.' },
  form: { n: 'Manter formação', d: 'O exército anda junto, com a linha de frente protegendo quem ataca de longe.' },
  prot: { n: 'Proteger retaguarda', d: 'Tropas de defesa ficam perto de arqueiros, curandeiros e artilharia para barrar invasores.' },
};
const ROLE_N = { tan: 'Tanque', inf: 'Infantaria', cav: 'Cavalaria', ass: 'Infiltrador', arq: 'Atirador', cur: 'Curandeiro', sup: 'Suporte', art: 'Artilharia' };
// [função principal, função secundária]
const ROLES = {
  lanc: ['inf', 'tan'], best: ['arq'], cour: ['tan', 'cav'], cler: ['cur', 'sup'], bali: ['art'],
  saq: ['inf'], mach: ['arq'], brut: ['tan', 'inf'], tamb: ['sup'], lobo: ['cav'],
  carn: ['inf'], osso: ['arq'], golem: ['tan', 'inf'], necr: ['sup', 'arq'], espe: ['ass'],
  caca: ['inf', 'arq'], dria: ['arq'], guar: ['tan'], drui: ['cur', 'sup'], mari: ['arq'],
  merc: ['inf'], cacr: ['arq'], pala: ['tan', 'cur'], cata: ['art'], grif: ['cav'], colo: ['tan'],
  xama: ['sup', 'arq'], chef: ['inf', 'sup'], serp: ['arq'], tita: ['tan', 'inf'], ritu: ['sup'], lich: ['sup', 'art'],
  abom: ['tan', 'inf'], drag: ['arq', 'art'], fada: ['cur', 'sup'], cent: ['arq', 'cav'], urso: ['tan', 'inf'], anci: ['tan', 'cur'],
  sapo: ['inf'], cusp: ['arq'], trai: ['cav', 'ass'], casc: ['tan'], xmar: ['cur', 'sup'],
  cach: ['tan', 'inf'], diab: ['sup', 'arq'], sace: ['cur', 'sup'], naga: ['inf', 'tan'],
};
// Maré Primordial. O documento da facção mede em células: aqui 1 célula = 1,5 m de alcance e raio; o salto anda 1 quadrado da grade (3 m)
const MARE = {
  resist: 3,                                            // segundos sem novo medo, atordoamento do jato ou empurrão depois que o anterior acaba
  leap: { dist: 3, t: .3 },                             // Sapagob: salto único em Avanço agressivo
  piranha: { n: 3, k: 1.35 },                           // 3 da Maré batendo no mesmo alvo: mais dano básico
  cardume: { n: 2, r: 3, k: .73 },                       // 2 aliados da Maré em volta: menos dano básico recebido
  bencao: 1.5,                                          // curas da Maré
};
// Eventos bônus. v = Sangue por abate; as três classes entram com a mesma frequência em todas as hordas
const HORDES = {
  campo: { n: 'Massacre de Camponeses', d: 'Ondas de camponeses por 40 segundos. Cada abate vale Sangue.' },
  mortos: { n: 'Invasão dos Mortos', d: 'Ondas de mortos por 40 segundos: menos vida, mas alguns atiram de longe. Cada abate vale Sangue.', list: [
    { n: 'Carniçais', v: 5, u: { hp: 55, dmg: 6, as: 1.1, range: .8, speed: 3.4, shape: 'inf', size: .85 } },
    { n: 'Arqueiros Ossudos', v: 10, u: { hp: 130, dmg: 8, as: 1.6, range: 6, speed: 2.8, shape: 'archer', size: .95, proj: 1 } },
    { n: 'Golem de Carne', v: 25, u: { hp: 430, dmg: 15, as: 1.5, range: 1.2, speed: 2.8, shape: 'giant', size: 1.3 } },
  ] },
};
// Chefes: números próprios, separados dos campeões. budget = Sangue por tirar 100% da vida; derrotar dá +10%
const BOSS = { n: 'Caçada ao Chefe', d: 'Um chefe gigante por 40 segundos. O Sangue depende de quanta vida você tirar; derrotar dá 10% a mais.', budget: 1600, kill: .1, list: [
  { k: 'tita', n: 'Titã', u: { hp: 21000, dmg: 95, as: 1.3, range: 1.8, speed: 2.4, shape: 'giant', size: 3.6, splash: [3, .6] } },
  { k: 'drag', n: 'Dragão de Ossos', u: { hp: 22500, dmg: 80, as: 1.6, range: 6, speed: 3.2, shape: 'flyer', size: 3.2, proj: 1, splash: [3, .6], fly: 1 } },
  { k: 'anci', n: 'Ancião da Floresta', u: { hp: 22000, dmg: 90, as: 1.5, range: 1.8, speed: 2, shape: 'giant', size: 3.6, splash: [2.8, .5], thorns: .1 } },
] };
const PVE = { bonus1: ['campo', 'mortos'], bonus2: ['campo', 'mortos', 'chefe'] };
// Objetivos secundários: 1 escolha por partida, na preparação da rodada indicada
const OBJ = { round: 4, list: {
  resist: { n: 'Resistência', d: 'Vencer com pelo menos 40% do valor do exército vivo em campo.', v: 40, x: .4 },
  ultima: { n: 'Última resistência', d: 'Perder, mas eliminar pelo menos 40% do exército rival.', v: 40, x: .4 },
  decis: { n: 'Confronto decisivo', d: 'Eliminar 90% do exército rival antes de a Fúria começar.', v: 50, x: .9 },
  mestre: { n: 'Mestre da estratégia', d: 'Vencer sem usar o poder do herói.', v: 50 },
} };
// Mercador errante: proposta em teste, por isso vem desligado. Só aceita Ouro e vale para a luta seguinte
const MERCH = { round: 6, offers: {
  aux: { n: 'Mercenários auxiliares', d: '4 mercenários lutam só na próxima luta.', cost: 40, count: 4, u: { hp: 200, dmg: 14, as: 1.1, range: .9, speed: 3.4, shape: 'inf', size: 1.1 } },
  racao: { n: 'Ração de guerra', d: 'Tropas com +8% de vida na próxima luta.', cost: 45, hp: 1.08 },
  amolar: { n: 'Pedra de amolar', d: 'Tropas com +6% de dano na próxima luta.', cost: 45, dmg: 1.06 },
} };
const EMOTES = { cd: 5, list: { rir: { n: 'Kkkk!', a: 'gata' }, medo: { n: 'Ai, ai, ai...', a: 'cao' }, raiva: { n: 'Grrr!', a: 'pastor' }, fofo: { n: 'Miau?', a: 'gatinho' }, vem: { n: 'Pode vir!', a: 'brut' }, choro: { n: 'Só queria meu milho...', a: 'p0' } } };
// Opções da sala. chaos fica reservado para um modo futuro e ainda não faz nada
const OPTS = { donation: true, mods: true, pve: true, consol: true, obj: true, merch: false, emotes: true, chaos: false };

// Sala: vagas, prontidão e começo da partida. Tempos em milissegundos
const LOBBY = {
  min: 2, max: 8,     // participantes, somando pessoas e robôs
  off: 45000,         // vaga guardada para quem caiu na sala de espera
  load: 25000,        // tempo máximo para todos carregarem
  count: 3000,        // contagem antes de começar (só online)
  grace: 15000,       // tempo para voltar depois de trocar de líder no meio da partida, antes de o robô comprar
  msg: 'As configurações da partida foram alteradas. Confirme novamente que está pronto.',
};
// SHA-256 pequeno: a sala guarda só o resumo da chave de volta de cada jogador, nunca a chave
function sha(txt) {
  const K = [], H = [], fr = x => (x - Math.floor(x)) * 4294967296 | 0; let n = 2;
  while (K.length < 64) { let p = true; for (let i = 2; i * i <= n; i++) if (n % i === 0) { p = false; break; } if (p) { if (H.length < 8) H.push(fr(Math.pow(n, 1 / 2))); K.push(fr(Math.pow(n, 1 / 3))); } n++; }
  const b = Array.from(unescape(encodeURIComponent(txt)), c => c.charCodeAt(0)), L = b.length * 8; b.push(128); while (b.length % 64 !== 56) b.push(0);
  for (let i = 7; i >= 0; i--) b.push(i > 3 ? 0 : L >>> i * 8 & 255);
  const rr = (x, k) => x >>> k | x << 32 - k;
  for (let o = 0; o < b.length; o += 64) {
    const w = []; for (let i = 0; i < 64; i++) { if (i < 16) w[i] = b[o + i * 4] << 24 | b[o + i * 4 + 1] << 16 | b[o + i * 4 + 2] << 8 | b[o + i * 4 + 3]; else { const x = w[i - 15], y = w[i - 2]; w[i] = w[i - 16] + (rr(x, 7) ^ rr(x, 18) ^ x >>> 3) + w[i - 7] + (rr(y, 17) ^ rr(y, 19) ^ y >>> 10) | 0; } }
    let [a, B, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) { const t = h + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + (e & f ^ ~e & g) + K[i] + w[i] | 0, u = (rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + (a & B ^ a & c ^ B & c) | 0; h = g; g = f; f = e; e = d + t | 0; d = c; c = B; B = a; a = t + u | 0; }
    [a, B, c, d, e, f, g, h].forEach((v, i) => H[i] = H[i] + v | 0);
  }
  return H.map(v => (v >>> 0).toString(16).padStart(8, '0')).join('');
}
const lock = tok => tok ? sha('carmesim:' + String(tok).slice(0, 64)) : '';
// Quem assume se o líder sair: a pessoa conectada que entrou primeiro na sala. Todos os computadores chegam à mesma ordem
const heirs = (players, leader) => players.filter(p => p && !p.bot && !p.off && !p.away && !p.gone && p.pid !== leader).sort((a, b) => a.jo - b.jo).map(p => p.pid);

// ---------------- Magias (estrutura pronta, nenhuma magia no jogo ainda) ----------------
// defSpell({ id, n, cost, when: 'battle', target: 'area'|'mapa', area (quadrados), dur (s), max (usos por luta), heroes, can(game, p), start(arena, lado, x, z), tick(arena, efeito, dt), end(arena, efeito), fx })
// start/tick/end rodam igual em todos os computadores: usar só arena.rng() para sorteio. O anfitrião valida custo, limite e condições em Game.useSpell.
const SPELLS = {};
function defSpell(d) {
  if (!d || !d.id || !(d.cost >= 0) || !d.n) throw new Error('Magia incompleta');
  SPELLS[d.id] = Object.assign({ when: 'battle', target: 'area', area: 3, dur: 0, max: 1 }, d); return SPELLS[d.id];
}
// =============================================================================

const FACTIONS = {
  ferro: { n: 'Legião de Ferro', d: 'Infantaria disciplinada, curandeiras e balistas de longo alcance.', squads: [
    { k: 'lanc', n: 'Lanceiros', cost: 30, count: 6, u: { hp: 128, dmg: 11, as: 1.1, range: .8, speed: 3, shape: 'inf', size: 1 } },
    { k: 'best', n: 'Besteiros', cost: 40, count: 5, u: { hp: 70, dmg: 15, as: 1.5, range: 9, speed: 2.8, shape: 'archer', size: 1, proj: 1 } },
    { k: 'cour', n: 'Couraçados', cost: 90, count: 3, u: { hp: 650, dmg: 30, as: 1.5, range: 1, speed: 3.8, shape: 'beast', size: 1.25 } },
    { k: 'cler', n: 'Clérigas', cost: 60, count: 3, u: { hp: 70, dmg: 6, as: 1.5, range: 6, speed: 2.6, shape: 'caster', size: 1, proj: 1, heal: [30, 2, 8] } },
    { k: 'bali', n: 'Balistas', cost: 120, count: 1, u: { hp: 320, dmg: 80, as: 3.5, range: 18, speed: 2, shape: 'siege', size: 1, proj: 1, splash: [2.6, .75] } },
  ], upg: [
    { k: 'f1', n: 'Escudos de Torre', cost: 300, d: 'Corpo a corpo +45% vida', a: s => { if (s.range < 2) s.hp *= 1.45; } },
    { k: 'f2', n: 'Gatilho Rápido', cost: 350, d: 'À distância ataca 40% mais rápido', a: s => { if (s.range >= 2) s.as /= 1.4; } },
    { k: 'f3', n: 'Fé Inabalável', cost: 300, d: 'Curas valem 2x', a: s => { if (s.heal) s.heal = [s.heal[0] * 2, s.heal[1], s.heal[2]]; } },
  ] },
  cinza: { n: 'Clã Cinzento', d: 'Hordas baratas, brutamontes que esmagam em área e tambores de guerra.', squads: [
    { k: 'saq', n: 'Saqueadores', cost: 30, count: 8, u: { hp: 85, dmg: 10, as: 1, range: .8, speed: 3.4, shape: 'inf', size: 1 } },
    { k: 'mach', n: 'Lança-machados', cost: 45, count: 5, u: { hp: 95, dmg: 18, as: 1.9, range: 7.5, speed: 3, shape: 'archer', size: 1, proj: 1 } },
    { k: 'brut', n: 'Brutamontes', cost: 110, count: 2, u: { hp: 1000, dmg: 45, as: 1.8, range: 1.2, speed: 2.6, shape: 'giant', size: 1.6, splash: [1.8, .5] } },
    { k: 'tamb', n: 'Xamãs do Tambor', cost: 70, count: 2, u: { hp: 90, dmg: 8, as: 1.6, range: 6, speed: 2.6, shape: 'caster', size: 1, proj: 1, aura: { as: .15 } } },
    { k: 'lobo', n: 'Lobeiros', cost: 80, count: 4, u: { hp: 270, dmg: 22, as: 1.2, range: .9, speed: 5, shape: 'beast', size: 1.15, crit: [.15, 2] } },
  ], upg: [
    { k: 'c1', n: 'Fúria de Sangue', cost: 400, d: 'Todo o exército +11% dano', a: s => { s.dmg *= 1.11; } },
    { k: 'c2', n: 'Couro Grosso', cost: 300, d: 'Corpo a corpo +18% vida', a: s => { if (s.range < 2) s.hp *= 1.18; } },
    { k: 'c3', n: 'Machados Serrilhados', cost: 300, d: 'À distância: 12% de crítico ×2,5', a: s => { if (s.range >= 2 && !s.crit) s.crit = [.12, 2.5]; } },
  ] },
  palida: { n: 'Corte Pálida', d: 'Mortos famintos que roubam vida, golens enormes e espectros esquivos.', squads: [
    { k: 'carn', n: 'Carniçais', cost: 25, count: 8, u: { hp: 73, dmg: 9, as: .9, range: .8, speed: 3.6, shape: 'inf', size: .95, lifesteal: .22 } },
    { k: 'osso', n: 'Arqueiros Ossudos', cost: 35, count: 6, u: { hp: 55, dmg: 12, as: 1.5, range: 8, speed: 2.8, shape: 'archer', size: 1, proj: 1 } },
    { k: 'golem', n: 'Golem de Carne', cost: 120, count: 1, u: { hp: 2050, dmg: 50, as: 2, range: 1.4, speed: 2.2, shape: 'giant', size: 2, splash: [2, .4] } },
    { k: 'necr', n: 'Necrólogos', cost: 70, count: 2, u: { hp: 80, dmg: 12, as: 1.8, range: 7, speed: 2.6, shape: 'caster', size: 1, proj: 1, aura: { dmg: .16 } } },
    { k: 'espe', n: 'Espectros', cost: 90, count: 3, u: { hp: 250, dmg: 20, as: 1.3, range: 2.5, speed: 4.2, shape: 'flyer', size: 1, evade: .32, fly: 1 } },
  ], upg: [
    { k: 'p1', n: 'Fome Eterna', cost: 350, d: 'Corpo a corpo rouba +25% de vida', a: s => { if (s.range < 2) s.lifesteal = (s.lifesteal || 0) + .25; } },
    { k: 'p2', n: 'Ossos Endurecidos', cost: 400, d: 'Todo o exército +18% vida', a: s => { s.hp *= 1.18; } },
    { k: 'p3', n: 'Flechas Pútridas', cost: 300, d: 'Arqueiros causam dano em área', a: s => { if (s.shape === 'archer' && !s.splash) s.splash = [1.5, .5]; } },
  ] },
  verde: { n: 'Círculo Verde', d: 'Lâminas que ricocheteiam, guardiões com espinhos e druidas que curam.', squads: [
    { k: 'caca', n: 'Caçadoras', cost: 45, count: 4, u: { hp: 158, dmg: 14, as: 1.4, range: 4.5, speed: 3.8, shape: 'inf', size: 1, proj: 1, bounce: [2, .7] } },
    { k: 'dria', n: 'Dríades', cost: 40, count: 4, u: { hp: 92, dmg: 12, as: 1.3, range: 8, speed: 3.2, shape: 'archer', size: 1, proj: 1 } },
    { k: 'guar', n: 'Guardiões de Casca', cost: 100, count: 2, u: { hp: 1170, dmg: 28, as: 1.6, range: 1.2, speed: 2.4, shape: 'giant', size: 1.6, thorns: .25 } },
    { k: 'drui', n: 'Druidas', cost: 65, count: 3, u: { hp: 90, dmg: 7, as: 1.5, range: 6, speed: 2.6, shape: 'caster', size: 1, proj: 1, heal: [28, 2.2, 8] } },
    { k: 'mari', n: 'Mariposas Gigantes', cost: 110, count: 2, u: { hp: 420, dmg: 26, as: 1.6, range: 6, speed: 4, shape: 'flyer', size: 1.3, proj: 1, bounce: [3, .75], fly: 1 } },
  ], upg: [
    { k: 'v1', n: 'Seiva Viva', cost: 300, d: 'Todo o exército +15% vida', a: s => { s.hp *= 1.15; } },
    { k: 'v2', n: 'Pontaria Silvestre', cost: 400, d: 'À distância +2 alcance e +15% dano', a: s => { if (s.range >= 2) { s.range += 2; s.dmg *= 1.15; } } },
    { k: 'v3', n: 'Espinhos Maiores', cost: 250, d: 'Corpo a corpo reflete +20% do dano', a: s => { if (s.range < 2) s.thorns = (s.thorns || 0) + .2; } },
  ] },
  mare: { n: 'Maré Primordial', d: 'Povos dos rios e do oceano: flanco veloz, jatos que atordoam, cascos duros e cura.', squads: [
    { k: 'sapo', n: 'Lanceiros Sapagob', cost: 30, count: 6, u: { hp: 115, dmg: 10, as: 1, range: .8, speed: 3.3, shape: 'inf', size: .95, leap: 1 } },
    { k: 'cusp', n: 'Peixes Cuspidores', cost: 55, count: 5, u: { hp: 105, dmg: 16, as: 1.2, range: 7.5, speed: 2.8, shape: 'archer', size: 1, proj: 1, jet: [.08, .5] } },
    { k: 'trai', n: 'Traíras de Guerra', cost: 100, count: 3, u: { hp: 290, dmg: 32, as: .85, range: .9, speed: 5.2, shape: 'beast', size: 1.15, amb: 1.15 } },
    { k: 'casc', n: 'Guardiões Cascudos', cost: 100, count: 2, u: { hp: 1150, dmg: 35, as: 1.5, range: 1.2, speed: 2.2, shape: 'giant', size: 1.6, armorR: .15 } },
    { k: 'xmar', n: 'Xamãs das Marés', cost: 65, count: 3, u: { hp: 90, dmg: 8, as: 1.5, range: 6, speed: 2.6, shape: 'caster', size: 1, proj: 1, heal: [30, 2, 7.5] } },
  ], upg: [
    { k: 'm1', n: 'Ataque das Piranhas', cost: 300, all: 1, d: MARE.piranha.n + ' da Maré no mesmo alvo: +' + Math.round(MARE.piranha.k * 100 - 100) + '% de dano', a: s => { s.pir = 1; } },
    { k: 'm2', n: 'Formação de Cardume', cost: 300, all: 1, d: 'Com 2 aliados da Maré por perto: ' + Math.round(100 - MARE.cardume.k * 100) + '% menos dano de ataques', a: s => { s.cdm = 1; } },
    { k: 'm3', n: 'Bênção das Marés', cost: 300, all: 1, d: 'Xamãs e Sacerdotes curam ' + Math.round(MARE.bencao * 100 - 100) + '% a mais', a: s => { if (s.heal) s.heal = [s.heal[0] * MARE.bencao, s.heal[1], s.heal[2]]; } },
  ] },
};
const UPG = {}; // all = vale também para os campeões da facção
for (const f of Object.values(FACTIONS)) for (const u of f.upg) UPG[u.k] = u;
for (const q of FACTIONS.mare.squads) q.u.mare = 1;

// Campeões do torneio final, comprados com Sangue.
const CHAMPS = [
  // genéricos: qualquer facção compra
  { k: 'merc', n: 'Mercenários', cost: 120, count: 4, u: { hp: 380, dmg: 20, as: 1.1, range: .9, speed: 3.4, shape: 'inf', size: 1.1 } },
  { k: 'cacr', n: 'Caçadores de Recompensa', cost: 150, count: 3, u: { hp: 200, dmg: 22, as: 1.4, range: 10, speed: 3, shape: 'archer', size: 1.05, proj: 1, crit: [.1, 2] } },
  // Legião de Ferro
  { k: 'pala', fac: 'ferro', n: 'Paladino Grão-Mestre', cost: 275, count: 1, u: { hp: 1500, dmg: 30, as: 1.2, range: 1, speed: 3.2, shape: 'inf', size: 1.5, armor: .1, heal: [55, 1.6, 7] } },
  { k: 'cata', fac: 'ferro', n: 'Catapulta Rubra', cost: 390, count: 1, u: { hp: 320, dmg: 88, as: 4, range: 22, speed: 1.6, shape: 'siege', size: 1.3, proj: 1, splash: [3.5, .7] } },
  { k: 'grif', fac: 'ferro', n: 'Grifos Reais', cost: 500, count: 2, u: { hp: 1200, dmg: 55, as: 1.2, range: 1.2, speed: 5, shape: 'flyer', size: 1.6, fly: 1, crit: [.2, 2] } },
  { k: 'colo', fac: 'ferro', n: 'Colosso de Aço', cost: 700, count: 1, u: { hp: 5700, dmg: 45, as: 1, range: 1.4, speed: 1.8, shape: 'siege', size: 2.4, armor: .15 } },
  // Clã Cinzento
  { k: 'xama', fac: 'cinza', n: 'Grande Xamã', cost: 300, count: 1, u: { hp: 580, dmg: 20, as: 1.6, range: 7, speed: 2.6, shape: 'caster', size: 1.3, proj: 1, bounce: [4, .75], aura: { as: .15 } } },
  { k: 'chef', fac: 'cinza', n: 'Chefe de Guerra', cost: 600, count: 1, u: { hp: 1900, dmg: 60, as: 1.4, range: 1.2, speed: 3.6, shape: 'giant', size: 1.7, splash: [2, .6], aura: { dmg: .1 } } },
  { k: 'serp', fac: 'cinza', n: 'Serpe do Deserto', cost: 910, count: 1, u: { hp: 2300, dmg: 84, as: 1.8, range: 4, speed: 4, shape: 'flyer', size: 2.2, proj: 1, bounce: [5, .8], fly: 1 } },
  { k: 'tita', fac: 'cinza', n: 'Titã', cost: 1075, count: 1, u: { hp: 4600, dmg: 92, as: 1.4, range: 1.6, speed: 2.4, shape: 'giant', size: 2.6, splash: [2.2, .6] } },
  // Corte Pálida
  { k: 'ritu', fac: 'palida', n: 'Ritualista', cost: 200, count: 1, u: { hp: 350, dmg: 14, as: 1.5, range: 6, speed: 2.6, shape: 'caster', size: 1.3, proj: 1, aura: { as: .18 } } },
  { k: 'lich', fac: 'palida', n: 'Lich Ancestral', cost: 400, count: 1, u: { hp: 600, dmg: 55, as: 2, range: 9, speed: 2.4, shape: 'caster', size: 1.4, proj: 1, splash: [2.5, .6], aura: { dmg: .12 } } },
  { k: 'abom', fac: 'palida', n: 'Abominação', cost: 565, count: 1, u: { hp: 3500, dmg: 55, as: 1.6, range: 1.4, speed: 2.4, shape: 'giant', size: 2.2, splash: [1.8, .4], lifesteal: .2 } },
  { k: 'drag', fac: 'palida', n: 'Dragão de Ossos', cost: 765, count: 1, u: { hp: 2800, dmg: 85, as: 2, range: 6, speed: 3.6, shape: 'flyer', size: 2.3, proj: 1, splash: [3, .6], fly: 1 } },
  // Círculo Verde
  { k: 'fada', fac: 'verde', n: 'Rainha das Fadas', cost: 325, count: 1, u: { hp: 820, dmg: 24, as: 1.3, range: 6, speed: 4, shape: 'flyer', size: 1.2, proj: 1, fly: 1, evade: .25, heal: [70, 1.2, 9] } },
  { k: 'cent', fac: 'verde', n: 'Centauras Arqueiras', cost: 500, count: 2, u: { hp: 740, dmg: 35, as: 1.3, range: 10, speed: 4.5, shape: 'beast', size: 1.3, proj: 1, bounce: [2, .7] } },
  { k: 'urso', fac: 'verde', n: 'Urso Guardião', cost: 620, count: 1, u: { hp: 3500, dmg: 68, as: 1.3, range: 1.2, speed: 3.8, shape: 'beast', size: 2, crit: [.2, 2], thorns: .15 } },
  { k: 'anci', fac: 'verde', n: 'Ancião da Floresta', cost: 1275, count: 1, u: { hp: 5400, dmg: 80, as: 1.6, range: 1.6, speed: 2, shape: 'giant', size: 2.6, splash: [2.2, .5], thorns: .3, heal: [80, 2, 8] } },
  // Maré Primordial
  { k: 'diab', fac: 'mare', n: 'Peixe-Diabo', cost: 305, count: 1, u: { hp: 1250, dmg: 55, as: 1.4, range: 7.5, speed: 2.6, shape: 'caster', size: 1.5, proj: 1, mare: 1, terror: { cd: 8, k: .85, t: 4, r: 4.5, n: 4 } } },
  { k: 'sace', fac: 'mare', n: 'Sacerdote do Cardume', cost: 360, count: 1, u: { hp: 1350, dmg: 28, as: 1.6, range: 7.5, speed: 2.4, shape: 'caster', size: 1.6, proj: 1, mare: 1, heal: [65, 3, 7.5], healN: 4 } },
  { k: 'naga', fac: 'mare', n: 'Naga das Correntes', cost: 555, count: 1, u: { hp: 2600, dmg: 90, as: 1.7, range: 1.9, speed: 3, shape: 'giant', size: 2.1, mare: 1, wave: { cd: 9, dmg: 45, len: 6, w: 1.5, n: 4, push: 1.5, slow: .8, st: 2 } } },
  { k: 'cach', fac: 'mare', n: 'Cachalote Ancestral', cost: 750, count: 1, u: { hp: 5800, dmg: 85, as: 1.8, range: 1.5, speed: 2, shape: 'giant', size: 2.6, mare: 1, roar: { t: 1, r: 4.5, n: 6 } } },
];
// campeões que um jogador pode comprar: os genéricos e os da própria facção
const champsFor = fac => CHAMPS.filter(c => !c.fac || c.fac === fac);
const CHAMP = {}; for (const c of CHAMPS) CHAMP[c.k] = c;
const THORN_FX = new Set(['Urso Guardião', 'Guardiões de Casca']); // só visual

const PEASANTS = [
  { n: 'Camponês', v: 5, u: { hp: 60, dmg: 5, as: 1.2, range: .8, speed: 3, shape: 'peasant', size: .85 } },
  { n: 'Camponês Blindado', v: 10, u: { hp: 180, dmg: 7, as: 1.2, range: .8, speed: 2.8, shape: 'peasant', size: .95 } },
  { n: 'Camponês Possuído', v: 25, u: { hp: 400, dmg: 14, as: 1.1, range: .9, speed: 3.2, shape: 'peasant', size: 1.15 } },
];

// Petlove do I.G.O.R: 2 bichos sorteados lutam por 15s (1 vez por partida, custa Sangue).
const PET_COST = 180, PET_TIME = 15, PET_N = 2;
const PETS = [
  { k: 'gata', n: 'Gata Pretinha', u: { hp: 220, dmg: 32, as: 1.04, range: .8, speed: 4.5, shape: 'beast', size: .8, taunt: 6 }, sp: 'Língua Debochada: ataca 25% mais rápido e provoca os inimigos perto (eles atacam ela)' },
  { k: 'cao', n: 'Cachorro Assustado', u: { hp: 480, dmg: 45, as: 1.2, range: .8, speed: 3.8, shape: 'beast', size: .95, stunHit: [.2, 1] }, sp: 'Olhar Atordoante: 20% de chance de atordoar por 1s' },
  { k: 'gatinho', n: 'Gatinho Branco e Rajado', u: { hp: 160, dmg: 22, as: 1, range: .8, speed: 4.8, shape: 'beast', size: .6, evade: .35, nocol: 1 }, sp: 'Agilidade Miúda: 35% de esquiva e passa por entre as unidades' },
  { k: 'pastor', n: 'Cão Pastor Vira-lata', u: { hp: 650, dmg: 58, as: 1.4, range: .9, speed: 3.6, shape: 'beast', size: 1.1, bleed: [10, 3] }, sp: 'Mordida Feroz: sangramento de 10 de dano por segundo por 3s' },
  { k: 'salsicha', n: 'Cão Salsicha', u: { hp: 340, dmg: 38, as: 1.2, range: .8, speed: 4.2, shape: 'beast', size: .8, slowHit: [.3, 2] }, sp: 'Mordida no Calcanhar: o alvo anda 30% mais devagar por 2s' },
  { k: 'siames', n: 'Gato Siamês', u: { hp: 250, dmg: 35, as: 1.2, range: .8, speed: 4.4, shape: 'beast', size: .8, bloodKill: 10 }, sp: 'Gatuno: rouba 10 de Sangue do adversário por abate' },
  { k: 'malhado', n: 'Gato Malhado', u: { hp: 230, dmg: 30, as: 1.2, range: .8, speed: 4.3, shape: 'beast', size: .8, cleave: 2 }, sp: 'Arranhão Duplo: acerta 2 alvos próximos' },
  { k: 'caopreto', n: 'Cão Preto de Coleira Verde', u: { hp: 360, dmg: 42, as: 1.2, range: .8, speed: 4, shape: 'beast', size: .95, aura: { arm: .1 } }, sp: 'Proteção Canina: aliados recebem 10% menos dano enquanto ele estiver vivo' },
];
const PET = {}; for (const q of PETS) { PET[q.k] = q; q.s = null; }

const SCHEDULE = [
  { t: 'vs', r: 1 }, { t: 'vs', r: 2 }, { t: 'bonus', r: 1 }, { t: 'vs', r: 3 }, { t: 'vs', r: 4 }, { t: 'vs', r: 5 },
  { t: 'bonus', r: 2 }, { t: 'vs', r: 6 }, { t: 'vs', r: 7 }, { t: 'final', r: 0 }, { t: 'final', r: 1 }, { t: 'final', r: 2 },
];
const FINAL_N = ['Quartas de final', 'Semifinais', 'Grande final'];
const GOLD = [100, 100, 125, 150, 175, 200, 300];
const pveInfo = v => v && v.k === 'chefe' ? BOSS : HORDES[v && v.k] || HORDES.campo;
function stepLabel(s, pve) {
  if (!s) return '';
  if (s.t === 'vs') return 'Rodada ' + s.r + ' de 7';
  if (s.t === 'bonus') return 'Bônus ' + s.r + ': ' + (pve ? pveInfo(pve).n : HORDES.campo.n);
  return FINAL_N[s.r];
}
function prepTime(step, first) {
  const s = SCHEDULE[step];
  if (step === 0) return 45;
  if (s.t === 'bonus') return 12;
  if (s.t === 'final') return (first === undefined ? s.r === 0 : first) ? 80 : 15;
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
  igor: { n: 'I.G.O.R', full: 'Issac Gamote Otavius Roka', sp: 'Trambicagem', area: 0, d: 'Vale para o mapa todo. Tira 1 de 4 cartas: tropa básica extra; +12% de ataque ou vida por 6s; rouba 10% do ouro do inimigo (mín. 15); ou rouba 3% do Sangue dele depois da luta (mín. 30, máx. 150). Petlove: 1 vez por partida, por 180 de Sangue, invoca 2 dos seus bichos por 15s.' },
  axe: { n: 'Axé Rosa', sp: 'Welcome to the web world', area: 4, d: 'Você escolhe uma área de 4×4 quadrados: durante 5s caem 2 códigos por inimigo ali (mín. 10, máx. 24), 28 de dano cada (50 depois da 5ª rodada).' },
};
// Herói não luta: fica na beira da arena e solta o poder 1 vez por luta.
const SQ = 3; // tamanho de um quadrado em metros (igual à grade de construção)
const areaCenter = (h, x, z, plat) => snapArea(HEROES[h].area, x, z, plat);
function snapArea(n, x, z, plat) {
  if (!n) return [0, 0];
  const half = n * SQ / 2;
  let cx = n % 2 ? (Math.floor(x / SQ) + .5) * SQ : Math.round(x / SQ) * SQ;
  let cz = n % 2 ? (Math.floor(z / SQ) + .5) * SQ : Math.round(z / SQ) * SQ;
  cx = Math.max(-plat.hx + half, Math.min(plat.hx - half, cx)); cz = Math.max(-plat.hz + half, Math.min(plat.hz - half, cz));
  return [cx, cz];
}

function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function finish(s, k) {
  s.r = .45 * s.size; s.mel = s.range < 2; s.mass = s.size * s.size;
  const R = ROLES[k] || [s.heal ? 'cur' : s.range >= 12 ? 'art' : s.range >= 2 ? 'arq' : 'inf'];
  s.role = R[0]; s.role2 = R[1] || '';
  s.back = !s.mel && s.role !== 'cav' && s.role !== 'ass' && s.role !== 'inf'; // retaguarda: quem os invasores procuram
  s.frontl = s.role === 'tan' || s.role === 'inf';                        // linha de frente: referência da formação
  s.mob = s.role === 'cav'; s.mob2 = s.role2 === 'cav' && s.mel;                                               // tenta dar a volta
  s.def = s.role === 'tan' || s.role2 === 'tan';                          // pode ficar de guarda
  s.clus = !!s.splash && (s.role === 'art' || s.role2 === 'art');         // mira onde há mais gente junta
  return s;
}
// Monta o exército na ordem da grade, da frente para trás.
// Cada unidade sai com posição d (distância do centro, para o lado do dono) e z.
function lay(n, cd, cz, size) {
  const k = Math.ceil(Math.sqrt(n)), nr = Math.ceil(n / k), sp = Math.max(Math.min(GRID.cell / k, 1.2), size * .95), out = [];
  for (let i = 0; i < n; i++) { const r = Math.floor(i / k), c = i % k, nc = Math.min(k, n - r * k); out.push([cd + (r - (nr - 1) / 2) * sp, cz + (c - (nc - 1) / 2) * sp]); }
  return out;
}
function squadStats(sq, upg, boon) { const s = Object.assign({}, sq.u, { name: sq.n }); for (const k of upg || []) if (UPG[k]) UPG[k].a(s); const B = MERCH.offers[boon]; if (B) { if (B.hp) s.hp *= B.hp; if (B.dmg) s.dmg *= B.dmg; } return finish(s, sq.k); }
function buildArmy(d) {
  const f = FACTIONS[d.faction], out = [];
  const front = GRID.front - 1.5, back = GRID.front + GRID.cols * GRID.cell + 1.5;
  const cs = {};
  const champStats = k => { if (cs[k]) return cs[k]; const s = Object.assign({}, CHAMP[k].u, { name: CHAMP[k].n, champ: 1 }); if (CHAMP[k].fac === d.faction) for (const g of d.upg || []) if (UPG[g] && UPG[g].all) UPG[g].a(s); return cs[k] = finish(s, k); };
  // ordem da grade, igual para campeões e tropas: coluna da frente primeiro e, em cada coluna, de cima para baixo
  const st = {};
  for (const c of Object.keys(d.cells || {}).map(Number).sort((a, b) => (a % GRID.cols) - (b % GRID.cols) || a - b)) {
    const v = d.cells[c], L = cellLocal(c), C0 = typeof v === 'string' && v.slice(0, 2) === 'c:' ? CHAMP[v.slice(2)] : null;
    if (C0) { const s = champStats(C0.k); for (const [dd, zz] of lay(C0.count, L.d, L.z, s.size)) out.push({ s, value: C0.cost / 4, d: dd, z: zz }); continue; }
    const sq = f.squads.find(q => q.k === v); if (!sq) continue;
    const s = st[sq.k] || (st[sq.k] = squadStats(sq, d.upg, d.merc));
    for (const [dd, zz] of lay(sq.count, L.d, L.z, s.size)) out.push({ s, value: sq.cost / sq.count, own: 1, d: dd, z: zz });
  }
  // campeões sem quadrado (versões antigas): frente ou trás, por último
  let zi = 0;
  for (const c of CHAMPS) {
    const placed = Object.values(d.cells || {}).filter(v => v === 'c:' + c.k).length;
    const n = Math.max(0, (d.champs && d.champs[c.k] || 0) - placed) * c.count; if (!n) continue;
    const s = champStats(c.k);
    for (let i = 0; i < n; i++) { zi++; out.push({ s, value: c.cost / 4, d: s.range >= 2 ? back : front, z: (zi % 2 ? 1 : -1) * Math.ceil(zi / 2) * 3 }); }
  }
  if (d.merc === 'aux') { const A = MERCH.offers.aux, s = finish(Object.assign({ name: 'Mercenários' }, A.u), 'merc'); for (let i = 0; i < A.count; i++) out.unshift({ s, value: 0, d: front, z: (i - (A.count - 1) / 2) * 3 }); }
  const b0 = f.squads[0];
  return { list: out, basic: { s: squadStats(b0, d.upg), value: b0.cost / b0.count, n: b0.count } };
}
function cat(s) { return s.mel ? 0 : (s.range >= 12 ? 2 : 1); }

class Arena {
  constructor(def, rng) {
    this.pi = def.plat; this.plat = PLATS[def.plat]; this.rng = rng;
    const M = this.mod = MODS[def.mod] || MODS.trad; this.mR = M.r || 1; this.mH = M.h || 1; this.mS = M.s || 1; this.furyT = M.f || FURY_T;
    const mW = M.w || 1; if (mW !== 1) this.plat = Object.assign({}, this.plat, { hz: this.plat.hz * mW });
    this.spells = []; this.contact = false; this.nt = 0; this.pve = def.pve || null;
    this.units = []; this.projs = []; this.ev = []; this.t = 0; this.done = false; this.winner = -1;
    this.fury = 1; this.kills = {}; this.peas = !!def.peasants; this.final = !!def.final; this.late = !!def.late; this.wave = 0; this.spawnT = 1.5; this.nid = 0; this.ndead = 0;
    this.sides = def.sides.map((d, i) => ({ pid: d ? d.pid : -1, reserve: [], alive: 0, aAS: 0, aDM: 0, sign: i ? 1 : -1, order: d && ORDERS[d.order] ? d.order : d ? 'form' : 'agr', own0: 0, lost: 0, sp: {}, fn: 0, fq: 0, bn: 0, bx: 0, bz: 0, pace: 9 }));
    this.codes = []; this.steals = [];
    def.sides.forEach((d, i) => {
      if (!d) return;
      const A = buildArmy(d), S = this.sides[i];
      S.basic = A.basic; S.buffAtk = 0; S.web = 0; S.stole = false; S.hero = d.hero; S.used = false; S.auto = !!d.auto && d.obj !== 'mestre'; S.autoT = 3 + rng() * 6; S.src = { pid: d.pid, side: i, dead: true, s: {} };
      S.reserve = A.list.slice(ACTIVE_CAP).reverse();
      for (const t of A.list) if (t.own) S.own0 += t.value;
      for (const t of A.list.slice(0, ACTIVE_CAP)) this.add(t, i, S.sign * Math.min(this.plat.hx - .6, t.d), Math.max(-this.plat.hz + .6, Math.min(this.plat.hz - .6, t.z * mW)));
      this.plan0(i);
    });
    // arena estreita: afasta quem nasceu apertado antes de a luta começar
    if (mW !== 1) for (let k = 0; k < 24; k++) this.separate(true);
    if (this.pve && this.pve.k === 'chefe') {
      const B = BOSS.list[this.pve.b | 0] || BOSS.list[0];
      this.boss = this.add({ s: finish(Object.assign({ name: B.n, boss: 1 }, B.u), B.k), value: 0 }, 1, this.plat.hx * .6, 0);
    }
  }
  // papel de cada unidade na ordem escolhida
  plan0(si) {
    const S = this.sides[si], us = this.units.filter(u => u.side === si), hasBack = us.some(u => u.s.back), tanks = us.some(u => u.s.def);
    let n = 0;
    for (const u of us) {
      if (u.s.mob || u.s.mob2 && S.order === 'agr') u.fk = S.order === 'agr' || (S.order === 'form' && Math.abs(u.z) > this.plat.hz * .45) ? 1 : 0;
      if (S.order === 'prot' && hasBack) { if (tanks ? u.s.def && n++ % AI.gfrac === 0 : u.s.role === 'inf' && n++ % (AI.gfrac + 1) === 0) u.gd = 1; }
    }
  }
  add(t, si, x, z) {
    const S = this.sides[si];
    const u = { id: this.nid++, s: t.s, value: t.value, pid: S.pid, side: si, x, z, px: x, pz: z, hp: t.s.hp, max: t.s.hp,
      cd: this.rng() * t.s.as, hcd: 1, rt: 0, scd: 3, stun: 0, shield: 0, shT: 0, tgt: null, fx: -S.sign, fz: 0, flash: 0, atk: 0, dead: false, born: this.t, own: t.own ? 1 : 0, fk: 0, fkT: 0, gd: 0, kb: AI.kite, dry: 0, still: 0, free: 0,
      rc: 0, fear: 0, fex: 0, fez: 0, lp: 0, lpd: 0, push: 0, pvx: 0, pvz: 0, weak: 0, pn: 0, cdN: 0, ab: 0, sp: 0, spc: t.s.terror ? t.s.terror.cd : t.s.wave ? t.s.wave.cd : 0 };
    this.units.push(u); S.alive++; return u;
  }
  reinforce(si) {
    const S = this.sides[si]; const t = S.reserve.pop(); if (!t) return;
    this.add(t, si, S.sign * (this.plat.hx - 1), (this.rng() * 2 - 1) * (this.plat.hz - 2));
  }
  remaining(si) { let v = 0; for (const u of this.units) if (!u.dead && u.side === si) v += u.value; for (const t of this.sides[si].reserve) v += t.value; return v; }
  // valor das tropas compradas que estão vivas e em campo (sem reservas, invocações e auxiliares)
  survivors(si) { let v = 0; for (const u of this.units) if (!u.dead && u.side === si && u.own) v += u.value; return v; }
  nearest(u) {
    let best = null, bd = 1e18;
    for (const e of this.units) {
      if (e.dead || e.side === u.side) continue;
      const dx = e.x - u.x, dz = e.z - u.z, d = dx * dx + dz * dz;
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }
  // basic: 0 = poder, sangramento ou espinho; 1 = ataque básico de perto; 2 = ataque básico à distância
  dmg(t, d, src, basic) {
    if (t.dead) return;
    if (t.s.armor) d *= 1 - t.s.armor;
    if (basic) { if (basic === 2 && t.s.armorR) d *= 1 - t.s.armorR; if (t.s.cdm && t.cdN >= MARE.cardume.n) d *= MARE.cardume.k; }
    const TS = this.sides[t.side]; if (TS && TS.aArm) d *= 1 - TS.aArm;
    if (t.shield > 0) { const a = Math.min(t.shield, d); t.shield -= a; d -= a; }
    t.hp -= d; t.flash = .12;
    if (t.hp <= 0) this.kill(t, src);
  }
  kill(t, src) {
    t.dead = true; this.ndead++;
    const S = this.sides[t.side]; S.alive--; if (t.own) S.lost += t.value;
    this.ev.push({ k: 'die', x: t.x, z: t.z, sz: t.s.size });
    if (src && src.pid >= 0 && src.side !== t.side) this.kills[src.pid] = (this.kills[src.pid] || 0) + t.value;
    if (src && src.s && src.s.bloodKill && src.side !== t.side) { const O = this.sides[t.side]; if (O.pid >= 0) { let st = this.steals.find(x => x.pet && x.to === src.pid); if (!st) { st = { from: O.pid, to: src.pid, kind: 'blood', amt: 0, pet: 1 }; this.steals.push(st); } st.amt += src.s.bloodKill; this.ev.push({ k: 'steal', x: src.x, z: src.z }); } }
    this.reinforce(t.side);
  }
  hit(u, t, mult, primary) {
    if (t.dead) return;
    if (t.s.evade && this.rng() < t.s.evade) { this.ev.push({ k: 'dodge', x: t.x, z: t.z, fly: t.s.fly }); return; }
    const S = this.sides[u.side]; const s = u.s;
    let d = s.dmg * mult * (1 + S.aDM) * this.fury * (S.buffAtk > 0 ? 1.12 : 1), bas = s.mel ? 1 : 2;
    if (s.amb && u.ab === 1) { d *= s.amb; u.ab = 2; }
    if (s.pir && t.pn >= MARE.piranha.n) d *= MARE.piranha.k;
    if (u.weak > 0) d *= u.weakK;
    if (s.crit && this.rng() < s.crit[0]) { d *= s.crit[1]; this.ev.push({ k: 'crit', x: t.x, z: t.z, fly: t.s.fly, v: d }); }
    const tx = t.x, tz = t.z;
    this.dmg(t, d, u, bas);
    if (s.jet && !t.dead && t.rc <= 0 && this.rng() < s.jet[0] && this.control(t, s.jet[1])) { t.stun = Math.max(t.stun, s.jet[1]); t.jt = s.jet[1]; }
    if (s.stunHit && !t.dead && this.rng() < s.stunHit[0]) t.stun = Math.max(t.stun, s.stunHit[1]);
    if (s.bleed && !t.dead) { t.bleed = s.bleed[1]; t.bdps = s.bleed[0]; t.bsrc = u; }
    if (s.slowHit && !t.dead) { t.mslow = s.slowHit[1]; t.mslowK = 1 - s.slowHit[0]; }
    if (s.cleave && primary) { let best = null, bd = 4; for (const e of this.units) { if (e === t || e.dead || e.side === u.side) continue; const dx = e.x - tx, dz = e.z - tz, dd = dx * dx + dz * dz; if (dd < bd) { bd = dd; best = e; } } if (best) { this.ev.push({ k: 'cleave', x: (tx + best.x) / 2, z: (tz + best.z) / 2 }); this.dmg(best, d, u, bas); } }
    if (s.lifesteal && !u.dead) u.hp = Math.min(u.max, u.hp + d * s.lifesteal);
    if (t.s.thorns && s.mel && !u.dead) { this.dmg(u, d * t.s.thorns, t); if (THORN_FX.has(t.s.name) && !(this.t - t.thFx < .8)) { t.thFx = this.t; this.ev.push({ k: 'thorn', n: t.s.name, x: tx, z: tz }); } }
    if (!primary) return;
    this.ev.push({ k: 'hit', n: s.name, x: tx, z: tz, x0: u.x, z0: u.z, fly: t.s.fly });
    if (s.splash) {
      const r2 = s.splash[0] * s.splash[0];
      for (const e of this.units) {
        if (e === t || e.dead || e.side === u.side) continue;
        const dx = e.x - tx, dz = e.z - tz; if (dx * dx + dz * dz <= r2) this.dmg(e, d * s.splash[1], u, bas);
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
        this.ev.push({ k: 'zap', n: s.name, x0: cur.x, z0: cur.z, x1: best.x, z1: best.z, fly: best.s.fly });
        this.dmg(best, m, u, bas); cur = best;
      }
    }
  }
  // ---------- Maré Primordial ----------
  // medo, atordoamento do jato e empurrão dividem a mesma resistência. Devolve false se o alvo ainda resiste
  control(t, dur) { if (t.rc > 0 || t.s.boss) return false; t.rc = dur + MARE.resist; return true; }
  // inimigos num círculo, do mais perto para o mais longe; empate resolvido pela ordem de entrada
  around(si, x, z, r, n) {
    const o = [];
    for (const e of this.units) { if (e.dead || e.side === si) continue; const dx = e.x - x, dz = e.z - z, d = dx * dx + dz * dz; if (d <= r * r) o.push([d, e]); }
    return o.sort((a, b) => a[0] - b[0] || a[1].id - b[1].id).slice(0, n).map(q => q[1]);
  }
  special(u, t, d, reach) {
    const s = u.s;
    if (s.roar) { // Clamor abissal: no primeiro contato, 1 vez por luta
      if (d > reach + .5) return; const R = s.roar; u.spc = -1; u.sp = .8;
      for (const e of this.around(u.side, u.x, u.z, R.r + s.r, R.n)) if (this.control(e, R.t)) { e.fear = R.t; e.fex = u.x; e.fez = u.z; e.lp = 0; }
      this.ev.push({ k: 'sp', n: s.name, x: u.x, z: u.z, r: R.r + s.r });
    } else if (s.terror) { // Terror das profundezas: em volta do alvo
      if (d > reach) return; const R = s.terror; u.spc = R.cd; u.sp = .8;
      for (const e of this.around(u.side, t.x, t.z, R.r, R.n)) { e.weak = R.t; e.weakK = R.k; }
      this.ev.push({ k: 'sp', n: s.name, x: t.x, z: t.z, r: R.r });
    } else if (s.wave) { // Corrente do Leviatã: faixa reta à frente
      const R = s.wave; if (d > R.len) return; const hit = []; u.spc = R.cd; u.sp = .8;
      for (const e of this.units) {
        if (e.dead || e.side === u.side) continue; const dx = e.x - u.x, dz = e.z - u.z, a = dx * u.fx + dz * u.fz, b = dx * u.fz - dz * u.fx;
        if (a > -.5 && a <= R.len + e.s.r && b < R.w + e.s.r && b > -R.w - e.s.r) hit.push([a, e]);
      }
      hit.sort((a, b) => a[0] - b[0] || a[1].id - b[1].id); let n = 0;
      for (const [, e] of hit) {
        this.dmg(e, R.dmg, u); if (e.dead) continue;
        if (!(e.mslow > 0) || e.mslowK >= R.slow) { e.mslow = R.st; e.mslowK = R.slow; }
        if (n < R.n && this.control(e, .2)) { n++; e.push = .2; e.pvx = u.fx * R.push / .2; e.pvz = u.fz * R.push / .2; e.lp = 0; }
      }
      this.ev.push({ k: 'sp', n: s.name, x: u.x, z: u.z, fx: u.fx, fz: u.fz, r: R.len });
    }
  }
  // Salto da corrente: só se o caminho de 1 quadrado até o alvo estiver livre
  canLeap(u) {
    const L = MARE.leap.dist, ex = u.x + u.fx * L, ez = u.z + u.fz * L; if (ex > this.plat.hx - 1 || ex < 1 - this.plat.hx || ez > this.plat.hz - 1 || ez < 1 - this.plat.hz) return false;
    for (const e of this.units) {
      if (e === u || e.dead || e.s.fly) continue; const dx = e.x - u.x, dz = e.z - u.z, a = dx * u.fx + dz * u.fz; if (a <= 0) continue;
      const q = a > L ? L : a, px = dx - u.fx * q, pz = dz - u.fz * q, rr = (u.s.r + e.s.r) * .9; if (px * px + pz * pz < rr * rr) return false;
    }
    return true;
  }
  step(dt) {
    if (this.done) return;
    this.t += dt;
    // Fúria: depois de 35s (ou do tempo do modificador) o dano cresce 8% por segundo e curas caem pela metade, para nenhuma luta travar.
    this.fury = this.t > this.furyT ? 1 + (this.t - this.furyT) * .08 : 1;
    for (const S of this.sides) { S.aAS = 0; S.aDM = 0; S.aArm = 0; if (S.buffAtk > 0) S.buffAtk -= dt; }
    this.webStep(dt); this.spellStep(dt);
    for (let i = 0; i < this.sides.length; i++) { const S = this.sides[i]; if (S.auto && !S.used && this.t >= S.autoT) this.autoCast(i); }
    for (const u of this.units) {
      if (u.dead || !u.s.aura) continue;
      const S = this.sides[u.side];
      if (u.s.aura.as) S.aAS = Math.min(.5, S.aAS + u.s.aura.as);
      if (u.s.aura.dmg) S.aDM = Math.min(.5, S.aDM + u.s.aura.dmg);
      if (u.s.aura.arm) S.aArm = Math.min(.3, S.aArm + u.s.aura.arm);
    }
    const us = this.units; const ai = AI.on; if (ai && this.nt-- <= 0) { this.nt = 4; this.lines(); }
    for (let i = 0; i < us.length; i++) {
      const u = us[i]; if (u.dead) continue;
      const s = u.s;
      u.px = u.x; u.pz = u.z; u.flash -= dt; u.atk -= dt;
      if (u.shT > 0) { u.shT -= dt; if (u.shT <= 0) u.shield = 0; }
      if (u.life !== undefined) { u.life -= dt; if (u.life <= 0) { this.expire(u); continue; } }
      if (u.bleed > 0) { u.bleed -= dt; this.dmg(u, u.bdps * dt, u.bsrc); if (u.dead) continue; }
      if (u.mslow > 0) u.mslow -= dt;
      if (u.rc > 0) u.rc -= dt; if (u.weak > 0) u.weak -= dt; if (u.sp > 0) u.sp -= dt; if (u.jt > 0) u.jt -= dt;
      if (u.push > 0) { u.push -= dt; u.x += u.pvx * dt; u.z += u.pvz * dt; continue; }
      if (u.stun > 0) { u.stun -= dt; continue; }
      if (u.fear > 0) { u.fear -= dt; const ax = u.x - u.fex, az = u.z - u.fez, al = Math.sqrt(ax * ax + az * az) || 1, st = s.speed * .8 * dt; u.fx = ax / al; u.fz = az / al; u.x += u.fx * st; u.z += u.fz * st; continue; }
      if (u.lp > 0) { u.lp -= dt; const st = MARE.leap.dist / MARE.leap.t * dt; u.x += u.fx * st; u.z += u.fz * st; if (u.lp <= 0) this.ev.push({ k: 'sp', n: s.name, x: u.x, z: u.z, r: 1 }); continue; }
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
          if (best) {
            const v = s.heal[0] * this.mH * (this.t > this.furyT ? .5 : 1); best.hp = Math.min(best.max, best.hp + v); u.hcd = s.heal[1]; u.healed = 1; this.ev.push({ k: 'heal', n: s.name, x: best.x, z: best.z });
            if (s.healN > 1) { // Maré de sabedoria: mais alguns feridos, do pior para o melhor
              const o = []; for (const e of us) { if (e === best || e.dead || e.side !== u.side) continue; const q = e.hp / e.max; if (q >= .97) continue; const dx = e.x - u.x, dz = e.z - u.z; if (dx * dx + dz * dz <= r2) o.push([q, e]); }
              o.sort((a, b) => a[0] - b[0] || a[1].id - b[1].id);
              for (let j = 0; j < s.healN - 1 && j < o.length; j++) { const e = o[j][1]; e.hp = Math.min(e.max, e.hp + v); this.ev.push({ k: 'heal', n: s.name, x: e.x, z: e.z }); }
            }
          }
          else { u.hcd = .3; if (ai) this.farWound(u); }
        }
      }
      const mv = s.speed * this.mS * (u.mslow > 0 ? u.mslowK : 1);
      u.rt -= dt; u.dry += dt; if (u.free > 0) u.free -= dt;
      if (!u.tgt || u.tgt.dead || u.rt <= 0) { u.tgt = this.taunter(u) || (ai ? this.choose(u) : this.nearest(u)); u.rt = .5; }
      const t = u.tgt; if (!t) continue;
      const dx = t.x - u.x, dz = t.z - u.z, d = Math.sqrt(dx * dx + dz * dz) || .001;
      const reach = (s.mel ? s.range : s.range * this.mR) + s.r + t.s.r;
      u.fx = dx / d; u.fz = dz / d;
      if (u.spc > 0) u.spc -= dt; else if (s.roar && u.spc === 0 || s.terror || s.wave) this.special(u, t, d, reach);
      if (s.leap && !u.lpd && this.sides[u.side].order === 'agr' && d > reach + 1 && d < reach + MARE.leap.dist + 2 && this.canLeap(u)) { u.lpd = 1; u.lp = MARE.leap.t; continue; }
      if (d <= reach) {
        u.dry = 0; u.still = 0;
        if (u.cd <= 0) {
          this.contact = true;
          u.cd = s.as / (1 + this.sides[u.side].aAS); u.atk = .25;
          if (s.proj) this.projs.push({ x0: u.x, z0: u.z, src: u, tgt: t, t: 0, T: Math.max(.12, d / 24), y0: s.fly ? 2.4 : 1, big: s.splash ? 1 : 0 });
          else this.hit(u, t, 1, true);
        } else if (ai && u.kb > 0 && s.back && t.s.mel && d < 2.6 + t.s.r && u.cd > .25) { // atirador dá um passo atrás, com tempo limitado
          u.kb -= dt; const st = mv * .8 * dt; u.x -= u.fx * st; u.z -= u.fz * st;
        }
      } else if (ai) this.march(u, t, d, reach, mv, dt);
      else { const st = Math.min(mv * dt, d - reach + .05); u.x += u.fx * st; u.z += u.fz * st; }
    }
    this.separate();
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
      const B = this.boss;
      if (B) { const f = 1 - Math.max(0, B.hp) / B.max; this.kills[S0.pid] = Math.floor(BOSS.budget * (f + (B.dead ? BOSS.kill : 0)) + 1e-6); }
      if (a0 === 0 || this.t >= BONUS_T || B && B.dead) this.done = true;
    } else if (a0 === 0 || a1 === 0) {
      this.done = true; this.winner = a0 > 0 ? 0 : (a1 > 0 ? 1 : -1);
    } else if (this.t >= (this.final ? 90 : MAX_T)) {
      this.done = true; const r0 = this.remaining(0), r1 = this.remaining(1);
      this.winner = r0 > r1 ? 0 : (r1 > r0 ? 1 : -1);
    }
    if (this.done) { this.projs.length = 0; this.codes.length = 0; }
  }
  // separação: ninguém fica em cima de ninguém. born = antes da luta (não deixa ninguém passar do meio)
  separate(born) {
    const us = this.units, hx = this.plat.hx - .5, hz = this.plat.hz - .5, n = us.length;
    for (let i = 0; i < n; i++) {
      const a = us[i]; if (a.dead || a.s.nocol) continue; const ar = a.s.r, af = a.s.fly | 0;
      for (let j = i + 1; j < n; j++) {
        const b = us[j]; const rr = ar + b.s.r; let dx = b.x - a.x; if (dx > rr || dx < -rr) continue;
        let dz = b.z - a.z; if (dz > rr || dz < -rr) continue;
        if (b.dead || af !== (b.s.fly | 0) || b.s.nocol) continue;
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
      if (born) { const g = this.sides[u.side].sign; if (u.x * g < 1) u.x = g; u.px = u.x; u.pz = u.z; }
    }
  }
  // ---------- comportamento por função ----------
  // quatro vezes por segundo: onde está a linha de frente e a retaguarda de cada lado
  lines() {
    for (const S of this.sides) { S.fn = S.fq = S.bn = S.bx = S.bz = 0; S.pace = 9; }
    for (const u of this.units) {
      if (u.dead) continue; const S = this.sides[u.side];
      if (u.s.back) { S.bn++; S.bx += u.x; S.bz += u.z; }
      else if (u.s.frontl && !u.gd) { S.fn++; S.fq -= S.sign * u.x; if (u.s.speed < S.pace) S.pace = u.s.speed; }
    }
    // Maré: quantos batem no mesmo alvo e quem está em cardume
    const us = this.units;
    for (const u of us) u.pn = 0;
    for (const u of us) {
      if (u.dead || !u.s.mare) continue;
      if (u.tgt && !u.tgt.dead && u.dry < .3) u.tgt.pn++;
      if (u.s.cdm) { const r2 = MARE.cardume.r * MARE.cardume.r; let n = 0; for (const e of us) { if (e === u || e.dead || e.side !== u.side || !e.s.mare) continue; const dx = e.x - u.x, dz = e.z - u.z; if (dx * dx + dz * dz <= r2 && ++n >= MARE.cardume.n) break; } u.cdN = n; }
    }
    for (const S of this.sides) { if (S.bn) { S.bx /= S.bn; S.bz /= S.bn; } if (S.fn) S.fq /= S.fn; }
  }
  // escolhe o alvo: distância em metros, com descontos para o que a função prefere. É preferência, nunca regra absoluta
  choose(u) {
    const s = u.s, S = this.sides[u.side], role = s.role, us = this.units;
    const lost = u.dry > AI.chase && u.dry < AI.chase + 4; if (u.dry > AI.chase + 4) u.dry = 0; // perseguição sem resultado: vai no mais próximo por um tempo
    const hunt = !lost && (role === 'ass' ? AI.hunt.ass : s.mob && u.fk !== 1 && S.order !== 'prot' ? AI.hunt.cav : 0), slow = role === 'arq' ? 1.5 : 0;
    const guard = S.bn > 0 && (s.def || role === 'inf') ? (S.order === 'prot' ? AI.gpref : AI.gform * (s.def ? 1 : .5)) : 0;
    const rg = s.mel ? 0 : s.range * this.mR, clus = s.clus && !lost; let best = null, bv = 1e18, near = 1e18;
    for (let i = 0; i < us.length; i++) {
      const e = us[i]; if (e.dead || e.side === u.side) continue;
      const dx = e.x - u.x, dz = e.z - u.z, d = Math.sqrt(dx * dx + dz * dz); if (d < near) near = d;
      let v = d;
      if (hunt && e.s.back) v -= hunt + (e.s.hp < 130 ? 1.5 : 0);
      if (slow && d < rg && e.s.speed < 2.5) v -= slow;
      if (rg && d > rg + 1) v += 2;
      if (guard && d < 12) { const bx = e.x - S.bx, bz = e.z - S.bz; if (bx * bx + bz * bz < 49) v -= guard; }
      if (e === u.tgt) v -= 1.2;
      if (clus && d < rg + 2) { const r2 = s.splash[0] * s.splash[0]; let c = 0; for (let j = 0; j < us.length; j++) { const q = us[j]; if (q.dead || q.side === u.side) continue; const qx = q.x - e.x, qz = q.z - e.z; if (qx * qx + qz * qz < r2) c++; } v -= Math.min(12, c) * AI.clus; }
      if (v < bv) { bv = v; best = e; }
    }
    if (near < 4) this.contact = true;
    u.near = near; return best;
  }
  // curandeiro sem ninguém ferido por perto: procura um ferido mais longe
  farWound(u) {
    let best = null, bd = 400; for (const e of this.units) { if (e.dead || e.side !== u.side || e.hp > e.max * .75) continue; const dx = e.x - u.x, dz = e.z - u.z, d = dx * dx + dz * dz; if (d < bd) { bd = d; best = e; } }
    u.care = best;
  }
  go(u, x, z, st) { const dx = x - u.x, dz = z - u.z, d = Math.sqrt(dx * dx + dz * dz); if (d < .05) return false; if (st > d) st = d; u.x += dx / d * st; u.z += dz / d * st; u.fx = dx / d; u.fz = dz / d; return true; }
  // movimento de quem ainda não alcança o alvo
  march(u, t, d, reach, mv, dt) {
    const s = u.s, S = this.sides[u.side], O = this.sides[1 - u.side], q = -S.sign * u.x, hz = this.plat.hz - 1.5;
    const st = Math.min(mv * dt, d - reach + .05);
    // cavalaria: abre para a lateral, corre pela borda e entra na retaguarda
    if (u.fk) {
      u.fkT += dt;
      if (!O.bn || u.fkT > AI.flank || u.near < reach + .6 && u.fkT > .5) { u.fk = 0; u.rt = 0; if (u.s.amb && O.bn && !u.ab && u.fkT > 1) u.ab = 1; }
      else {
        const ez = (u.z < 0 || u.z === 0 && u.id & 1) ? -hz : hz;
        if (u.fk === 1) { if (Math.abs(u.z) > hz - 1.5) u.fk = 2; else return void this.go(u, u.x - S.sign * 2.5, ez, mv * dt); }
        if ((u.x - O.bx) * S.sign < 2.5) { u.fk = 0; u.rt = 0; if (u.s.amb && !u.ab) u.ab = 1; } else return void this.go(u, O.bx, ez, mv * dt);
      }
    }
    // guarda: fica entre a retaguarda e o inimigo até alguém chegar perto
    if (u.gd) {
      if (!S.bn || !S.fn && this.t > 6 || this.t > AI.guard) u.gd = 0;
      else if (u.near > 7) { const bx = t.x - S.bx, bz = t.z - S.bz; if (bx * bx + bz * bz > 81) { if (!this.go(u, S.bx - S.sign * 3.5, u.z * .5 + S.bz * .5, mv * dt)) { u.fx = -S.sign; u.fz = 0; } return; } }
    }
    // retaguarda: não passa da linha de frente
    if (s.back && S.fn && u.free <= 0) {
      const w = u.care && !u.care.dead ? u.care : null, gap = AI.gap[s.role] || 1, lim = S.fq - (S.order === 'agr' ? gap - 2 : gap);
      if (w && s.role === 'cur') { const wx = w.x - u.x, wz = w.z - u.z; if (wx * wx + wz * wz > s.heal[2] * s.heal[2] * .8) return void this.go(u, w.x, w.z, mv * dt); u.care = null; }
      if (q > lim) { u.still += dt; if (u.still > AI.idle) { u.still = 0; u.free = 2.5; } return; }
    }
    // manter formação: até o primeiro contato todo mundo anda no passo da linha de frente
    let k = 1; if (!this.contact && S.order === 'form' && S.fn) { if (mv > S.pace * this.mS) k = S.pace * this.mS / mv; if (s.frontl && q > S.fq + 3) k *= .6; }
    u.x += u.fx * st * k; u.z += u.fz * st * k;
  }
  // ---------- magias futuras ----------
  castSpell(si, id, x, z) {
    const D = SPELLS[id], S = this.sides[si]; if (!D || !S || this.done || (S.sp[id] || 0) >= D.max) return false;
    S.sp[id] = (S.sp[id] || 0) + 1;
    const [cx, cz] = D.target === 'area' ? snapArea(D.area, x, z, this.plat) : [0, 0], half = D.area * SQ / 2;
    this.ev.push({ k: 'magic', id, x: cx, z: cz, half, pid: S.pid, side: si });
    if (D.start) D.start(this, si, cx, cz);
    if (D.dur > 0) this.spells.push({ D, si, x: cx, z: cz, half, t: D.dur });
    return true;
  }
  spellStep(dt) {
    for (let i = 0; i < this.spells.length; i++) { const f = this.spells[i]; f.t -= dt; if (f.D.tick) f.D.tick(this, f, dt); if (f.t <= 0) { this.spells.splice(i--, 1); if (f.D.end) f.D.end(this, f); } }
  }
  // Gata Pretinha: inimigos perto dela largam o alvo e vão nela
  taunter(u) {
    if (!this.pets) return null;
    for (const e of this.units) if (!e.dead && e.side !== u.side && e.s.taunt) { const dx = e.x - u.x, dz = e.z - u.z; if (dx * dx + dz * dz <= e.s.taunt * e.s.taunt) return e; }
    return null;
  }
  // bicho do Petlove some quando acaba o tempo (não conta abate para ninguém)
  expire(u) { u.dead = true; this.ndead++; this.sides[u.side].alive--; this.ev.push({ k: 'die', x: u.x, z: u.z, sz: .4, pet: 1 }); }
  petlove(si) {
    const S = this.sides[si]; if (!S || this.done) return;
    const pool = PETS.slice(), pick = []; this.pets = 1;
    for (let i = 0; i < PET_N; i++) pick.push(pool.splice(Math.floor(this.rng() * pool.length), 1)[0]);
    let ax = S.sign * (this.plat.hx * .5), az = 0, n = 0;
    for (const a of this.units) if (!a.dead && a.side === si && a.life === undefined) { if (!n) { ax = 0; az = 0; } ax += a.x; az += a.z; n++; }
    if (n) { ax /= n; az /= n; }
    for (const P of pick) {
      if (!P.s) P.s = finish(Object.assign({ name: P.n, pet: P.k }, P.u), P.k);
      const u = this.add({ s: P.s, value: 0 }, si, ax + (this.rng() * 2 - 1) * 2, az + (this.rng() * 2 - 1) * 2); u.life = PET_TIME;
    }
    this.ev.push({ k: 'spell', h: 'pet', x: ax, z: az, pid: S.pid, side: si, txt: 'Petlove! ' + pick.map(p => p.n).join(' + ') });
  }
  // Robôs: miram onde há mais inimigos juntos.
  autoCast(si) { const p = this.autoAim(si); if (p) this.cast(si, p[0], p[1]); }
  autoAim(si) {
    const es = this.units.filter(e => !e.dead && e.side !== si); if (!es.length) return null;
    let best = es[0], bn = -1;
    for (const a of es) { let n = 0; for (const b of es) { const dx = a.x - b.x, dz = a.z - b.z; if (dx * dx + dz * dz < 36) n++; } if (n > bn) { bn = n; best = a; } }
    return [best.x, best.z];
  }
  inArea(si, cx, cz, half) { return this.units.filter(e => !e.dead && e.side !== si && Math.abs(e.x - cx) <= half && Math.abs(e.z - cz) <= half); }
  cast(si, x, z) {
    const S = this.sides[si]; if (!S || S.used || !HEROES[S.hero] || this.done) return false;
    S.used = true;
    const h = S.hero, O = this.sides[1 - si], H = HEROES[h];
    const [cx, cz] = areaCenter(h, x, z, this.plat), half = H.area * SQ / 2;
    if (h === 'miguel') {
      for (const e of this.inArea(si, cx, cz, half)) { e.stun = Math.max(e.stun, 2); e.slow = 2; e.rc = Math.max(e.rc, 2 + MARE.resist); }
      this.ev.push({ k: 'spell', h, x: cx, z: cz, half, pid: S.pid, side: si });
    } else if (h === 'igor') {
      let card = Math.floor(this.rng() * 4), txt = '';
      if (card >= 2 && (O.pid < 0 || S.pid < 0 || S.stole)) card = 1;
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
      S.web = 5; S.wx = cx; S.wz = cz; S.whalf = half; S.wleft = Math.min(24, Math.max(10, n * 2)); S.wdmg = this.late ? 50 : 28; S.wacc = 0;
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
      this.codes.splice(i, 1); this.ev.push({ k: 'code', x: c.x, z: c.z });
      for (const e of this.units) if (!e.dead && e.side !== c.side && Math.abs(e.x - c.qx) <= SQ / 2 && Math.abs(e.z - c.qz) <= SQ / 2) this.dmg(e, c.d, c.src);
    }
  }
  peasants(dt) {
    if (this.boss) return;
    this.spawnT -= dt; if (this.spawnT > 0) return;
    this.wave++; this.spawnT = 2.5;
    const S = this.sides[1]; if (S.alive > 80) return;
    const n = 5 + this.wave;
    for (let i = 0; i < n; i++) {
      const roll = this.rng() * this.wave;
      const k = roll > 9 ? 2 : (roll > 4 ? 1 : 0);
      const H = HORDES[this.pve && this.pve.k], P = (H && H.list || PEASANTS)[k];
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
    for (let i = this.pending.length - 1; i >= 0; i--) { const c = this.pending[i]; if (c.tick <= this.tick) { this.pending.splice(i, 1); const A = this.arenas[c.a]; if (A) { if (c.pet) A.petlove(c.side); else if (c.spell) A.castSpell(c.side, c.spell, c.x, c.z); else A.cast(c.side, c.x, c.z); } } }
    this.t += dt; let all = true;
    for (const a of this.arenas) { a.step(dt); if (!a.done) all = false; }
    this.done = all;
  }
}

// ---------------- Partida (só roda no anfitrião) ----------------
const flo = v => Math.floor(v + 1e-6); // arredonda para baixo sem tropeçar em 29.999999
function median(a) { const b = a.slice().sort((x, y) => x - y), n = b.length; return n ? (n % 2 ? b[(n - 1) / 2] : (b[n / 2 - 1] + b[n / 2]) / 2) : 0; }
function armyPts(p) { const f = FACTIONS[p.faction]; let v = 0; if (!f) return 0; for (const sq of f.squads) v += (p.squads[sq.k] || 0) * sq.cost; return v; }
function desc(p) { return { pid: p.pid, faction: p.faction, hero: p.hero, squads: Object.assign({}, p.squads), cells: Object.assign({}, p.cells), upg: p.upg.slice(), champs: Object.assign({}, p.champs), order: p.order, obj: p.obj && !p.objRes ? p.obj : '', merc: p.merc || '' }; }
// Primeiro quadrado livre que combina com a tropa: corpo a corpo na frente, distância no meio, cerco atrás.
function autoCell(p, sq) {
  const pref = sq.u.range < 2 ? 0 : (sq.u.range >= 12 ? 6 : 3), order = [];
  for (let k = 0; k < GRID.cols; k++) { const c1 = pref + k, c2 = pref - k; if (c1 < GRID.cols) order.push(c1); if (k && c2 >= 0) order.push(c2); }
  const rows = []; for (let k = 0; k < GRID.rows; k++) rows.push(k); rows.sort((a, b) => Math.abs(a - 5.5) - Math.abs(b - 5.5) || a - b);
  for (const col of order) for (const row of rows) { const c = row * GRID.cols + col; if (p.cells[c] === undefined) return c; }
  return -1;
}
const sellValue = sq => flo(sq.cost * ECON.sell);
// O que um exército tem de mais: usado pelos robôs para escolher tropas e ordem. Vale 0 a 1 em cada item
function armyShape(faction, squads) {
  const f = FACTIONS[faction], o = { horde: 0, back: 0, big: 0, mob: 0 }; let tot = 0; if (!f) return o;
  for (const q of f.squads) {
    const v = (squads[q.k] || 0) * q.cost; if (!v) continue; tot += v; const R = ROLES[q.k];
    if (q.count >= 5 && q.u.hp < 160) o.horde += v; if (q.u.hp >= 900) o.big += v;
    if (R[0] === 'cav' || R[0] === 'ass') o.mob += v; else if (q.u.range >= 2) o.back += v;
  }
  if (tot) for (const k in o) o[k] /= tot; return o;
}
// quanto uma tropa combina contra o que o próximo rival mostrou na última luta (1 = neutro)
function fit(q, foe) {
  if (!foe) return 1; const u = q.u, R = ROLES[q.k]; let m = 1;
  if (u.splash || u.bounce) m += .6 * foe.horde;
  if (R[0] === 'cav' || R[0] === 'ass') m += .5 * foe.back;
  if (R[0] === 'inf' || R.includes('tan')) m += .4 * foe.mob;
  if (u.range >= 7 && !u.heal) m += .5 * foe.big;
  return m;
}

class Game {
  constructor(opts) {
    this.emit = opts.emit || (() => {});
    this.rand = opts.rand || Math.random;
    this.opts = Object.assign({}, OPTS, opts.opts); if (opts.donation !== undefined) this.opts.donation = !!opts.donation;
    this.slots = Array(8).fill(null); this.speed = opts.speed || 1; this.now = 0; this.lastEmit = 0; this.jo = 0;
    this.remap = opts.remap || (() => {}); this.leader = 0;
    // lob = sala configurável (humanos + robôs). Sem ela, a partida completa 8 lugares com robôs
    this.lob = opts.lobby ? { humans: 1, bots: 7, online: false, colors: Array(8).fill(true) } : null;
    this.reset(); if (this.lob) { this.setSeats(opts.lobby.humans, opts.lobby.bots); this.lob.online = !!opts.lobby.online; this.syncBots(); }
  }
  reset() {
    this.phase = 'lobby'; this.step = -1; this.deadline = 0; this.mu = []; this.battle = null; this.champion = -1; this.dirty = true;
    this.br = null; this.h2h = {}; this.h2n = {}; this.mods = {}; this.pves = {}; this.casts = []; this.eco = []; this.f0 = 0; this.go = 0;
  }
  newPlayer(pid, name, faction, bot) {
    return { pid, name: String(name || PCN[pid]).slice(0, 16), color: PCOL[pid], col: pid, pick: this.lob ? 'rand' : pid, faction: faction || 'rand', bot: !!bot, gold: 0, blood: 0, bloodTotal: 0, pvp: 0, pts: 0, tie: 0,
      squads: {}, cells: {}, hero: 'rand', upg: [], champs: {}, gain: 0, kills: 0, comp: 0, eco: null, elim: false, out: false, place: 0, ready: !!bot, hist: [], wins: 0,
      order: 'form', obj: '', objRes: '', merc: '', mercDone: false, seen: null, tok: '', away: false, gone: false, emT: -1e9, jo: bot ? 0 : ++this.jo, off: false, offAt: 0, syn: false, ld: !!bot, grace: 0 };
  }
  addHuman(name, faction, tok) {
    if (this.phase !== 'lobby') return -1; if (this.lob && this.humans().length >= this.lob.humans) return -1;
    const pid = this.slots.indexOf(null); if (pid < 0) return -1;
    this.slots[pid] = this.newPlayer(pid, name, faction, false); this.slots[pid].tok = lock(tok); this.dirty = true; return pid;
  }

  // ---------- sala de espera ----------
  humans() { return this.slots.filter(p => p && !p.bot); }
  // muda as vagas. Devolve '' ou o motivo da recusa
  setSeats(h, b) {
    const L = this.lob, ok = (v, a, z) => Number.isInteger(v) && v >= a && v <= z;
    if (!L || !ok(h, 1, LOBBY.max) || !ok(b, 0, LOBBY.max - 1)) return 'Quantidade inválida.';
    if (h + b > LOBBY.max) return 'O máximo é de ' + LOBBY.max + ' participantes, somando pessoas e bots.';
    if (h + b < LOBBY.min) return 'São necessários pelo menos ' + LOBBY.min + ' participantes.';
    if (h < this.humans().length) return 'Já há mais pessoas na sala do que isso.';
    if (L.colors.filter(Boolean).length < h + b) return 'Há menos cores liberadas do que participantes.';
    L.humans = h; L.bots = b; this.syncBots(); return '';
  }
  syncBots() {
    const bots = this.slots.filter(p => p && p.bot);
    while (bots.length > this.lob.bots) this.slots[bots.pop().pid] = null;
    while (bots.length < this.lob.bots) { const i = this.slots.lastIndexOf(null); if (i < 0) break; const nm = BOTN.find(n => !this.slots.some(p => p && p.name === 'Bot ' + n)); bots.push(this.slots[i] = this.newPlayer(i, 'Bot ' + nm, 'rand', true)); }
    this.dirty = true;
  }
  // regras compartilhadas mudaram: todo mundo confirma de novo
  unready(msg) { let had = false; for (const p of this.humans()) { had = had || p.ready; p.ready = false; } this.dirty = true; if (had || msg) this.emit({ t: 'rules', m: msg || LOBBY.msg }); }
  // tudo o que impede o começo agora. Lista vazia = pode começar
  blocks() {
    const L = this.lob, B = []; if (!L) return B; const P = this.players, H = this.humans(), n = L.humans + L.bots, on = H.filter(p => !p.off);
    if (this.phase !== 'lobby') B.push('A partida já está começando.');
    if (n < LOBBY.min || n > LOBBY.max || P.length > n || P.length - H.length !== L.bots) B.push('A quantidade de participantes é inválida.');
    for (const p of H) if (p.off) B.push(p.name + ' está desconectado e ainda ocupa uma vaga.');
    const miss = L.humans - H.length; if (miss > 0) B.push(miss === 1 ? 'Falta 1 jogador entrar na sala.' : 'Faltam ' + miss + ' jogadores entrarem na sala.');
    if (on.some(p => !p.syn)) B.push('A sala ainda está sincronizando.');
    const nr = on.filter(p => !p.ready).length; if (nr) B.push(nr === 1 ? 'Falta 1 jogador ficar pronto.' : 'Faltam ' + nr + ' jogadores ficarem prontos.');
    const c = P.map(p => p.pick).filter(k => k !== 'rand'); if (new Set(c).size !== c.length || c.some(k => !L.colors[k])) B.push('Há conflito de cores.');
    if (L.colors.filter(Boolean).length < n) B.push('Há menos cores liberadas do que participantes.');
    if (P.some(p => !(FACTIONS[p.faction] || p.faction === 'rand') || !(HEROES[p.hero] || p.hero === 'rand'))) B.push('Há uma escolha inválida.');
    if (![1, 2, 3].includes(this.speed)) B.push('A velocidade é inválida.');
    return B;
  }
  lobbyAct(p, a) {
    const L = this.lob, lead = p.pid === this.leader, own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k), t = a.type;
    const set = (k, v) => { if (p[k] === v) return ''; p[k] = v; p.ready = false; this.dirty = true; return ''; };
    const freeCol = (k, me) => Number.isInteger(k) && k >= 0 && k < 8 && L.colors[k] ? (this.slots.some(q => q && q !== me && q.pick === k) ? 'Essa cor já foi escolhida.' : '') : 'Essa cor não está disponível.';
    if (t === 'synced') { if (!p.syn) { p.syn = true; this.dirty = true; } return ''; }
    if (t === 'faction') return own(FACTIONS, a.f) || a.f === 'rand' ? set('faction', a.f) : 'Facção inválida.';
    if (t === 'hero') return own(HEROES, a.h) || a.h === 'rand' ? set('hero', a.h) : 'Herói inválido.';
    if (t === 'color') { if (a.c === 'rand') return set('pick', 'rand'); const e = freeCol(a.c, p); return e || set('pick', a.c); }
    if (t === 'allrand') { set('hero', 'rand'); set('faction', 'rand'); return set('pick', 'rand'); }
    if (t === 'name') { if (typeof a.n === 'string' && a.n.trim()) { p.name = a.n.trim().slice(0, 16); this.dirty = true; } return ''; }
    if (t === 'ready') { const v = a.v === undefined ? !p.ready : a.v === true; if (v && !p.syn) return 'A sala ainda está sincronizando.'; p.ready = v; this.dirty = true; return ''; }
    if (!['seats', 'opt', 'speed', 'colors', 'botcolor', 'kick', 'start'].includes(t)) return 'Pedido desconhecido.';
    if (!lead) return 'Só o líder da sala pode fazer isso.';
    if (t === 'seats') { if (a.h === L.humans && a.b === L.bots) return ''; const e = this.setSeats(a.h, a.b); if (!e) this.unready(); return e; }
    if (t === 'opt') { if (!own(OPTS, a.k) || typeof a.v !== 'boolean') return 'Regra inválida.'; if (this.opts[a.k] !== a.v) { this.opts[a.k] = a.v; this.unready(); } return ''; }
    if (t === 'speed') { if (![1, 2, 3].includes(a.v)) return 'Velocidade inválida.'; if (this.speed !== a.v) { this.speed = a.v; this.unready(); } return ''; }
    if (t === 'colors') {
      if (!Number.isInteger(a.c) || a.c < 0 || a.c > 7 || typeof a.on !== 'boolean') return 'Cor inválida.'; if (L.colors[a.c] === a.on) return '';
      if (!a.on && L.colors.filter(Boolean).length <= L.humans + L.bots) return 'É preciso ter pelo menos uma cor por participante.';
      L.colors[a.c] = a.on; this.dirty = true; const q = !a.on && this.slots.find(q => q && q.pick === a.c); if (q) { q.pick = 'rand'; if (!q.bot) this.unready(); } return '';
    }
    if (t === 'botcolor') { const q = this.slots[a.pid]; if (!q || !q.bot) return 'Só dá para escolher a cor dos bots.'; if (a.c !== 'rand') { const e = freeCol(a.c, q); if (e) return e; } q.pick = a.c; this.dirty = true; return ''; }
    if (t === 'kick') { const q = this.slots[a.pid]; if (!q || q.bot || !q.off) return 'Só dá para liberar a vaga de quem caiu.'; this.slots[q.pid] = null; this.dirty = true; return ''; }
    const B = this.blocks(); if (B.length) return B[0];
    this.load0(this.now); return '';
  }
  // começo da partida: trava a sala, sorteia o que ficou aleatório e espera todos carregarem
  load0(now) {
    this.phase = 'loading'; this.go = 0; this.deadline = now + LOBBY.load; for (const p of this.slots) if (p) p.ld = p.bot;
    this.draw(); this.dirty = true; this.lastEmit = 0;
  }
  // deu errado antes de começar: a sala volta inteira para a espera
  abort(msg) {
    if (this.phase !== 'loading') return; this.phase = 'lobby'; this.go = 0; while (this.slots.length < 8) this.slots.push(null);
    for (const p of this.slots) if (p) { p.faction = p.pf; p.hero = p.ph; p.pick = p.pc; p.ld = p.bot; }
    this.unready(msg); this.lastEmit = 0;
  }
  // sorteio único de facção, herói e cor, e lugares seguidos (pessoas primeiro, robôs depois)
  draw() {
    const keys = Object.keys(FACTIONS), hk = Object.keys(HEROES), R = this.rand;
    if (this.lob) {
      const o = this.humans().concat(this.slots.filter(p => p && p.bot)), map = {}, lead = this.slots[this.leader];
      o.forEach((p, i) => { map[p.pid] = i; p.pid = i; }); this.slots = o; this.leader = lead ? lead.pid : 0; this.remap(map);
    } else for (let i = 0; i < 8; i++) if (!this.slots[i]) this.slots[i] = this.newPlayer(i, 'Bot ' + BOTN[i], 'rand', true);
    for (const p of this.slots) { p.pf = p.faction; if (!FACTIONS[p.faction]) p.faction = keys[Math.floor(R() * keys.length)]; }
    for (const p of this.slots) { p.ph = p.hero; if (!HEROES[p.hero]) p.hero = hk[Math.floor(R() * hk.length)]; }
    const free = []; for (let c = 0; c < 8; c++) if ((!this.lob || this.lob.colors[c]) && !this.slots.some(p => p.pick === c)) free.push(c);
    for (const p of this.slots) { p.pc = p.pick; p.col = p.pick === 'rand' ? free.splice(Math.floor(R() * free.length), 1)[0] : p.pick; p.color = PCOL[p.col]; }
  }
  // cópia completa da partida para quem vai assumir se o líder sair. As chaves vão só como resumo
  save(now) {
    const o = {}; for (const k of ['phase', 'step', 'opts', 'lob', 'leader', 'mu', 'br', 'h2h', 'h2n', 'mods', 'pves', 'casts', 'champion', 'speed', 'jo', 'f0', 'slots']) o[k] = this[k];
    o.left = this.deadline - now; if (this.phase === 'battle') { o.spec = this.battle.spec; o.tick = this.battle.tick; } return o;
  }
  // assume a partida: pid é o novo líder. gone = o líder antigo saiu de propósito
  static load(o, args, pid, now, live, gone) {
    const g = new Game(args), old = o.leader; o = JSON.parse(JSON.stringify(o)); for (const k in o) if (!['left', 'spec', 'tick'].includes(k)) g[k] = o[k];
    g.now = now; g.deadline = now + o.left; g.leader = pid; g.dirty = true;
    if (o.phase === 'loading') { g.phase = 'loading'; g.abort('O líder saiu durante o carregamento. Confirme novamente que está pronto.'); }
    if (g.phase === 'lobby') { for (const p of g.humans()) { p.ready = false; if (p.pid !== pid) { p.off = true; p.offAt = now; p.syn = false; } } if (gone && old !== pid) g.slots[old] = null; }
    else for (const p of g.slots) if (p.pid !== pid && !p.bot && !p.gone) { if (p.elim || g.phase === 'end') { p.gone = true; continue; } p.bot = p.away = true; p.nm0 = p.name; p.name += ' (bot)'; p.grace = now + LOBBY.grace; }
    if (g.phase === 'battle') { if (live && live.spec.seed === o.spec.seed) g.battle = live; else { g.battle = new Battle(o.spec); for (const c of g.casts) g.battle.queueCast(c); while (g.battle.tick < o.tick && !g.battle.done) g.battle.step(DT); } g.bLast = now; g.bAcc = 0; }
    return g;
  }
  // bye = saiu de propósito. Quem só caiu na sala guarda a vaga por um tempo
  leave(pid, bye) {
    const p = this.slots[pid]; if (!p || p.away || p.gone) return;
    if (this.phase === 'loading') this.abort(p.name + (bye ? ' saiu' : ' caiu') + ' durante o carregamento. Confirme novamente que está pronto.');
    if (this.phase === 'lobby') { if (this.lob && !bye) { p.off = true; p.offAt = this.now; p.ready = p.syn = false; } else this.slots[pid] = null; }
    else if (p.elim || this.phase === 'end') { p.gone = true; this.log([{ p: pid }, ' saiu da sala. O resultado dele fica guardado.']); }
    else {
      p.bot = p.away = true; p.nm0 = p.name; p.name = p.name + ' (bot)';
      this.log([{ p: pid }, ' caiu; um bot cuida do exército até ele voltar.']); if (this.phase === 'prep') this.botThink(p);
    }
    this.dirty = true;
  }
  // Volta de quem caiu: só com a chave criada quando entrou na sala. Devolve a vaga ou -1
  rejoin(tok) {
    if (!tok || this.phase === 'loading') return -1; const h = lock(tok);
    const p = this.slots.find(q => q && q.tok && q.tok === h); if (!p) return -1;
    if (this.phase === 'lobby') { p.off = p.ready = p.syn = false; this.dirty = true; return p.pid; }
    if (p.away) { p.bot = p.away = false; p.grace = 0; p.name = p.nm0; if (this.phase === 'prep') p.ready = false; }
    p.gone = false; this.log([{ p: p.pid }, ' voltou para a partida.']); this.dirty = true; return p.pid;
  }
  // o que um cliente precisa para montar a luta em andamento: receita, poderes já usados e até onde andou
  syncPack() { return this.battle && this.phase === 'battle' ? { t: 'sync', spec: this.battle.spec, casts: this.casts.slice(), tick: this.battle.tick } : null; }
  // Revanche: mesma sala, mesmas pessoas e opções, tudo o mais do zero
  rematch() {
    const old = this.slots; this.reset(); const back = p => { const n = this.newPlayer(p.pid, p.name, p.pf || p.faction, p.bot); n.hero = p.ph || p.hero; n.tok = p.tok; n.jo = p.jo; if (p.pc !== undefined) n.pick = p.pc; n.syn = true; return n; };
    this.slots = old.map(p => !p || p.gone || p.away || p.bot && !this.lob ? null : back(p)); while (this.slots.length < 8) this.slots.push(null); if (this.lob) this.syncBots();
  }
  get players() { return this.slots.filter(Boolean); }
  log(m) { this.emit({ t: 'log', m }); }
  start(now) { this.draw(); this.begin(now); }
  begin(now) {
    const N = this.slots.length; this.f0 = N <= 2 ? 2 : N <= 4 ? 1 : 0; // chave: final direta, semifinais ou quartas
    for (const p of this.slots) { p.off = false; p.ready = false; }
    // sorteios da partida, todos decididos agora: desempate absoluto, modificadores e eventos bônus
    const x = this.xr = mulberry(Math.floor(this.rand() * 2147483647)), draw = a => a.splice(Math.floor(x() * a.length), 1)[0];
    const T = this.slots.map((p, i) => i); for (const p of this.slots) p.tie = draw(T);
    const M = Object.keys(MODS); for (const r of MOD_ROUNDS) { const k = draw(M); this.mods[r] = this.opts.mods ? k : 'trad'; }
    const k1 = draw(PVE.bonus1.slice()), k2 = draw(PVE.bonus2.filter(k => k !== k1)), b = Math.floor(x() * BOSS.list.length);
    this.pves = this.opts.pve ? { 1: { k: k1 }, 2: { k: k2, b } } : { 1: { k: 'campo' }, 2: { k: 'campo' } };
    this.log(['O Torneio Carmesim começou! Vitórias valem ', { c: 'pontos' }, ' para a chave final; ', { c: 'Sangue' }, ' compra melhorias e campeões.']);
    this.nextStep(now);
  }
  // rodízio para qualquer número de jogadores. Se for ímpar, [x] sozinho enfrenta a sombra de outro exército
  roundRobin(r) {
    const N = this.slots.length, M = N + N % 2, k = M - 1, a = [], out = []; for (let i = 0; i < k; i++) a.push((i + r) % k);
    for (let i = 0; i < M / 2; i++) out.push((i ? [a[i], a[k - i]] : [k, a[0]]).filter(q => q < N));
    return out;
  }
  shadowOf(p, r) { const N = this.slots.length; return (p + 1 + r % (N - 1)) % N; }
  modOf(step) { const s = SCHEDULE[step]; return s && s.t === 'vs' && this.mods[s.r] || 'trad'; }
  pveOf(step) { const s = SCHEDULE[step]; return s && s.t === 'bonus' ? this.pves[s.r] : null; }
  objOpen() { const s = SCHEDULE[this.step]; return this.opts.obj && !!s && s.t === 'vs' && s.r === OBJ.round; }
  merchOpen() { const s = SCHEDULE[this.step]; return this.opts.merch && !!s && s.t === 'vs' && s.r === MERCH.round; }
  // Classificação: pontos; Sangue bruto das rodadas; confronto direto (só entre dois); sorteio do início
  ranking() {
    const a = this.slots.slice().sort((p, q) => q.pts - p.pts || q.pvp - p.pvp || p.tie - q.tie);
    for (let i = 0; i < a.length; i++) {
      let j = i; while (j + 1 < a.length && a[j + 1].pts === a[i].pts && a[j + 1].pvp === a[i].pvp) j++;
      if (j === i + 1) { const w = this.h2h[Math.min(a[i].pid, a[j].pid) + '-' + Math.max(a[i].pid, a[j].pid)]; if (w === a[j].pid) { const t = a[i]; a[i] = a[j]; a[j] = t; } }
      i = j;
    }
    return a.map(p => p.pid);
  }
  nextStep(now) {
    this.step++; this.battle = null; this.casts = [];
    while (SCHEDULE[this.step] && SCHEDULE[this.step].t === 'final' && SCHEDULE[this.step].r < this.f0) this.step++;
    if (this.step >= SCHEDULE.length) return this.end(now);
    const s = SCHEDULE[this.step];
    for (const p of this.slots) { p.ready = false; p.hist = []; p.gain = 0; p.kills = 0; p.comp = 0; p.eco = null; }
    if (s.t === 'vs') {
      const g = GOLD[s.r - 1], M = MODS[this.modOf(this.step)];
      for (const p of this.slots) p.gold += g;
      this.mu = this.roundRobin(s.r - 1).map((pr, i) => pr.length > 1 ? { plat: i * 2, p: pr } : { plat: i * 2, p: pr, gh: this.shadowOf(pr[0], s.r - 1) });
      this.log(['Prepare-se para a ', { c: stepLabel(s) }, '. Você recebeu ' + g + ' de ouro.']);
      if (this.opts.mods && MOD_ROUNDS.includes(s.r)) this.log(['Modificador desta rodada, igual para todos: ', { c: M.n }, '. ' + M.d]);
      if (this.objOpen()) this.log([{ c: 'Objetivo secundário:' }, ' escolha 1 na loja, se quiser. Só nesta rodada.']);
      if (this.merchOpen()) this.log([{ c: 'O Mercador errante chegou!' }, ' Uma compra por jogador, só nesta preparação.']);
    } else if (s.t === 'bonus') {
      this.mu = this.slots.map((p, i) => ({ plat: i, p: [i] })); const E = pveInfo(this.pveOf(this.step));
      this.log([{ c: E.n + '!' }, ' ' + E.d]);
    } else {
      if (s.r === this.f0) {
        const o = this.ranking(), P = (x, y) => [o[x], o[y]].filter(q => q !== undefined), N = o.length;
        this.br = { seeds: o, rounds: N > 4 ? [[P(0, 7), P(3, 4), P(1, 6), P(2, 5)]] : N > 2 ? [[], [P(0, 3), P(1, 2)]] : [[], [], [P(0, 1)]], cons: Array.from({ length: this.f0 }, () => []) };
        this.log([{ c: 'Torneio final!' }, ' Gaste seu Sangue em campeões. ' + (N === 8 ? 'Chave pela classificação: 1º contra 8º, 2º contra 7º, 3º contra 6º, 4º contra 5º.' : N > 2 ? 'Chave pela classificação: os primeiros pegam os últimos' + (N === 4 ? '.' : ', e quem ficar sem rival passa direto.') : 'Os dois disputam o título.')]);
      }
      // cada par vira uma luta; quem está sozinho no par passa direto e só arruma o exército
      const M = this.br.rounds[s.r], K = this.br.cons[s.r - 1] || [], E = [], add = (pr, plat, k, lab, j) => { if (pr.length) E.push(pr.length > 1 ? { plat, p: pr, k, lab, j } : { plat, p: pr, k, lab: 'Passe livre', j, bye: 1 }); };
      if (s.r === 0) M.forEach((pr, i) => add(pr, [0, 2, 4, 6][i], 'q', 'Quartas', i));
      else if (s.r === 1) { M.forEach((pr, i) => add(pr, [2, 6][i], 's', 'Semifinal', i)); K.forEach((pr, i) => add(pr, [0, 4][i], 'c', 'Consolação', i)); }
      else { M.forEach(pr => add(pr, 8, 'f', 'Grande final', 0)); K.forEach((pr, i) => { if (pr.length > 1) add(pr, [2, 4, 6][i], 't' + (3 + i * 2), (3 + i * 2) + 'º lugar', i); }); }
      this.mu = E.filter(m => !m.bye).concat(E.filter(m => m.bye));
      if (s.r > this.f0) this.log(['Prepare-se: ', { c: FINAL_N[s.r] }, '!' + (this.mu.some(m => m.k === 'c' || m.k[0] === 't') ? ' Quem perdeu continua na disputa pelos outros lugares.' : '')]);
    }
    this.phase = 'prep';
    this.deadline = now + prepTime(this.step, s.t === 'final' && s.r === this.f0) * 1000 / Math.max(1, this.speed * .75) + 5000;
    for (const p of this.slots) if (p.bot && !p.elim) this.botThink(p);
    this.dirty = true;
  }
  // ---------- gastos de Sangue ----------
  // Todo gasto passa por aqui: só mexe no Sangue disponível, nunca no acumulado nem nos pontos
  spend(p, v) { if (!(v >= 0) || p.blood < v) return false; p.blood -= v; this.dirty = true; return true; }
  arenaOf(pid) { const B = this.battle; if (!B) return null; const a = B.arenas.findIndex(A => !A.done && A.sides.some(S => S.pid === pid)); return a < 0 ? null : { a, si: B.arenas[a].sides.findIndex(S => S.pid === pid) }; }
  sendCast(c) { this.battle.queueCast(c); this.casts.push(c); this.emit({ t: 'cast', c }); }
  usePet(p, tick) {
    const B = this.battle; if (!B || p.hero !== 'igor' || p.petUsed || p.elim) return false;
    const w = this.arenaOf(p.pid); if (!w || !this.spend(p, PET_COST)) return false;
    p.petUsed = true; this.sendCast({ tick: Math.max(B.tick + 3, tick || 0), a: w.a, side: w.si, pet: 1 });
    this.log([{ p: p.pid }, ' usou o ', { c: 'Petlove' }, ' (-' + PET_COST + ' de Sangue)!']);
    return true;
  }
  useCast(p, x, z) {
    const w = this.arenaOf(p.pid), B = this.battle; if (!w) return false;
    if (B.arenas[w.a].sides[w.si].used || B.pending.some(c => c.a === w.a && c.side === w.si && !c.pet && !c.spell)) return false;
    this.sendCast({ tick: B.tick + 3, a: w.a, side: w.si, x: +x || 0, z: +z || 0 }); return true;
  }
  // Magias futuras: o anfitrião confere condição, limite e Sangue antes de mandar para todos
  useSpell(p, id, x, z) {
    const D = Object.prototype.hasOwnProperty.call(SPELLS, id) ? SPELLS[id] : null, B = this.battle; if (!D || p.elim || this.phase !== D.when) return false;
    if (D.heroes && !D.heroes.includes(p.hero) || D.can && !D.can(this, p)) return false;
    const w = this.arenaOf(p.pid); if (!w) return false;
    const n = (B.arenas[w.a].sides[w.si].sp[id] || 0) + B.pending.filter(c => c.spell === id && c.a === w.a && c.side === w.si).length;
    if (n >= D.max || !this.spend(p, D.cost)) return false;
    this.sendCast({ tick: B.tick + 3, a: w.a, side: w.si, spell: id, x: +x || 0, z: +z || 0 }); return true;
  }
  finalOpen() { const s = SCHEDULE[this.step]; return !!s && s.t === 'final'; }
  apply(pid, a) {
    const p = this.slots[pid]; if (!p || !a || typeof a.type !== 'string') return;
    if (a.type === 'emote') {
      if (!this.opts.emotes || this.phase === 'lobby' || !Object.prototype.hasOwnProperty.call(EMOTES.list, a.k) || this.now - p.emT < EMOTES.cd * 1000) return;
      p.emT = this.now; this.emit({ t: 'emote', pid, k: a.k }); return;
    }
    if (this.phase === 'loading') { if (a.type === 'loaded' && !p.ld) { p.ld = true; this.dirty = true; } return; }
    if (this.phase === 'lobby') {
      if (this.lob) return this.lobbyAct(p, a);
      if (a.type === 'faction' && (FACTIONS[a.f] || a.f === 'rand')) p.faction = a.f;
      if (a.type === 'hero' && (HEROES[a.h] || a.h === 'rand')) p.hero = a.h;
      if (a.type === 'name' && typeof a.n === 'string') p.name = a.n.slice(0, 16) || p.name;
      this.dirty = true; return;
    }
    if (this.phase === 'battle') {
      if (p.elim) return;
      if (a.type === 'pet') this.usePet(p); else if (a.type === 'cast') this.useCast(p, a.x, a.z); else if (a.type === 'spell') this.useSpell(p, a.id, a.x, a.z);
      return;
    }
    if (this.phase !== 'prep' || p.elim) return;
    const f = FACTIONS[p.faction], okCell = c => Number.isInteger(c) && c >= 0 && c < NCELLS;
    if (a.type === 'buy') {
      const sq = f.squads.find(q => q.k === a.k);
      let c = okCell(a.c) && p.cells[a.c] === undefined ? a.c : -1;
      if (sq && c < 0) c = autoCell(p, sq);
      if (sq && c >= 0 && p.gold >= sq.cost) this.buySquad(p, sq, c);
    } else if (a.type === 'sell') {
      this.sellSquad(p, a.c);
    } else if (a.type === 'move') {
      if (okCell(a.from) && okCell(a.to) && p.cells[a.from] !== undefined && a.from !== a.to) { this.swap(p, a.from, a.to); p.hist.push(['move', a.from, a.to]); }
    } else if (a.type === 'order') {
      if (Object.prototype.hasOwnProperty.call(ORDERS, a.k)) p.order = a.k;
    } else if (a.type === 'obj') {
      if (this.objOpen() && (a.k === '' || Object.prototype.hasOwnProperty.call(OBJ.list, a.k))) p.obj = a.k;
    } else if (a.type === 'merc') {
      this.buyMerc(p, a.k);
    } else if (a.type === 'upg') {
      const u = f.upg.find(q => q.k === a.k);
      if (u && p.upg.indexOf(u.k) < 0 && this.spend(p, u.cost)) { p.upg.push(u.k); p.hist.push(['upg', u.k, u.cost]); }
    } else if (a.type === 'champ') {
      const ch = CHAMP[a.k];
      let c = okCell(a.c) && p.cells[a.c] === undefined ? a.c : -1;
      if (ch && c < 0) c = autoCell(p, ch);
      if (ch && (!ch.fac || ch.fac === p.faction) && c >= 0 && this.finalOpen() && this.spend(p, ch.cost)) { p.champs[ch.k] = (p.champs[ch.k] || 0) + 1; p.cells[c] = 'c:' + ch.k; p.hist.push(['champ', ch.k, ch.cost, c]); }
    } else if (a.type === 'undo') this.undo(p);
    else if (a.type === 'ready') p.ready = !p.ready;
    this.dirty = true;
  }
  buySquad(p, sq, c) { p.gold -= sq.cost; p.squads[sq.k] = (p.squads[sq.k] || 0) + 1; p.cells[c] = sq.k; p.hist.push(['buy', sq.k, sq.cost, c]); }
  sellSquad(p, c) {
    if (!Number.isInteger(c) || c < 0 || c >= NCELLS || this.phase !== 'prep') return false;
    const k = p.cells[c], sq = FACTIONS[p.faction].squads.find(q => q.k === k); if (!sq || !(p.squads[k] > 0)) return false; // campeões ('c:...') não entram aqui
    const v = sellValue(sq); p.gold += v; if (!--p.squads[k]) delete p.squads[k]; delete p.cells[c]; p.hist.push(['sell', k, v, c]); this.dirty = true; return true;
  }
  buyMerc(p, k) {
    const O = Object.prototype.hasOwnProperty.call(MERCH.offers, k) ? MERCH.offers[k] : null; if (!O || !this.merchOpen() || p.merc || p.gold < O.cost) return false;
    p.gold -= O.cost; p.merc = k; p.hist.push(['merc', k, O.cost]); return true;
  }
  swap(p, a, b) { const t = p.cells[b]; p.cells[b] = p.cells[a]; if (t === undefined) delete p.cells[a]; else p.cells[a] = t; }
  // Desfaz sempre a última operação da preparação. Como a ordem é respeitada, o quadrado e o Ouro estão como ficaram logo depois dela
  undo(p) {
    const h = p.hist.pop(); if (!h) return; const [t, k, v, c] = h;
    if (t === 'buy') { p.gold += v; if (!--p.squads[k]) delete p.squads[k]; delete p.cells[c]; }
    else if (t === 'sell') { p.gold -= v; p.squads[k] = (p.squads[k] || 0) + 1; p.cells[c] = k; }
    else if (t === 'move') this.swap(p, v, k);
    else if (t === 'upg') { p.blood += v; p.upg.splice(p.upg.indexOf(k), 1); }
    else if (t === 'champ') { p.blood += v; if (!--p.champs[k]) delete p.champs[k]; delete p.cells[c]; }
    else if (t === 'merc') { p.gold += v; p.merc = ''; }
  }
  // o que o próximo rival mostrou na última luta (todo mundo pode assistir às outras arenas)
  foeOf(p) { const m = this.mu.find(q => !q.bye && q.p.includes(p.pid)); const o = m && this.slots[m.gh !== undefined ? m.gh : m.p[0] === p.pid ? m.p[1] : m.p[0]]; return o && o.seen ? armyShape(o.faction, o.seen) : null; }
  botThink(p) {
    const f = FACTIONS[p.faction], R = this.rand, fin = this.finalOpen(), foe = this.foeOf(p), s = SCHEDULE[this.step];
    for (const u of f.upg.slice().sort(() => R() - .5)) {
      if (p.upg.indexOf(u.k) >= 0) continue;
      if (p.blood >= u.cost + (fin ? 0 : ECON.botKeep) && R() < .55 && this.spend(p, u.cost)) { p.upg.push(u.k); p.hist.push(['upg', u.k, u.cost]); }
    }
    if (fin) {
      for (let g = 0; g < 30; g++) {
        const aff = champsFor(p.faction).filter(c => c.cost <= p.blood); if (!aff.length) break;
        let tot = 0; for (const x of aff) tot += x.cost; let r = R() * tot, c = aff[aff.length - 1]; for (const x of aff) { r -= x.cost; if (r <= 0) { c = x; break; } }
        const cell = autoCell(p, c); if (cell < 0 || !this.spend(p, c.cost)) break;
        p.champs[c.k] = (p.champs[c.k] || 0) + 1; p.cells[cell] = 'c:' + c.k; p.hist.push(['champ', c.k, c.cost, cell]);
      }
    }
    // troca no máximo 1 batalhão por preparação, e só quando o ganho contra o próximo rival paga os 25% perdidos
    let sold = '';
    if (s.t === 'vs' && s.r >= 4 && foe) {
      let w = null, b = null; for (const q of f.squads) { const v = fit(q, foe); if (p.squads[q.k] > 1 && (!w || v < fit(w, foe))) w = q; if (!b || v > fit(b, foe)) b = q; }
      if (w && b && w !== b && fit(b, foe) * ECON.sell > fit(w, foe) * 1.02 && p.gold + sellValue(w) >= b.cost) {
        const c = Object.keys(p.cells).map(Number).find(c => p.cells[c] === w.k);
        if (c !== undefined && this.sellSquad(p, c)) { sold = w.k; const n = autoCell(p, b); if (n >= 0) this.buySquad(p, b, n); }
      }
    }
    for (let g = 0; g < 60; g++) {
      const aff = f.squads.filter(q => q.cost <= p.gold && q.k !== sold); if (!aff.length) break;
      let best = null, bw = -1;
      for (const q of aff) { const w = R() * 3 / (1 + (p.squads[q.k] || 0) * q.cost / 100) * fit(q, foe); if (w > bw) { bw = w; best = q; } }
      const c = autoCell(p, best); if (c < 0) break;
      this.buySquad(p, best, c);
    }
    const me = armyShape(p.faction, p.squads);
    p.order = !fin && foe && foe.mob > .4 && me.back > .25 ? 'prot' : me.mob > .3 && (!foe || foe.back > .3) ? 'agr' : 'form';
    if (this.objOpen() && !p.obj) { const r = R(), up = this.ranking().indexOf(p.pid) < 4; p.obj = up ? (r < .7 ? 'resist' : 'decis') : (r < .6 ? 'ultima' : 'decis'); }
    if (this.merchOpen() && R() < .5) this.buyMerc(p, Object.keys(MERCH.offers)[Math.floor(R() * 3)]);
    p.ready = true;
  }
  startBattle(now) {
    const s = SCHEDULE[this.step];
    const dd = pid => Object.assign(desc(this.slots[pid]), { auto: this.slots[pid].bot });
    const mod = this.modOf(this.step), pve = this.pveOf(this.step);
    // sombra: cópia do exército de outro jogador. pid -1 = não ganha nem perde nada
    const gh = pid => Object.assign(desc(this.slots[pid]), { pid: -1, auto: true, obj: '' });
    const arenas = this.mu.filter(m => !m.bye).map(m => ({ plat: m.plat, peasants: s.t === 'bonus', pve, mod, final: s.t === 'final', late: this.step > 5, sides: s.t === 'bonus' ? [dd(m.p[0]), null] : m.gh !== undefined ? [dd(m.p[0]), gh(m.gh)] : m.p.map(dd) }));
    const spec = { seed: Math.floor(this.rand() * 2147483647), kind: s.t, speed: this.speed, arenas };
    for (const p of this.slots) p.seen = Object.assign({}, p.squads);
    this.battle = new Battle(spec); this.bLast = now; this.bAcc = 0; this.casts = [];
    this.phase = 'battle'; this.dirty = true;
    this.emit({ t: 'battle', spec });
    this.log([{ c: 'LUTEM!' }]);
    // robôs com o I.G.O.R soltam o Petlove uma vez, de preferência numa luta importante
    for (const p of this.slots) if (p.bot && p.hero === 'igor' && !p.petUsed && !p.elim && p.blood >= PET_COST + 100 && (s.t === 'final' || (s.t === 'vs' && this.rand() < .25))) this.usePet(p, 40 + Math.floor(this.rand() * 160));
  }
  // bônus do vencedor pelas tropas compradas que terminaram vivas e em campo
  survBonus(a, si, army) { return flo(Math.min(a.survivors(si) * ECON.surv.rate, army * ECON.surv.cap)); }
  compensate() {
    const C = ECON.comp, lim = median(this.slots.map(p => p.bloodTotal)) * C.elig, top = median(this.slots.map(p => p.gain)) * C.cap;
    const v = this.slots.map(p => Math.max(0, flo(Math.min((lim - p.bloodTotal) * C.rate, top))));
    this.slots.forEach((p, i) => { p.comp = v[i]; p.blood += v[i]; p.bloodTotal += v[i]; });
  }
  objResult(p, a, si) {
    if (!p.obj || p.objRes) return; const S = a.sides[si], O = a.sides[1 - si], D = OBJ.list[p.obj], won = a.winner === si; let ok = false;
    if (p.obj === 'resist') ok = won && S.own0 > 0 && a.survivors(si) >= S.own0 * D.x;
    else if (p.obj === 'ultima') ok = a.winner === 1 - si && O.own0 > 0 && O.lost >= O.own0 * D.x;
    else if (p.obj === 'decis') ok = O.own0 > 0 && O.lost >= O.own0 * D.x && a.t <= a.furyT;
    else if (p.obj === 'mestre') ok = won && O.own0 > 0 && !S.used;
    p.objRes = ok ? 'ok' : 'nao'; const v = ok ? D.v : 0; p.blood += v; p.bloodTotal += v; if (p.eco) p.eco.obj = v;
    this.log([{ p: p.pid }, ok ? ' cumpriu o objetivo ' : ' não cumpriu o objetivo ', { c: D.n }, ok ? ' (+' + v + ' de Sangue).' : '.']);
  }
  finishBattle(now) {
    const s = SCHEDULE[this.step], B = this.battle;
    for (const a of B.arenas) for (const k in a.kills) if (this.slots[k]) this.slots[k].kills += flo(a.kills[k]);
    const steal = kind => { for (const a of B.arenas) for (const st of a.steals) {
      if (st.kind !== kind) continue;
      const fr = this.slots[st.from], to = this.slots[st.to]; if (!fr || !to) continue;
      // o adversário sempre perde: se não tiver o bastante, fica devendo e desconta da próxima renda
      const amt = st.amt ? st.amt : kind === 'gold' ? Math.max(15, Math.round(Math.max(0, fr.gold) * .1)) : Math.min(150, Math.max(30, Math.round(Math.max(0, fr.blood) * .03)));
      fr[st.kind] -= amt; to[st.kind] += amt;
      if (st.kind === 'blood') { fr.bloodTotal -= amt; to.bloodTotal += amt; if (fr.eco) fr.eco.steal -= amt; if (to.eco) to.eco.steal += amt; }
      this.log([{ p: to.pid }, (st.pet ? ' (Gato Siamês) roubou ' : ' tirou a carta do roubo e levou ') + amt + (st.kind === 'gold' ? ' de ouro' : ' de Sangue') + ' de ', { p: fr.pid }, fr[st.kind] < 0 ? ' (ficou devendo; desconta da próxima renda)!' : '!']);
    } };
    steal('gold');
    if (s.t === 'vs') {
      for (const a of B.arenas) {
        const pr = a.sides.map(S => this.slots[S.pid]);
        pr.forEach((p, i) => { if (!p) return; const e = p.eco = { army: armyPts(p), kills: p.kills, fix: 0, surv: 0, comp: 0, obj: 0, steal: 0, pts: 0 }; if (a.winner === i) { e.fix = ECON.winBonus[s.r - 1] || 0; e.surv = this.survBonus(a, i, e.army); } p.gain = e.army + e.kills + e.fix + e.surv; });
        const w = a.winner >= 0 ? pr[a.winner] : null, l = a.winner >= 0 ? pr[1 - a.winner] : null;
        if (w) { w.wins++; w.eco.pts = ECON.pts.win; } if (l) l.eco.pts = ECON.pts.loss; if (a.winner < 0) pr.forEach(p => { if (p) p.eco.pts = ECON.pts.draw; });
        if (!pr[0] || !pr[1]) { // luta contra a sombra
          const p = pr[0] || pr[1], G = [{ p: this.mu[B.arenas.indexOf(a)].gh }];
          this.log([{ p: p.pid }, a.winner < 0 ? ' empatou com a sombra de ' : w ? ' venceu a sombra de ' : ' perdeu para a sombra de ', G[0], ': +' + p.eco.pts + (w ? ' pontos e +' + (p.eco.fix + p.eco.surv) + ' de Sangue de bônus.' : ' pontos.')]); continue;
        }
        // confronto direto: quem venceu mais vezes (com poucos jogadores, os mesmos dois se encontram de novo)
        const lo = Math.min(pr[0].pid, pr[1].pid), hi = Math.max(pr[0].pid, pr[1].pid), key = lo + '-' + hi; this.h2n[key] = (this.h2n[key] || 0) + (w ? w.pid === lo ? 1 : -1 : 0); this.h2h[key] = this.h2n[key] > 0 ? lo : this.h2n[key] < 0 ? hi : -1;
        if (w) this.log([{ p: w.pid }, ' venceu ', { p: l.pid }, ': +' + ECON.pts.win + ' pontos e +' + (w.eco.fix + w.eco.surv) + ' de Sangue de bônus.']);
        else this.log([{ p: pr[0].pid }, ' e ', { p: pr[1].pid }, ' empataram: +' + ECON.pts.draw + ' ponto para cada.']);
      }
      for (const p of this.slots) { p.pts += p.eco.pts; p.pvp += p.gain; p.blood += p.gain; p.bloodTotal += p.gain; }
      if (this.opts.donation) { this.compensate(); for (const p of this.slots) p.eco.comp = p.comp; }
      B.arenas.forEach(a => a.sides.forEach((S, i) => { if (S.pid >= 0) this.objResult(this.slots[S.pid], a, i); }));
    } else if (s.t === 'bonus') {
      let best = null;
      for (const p of this.slots) { p.gain = p.kills; p.blood += p.gain; p.bloodTotal += p.gain; if (!best || p.gain > best.gain) best = p; }
      this.log([pveInfo(this.pveOf(this.step)).n + ': fim. Melhor resultado: ', { p: best.pid }, ' com +' + best.gain + ' de Sangue.']);
    } else {
      const M = this.br.rounds[s.r], K = this.br.cons[s.r - 1] || [], con = this.opts.consol, res = { m: [M.map(pr => pr[0]), []], c: [K.map(pr => pr[0]), []] };
      B.arenas.forEach((a, i) => {
        const m = this.mu[i], pr = m.p; let wi = a.winner;
        if (wi < 0) wi = this.br.seeds.indexOf(pr[0]) < this.br.seeds.indexOf(pr[1]) ? 0 : 1;
        const w = this.slots[pr[wi]], l = this.slots[pr[1 - wi]]; m.w = w.pid;
        const o = m.k === 'c' ? res.c : m.k[0] === 't' ? null : res.m; if (o) { o[0][m.j] = w.pid; o[1][m.j] = l.pid; }
        if (m.k === 'q') { l.out = true; if (!con) { l.elim = true; l.place = 5; } }
        else if (m.k === 's') { l.out = true; if (!con) { l.elim = true; l.place = 3; } }
        else { const n = m.k === 'f' ? 1 : m.k === 'c' ? 0 : +m.k.slice(1); if (n) { w.place = n; l.place = n + 1; if (n > 1) w.elim = true; l.elim = l.out = true; } }
        this.log([{ p: w.pid }, m.k === 'q' || m.k === 's' ? ' eliminou ' : ' venceu ', { p: l.pid }, m.k === 'q' || m.k === 's' ? ' da briga pelo título!' : ' (' + m.lab + ').']);
      });
      // pares da próxima fase; quem não tem com quem disputar o lugar já fica com ele
      const two = (a, n) => { const o = []; for (let i = 0; i < n; i += 2) o.push([a[i], a[i + 1]].filter(q => q !== undefined)); return o; }, solo = (pr, n) => { if (pr.length === 1) { const p = this.slots[pr[0]]; p.place = n; p.elim = p.out = true; return []; } return pr; };
      const [W, L] = res.m, [CW, CL] = res.c;
      if (s.r === 0) { this.br.rounds.push(two(W, 4)); const q = con ? two(L, 4) : []; this.br.cons.push(q.flat().length === 1 ? q.map(pr => solo(pr, 5)) : q); }
      else if (s.r === 1) { this.br.rounds.push(two(W, 2)); this.br.cons.push(con ? [two(L, 2)[0], two(CW, 2)[0], two(CL, 2)[0]].map((pr, i) => solo(pr, 3 + i * 2)) : []); }
      else this.champion = W[0];
    }
    steal('blood');
    if (s.t !== 'bonus') for (const p of this.slots) p.merc = '';
    this.eco.push({ step: this.step, p: this.slots.map(p => ({ gain: p.gain, comp: p.comp, eco: p.eco, blood: p.blood, total: p.bloodTotal, pts: p.pts })) });
    this.phase = 'results'; this.deadline = now + 5000 / Math.max(1, this.speed * .75); this.dirty = true;
    this.emit({ t: 'bend' });
  }
  end(now) {
    this.phase = 'end'; this.dirty = true; this.mu = [];
    if (this.champion >= 0) this.log([{ p: this.champion }, ' é o ', { c: 'Campeão do Torneio Carmesim' }, '!']);
  }
  update(now) {
    this.now = now;
    if (this.phase === 'lobby') { for (const p of this.slots) if (p && p.off && now - p.offAt > LOBBY.off) { this.slots[p.pid] = null; this.dirty = true; this.emit({ t: 'note', m: p.name + ' não voltou, e a vaga foi liberada.' }); } }
    else if (this.phase === 'loading') {
      if (!this.go && this.slots.every(p => p.ld)) { this.go = now + (this.lob && this.lob.online ? LOBBY.count : 0); this.dirty = true; this.lastEmit = 0; }
      if (this.go ? now >= this.go : false) this.begin(now);
      else if (!this.go && now >= this.deadline) { const q = this.slots.filter(p => !p.ld).map(p => p.name).join(', '); this.abort(q + ' não conseguiu carregar a tempo. Confirme novamente que está pronto.'); }
    }
    if (this.phase === 'prep') {
      const wait = this.slots.some(p => p.grace); for (const p of this.slots) if (p.grace && (now >= p.grace || now >= this.deadline)) { p.grace = 0; if (p.away) { this.botThink(p); this.dirty = true; } }
      const humans = this.slots.filter(p => !p.bot && !p.elim && !p.gone);
      const allReady = humans.length > 0 && humans.every(p => p.ready);
      if (allReady && !wait && this.deadline - now > 3000) { this.deadline = now + 3000; this.dirty = true; }
      if (now >= this.deadline) this.startBattle(now);
    } else if (this.phase === 'battle') {
      this.bAcc += Math.min(30, (now - this.bLast) / 1000) * this.speed; this.bLast = now;
      let n = 0; while (this.bAcc >= DT && n < 600 && !this.battle.done) { this.battle.step(DT); this.bAcc -= DT; n++; }
      // quem caiu no meio da luta: o bot solta o poder por ele, uma vez só
      for (const p of this.slots) if (p.away) { const w = this.arenaOf(p.pid); if (w) { const A = this.battle.arenas[w.a], S = A.sides[w.si]; if (!S.auto && !S.used && A.t >= S.autoT && p.obj !== 'mestre') { const t = A.autoAim(w.si); if (t) this.useCast(p, t[0], t[1]); } } }
      if (this.battle.done) this.finishBattle(now);
    } else if (this.phase === 'results') {
      if (now >= this.deadline) this.nextStep(now);
    }
    if (this.dirty && now - this.lastEmit > 120) { this.dirty = false; this.lastEmit = now; this.emit({ t: 'state', s: this.pub(now) }); }
  }
  pub(now) {
    const rk = this.phase === 'lobby' || this.phase === 'loading' ? [] : this.ranking();
    return { phase: this.phase, step: this.step, left: Math.max(0, this.deadline - now), speed: this.speed, champion: this.champion, opts: this.opts, mu: this.mu, br: this.br, f0: this.f0, leader: this.leader,
      lob: this.lob, block: this.phase === 'lobby' ? this.blocks() : [], go: this.go ? Math.max(1, this.go - now) : 0,
      mod: this.modOf(this.step), pve: this.pveOf(this.step), objOpen: this.objOpen(), merchOpen: this.merchOpen(),
      players: this.slots.map(p => p && ({ pid: p.pid, name: p.name, color: p.color, col: p.col, pick: p.pick, jo: p.jo, off: p.off, syn: p.syn, ld: p.ld, faction: p.faction, bot: p.bot, gold: p.gold, blood: p.blood, bloodTotal: p.bloodTotal, pts: p.pts, pvp: p.pvp, rank: rk.indexOf(p.pid) + 1,
        squads: p.squads, cells: p.cells, hero: p.hero, upg: p.upg, champs: p.champs, gain: p.gain, kills: p.kills, comp: p.comp, eco: p.eco, elim: p.elim, out: p.out, place: p.place, ready: p.ready, wins: p.wins, petUsed: !!p.petUsed, army: armyPts(p), canUndo: p.hist.length > 0,
        order: p.order, obj: p.obj, objRes: p.objRes, merc: p.merc, away: p.away, gone: p.gone })) };
  }
}

root.Core = { VERSAO: '0.13.0', LOBBY, MARE, sha, heirs, BOTN, armyShape, fit, sellValue, ECON, AI, MODS, MOD_ROUNDS, FURY_T, ORDERS, ROLES, ROLE_N, HORDES, BOSS, PVE, OBJ, MERCH, EMOTES, OPTS, SPELLS, defSpell, pveInfo, snapArea, median, finish, squadStats, prepTime, GOLD, PEASANTS, ACTIVE_CAP, MAX_T, BONUS_T, DT, SQ, areaCenter, RING, GRID, NCELLS, HEROES, cellLocal, autoCell, PCOL, PCN, FACTIONS, UPG, CHAMPS, CHAMP, champsFor, PETS, PET, PET_COST, PET_TIME, SCHEDULE, PLATS, stepLabel, Battle, Arena, Game, buildArmy, armyPts, desc, mulberry };
})(typeof window !== 'undefined' ? window : globalThis);
