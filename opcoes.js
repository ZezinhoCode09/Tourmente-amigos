// Torneio Carmesim: opções pessoais (áudio, vídeo, interface), gerenciador de som, tela de opções e créditos.
// Tudo aqui vale só para este computador. Nada entra na simulação nem é enviado para os outros jogadores.
(function () {
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
const lowMotion = !!(window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches);

// ======================= OPÇÕES =======================
// Só enfeite muda com a qualidade. Projéteis, poderes, áreas de dano, atordoamento e auras aparecem sempre.
const PRESETS = {
  baixa: { shadow: 1, parts: 0, amb: false, veg: false, crit: false, smoke: false, ember: false, dust: false, light: false, dens: 40, fxq: 0 },
  media: { shadow: 2, parts: 1, amb: true, veg: false, crit: true, smoke: false, ember: true, dust: true, light: false, dens: 70, fxq: 1 },
  alta: { shadow: 3, parts: 2, amb: true, veg: true, crit: true, smoke: true, ember: true, dust: true, light: true, dens: 100, fxq: 2 },
  ultra: { shadow: 3, parts: 3, amb: true, veg: true, crit: true, smoke: true, ember: true, dust: true, light: true, dens: 100, fxq: 3 },
};
const PRESET_N = { baixa: 'Baixa', media: 'Média', alta: 'Alta', ultra: 'Ultra', livre: 'Personalizada' };
const RES = ['1920x1080', '1600x900', '1366x768', '1280x720', '1024x768'];
const DEF = {
  a: { geral: 80, bgm: 45, atk: 55, sfx: 70, voz: 85, m_geral: false, m_bgm: false, m_atk: false, m_sfx: false, m_voz: false },
  g: Object.assign({ res: 'auto', gamma: 100, bright: 100, preset: 'alta', fps: 0 }, PRESETS.alta),
  u: { scale: 100, dmg: 1, heal: true, life: 1, own: 0, names: true, hover: true, anim: true, rm: lowMotion, shake: !lowMotion, fps: false, cb: 0, emo: true, auto: true, cam: 100 },
};
// valores aceitos: [mínimo, máximo] ou lista
const LIM = { a: { '*': [0, 100] }, g: { res: ['auto', ...RES], gamma: [60, 160], bright: [60, 140], preset: Object.keys(PRESET_N), fps: [0, 30, 60, 120], shadow: [0, 1, 2, 3], parts: [0, 1, 2, 3], fxq: [0, 1, 2, 3], dens: [20, 100] }, u: { scale: [80, 130], dmg: [0, 1, 2], life: [0, 1, 2], own: [0, 1], cb: [0, 1, 2], cam: [50, 200] } };
const good = (s, k, v) => { const d = DEF[s][k]; if (typeof v !== typeof d) return false; if (typeof v === 'boolean') return true; const L = LIM[s][k] || LIM[s]['*']; if (typeof v === 'number' && !Number.isFinite(v)) return false; return L.length === 2 && typeof L[0] === 'number' ? v >= L[0] && v <= L[1] : L.includes(v); };
const clone = o => JSON.parse(JSON.stringify(o));
const S = clone(DEF);
{ // o que estava salvo; valor estranho volta ao padrão. Sem nada salvo, aproveita as opções das versões antigas
  let o = null; try { o = JSON.parse(ls.get('tc_cfg')); } catch (e) {}
  if (o && typeof o === 'object') { for (const s in DEF) for (const k in DEF[s]) if (o[s] && good(s, k, o[s][k])) S[s][k] = o[s][k]; }
  else {
    const v = ls.get('tc_vol'); if (v !== null && good('a', 'geral', +v)) S.a.geral = +v; if (ls.get('tc_snd') === '0') S.a.m_geral = true;
    if (ls.get('tc_emo') === '0') S.u.emo = false; if (ls.get('tc_auto') === '0') S.u.auto = false; const c = Math.round(+ls.get('tc_cam') * 100); if (c && good('u', 'cam', c)) S.u.cam = c;
    if (ls.get('tc_fx') === '0') Object.assign(S.g, PRESETS.baixa, { preset: 'baixa' });
  }
}
const subs = [];
const save = () => ls.set('tc_cfg', JSON.stringify(S));
function set(s, k, v) { if (!good(s, k, v) || S[s][k] === v) return; S[s][k] = v; save(); subs.forEach(f => f(s)); }
function setAll(s, o) { for (const k in o) if (good(s, k, o[k])) S[s][k] = o[k]; save(); subs.forEach(f => f(s)); }
const Opc = window.Opc = { S, DEF, PRESETS, PRESET_N, RES, set, setAll, on: f => subs.push(f), good };

// cores para quem confunde cores: outra paleta e, se quiser, um símbolo para cada jogador
const CB = ['#d55e00', '#0072b2', '#009e73', '#e69f00', '#cc79a7', '#56b4e9', '#f0e442', '#a5a5a5'], CBN = ['Vermelhão', 'Azul', 'Verde-azulado', 'Laranja', 'Púrpura', 'Azul-claro', 'Amarelo', 'Cinza'], SYM = ['●', '■', '▲', '◆', '★', '✚', '⬟', '✖'];
Opc.color = i => S.u.cb ? CB[i] : window.Core.PCOL[i]; Opc.colorName = i => S.u.cb ? CBN[i] : window.Core.PCN[i]; Opc.sym = i => S.u.cb === 2 && i >= 0 ? SYM[i] : '';
Opc.motion = () => !S.u.rm;

// brilho e gama: mesma conta na tela do jogo (placa de vídeo) e na área de calibração. A gama não mexe no preto nem no branco;
// brilho acima de 100% comprime só os tons mais claros, para nada estourar
Opc.tone = (c, gamma, bright) => { const b = bright / 100; let x = Math.pow(c, 100 / gamma) * b; if (b > 1 && x > .8) x = .8 + (x - .8) * .2 / (b - .8); return x; };

// ======================= SOM =======================
// Um lugar só para tocar qualquer som. Cada som pertence a um único canal; canal -> geral -> limitador -> caixa de som.
const CH = ['bgm', 'atk', 'sfx', 'voz'], CH_MAX = { atk: 14, sfx: 12, voz: 8, bgm: 4 };
const V = f => ({ ch: 'voz', file: f, max: 3, vol: .8 });
// max = quantos iguais ao mesmo tempo; gap = intervalo mínimo entre dois iguais (s). Para usar um arquivo no lugar do som sintetizado, troque syn por file
const SONS = {
  miguel_sel: V('miguel_sel'), miguel_s2: V('miguel_s2'), miguel_s3: V('miguel_s3'), miguel_s4: V('miguel_s4'), axe_sel: V('axe_sel'), axe_sel1: V('axe_sel1'), axe_sel2: V('axe_sel2'), axe_web: V('axe_web'), igor_sel: V('igor_sel'),
  lamina: { ch: 'atk', max: 3, gap: .07, vol: .3, syn: [.22, (t, r) => (Math.sin(t * 12800) + Math.sin(t * 17300) * .7 + Math.sin(t * 24100) * .4) * Math.exp(-t * 26) * .4 + r() * Math.exp(-t * 90) * .6] },
  pancada: { ch: 'atk', max: 3, gap: .08, vol: .5, syn: [.25, (t, r) => Math.sin(420 * t * Math.exp(-t * 5)) * Math.exp(-t * 17) + r() * Math.exp(-t * 70) * .35] },
  garra: { ch: 'atk', max: 3, gap: .08, vol: .32, syn: [.16, (t, r) => r() * Math.exp(-t * 32) * (Math.sin(t * 340) > -.2 ? 1 : .15)] },
  disparo: { ch: 'atk', max: 3, gap: .08, vol: .26, syn: [.2, (t, r) => r(.35) * Math.sin(Math.min(1, t * 9) * Math.PI) + Math.sin(t * 1500 * (1 - t)) * Math.exp(-t * 45) * .5] },
  flecha: { ch: 'atk', max: 3, gap: .07, vol: .32, syn: [.12, (t, r) => r(.6) * Math.exp(-t * 60) + Math.sin(t * 900) * Math.exp(-t * 50) * .6] },
  cerco: { ch: 'atk', max: 2, gap: .15, vol: .8, syn: [.8, (t, r) => Math.sin(300 * t * Math.exp(-t * 2.4)) * Math.exp(-t * 6) + r(.12) * Math.exp(-t * 7) * 1.3] },
  feitico: { ch: 'atk', max: 3, gap: .1, vol: .22, syn: [.3, t => Math.sin(t * 2600 * (1 + t * 1.5)) * Math.exp(-t * 13) * (.6 + .4 * Math.sin(t * 160))] },
  cura: { ch: 'sfx', max: 2, gap: .3, vol: .2, syn: [.6, t => (Math.sin(t * 4934) + Math.sin(t * 6220) * (t > .08 ? 1 : 0) + Math.sin(t * 7392) * (t > .16 ? 1 : 0)) * Math.exp(-t * 7) * .33] },
  explosao: { ch: 'sfx', max: 2, gap: .2, vol: .7, syn: [1, (t, r) => r(.08) * Math.exp(-t * 4.5) * 2 + Math.sin(230 * t * Math.exp(-t * 2)) * Math.exp(-t * 5)] },
  cartas: { ch: 'sfx', max: 4, gap: .05, vol: .5, syn: [.3, (t, r) => { const k = t % .09; return t < .27 ? r(.7) * Math.exp(-k * 55) : 0; }] },
  bichos: { ch: 'sfx', max: 2, gap: .2, vol: .3, syn: [.5, t => Math.sin(t * 3300 * (1 + .25 * Math.sin(t * 25))) * Math.exp(-t * 6)] },
  fogueira: { ch: 'sfx', max: 1, gap: 2, vol: .12, syn: [1.4, (t, r) => (Math.abs(r()) > .985 ? r() * 2 : 0) + r(.03) * .5 * Math.sin(Math.min(1, t / 1.4) * Math.PI)] },
  compra: { ch: 'sfx', max: 2, gap: .05, vol: .3, syn: [.28, t => (Math.sin(t * 11900) + Math.sin(t * 15800) * (t > .06 ? 1 : 0)) * Math.exp(-t * 16) * .5] },
  venda: { ch: 'sfx', max: 2, gap: .05, vol: .3, syn: [.3, t => (Math.sin(t * 9900) + Math.sin(t * 7400) * (t > .07 ? 1 : 0)) * Math.exp(-t * 15) * .5] },
  clique: { ch: 'sfx', max: 2, gap: .03, vol: .22, syn: [.06, (t, r) => Math.sin(t * 2300) * Math.exp(-t * 90) + r() * Math.exp(-t * 200) * .3] },
  erro: { ch: 'sfx', max: 1, gap: .2, vol: .25, syn: [.25, t => Math.sign(Math.sin(t * 820)) * Math.exp(-t * 14) * .5] },
  pronto: { ch: 'sfx', max: 2, gap: .1, vol: .3, syn: [.5, t => (Math.sin(t * 3288) + Math.sin(t * 4934) * (t > .1 ? 1 : 0)) * Math.exp(-t * 8) * .5] },
  aviso: { ch: 'sfx', max: 1, gap: .3, vol: .3, syn: [.7, t => (Math.sin(t * 2765) + .5 * Math.sin(t * 5530) + .3 * Math.sin(t * 7600)) * Math.exp(-t * 6) * .5] },
  conta: { ch: 'sfx', max: 1, gap: .3, vol: .6, syn: [.4, (t, r) => Math.sin(330 * t * Math.exp(-t * 2)) * Math.exp(-t * 10) + r(.2) * Math.exp(-t * 40) * .5] },
  trompa: { ch: 'sfx', max: 1, gap: .5, vol: .32, syn: [1.3, t => { let v = 0; for (let k = 1; k < 7; k++) v += Math.sin(t * 6.2832 * (t < .25 ? 146.8 : 220) * k) / k; return v * .4 * Math.min(1, t * 14) * Math.min(1, (1.3 - t) * 2.4); }] },
};
// Músicas de verdade: ponha o arquivo em assets/ e o nome dele aqui (ex.: menu: 'musica_menu'). Enquanto for null, toca a trilha provisória sintetizada
const MUSICA = { menu: null, sala: null, preparo: null, luta: null, vitoria: null, derrota: null };
// trilha provisória em ré menor: acordes (semitons a partir do ré), batida e instrumentos
const TRILHA = {
  menu: { bpm: 60, ac: [[0, 3, 7], [-4, 0, 3], [-7, -4, 0], [-5, -1, 2]], pad: .5, harpa: .35, baixo: .4 },
  sala: { bpm: 66, ac: [[0, 3, 7], [-2, 2, 5], [-4, 0, 3], [-2, 2, 5]], pad: .4, harpa: .3, baixo: .3, tambor: .18 },
  preparo: { bpm: 72, ac: [[0, 3, 7], [0, 3, 8], [-2, 2, 5], [0, 3, 7]], pad: .35, harpa: .28, baixo: .3 },
  luta: { bpm: 116, ac: [[0, 3, 7], [0, 3, 7], [-4, 0, 3], [-2, 2, 5]], pad: .3, baixo: .5, tambor: .6, corda: .28 },
  vitoria: { bpm: 96, ac: [[-7, -3, 0], [-5, -1, 2], [0, 4, 7], [0, 4, 7]], pad: .6, harpa: .5, baixo: .5, tambor: .4, fim: 1 },
  derrota: { bpm: 52, ac: [[0, 3, 7], [-4, 0, 3], [-5, -2, 2], [-12, 0, 3]], pad: .6, baixo: .5, harpa: .2, fim: 1 },
};
let ctx = null, G = null, dead = false; const buf = {}, live = [], lastT = {};
const eff = c => (S.a.m_geral || S.a['m_' + c] ? 0 : S.a[c] / 100 * S.a.geral / 100);
function boot() {
  if (ctx || dead) return ctx; const A = window.AudioContext || window.webkitAudioContext; if (!A) { dead = true; return null; }
  try {
    ctx = new A(); const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -10; lim.knee.value = 8; lim.ratio.value = 14; lim.attack.value = .003; lim.release.value = .18; lim.connect(ctx.destination);
    G = { geral: ctx.createGain(), lim }; G.geral.connect(lim); for (const c of CH) { G[c] = ctx.createGain(); G[c].connect(G.geral); } vols(true);
  } catch (e) { dead = true; ctx = null; } return ctx;
}
function vols(now) {
  for (const p of live) if (p.el) p.el.volume = Math.min(1, p.vol * eff(p.ch));
  if (!G) return; const go = (n, v) => { if (now) n.gain.value = v; else n.gain.setTargetAtTime(v, ctx.currentTime, .02); };
  go(G.geral, S.a.m_geral ? 0 : S.a.geral / 100); for (const c of CH) go(G[c], S.a['m_' + c] ? 0 : S.a[c] / 100);
}
// o navegador só libera som depois do primeiro clique ou tecla
const wake = () => { if (boot() && ctx.state === 'suspended') ctx.resume().catch(() => {}); };
for (const e of ['pointerdown', 'keydown', 'touchend']) addEventListener(e, wake, { capture: true, passive: true });
function synth(d) {
  const [len, f] = d, R = ctx.sampleRate, b = ctx.createBuffer(1, Math.ceil(len * R), R), x = b.getChannelData(0); let s = 987654321, lp = 0;
  const r = k => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; const w = (s | 0) / 2147483648; return k ? (lp += (w - lp) * k) : w; };
  let m = 0; for (let i = 0; i < x.length; i++) { x[i] = f(i / R, r); m = Math.max(m, Math.abs(x[i])); } const n = Math.min(200, x.length); for (let i = 0; i < n; i++) x[x.length - 1 - i] *= i / n; if (m > 1) for (let i = 0; i < x.length; i++) x[i] /= m; return b;
}
function load(key, D) { // buffer pronto, promessa em andamento, ou 'el' se o navegador não deixar ler o arquivo (jogo aberto direto do disco)
  if (buf[key]) return buf[key]; if (D.syn) return buf[key] = synth(D.syn);
  return buf[key] = fetch('assets/' + D.file + '.mp3').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => ctx.decodeAudioData(b)).then(b => buf[key] = b).catch(() => (buf[key] = 'el'));
}
const drop = p => { const i = live.indexOf(p); if (i >= 0) live.splice(i, 1); };
function play(name, o = {}) {
  const D = SONS[name]; if (!D || !eff(D.ch)) return false; const now = performance.now() / 1000;
  if (now - (lastT[name] || -9) < (D.gap || 0) || live.filter(p => p.name === name).length >= D.max || live.filter(p => p.ch === D.ch).length >= CH_MAX[D.ch]) return false;
  if (!boot()) return false; if (ctx.state !== 'running') { ctx.resume().catch(() => {}); if (ctx.state === 'suspended' && !D.file) return false; }
  lastT[name] = now; const p = { name, ch: D.ch, vol: (D.vol || 1) * (o.vol || 1) }; live.push(p);
  const go = b => {
    if (b === 'el') { const el = p.el = new Audio('assets/' + D.file + '.mp3'); el.volume = Math.min(1, p.vol * eff(p.ch)); el.onended = () => drop(p); el.play().catch(() => drop(p)); return; }
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = o.rate || 1; g.gain.value = p.vol; s.connect(g).connect(G[D.ch]); s.onended = () => drop(p); s.start(); p.src = s;
  };
  const b = load(name, D); if (b && b.then) b.then(go); else go(b); return true;
}
// som de escolha do herói: só no clique, no máximo 1 vez a cada 20 s por herói
const sel = {}, pick = a => a[Math.floor(Math.random() * a.length)];
const VOZ = { miguel: ['miguel_sel'], axe: ['axe_sel', 'axe_sel1', 'axe_sel2'], igor: ['igor_sel'] }, PODER = { miguel: ['miguel_sel', 'miguel_s2', 'miguel_s3', 'miguel_s4'], axe: ['axe_sel', 'axe_sel1', 'axe_sel2', 'axe_web'] };
function heroi(h) { const t = Date.now(); if (!VOZ[h] || t - (sel[h] || 0) < 20000) return false; sel[h] = t; return play(pick(VOZ[h])); }
// Todo mundo ouve todos os poderes, um em cima do outro. O áudio é sorteado entre os 4 de cada herói
function poder(h) { if (h === 'pet') { play('bichos'); return play('igor_sel'); } return PODER[h] ? play(pick(PODER[h])) : play('cartas'); }

