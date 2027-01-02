/* Alkaiser en 8 bits: las escenas se dibujan pixel por pixel con código, sin video ni imágenes.
   Cada escena recibe un lienzo pequeño (b) y el segundo (t), y el navegador lo amplía sin suavizar. */
(() => {
'use strict';

/* ---------- Colores: los cuatro del manual y sus tonos ---------- */
const hex = h => { const n = parseInt(h.slice(1), 16); return (0xff000000 | (n & 255) << 16 | (n >> 8 & 255) << 8 | n >> 16) >>> 0; };
const C = {
  n: hex('#000080'), b: hex('#3a3ab5'), k: hex('#12124a'), w: hex('#ffffff'), l: hex('#e4f0f1'),
  s: hex('#bad7d9'), m: hex('#83b5b4'), g: hex('#2d8f61'), d: hex('#1e6b48'), a: hex('#6fc79a'),
  q: hex('#1717a0'), y: hex('#ffe9a3')
};
const DIA = {
  cielo: ['#a8d0d6', '#b7d8dc', '#c6e1e4', '#d6e9eb', '#e6f2f3'].map(hex), sol: C.w, nube: C.w, nubeS: hex('#dcecee'),
  lejos: hex('#a3c8cc'), ciudad: hex('#8dbbc1'), ventana: hex('#b9d9dc'), medio: hex('#83b5b4'), cerca: hex('#3c9d71'), cercaS: hex('#2d8f61'),
  agua: hex('#4f8ea1'), aguaS: hex('#437d90'), brillo: hex('#a9d0d4'), torre: C.n, cable: C.n, tablero: C.n, borde: C.b, pilar: hex('#000063'), dato: C.g
};
const NOCHE = {
  cielo: ['#00002e', '#050548', '#0b0b61', '#14147c', '#1f1f96'].map(hex), sol: C.l, nube: hex('#24249a'), nubeS: hex('#1a1a86'),
  lejos: hex('#10106e'), ciudad: hex('#0a0a55'), ventana: C.y, medio: hex('#0c3a5a'), cerca: hex('#14573f'), cercaS: hex('#0f4733'),
  agua: hex('#0a2a55'), aguaS: hex('#08234a'), brillo: hex('#3f7fa0'), torre: C.s, cable: hex('#7fa6c4'), tablero: C.n, borde: hex('#6d6df0'), pilar: hex('#000050'), dato: C.a
};

/* ---------- Dibujo básico ---------- */
class Lienzo {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Uint32Array(w * h); }
  px(x, y, c) { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c; }
  r(x, y, w, h, c) {
    x = Math.floor(x); y = Math.floor(y);
    const x2 = Math.min(this.w, x + w), y2 = Math.min(this.h, y + h);
    for (let j = Math.max(0, y); j < y2; j++) for (let i = Math.max(0, x); i < x2; i++) this.d[j * this.w + i] = c;
  }
  disco(cx, cy, r, c) { for (let y = -r; y <= r; y++) { const a = Math.floor(Math.sqrt(r * r - y * y + r * .6)); this.r(cx - a, cy + y, a * 2 + 1, 1, c); } }
  linea(x, y, x2, y2, c) {
    const n = Math.max(Math.abs(x2 - x), Math.abs(y2 - y));
    for (let i = 0; i <= n; i++) this.px(Math.round(x + (x2 - x) * i / n), Math.round(y + (y2 - y) * i / n), c);
  }
  /* Figura escrita con letras: cada letra es un color de C y el punto es transparente */
  f(filas, x, y, volteada, cambio) {
    x = Math.floor(x); y = Math.floor(y);
    for (let j = 0; j < filas.length; j++) { const s = filas[j]; for (let i = 0; i < s.length; i++) { const z = s[volteada ? s.length - 1 - i : i], c = cambio && cambio[z] || C[z]; if (c) this.px2(x + i, y + j, c); } }
  }
  px2(x, y, c) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c; }
  pon(o) { const d = this.d, e = o.d; for (let i = 0; i < d.length; i++) if (e[i]) d[i] = e[i]; }
}

