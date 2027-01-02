// Sprites em pixel art desenhados por código (nenhuma imagem externa).
// Cada sprite tem 4 quadros de 32x32: 0 parado, 1 e 2 andando, 3 atacando.
// Cores 'T' (ou 'T:0.7') são a cor do jogador; ficam numa máscara separada para tingir na hora.
(function (root) {
  const W = 32, FR = 4;
  const OUT = [26, 14, 16];

  function hex(c) { const n = parseInt(c.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function sh(c, k) { // escurece (k<0) ou clareia (k>0) uma cor ou um tom do time
    if (c[0] === '!') return c;
    if (c[0] === 'T') { const b = c.length > 1 ? parseFloat(c.slice(2)) : 1; return 'T:' + Math.max(.2, Math.min(1.6, b * (1 + k))).toFixed(2); }
    const [r, g, b] = hex(c), f = v => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)));
    return '#' + ((1 << 24) | (f(r) << 16) | (f(g) << 8) | f(b)).toString(16).slice(1);
  }

  // superfície de desenho de 1 quadro
  function Surf() {
    const px = new Array(W * W).fill(null);
    const set = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < W && y < W) px[y * W + x] = c; };
    const d = {
      px,
      p: set,
      r(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, c); },
      e(cx, cy, rx, ry, c) { for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) { const a = (x - cx) / (rx + .5), b = (y - cy) / (ry + .5); if (a * a + b * b <= 1) set(x, y, c); } },
      tri(ax, ay, bx, by, cx, cy, c) {
        const ar = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); if (!ar) return;
        for (let y = Math.floor(Math.min(ay, by, cy)); y <= Math.ceil(Math.max(ay, by, cy)); y++) for (let x = Math.floor(Math.min(ax, bx, cx)); x <= Math.ceil(Math.max(ax, bx, cx)); x++) {
          const w0 = ((bx - x) * (cy - y) - (by - y) * (cx - x)) / ar, w1 = ((cx - x) * (ay - y) - (cy - y) * (ax - x)) / ar, w2 = 1 - w0 - w1;
          if (w0 >= -.08 && w1 >= -.08 && w2 >= -.08) set(x, y, c);
        }
      },
      l(x0, y0, x1, y1, c, t = 1) {
        const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
        for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; if (t === 1) set(x, y, c); else d.r(Math.round(x - (t - 1) / 2), Math.round(y - (t - 1) / 2), t, t, c); }
      },
    };
    return d;
  }

  // sombreamento automático (luz de cima à esquerda) + contorno escuro
  function finish(px) {
    const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= W) ? null : px[y * W + x];
    const out = new Array(W * W).fill(null);
    for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
      let c = at(x, y);
      if (c) {
        if (c[0] !== '!') { if (!at(x, y - 1)) c = sh(c, .18); else if (!at(x + 1, y) || !at(x, y + 1)) c = sh(c, -.22); }
        out[y * W + x] = c;
      } else if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) out[y * W + x] = 'O';
    }
    return out;
  }

  // ---------- peças reutilizáveis ----------
  const K = { eye: '!#1a1010', skin: '#e0b48c', steel: '#b9bfca', dsteel: '#7d8593', wood: '#8a5a32', dwood: '#5e3b20', gold: '#f2c14e', bone: '#e9e2cc', boot: '#3a2a22', glow: '!#ffe066' };
  const lean = f => f === 3 ? 1 : 0;
  function legs(d, f, c, boot, ox = 0, y = 25, len = 5, gap = 3, w = 2) {
    const a = f === 1 ? 2 : f === 2 ? -1 : 0, b = f === 1 ? -1 : f === 2 ? 2 : 0;
    const x0 = 15 - Math.floor(gap / 2) - w + 1 + ox;
    d.r(x0 + b, y, w, len, sh(c, -.25)); d.r(x0 + b, y + len, w + 1, 1, boot);
    d.r(x0 + gap + a, y, w, len, c); d.r(x0 + gap + a, y + len, w + 1, 1, boot);
  }
  // mão da frente: parado, andando A/B, ataque
  function hand(f, ox, atk) { return f === 3 ? (atk || [21, 19]) : f === 1 ? [18 + ox, 22] : f === 2 ? [15 + ox, 23] : [17 + ox, 23]; }
  function arm(d, ox, hx, hy, sleeve, skin, sy = 18) { d.l(15 + ox, sy, hx, hy, sleeve, 2); d.p(hx, hy, skin); d.p(hx + 1, hy, skin); }
  function backArm(d, f, ox, sleeve, skin) { const hx = f === 1 ? 12 + ox : f === 2 ? 15 + ox : 13 + ox; d.l(13 + ox, 18, hx, 23, sh(sleeve, -.3), 2); d.p(hx, 24, sh(skin, -.2)); }
  function head(d, ox, skin, y = 10, w = 8, h = 7) { d.r(12 + ox, y, w, h, skin); d.p(18 + ox, y + 3, K.eye); }
  function torso(d, ox, c, y = 17, w = 7, h = 8) { d.r(12 + ox, y, w, h, c); }

  // humanoide padrão: o = { skin, top, leg, boot, sleeve, hat(d,ox,f), back(d,ox,f), weapon(d,hx,hy,f,ox), hand:[x,y] de ataque, robe }
  function hum(d, f, o) {
    const ox = lean(f), skin = o.skin || K.skin, sleeve = o.sleeve || o.top;
    if (o.back) o.back(d, ox, f);
    if (o.bweapon) o.bweapon(d, ox, f);
    backArm(d, f, ox, sleeve, skin);
    if (o.robe) { const sw = f === 1 ? 1 : f === 2 ? -1 : 0; d.r(11 + ox, 17, 9, 8, o.top); d.r(10 + ox + Math.min(0, sw), 24, 11 + Math.abs(sw), 6, o.robe); d.r(12 + ox, 30, 3, 1, o.boot || K.boot); d.r(16 + ox + sw, 30, 3, 1, o.boot || K.boot); }
    else { legs(d, f, o.leg || '#4a3b33', o.boot || K.boot, ox); torso(d, ox, o.top); if (o.belt) d.r(12 + ox, 24, 7, 1, o.belt); }
    if (o.chest) o.chest(d, ox, f);
    head(d, ox, skin, o.hy || 10);
    if (o.hat) o.hat(d, ox, f);
    const [hx, hy] = hand(f, ox, o.hand);
    if (o.under) o.weapon(d, hx, hy, f, ox);
    arm(d, ox, hx, hy, sleeve, skin);
    if (o.weapon && !o.under) o.weapon(d, hx, hy, f, ox);
    if (o.front) o.front(d, ox, f);
  }

  // armas
  const spear = (d, hx, hy, f) => { if (f === 3) { d.l(hx - 8, hy + 1, hx + 8, hy, K.wood); d.l(hx + 9, hy - 1, hx + 11, hy, K.steel, 1); d.p(hx + 9, hy + 1, K.steel); } else { d.l(hx + 1, hy + 6, hx + 1, hy - 14, K.wood); d.r(hx, hy - 17, 3, 3, K.steel); d.p(hx + 1, hy - 18, K.steel); } };
  const sword = (len, c = K.steel) => (d, hx, hy, f) => { if (f === 3) { d.l(hx + 1, hy, hx + 1 + len, hy + 3, c, 2); d.p(hx, hy - 1, K.gold); d.p(hx, hy + 1, K.gold); } else { d.l(hx + 1, hy, hx + 3, hy - len, c, 2); d.r(hx - 1, hy - 1, 4, 1, K.gold); } };
  const axe = (d, hx, hy, f) => { if (f === 3) { d.l(hx, hy, hx + 7, hy + 2, K.wood); d.r(hx + 6, hy - 1, 3, 6, K.steel); } else { d.l(hx + 1, hy + 2, hx + 3, hy - 8, K.wood); d.r(hx + 3, hy - 9, 3, 5, K.steel); d.p(hx + 6, hy - 8, K.steel); d.p(hx + 6, hy - 6, K.steel); } };
  const staff = (orb, top = '#ffe066') => (d, hx, hy, f) => { const dx = f === 3 ? 3 : 0; d.l(hx + 1, hy + 7, hx + 1 + dx, hy - 13, K.wood); d.e(hx + 1 + dx, hy - 15, 1.5, 1.5, orb); d.p(hx + dx, hy - 16, '!' + top); if (f === 3) { d.p(hx + 5 + dx, hy - 17, '!' + top); d.p(hx + 4 + dx, hy - 13, '!' + top); } };
  const bow = (c = K.wood) => (d, hx, hy, f) => { const x = hx + (f === 3 ? 2 : 1); d.l(x, hy - 6, x + 2, hy - 3, c); d.l(x + 2, hy - 3, x + 2, hy + 3, c); d.l(x + 2, hy + 3, x, hy + 6, c); d.l(x, hy - 6, f === 3 ? x - 3 : x, hy, '!#d8d0c0'); d.l(f === 3 ? x - 3 : x, hy, x, hy + 6, '!#d8d0c0'); if (f === 3) d.l(x - 3, hy, x + 5, hy, '!#c9c1ad'); };

  const S = {};

  // ======== Legião de Ferro ========
  S.lanc = (d, f) => hum(d, f, { top: 'T', sleeve: K.dsteel, leg: '#5a4a3a', belt: K.dwood,
    hat: (d, ox) => { d.r(11 + ox, 9, 10, 4, K.steel); d.r(11 + ox, 13, 2, 3, K.steel); d.r(20 + ox, 12, 1, 2, K.steel); d.p(15 + ox, 8, 'T'); d.p(16 + ox, 8, 'T'); },
    chest: (d, ox) => { d.r(13 + ox, 18, 5, 1, K.steel); },
    bweapon: (d, ox) => { d.r(8 + ox, 18, 4, 7, K.wood); d.r(9 + ox, 19, 2, 5, 'T:0.8'); },
    weapon: spear, hand: [19, 20] });

  S.best = (d, f) => hum(d, f, { top: 'T', sleeve: '#6b5640', leg: '#4b3a2e', belt: K.dwood,
    hat: (d, ox) => { d.r(11 + ox, 8, 10, 3, '#5d4a39'); d.r(10 + ox, 10, 12, 1, '#5d4a39'); d.p(13 + ox, 7, '#c0262d'); d.p(12 + ox, 6, '#c0262d'); },
    back: (d, ox) => { d.r(9 + ox, 16, 3, 8, K.dwood); d.p(9 + ox, 15, K.bone); d.p(11 + ox, 15, K.bone); },
    weapon: (d, hx, hy, f) => { const y = f === 3 ? hy : hy - 2; d.r(hx - 1, y, 9, 2, K.wood); d.l(hx + 6, y - 4, hx + 6, y + 5, K.dsteel); if (f === 3) { d.l(hx + 8, y, hx + 11, y, K.steel); } d.l(hx + 2, y - 0, hx + 6, y - 4, '!#d8d0c0'); d.l(hx + 2, y + 1, hx + 6, y + 5, '!#d8d0c0'); }, hand: [19, 21] });

  S.cour = (d, f) => { // cavaleiro couraçado
    const ox = lean(f), a = f === 1 ? 2 : f === 2 ? -2 : 0;
    // cavalo
    d.r(7 + a, 24, 2, 6, '#4b3527'); d.r(21 - a, 24, 2, 6, '#4b3527');
    d.e(15, 21, 9, 4, '#6e4e36'); d.r(7, 18, 17, 5, 'T:0.85'); d.r(7, 22, 17, 1, K.gold);
    d.r(10 - a, 24, 2, 6, '#6e4e36'); d.r(19 + a, 24, 2, 6, '#6e4e36');
    d.r(6, 30, 3, 1, '#2a1d16'); d.r(9 - a, 30, 3, 1, '#2a1d16'); d.r(19 + a, 30, 3, 1, '#2a1d16'); d.r(21 - a, 30, 3, 1, '#2a1d16');
    d.l(23 + ox, 19, 26 + ox, 13, '#6e4e36', 3); d.r(25 + ox, 12, 5, 4, K.steel); d.p(28 + ox, 13, K.eye); d.l(24 + ox, 15, 25 + ox, 12, '#2a1d16');
    d.l(6, 18, 4, 24, '#2a1d16', 2);
    // cavaleiro
    d.r(12 + ox, 11, 7, 8, K.steel); d.r(13 + ox, 13, 5, 4, 'T');
    d.r(12 + ox, 4, 7, 7, K.steel); d.r(17 + ox, 7, 2, 1, K.eye); d.r(14 + ox, 2, 3, 2, 'T');
    d.r(10 + ox, 12, 3, 6, 'T:0.8'); d.r(10 + ox, 12, 3, 1, K.gold);
    if (f === 3) { d.l(16 + ox, 14, 31, 13, K.wood, 2); d.p(31, 12, K.steel); } else { d.l(16 + ox, 16, 27, 4, K.wood, 2); d.p(28, 3, K.steel); d.p(27, 5, 'T'); }
  };

  S.cler = (d, f) => hum(d, f, { top: '#ece6d8', robe: '#ece6d8', sleeve: '#ece6d8',
    hat: (d, ox) => { d.r(11 + ox, 8, 9, 4, '#ece6d8'); d.r(11 + ox, 12, 2, 6, '#ece6d8'); d.r(11 + ox, 8, 9, 1, 'T'); },
    chest: (d, ox) => { d.r(15 + ox, 18, 1, 6, 'T'); d.r(13 + ox, 20, 5, 1, 'T'); d.r(10 + ox, 28, 11, 1, 'T:0.8'); },
    weapon: staff('#f2c14e', '#fff6bf') });

  S.bali = (d, f) => { // balista
    const k = f === 3 ? -3 : 0, w = f === 1 || f === 2;
    d.r(5, 23, 22, 4, K.wood); d.r(5, 23, 22, 1, sh(K.wood, .2));
    for (const x of [8, 22]) { d.e(x, 27, 3, 3, K.dwood); d.p(x, 27, K.steel); if (w) d.p(x + (f === 1 ? 1 : -1), 25, K.steel); }
    d.l(9, 22, 13, 15, K.dwood, 2); d.l(20, 22, 16, 15, K.dwood, 2);
    d.r(8, 13, 18, 3, K.wood);
    d.l(15, 10, 18, 6, K.dsteel, 2); d.l(15, 18, 18, 22, K.dsteel, 2);
    d.l(18 + k, 6, 10 + k, 14, '!#d8d0c0'); d.l(18 + k, 22, 10 + k, 14, '!#d8d0c0');
    if (f !== 3) { d.l(10, 14, 28, 14, K.wood); d.r(28, 13, 2, 3, K.steel); }
    else { d.l(24, 14, 31, 14, K.wood); }
    d.r(4, 16, 4, 6, 'T'); d.l(4, 16, 4, 12, K.dwood);
  };

  // ======== Clã Cinzento ========
  const GRAY = '#8e9a86', GRAY2 = '#77836f';
  S.saq = (d, f) => hum(d, f, { skin: GRAY, top: '#6b5440', sleeve: GRAY, leg: '#5b4636', belt: 'T',
    hat: (d, ox) => { d.r(13 + ox, 7, 4, 3, '#2b2020'); d.r(14 + ox, 6, 2, 1, '#2b2020'); d.p(19 + ox, 15, K.bone); d.r(12 + ox, 15, 8, 1, GRAY2); },
    chest: (d, ox) => { d.r(11 + ox, 17, 4, 3, 'T'); d.p(11 + ox, 16, K.bone); d.l(13 + ox, 20, 17 + ox, 24, '#3a2a22'); },
    weapon: axe, hand: [20, 20] });

  S.mach = (d, f) => hum(d, f, { skin: GRAY, top: '#7a6048', sleeve: GRAY, leg: '#4f3e30', belt: '#3a2a22',
    hat: (d, ox) => { d.r(12 + ox, 9, 8, 3, 'T'); d.r(10 + ox, 10, 2, 3, 'T:0.8'); d.p(19 + ox, 15, K.bone); },
    back: (d, ox) => { d.l(10 + ox, 22, 12 + ox, 14, K.wood); d.r(11 + ox, 13, 3, 3, K.steel); d.l(9 + ox, 21, 9 + ox, 14, K.wood); d.r(7 + ox, 13, 3, 3, K.steel); },
    weapon: (d, hx, hy, f) => { if (f === 3) { d.l(hx, hy, hx + 3, hy - 4, K.wood); d.r(hx + 3, hy - 7, 3, 4, K.steel); d.r(hx + 8, hy - 9, 2, 2, '!#ffffff'); } else { d.l(hx + 1, hy + 2, hx + 2, hy - 6, K.wood); d.r(hx + 2, hy - 7, 3, 3, K.steel); } }, hand: [19, 16] });

  S.brut = (d, f) => { // brutamontes
    const ox = lean(f), a = f === 1 ? 2 : f === 2 ? -2 : 0;
    d.r(10 + a, 24, 4, 6, sh(GRAY, -.3)); d.r(9 + a, 30, 6, 1, K.boot);
    d.l(10, 14, 6, 23, sh(GRAY, -.25), 3);
    d.e(15 + ox, 17, 8, 8, GRAY); d.r(8 + ox, 21, 15, 4, '#6b5440'); d.r(8 + ox, 21, 15, 1, 'T'); d.r(14 + ox, 22, 3, 2, K.gold);
    d.r(17 - a, 24, 4, 6, GRAY); d.r(17 - a, 30, 6, 1, K.boot);
    d.r(14 + ox, 6, 7, 6, GRAY); d.p(19 + ox, 8, K.eye); d.r(18 + ox, 10, 3, 1, '#3a2a22'); d.p(20 + ox, 11, K.bone);
    d.r(9 + ox, 11, 4, 3, 'T:0.8'); d.p(10 + ox, 10, K.bone);
    if (f === 3) { d.l(18 + ox, 14, 24, 21, GRAY, 3); d.l(23, 20, 30, 27, K.dwood, 3); d.r(28, 25, 4, 4, K.wood); }
    else { d.l(18 + ox, 14, 22 + ox, 21, GRAY, 3); d.l(22 + ox, 22, 25 + ox, 5, K.dwood, 3); d.e(25 + ox, 5, 2.5, 3, K.wood); d.p(24 + ox, 3, K.steel); d.p(27 + ox, 6, K.steel); }
  };

  S.tamb = (d, f) => hum(d, f, { skin: GRAY, top: 'T:0.8', robe: '#5b4636', sleeve: GRAY,
    hat: (d, ox) => { d.r(12 + ox, 9, 8, 7, K.bone); d.r(15 + ox, 12, 1, 1, K.eye); d.r(18 + ox, 12, 1, 1, K.eye); d.r(13 + ox, 6, 1, 3, K.bone); d.r(19 + ox, 6, 1, 3, K.bone); d.p(12 + ox, 5, '#c0262d'); },
    chest: (d, ox) => { d.r(11 + ox, 17, 9, 2, 'T'); for (let i = 0; i < 3; i++) d.p(13 + ox + i * 2, 20, K.bone); },
    front: (d, ox, f) => { const y = f === 3 ? 21 : 22; d.e(19 + ox, y, 3, 2.5, '#b08a5a'); d.r(16 + ox, y - 2, 7, 1, '#e6d3a8'); if (f === 3) { d.p(23 + ox, y - 5, '!#ffe066'); d.p(25 + ox, y - 3, '!#ffe066'); } },
    weapon: (d, hx, hy, f) => { d.l(hx, hy, hx + 3, hy - (f === 3 ? 0 : 4), K.wood); d.p(hx + 3, hy - (f === 3 ? 1 : 5), K.bone); }, hand: [18, 16] });

  S.lobo = (d, f) => { // lobeiro montado
    const ox = lean(f), a = f === 1 ? 2 : f === 2 ? -2 : 0, WF = '#6d6a70';
    d.r(7 + a, 24, 2, 6, sh(WF, -.3)); d.r(20 - a, 24, 2, 6, sh(WF, -.3));
    d.l(7, 20, 2, 16, WF, 2);
    d.e(14, 21, 8, 4, WF); d.r(9, 23, 12, 2, sh(WF, .25));
    d.r(10 - a, 24, 2, 6, WF); d.r(18 + a, 24, 2, 6, WF);
    d.r(21 + ox, 15, 6, 6, WF); d.r(26 + ox, 17, 4, 3, WF); d.p(24 + ox, 16, '!#ffd43b'); d.r(21 + ox, 13, 2, 2, WF); d.r(24 + ox, 13, 2, 2, WF);
    if (f === 3) { d.r(26 + ox, 20, 4, 1, '#2a1d16'); d.p(27 + ox, 20, '!#ffffff'); d.p(29 + ox, 20, '!#ffffff'); }
    d.r(9, 17, 8, 2, 'T');
    d.r(11 + ox, 10, 6, 7, '#6b5440'); d.r(11 + ox, 10, 6, 2, 'T');
    d.r(11 + ox, 4, 6, 6, GRAY); d.p(15 + ox, 6, K.eye); d.r(10 + ox, 3, 8, 2, '#6d6a70'); d.p(10 + ox, 2, WF); d.p(17 + ox, 2, WF);
    if (f === 3) { d.l(16 + ox, 12, 23, 14, GRAY, 2); d.l(22, 14, 27, 11, K.wood); d.r(26, 9, 3, 4, K.steel); }
    else { d.l(15 + ox, 12, 18 + ox, 14, GRAY, 2); d.l(18 + ox, 15, 20 + ox, 6, K.wood); d.r(20 + ox, 5, 3, 3, K.steel); }
  };

  // ======== Corte Pálida ========
  const PALE = '#b9c8a8';
  S.carn = (d, f) => { // carniçal em putrefação... com glúteo de silicone
    const ox = lean(f), j = f === 1 ? -1 : f === 2 ? 1 : 0, BUT = '#e9b7a4', ROT = '#9fae86', GAP = '!#4a1f22';
    // pernas finas de osso
    const a = f === 1 ? 2 : f === 2 ? -1 : 0, b = f === 1 ? -1 : f === 2 ? 2 : 0;
    d.l(11 + b, 25, 11 + b, 29, sh(K.bone, -.25)); d.r(10 + b, 30, 3, 1, sh(K.bone, -.3));
    d.l(15 + a + ox, 25, 15 + a + ox, 29, K.bone); d.p(15 + a + ox, 27, '!#c9c1ad'); d.r(15 + a + ox, 30, 3, 1, sh(K.bone, -.1));
    // bundão (balança quando anda)
    d.e(10, 21 + j, 5, 4.5, BUT); d.p(8, 18 + j, '!#fff0ea'); d.p(9, 18 + j, '!#fff0ea'); d.p(7, 19 + j, '!#fbd9cc');
    // tronco curvado: costelas à mostra
    d.e(16 + ox, 19, 4, 4, ROT); for (const y of [17, 19, 21]) { d.l(14 + ox, y, 19 + ox, y, K.bone); d.l(15 + ox, y + 1, 18 + ox, y + 1, GAP); }
    d.p(13 + ox, 15, K.bone); d.p(12 + ox, 16, K.bone); d.p(14 + ox, 14, K.bone); d.p(17 + ox, 23, '!#6b8f3a');
    // cabeça meio caveira
    d.r(18 + ox, 11, 6, 5, ROT); d.r(19 + ox, 14, 2, 2, K.bone); d.p(22 + ox, 12, '!#ff2a2a');
    d.r(20 + ox, 16, 5, 2, K.bone); d.p(21 + ox, 16, GAP); d.p(23 + ox, 16, GAP); d.r(23 + ox, 10, 1, 1, '!#6b8f3a');
    // orelhas enormes
    d.tri(18 + ox, 11, 18 + ox, 15, 9 + ox, 7, sh(ROT, -.15)); d.l(17 + ox, 13, 12 + ox, 9, '!#c98080');
    d.tri(19 + ox, 10, 22 + ox, 11, 14 + ox, 2, ROT); d.l(19 + ox, 10, 16 + ox, 5, '!#d89494');
    // braço com unhas que não param de crescer
    const [hx, hy] = f === 3 ? [24, 19] : [20 + ox, 23];
    d.l(17 + ox, 19, hx, hy, ROT, 2); d.p(hx - 1, hy - 1, K.bone);
    const L = f === 3 ? 7 : 4;
    for (let i = -1; i <= 1; i++) d.l(hx + 1, hy + i, hx + 1 + L, hy + i * 2 + (f === 3 ? 0 : 2), '!#efe6c8');
  };

  S.osso = (d, f) => { // arqueiro esqueleto
    const ox = lean(f), a = f === 1 ? 2 : f === 2 ? -1 : 0, b = f === 1 ? -1 : f === 2 ? 2 : 0;
    d.r(13 + b + ox, 24, 1, 6, sh(K.bone, -.25)); d.r(13 + b + ox, 30, 2, 1, sh(K.bone, -.25));
    d.r(17 + a + ox, 24, 1, 6, K.bone); d.r(17 + a + ox, 30, 2, 1, K.bone);
    d.r(13 + ox, 23, 5, 2, K.bone);
    d.r(15 + ox, 16, 1, 7, K.bone); for (let y = 17; y < 22; y += 2) d.r(13 + ox, y, 5, 1, K.bone);
    d.r(11 + ox, 16, 3, 7, 'T:0.8'); d.l(11 + ox, 16, 17 + ox, 22, 'T');
    d.r(12 + ox, 9, 7, 6, K.bone); d.r(14 + ox, 15, 4, 1, K.bone); d.p(17 + ox, 11, '!#4d2a72'); d.p(14 + ox, 11, '!#4d2a72'); d.r(15 + ox, 14, 3, 1, '!#5a5040');
    d.r(11 + ox, 8, 8, 2, 'T');
    const [hx, hy] = f === 3 ? [20, 19] : [18 + ox, 21];
    d.l(15 + ox, 17, hx, hy, K.bone); bow('#5e4a3a')(d, hx, hy, f);
  };

  S.golem = (d, f) => { // golem de carne costurado
    const ox = lean(f), a = f === 1 ? 2 : f === 2 ? -2 : 0, FL = '#d39a9a';
    d.r(9 + a, 24, 5, 6, sh(FL, -.3)); d.r(8 + a, 30, 7, 1, '#5a3a3a');
    d.l(9, 13, 5, 25, sh(FL, -.25), 4); d.r(3, 24, 3, 3, K.dsteel);
    d.e(15 + ox, 17, 9, 9, FL); d.e(17 + ox, 20, 5, 4, '#c58585');
    d.l(10 + ox, 12, 20 + ox, 13, '!#5a3a3a'); for (let x = 11; x < 20; x += 2) d.p(x + ox, 14, '!#5a3a3a');
    d.l(18 + ox, 18, 15 + ox, 24, '!#5a3a3a'); d.p(16 + ox, 20, '!#5a3a3a'); d.p(18 + ox, 22, '!#5a3a3a');
    d.r(9 + ox, 22, 13, 3, 'T:0.7'); d.r(17 - a, 24, 5, 6, FL); d.r(17 - a, 30, 7, 1, '#5a3a3a');
    d.r(16 + ox, 6, 6, 5, sh(FL, .1)); d.p(20 + ox, 8, '!#9be15d'); d.r(18 + ox, 10, 3, 1, '#5a3a3a');
    if (f === 3) { d.l(20 + ox, 14, 26, 20, FL, 4); d.r(26, 19, 4, 3, K.dsteel); d.l(29, 22, 31, 25, K.steel); }
    else { d.l(20 + ox, 14, 23 + ox, 22, FL, 4); d.l(24 + ox, 23, 27 + ox, 26, K.steel); d.p(27 + ox, 24, K.steel); }
  };

  S.necr = (d, f) => hum(d, f, { skin: K.bone, top: '#2e2238', robe: '#2e2238', sleeve: '#2e2238',
    hat: (d, ox) => { d.r(11 + ox, 8, 9, 3, '#2e2238'); d.r(11 + ox, 11, 2, 7, '#2e2238'); d.p(17 + ox, 13, '!#b197fc'); d.r(15 + ox, 15, 4, 1, '!#6b5f50'); d.r(11 + ox, 8, 9, 1, 'T'); },
    chest: (d, ox) => { d.r(11 + ox, 17, 9, 1, 'T'); d.r(14 + ox, 18, 3, 6, 'T:0.7'); d.r(10 + ox, 29, 11, 1, 'T:0.6'); },
    weapon: (d, hx, hy, f) => { const dx = f === 3 ? 3 : 0; d.l(hx + 1, hy + 7, hx + 1 + dx, hy - 13, K.dwood); d.l(hx + 1 + dx, hy - 13, hx - 5 + dx, hy - 10, K.steel); d.l(hx + dx, hy - 13, hx - 4 + dx, hy - 11, K.dsteel); d.e(hx + 2 + dx, hy - 14, 1, 1, '!#9775fa'); if (f === 3) { d.p(hx + 6, hy - 16, '!#d0bfff'); d.p(hx + 7, hy - 12, '!#d0bfff'); } } });

  S.espe = (d, f) => { // espectro flutuante
    const ox = lean(f), wv = f === 1 ? 1 : f === 2 ? -1 : 0, GH = '#a9e3e6';
    for (let i = 0; i < 4; i++) d.l(10 + i * 3 + ox, 23, 9 + i * 3 + ox + (i % 2 ? wv : -wv), 30 - (i % 2) * 2, sh(GH, -.15 - i * .05), 2);
    d.e(15 + ox, 18, 6, 7, GH); d.r(9 + ox, 13, 12, 8, 'T:0.65');
    d.e(15 + ox, 10, 5, 5, 'T:0.75'); d.r(14 + ox, 9, 6, 5, '!#141018'); d.p(17 + ox, 10, '!#7df9ff'); d.p(19 + ox, 10, '!#7df9ff');
    const [hx, hy] = f === 3 ? [25, 14] : [21 + ox, 19];
    d.l(18 + ox, 15, hx, hy, GH, 2); d.p(hx + 1, hy - 1, '!#e0ffff'); d.p(hx + 2, hy, '!#e0ffff'); d.p(hx + 1, hy + 1, '!#e0ffff');
    if (f === 3) { d.l(hx + 2, hy - 3, hx + 5, hy + 3, '!#7df9ff'); }
  };

  // ======== Círculo Verde ========
  const ELF = '#d9b38f', LEAF = '#4f9d4a';
  S.caca = (d, f) => hum(d, f, { skin: ELF, top: 'T', sleeve: ELF, leg: '#3e5b3a', belt: '#6a4a2a',
    hat: (d, ox) => { d.r(11 + ox, 9, 8, 3, '#2f6f3a'); d.r(10 + ox, 11, 3, 8, '#2f6f3a'); d.r(9 + ox, 18, 2, 3, '#2f6f3a'); d.p(20 + ox, 12, ELF); d.p(21 + ox, 11, ELF); },
    chest: (d, ox) => { d.r(12 + ox, 21, 7, 1, '#6a4a2a'); },
    weapon: (d, hx, hy, f) => { const c = '!#dfe6ee', cx = hx + 1, cy = hy - (f === 3 ? 1 : 4);
      if (f === 3) { d.l(cx - 5, cy, cx + 5, cy, c); d.l(cx, cy - 5, cx, cy + 5, c); d.p(cx + 4, cy - 4, c); d.p(cx - 4, cy + 4, c); }
      else { d.l(cx - 4, cy - 4, cx + 4, cy + 4, c); d.l(cx - 4, cy + 4, cx + 4, cy - 4, c); }
      d.r(cx - 1, cy - 1, 3, 3, K.gold); }, hand: [20, 19] });

  S.dria = (d, f) => hum(d, f, { skin: '#b7d39a', top: LEAF, robe: '#3f7f3b', sleeve: '#b7d39a', boot: '#6a4a2a',
    hat: (d, ox) => { d.r(11 + ox, 8, 9, 3, '#7cc46b'); d.r(10 + ox, 10, 3, 10, '#7cc46b'); d.p(13 + ox, 7, '#ff8fab'); d.p(17 + ox, 7, 'T'); d.p(18 + ox, 7, 'T'); d.r(12 + ox, 6, 2, 2, LEAF); },
    chest: (d, ox) => { d.r(11 + ox, 17, 9, 2, 'T'); d.r(10 + ox, 28, 11, 1, 'T:0.75'); },
    weapon: bow('#6a4a2a'), hand: [20, 20] });

  S.guar = (d, f) => { // guardião de casca (árvore)
    const ox = lean(f), a = f === 1 ? 2 : f === 2 ? -2 : 0, BK = '#7a5a3a';
    d.r(9 + a, 24, 5, 6, sh(BK, -.3)); d.l(8 + a, 30, 4 + a, 31, sh(BK, -.3), 2);
    d.l(10, 13, 5, 24, sh(BK, -.25), 3); d.p(4, 25, LEAF);
    d.r(9 + ox, 11, 13, 14, BK); for (let y = 12; y < 24; y += 3) d.l(11 + ox, y, 13 + ox, y + 2, '!#5a3f28'); d.l(18 + ox, 14, 18 + ox, 20, '!#5a3f28');
    d.r(9 + ox, 21, 13, 2, 'T'); d.p(12 + ox, 23, LEAF);
    d.r(17 - a, 24, 5, 6, BK); d.l(21 - a, 30, 24 - a, 31, BK, 2);
    d.e(15 + ox, 7, 8, 5, LEAF); d.e(20 + ox, 5, 4, 3, '#6fbf5a'); d.e(11 + ox, 4, 4, 3, '#3f8a3a'); d.p(17 + ox, 3, '#ff8fab'); d.p(10 + ox, 7, '#ffd43b');
    d.r(16 + ox, 13, 2, 2, '!#ffe066'); d.r(20 + ox, 13, 2, 2, '!#ffe066'); d.r(17 + ox, 17, 4, 1, '!#3a2a1a');
    if (f === 3) { d.l(21 + ox, 14, 28, 20, BK, 3); d.l(28, 20, 31, 18, BK); d.l(28, 20, 31, 23, BK); d.p(30, 17, LEAF); }
    else { d.l(21 + ox, 14, 24 + ox, 23, BK, 3); d.l(24 + ox, 24, 26 + ox, 27, BK); d.p(26 + ox, 22, LEAF); }
  };

  S.drui = (d, f) => hum(d, f, { skin: ELF, top: '#6b8f4e', robe: '#5d4a33', sleeve: '#6b8f4e',
    hat: (d, ox) => { d.r(11 + ox, 8, 9, 4, '#5d4a33'); d.r(11 + ox, 12, 2, 6, '#5d4a33'); d.l(13 + ox, 8, 11 + ox, 3, '#d9c9a3'); d.p(10 + ox, 4, '#d9c9a3'); d.l(18 + ox, 8, 20 + ox, 3, '#d9c9a3'); d.p(21 + ox, 4, '#d9c9a3'); d.r(19 + ox, 15, 1, 3, '#e8e0d0'); },
    chest: (d, ox) => { d.r(11 + ox, 17, 9, 2, 'T'); d.r(10 + ox, 28, 11, 1, 'T:0.75'); d.p(13 + ox, 20, LEAF); },
    weapon: (d, hx, hy, f) => { staff('#69db7c', '#d3f9d8')(d, hx, hy, f); d.p(hx - 1, hy - 10, LEAF); d.p(hx + 3, hy - 8, LEAF); } });

  S.mari = (d, f) => { // mariposa gigante
    const up = f === 1 || f === 3, dn = f === 2;
    const wy = up ? -5 : dn ? 3 : 0;
    // asa de trás
    d.e(12, 12 + wy, 7, 6, '#9c8664'); d.e(11, 13 + wy, 3, 3, 'T:0.6');
    d.e(16, 20, 4, 4, '#cfc3a8'); d.r(10, 17, 11, 4, '#cfc3a8'); for (let x = 11; x < 20; x += 3) d.r(x, 18, 1, 3, '#8a7a5a');
    d.e(22, 17, 3, 3, '#e8dcbf'); d.p(23, 16, '!#141018'); d.p(24, 17, '!#ffd43b');
    d.l(23, 14, 26, 9, '#3a2e3a'); d.l(21, 14, 21, 9, '#3a2e3a'); d.p(26, 8, '#3a2e3a'); d.p(20, 8, '#3a2e3a');
    // asa da frente
    d.e(17, 12 + wy * 1.2, 7, 6, '#d9c59a'); d.l(11, 15 + wy * 1.2, 23, 15 + wy * 1.2, 'T:0.8'); d.e(18, 12 + wy * 1.2, 3, 3, 'T'); d.e(18, 12 + wy * 1.2, 1.5, 1.5, '!#141018');
    d.e(15, 24 - (up ? 1 : 0), 4, 3, 'T:0.8');
    if (f === 3) { d.p(27, 18, '!#fff3bf'); d.p(29, 16, '!#fff3bf'); d.p(28, 20, '!#fff3bf'); }
  };

  // ======== Campeões ========
  const RED = '#b3122a', DRED = '#6e0b1a';
  S.ritu = (d, f) => hum(d, f, { top: RED, robe: DRED, sleeve: RED, skin: '#c9a184',
    hat: (d, ox) => { d.r(11 + ox, 8, 9, 4, DRED); d.r(11 + ox, 12, 2, 6, DRED); d.l(12 + ox, 8, 10 + ox, 3, K.bone); d.l(19 + ox, 8, 21 + ox, 3, K.bone); d.r(15 + ox, 13, 4, 1, '!#141018'); d.p(17 + ox, 13, '!#ff4d6d'); },
    chest: (d, ox, f) => { d.r(11 + ox, 17, 9, 2, 'T'); d.r(15 + ox, 19, 1, 9, K.gold); d.p(7 + ox, 12 + (f % 2), '!#ff4d6d'); d.p(24 + ox, 10 - (f % 2), '!#ff4d6d'); d.p(5 + ox, 20, '!#ff8787'); },
    weapon: (d, hx, hy, f) => { d.l(hx + 1, hy + 6, hx + 1 + (f === 3 ? 3 : 0), hy - 12, '#3a1a1a'); d.r(hx + (f === 3 ? 2 : -1), hy - 15, 5, 3, K.bone); d.p(hx + 1 + (f === 3 ? 3 : 0), hy - 14, '!#ff4d6d'); if (f === 3) { d.e(hx + 7, hy - 15, 2, 2, '!#ff4d6d'); } } });

  S.cata = (d, f) => { // catapulta rubra
    const ang = f === 3 ? 1 : 0, w = f === 1 || f === 2;
    d.r(4, 22, 24, 4, '#5e2a22'); d.r(4, 22, 24, 1, '#7e3a2e');
    for (const x of [8, 23]) { d.e(x, 27, 3, 3, '#3a1a16'); d.p(x, 27, K.steel); if (w) d.p(x + (f === 1 ? 1 : -1), 25, K.steel); }
    d.l(14, 22, 17, 14, '#5e2a22', 2); d.l(20, 22, 17, 14, '#5e2a22', 2); d.r(15, 13, 5, 2, K.dsteel);
    if (ang) { d.l(17, 14, 25, 3, K.wood, 2); d.e(26, 2, 2, 2, K.dwood); d.e(30, 4, 2, 2, '!#ff4d4d'); }
    else { d.l(17, 14, 6, 9, K.wood, 2); d.e(5, 8, 3, 2, K.dwood); d.e(5, 6, 2, 2, '!#e03131'); d.p(4, 5, '!#ffa8a8'); }
    d.r(23, 14, 5, 7, 'T'); d.l(27, 21, 27, 10, '#3a1a16'); d.r(24, 15, 3, 1, K.gold);
  };

  S.serp = (d, f) => { // serpe alada
    const up = f === 1 || f === 3, dn = f === 2, wy = up ? -6 : dn ? 3 : 0, SC = '#a4202e';
    d.l(4, 17, 9, 14, SC, 2); d.l(9, 14, 2, 20, SC); d.r(1, 19, 3, 3, 'T');
    d.l(14, 13, 6, 5 + wy, sh(SC, -.35), 2); d.e(9, 8 + wy, 5, 4, '#5a1a2a'); d.l(14, 13, 4, 12 + wy, '#5a1a2a');
    d.e(14, 17, 7, 5, SC); d.r(10, 19, 10, 3, '#e8b86a'); for (let x = 11; x < 20; x += 2) d.p(x, 20, '!#c98d3a');
    d.l(12, 22, 11, 26, sh(SC, -.2), 2); d.l(17, 22, 18, 26, SC, 2); d.r(10, 26, 3, 1, K.bone); d.r(18, 26, 3, 1, K.bone);
    d.l(19, 14, 23, 9, SC, 3); d.r(22, 6, 7, 5, SC); d.r(28, 8, 3, 2, SC); d.p(25, 7, '!#ffd43b'); d.l(22, 6, 20, 3, K.bone); d.p(19, 3, K.bone);
    if (f === 3) { d.r(29, 10, 3, 1, '!#ffa94d'); d.p(31, 11, '!#ffd43b'); }
    d.l(16, 13, 24, 3 + wy, '#7a1a2a', 2); d.e(21, 5 + wy, 6, 4, 'T'); d.l(16, 13, 27, 8 + wy, '#7a1a2a'); d.l(18, 6 + wy, 22, 8 + wy, 'T:0.7');
  };

  S.tita = (d, f) => { // titã de pedra e bronze
    const ox = lean(f), a = f === 1 ? 2 : f === 2 ? -2 : 0, ST = '#9c958a', BR = '#c38a3d';
    d.r(8 + a, 23, 6, 7, sh(ST, -.3)); d.r(7 + a, 30, 8, 1, '#4a443e');
    d.l(9, 11, 4, 22, sh(ST, -.25), 4); d.r(2, 21, 5, 4, sh(BR, -.2));
    d.r(7 + ox, 9, 17, 15, ST); d.r(7 + ox, 9, 17, 3, BR); d.r(13 + ox, 14, 5, 5, 'T'); d.r(14 + ox, 15, 3, 3, '!#ffe066');
    d.l(9 + ox, 20, 12 + ox, 23, '!#6e675e'); d.l(20 + ox, 13, 22 + ox, 17, '!#6e675e');
    d.r(7 + ox, 22, 17, 2, BR);
    d.r(17 - a, 23, 6, 7, ST); d.r(17 - a, 30, 8, 1, '#4a443e');
    d.r(14 + ox, 3, 7, 6, ST); d.r(14 + ox, 2, 7, 2, BR); d.r(18 + ox, 5, 3, 1, '!#ffe066');
    if (f === 3) { d.l(22 + ox, 12, 28, 18, ST, 4); d.r(26, 17, 6, 6, BR); }
    else { d.l(22 + ox, 12, 25 + ox, 21, ST, 4); d.r(23 + ox, 21, 5, 5, BR); }
  };

  S.colo = (d, f) => { // colosso de aço sobre esteiras
    const ox = lean(f), t = f === 1 ? 1 : f === 2 ? 2 : 0;
    d.r(4, 24, 24, 6, '#3a3a40'); for (let x = 5 + t; x < 27; x += 3) d.r(x, 25, 1, 4, '!#6a6a72'); d.e(6, 27, 2, 2, K.dsteel); d.e(25, 27, 2, 2, K.dsteel);
    d.r(7 + ox, 10, 18, 14, K.steel); d.r(7 + ox, 10, 18, 2, '#dfe3ea'); d.r(9 + ox, 14, 6, 6, 'T'); d.r(17 + ox, 16, 6, 1, K.dsteel); d.r(17 + ox, 19, 6, 1, K.dsteel);
    d.r(4 + ox, 13, 3, 9, K.dsteel); d.r(4 + ox, 12, 3, 2, 'T:0.8');
    d.r(13 + ox, 4, 9, 6, K.steel); d.r(18 + ox, 6, 4, 2, '!#ff6b6b'); d.l(15 + ox, 4, 14 + ox, 1, K.dsteel); d.p(14 + ox, 0, '!#ff6b6b');
    if (f === 3) { d.r(23 + ox, 13, 7, 4, K.dsteel); d.r(29, 12, 3, 6, '#dfe3ea'); d.p(31, 11, '!#ffe066'); d.p(31, 18, '!#ffe066'); }
    else { d.r(23 + ox, 13, 4, 9, K.dsteel); d.r(23 + ox, 21, 5, 3, '#dfe3ea'); }
  };

  // ======== Campeões genéricos ========
  S.merc = (d, f) => hum(d, f, { top: '#6b5440', sleeve: '#8a8f99', leg: '#4a3b33', belt: K.gold,
    hat: (d, ox) => { d.r(12 + ox, 9, 8, 3, '#8a8f99'); d.r(11 + ox, 11, 10, 1, '#6d727c'); d.r(17 + ox, 14, 3, 2, '#5b3a29'); },
    chest: (d, ox) => { d.r(12 + ox, 17, 7, 2, 'T'); d.r(14 + ox, 20, 3, 2, K.gold); },
    bweapon: (d, ox) => { d.e(10 + ox, 21, 3, 4, '#7a5230'); d.e(10 + ox, 21, 1.5, 2, 'T'); },
    weapon: sword(9), hand: [20, 18] });
  S.cacr = (d, f) => hum(d, f, { top: '#3a3a40', sleeve: '#3a3a40', leg: '#2e2a28', belt: '#6b4a2b',
    hat: (d, ox) => { d.r(10 + ox, 9, 12, 1, '#4a3a2e'); d.r(12 + ox, 6, 8, 3, '#4a3a2e'); d.r(12 + ox, 8, 8, 1, 'T'); d.r(16 + ox, 14, 4, 2, '#2b2020'); },
    back: (d, ox, f) => { d.r(9 + ox, 16, 4, 11 + (f % 2), 'T:0.7'); },
    weapon: bow('#3a2a22'), hand: [20, 20] });

  // ======== Legião de Ferro ========
  S.pala = (d, f) => hum(d, f, { top: '#dfe3ea', sleeve: K.steel, leg: K.dsteel, boot: '#3a3a40', belt: K.gold,
    hat: (d, ox) => { d.r(11 + ox, 8, 9, 8, '#dfe3ea'); d.r(16 + ox, 11, 4, 1, K.eye); d.r(15 + ox, 6, 1, 2, K.gold); d.r(14 + ox, 7, 3, 1, K.gold); d.e(15 + ox, 5, 5, 1, '!#fff3bf'); },
    back: (d, ox, f) => { d.r(9 + ox, 16, 4, 13 + (f % 2), 'T'); d.r(9 + ox, 16, 4, 1, K.gold); },
    chest: (d, ox) => { d.r(15 + ox, 18, 1, 5, K.gold); d.r(13 + ox, 19, 5, 1, K.gold); },
    weapon: (d, hx, hy, f) => { const y = f === 3 ? hy + 2 : hy - 10; d.l(hx + 1, hy + 1, hx + (f === 3 ? 6 : 1), y + 2, K.wood, 1); d.r(hx + (f === 3 ? 5 : -1), y - 1, 5, 4, K.steel); d.p(hx + (f === 3 ? 7 : 1), y, '!#fff3bf'); if (f === 3) { d.p(hx + 10, y - 2, '!#fff3bf'); d.p(hx + 10, y + 3, '!#fff3bf'); } }, hand: [20, 18] });
  S.grif = (d, f) => { // grifo
    const up = f === 1 || f === 3, wy = up ? -6 : f === 2 ? 3 : 0, FE = '#c9a25a', WH = '#f1ebe0';
    d.l(15, 12, 7, 4 + wy, sh(FE, -.3), 3); d.e(9, 7 + wy, 5, 3, sh(FE, -.2));
    d.e(14, 18, 7, 4, FE); d.l(7, 18, 2, 14, FE, 2); d.r(1, 12, 2, 3, sh(FE, -.3));
    d.l(11, 21, 10, 26, sh(FE, -.2), 2); d.l(16, 21, 17, 26, '#ffd43b', 2); d.r(16, 26, 3, 1, '#ffd43b');
    d.r(19, 10, 6, 7, WH); d.r(25, 12, 3, 2, '#ffd43b'); d.p(26, 14, '#ffd43b'); d.p(22, 12, K.eye); d.l(19, 10, 18, 7, WH);
    d.r(17, 15, 5, 2, 'T');
    if (f === 3) { d.l(20, 20, 27, 22, '#ffd43b', 2); d.p(28, 21, '!#ffffff'); }
    d.l(15, 13, 22, 3 + wy, sh(FE, .15), 3); d.e(20, 5 + wy, 5, 3, FE); d.l(17, 6 + wy, 23, 5 + wy, 'T:0.8');
  };

  // ======== Clã Cinzento ========
  S.xama = (d, f) => hum(d, f, { skin: GRAY, top: '#5b4636', robe: '#6b5440', sleeve: GRAY,
    hat: (d, ox) => { d.r(12 + ox, 9, 8, 7, K.bone); d.r(15 + ox, 12, 1, 1, '!#69db7c'); d.r(18 + ox, 12, 1, 1, '!#69db7c'); d.l(12 + ox, 9, 8 + ox, 3, '#ff6b6b'); d.l(15 + ox, 8, 15 + ox, 2, '#ffd43b'); d.l(19 + ox, 9, 22 + ox, 3, '#4dabf7'); },
    chest: (d, ox) => { d.r(11 + ox, 17, 9, 2, 'T'); for (let i = 0; i < 4; i++) d.p(12 + ox + i * 2, 20, K.bone); d.r(10 + ox, 28, 11, 1, 'T:0.75'); },
    weapon: (d, hx, hy, f) => { const dx = f === 3 ? 3 : 0; d.l(hx + 1, hy + 7, hx + 1 + dx, hy - 12, K.wood); d.r(hx + dx - 1, hy - 15, 4, 3, K.bone); d.p(hx + dx, hy - 14, K.eye); if (f === 3) { d.l(hx + 4, hy - 14, hx + 7, hy - 10, '!#a5d8ff'); d.l(hx + 7, hy - 10, hx + 6, hy - 7, '!#a5d8ff'); d.l(hx + 6, hy - 7, hx + 10, hy - 3, '!#a5d8ff'); } } });
  S.chef = (d, f) => { // chefe de guerra
    const ox = lean(f), a = f === 1 ? 2 : f === 2 ? -2 : 0;
    d.r(10 + a, 24, 4, 6, sh(GRAY, -.3)); d.r(9 + a, 30, 6, 1, K.boot);
    d.l(10, 14, 7, 23, sh(GRAY, -.25), 3);
    d.r(8 + ox, 12, 15, 12, GRAY); d.r(8 + ox, 12, 15, 3, '#6b5440'); d.r(7 + ox, 11, 5, 4, K.bone); d.r(19 + ox, 11, 5, 4, K.bone); d.p(7 + ox, 10, K.bone); d.p(23 + ox, 10, K.bone);
    d.r(8 + ox, 20, 15, 4, 'T'); d.r(14 + ox, 21, 3, 2, K.gold); d.l(10 + ox, 15, 20 + ox, 19, '!#5a3f28');
    d.r(17 - a, 24, 4, 6, GRAY); d.r(17 - a, 30, 6, 1, K.boot);
    d.r(13 + ox, 4, 8, 7, GRAY); d.p(19 + ox, 7, '!#ff6b6b'); d.r(17 + ox, 9, 4, 1, '#3a2a22'); d.p(20 + ox, 10, K.bone); d.p(17 + ox, 10, K.bone);
    d.r(12 + ox, 2, 10, 2, '#c0262d'); d.l(12 + ox, 3, 9 + ox, 0, K.bone); d.l(21 + ox, 3, 24 + ox, 0, K.bone);
    if (f === 3) { d.l(19 + ox, 14, 25, 18, GRAY, 3); d.l(24, 18, 30, 24, K.dwood, 2); d.r(27, 20, 5, 6, K.steel); d.r(29, 19, 3, 8, K.steel); }
    else { d.l(19 + ox, 14, 22 + ox, 21, GRAY, 3); d.l(23 + ox, 22, 25 + ox, 4, K.dwood, 2); d.r(25 + ox, 3, 5, 6, K.steel); d.r(23 + ox, 2, 3, 3, K.steel); }
  };

  // ======== Corte Pálida ========
  S.lich = (d, f) => hum(d, f, { skin: K.bone, top: '#1d1424', robe: '#2b1a38', sleeve: '#2b1a38',
    hat: (d, ox) => { d.r(13 + ox, 11, 6, 5, K.bone); d.p(16 + ox, 12, '!#69db7c'); d.p(18 + ox, 12, '!#69db7c'); d.r(15 + ox, 15, 4, 1, '!#3a3040'); d.r(12 + ox, 8, 8, 3, K.gold); d.p(12 + ox, 7, K.gold); d.p(15 + ox, 6, K.gold); d.p(19 + ox, 7, K.gold); d.p(15 + ox, 7, '!#69db7c'); },
    chest: (d, ox, f) => { d.r(11 + ox, 17, 9, 2, 'T'); d.r(10 + ox, 28, 11, 1, 'T:0.7'); d.p(8 + ox, 14 - (f % 2), '!#69db7c'); d.p(23 + ox, 20 + (f % 2), '!#69db7c'); },
    weapon: (d, hx, hy, f) => { const dx = f === 3 ? 3 : 0; d.l(hx + 1, hy + 7, hx + 1 + dx, hy - 12, '#3a3040'); d.e(hx + 1 + dx, hy - 14, 2, 2, K.bone); d.p(hx + dx, hy - 14, '!#69db7c'); d.p(hx + 2 + dx, hy - 14, '!#69db7c'); if (f === 3) { d.e(hx + 8, hy - 12, 2.5, 2.5, '!#69db7c'); d.e(hx + 8, hy - 12, 1, 1, '!#d3f9d8'); } } });
  S.abom = (d, f) => { // abominação: monte de carne com ganchos e correntes
    const ox = lean(f), a = f === 1 ? 2 : f === 2 ? -2 : 0, FL = '#a8b48a', ST = '!#5a3a3a';
    d.r(8 + a, 24, 5, 6, sh(FL, -.3)); d.r(7 + a, 30, 7, 1, '#3a2a2a');
    d.l(9, 13, 4, 24, sh(FL, -.25), 4); d.l(4, 24, 2, 28, K.dsteel); d.r(1, 27, 3, 3, K.steel);
    d.e(15 + ox, 17, 10, 9, FL); d.e(16 + ox, 21, 7, 5, '#c58585'); d.e(15 + ox, 21, 3, 2, '!#8a2a2a');
    for (let i = 0; i < 4; i++) { d.p(12 + i * 2 + ox, 13 + (i % 2), ST); } d.l(19 + ox, 12, 22 + ox, 18, ST);
    d.r(8 + ox, 23, 15, 2, 'T:0.7');
    d.r(17 - a, 24, 5, 6, FL); d.r(17 - a, 30, 7, 1, '#3a2a2a');
    d.r(17 + ox, 5, 6, 5, sh(FL, .1)); d.p(21 + ox, 7, '!#ff2a2a'); d.r(19 + ox, 9, 4, 1, '#3a2a22'); d.p(18 + ox, 4, K.bone);
    if (f === 3) { d.l(21 + ox, 14, 27, 19, FL, 4); d.l(27, 19, 31, 17, K.steel); d.l(31, 17, 30, 21, K.steel); }
    else { d.l(21 + ox, 14, 24 + ox, 22, FL, 4); d.l(25 + ox, 23, 26 + ox, 27, K.steel); d.l(26 + ox, 27, 28 + ox, 25, K.steel); }
  };
  S.drag = (d, f) => { // dragão de ossos
    const up = f === 1 || f === 3, wy = up ? -6 : f === 2 ? 3 : 0, BN = K.bone, MB = '!#4d2a72';
    d.l(4, 18, 9, 15, BN, 2); d.l(9, 15, 1, 22, BN); d.p(0, 23, BN);
    d.l(14, 13, 6, 4 + wy, sh(BN, -.3), 2); d.l(14, 13, 3, 10 + wy, sh(BN, -.3)); d.tri(6, 4 + wy, 3, 10 + wy, 13, 13, '#3a2a48');
    d.e(14, 17, 6, 4, '#3a2a48'); for (let x = 9; x < 20; x += 2) d.l(x, 14, x, 21, BN); d.l(8, 15, 20, 15, BN); d.e(14, 18, 1.5, 1.5, '!#69db7c');
    d.l(11, 21, 10, 26, BN, 2); d.l(17, 21, 18, 26, BN, 2); d.r(9, 26, 3, 1, BN); d.r(18, 26, 3, 1, BN);
    d.l(19, 14, 23, 9, BN, 2); d.r(22, 6, 7, 4, BN); d.r(27, 9, 4, 2, BN); d.p(25, 7, '!#69db7c'); d.r(22, 10, 5, 1, MB); d.l(22, 6, 20, 2, BN); d.p(19, 1, BN);
    if (f === 3) { d.e(30, 11, 2, 2, '!#69db7c'); d.p(31, 14, '!#d3f9d8'); }
    d.r(15, 12, 4, 2, 'T');
    d.l(16, 13, 24, 3 + wy, BN, 2); d.tri(24, 3 + wy, 28, 9 + wy, 16, 13, '#4a3a5a'); d.l(16, 13, 28, 9 + wy, BN); d.l(20, 8 + wy, 26, 6 + wy, 'T:0.7');
  };

  // ======== Círculo Verde ========
  S.fada = (d, f) => { // rainha das fadas
    const ox = 0, wy = f === 1 || f === 3 ? -2 : f === 2 ? 1 : 0, WG = '!#a5d8ff';
    d.tri(14, 16, 4, 8 + wy, 6, 20, WG); d.tri(14, 18, 7, 26, 4, 22 + wy, '!#d0ebff');
    d.tri(16, 16, 26, 8 + wy, 24, 20, WG); d.tri(16, 18, 23, 26, 26, 22 + wy, '!#d0ebff');
    d.r(13, 16, 5, 6, 'T'); d.tri(12, 22, 19, 22, 15, 27, 'T:0.8'); d.l(15, 27, 15, 29, '#f3d2b5');
    d.r(13, 10, 6, 6, '#f3d2b5'); d.p(17, 12, K.eye); d.r(12, 9, 8, 2, '#ffd43b'); d.r(12, 10, 2, 6, '#ffd43b');
    d.p(13, 7, '!#fff3bf'); d.p(15, 6, '!#fff3bf'); d.p(17, 7, '!#fff3bf'); d.r(13, 8, 5, 1, K.gold);
    const [hx, hy] = f === 3 ? [22, 14] : [19, 18]; d.l(17, 17, hx, hy, '#f3d2b5'); d.l(hx, hy + 2, hx + 1, hy - 5, '#e9ecef'); d.p(hx + 1, hy - 6, '!#fff3bf');
    if (f === 3) { d.p(hx + 4, hy - 7, '!#d3f9d8'); d.p(hx + 6, hy - 3, '!#d3f9d8'); d.p(hx + 3, hy - 1, '!#ffffff'); }
  };
  S.cent = (d, f) => { // centaura arqueira
    const ox = lean(f), a = f === 1 ? 2 : f === 2 ? -2 : 0, HB = '#8a6a4a';
    d.r(7 + a, 24, 2, 6, sh(HB, -.3)); d.r(18 - a, 24, 2, 6, sh(HB, -.3));
    d.l(6, 19, 3, 25, '#5a3f28', 2);
    d.e(13, 21, 7, 4, HB); d.r(8, 18, 9, 2, 'T:0.8');
    d.r(10 - a, 24, 2, 6, HB); d.r(16 + a, 24, 2, 6, HB); for (const x of [7 + a, 10 - a, 16 + a, 18 - a]) d.r(x, 30, 2, 1, '#3a2a1a');
    d.r(17 + ox, 11, 5, 9, ELF); d.r(17 + ox, 13, 5, 4, 'T');
    d.r(17 + ox, 5, 6, 6, ELF); d.p(21 + ox, 7, K.eye); d.r(16 + ox, 4, 7, 2, '#c2410c'); d.r(16 + ox, 5, 2, 9, '#c2410c'); d.p(23 + ox, 7, ELF);
    const hx = f === 3 ? 25 : 23 + ox, hy = 13; d.l(19 + ox, 13, hx, hy, ELF); bow('#6a4a2a')(d, hx, hy, f);
  };
  S.urso = (d, f) => { // urso guardião
    const ox = lean(f), a = f === 1 ? 2 : f === 2 ? -2 : 0, BR = '#7a5236';
    d.r(6 + a, 23, 4, 7, sh(BR, -.3)); d.r(19 - a, 23, 4, 7, sh(BR, -.3));
    d.e(14 + ox, 18, 11, 7, BR); d.e(13 + ox, 14, 7, 3, sh(BR, .15)); d.l(8 + ox, 13, 18 + ox, 13, LEAF, 2); d.p(10 + ox, 12, '#ff8fab'); d.p(16 + ox, 12, '#ffd43b');
    d.r(9 - a + ox, 23, 4, 7, BR); d.r(16 + a + ox, 23, 4, 7, BR); for (const x of [6 + a, 9 - a + ox, 16 + a + ox, 19 - a]) { d.r(x, 30, 4, 1, '#3a2a1a'); d.p(x + 3, 30, K.bone); }
    d.r(9 + ox, 20, 14, 2, 'T');
    const hx = f === 3 ? 25 : 23 + ox; d.e(hx, 15, 4, 4, BR); d.r(hx + 2, 16, 4, 3, '#c9a27a'); d.p(hx + 5, 16, K.eye); d.p(hx + 1, 13, K.eye); d.r(hx - 3, 10, 2, 2, BR); d.r(hx + 1, 10, 2, 2, BR);
    if (f === 3) { d.r(hx + 2, 19, 4, 1, '#3a2a1a'); d.p(hx + 3, 19, '!#ffffff'); d.p(hx + 5, 19, '!#ffffff'); d.l(hx - 2, 20, hx + 4, 25, BR, 3); d.p(hx + 5, 25, K.bone); d.p(hx + 5, 23, K.bone); }
  };
  S.anci = (d, f) => { // ancião da floresta
    const ox = lean(f), a = f === 1 ? 2 : f === 2 ? -2 : 0, BK = '#5e4a30';
    d.r(8 + a, 24, 6, 6, sh(BK, -.3)); d.l(7 + a, 30, 3 + a, 31, sh(BK, -.3), 2);
    d.l(9, 13, 3, 26, sh(BK, -.25), 4); d.p(2, 27, LEAF); d.p(4, 28, LEAF);
    d.r(8 + ox, 10, 15, 15, BK); for (let y = 11; y < 24; y += 3) d.l(10 + ox, y, 12 + ox, y + 2, '!#3e301e'); d.l(19 + ox, 13, 19 + ox, 22, '!#3e301e');
    d.r(8 + ox, 20, 15, 2, 'T'); d.e(12 + ox, 22, 2, 1, '#8ce99a');
    d.r(17 - a, 24, 6, 6, BK); d.l(22 - a, 30, 25 - a, 31, BK, 2);
    d.e(15 + ox, 6, 11, 6, '#2f7a3a'); d.e(21 + ox, 3, 5, 3, LEAF); d.e(8 + ox, 3, 5, 3, '#3f8a3a'); d.p(13 + ox, 1, '#ff8fab'); d.p(23 + ox, 6, '#ffd43b'); d.p(6 + ox, 7, '#ff8fab');
    d.r(16 + ox, 13, 2, 2, '!#8ce99a'); d.r(20 + ox, 13, 2, 2, '!#8ce99a'); d.r(16 + ox, 17, 6, 1, '!#2a2010'); d.l(15 + ox, 18, 15 + ox, 21, '#d9c9a3'); d.l(21 + ox, 18, 21 + ox, 22, '#d9c9a3');
    if (f === 3) { d.l(22 + ox, 13, 29, 18, BK, 4); d.l(29, 18, 31, 14, BK); d.l(29, 18, 31, 22, BK); d.p(31, 13, LEAF); d.p(30, 23, '!#8ce99a'); }
    else { d.l(22 + ox, 13, 25 + ox, 23, BK, 4); d.l(25 + ox, 24, 27 + ox, 27, BK, 2); d.p(27 + ox, 22, LEAF); }
  };

  // ======== Vida dos cenários ========
  S.cervo = (d, f) => { const a = f === 1 ? 2 : f === 2 ? -2 : 0, BR = '#a0703f';
    d.l(9 + a, 22, 9 + a, 29, sh(BR, -.3)); d.l(19 - a, 22, 19 - a, 29, sh(BR, -.3));
    d.e(14, 19, 7, 3, BR); d.r(9, 20, 10, 1, '#e8d5b5'); d.p(7, 17, '#f1ebe0'); d.p(6, 17, '#f1ebe0');
    d.l(11 - a, 22, 11 - a, 29, BR); d.l(17 + a, 22, 17 + a, 29, BR);
    d.l(19, 17, 22, 11, BR, 2); d.r(21, 9, 4, 3, BR); d.r(24, 10, 2, 2, sh(BR, -.2)); d.p(23, 9, K.eye);
    d.l(21, 9, 19, 4, '#d9c9a3'); d.l(20, 6, 18, 5, '#d9c9a3'); d.l(23, 9, 25, 4, '#d9c9a3'); d.l(24, 6, 26, 5, '#d9c9a3'); if (f === 3) { d.r(21, 9, 4, 3, sh(BR, .1)); } };
  S.coelho = (d, f) => { const j = f === 1 ? -3 : f === 2 ? -1 : 0, W = '#d9cfc0';
    d.e(14, 26 + j, 4, 3, W); d.p(10, 25 + j, '#ffffff'); d.r(17, 22 + j, 4, 4, W); d.p(19, 23 + j, K.eye); d.p(21, 24 + j, '#ff8fab');
    d.l(17, 22 + j, 16, 17 + j, W); d.l(18, 22 + j, 18, 17 + j, W); d.r(14, 29 + j, 3, 1, sh(W, -.2)); };
  S.fadinha = (d, f) => { const wy = f % 2 ? -2 : 0;
    d.e(15, 16, 4, 4, '!#fff3bf'); d.tri(15, 16, 10, 11 + wy, 11, 18, '!#d0ebff'); d.tri(16, 16, 21, 11 + wy, 20, 18, '!#d0ebff');
    d.r(14, 14, 3, 5, '!#ffd43b'); d.p(15, 13, '!#ffffff'); if (f === 3) { d.p(10, 9, '!#fff3bf'); d.p(21, 22, '!#fff3bf'); } };
  S.abutre = (d, f) => { const wy = f === 1 ? -4 : f === 2 ? 3 : 0, BK = '#3a2e28';
    d.tri(15, 16, 3, 13 + wy, 8, 18, BK); d.tri(16, 16, 28, 13 + wy, 23, 18, BK); d.e(15, 17, 4, 2, BK); d.r(19, 15, 3, 2, '#d9b8a0'); d.p(22, 16, '#c9a227'); d.p(20, 15, K.eye); d.r(10, 17, 2, 1, '#e8d5b5'); };
  S.morcego = (d, f) => { const wy = f % 2 ? -3 : 2, BK = '#2b1d2e';
    d.tri(15, 16, 6, 12 + wy, 9, 19, BK); d.tri(16, 16, 25, 12 + wy, 22, 19, BK); d.e(15, 17, 2, 2, BK); d.p(14, 16, '!#ff2a2a'); d.p(16, 16, '!#ff2a2a'); d.p(14, 14, BK); d.p(17, 14, BK); };
  S.brasa = (d, f) => { const c = ['!#ff6b00', '!#ffa94d', '!#ff2a2a', '!#ffd43b'][f]; d.r(15, 15, 2, 2, c); d.p(15, 14, '!#ffe066'); };

  // ======== Camponeses (ondas bônus; usam marrom no lugar da cor do time) ========
  S.p0 = (d, f) => hum(d, f, { top: 'T', sleeve: '#c9b48a', leg: '#6b5a40',
    hat: (d, ox) => { d.r(9 + ox, 10, 14, 1, '#d9b44a'); d.r(12 + ox, 7, 8, 3, '#d9b44a'); d.r(12 + ox, 9, 8, 1, '#a0782a'); },
    weapon: (d, hx, hy, f) => { if (f === 3) { d.l(hx - 6, hy + 2, hx + 7, hy, K.wood); d.l(hx + 7, hy - 2, hx + 10, hy - 2, K.dsteel); d.l(hx + 7, hy, hx + 10, hy, K.dsteel); d.l(hx + 7, hy + 2, hx + 10, hy + 2, K.dsteel); d.l(hx + 7, hy - 2, hx + 7, hy + 2, K.dsteel); } else { d.l(hx + 1, hy + 6, hx + 1, hy - 11, K.wood); d.r(hx - 1, hy - 12, 5, 1, K.dsteel); d.p(hx - 1, hy - 14, K.dsteel); d.p(hx - 1, hy - 13, K.dsteel); d.p(hx + 1, hy - 14, K.dsteel); d.p(hx + 1, hy - 13, K.dsteel); d.p(hx + 3, hy - 14, K.dsteel); d.p(hx + 3, hy - 13, K.dsteel); } }, hand: [19, 20] });
  S.p1 = (d, f) => hum(d, f, { top: 'T:0.8', sleeve: '#8a8f99', leg: '#5a4a3a',
    hat: (d, ox) => { d.r(11 + ox, 8, 10, 4, '#6d727c'); d.r(10 + ox, 11, 12, 1, '#6d727c'); d.p(15 + ox, 7, '#6d727c'); },
    chest: (d, ox) => { d.r(12 + ox, 17, 7, 4, '#8a8f99'); },
    bweapon: (d, ox) => { d.r(7 + ox, 17, 5, 9, K.wood); d.l(7 + ox, 19, 11 + ox, 19, K.dwood); d.l(7 + ox, 23, 11 + ox, 23, K.dwood); },
    weapon: (d, hx, hy, f) => { if (f === 3) { d.l(hx, hy, hx + 6, hy - 2, K.dwood, 2); d.r(hx + 6, hy - 4, 3, 4, K.dsteel); } else { d.l(hx + 1, hy + 1, hx + 2, hy - 8, K.dwood, 2); d.r(hx + 1, hy - 11, 3, 3, K.dsteel); } }, hand: [20, 19] });
  S.p2 = (d, f) => hum(d, f, { skin: '#8d7b9a', top: '#3b2f45', sleeve: '#8d7b9a', leg: '#2e2436',
    hat: (d, ox, f) => { d.r(12 + ox, 9, 8, 2, '#1d1424'); d.p(18 + ox, 13, '!#d0bfff'); d.p(19 + ox, 13, '!#d0bfff'); d.p(10 + ox, 7 - (f % 2), '!#9775fa'); d.p(21 + ox, 8 + (f % 2), '!#9775fa'); d.p(9 + ox, 14, '!#b197fc'); },
    chest: (d, ox) => { d.r(12 + ox, 17, 7, 2, 'T:0.6'); d.p(15 + ox, 21, '!#9775fa'); },
    weapon: (d, hx, hy, f) => { const c = '!#b197fc'; d.p(hx + 2, hy - 1, c); d.p(hx + 3, hy, c); d.p(hx + 2, hy + 1, c); if (f === 3) { d.e(hx + 5, hy, 2, 2, '!#9775fa'); d.p(hx + 8, hy - 2, c); } }, hand: [21, 18] });

  // ======== Heróis (cores das roupas iguais aos modelos 3D) ========
  const ped = (d) => { d.e(15, 30, 7, 1, 'T'); };
  S.miguel = (d, f) => { ped(d); hum(d, f, { top: '#f1ebe0', sleeve: '#c0262d', leg: '#151515', boot: '#111',
    back: (d, ox) => { d.r(10 + ox, 17, 3, 9, '#c0262d'); },
    chest: (d, ox) => { d.r(12 + ox, 17, 2, 8, '#c0262d'); d.r(17 + ox, 17, 2, 8, '#c0262d'); d.p(15 + ox, 18, '#1b1b1b'); d.r(13 + ox, 29, 2, 1, '!#f1f3f5'); d.r(16 + ox, 29, 2, 1, '!#f1f3f5'); },
    hat: (d, ox) => { d.r(11 + ox, 10, 3, 6, '#1b1b1b'); d.r(10 + ox, 9, 12, 1, '#222'); d.r(12 + ox, 4, 8, 5, '#2a2a2a'); d.r(12 + ox, 7, 8, 1, '!#c0262d'); },
    weapon: (d, hx, hy, f) => { d.e(hx + 2, hy - 1, 1.2, 1.2, '!#eef1f6'); if (f === 3) { d.p(hx + 5, hy - 5, '!#ffe066'); d.p(hx + 7, hy - 2, '!#ffe066'); d.p(hx + 5, hy + 2, '!#ffe066'); } }, hand: [20, 16] }); };
  S.igor = (d, f) => { ped(d); hum(d, f, { top: '#d4a03a', sleeve: '#c58f3a', leg: '#b8862e', boot: '#6b4a2b', belt: '#7a4b2a',
    chest: (d, ox) => { d.r(15 + ox, 18, 1, 3, '!#ffd76a'); d.r(12 + ox, 22, 7, 2, '#7a4b2a'); },
    hat: (d, ox) => { d.r(11 + ox, 7, 10, 4, '#c43c8a'); d.r(11 + ox, 8, 10, 1, '#e8b84a'); d.r(11 + ox, 10, 10, 1, '#e8b84a'); d.p(16 + ox, 6, '!#ffd76a'); d.p(11 + ox, 6, '#e8b84a'); d.p(20 + ox, 6, '#e8b84a'); },
    weapon: (d, hx, hy, f) => { const n = f === 3 ? 3 : 2; for (let i = 0; i < n; i++) { d.r(hx + 1 + i * 3, hy - 5 - (f === 3 ? i : 0), 3, 4, i === 1 ? '!#7048e8' : '!#f8f9fa'); d.p(hx + 2 + i * 3, hy - 4 - (f === 3 ? i : 0), '!#e03131'); } }, hand: [19, 18] }); };
  S.axe = (d, f) => { ped(d); hum(d, f, { top: '#2a2f45', sleeve: '#e0b48c', leg: '#5b7fa6', boot: '#111', belt: '#b02a2a',
    back: (d, ox) => { d.r(10 + ox, 16, 9, 4, '#c4622d'); },
    hat: (d, ox) => { d.r(11 + ox, 8, 9, 3, '#1b1b1b'); d.r(11 + ox, 10, 9, 1, '#c92a2a'); d.r(19 + ox, 10, 4, 1, '#1b1b1b'); d.r(15 + ox, 13, 4, 1, '!#111'); },
    weapon: (d, hx, hy, f) => { d.r(hx + 1, hy - 3, 2, 3, '#333'); if (f === 3) { for (let i = 0; i < 4; i++) d.r(hx + 3 + i * 2, hy - 8 + (i % 2) * 3, 1, 2, '!#39ff6a'); } }, hand: [19, 17] }); };

  const KEYS = Object.keys(S);
  const COLS = 16, ROWS = Math.ceil(KEYS.length * FR / COLS);
  const INDEX = {}; KEYS.forEach((k, i) => INDEX[k] = i * FR);
  // Maré Primordial só tem arte desenhada: se ela não carregar, usa o boneco antigo mais parecido
  for (const [k, q] of Object.entries({ sapo: 'saq', cusp: 'dria', trai: 'espe', casc: 'guar', xmar: 'drui', cach: 'abom', diab: 'lich', sace: 'ritu', naga: 'serp' })) INDEX[k] = INDEX[q];

  let built = null;
  function build() {
    if (built) return built;
    const mk = () => { const c = document.createElement('canvas'); c.width = COLS * W; c.height = ROWS * W; return c; };
    const base = mk(), mask = mk();
    const bx = base.getContext('2d'), mx = mask.getContext('2d');
    const bi = bx.createImageData(base.width, base.height), mi = mx.createImageData(mask.width, mask.height);
    const cache = new Map(), rgb = c => { if (!cache.has(c)) cache.set(c, hex(c[0] === '!' ? c.slice(1) : c)); return cache.get(c); };
    KEYS.forEach((k, si) => {
      for (let f = 0; f < FR; f++) {
        const d = Surf(); S[k](d, f); const px = finish(d.px);
        const cell = si * FR + f, ox = (cell % COLS) * W, oy = Math.floor(cell / COLS) * W;
        for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
          const c = px[y * W + x]; if (!c) continue;
          const o = ((oy + y) * base.width + ox + x) * 4;
          if (c === 'O') { bi.data.set([OUT[0], OUT[1], OUT[2], 255], o); continue; }
          if (c[0] === 'T') { const b = c.length > 1 ? parseFloat(c.slice(2)) : 1; bi.data.set([128, 128, 128, 255], o); mi.data.set([Math.min(255, Math.round(b * 127)), 0, 0, 255], o); continue; }
          const [r, g, b] = rgb(c); bi.data.set([r, g, b, 255], o);
        }
      }
    });
    bx.putImageData(bi, 0, 0); mx.putImageData(mi, 0, 0);
    built = { base, mask, cols: COLS, rows: ROWS, size: W, frames: FR, index: INDEX, keys: KEYS };
    return built;
  }

  // imagem de 1 quadro já tingida (ícones da loja e do menu)
  const icons = new Map();
  function icon(key, color = '#c0262d', frame = 0, scale = 2) {
    const id = key + color + frame + scale; if (icons.has(id)) return icons.get(id);
    const B = build(); if (!(key in B.index)) return '';
    const cell = B.index[key] + frame, sx = (cell % B.cols) * W, sy = Math.floor(cell / B.cols) * W;
    const bd = B.base.getContext('2d').getImageData(sx, sy, W, W), md = B.mask.getContext('2d').getImageData(sx, sy, W, W);
    const [tr, tg, tb] = hex(color);
    for (let i = 0; i < bd.data.length; i += 4) if (md.data[i + 3]) { const k = md.data[i] / 127; bd.data[i] = Math.min(255, tr * k); bd.data[i + 1] = Math.min(255, tg * k); bd.data[i + 2] = Math.min(255, tb * k); }
    const c = document.createElement('canvas'); c.width = c.height = W * scale; const x = c.getContext('2d');
    const t = document.createElement('canvas'); t.width = t.height = W; t.getContext('2d').putImageData(bd, 0, 0);
    x.imageSmoothingEnabled = false; x.drawImage(t, 0, 0, W * scale, W * scale);
    const url = c.toDataURL(); icons.set(id, url); return url;
  }

  // nome da unidade -> sprite
  function keyFor(name, core) {
    if (!keyFor.map) {
      const m = keyFor.map = {};
      for (const f of Object.values(core.FACTIONS)) for (const q of f.squads) m[q.n] = q.k;
      for (const c of core.CHAMPS) m[c.n] = c.k;
      m['Camponês'] = 'p0'; m['Camponês Blindado'] = 'p1'; m['Camponês Possuído'] = 'p2';
    }
    return keyFor.map[name] || (S[name] ? name : 'p0');
  }

  root.Sprites = { build, icon, keyFor, keys: KEYS, frames: FR, size: W };
})(typeof window !== 'undefined' ? window : globalThis);
