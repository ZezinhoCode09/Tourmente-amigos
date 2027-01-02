// Testes da sala de espera, prontidão, troca de líder e partidas de 2 a 8: node ferramentas/testes-sala.js
require(require('path').join(__dirname, '..', 'core.js')); const C = globalThis.Core, assert = require('assert');
// parte/total roda só um pedaço (ex.: 1/4), para rodar vários ao mesmo tempo
const [parte, total] = (process.argv[2] || '1/1').split('/').map(Number); let n = 0, vez = 0; const T = (nome, f) => { if (vez++ % total !== parte - 1) return; f(); n++; console.log('ok  ' + nome); };
const sala = (humans, bots, o = {}) => { const m = []; const g = new C.Game({ emit: x => m.push(JSON.parse(JSON.stringify(x))), rand: C.mulberry(o.seed || 7), opts: o.opts, lobby: { humans, bots, online: o.online !== false }, remap: o.remap }); g.msgs = m; return g; };
const entra = (g, nome) => { const p = g.addHuman(nome, 'rand', 'chave-' + nome); if (p >= 0) g.apply(p, { type: 'synced' }); return p; };
const pronto = (g, ...ps) => ps.forEach(p => assert.equal(g.apply(p, { type: 'ready', v: true }), ''));
const comeca = g => { assert.equal(g.apply(g.leader, { type: 'start' }), ''); g.humans().forEach(p => g.apply(p.pid, { type: 'loaded' })); g.update(g.now + 1); if (g.go) g.update(g.go); assert.equal(g.phase, 'prep'); };
const luta = (g, now) => { const B = g.battle; while (!B.done) B.step(C.DT); g.finishBattle(now); };
const passo = g => { const now = g.deadline; if (g.phase === 'prep') { g.update(now); luta(g, now); } else g.update(now); };
const addTarde = g => g.addHuman('Tarde', 'rand', 't');
const avisos = g => g.msgs.filter(m => m.t === 'rules').length;