/* El logotipo, pasado a pixeles a cualquier tamaño */
const LOGO = (() => {
  const curva = (p, q, r, s) => Array.from({ length: 12 }, (_, i) => { const t = (i + 1) / 12, u = 1 - t; return [0, 1].map(k => u * u * u * p[k] + 3 * u * u * t * q[k] + 3 * u * t * t * r[k] + t * t * t * s[k]); });
  return [
    [[55.4, .7], [19.57, 67.7], [15.35, 67.5], [13.4, 71.2], [17.6, 71.7], [13.9, 78.85], [10.42, 75.6], [0, 95.4], [1.77, 97.27], [10.7, 80.55], [14.6, 84.6], [21.2, 72.07],
      ...curva([21.2, 72.07], [33, 73.5], [51.5, 85], [53.8, 98.2]), ...curva([53.8, 98.2], [54.3, 100.6], [57.6, 100.6], [58.15, 98.66]), [58.17, .7]],
    [[54.68, 91.5], ...curva([54.68, 91.5], [49, 81.5], [38.5, 73], [24.35, 68.2]), [54.4, 8.3], [55.15, 8.6]]
  ];
})();
function logo(b, x0, y0, alto, c) {
  const e = alto / 100, dentro = (x, y) => {
    let v = false;
    for (const p of LOGO) for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, yi] = p[i], [xj, yj] = p[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) v = !v; }
    return v;
  };
  for (let y = 0; y <= alto + 1; y++) for (let x = 0; x <= 60 * e; x++) {
    let n = 0;
    for (let i = 0; i < 9; i++) if (dentro((x + (i % 3 + .5) / 3) / e, (y + ((i / 3 | 0) + .5) / 3) / e)) n++;
    if (n > 3) b.px(x0 + x, y0 + y, c);
  }
}

/* Letras de 3 x 5 para los letreros del puente */
const LETRAS = {
  A: ['.w.', 'w.w', 'www', 'w.w', 'w.w'], B: ['ww.', 'w.w', 'ww.', 'w.w', 'ww.'], C: ['.ww', 'w..', 'w..', 'w..', '.ww'], E: ['www', 'w..', 'ww.', 'w..', 'www'],
  D: ['ww.', 'w.w', 'w.w', 'w.w', 'ww.'], G: ['.ww', 'w..', 'w.w', 'w.w', '.ww'], L: ['w..', 'w..', 'w..', 'w..', 'www'], M: ['w...w', 'ww.ww', 'w.w.w', 'w...w', 'w...w'], U: ['w.w', 'w.w', 'w.w', 'w.w', 'www'],
  I: ['w', 'w', 'w', 'w', 'w'], N: ['w..w', 'ww.w', 'w.ww', 'w..w', 'w..w'], O: ['.w.', 'w.w', 'w.w', 'w.w', '.w.'], P: ['ww.', 'w.w', 'ww.', 'w..', 'w..'],
  R: ['ww.', 'w.w', 'ww.', 'w.w', 'w.w'], S: ['.ww', 'w..', '.w.', '..w', 'ww.'], T: ['www', '.w.', '.w.', '.w.', '.w.'], V: ['w.w', 'w.w', 'w.w', 'w.w', '.w.'], Z: ['www', '..w', '.w.', 'w..', 'www']
};
const ancho = p => [...p].reduce((n, l) => n + LETRAS[l][0].length + 1, -1);
function texto(b, p, x, y) { for (const l of p) { b.f(LETRAS[l], x, y); x += LETRAS[l][0].length + 1; } }

