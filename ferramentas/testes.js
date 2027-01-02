// Testes de regras: node ferramentas/testes.js
require(require('path').join(__dirname, '..', 'core.js')); const C = globalThis.Core, assert = require('assert');
// parte/total roda só um pedaço (ex.: 1/4), para rodar vários ao mesmo tempo
const [parte, total] = (process.argv[2] || '1/1').split('/').map(Number); let n = 0, vez = 0; const T = (nome, f) => { if (vez++ % total !== parte - 1) return; f(); n++; console.log('ok  ' + nome); };
const novo = (o = {}, seed = 7) => { const m = []; const g = new C.Game({ emit: x => m.push(x), rand: C.mulberry(seed), opts: o }); g.msgs = m; return g; };
const luta = (g, now) => { const B = g.battle; while (!B.done) B.step(C.DT); g.finishBattle(now); };
const passo = g => { const now = g.deadline; if (g.phase === 'prep') { g.update(now); luta(g, now); } else g.update(now); };
const ate = (g, step) => { while (g.step < step || g.phase !== 'prep') passo(g); };
const humano = (g, f = 'ferro', h = 'miguel', tok = 'a') => { const p = g.addHuman('Zé', f, tok); g.apply(p, { type: 'hero', h }); return p; };
const foto = p => JSON.stringify([p.gold, p.blood, p.squads, p.cells, p.upg, p.champs]);