// ---------- música ----------
let mus = null, want = '', next = 0, beat = 0;
const hz = n => 146.83 * Math.pow(2, n / 12);
function nota(type, f, t, len, vol, out, cut) {
  const o = ctx.createOscillator(), g = ctx.createGain(), l = ctx.createBiquadFilter(); o.type = type; o.frequency.value = f; l.type = 'lowpass'; l.frequency.value = cut; g.gain.setValueAtTime(0, t);
  if (type === 'triangle') { g.gain.linearRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.0008, t + len); } else { g.gain.linearRampToValueAtTime(vol, t + len * .3); g.gain.linearRampToValueAtTime(0, t + len); }
  o.connect(l).connect(g).connect(out); o.start(t); o.stop(t + len + .05);
}
function tambor(t, vol, out) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(105, t); o.frequency.exponentialRampToValueAtTime(42, t + .16); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + .34); o.connect(g).connect(out); o.start(t); o.stop(t + .36); }
function musica(k) { if (want === k) return; want = k; if (mus) { const m = mus; mus = null; if (m.src) m.g.gain.setTargetAtTime(0, ctx.currentTime, .4), setTimeout(() => { try { m.src.stop(); } catch (e) {} }, 2000); else m.g.gain.setTargetAtTime(0, ctx.currentTime, .4); setTimeout(() => m.g.disconnect(), 6000); } }
function toca() {
  if (!want || !ctx || ctx.state !== 'running' || !eff('bgm')) return;
  if (!mus) { const g = ctx.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(1, ctx.currentTime, .6); g.connect(G.bgm); mus = { k: want, g }; next = ctx.currentTime + .1; beat = 0;
    if (MUSICA[want]) { const m = mus, b = load('bgm:' + want, { file: MUSICA[want] }), go = b => { if (b === 'el' || mus !== m) return; m.src = ctx.createBufferSource(); m.src.buffer = b; m.src.loop = !TRILHA[m.k].fim; m.src.connect(m.g); m.src.start(); }; if (b.then) b.then(go); else go(b); } }
  if (MUSICA[mus.k]) return; const T = TRILHA[mus.k], q = 60 / T.bpm / 2; if (next < ctx.currentTime - 1) next = ctx.currentTime + .1;
  while (next < ctx.currentTime + 1.6) {
    const bar = beat >> 3, i = beat & 7, A = T.ac[bar % 4], g = mus.g; if (T.fim && bar >= 4) return;
    if (!i) { if (T.pad) for (const n of A) for (const d of [.997, 1.004]) nota('sawtooth', hz(n) * d, next, q * 9, T.pad * .07, g, 620); if (T.baixo) nota('sine', hz(A[0] - 12), next, q * 8, T.baixo * .3, g, 400); }
    if (T.harpa && [0, 2, 3, 5, 6][(beat * 7 + bar * 3) % 5] !== i % 4) nota('triangle', hz(A[(beat * 5 + bar) % 3] + (i % 3 ? 12 : 24)), next, 1.6, T.harpa * .16, g, 2600);
    if (T.corda) nota('sawtooth', hz(A[[0, 0, 2, 0, 1, 0, 2, 1][i]]), next, q * .8, T.corda * .13, g, 1100);
    if (T.tambor && (i === 0 || i === 3 || i === 6 || T.corda && i === 7)) tambor(next, T.tambor * (i ? .45 : .8), g);
    next += q; beat++;
  }
}
setInterval(toca, 250);
const Som = window.Som = { play, heroi, poder, musica, eff, SONS, MUSICA, live, get ctx() { return ctx; }, get tocando() { return mus && mus.k; }, get canais() { return G; }, wake };
Opc.on(s => { if (s === 'a') vols(); });
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('button'); if (b && !b.disabled && !b.dataset.mudo) play('clique'); });