/* ---------- Personajes ---------- */
/* La abeja robot de HIVE: dos cuadros de alas */
const ABEJA = [[
  '...ww.ww......',
  '..wsswssw..g..',
  '..wsswssw.n...',
  '...wsswsnnnn..',
  '..nnnnnnwwwwn.',
  '.nwwnnwwnwkkwn',
  'nnwwnnwwnwkkwn',
  '.nwwnnwwnwwwwn',
  '..nnnnnnnnnnn.',
  '....n..n......'
], [
  '..............',
  '...........g..',
  '..........n...',
  '..wwwwwwnnnn..',
  '.wssswsswwwwn.',
  '.wwwwwwwnwkkwn',
  'nnwwnnwwnwkkwn',
  '.nwwnnwwnwwwwn',
  '..nnnnnnnnnnn.',
  '....n..n......'
]];
const CAJA = ['ggggggg', 'gaawaag', 'gaawaag', 'gdddddg', 'ggggggg'];
const SOBRE = ['nnnnnnnnn', 'nwwwwwwwn', 'nswwwwwsn', 'nwswwwswn', 'nwwssswwn', 'nnnnnnnnn'];
const CLARO = { n: hex('#8c8cf5'), g: C.a };
const abeja = (b, x, y, t, volteada, carga, oscuro) => {
  if (carga) { const c = oscuro ? CLARO.n : C.k; b.r(x + 5, y + 10, 1, 2, c); b.r(x + 8, y + 10, 1, 2, c); b.f(carga, x + (carga === SOBRE ? 2 : 3), y + 12); }
  b.f(ABEJA[Math.floor(t * 10) % 2], x, y, volteada, oscuro ? CLARO : null);
};
const CAMION = [
  'kkkkkkkkkkkkkkkkk.........',
  'kwwwwwwwwwwwwwwwk.........',
  'kwwwwwwwwwwwwwwwk.kkkkk...',
  'kwggwwwwwwwwwwwwk.kgggkk..',
  'kwggggggggggwwwwk.kgllllk.',
  'kwwwwwwwwwwwwwwwk.kgllllk.',
  'klllllllllllllllkkkggggggk',
  'klllllllllllllllkkkgggggyk',
  'kkkkkkkkkkkkkkkkkkkkkkkkkk',
  '...kkk.kkk.........kkk....',
  '...kwk.kwk.........kwk....',
  '...kkk.kkk.........kkk....'
];
const AUTO = ['...kkkkkk....', '..kllkllgk...', '.kkkkkkkkkkk.', 'kbbbbbbbbbbyk', 'kbbbbbbbbbbbk', 'kkkkkkkkkkkkk', '..kwk...kwk..', '..kkk...kkk..'];
const ROBOT = [[
  '....g....', '....k....', '.kkkkkkk.', '.kwwwwwk.', '.kwkwkwk.', '.kwwwwwk.', '.kkkkkkk.', '..kgggk..', 'kkkgggkkk', '..kgggk..', '..kk.kk..', '.kk...kk.'
], [
  '.........', '....g....', '....k....', '.kkkkkkk.', '.kwwwwwk.', '.kwkwkwk.', '.kwwwwwk.', '.kkkkkkk.', 'kkkgggkkk', '..kgggk..', '...kkk...', '...kkk...'
]];
const CARRO = ['kkkkkkkkk', 'kaawwaaak', 'kaawwaaak', 'kgggggggk', 'kkkkkkkkk', '.kk...kk.', '.kk...kk.'];
const BARCO = [
  '...............ggggg.nnnnn......',
  'kkkkk..........gdgdg.nbnbn......',
  'kwlwk.wwwww.nnnnnggggg.bbbbb....',
  'kwwwk.wswsw.nbnbngdgdg.bnbnb....',
  'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
  '.kwwwwwwwwwwwwwwwwwwwwwwwwwwwwk.',
  '..kggggggggggggggggggggggggggk..'
];

/* ---------- Portada: el puente con la forma del logotipo ---------- */
const LETREROS = ['AGENTES', 'AUTOMATIZACIONES', 'IMPLEMENTACIONES', 'DESARROLLOS'];
/* Los letreros usan todo el tablero: una fila si caben, y si no, dos o tres. Las palabras nunca se cortan */
const FILAS = [[[0, 1, 2, 3], 8], [[0, 1], [2, 3], 5], [[0, 1], [2], [3], 5]].map(f => ({ filas: f.slice(0, -1), aire: f[f.length - 1] }));
const ruido = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

