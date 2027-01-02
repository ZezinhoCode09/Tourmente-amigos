// Torneio Carmesim: modo online (PeerJS / WebRTC).
// Não há servidor de jogo: o navegador do líder é a autoridade da sala. Ele confere cada pedido (regras em core.js) e manda o resultado para todos.
// Se o líder sair, assume a pessoa conectada que entrou primeiro, com uma cópia da partida que ela já tinha.
(function () {
const C = window.Core, PRE = 'torneio-carmesim-v2-', LISTA = 12, EPOCAS = 8, T = { silencio: 20000, vivo: 4000, vez: 9000, desiste: 40000, lista: 10000 };
const rnd = n => Array.from(crypto.getRandomValues(new Uint8Array(n)));
const ALFA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', okCode = c => typeof c === 'string' && /^[A-HJ-NP-Z2-9]{4}$/.test(c);
// a sala troca de endereço a cada troca de líder: código, depois código-1, código-2...
const addr = (code, ep) => PRE + code + (ep ? '-' + ep : '');
function loadPeer() {
  if (window.Peer) return Promise.resolve();
  return new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js'; s.onload = res; s.onerror = () => rej(new Error('script')); document.head.append(s); });
}
// Caminhos da conexão. STUN descobre o endereço de cada um; TURN é um repassador público (Open Relay) para quando as duas redes não se deixam ligar direto.
// O repassador antigo do PeerJS foi desligado. A senha abaixo é pública e publicada pelo próprio Open Relay, não é segredo nosso.
const RELAY = { host: 'staticauth.openrelay.metered.ca', senha: 'openrelayprojectsecret' };
let ICE = [{ urls: 'stun:stun.l.google.com:19302' }];
async function prepICE() {
  try {
    const u = String(Math.floor(Date.now() / 1000) + 86400), e = new TextEncoder(), k = await crypto.subtle.importKey('raw', e.encode(RELAY.senha), { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
    const c = btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign('HMAC', k, e.encode(u))))), h = RELAY.host;
    ICE = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: ['turn:' + h + ':80', 'turn:' + h + ':443?transport=tcp', 'turns:' + h + ':443?transport=tcp'], username: u, credential: c }];
  } catch (e) {}
}
const novoPeer = id => new window.Peer(id, { config: { iceServers: ICE } });
const pronta = () => Promise.all([loadPeer(), prepICE()]);
const kill = p => { if (p) try { p.destroy(); } catch (e) {} };
const send = (c, m) => { if (c && c.open) try { c.send(m); } catch (e) {} };
// chave de volta: criada neste navegador quando entra na sala; só ela devolve a vaga
// Duas abas do mesmo navegador não podem usar a mesma chave: a segunda ganha uma chave própria
const minhas = new Set();
const segura = t => { if (minhas.has(t)) return Promise.resolve(true); if (!navigator.locks) return Promise.resolve(true); return new Promise(res => navigator.locks.request('tc_' + t, { ifAvailable: true }, l => { res(!!l); if (l) { minhas.add(t); return new Promise(() => {}); } }).catch(() => res(true))); };
const novaChave = () => rnd(16).map(b => b.toString(16).padStart(2, '0')).join('');
const guarda = (code, t) => { try { sessionStorage.setItem('tc_tok_' + code, t); } catch (e) {} try { localStorage.setItem('tc_room', JSON.stringify({ c: code, t })); } catch (e) {} return t; };
async function roomKey(code) {
  let t = null; try { t = sessionStorage.getItem('tc_tok_' + code); } catch (e) {}
  if (!t) try { const o = JSON.parse(localStorage.getItem('tc_room') || '{}'); if (o.c === code) t = o.t; } catch (e) {}
  if (t && await segura(t)) return guarda(code, t);
  const n = novaChave(); segura(n); if (!t) return guarda(code, n);
  try { sessionStorage.setItem('tc_tok_' + code, n); } catch (e) {} return n;
}