// ======================= CRÉDITOS =======================
// '' = informação que ainda falta: aparece como "A preencher". Só entram nomes e fatos que estão no projeto
const CRED = [
  ['Criação do jogo', ['José (ZezinhoCode09)']],
  ['Game design', ['José (ZezinhoCode09)', 'Regras inspiradas nos mapas personalizados Blood Tournament, de Warcraft III']],
  ['Desenvolvimento e programação', ['Claude, da Anthropic, com direção de José', 'Ruan Michel (publicação automática no GitHub)']],
  ['Direção artística', ['José (ZezinhoCode09)']],
  ['Sprites e personagens', ['Imagens enviadas por José', 'Pixel art de reserva desenhada por código', '']],
  ['Cenários', ['Pisos, muralhas, plantas e bichos enviados por José', '']],
  ['Interface', ['Logo, ícones e telas de fundo enviados por José', '']],
  ['Música e áudio', ['Trilha e sons de combate provisórios, sintetizados pelo próprio jogo', 'Vozes dos heróis: arquivos enviados por José. Autoria e licença a confirmar']],
  ['Testes e colaboração', ['']],
  ['Ferramentas utilizadas', ['Three.js, para desenhar as sprites na placa de vídeo', 'PeerJS, para o modo online', 'Claude Code', 'ChatGPT, para gerar imagens', 'GitHub e GitHub Pages']],
  ['Agradecimentos especiais', ['']],
  ['Licenças de terceiros', ['Three.js: licença MIT', 'PeerJS: licença MIT', 'Fontes Cinzel e Barlow: SIL Open Font License 1.1']],
];
Opc.creditos = () => `<div class="cred"><div class="title" role="img" aria-label="Torneio Carmesim">Torneio Carmesim</div><p class="sub">Versão ${esc(window.Core.VERSAO)}</p>` + CRED.map(([t, L]) => `<section><h3>${esc(t)}</h3>${L.map(x => x ? `<p>${esc(x)}</p>` : '<p class="todo">A preencher</p>').join('')}</section>`).join('') + '</div>';