function portada(W, H, { apilada, noche }) {
  const P = noche ? NOCHE : DIA, alto = Math.round(apilada ? Math.min(W * .6, 104) : Math.min(W * .33, H * .7)), e = alto / 100;
  const der = Math.round(W * (apilada ? .43 : .63)), fin = W - 4, orilla = W < 140 ? 3 : Math.round(W * .05), suma = f => f.reduce((n, i) => n + ancho(LETREROS[i]), 0);
  const { filas } = FILAS.find(o => o.filas.every(f => suma(f) + o.aire * (f.length - 1) <= W - orilla * 2)) || FILAS[2], tabH = 3 + filas.length * 8, aguaH = 17, yT = H - aguaH - tabH, izq = Math.round(der - 58.2 * e), cima = yT - alto + 1;

  /* Fondo fijo: cielo con tramado, sol o luna, estrellas */
  const fondo = new Lienzo(W, H), hor = yT;
  for (let y = 0; y < H; y++) { const v = Math.min(.999, y / hor) * 4; for (let x = 0; x < W; x++) fondo.d[y * W + x] = P.cielo[Math.min(4, Math.floor(v + BAYER[(y & 3) * 4 + (x & 3)] / 16))]; }
  const sx = Math.round(apilada ? W * .76 : W * .8), sy = Math.round(cima + alto * .36), sr = Math.round(alto * (noche ? .2 : .3));
  const estrellas = noche ? Array.from({ length: Math.round(W * H / 420) }, (_, i) => [ruido(i + 1) * W | 0, ruido(i + 99) * hor * .85 | 0, ruido(i + 7) * 6]) : [];
  fondo.disco(sx, sy, sr, P.sol);
  if (noche) { fondo.disco(sx - 5, sy - 4, 3, C.s); fondo.disco(sx + 6, sy + 5, 2, C.s); fondo.disco(sx + 4, sy - 8, 1, C.s); }

  /* Paisaje fijo: cerros, ciudad y agua */
  const pais = new Lienzo(W, H), u = W / 360;
  const cerro = (base, amp, fase, largo, c) => { for (let x = 0; x < W; x++) { const h = Math.round(base + amp * Math.sin(x / (largo * u) + fase) + amp * .4 * Math.sin(x / (largo * .43 * u) + fase * 2)); pais.r(x, yT - h, 1, h, c); } };
  cerro(alto * .22, alto * .06, 1.2, 34, P.lejos);
  const vent = [];
  for (let x = Math.round(W * .02), i = 0; x < izq - 4; i++) {
    const w = 7 + (ruido(i + 3) * 6 | 0), h = Math.round(alto * (.13 + ruido(i + 21) * .15));
    if (ruido(i + 55) > .28) { pais.r(x, yT - h, w, h, P.ciudad); for (let yy = yT - h + 2; yy < yT - 5; yy += 3) for (let xx = x + 1; xx < x + w - 1; xx += 2) if (ruido(xx * 3 + yy * 7) > .45) vent.push([xx, yy, ruido(xx + yy * 13) * 9]); }
    x += w + 1 + (ruido(i + 70) * 5 | 0);
  }
  cerro(alto * .1, alto * .035, 4, 22, P.medio);
  for (let x = 0; x < W; x++) { const h = Math.round(Math.max(0, alto * .13 * (1 - x / (W * .3))) + Math.max(0, alto * .15 * (1 - (W - x) / (W * .22)))); if (h > 0) { pais.r(x, yT - h - (x % 5 < 2 ? 1 : 0), 1, h + 2, P.cerca); if (h > 3) pais.r(x, yT - (h >> 1), 1, h >> 1, P.cercaS); } }
  pais.r(0, yT + tabH, W, aguaH, P.agua);
  for (let x = 0; x < W; x += 2) pais.px(x, yT + tabH + 9, P.aguaS);
  pais.r(0, yT + tabH + 10, W, aguaH, P.aguaS);

  const luces = vent.filter(([x, y]) => pais.d[y * W + x] === P.ciudad);

  /* Frente fijo: pilares, cables, torre y tablero con letreros */
  const frente = new Lienzo(W, H);
  for (const x of [der - Math.round(7 * u), Math.round(der - W * .43), Math.round(der + W * .27)]) { frente.r(x, yT + tabH, 7, 12, P.pilar); frente.r(x - 1, yT + tabH + 12, 9, 2, P.pilar); }
  const cables = Array.from({ length: 7 }, (_, i) => [der, Math.round(cima + alto * (.09 + (6 - i) * .066 + (6 - i) * (6 - i) * .002)), Math.round(der + (fin - 4 - der) * (i + 1) / 7), yT]);
  for (const q of cables) frente.linea(...q, P.cable);
  logo(frente, izq, cima, alto, P.torre);
  frente.r(0, yT, W, tabH, P.tablero); frente.r(0, yT, W, 1, P.borde);
  filas.forEach((f, k) => {
    const g = f.length > 1 ? (W - orilla * 2 - suma(f)) / (f.length - 1) : 0; let x = f.length > 1 ? orilla : (W - suma(f)) / 2;
    for (const i of f) { texto(frente, LETREROS[i], Math.round(x), yT + 3 + k * 8); x += ancho(LETREROS[i]) + g; }
  });
  const centros = [.14, .4, .66, .92].map(k => der + (fin - der) * k);

  const nubes = [[.08, .12, 1, .8], [.42, .04, .8, 1.3], [.66, .1, 1.2, 1], [.93, .02, .9, .6]].map(([x, y, s, v]) => [x * (W + 60), Math.round((apilada ? 0 : 8) + y * hor), s, v]);
  const nube = (b, x, y, s) => { const w = Math.round(26 * s); b.r(x + 4, y + 3, w - 8, 3, P.nube); b.r(x, y + 5, w, 3, P.nube); b.r(x + 8, y, Math.round(w * .38), 4, P.nube); b.r(x + 2, y + 7, w - 3, 1, P.nubeS); b.r(x + 7, y + 8, w - 14, 1, P.nubeS); };
  const pasa = (t, v, largo, fase) => ((t * v + fase * (W + largo * 2)) % (W + largo * 2)) - largo;

  return (b, t) => {
    b.d.set(fondo.d);
    for (const [x, y, f] of estrellas) if (apilada ? y < cima - 6 : x < W * .56 && y > 18) b.px(x, y, C.b); else if ((x - sx) ** 2 + (y - sy) ** 2 > (sr + 2) ** 2) b.px(x, y, (t + f) % 6 < .5 ? C.n : (f > 4 ? C.w : C.s));
    for (const [x, y, s, v] of nubes) nube(b, Math.round((x + t * v * 2) % (W + 60)) - 40, y, s);
    b.pon(pais);
    for (const [x, y, f] of luces) if ((t * .25 + f) % 9 < 6.5) b.px(x, y, P.ventana);
    for (let i = 0; i < W / 14; i++) { const y = yT + tabH + 2 + (ruido(i) * (aguaH - 4) | 0), x = (ruido(i + 40) * W + Math.floor(t * (1 + ruido(i))) * 2) % W; b.r(x, y, 4 + (Math.floor(t * 2 + i) % 3) * 2, 1, P.brillo); }
    b.f(BARCO, pasa(t, 7, 34, .72), yT + tabH + 4 + (Math.floor(t * 1.5) % 2));

    /* Tránsito sobre el tablero, detrás de la torre */
    b.f(AUTO, W - pasa(t, 19, 14, .3) - 13, yT - 9, true);
    b.f(CAMION, pasa(t, 13, 28, apilada ? .1 : .33), yT - 12 + (Math.floor(t * 6) % 8 === 0 ? -1 : 0));
    b.f(AUTO, pasa(t, 23, 14, .85), yT - 8);
    const xr = pasa(t, 5, 24, apilada ? .8 : .62); b.f(CARRO, xr + 10, yT - 7); b.f(ROBOT[Math.floor(t * 4) % 2], xr, yT - 12);
    b.pon(frente);

    /* Datos que suben por los cables hacia la torre */
    cables.forEach(([x, y, x2, y2], i) => { for (let k = 0; k < 2; k++) { const v = (t * .16 + i * .37 + k * .5) % 1; b.r(Math.round(x2 + (x - x2) * v) - 1, Math.round(y2 + (y - y2) * v) - 1, 3, 3, k ? P.dato : (noche ? C.w : C.b)); } });
    if (Math.floor(t * 1.5) % 2) { b.r(der - 2, cima - 3, 3, 2, C.g); b.r(der - 1, cima - 4, 1, 4, C.a); }

    /* Abejas: llevan cajas de la cima a cada área */
    const n = apilada && W < 200 ? 2 : 3;
    for (let i = 0; i < n; i++) {
      const vuelta = (t * .075 + i / n) % 1, baja = vuelta < .5, s = baja ? vuelta * 2 : 2 - vuelta * 2, z = s * s * (3 - 2 * s);
      const meta = Math.min(W - 16, centros[(Math.floor(t * .075 + i / n) + i * (n === 2 ? 1 : 2) + 1) % 4] - 7), x0 = der + 5 + i * 5, y0 = cima + 3 + i * 7;
      abeja(b, Math.round(x0 + (meta - x0) * z), Math.round(y0 + (yT - 32 - y0) * z + Math.sin(t * 3 + i * 2) * 2 - Math.sin(z * Math.PI) * alto * .06), t + i * .05, !baja, baja ? CAJA : null, noche);
    }
  };
}