T('venda: 75% para baixo, libera o quadrado, desfaz igual', () => {
  const g = novo(); const i = humano(g); g.start(0); const p = g.slots[i];
  g.apply(i, { type: 'buy', k: 'lanc', c: 3 }); g.apply(i, { type: 'buy', k: 'lanc', c: 4 }); const a = foto(p);
  g.apply(i, { type: 'sell', c: 3 }); assert.equal(p.gold, 100 - 60 + 22); assert.equal(p.cells[3], undefined); assert.equal(p.squads.lanc, 1); assert.equal(C.armyPts(p), 30);
  g.apply(i, { type: 'undo' }); assert.equal(foto(p), a);
});
T('vender, mover outro para o lugar, comprar e desfazer tudo na ordem', () => {
  const g = novo(); const i = humano(g); g.start(0); const p = g.slots[i], f0 = foto(p);
  for (const a of [{ type: 'buy', k: 'lanc', c: 0 }, { type: 'buy', k: 'best', c: 1 }, { type: 'sell', c: 0 }, { type: 'move', from: 1, to: 0 }, { type: 'buy', k: 'lanc', c: 1 }, { type: 'move', from: 0, to: 1 }, { type: 'sell', c: 1 }]) g.apply(i, a);
  const k = p.hist.length; for (let j = 0; j < k + 3; j++) g.apply(i, { type: 'undo' }); assert.equal(foto(p), f0);
});
T('10.000 operações ao acaso: nunca cria Ouro nem tropa e desfazer volta ao começo', () => {
  const g = novo(); const i = humano(g); g.start(0); const p = g.slots[i], R = C.mulberry(3); p.gold = 900; const f0 = foto(p); let ant = 0;
  for (let j = 0; j < 10000; j++) {
    const c = Math.floor(R() * 14), r = R(); g.apply(i, r < .35 ? { type: 'buy', k: ['lanc', 'best', 'cour'][Math.floor(R() * 3)], c } : r < .55 ? { type: 'sell', c } : r < .8 ? { type: 'move', from: c, to: Math.floor(R() * 14) } : { type: 'undo' });
    const cont = {}; for (const v of Object.values(p.cells)) cont[v] = (cont[v] || 0) + 1; assert.deepEqual(cont, p.squads); assert(p.gold >= 0 && Number.isInteger(p.gold)); assert(p.gold + C.armyPts(p) <= 900);
  }
  while (p.hist.length) g.apply(i, { type: 'undo' }); assert.equal(foto(p), f0);
});
T('venda recusada: quadrado vazio, campeão, fora da preparação, dados estranhos', () => {
  const g = novo(); const i = humano(g); g.start(0); const p = g.slots[i]; p.cells[9] = 'c:merc'; p.champs.merc = 1; g.apply(i, { type: 'buy', k: 'lanc', c: 0 }); const a = foto(p);
  for (const c of [9, 50, -1, 1.5, '0', null, undefined, 'constructor']) g.apply(i, { type: 'sell', c }); assert.equal(foto(p), a);
  delete p.cells[9]; p.champs = {}; g.update(g.deadline); const b = foto(p); g.apply(i, { type: 'sell', c: 0 }); assert.equal(foto(p), b);
});
T('bônus de vitória 120/90/60 e sobreviventes: 50%, teto de 30%, só comprados em campo', () => {
  assert.deepEqual(C.ECON.winBonus.slice(0, 4), [120, 90, 60, 0]); const g = novo(); g.start(0); g.update(g.deadline);
  const a = g.battle.arenas[0]; for (const u of a.units) if (u.side === 1) u.dead = true; const v = a.survivors(0);
  a.add({ s: a.sides[0].basic.s, value: 999 }, 0, 0, 0); a.sides[0].reserve.push({ s: a.sides[0].basic.s, value: 999, own: 1 }); assert.equal(a.survivors(0), v);
  assert.equal(g.survBonus(a, 0, 100), Math.floor(Math.min(v / 2, 30) + 1e-6)); assert.equal(g.survBonus(a, 0, 1e6), Math.floor(v / 2 + 1e-6));
});
T('compensação: mediana, 40% da diferença, teto, mesma foto para todos, gasto não conta', () => {
  const g = novo(); g.start(0); const tot = [1000, 1000, 1000, 1000, 1000, 1000, 800, 100];
  g.slots.forEach((p, i) => { p.bloodTotal = tot[i]; p.gain = 200; p.blood = i ? 0 : 0; p.pts = 1; p.pvp = 5; }); g.compensate();
  assert.deepEqual(g.slots.map(p => p.comp), [0, 0, 0, 0, 0, 0, 32, 50]); assert.equal(g.slots[7].blood, 50); assert.equal(g.slots[7].bloodTotal, 150); assert(g.slots.every(p => p.pts === 1 && p.pvp === 5));
});
T('compensação desligada não paga nada', () => { const g = novo({ donation: false }); g.start(0); ate(g, 9); assert(g.eco.every(e => e.p.every(q => q.comp === 0))); });
T('gastar em melhoria, campeão ou Petlove não mexe no acumulado', () => {
  const g = novo(); const i = humano(g, 'ferro', 'igor'); g.start(0); const p = g.slots[i]; p.blood = p.bloodTotal = 5000; g.apply(i, { type: 'upg', k: 'f1' }); g.apply(i, { type: 'upg', k: 'f2' }); assert.equal(p.blood, 4350); assert.equal(p.bloodTotal, 5000);
  g.apply(i, { type: 'buy', k: 'lanc', c: 0 }); g.update(g.deadline); g.apply(i, { type: 'pet' }); g.apply(i, { type: 'pet' }); assert.equal(p.blood, 4170); assert.equal(p.bloodTotal, 5000); assert.equal(p.petUsed, true);
  const B = g.battle; for (let k = 0; k < 10; k++) B.step(C.DT); assert.equal(B.arenas.flatMap(a => a.units).filter(u => u.s.pet && u.pid === i).length, 2);
});
T('roubo de Sangue do I.G.O.R: muda disponível e acumulado, nunca pontos nem desempate', () => {
  const g = novo(); g.start(0); g.update(g.deadline); const B = g.battle; while (!B.done) B.step(C.DT); for (const a of B.arenas) a.steals = [];
  const [x, y] = B.arenas[0].sides.map(S => g.slots[S.pid]); x.blood = x.bloodTotal = 2000; y.blood = 5; y.bloodTotal = 2000; g.opts.donation = false; B.arenas[0].steals.push({ from: y.pid, to: x.pid, kind: 'blood', amt: 500 });
  g.finishBattle(0); assert.equal(x.bloodTotal, 2000 + x.gain + 500); assert.equal(y.bloodTotal, 2000 + y.gain - 500); assert.equal(y.blood, 5 + y.gain - 500); assert.equal(x.pvp, x.gain); assert.equal(y.pvp, y.gain); assert(x.pts + y.pts <= 3);
});
T('pontos: soma certa em 7 rodadas e nada nos bônus', () => { const g = novo(); g.start(0); ate(g, 9); for (const p of g.slots) { const e = p.pts - p.wins * 3; assert(e >= 0 && e <= 7 - p.wins); } const t = g.slots.reduce((a, p) => a + p.pts, 0); assert(t <= 84 && t >= 56); assert.equal(g.slots.reduce((a, p) => a + p.wins, 0) <= 28, true); });
T('empate múltiplo: Sangue bruto, confronto direto só entre dois, sorteio do início', () => {
  const g = novo(); g.start(0); g.slots.forEach((p, i) => { p.pts = 9; p.pvp = 100; p.tie = 7 - i; }); g.h2h = { '0-1': 0 }; assert.deepEqual(g.ranking(), [7, 6, 5, 4, 3, 2, 1, 0]);
  g.slots[0].pvp = g.slots[1].pvp = 200; assert.deepEqual(g.ranking().slice(0, 2), [0, 1]); g.h2h['0-1'] = 1; assert.deepEqual(g.ranking().slice(0, 2), [1, 0]); g.h2h['0-1'] = -1; assert.deepEqual(g.ranking().slice(0, 2), [1, 0]);
  g.slots[5].pvp = 101; assert.equal(g.ranking()[2], 5); g.slots[3].pts = 12; assert.equal(g.ranking()[0], 3);
  const t = novo(); t.start(0); assert.deepEqual(t.slots.map(p => p.tie).sort(), [0, 1, 2, 3, 4, 5, 6, 7]);
});
T('chave 1x8, 4x5, 2x7, 3x6 e lugares de 1 a 8 com consolação', () => {
  const g = novo(); g.start(0); ate(g, 9); const r = g.ranking(); assert.deepEqual(g.br.rounds[0], [[r[0], r[7]], [r[3], r[4]], [r[1], r[6]], [r[2], r[5]]]);
  ate(g, 10); assert.equal(g.mu.length, 4); ate(g, 11); assert.deepEqual(g.mu.map(m => m.k), ['f', 't3', 't5', 't7']); assert.equal(new Set(g.mu.flatMap(m => m.p)).size, 8);
  while (g.phase !== 'end') passo(g); assert.deepEqual(g.slots.map(p => p.place).sort(), [1, 2, 3, 4, 5, 6, 7, 8]); assert.equal(g.slots[g.champion].place, 1);
});
T('sem consolação: 2 lutas na semi, 1 na final', () => { const g = novo({ consol: false }); g.start(0); ate(g, 10); assert.equal(g.mu.length, 2); ate(g, 11); assert.equal(g.mu.length, 1); while (g.phase !== 'end') passo(g); assert.equal(g.slots.filter(p => p.place === 1).length, 1); });
T('modificadores: rodadas 3 e 5, sem repetir, só ali; desligam', () => {
  for (let s = 0; s < 60; s++) { const g = novo({}, s); g.start(0); assert.notEqual(g.mods[3], g.mods[5]); for (const st of [0, 1, 2, 4, 6, 7, 8, 9, 10, 11]) assert.equal(g.modOf(st), 'trad'); const h = novo({ mods: false }, s); h.start(0); assert.equal(h.modOf(3), 'trad'); }
});
T('modificador não altera as tropas de verdade', () => { const a = JSON.stringify(C.FACTIONS); for (const k in C.MODS) { const A = arena({ mod: k }); for (let i = 0; i < 200; i++) A.step(C.DT); } assert.equal(JSON.stringify(C.FACTIONS), a); });
function exer(f, sq, o = {}) { const p = { pid: o.pid || 0, faction: f, hero: o.hero || 'miguel', squads: {}, cells: {}, upg: [], champs: {}, order: o.order || 'form', obj: '', merc: o.merc || '' }; for (const [k, n] of Object.entries(sq)) for (let i = 0; i < n; i++) { const c = C.autoCell(p, C.FACTIONS[f].squads.find(q => q.k === k)); p.cells[c] = k; p.squads[k] = (p.squads[k] || 0) + 1; } return p; }
function arena(o = {}, a, b) { return new C.Arena({ plat: 0, mod: o.mod, sides: [a || exer('ferro', { lanc: 3, best: 3, cler: 1, cour: 1, bali: 1 }), b || exer('cinza', { saq: 3, mach: 2, brut: 1, tamb: 1, lobo: 1 }, { pid: 1 })] }, C.mulberry(o.seed || 1)); }
T('Arena Estreita com a grade cheia: todos dentro, no próprio lado, sem empilhar', () => {
  const cheio = (f, pid) => { const p = exer(f, {}, { pid }); const ks = C.FACTIONS[f].squads.map(q => q.k); for (let c = 0; c < C.NCELLS; c++) { p.cells[c] = ks[c % 5]; p.squads[ks[c % 5]] = (p.squads[ks[c % 5]] || 0) + 1; } return p; };
  for (const f of Object.keys(C.FACTIONS)) { const A = arena({ mod: 'estreita' }, cheio(f, 0), cheio('palida', 1)); let pior = 0; assert.equal(A.plat.hz, 14.4);
    for (const u of A.units) { assert(Math.abs(u.z) <= 13.91 && Math.abs(u.x) <= 29.51 && u.x * A.sides[u.side].sign > 0); for (const v of A.units) if (v.id > u.id && !!u.s.fly === !!v.s.fly) { const d = Math.hypot(u.x - v.x, u.z - v.z); pior = Math.max(pior, 1 - d / (u.s.r + v.s.r)); } } assert(pior < .35, f + ' ' + pior); }
});
T('objetivos: critérios e pagamento único', () => {
  const g = novo(); const i = humano(g); g.start(0); g.apply(i, { type: 'obj', k: 'resist' }); assert.equal(g.slots[i].obj, ''); ate(g, 4); g.apply(i, { type: 'obj', k: 'mestre' }); g.apply(i, { type: 'obj', k: 'x' }); assert.equal(g.slots[i].obj, 'mestre');
  const S = own0 => ({ own0, lost: 0, used: false }), p = { pid: i, obj: '', objRes: '', blood: 0, bloodTotal: 0 }; const R = (obj, won, viv, S0, S1, t = 20) => { Object.assign(p, { obj, objRes: '', blood: 0 }); g.objResult(p, { sides: [S0, S1], winner: won, survivors: () => viv, t, furyT: 35 }, 0); const b = p.blood; g.objResult(p, { sides: [S0, S1], winner: won, survivors: () => viv, t, furyT: 35 }, 0); assert.equal(p.blood, b); return b; };
  assert.equal(R('resist', 0, 40, S(100), S(100)), 40); assert.equal(R('resist', 0, 39, S(100), S(100)), 0); assert.equal(R('resist', 1, 90, S(100), S(100)), 0); assert.equal(R('resist', 0, 0, S(0), S(100)), 0);
  assert.equal(R('ultima', 1, 0, S(100), { own0: 100, lost: 40 }), 40); assert.equal(R('ultima', 1, 0, S(100), { own0: 100, lost: 39 }), 0); assert.equal(R('ultima', 0, 0, S(100), { own0: 100, lost: 100 }), 0); assert.equal(R('decis', 0, 0, S(100), { own0: 100, lost: 90 }), 50); assert.equal(R('decis', 0, 0, S(100), { own0: 100, lost: 100 }, 36), 0);
  assert.equal(R('mestre', 0, 0, S(100), S(100)), 50); assert.equal(R('mestre', 0, 0, { own0: 100, used: true }, S(100)), 0);
});
T('mercador: desligado por padrão, 1 compra, só Ouro, desfaz, vale 1 luta', () => {
  const g = novo(); const i = humano(g); g.start(0); ate(g, 7); assert.equal(g.merchOpen(), false); const h = novo({ merch: true }); const j = humano(h); h.start(0); ate(h, 7); const p = h.slots[j], o0 = p.gold, b0 = p.blood; assert(h.merchOpen());
  h.apply(j, { type: 'merc', k: 'aux' }); h.apply(j, { type: 'merc', k: 'racao' }); assert.equal(p.gold, o0 - 40); assert.equal(p.merc, 'aux'); assert.equal(p.blood, b0); assert.equal(C.armyPts(p), 0); h.apply(j, { type: 'undo' }); assert.equal(p.gold, o0); assert.equal(p.merc, ''); h.apply(j, { type: 'merc', k: 'aux' });
  h.update(h.deadline); assert.equal(h.battle.arenas.flatMap(a => a.units).filter(u => u.pid === j).length, 4); luta(h, 0); assert.equal(p.merc, '');
});
T('magias: custo, limite, usos e sincronia (magia só de teste)', () => {
  assert.equal(Object.keys(C.SPELLS).length, 0); C.defSpell({ id: 't', n: 'Teste', cost: 100, area: 3, dur: 1, max: 2, tick(a, f, dt) { for (const u of a.inArea(f.si, f.x, f.z, f.half)) a.dmg(u, 50 * dt, a.sides[f.si].src); } });
  const g = novo(); const i = humano(g); g.start(0); const p = g.slots[i]; g.apply(i, { type: 'buy', k: 'lanc' }); p.blood = 250; p.bloodTotal = 900; p.pts = 3; assert.equal(g.useSpell(p, 't', 0, 0), false); g.update(g.deadline);
  for (let k = 0; k < 3; k++) g.apply(i, { type: 'spell', id: 't', x: 1, z: 1 }); g.apply(i, { type: 'spell', id: 'constructor' }); assert.equal(p.blood, 50); assert.equal(p.bloodTotal, 900); assert.equal(p.pts, 3); assert.equal(g.casts.filter(c => c.spell).length, 2); delete C.SPELLS.t;
});
T('emotes: intervalo de 5 segundos e opção de desligar', () => { const g = novo(); const i = humano(g); g.start(0); const q = () => g.msgs.filter(m => m.t === 'emote').length; g.now = 1000; g.apply(i, { type: 'emote', k: 'rir' }); g.now = 5900; g.apply(i, { type: 'emote', k: 'rir' }); assert.equal(q(), 1); g.now = 6000; g.apply(i, { type: 'emote', k: 'rir' }); g.now = 99999; g.apply(i, { type: 'emote', k: 'toString' }); assert.equal(q(), 2); g.opts.emotes = false; g.apply(i, { type: 'emote', k: 'rir' }); assert.equal(q(), 2); });
T('reconexão: só com a chave certa, bot assume e devolve, sem poder em dobro', () => {
  const g = novo(); const a = humano(g, 'ferro', 'miguel', 'chaveA'), b = g.addHuman('Bia', 'verde', 'chaveB'); g.apply(b, { type: 'hero', h: 'axe' }); g.start(0); g.apply(b, { type: 'buy', k: 'dria' }); g.update(g.deadline); const t0 = g.bLast;
  g.apply(b, { type: 'cast', x: 0, z: 0 }); g.leave(b); assert(g.slots[b].bot && g.slots[b].away); assert.equal(g.rejoin('errada'), -1); assert.equal(g.rejoin(''), -1); for (let k = 1; k < 10; k++) g.update(t0 + k * 1000); assert.equal(g.casts.filter(c => { const S = g.battle.arenas[c.a].sides[c.side]; return S.pid === b && !c.pet; }).length, 1);
  assert.equal(g.rejoin('chaveB'), b); assert.equal(g.slots[b].bot, false); assert.equal(g.slots[b].name, 'Bia'); assert(!JSON.stringify(g.pub(0)).includes('chave')); assert(g.syncPack().tick > 0);
});
const digest = B => B.arenas.map(a => [a.t.toFixed(3), a.winner, a.units.filter(u => !u.dead).map(u => [u.id, u.x.toFixed(6), u.z.toFixed(6), u.hp.toFixed(5)].join())].join('|')).join('#');
T('anfitrião, cliente e quem reconectou veem a mesma luta', () => {
  for (const st of [0, 3, 5, 6, 9]) {
    const cli = []; let c = null; const g = new C.Game({ rand: C.mulberry(40 + st), emit: m0 => { const m = JSON.parse(JSON.stringify(m0)); if (m.t === 'battle') c = new C.Battle(m.spec); if (m.t === 'cast' && c) c.queueCast(m.c); } }); const i = g.addHuman('Zé', 'cinza', 'k'); g.apply(i, { type: 'hero', h: 'igor' }); g.start(0);
    while (g.step < st || g.phase !== 'prep') { if (g.phase === 'prep') { g.slots[i].blood += 50; } passo(g); } g.slots[i].blood = 900; g.slots[i].gold += 200; for (let k = 0; k < 5; k++) g.apply(i, { type: 'buy', k: 'saq' }); g.update(g.deadline); const B = g.battle; let r = null;
    for (let k = 0; k < 2200 && !B.done; k++) { if (k === 60) g.apply(i, { type: 'cast', x: 2, z: 2 }); if (k === 80) g.apply(i, { type: 'pet' }); if (k === 150) { const s = JSON.parse(JSON.stringify(g.syncPack())); r = new C.Battle(s.spec); s.casts.forEach(q => r.queueCast(q)); while (r.tick < s.tick) r.step(C.DT); assert.equal(digest(r), digest(B)); } B.step(C.DT); c.step(C.DT); if (r) r.step(C.DT); }
    assert.equal(digest(B), digest(c)); if (r) assert.equal(digest(B), digest(r));
  }
});
T('revanche: mesmas pessoas e opções, recursos do zero', () => { const g = novo({ mods: false }); const i = humano(g, 'verde', 'igor'); g.start(0); ate(g, 9); g.rematch(); assert.equal(g.phase, 'lobby'); assert.equal(g.players.length, 1); const p = g.slots[i]; assert.deepEqual([p.name, p.faction, p.hero, p.blood, p.pts, p.wins, p.tok], ['Zé', 'verde', 'igor', 0, 0, 0, C.sha('carmesim:a')]); assert.equal(g.opts.mods, false); g.start(0); assert.equal(g.phase, 'prep'); });
T('quem foi eliminado sai sem virar bot; consolação continua com bot', () => { const g = novo({ consol: false }); g.start(0); ate(g, 10); const p = g.slots.find(q => q.elim); p.bot = false; g.leave(p.pid); assert(p.gone && !p.bot && p.place === 5); while (g.phase !== 'end') passo(g); assert(g.champion >= 0); });
T('eventos bônus: iguais para todos, variantes desligam', () => { const v = {}; for (let s = 0; s < 80; s++) { const g = novo({}, s); g.start(0); v[g.pves[1].k] = v[g.pves[2].k + '2'] = 1; assert.notEqual(g.pves[1].k, g.pves[2].k); const h = novo({ pve: false }, s); h.start(0); assert.equal(h.pves[2].k, 'campo'); } assert.deepEqual(Object.keys(v).sort(), ['campo', 'campo2', 'chefe2', 'mortos', 'mortos2']); });
T('extremos: exército vazio, só curandeiros, só artilharia, dois "Proteger retaguarda"', () => {
  for (const [a, b] of [[exer('ferro', {}), exer('verde', { dria: 2 }, { pid: 1 })], [exer('ferro', { cler: 5 }), exer('verde', { drui: 5 }, { pid: 1 })], [exer('ferro', { bali: 3 }), exer('ferro', { bali: 3 }, { pid: 1 })], [exer('ferro', { cour: 3, best: 3, bali: 1 }, { order: 'prot' }), exer('palida', { golem: 2, osso: 3 }, { pid: 1, order: 'prot' })]]) { const A = arena({}, a, b); let k = 0; while (!A.done && k++ < 3000) A.step(C.DT); assert(A.done && A.t < 60, 't=' + A.t); }
});
T('Miguel trava por 2s e deixa lento por mais 2s', () => {
  const A = arena({}, exer('ferro', { bali: 1 }), exer('ferro', { bali: 1 }, { pid: 1, hero: 'axe' })); for (let i = 0; i < 20; i++) A.step(C.DT);
  const e = A.units.find(u => u.side === 1), t0 = A.t; let trava = 0, lento = 0; A.cast(0, e.x, e.z); while (e.stun > 0 || e.slow > 0) { A.step(C.DT); if (e.stun > 0) trava = A.t - t0; if (e.slow > 0) lento = A.t - t0; }
  assert(Math.abs(trava - 2) < .11 && Math.abs(lento - 4) < .16, trava + ' ' + lento);
});
T('entrada em campo: 140 por lado, na ordem dos quadrados, campeão sem privilégio', () => {
  const p = exer('cinza', {}); for (let c = 0; c < 20; c++) { const q = Math.floor(c / 4) * C.GRID.cols + c % 4; p.cells[q] = 'saq'; } p.squads.saq = 20; p.cells[7] = 'c:merc'; p.champs.merc = 1; p.cells[C.GRID.cols * 2] = 'c:cacr'; p.champs.cacr = 1; p.squads.saq = 19;
  const A = arena({}, p), S = A.sides[0], us = A.units.filter(u => u.side === 0); assert.equal(us.length, C.ACTIVE_CAP); assert.equal(C.ACTIVE_CAP, 140);
  const nomes = [...us.map(u => u.s.name), ...S.reserve.slice().reverse().map(t => t.s.name)], sq = nomes.indexOf(C.CHAMP.cacr.n); assert.equal(sq, 16, 'campeão da 3ª linha da frente entra depois de 2 batalhões'); assert(S.reserve.some(t => t.s.name === C.CHAMP.merc.n), 'campeão no fundo espera como reforço');
  const r = S.reserve[S.reserve.length - 1], n = S.reserve.length; A.dmg(us[0], 1e6, A.units.find(u => u.side === 1)); assert.equal(S.reserve.length, n - 1); const novo = A.units[A.units.length - 1]; assert.equal(novo.s, r.s); assert(Math.abs(novo.x) > A.plat.hx - 2, 'entra pelo fundo');
});
// ---------- Maré Primordial ----------
const champ = (p, k, n = 1) => { for (let i = 0; i < n; i++) { const c = C.autoCell(p, C.CHAMP[k]); p.cells[c] = 'c:' + k; p.champs[k] = (p.champs[k] || 0) + 1; } return p; };
const roda = (A, s, f) => { for (let i = 0; i < s * 20 && !A.done; i++) { A.step(C.DT); if (f && f(A) === true) return true; } return false; };
T('Maré: 5 tropas, 4 campeões e 3 melhorias; cada facção só compra os seus campeões', () => {
  const f = C.FACTIONS.mare; assert.deepEqual([f.squads.length, f.upg.length, C.CHAMPS.filter(c => c.fac === 'mare').length], [5, 3, 4]);
  for (const k of [...f.squads.map(q => q.k), ...C.CHAMPS.map(c => c.k)]) assert(C.ROLES[k], k); const ks = Object.values(C.FACTIONS).flatMap(x => x.squads.map(q => q.k)).concat(C.CHAMPS.map(c => c.k)); assert.equal(new Set(ks).size, ks.length, 'chaves repetidas');
});
T('Sapagob: salta 1 vez e só em Avanço agressivo', () => {
  for (const order of ['agr', 'form']) { const A = arena({}, exer('mare', { sapo: 2 }, { order }), exer('ferro', { bali: 2 }, { pid: 1 })), n = new Map(); roda(A, 20, () => { for (const u of A.units) if (u.s.leap && u.lp > 0) { const q = n.get(u.id) || [u.x, u.z, 0]; q[2] = Math.max(q[2], Math.hypot(u.x - q[0], u.z - q[1])); n.set(u.id, q); } });
    if (order === 'form') assert.equal(n.size, 0); else { assert(n.size > 0); for (const q of n.values()) assert(q[2] <= C.MARE.leap.dist + .6, 'saltou ' + q[2]); } }
});
T('medo do Cachalote: 1 vez, até 6 alvos, 1 s; depois 3 s de resistência', () => {
  const A = arena({}, champ(exer('mare', {}), 'cach'), exer('cinza', { saq: 3 }, { pid: 1 })); let ev = 0, mx = 0; roda(A, 30, () => { ev += A.ev.filter(e => e.k === 'sp').length; A.ev.length = 0; mx = Math.max(mx, A.units.filter(u => u.fear > 0).length); for (const u of A.units) if (u.fear > 0) assert(u.rc >= u.fear + 2.9); }); assert.equal(ev, 1); assert(mx > 0 && mx <= 6, 'assustou ' + mx);
  const u = A.units.find(x => !x.dead) || A.units[0]; u.rc = 0; assert(A.control(u, 1)); assert(!A.control(u, 1)); u.rc = 0; u.s = Object.assign({}, u.s, { boss: 1 }); assert(!A.control(u, 1), 'chefe não se assusta');
});
T('Naga: onda fere em faixa, empurra no máximo 4, lentidão não soma e ninguém sai da arena', () => {
  const A = arena({}, champ(exer('mare', {}), 'naga', 2), exer('cinza', { saq: 4 }, { pid: 1 })); let viu = 0; roda(A, 40, () => { viu = Math.max(viu, A.units.filter(u => u.push > 0).length); for (const u of A.units) { assert(Math.abs(u.x) <= A.plat.hx && Math.abs(u.z) <= A.plat.hz); if (u.mslow > 0) assert(u.mslowK === .8); } }); assert(viu > 0 && viu <= 8);
});
T('Peixe-Diabo enfraquece até 4 sem acumular; Sacerdote cura até 4 por vez', () => {
  const A = arena({}, champ(exer('mare', { casc: 3 }), 'diab'), exer('cinza', { saq: 4 }, { pid: 1 })); let w = 0; roda(A, 30, () => { w = Math.max(w, A.units.filter(u => u.weak > 0).length); for (const u of A.units) if (u.weak > 0) assert.equal(u.weakK, .85); }); assert(w > 0 && w <= 4, 'fracos ' + w);
  const B = arena({}, champ(exer('mare', { casc: 3 }), 'sace'), exer('ferro', { bali: 1 }, { pid: 1 })), us = B.units.filter(u => u.side === 0); for (const u of us) { u.x = 10 + u.id * .1; u.z = u.id * .1; u.hp = u.max * .5; } B.units.find(u => u.s.healN).hcd = .01; B.ev.length = 0; B.step(C.DT); assert.equal(B.ev.filter(e => e.k === 'heal').length, 4);
});
T('casco, cardume e piranhas mexem só no ataque básico', () => {
  const A = arena({}, exer('mare', { casc: 2 }), exer('ferro', { best: 1 }, { pid: 1 })), t = A.units[0], tira = (...a) => { const h = t.hp; A.dmg(t, 100, null, ...a); return Math.round((h - t.hp) * 100) / 100; };
  assert.deepEqual([tira(), tira(1), tira(2)], [100, 100, 85]); t.s = Object.assign({}, t.s, { cdm: 1 }); t.cdN = 2; const k = C.MARE.cardume.k; assert.deepEqual([tira(), tira(1), tira(2)], [100, Math.round(k * 1e4) / 100, Math.round(85 * k * 100) / 100]); t.cdN = 1; assert.equal(tira(1), 100);
  const p = champ(exer('mare', {}), 'naga'); p.upg = ['m1', 'm2', 'm3']; const B = arena({}, p); const n = B.units.find(u => u.s.wave); assert(n.s.pir && n.s.cdm, 'melhoria vale para o campeão'); const q = champ(exer('mare', {}), 'sace'); q.upg = ['m3']; assert.equal(arena({}, q).units.find(u => u.s.healN).s.heal[0], 65 * C.MARE.bencao); assert.equal(C.CHAMP.sace.u.heal[0], 65);
});
T('Maré: mesma semente dá a mesma luta no anfitrião e no cliente', () => {
  const p = champ(champ(champ(champ(exer('mare', { sapo: 3, cusp: 2, trai: 2, casc: 1, xmar: 1 }, { order: 'agr' }), 'cach'), 'diab'), 'sace'), 'naga'); p.upg = ['m1', 'm2', 'm3']; const q = champ(exer('mare', { sapo: 2, trai: 3, cusp: 3 }, { pid: 1, hero: 'axe' }), 'naga', 2);
  const spec = { seed: 99, arenas: [{ plat: 8, final: true, sides: [Object.assign(p, { auto: true }), Object.assign(q, { auto: true })] }] }, fim = () => { const B = new C.Battle(JSON.parse(JSON.stringify(spec))); while (!B.done) B.step(C.DT); const A = B.arenas[0]; return JSON.stringify([A.winner, A.t, A.units.map(u => [u.s.name, u.x, u.z, u.hp])]); }; assert.equal(fim(), fim());
});
console.log(n + ' testes passaram');