T('vagas: limites de 2 a 8, nunca abaixo de quem já entrou, só o líder', () => {
  const g = sala(3, 2), a = entra(g, 'Ana'), b = entra(g, 'Bia'); const s = (h, q, p = a) => g.apply(p, { type: 'seats', h, b: q });
  for (const [h, q] of [[1, 0], [5, 4], [0, 4], [9, 0], [1, 8], [2.5, 1], ['2', 1], [NaN, 1], [1, 3]]) { assert(s(h, q)); assert.deepEqual([g.lob.humans, g.lob.bots], [3, 2]); }
  assert.match(s(4, 1, b), /líder/); assert.equal(s(2, 6), ''); assert.equal(g.players.length, 8); assert.equal(s(2, 0), ''); assert.equal(g.players.length, 2); assert.equal(entra(g, 'Caio'), -1); assert.equal(s(3, 0), ''); assert(entra(g, 'Caio') >= 0);
});
T('todos entram Não prontos; bots prontos; o líder também precisa confirmar', () => {
  const g = sala(2, 1), a = entra(g, 'Ana'), b = entra(g, 'Bia'); assert(!g.slots[a].ready && !g.slots[b].ready && g.players.find(p => p.bot).ready);
  assert.match(g.apply(a, { type: 'start' }), /Faltam 2/); pronto(g, b); assert.match(g.apply(a, { type: 'start' }), /Falta 1/); pronto(g, a); assert.deepEqual(g.blocks(), []);
  for (let t = 0; t < 60000; t += 1000) g.update(t); assert.equal(g.phase, 'lobby', 'não começa sozinha'); assert.match(g.apply(b, { type: 'start' }), /líder/); assert.equal(g.phase, 'lobby');
  g.apply(b, { type: 'ready', v: false }); assert(g.apply(a, { type: 'start' })); assert.equal(g.phase, 'lobby'); pronto(g, b); comeca(g);
});
T('vaga humana vazia, jogador caído ou sincronizando bloqueiam o começo', () => {
  const g = sala(3, 0), a = entra(g, 'Ana'), b = entra(g, 'Bia'); pronto(g, a, b); assert.match(g.apply(a, { type: 'start' }), /entrar/); const c = g.addHuman('Caio', 'rand', 'x'); assert(g.apply(c, { type: 'ready', v: true })); assert.match(g.apply(a, { type: 'start' }), /sincronizando/); g.apply(c, { type: 'synced' }); pronto(g, c);
  g.leave(c); assert(g.slots[c].off && !g.slots[c].bot); assert.match(g.apply(a, { type: 'start' }), /desconectado/); assert.equal(g.rejoin('x'), c); assert(!g.slots[c].ready); g.leave(c, true); assert.equal(g.slots[c], null); assert.equal(g.players.filter(p => p.bot).length, 0, 'não vira bot');
  assert.match(g.apply(a, { type: 'start' }), /entrar/); assert.equal(g.apply(a, { type: 'seats', h: 2, b: 1 }), ''); pronto(g, a, b); comeca(g); assert.equal(g.slots.length, 3);
});
T('quem caiu guarda a vaga por 45 s; o líder pode liberar antes, mas não expulsa quem está conectado', () => {
  const g = sala(3, 0), a = entra(g, 'Ana'), b = entra(g, 'Bia'), c = entra(g, 'Caio'); assert(g.apply(a, { type: 'kick', pid: b })); g.update(1000); g.leave(b); g.leave(c); assert(g.apply(b, { type: 'kick', pid: c })); assert.equal(g.apply(a, { type: 'kick', pid: c }), ''); assert.equal(g.slots[c], null);
  g.update(45000); assert(g.slots[b]); g.update(46001); assert.equal(g.slots[b], null);
});
T('cores: a mesma cor só vale para o primeiro; cor bloqueada volta para aleatória', () => {
  const g = sala(3, 1), a = entra(g, 'Ana'), b = entra(g, 'Bia'), c = entra(g, 'Caio'); assert.equal(g.apply(b, { type: 'color', c: 4 }), ''); assert.match(g.apply(c, { type: 'color', c: 4 }), /já foi/); assert.deepEqual([g.slots[b].pick, g.slots[c].pick], [4, 'rand']);
  for (const x of [-1, 8, 1.5, '3', null, undefined, {}]) assert(g.apply(c, { type: 'color', c: x })); const bot = g.players.find(p => p.bot).pid; assert(g.apply(b, { type: 'botcolor', pid: bot, c: 1 })); assert.equal(g.apply(a, { type: 'botcolor', pid: bot, c: 1 }), ''); assert(g.apply(a, { type: 'botcolor', pid: b, c: 2 })); assert(g.apply(c, { type: 'color', c: 1 }));
  pronto(g, a, b, c); assert.equal(g.apply(a, { type: 'colors', c: 7, on: false }), ''); assert(g.slots[a].ready, 'cor que ninguém usa não cancela'); assert.equal(g.apply(a, { type: 'colors', c: 4, on: false }), ''); assert.equal(g.slots[b].pick, 'rand'); assert(![a, b, c].some(p => g.slots[p].ready)); assert.equal(avisos(g), 1); assert(g.apply(b, { type: 'color', c: 4 }));
  g.apply(a, { type: 'colors', c: 0, on: false }); g.apply(a, { type: 'colors', c: 2, on: false }); assert.match(g.apply(a, { type: 'colors', c: 3, on: false }), /por participante/);
});
T('troca individual cancela só a própria prontidão; confirmar o mesmo não cancela', () => {
  const g = sala(2, 0), a = entra(g, 'Ana'), b = entra(g, 'Bia'); for (const x of [{ type: 'hero', h: 'axe' }, { type: 'faction', f: 'verde' }, { type: 'color', c: 3 }, { type: 'allrand' }]) { pronto(g, a, b); assert.equal(g.apply(b, x), ''); assert(!g.slots[b].ready && g.slots[a].ready, x.type); }
  g.apply(b, { type: 'hero', h: 'igor' }); pronto(g, b); g.apply(b, { type: 'hero', h: 'igor' }); assert(g.slots[b].ready); assert.equal(avisos(g), 0);
});
T('regra, velocidade ou vagas mudadas pelo líder cancelam todos, com aviso', () => {
  const g = sala(2, 1), a = entra(g, 'Ana'), b = entra(g, 'Bia'); let k = 0; for (const x of [{ type: 'opt', k: 'mods', v: false }, { type: 'speed', v: 3 }, { type: 'seats', h: 2, b: 3 }, { type: 'seats', h: 3, b: 3 }]) { pronto(g, a, b); assert.equal(g.apply(a, x), ''); assert(!g.slots[a].ready && !g.slots[b].ready); assert.equal(avisos(g), ++k); }
  assert.equal(g.msgs.find(m => m.t === 'rules').m, 'As configurações da partida foram alteradas. Confirme novamente que está pronto.'); pronto(g, a, b); g.apply(a, { type: 'speed', v: 3 }); assert(g.slots[b].ready, 'valor igual não cancela');
});
T('pedidos manipulados: ninguém mexe no que é dos outros nem nas regras', () => {
  const g = sala(2, 1), a = entra(g, 'Ana'), b = entra(g, 'Bia'), antes = JSON.stringify([g.opts, g.speed, g.lob]); for (const x of [{ type: 'opt', k: 'mods', v: false }, { type: 'speed', v: 3 }, { type: 'seats', h: 2, b: 0 }, { type: 'colors', c: 1, on: false }, { type: 'start' }]) assert.match(g.apply(b, x), /líder/); assert.equal(JSON.stringify([g.opts, g.speed, g.lob]), antes);
  for (const x of [{ type: 'opt', k: '__proto__', v: true }, { type: 'opt', k: 'mods', v: 'sim' }, { type: 'speed', v: 99 }, { type: 'hero', h: 'constructor' }, { type: 'faction', f: '__proto__' }, { type: 'zzz' }, { type: 'botcolor', pid: 'x', c: 1 }, { type: 'kick' }]) assert(g.apply(a, x), JSON.stringify(x)); assert.equal(JSON.stringify([g.opts, g.speed, g.lob]), antes);
  g.apply(a, { type: 'hero', h: 'axe', pid: b }); assert.equal(g.slots[b].hero, 'rand'); g.apply(a, { type: 'ready', v: true, pid: b }); assert(!g.slots[b].ready); for (const x of [null, 5, {}, { type: 5 }]) g.apply(a, x);
});
T('carregamento: sala travada, espera todos, conta 3 s e começa para todos', () => {
  const g = sala(2, 1), a = entra(g, 'Ana'), b = entra(g, 'Bia'); g.apply(b, { type: 'color', c: 6 }); pronto(g, a, b); g.update(1000); assert.equal(g.apply(a, { type: 'start' }), ''); assert.equal(g.phase, 'loading'); assert.equal(addTarde(g), -1); assert.equal(g.apply(b, { type: 'hero', h: 'axe' }), undefined); assert.equal(g.rejoin('chave-Bia'), -1);
  assert(g.slots.every(p => C.FACTIONS[p.faction] && C.HEROES[p.hero])); assert.equal(new Set(g.slots.map(p => p.col)).size, 3); assert.equal(g.slots[1].col, 6); g.apply(0, { type: 'loaded' }); g.update(5000); assert.equal(g.go, 0); g.apply(1, { type: 'loaded' }); g.update(6000); assert.equal(g.go, 9000); g.update(8900); assert.equal(g.phase, 'loading'); g.update(9000); assert.equal(g.phase, 'prep');
});
T('queda ou demora no carregamento: a sala volta para a espera com as escolhas de antes', () => {
  for (const modo of ['cai', 'sai', 'demora']) { const g = sala(2, 2), a = entra(g, 'Ana'), b = entra(g, 'Bia'); g.apply(a, { type: 'hero', h: 'axe' }); pronto(g, a, b); g.update(0); g.apply(a, { type: 'start' }); g.apply(0, { type: 'loaded' }); if (modo === 'demora') g.update(25001); else g.leave(1, modo === 'sai');
    assert.equal(g.phase, 'lobby'); assert.equal(g.slots.length, 8); assert.deepEqual([g.slots[0].hero, g.slots[0].faction, g.slots[0].pick, g.slots[0].ready], ['axe', 'rand', 'rand', false]); assert.equal(avisos(g), 1); assert.equal(!!g.slots[1], modo !== 'sai'); if (modo === 'cai') { assert(g.slots[1].off); assert.equal(g.rejoin('chave-Bia'), 1); g.apply(1, { type: 'synced' }); } if (modo !== 'sai') { pronto(g, 0, 1); comeca(g); } }
});
T('sorteio: 400 salas, sempre sem cor repetida nem cor bloqueada, e com tudo aparecendo', () => {
  const v = new Set(); for (let s = 0; s < 400; s++) { const g = sala(1, 1 + s % 7, { seed: s, online: false }), a = entra(g, 'Ana'); if (s % 7 < 5) g.apply(a, { type: 'colors', c: s % 8, on: false }); pronto(g, a); comeca(g); const c = g.slots.map(p => p.col); assert.equal(new Set(c).size, c.length); if (s % 7 < 5) assert(!c.includes(s % 8)); g.slots.forEach(p => { assert.equal(p.color, C.PCOL[p.col]); v.add(p.hero).add(p.faction).add(p.col); }); } assert.equal(v.size, Object.keys(C.HEROES).length + Object.keys(C.FACTIONS).length + 8);
});
T('partidas inteiras com 2 a 8 participantes: 7 rodadas para todos, lugares certos e um campeão', () => {
  for (let N = 2; N <= 8; N++) for (const consol of [true, false]) {
    const g = sala(1, N - 1, { online: false, opts: { consol }, seed: N * 3 }), a = entra(g, 'Ana'); pronto(g, a); comeca(g); const lutas = Array(N).fill(0); let ult = -1;
    while (g.phase !== 'end') { const s = C.SCHEDULE[g.step]; if (g.phase === 'prep' && g.step !== ult) { ult = g.step; const on = g.mu.flatMap(m => m.p); assert.equal(new Set(on).size, on.length); assert.equal(new Set(g.mu.map(m => m.plat)).size, g.mu.length); if (s.t !== 'final') { assert.equal(on.length, N); if (s.t === 'vs') on.forEach(p => lutas[p]++); } else { assert(s.r >= g.f0); assert(g.mu.some(m => !m.bye)); g.slots.filter(p => !p.elim).forEach(p => assert(on.includes(p.pid), 'quem está vivo aparece na chave')); } for (const m of g.mu) if (m.gh !== undefined) assert.notEqual(m.gh, m.p[0]); } passo(g); }
    assert.deepEqual(lutas, Array(N).fill(7)); const pl = g.slots.map(p => p.place).sort(); if (consol) assert.deepEqual(pl, Array.from({ length: N }, (x, i) => i + 1)); assert.equal(pl.filter(x => x === 1).length, 1); assert(pl.every(x => x > 0)); assert.equal(g.slots[g.champion].place, 1); assert(g.slots.every(p => Number.isFinite(p.blood) && Number.isFinite(p.pts)));
  }
});
T('rodízio: em 2 a 8 ninguém repete antes de enfrentar todos; com 8 é igual ao de sempre', () => {
  for (let N = 2; N <= 8; N++) { const g = { slots: Array(N).fill(0) }, rr = C.Game.prototype.roundRobin, M = N + N % 2, seen = new Set(); for (let r = 0; r < M - 1; r++) for (const p of rr.call(g, r)) if (p.length > 1) { const k = p.slice().sort().join(); assert(!seen.has(k)); seen.add(k); } assert.equal(seen.size, N * (N - 1) / 2); }
  assert.deepEqual(C.Game.prototype.roundRobin.call({ slots: Array(8).fill(0) }, 1), [[7, 1], [2, 0], [3, 6], [4, 5]]);
});
T('sombra: só quem luta contra ela ganha; o dono do exército não ganha nem perde nada', () => {
  const g = sala(1, 2, { online: false }), a = entra(g, 'Ana'); pronto(g, a); comeca(g); const m = g.mu.find(q => q.gh !== undefined), i = g.mu.indexOf(m); g.update(g.deadline); const A = g.battle.arenas[i]; assert.equal(A.sides[1].pid, -1); assert(A.units.some(u => u.side === 1)); while (!g.battle.done) g.battle.step(C.DT); const k = g.battle.arenas.find((q, j) => j !== i).kills; g.finishBattle(0); assert.equal(g.slots[m.gh].kills, Math.floor((k[m.gh] || 0) + 1e-6)); assert(g.slots.every(p => p.eco));
});
T('líder sai: assume quem entrou primeiro, na sala e no meio da luta, com o mesmo resultado', () => {
  const g = sala(3, 1), a = entra(g, 'Ana'), b = entra(g, 'Bia'), c = entra(g, 'Caio'); g.apply(a, { type: 'speed', v: 3 }); pronto(g, a, b, c); assert.deepEqual(C.heirs(g.pub(0).players, a), [b, c]); const foto = JSON.parse(JSON.stringify(g.save(0))); assert(!JSON.stringify(foto).includes('chave-')); const arg = { rand: C.mulberry(5) };
  const h = C.Game.load(foto, arg, b, 1000, null, true); assert.equal(h.leader, b); assert.equal(h.slots[a], null); assert.equal(h.speed, 3); assert(!h.slots[b].ready && h.slots[c].off); assert.equal(h.rejoin('chave-Caio'), c); h.apply(c, { type: 'synced' }); assert.match(h.apply(c, { type: 'speed', v: 1 }), /líder/); assert.match(h.blocks().join(), /entrar/); assert.equal(h.apply(b, { type: 'seats', h: 2, b: 2 }), ''); pronto(h, b, c); comeca(h); assert.equal(h.slots.length, 4); assert.equal(h.slots[h.leader].name, 'Bia');
  comeca(g); g.slots.forEach(p => { p.gold += 100; }); g.apply(1, { type: 'buy', k: C.FACTIONS[g.slots[1].faction].squads[0].k }); g.update(g.deadline); for (let k = 0; k < 90; k++) g.battle.step(C.DT); const s = JSON.parse(JSON.stringify(g.save(g.bLast))); const q = C.Game.load(s, arg, 1, 0, null, true); assert.equal(q.battle.tick, g.battle.tick); assert(q.slots[0].away && q.slots[2].away && !q.slots[1].bot); assert.equal(q.rejoin('chave-Caio'), 2); assert(!q.slots[2].bot); const w = []; for (const x of [g, q]) { luta(x, 0); w.push(JSON.stringify(x.slots.map(p => [p.gain, p.pts, p.blood]))); } assert.equal(w[0], w[1]); while (q.phase !== 'end') passo(q); assert(q.champion >= 0);
});
T('trocar de líder na preparação: o robô não gasta o ouro de quem ainda está voltando', () => {
  const g = sala(3, 0), a = entra(g, 'Ana'); entra(g, 'Bia'); entra(g, 'Caio'); pronto(g, 0, 1, 2); comeca(g); const q = C.Game.load(JSON.parse(JSON.stringify(g.save(g.now))), {}, 1, 0, null, true); q.apply(1, { type: 'ready' }); q.update(5000); assert.equal(q.phase, 'prep'); assert.equal(q.slots[2].gold, 100); q.rejoin('chave-Caio'); q.update(15001); assert.equal(q.slots[2].gold, 100); assert(q.slots[0].gold < 100, 'quem saiu de vez fica com o robô');
});
T('revanche mantém sala, regras e bots, e todos voltam Não prontos', () => {
  const g = sala(2, 2, { opts: { mods: false } }); entra(g, 'Ana'); entra(g, 'Bia'); g.apply(1, { type: 'color', c: 5 }); pronto(g, 0, 1); comeca(g); g.phase = 'end'; g.rematch(); assert.equal(g.phase, 'lobby'); assert.equal(g.players.length, 4); assert(g.humans().every(p => !p.ready && p.syn)); assert.equal(g.slots[1].pick, 5); assert.equal(g.opts.mods, false); pronto(g, 0, 1); comeca(g); g.leave(1); g.phase = 'end'; g.rematch(); assert.equal(g.humans().length, 1); assert.match(g.blocks()[0], /entrar/);
});
console.log(n + ' testes de sala passaram');