/* ---------- HIVE: la abeja recorre los cuatro pasos ---------- */
const BANDERA = ['k.......', 'kggg.gg.', 'kgggggg.', 'kgggggg.', 'kgg.ggg.', 'k.......', 'k.......', 'k.......', 'k.......', 'k.......', 'k.......', 'kkk.....'];
const LUPA = ['..kkkk....', '.kwwwwk...', 'kwlwwwwk..', 'kwwwwwwk..', 'kwwwwwwk..', 'kwwwwwwk..', '.kwwwwk...', '..kkkkkk..', '......kgk.', '.......kgk', '........kk', '..........'];
const PLAN = ['..kkkkk..', 'kkkgggkkk', 'kwwwwwwwk', 'kwgwnnnwk', 'kwwwwwwwk', 'kwgwnnnwk', 'kwwwwwwwk', 'kwgwnnnwk', 'kwwwwwwwk', 'kwswssswk', 'kwwwwwwwk', 'kkkkkkkkk'];
function hive(W, H) {
  const cel = W / 4, x = i => Math.round(i * cel + Math.min(10, cel * .12)), est = [BANDERA, LUPA, PLAN];
  return (b, t) => {
    b.d.fill(0);
    const T = t % 14, i = Math.min(3, Math.floor(T / 3)), f = T - i * 3, viaje = i < 3 && f > 2 ? (f - 2) : (T > 13 ? T - 13 : 0), z = viaje * viaje * (3 - 2 * viaje);
    for (let k = 0; k < 4; k++) {
      const aqui = i === k && !viaje, y = H - 12 - (aqui && Math.floor(t * 4) % 2 ? 1 : 0);
      if (k < 3) b.f(est[k], x(k), y);
      else for (let j = 0; j < 4; j++) { const h = 3 + j * 3 - (aqui ? Math.floor(t * 5 + j) % 2 : 0); b.r(x(3) + j * 4, H - h, 3, h, j === 3 ? C.g : C.n); }
    }
    const de = x(i), a = i < 3 ? x(i + 1) : x(0), xx = de + (a - de) * z + (viaje ? 0 : Math.round(Math.sin(t * 1.4)));
    abeja(b, Math.round(xx), Math.round(H - 26 + Math.sin(t * 3) * 1.5 - (viaje ? Math.sin(z * Math.PI) * 3 : 0)), t, i === 3 && viaje > 0, null);
  };
}