// ======================= TELA DE OPÇÕES =======================
const SIM = [[0, 'Poucas'], [1, 'Moderadas'], [2, 'Completas'], [3, 'Máximas']];
const TAB = {
  a: { n: 'Áudio', rows: [['geral', 'Volume geral', 'Controla todos os outros canais.'], ['bgm', 'Música de fundo', 'Menu, sala, preparação, batalha, vitória e derrota.'], ['atk', 'Sons de ataques', 'Golpes, disparos, impactos e campeões.'], ['sfx', 'Efeitos sonoros', 'Magias, curas, explosões, loja, avisos e botões.'], ['voz', 'Vozes dos heróis', 'Falas de escolha e gritos dos poderes.']] },
  g: { n: 'Vídeo e gráficos', rows: [
    ['sec', 'Tela'], ['full'], ['sel', 'res', 'Resolução interna', ''], ['sel', 'fps', 'Limite de FPS', 'Só muda o desenho. A luta corre no mesmo ritmo para todos.', [[30, '30 FPS'], [60, '60 FPS'], [120, '120 FPS'], [0, 'Ilimitado (até o limite do monitor)']]],
    ['sec', 'Gama e brilho'], ['rng', 'gamma', 'Gama', 'Clareia ou escurece os tons médios.', 5], ['rng', 'bright', 'Brilho', 'Muda a luz da arena inteira. Textos e menus não mudam.', 5], ['cal'],
    ['sec', 'Qualidade gráfica'], ['pre'], ['note', 'Projéteis, poderes, áreas de dano, auras e atordoamento aparecem em todas as qualidades.'],
    ['sec', 'Ajuste fino'], ['sel', 'shadow', 'Sombras das unidades', '', [[0, 'Desligadas'], [1, 'Simplificadas (só tropas)'], [2, 'Básicas (tropas e bichos)'], [3, 'Detalhadas (tudo)']]], ['sel', 'parts', 'Partículas decorativas', 'Manchas de sangue e faíscas.', SIM], ['sel', 'fxq', 'Qualidade dos efeitos especiais', 'Brilhos extras das auras e dos golpes.', [[0, 'Só o essencial'], [1, 'Média'], [2, 'Alta'], [3, 'Máxima']]], ['rng', 'dens', 'Elementos decorativos', 'Quantidade de árvores, pedras e enfeites em volta da arena.', 10],
    ['chk', 'amb', 'Efeitos ambientais', 'Fadas, lava e cristais animados.'], ['chk', 'veg', 'Vegetação balançando', ''], ['chk', 'crit', 'Bichos do cenário', 'Cervos, coelhos, abutres, morcegos e guardas.'], ['chk', 'light', 'Luzes 2D', 'Clarão de tochas, fogueiras, lava e cristais.'], ['chk', 'smoke', 'Fumaça', ''], ['chk', 'ember', 'Brasas', ''], ['chk', 'dust', 'Poeira', 'Quando um reforço chega.'], ['uchk', 'shake', 'Tremor de tela', 'Em golpes gigantes e poderes. É a mesma opção da aba Interface.']] },
  u: { n: 'Interface', rows: [
    ['sec', 'Leitura'], ['rng', 'scale', 'Escala da interface', '', 5], ['sel', 'cb', 'Ajuda para diferenciar cores', 'Muda só na sua tela.', [[0, 'Desligada'], [1, 'Paleta para daltonismo'], [2, 'Paleta e símbolos']]], ['chk', 'names', 'Nomes sobre as arenas', 'Desligado, ficam só as cores. Os nomes continuam no placar e na lista de lutas.'], ['chk', 'hover', 'Informações ao passar o mouse', 'Mostra tropa, dono e vida.'],
    ['sec', 'Combate'], ['sel', 'dmg', 'Números de dano', '', [[0, 'Desligados'], [1, 'Só críticos'], [2, 'Todos']]], ['chk', 'heal', 'Números de cura', ''], ['sel', 'life', 'Barras de vida', 'A vida do chefe aparece sempre.', [[0, 'Desligadas'], [1, 'Só feridos'], [2, 'Sempre']]], ['sel', 'own', 'Anel com a cor do dono', 'Não pode ser desligado.', [[0, 'Normal'], [1, 'Reforçado']]],
    ['sec', 'Movimento'], ['chk', 'anim', 'Animações de interface', ''], ['chk', 'rm', 'Movimento reduzido', 'Sem câmera voando, tremor, balanço nem brasas no menu.'], ['chk', 'shake', 'Tremor de tela', ''], ['rng', 'cam', 'Velocidade da câmera', '', 10],
    ['sec', 'Outros'], ['chk', 'fps', 'Mostrar FPS', ''], ['chk', 'emo', 'Mostrar reações dos jogadores', ''], ['chk', 'auto', 'Abrir a loja sozinha na preparação', '']] },
  c: { n: 'Créditos' },
};
let tab = 'a', D = clone(S.g), back = null;
const dirty = () => Object.keys(D).some(k => D[k] !== S.g[k]);
const native = () => { const d = devicePixelRatio || 1; return [Math.round(Math.max(screen.width, innerWidth) * d), Math.round(Math.max(screen.height, innerHeight) * d)]; };
// só resoluções que cabem nesta tela
Opc.resList = () => { const [w, h] = native(), a = Math.max(w, h), b = Math.min(w, h); return RES.filter(r => { const [x, y] = r.split('x'); return +x <= a && +y <= b; }); };
const val = (s, k) => s === 'g' ? D[k] : S[s][k];
const fsOk = () => !!(document.fullscreenEnabled || document.webkitFullscreenEnabled), fsOn = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
Opc.full = on => { const d = document, e = d.documentElement; try { const p = on ? (e.requestFullscreen || e.webkitRequestFullscreen).call(e) : fsOn() ? (d.exitFullscreen || d.webkitExitFullscreen).call(d) : null; if (p && p.catch) p.catch(() => {}); } catch (x) {} };
Opc.isFull = fsOn;
function row(s, r) {
  const lab = (n, h, id) => `<label class="ol" for="${id}">${esc(n)}${h ? `<small>${esc(h)}</small>` : ''}</label>`; let [t, k, n, h, x] = r, S0 = s;
  if (t === 'uchk') { t = 'chk'; S0 = 'u'; }
  const id = 'o_' + S0 + '_' + k + (S0 !== s ? '2' : ''), d = `id="${id}" data-s="${S0}" data-k="${k}"`;
  if (t === 'sec') return `<h3 class="osec">${esc(k)}</h3>`; if (t === 'note') return `<p class="note">${esc(k)}</p>`;
  if (t === 'rng') { const L = LIM[S0][k]; return `<div class="orow">${lab(n, h, id)}<div class="oc"><input type="range" ${d} min="${L[0]}" max="${L[1]}" step="${x}" value="${val(S0, k)}"><output for="${id}">${val(S0, k)}%</output></div></div>`; }
  if (t === 'chk') return `<div class="orow">${lab(n, h, id)}<div class="oc"><input type="checkbox" role="switch" class="sw" ${d} ${val(S0, k) ? 'checked' : ''}></div></div>`;
  if (t === 'sel') { if (k === 'res') { const q = window.__resAgora ? window.__resAgora() : null; h = 'O desenho é feito nesse tamanho e esticado sem borrar. A altura manda e a largura segue a sua janela.' + (q ? ' Agora: ' + q[0] + ' × ' + q[1] + '.' : ''); x = [['auto', 'Automática (nativa)']].concat(Opc.resList().map(r => [r, r.replace('x', ' × ')])); if (!x.some(q => q[0] === D.res)) x.push([D.res, D.res.replace('x', ' × ')]); }
    return `<div class="orow">${lab(n, h, id)}<div class="oc"><select ${d}>${x.map(([v, l]) => `<option value="${v}" ${v === val(S0, k) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></div></div>`; }
  if (t === 'full') return `<div class="orow"><span class="ol">Modo de exibição<small>${fsOk() ? 'Vale na hora. O navegador pede para sair com Esc.' : 'Este navegador não oferece tela cheia para o jogo.'}</small></span><div class="oc seg" role="group" aria-label="Modo de exibição"><button data-full="0" class="${fsOn() ? '' : 'on'}" aria-pressed="${!fsOn()}">Janela</button><button data-full="1" class="${fsOn() ? 'on' : ''}" aria-pressed="${fsOn()}" ${fsOk() ? '' : 'disabled'}>Tela cheia</button></div></div>`;
  if (t === 'pre') return `<div class="seg pre" role="group" aria-label="Qualidade gráfica">${Object.keys(PRESETS).map(p => `<button data-pre="${p}" class="${D.preset === p ? 'on' : ''}" aria-pressed="${D.preset === p}">${PRESET_N[p]}</button>`).join('')}</div>${D.preset === 'livre' ? '<p class="note">Personalizada: você mudou o ajuste fino.</p>' : ''}`;
  if (t === 'cal') return `<div class="cal"><canvas id="calC" width="560" height="96" aria-label="Área de calibração"></canvas><p class="note">Ajuste até o 1º símbolo da esquerda quase sumir e o 3º ficar visível. Os três da direita devem continuar separados.</p></div>`;
  return '';
}
function audioRow([k, n, h]) {
  const m = S.a['m_' + k], id = 'o_a_' + k;
  return `<div class="orow${m ? ' mudo' : ''}"><label class="ol" for="${id}">${esc(n)}<small>${esc(h)}</small></label><div class="oc"><button class="mute" data-mute="${k}" aria-pressed="${m}" aria-label="Silenciar ${esc(n)}">${m ? 'Mudo' : 'Som'}</button><input type="range" id="${id}" data-s="a" data-k="${k}" min="0" max="100" step="1" value="${S.a[k]}"><output for="${id}">${S.a[k]}%</output></div></div>`;
}
function calib() {
  const c = $('calC'); if (!c) return; const x = c.getContext('2d'), rgb = (r, g, b) => 'rgb(' + [r, g, b].map(v => Math.round(Opc.tone(v / 255, D.gamma, D.bright) * 255)).join() + ')', W = c.width, n = 14;
  for (let i = 0; i < n; i++) { const v = i / (n - 1) * 255; x.fillStyle = rgb(v, v, v); x.fillRect(i * W / n, 0, W / n + 1, 30); }
  const pal = ['#1a0b0e', '#3a2730', '#4f8a3a', '#c99a5b', '#7d838e', '#c3101f', '#f2c14e', '#e9e2cc']; pal.forEach((p, i) => { const q = parseInt(p.slice(1), 16); x.fillStyle = rgb(q >> 16, q >> 8 & 255, q & 255); x.fillRect(i * W / 8, 30, W / 8 + 1, 16); });
  const T = [[0, 7], [0, 13], [0, 22], [255, 232], [255, 242], [255, 249]]; T.forEach(([b, f], i) => { const w = W / 6; x.fillStyle = rgb(b, b, b); x.fillRect(i * w, 46, w + 1, 50); x.fillStyle = rgb(f, f, f); x.save(); x.translate(i * w + w / 2, 71); x.rotate(Math.PI / 4); x.fillRect(-12, -12, 24, 24); x.restore(); });
}
function render(keep) {
  const B = $('optBody'), y = B.scrollTop; $('optTabs').innerHTML = Object.entries(TAB).map(([k, t]) => `<button role="tab" data-t="${k}" class="${k === tab ? 'on' : ''}" aria-selected="${k === tab}">${esc(t.n)}${k === 'g' && dirty() ? ' •' : ''}</button>`).join('');
  B.innerHTML = tab === 'c' ? Opc.creditos() : tab === 'a' ? TAB.a.rows.map(audioRow).join('') + '<p class="note">Vale na hora e fica salvo neste navegador. Clique em qualquer parte do jogo se o som ainda não começou: o navegador só libera depois disso.</p>' : TAB[tab].rows.map(r => row(tab, r)).join('');
  B.scrollTop = keep ? y : 0; foot(); calib();
}
function foot() { const d = dirty(); $('optDef').hidden = tab === 'c'; $('optApply').hidden = tab !== 'g' && !d; $('optApply').disabled = !d; $('optDirty').hidden = !d; }
function apply() { setAll('g', D); D = clone(S.g); render(true); }
Opc.open = (t, onBack) => { D = clone(S.g); if (t) tab = t; back = onBack || null; $('opts').classList.add('show'); $('optAsk').hidden = true; render(); const b = $('optTabs').querySelector('.on'); if (b) b.focus({ preventScroll: true }); };
Opc.close = force => { if (!force && dirty()) { $('optAsk').hidden = false; $('optYes').focus(); return; } D = clone(S.g); $('optAsk').hidden = true; $('opts').classList.remove('show'); if (back) back(); back = null; };
Opc.previa = () => $('opts').classList.contains('show') ? D : S.g; // gama e brilho aparecem na arena antes de aplicar
Opc.isOpen = () => $('opts').classList.contains('show');
Opc.wire = () => {
  $('optTabs').onclick = e => { const b = e.target.closest('[data-t]'); if (b) { tab = b.dataset.t; render(); } };
  const read = e => { const i = e.target, k = i.dataset.k, s = i.dataset.s; if (!k) return null; const d = DEF[s][k]; return { s, k, i, v: typeof d === 'boolean' ? i.checked : typeof d === 'number' ? +i.value : i.value }; };
  $('optBody').oninput = e => { const r = read(e); if (!r || r.i.type !== 'range') return; const o = r.i.parentElement.querySelector('output'); o.textContent = r.v + '%'; if (r.s === 'g') { D[r.k] = r.v; if (r.k in PRESETS.alta) D.preset = 'livre'; foot(); calib(); } else set(r.s, r.k, r.v); };
  $('optBody').onchange = e => { const r = read(e); if (!r) return; if (r.i.type === 'range') { if (r.s === 'a') { const t = { geral: 'aviso', atk: 'lamina', sfx: 'cura', voz: 'igor_sel' }[r.k]; if (t) play(t); } else if (r.s === 'g') render(true); return; }
    if (r.s === 'g') { D[r.k] = r.v; if (r.k in PRESETS.alta) D.preset = 'livre'; } else set(r.s, r.k, r.v); render(true); const f = $(r.i.id); if (f) f.focus({ preventScroll: true }); };
  $('optBody').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.mute) { set('a', 'm_' + b.dataset.mute, !S.a['m_' + b.dataset.mute]); render(true); } else if (b.dataset.pre) { Object.assign(D, PRESETS[b.dataset.pre], { preset: b.dataset.pre }); render(true); } else if (b.dataset.full !== undefined) Opc.full(b.dataset.full === '1'); };
  for (const e of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(e, () => { if (Opc.isOpen() && tab === 'g') render(true); });
  $('optBack').onclick = () => Opc.close(); $('optApply').onclick = apply; $('optDef').onclick = () => { if (tab === 'g') D = clone(DEF.g); else setAll(tab, clone(DEF[tab])); render(true); };
  $('optYes').onclick = () => { apply(); Opc.close(true); }; $('optNo').onclick = () => Opc.close(true); $('optStay').onclick = () => { $('optAsk').hidden = true; };
  Opc.on(s => { if (Opc.isOpen() && s === tab && document.activeElement && document.activeElement.type !== 'range') render(true); });
};
})();