// H = ligação com o jogo: game(), setGame(g), handle(m), me(), setMe(pid), view(), battle(), hello(), mode(m), fail(texto), info(título, texto), lost()
window.Rede = H => {
  let role = '', peer = null, conn = null, code = '', ep = 0, tok = '', pub = false, beacon = null, snap = null, snapT = 0, snapD = 0, lost = 0, gone = false, seq = 0, timer = 0, fresh = false;
  const conns = new Map();

  // ---------- líder ----------
  // manda antes de mostrar: a tela do líder pode trocar cores na cópia dela
  function emit(m) { for (const c of conns.values()) send(c, m); H.handle(m); if (m.t === 'state' || m.t === 'battle' || m.t === 'cast') backup(); }
  function backup(now) {
    clearTimeout(snapD); const w = now ? 0 : 700 - (Date.now() - snapT); if (w > 0) { snapD = setTimeout(backup, w); return; } const g = H.game(); if (role !== 'host' || !g) return; snapT = Date.now();
    const to = C.heirs(g.slots, g.leader).slice(0, 2).map(p => conns.get(p)).filter(Boolean); if (to.length) { const m = { t: 'copia', g: g.save(Date.now()) }; to.forEach(c => send(c, m)); }
  }
  const args = () => ({ emit, remap(map) { const old = [...conns]; conns.clear(); H.setMe(map[H.me()]); for (const [p, c] of old) { if (map[p] === undefined) continue; c.pid = map[p]; conns.set(c.pid, c); send(c, { t: 'welcome', pid: c.pid }); } } });
  const drop = (c, bye) => { if (c.pid !== undefined && conns.get(c.pid) === c) { conns.delete(c.pid); const g = H.game(), p = c.pid; c.pid = undefined; if (g) { g.now = Date.now(); g.leave(p, bye); backup(); } } };
  function serve(P) {
    peer = P;
    P.on('connection', c => { c.seen = Date.now(); c.tk = 60; c.on('data', d => recv(c, d)); c.on('close', () => drop(c, false)); c.on('error', () => {}); });
    P.on('disconnected', () => { if (peer === P && !P.destroyed) setTimeout(() => { try { if (peer === P) P.reconnect(); } catch (e) {} }, 1500); });
  }
  function recv(c, d) {
    const g = H.game(); if (role !== 'host' || !d || typeof d !== 'object' || !g) return; c.seen = Date.now(); if (d.t === 'oi') return;
    if (c.tk-- <= 0) return; // pedidos demais: ignora até o próximo segundo
    g.now = Date.now();
    if (d.t === 'hello') {
      if (c.pid !== undefined) return; const k = typeof d.tok === 'string' ? d.tok.slice(0, 64) : ''; let pid = g.rejoin(k);
      const back = pid >= 0;
      if (!back) { pid = g.addHuman(String(d.name || 'Jogador').slice(0, 16), typeof d.f === 'string' && Object.prototype.hasOwnProperty.call(C.FACTIONS, d.f) ? d.f : 'rand', k); if (pid < 0) { send(c, { t: 'full', r: g.phase === 'lobby' ? 'A sala está cheia. Peça ao líder para abrir mais uma vaga.' : 'A partida já começou.' }); setTimeout(() => c.close(), 800); return; } g.apply(pid, { type: 'hero', h: String(d.h || 'rand') }); }
      const oc = conns.get(pid); c.pid = pid; conns.set(pid, c); if (oc && oc !== c) { oc.pid = undefined; oc.close(); }
      send(c, { t: 'welcome', pid }); send(c, { t: 'state', s: g.pub(Date.now()) }); const y = g.syncPack(); if (y) send(c, y);
      g.dirty = true; if (g.phase === 'lobby') { g.lastEmit = 0; emit({ t: 'note', m: g.slots[pid].name + (back ? ' voltou para a sala.' : ' entrou na sala.') }); } return;
    }
    if (c.pid === undefined) return;
    if (d.t === 'act') { const r = g.apply(c.pid, d.a); if (r) send(c, { t: 'deny', m: r }); }
    else if (d.t === 'chat') emit({ t: 'chat', pid: c.pid, m: String(d.m || '').slice(0, 200) });
    else if (d.t === 'tchau') { const n = g.slots[c.pid] && g.slots[c.pid].name; drop(c, true); if (g.phase === 'lobby' && n) emit({ t: 'note', m: n + ' saiu da sala.' }); c.close(); }
  }
  // salas abertas para todos ocupam um dos 12 endereços fixos da lista. Quem procura pergunta aos 12
  function announce(i = 0, off = rnd(1)[0] % LISTA) {
    if (role !== 'host' || !pub || i >= LISTA) return; const B = beacon = novoPeer(PRE + 'lista-' + (off + i) % LISTA);
    B.on('connection', c => c.on('open', () => { const g = H.game(), L = g && g.lob; if (L && role === 'host') send(c, { t: 'sala', code, ep, n: g.slots[g.leader] ? g.slots[g.leader].name : '', h: g.humans().length, v: L.humans, b: L.bots, on: g.phase === 'lobby' }); setTimeout(() => c.close(), 2500); }));
    B.on('error', e => { if (e && e.type === 'unavailable-id' && beacon === B) { kill(B); announce(i + 1, off); } });
    B.on('disconnected', () => { if (beacon === B && !B.destroyed) setTimeout(() => { try { if (beacon === B) B.reconnect(); } catch (e) {} }, 1500); });
  }
  async function host(o) {
    try { await pronta(); } catch (e) { return H.fail(e); } close(true); const my = ++seq; let tries = 0;
    const open = () => {
      const cd = rnd(4).map(b => ALFA[b % 32]).join(''), P = novoPeer(addr(cd, 0)), to = setTimeout(() => { if (my === seq && role !== 'host') { seq++; kill(P); H.fail({}); } }, 12000);
      P.on('open', () => { if (my !== seq || role === 'host') return; clearTimeout(to); role = 'host'; code = cd; ep = 0; pub = !!o.pub; tok = guarda(cd, novaChave()); segura(tok); serve(P); H.mode('host', cd);
        const g = new C.Game(Object.assign(args(), { speed: o.speed, opts: o.opts, lobby: { humans: o.humans, bots: o.bots, online: true } })), h = H.hello(); H.setGame(g); g.now = Date.now(); const pid = g.addHuman(h.name, h.f, tok); g.leader = pid; H.setMe(pid); g.apply(pid, { type: 'hero', h: h.h }); g.apply(pid, { type: 'synced' }); g.update(Date.now()); announce(); });
      P.on('error', e => { if (my !== seq) return; if (role !== 'host') { clearTimeout(to); kill(P); if (e && e.type === 'unavailable-id' && tries++ < 5) return open(); seq++; H.fail(e); } });
    }; open();
  }

  // ---------- quem entra ----------
  // tenta os endereços da sala ao mesmo tempo; vale o primeiro que atender
  // miss = endereços onde não há ninguém. Se algum existe mas a ligação direta não abre, o motivo é a rede, e não o código da sala
  function dial(eps, ok, no, espera = 12000, achou) {
    const P = novoPeer(), miss = new Set(), ruim = new Set(), K = new Map(); let done = false, to = 0, av = 0;
    const end = f => { if (done) return; done = true; clearTimeout(to); clearTimeout(av); f(); }, falha = e => end(() => { kill(P); no(e, [...miss]); });
    const ve = () => { if (miss.size >= eps.length) falha({ type: 'peer-unavailable' }); else if (miss.size + ruim.size >= eps.length) falha({ type: 'sem-ligacao' }); };
    to = setTimeout(() => falha({ type: 'sem-servidor' }), 12000);
    P.on('open', () => {
      if (done) return; clearTimeout(to); to = setTimeout(() => falha({ type: 'sem-ligacao' }), espera);
      for (const e of eps) {
        const k = P.connect(addr(code, e), { reliable: true, serialization: 'json' }); if (!k) continue; K.set(e, k); const caiu = () => { if (!done && !miss.has(e)) { ruim.add(e); ve(); } };
        k.on('open', () => { if (done) { k.close(); return; } end(() => ok(P, k, e)); }); k.on('error', caiu); k.on('close', caiu);
      }
    });
    P.on('error', e => {
      if (!e || e.type !== 'peer-unavailable') { if (!e || e.type !== 'webrtc') falha(e); return; }
      const x = eps.find(x => String(e.message).endsWith(addr(code, x))); if (x === undefined || miss.has(x)) return; // o servidor pode avisar duas vezes do mesmo endereço
      miss.add(x); const k = K.get(x); if (k) try { k.close(); } catch (e) {}
      ve(); if (!done && achou && !av) av = setTimeout(() => { if (!done) achou(); }, 1500);
    });
  }
  function enter(P, k, e) {
    kill(peer); peer = P; conn = k; ep = e; role = 'client'; lost = 0; gone = false; fresh = true; k.seen = Date.now(); H.setGame(null); H.mode('client', code);
    k.on('data', m => {
      if (conn !== k || !m || typeof m !== 'object') return; k.seen = Date.now(); if (m.t === 'oi') return;
      if (m.t === 'copia') { snap = m.g; return; } if (m.t === 'saindo') { gone = true; if (m.g) snap = m.g; onLost(k); return; }
      if (m.t === 'full') { close(true); H.mode('menu'); H.info('Não deu para entrar', String(m.r || 'A sala está cheia ou a partida já começou.')); return; }
      if (m.t === 'rules' || m.t === 'welcome') fresh = true;
      H.handle(m); if (m.t === 'state' && fresh) { fresh = false; if (m.s.phase === 'lobby') send(k, { t: 'act', a: { type: 'synced' } }); }
    });
    k.on('close', () => onLost(k)); const h = H.hello(); send(k, { t: 'hello', name: h.name, f: h.f, h: h.h, tok });
  }
  async function join(cd, hint) {
    cd = String(cd || '').trim().toUpperCase(); if (!okCode(cd)) return H.info('Código', 'Digite o código de 4 letras que o líder da sala passou.');
    try { await pronta(); } catch (e) { return H.fail(e); } close(true); const my = ++seq; code = cd; H.mode('entrando', cd); const tk = await roomKey(cd); if (my !== seq) return; tok = tk;
    const eps = Number.isInteger(hint) && hint >= 0 && hint < EPOCAS ? [hint] : Array.from({ length: EPOCAS }, (x, i) => i);
    dial(eps, (P, k, e) => { if (my !== seq) return kill(P); enter(P, k, e); }, e => { if (my !== seq) return; seq++; H.mode('menu'); H.fail(e); }, 30000, () => { if (my === seq) H.mode('achou', cd); });
  }
  // conexão caiu. Primeiro procura o mesmo líder; se ele se foi, cada herdeiro tem a sua vez de assumir, sempre na mesma ordem
  function onLost(k) {
    if (role !== 'client' || conn !== k) return; const v = H.view(), old = v ? v.leader : -1, fila = v ? C.heirs(v.players, old) : [], vez = fila.indexOf(H.me()); conn = null; lost = Date.now(); const my = ++seq, ep0 = ep; let sumiu = gone; H.lost(gone); // sumiu = o endereço do líder não existe mais
    const base = lost + (gone ? 0 : 5000), eps = () => Array.from({ length: EPOCAS }, (x, i) => (ep0 + i) % EPOCAS).filter(e => !(gone && e === ep0));
    const turn = () => {
      if (my !== seq || role !== 'client') return; const now = Date.now();
      if (vez >= 0 && snap && now >= base + vez * T.vez && (sumiu || now > lost + 25000)) return assume((ep0 + 1 + vez) % EPOCAS, my, old);
      if (now > base + fila.length * T.vez + T.desiste) { close(true); H.mode('menu'); H.info('Conexão', 'A conexão com a sala caiu e não consegui voltar. Se ela ainda estiver aberta, entre de novo com o código ' + code + ' neste mesmo navegador: sua vaga fica guardada por um tempo.'); return; }
      dial(eps(), (P, c, e) => { if (my !== seq) return kill(P); enter(P, c, e); }, (x, miss) => { if (miss && miss.includes(ep0)) sumiu = true; if (my === seq) timer = setTimeout(turn, 1200); });
    }; clearTimeout(timer); turn();
  }
  function assume(e, my, old) {
    const P = novoPeer(addr(code, e)), again = () => { if (my !== seq) return; kill(P); snap = null; onLostAgain(); }, onLostAgain = () => { const k = conn = {}; onLost(k); }, to = setTimeout(again, 10000);
    P.on('error', x => { if (role !== 'host' || peer !== P) { clearTimeout(to); again(); } });
    P.on('open', () => {
      if (role === 'host' && peer === P) return; // só voltou ao servidor de salas
      if (my !== seq) return kill(P); clearTimeout(to); const h = C.sha('carmesim:' + tok), s = snap.slots.find(p => p && p.tok === h); if (!s) return again();
      kill(peer); role = 'host'; ep = e; conns.clear(); serve(P); const g = C.Game.load(snap, args(), s.pid, Date.now(), H.battle(), gone); snap = null; H.setGame(g); H.setMe(s.pid); if (g.phase === 'lobby') g.apply(s.pid, { type: 'synced' });
      H.mode('host', code); g.lastEmit = 0; g.update(Date.now()); emit({ t: 'note', m: g.slots[s.pid].name + ' agora é o líder da sala.' }); announce();
    });
  }
  // lista de salas: pergunta aos 12 endereços e vai mostrando quem responde
  async function list(cb) {
    try { await pronta(); } catch (e) { cb([], true, e); return; } const P = novoPeer(), out = [], sem = new Set(); let done = false;
    const end = e => { if (done) return; done = true; clearTimeout(to); kill(P); cb(out, true, e); }, to = setTimeout(() => end(), T.lista); let left = LISTA;
    P.on('open', () => { for (let i = 0; i < LISTA; i++) { const k = P.connect(PRE + 'lista-' + i, { reliable: true, serialization: 'json' }); if (k) k.on('data', m => {
      if (done || !m || m.t !== 'sala' || !okCode(m.code) || out.some(s => s.code === m.code)) return; const n = v => Number.isInteger(v) && v >= 0 && v <= 8 ? v : 0; out.push({ code: m.code, ep: n(m.ep), n: String(m.n || 'Sala').slice(0, 16), h: n(m.h), v: n(m.v), b: n(m.b), on: m.on === true }); cb(out, false); if (--left <= 0) end(); }); } });
    P.on('error', e => { if (e && e.type === 'peer-unavailable') { if (sem.has(e.message)) return; sem.add(e.message); if (--left <= 0) end(); } else if (!e || e.type !== 'webrtc') end(e); });
  }

  // ---------- os dois ----------
  function close(quiet) {
    seq++; clearTimeout(timer); clearTimeout(snapD); const P = peer, B = beacon, all = [...conns.values()], g = H.game();
    if (role === 'host') { const m = { t: 'saindo', g: g ? g.save(Date.now()) : null }, two = g ? C.heirs(g.slots, g.leader).slice(0, 2) : []; for (const c of all) send(c, two.includes(c.pid) ? m : { t: 'saindo' }); } else if (role === 'client' && quiet !== 'agora') send(conn, { t: 'tchau' }); // recarregar ou fechar a aba conta como queda: a vaga espera
    role = ''; peer = conn = beacon = snap = null; conns.clear(); kill(B); if (P) { if (quiet === 'agora') kill(P); else setTimeout(() => kill(P), 500); }
  }
  // A sala só existe enquanto o líder fala com o servidor de salas. O navegador freia os relógios de aba escondida, então quem marca o tempo é um worker
  const volta = P => { if (P && !P.destroyed) try { if (P.disconnected) P.reconnect(); else if (P.socket) P.socket.send({ type: 'HEARTBEAT' }); } catch (e) {} };
  const sinal = () => { if (role === 'host') { volta(peer); volta(beacon); } };
  try { const w = new Worker(URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 5000)'], { type: 'text/javascript' }))); w.onmessage = sinal; } catch (e) { setInterval(sinal, 5000); }
  // celular que dormiu ou trocou de rede: a ligação antiga pode estar morta sem avisar, então refaz. As conexões dos jogadores continuam
  let some = 0; const refaz = () => { if (role === 'host') for (const P of [peer, beacon]) if (P && !P.destroyed && !P.disconnected) try { P.disconnect(); } catch (e) {} setTimeout(sinal, 100); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) some = Date.now(); else if (some && Date.now() - some > 20000) refaz(); });
  addEventListener('online', refaz);
  addEventListener('pagehide', () => { if (role) close('agora'); });
  setInterval(() => {
    const now = Date.now(); if (role === 'host') for (const c of [...conns.values()]) { if (now - c.seen > T.silencio) { drop(c, false); c.close(); } }
    else if (role === 'client' && conn && conn.seen && now - conn.seen > T.silencio) { const k = conn; onLost(k); try { k.close(); } catch (e) {} }
  }, 1000);
  setInterval(() => { for (const c of conns.values()) send(c, { t: 'oi' }); if (role === 'client') send(conn, { t: 'oi' }); }, T.vivo);
  setInterval(() => { for (const c of conns.values()) c.tk = 60; }, 1000);
  return {
    host, join, list, close, get role() { return role; }, get code() { return code; }, get ep() { return ep; }, get pub() { return pub; }, get conns() { return conns; }, get conn() { return conn; }, get peer() { return peer; }, T,
    lastCode() { try { const o = JSON.parse(localStorage.getItem('tc_room') || '{}'); return okCode(o.c) ? o.c : ''; } catch (e) { return ''; } },
    act(a) { if (role === 'client') send(conn, { t: 'act', a }); }, chat(m) { if (role === 'host') emit({ t: 'chat', pid: H.me(), m }); else send(conn, { t: 'chat', m }); },
    setPub(v) { pub = !!v; if (!pub) { kill(beacon); beacon = null; } else if (!beacon) announce(); },
  };
};
})();