/* ---------- Contacto: cielo de noche con el logotipo ---------- */
function contacto(W, H) {
  const base = new Lienzo(W, H), alto = Math.round(Math.min(H * .9, 150)), x0 = Math.round(W - 58 * alto / 100 - W * .05), y0 = Math.round((H - alto) / 2);
  base.d.fill(C.n); logo(base, x0, y0, alto, C.q);
  const ancha = W >= 250, est = Array.from({ length: Math.round(W * H / 380) }, (_, i) => [ruido(i + 5) * W | 0, ruido(i + 205) * H | 0, ruido(i + 11) * 7]);
  return (b, t) => {
    b.d.set(base.d);
    for (const [x, y, f] of est) if (base.d[y * W + x] === C.n) { b.px(x, y, !ancha || x < W * .6 ? C.q : (t + f) % 7 < .8 ? C.s : C.b); }
    const v = (t * .06) % 1, a = v * Math.PI * 2, cx = x0 + 29 * alto / 100, rx = Math.min(W * .1, 34);
    /* En pantallas angostas la abeja espera junto al botón, lejos del texto */
    if (!ancha) { abeja(b, Math.round(W * .8 - 7 + Math.cos(a) * 4), Math.round(H * .7 + Math.sin(t * 2.6) * 2), t, true, SOBRE, true); return; }
    abeja(b, Math.round(cx + Math.cos(a) * rx - 7), Math.round(y0 + alto * .45 + Math.sin(a) * alto * .26), t, Math.sin(a) > 0, SOBRE, true);
  };
}

/* ---------- Iconos de 20 x 18 ---------- */
const TELEFONO = ['..nnn.......', '.nnnnn......', '.nnnnn......', '.nnnn.......', '.nnn........', '..nnn.......', '..nnnn..nn..', '...nnnnnnnn.', '....nnnnnnnn', '.....nnnnnnn', '......nnnnn.', '.......nnn..'];
const ICONO = {
  lugares(b, t) { [[0, 1], [12, 0], [6, 10]].forEach(([x, y], i) => { const on = Math.floor(t * 1.2) % 3 === i; b.r(x, y, 8, 7, C.s); b.r(x + 1, y + 1, 6, 4, on ? C.g : C.q); if (on) { b.r(x + 2, y + 2, 3, 1, C.w); b.r(x + 2, y + 4, 4, 1, C.w); } }); },
  papeles(b, t) { const n = Math.floor(t * 1.5) % 6; for (let i = 0; i <= n; i++) { b.r(2 + (i % 2), 15 - i * 2, 13, 2, C.w); b.r(2 + (i % 2), 16 - i * 2, 13, 1, C.s); } const y = 11 - n * 2 + (Math.floor(t * 6) % 2); b.r(12, y - 4 + 3, 2, 2, C.w); b.r(14, y - 3, 2, 3, C.a); b.r(16, y - 5, 2, 3, C.a); },
  viejo(b, t) { b.r(2, 0, 16, 13, C.s); b.r(4, 2, 12, 8, C.k); b.r(6, 13, 8, 2, C.m); b.r(3, 15, 14, 2, C.s); b.r(14, 11, 2, 1, C.g); const n = Math.floor(t * 3) % 9; b.r(5, 4, Math.min(n, 6), 1, C.a); if (n > 5) b.r(5, 6, n - 5, 1, C.a); if (Math.floor(t * 3) % 2) b.r(n > 5 ? n + 1 : 6 + n, n > 5 ? 6 : 4, 2, 1, C.w); },
  crm(b, t) { b.r(0, 2, 20, 14, C.n); b.r(1, 3, 18, 12, C.l); b.r(3, 5, 4, 4, C.n); b.r(2, 10, 6, 4, C.n); const n = Math.floor(t * 1.5) % 5; for (let i = 0; i < 3; i++) { b.r(10, 5 + i * 3, 5, 1, C.m); if (n > i) { b.r(16, 5 + i * 3, 2, 1, C.g); b.r(17, 4 + i * 3, 1, 1, C.g); } } },
  abeja(b, t) { abeja(b, 3, 1 + Math.round(Math.sin(t * 2.6) * 1), t, false, CAJA); },
  bloques(b, t) { const T = (t * .8) % 5, p = [[2, 11, C.n], [8, 11, C.g], [14, 11, C.n], [5, 5, C.g], [11, 5, C.n]]; p.forEach(([x, y, c], i) => { const c2 = T - i * .7; if (c2 < 0 && i) return; const yy = i ? Math.min(y, Math.round(-6 + c2 * 30)) : y; b.r(x, yy, 5, 5, c); b.r(x + 1, yy + 1, 2, 1, c === C.g ? C.a : C.b); }); b.r(1, 16, 19, 1, C.m); },
  carta(b, t) { const y = 4 + (Math.floor(t * 2) % 2); b.r(0, y, 18, 13, C.n); b.r(1, y + 1, 16, 11, C.w); for (let i = 0; i < 7; i++) { b.r(1 + i, y + 1 + i, 2, 1, C.n); b.r(15 - i, y + 1 + i, 2, 1, C.n); } b.r(15, y - 3, 5, 5, C.g); b.r(17, y - 2, 1, 3, C.w); },
  llamada(b, t) { const n = Math.floor(t * 2.5) % 4; b.f(TELEFONO, n ? 1 : 0, 5); if (n > 0) { b.r(10, 7, 2, 1, C.g); b.r(12, 8, 1, 2, C.g); } if (n > 1) { b.r(10, 4, 3, 1, C.g); b.r(13, 5, 2, 1, C.g); b.r(15, 6, 1, 4, C.g); } if (n > 2) { b.r(10, 1, 4, 1, C.g); b.r(14, 2, 2, 1, C.g); b.r(16, 3, 2, 2, C.g); b.r(18, 5, 1, 5, C.g); } },
  propuesta(b, t) { b.r(2, 0, 14, 18, C.n); b.r(3, 1, 12, 16, C.w); b.r(5, 3, 5, 2, C.n); const n = (t * 9) % 60; for (let i = 0; i < 3; i++) b.r(5, 7 + i * 2, Math.max(0, Math.min(8, Math.floor(n - i * 8))), 1, C.m); if (n > 28) { b.r(10, 11, 9, 7, C.g); b.r(12, 14, 1, 1, C.w); b.r(13, 15, 1, 1, C.w); b.r(14, 14, 1, 1, C.w); b.r(15, 13, 1, 1, C.w); b.r(16, 12, 1, 1, C.w); } },
  barras(b, t) { b.r(0, 1, 20, 16, C.n); b.r(1, 4, 18, 12, C.w); for (let i = 0; i < 5; i++) b.r(2 + i * 4, 0, 1, 3, C.s); [4, 6, 5, 8, 10].forEach((h, i) => { const n = Math.min(h, Math.max(1, Math.round(((t * .9) % 4) * 8 - i * 2))); b.r(3 + i * 3, 15 - n, 2, n, i === 4 ? C.g : C.n); }); }
};

/* ---------- Motor ---------- */
const PX = { Lienzo, portada, hive, contacto, ICONO, C };
if (typeof document === 'undefined') { globalThis.PX = PX; return; }

const portadaEl = document.querySelector('.hero'), quieto = matchMedia('(prefers-reduced-motion: reduce)');
let noche = false, pausa = quieto.matches, reloj = 8, antes = 0;
const vistas = [];

function prepara(v) {
  const caja = v.el.parentElement.getBoundingClientRect(), tipo = v.el.dataset.px;
  let S, W, H;
  if (tipo === 'portada') {
    const apilada = caja.width <= 1080;
    S = apilada ? 3 : Math.max(3, Math.floor(caja.width / 340)); W = Math.ceil(caja.width / S); H = Math.ceil(caja.height / S);
    v.dibuja = portada(W, H, { apilada, noche });
  } else if (tipo === 'hive') { S = caja.width < 640 ? 3 : 4; W = Math.floor(caja.width / S); H = 30; v.dibuja = hive(W, H); }
  else if (tipo === 'contacto') { S = 4; W = Math.ceil(caja.width / S); H = Math.ceil(caja.height / S); v.dibuja = contacto(W, H); }
  else { W = 20; H = 18; S = 4; const f = ICONO[tipo]; v.dibuja = (b, t) => { b.d.fill(0); f(b, t); }; }
  v.el.width = W; v.el.height = H; v.el.style.width = W * S + 'px'; v.el.style.height = H * S + 'px';
  v.b = new Lienzo(W, H); v.ctx = v.el.getContext('2d'); v.img = new ImageData(new Uint8ClampedArray(v.b.d.buffer), W, H);
  pinta(v);
}
function pinta(v) { v.dibuja(v.b, reloj + v.fase); v.ctx.putImageData(v.img, 0, 0); }

const mira = new IntersectionObserver(es => es.forEach(e => { const v = vistas.find(q => q.el === e.target); v.cerca = e.isIntersecting; }), { rootMargin: '80px' });
const mide = new ResizeObserver(es => es.forEach(e => vistas.filter(v => v.caja === e.target).forEach(v => {
  const k = Math.round(e.contentRect.width) + 'x' + Math.round(e.contentRect.height); if (k !== v.k) { v.k = k; prepara(v); }
})));
document.querySelectorAll('canvas[data-px]').forEach((el, i) => {
  const grande = ['portada', 'hive', 'contacto'].includes(el.dataset.px), v = { el, fase: grande ? 0 : i * .7, cerca: true };
  vistas.push(v); prepara(v); mira.observe(el);
  if (grande) { v.caja = el.parentElement; mide.observe(v.caja); }
});

/* 15 cuadros por segundo: así se movían los juegos de 8 bits, y casi no gasta batería */
function paso(ms) {
  requestAnimationFrame(paso);
  if (pausa || document.hidden) { antes = ms; return; }
  if (ms - antes < 66) return;
  reloj += Math.min(.1, (ms - antes) / 1000); antes = ms;
  for (const v of vistas) if (v.cerca) pinta(v);
}
requestAnimationFrame(paso);

const bPausa = document.getElementById('pausa'), bNoche = document.getElementById('noche');
/* Cada botón muestra lo que hará: su icono de 9 x 9 y su nombre cambian juntos */
const MANDO = {
  pausa: ['.........', '.###.###.', '.###.###.', '.###.###.', '.###.###.', '.###.###.', '.###.###.', '.###.###.', '.........'],
  anima: ['.##......', '.###.....', '.#####...', '.######..', '.########', '.######..', '.#####...', '.###.....', '.##......'],
  luna: ['...####..', '..###....', '.###.....', '.###.....', '.###.....', '.####...#', '.########', '..######.', '...####..'],
  sol: ['....#....', '.#.....#.', '...###...', '..#####..', '#.#####.#', '..#####..', '...###...', '.#.....#.', '....#....']
};
const mando = (el, icono, nombre) => {
  const d = MANDO[icono].map((f, y) => [...f].map((c, x) => c === '#' ? `M${x} ${y}h1v1h-1z` : '').join('')).join('');
  el.innerHTML = `<svg viewBox="0 0 9 9" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true"><path d="${d}"/></svg>`;
  el.setAttribute('aria-label', nombre); el.title = nombre;
};
const rotula = () => { mando(bPausa, pausa ? 'anima' : 'pausa', pausa ? 'Reanudar la animación' : 'Pausar la animación'); mando(bNoche, noche ? 'sol' : 'luna', noche ? 'Ver de día' : 'Ver de noche'); document.documentElement.classList.toggle('quieto', pausa); portadaEl.classList.toggle('noche', noche); };
bPausa.addEventListener('click', () => { pausa = !pausa; rotula(); });
bNoche.addEventListener('click', () => { noche = !noche; rotula(); prepara(vistas.find(v => v.el.dataset.px === 'portada')); });
quieto.addEventListener('change', () => { pausa = quieto.matches; rotula(); });
document.querySelector('.mandos').hidden = false;
rotula();
})();
