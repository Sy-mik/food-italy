import type { SceneId } from './ids';
import {
  C, FPS, W, H, type Ctx, R, P, disc, ellipse, clipped, lerp, seg, ease, rnd, mixHex, label, sparkle, showLabel, person, hop,
  bgPoValley, bgKitchen, bgLiguria, bgRome, bgEtna, bgSouth, bgHills, type Backdrop,
} from './engine';

/** Dane z karty dania: ikona (dla REVEAL), tło regionu (sceny plenerowe) i id dania (warianty kolorów). */
export interface SceneEnv { icon?: CanvasImageSource; bg?: Backdrop; dish?: string; region?: string }
/** Wariant sceny dla dania albo domyślny. */
const pick = <T>(table: Record<string, T>, env: SceneEnv, fallback: T): T => (env.dish && table[env.dish]) || fallback;
/** Akcja po kliknięciu: `a` to sekundy od jej startu, `n` to numer akcji (1, 2, 3…), żeby efekty mogły się kumulować. */
export interface Act { a: number; n: number }
export interface Scene {
  /** Napis na końcu sceny. */
  word: string;
  /** Czas sceny w sekundach; potem pętla spoczynkowa. */
  dur: number;
  /** Krótki opis do aria-label. */
  alt: string;
  /** Interakcja w pętli spoczynkowej: krótka akcja na stanie końcowym sceny, bez jej restartu. */
  act: { verb: string; hint: string; dur: number };
  /** `act` jest null, dopóki nikt nie kliknął; potem opisuje ostatnią akcję (także zakończoną: a ≥ act.dur). */
  draw(ctx: Ctx, t: number, idle: boolean, env: SceneEnv, act: Act | null): void;
}

/** Pozycja przesuwająca się w prawo zawija się: co wyjedzie za prawą krawędź, wraca z lewej. */
const wrapX = (x: number, margin = 28) => ((((x + margin) % (W + margin * 2)) + W + margin * 2) % (W + margin * 2)) - margin;

/** Punkty postoju kręgu sera po kolejnych pchnięciach; z 106 do 34 krąg przejeżdża przez prawą krawędź i wraca z lewej. */
const ROLL_RESTS = [70, 106, 34], ROLL_MARGIN = 26;
function rollDist(n: number) {
  const span = W + ROLL_MARGIN * 2;
  let d = ROLL_RESTS[0];
  for (let i = 0; i < n; i++) d += (ROLL_RESTS[(i + 1) % 3] - ROLL_RESTS[i % 3] + span) % span || span;
  return d;
}

/** Kolory kręgu: skórka, miąższ, środek. Domyślnie Parmigiano. */
const CHEESE: Record<string, [string, string, string]> = {};
for (const id of ['pecorino-romano', 'pecorino-toscano', 'fiore-sardo', 'canestrato-di-moliterno', 'casciotta-urbino', 'castelmagno'])
  CHEESE[id] = ['#c9b98a', '#e8dcb5', '#f7f0da'];
for (const id of ['fontina', 'fromadzo', 'puzzone-di-moena', 'asiago', 'montasio'])
  CHEESE[id] = ['#a8682a', '#d9a85a', '#f3d891'];

/** ROLL: serowar toczy wielki krąg sera (Parmigiano Reggiano, Grana Padano…). */
const roll: Scene = {
  word: 'ROLL!', dur: 3.6, alt: 'A cheesemaker rolls a huge wheel of cheese',
  act: { verb: 'ROLL', hint: 'Push the wheel further', dur: 1.5 },
  draw(ctx, t, idle, env, act) {
    (env.bg ?? bgPoValley)(ctx, t);
    const r = 12, gy = 52, cy = gy - r;
    const [rind, body, inner] = pick(CHEESE, env, [C.gold2, C.gold, C.gold3]);
    // każde pchnięcie przetacza krąg do następnego punktu postoju
    let dist: number, walking: boolean, cheer: boolean;
    if (!act) { const p = ease(seg(t, 0.1, 2.7)); dist = lerp(-16, 70, p); walking = p > 0 && p < 1; cheer = t > 2.8; }
    else { const k = ease(seg(act.a, 0, 1.1)); dist = lerp(rollDist(act.n - 1), rollDist(act.n), k); walking = k < 1; cheer = act.a > 1.15; }
    const wx = act ? wrapX(dist, ROLL_MARGIN) : dist;
    if (walking) for (let i = 0; i < 4; i++) { const a = (t * 3 + i * 0.25) % 1; P(ctx, wx - r - 2 - a * 12, gy - 1 - a * 4 - (i % 2), mixHex(C.sand, '#ffffff', a)); }
    R(ctx, wx - r + 2, gy, r * 2 - 3, 1, rind);
    disc(ctx, wx, cy, r, rind); disc(ctx, wx, cy, r - 1, body); disc(ctx, wx, cy, r - 4, inner);
    const ang = (dist + 16) / r;
    for (let i = 0; i < 10; i++) { const a = ang + (i * Math.PI * 2) / 10; P(ctx, wx + Math.cos(a) * (r - 2.5), cy + Math.sin(a) * (r - 2.5), rind); }
    R(ctx, wx + Math.cos(ang) * 4 - 1, cy + Math.sin(ang) * 4 - 1, 3, 3, C.red2);
    P(ctx, wx - 5, cy - 6, C.w); P(ctx, wx - 6, cy - 5, C.w);
    person(ctx, wx - r - 10, gy - 16 + hop(t, cheer), {
      hat: 'cap', apron: '#dfe7ea', belt: C.blue, mustache: true,
      arms: cheer ? 'up' : 'push', frame: walking ? ((Math.floor(t * 6) % 2) as 0 | 1) : 0,
    });
    if (cheer) {
      sparkle(ctx, wx - 8, cy - 15, t); sparkle(ctx, wx + 9, cy - 13, t + 0.3, C.yellow); sparkle(ctx, wx + 15, cy - 4, t + 0.6);
      if (showLabel(t, idle)) label(ctx, this.word, 4, C.w);
    }
  },
};

/** Piec opalany drewnem po prawej (otwór w punkcie 100, 38). `roar` > 0 podnosi płomienie. */
function woodOven(ctx: Ctx, t: number, roar = 0) {
  disc(ctx, 100, 38, 18, '#c9b8a2'); R(ctx, 80, 38, 40, 6, '#c9b8a2'); R(ctx, 78, 41, 44, 3, C.grey2);
  ellipse(ctx, 100, 38, 8, 5, C.k);
  for (let i = 0; i < 7; i++) {
    const fh = Math.min(9, 2 + Math.floor(rnd(i + Math.floor(t * FPS)) * 4) + Math.round(roar * 3));
    R(ctx, 94 + i * 2, 42 - fh, 2, fh, i % 2 ? C.orange : C.yellow);
  }
  R(ctx, 99, 14, 3, 7, C.grey2);
}

/** TOSS: pizzaiolo podrzuca ciasto, potem dodatki (pizza, focaccia…). */
const toss: Scene = {
  word: 'TOSS!', dur: 3.8, alt: 'A pizzaiolo tosses pizza dough in the air',
  act: { verb: 'TOSS', hint: 'Toss the dough again', dur: 1.3 },
  draw(ctx, t, idle, _env, act) {
    bgKitchen(ctx, 'bricks');
    woodOven(ctx, t);
    const cx = 36, gy = 44;
    // intro: dwa rzuty, potem gotowa pizza na blacie; akcja: kolejny rzut, co trzeci najwyższy
    let k: number, height: number;
    if (!act) { const t1 = seg(t, 0.2, 1.2), t2 = seg(t, 1.3, 2.4); k = t1 < 1 ? t1 : t2; height = t2 > 0 ? 26 : 18; }
    else { k = seg(act.a, 0.05, 1.05); height = [20, 28, 36][(act.n - 1) % 3]; }
    const flying = k > 0 && k < 1, holding = act ? true : t < 2.4;
    person(ctx, cx, gy - 16, { hat: 'chef', mustache: true, apron: C.w, pants: C.ink, belt: C.green, arms: holding ? 'up' : 'forwardLow' });
    if (holding) {
      const hy = gy - 15, dy = flying ? hy - 4 - Math.sin(k * Math.PI) * height : hy - 4;
      const rx = flying ? Math.max(1, Math.round(7 * Math.abs(Math.cos(t * 14)))) : 7;
      ellipse(ctx, cx + 7, dy, rx, 1, C.cream); R(ctx, cx + 7 - rx, dy, rx * 2 + 1, 1, '#e3cfa0');
      if (act && act.a > 1.05 && act.a < 1.3) { P(ctx, cx + 1, dy - 2, C.w); P(ctx, cx + 13, dy - 2, C.w); }
    }
    if (act || t >= 2.4) {
      const T = act ? 99 : t, px = 60, py = 46;
      ellipse(ctx, px, py, 12, 3, '#e3c48a'); ellipse(ctx, px, py, 10, 2, C.cream);
      if (T > 2.6) ellipse(ctx, px, py, 9, 2, C.red);
      if (T > 2.85) for (const [mx, my] of [[-6, 0], [-1, -1], [4, 1], [7, -1], [1, 1]]) R(ctx, px + mx, py + my, 2, 1, C.w);
      if (T > 3.1) for (const [bx, by] of [[-3, -1], [3, 0], [-7, 1]]) P(ctx, px + bx, py + by, C.green2);
      if (T > 3.3) {
        for (let i = 0; i < 3; i++) { const a = (t * 0.8 + i / 3) % 1; P(ctx, px - 4 + i * 4 + Math.sin(a * 6), py - 4 - a * 12, '#fff8e6aa'); }
        if ((!act || !flying) && showLabel(t, idle)) label(ctx, this.word, 4, C.w);
      }
    }
  },
};

/** POUND: nonna uciera w marmurowym moździerzu (pesto, sosy…). */
const pound: Scene = {
  word: 'POUND!', dur: 3.6, alt: 'A nonna pounds basil in a marble mortar',
  act: { verb: 'POUND', hint: 'Add basil and pound again', dur: 1.6 },
  draw(ctx, t, idle, env, act) {
    (env.bg ?? bgLiguria)(ctx, t);
    const mx = 70, gy = 52;
    clipped(ctx, 0, gy - 7, W, 20, () => ellipse(ctx, mx, gy - 6, 13, 8, '#e9e5dc'));
    ellipse(ctx, mx, gy - 7, 11, 2, '#bdb6aa');
    const fill = act ? 1 : seg(t, 1.1, 3.0);
    ellipse(ctx, mx, gy - 7, Math.round(lerp(4, 10, fill)), 1, mixHex(C.green3, '#3f8f2a', fill));
    R(ctx, mx - 6, gy, 13, 2, '#cfc9bd');
    // akcja: trzy nowe liście wpadają do moździerza, potem seria uderzeń
    const lt = act ? act.a : t;
    const leaves = act ? [[62 + (act.n % 3) * 4, 0], [74, 0.12], [68, 0.24]] : [[60, 0.1], [74, 0.3], [66, 0.5], [78, 0.65], [70, 0.8]];
    for (const [lx, t0] of leaves) {
      const k = seg(lt, t0, t0 + 0.55);
      if (k > 0 && k < 1) { const y = lerp(-4, 42, k), sx = lx + Math.sin(k * 9) * 2; R(ctx, sx, y, 3, 2, C.green3); P(ctx, sx + 1, y + 2, C.green2); }
    }
    const nuts = act ? 0 : seg(t, 0.9, 1.25);
    if (nuts > 0 && nuts < 1) { R(ctx, 68, lerp(-2, 42, nuts), 2, 1, C.cream); R(ctx, 73, lerp(-6, 42, nuts), 2, 1, C.cream); }
    const pounding = act ? act.a > 0.55 && act.a < 1.45 : t > 1.1 && t < 3.0;
    const bob = pounding ? (Math.floor(t * 6) % 2) * 3 : 0;
    const nx = mx - 26;
    person(ctx, nx, gy - 16, { hat: 'bun', hair: C.grey3, coat: '#3f4f7a', apron: C.w, pants: '#3f4f7a', belt: '#3f4f7a', arms: 'forwardLow' });
    const tipX = mx - 2 + (pounding ? Math.round(Math.sin(t * 5) * 3) : 0), tipY = gy - 12 + bob;
    for (let i = 0; i < 10; i++) R(ctx, lerp(nx + 11, tipX, i / 9), lerp(gy - 11, tipY, i / 9), 2, 2, C.brown);
    if (pounding && bob === 0) {
      P(ctx, mx - 6, gy - 11, C.green3); P(ctx, mx + 5, gy - 12, C.green3);
      if (act) { P(ctx, mx - 9, gy - 13, '#3f8f2a'); P(ctx, mx + 8, gy - 14, '#3f8f2a'); }
    }
    if (act ? act.a > 1.45 : t > 3.0) {
      sparkle(ctx, mx + 9, gy - 14, t); sparkle(ctx, mx - 9, gy - 16, t + 0.5, C.yellow);
      if (showLabel(t, idle)) label(ctx, this.word, 4, C.w);
    }
  },
};

/** Kolory makaronu w misce i na widelcu: makaron, cień, dodatki. Domyślnie cacio e pepe. */
const PASTA: Record<string, [string, string, string]> = {
  carbonara: ['#f6d77e', '#e8b64a', '#8f2316'],
  amatriciana: ['#e8894a', '#cf3b22', '#8f2316'],
  'spaghetti-alle-vongole': ['#f3e3b8', '#d9c48a', '#5b9a2e'],
};

/** TWIRL: pieprz z młynka, potem makaron nawija się na widelec (cacio e pepe, carbonara…). */
const twirl: Scene = {
  word: 'TWIRL!', dur: 3.8, alt: 'Pepper rains on a bowl of pasta, then a fork twirls it',
  act: { verb: 'TWIRL', hint: 'Dip the fork and twirl again', dur: 1.6 },
  draw(ctx, t, idle, env, act) {
    (env.bg ?? bgRome)(ctx, t);
    const [pasta, shade, bits] = pick(PASTA, env, [C.gold3, C.gold2, C.gold2]);
    const bx = 64, by = 50;
    clipped(ctx, 0, by - 1, W, 20, () => ellipse(ctx, bx, by - 1, 16, 7, C.w));
    ellipse(ctx, bx, by - 1, 14, 2, pasta);
    for (let i = 0; i < 9; i++) P(ctx, bx - 12 + i * 3, by - 1 + (i % 2), i % 3 ? shade : bits);
    const pep = act ? 0 : seg(t, 0.2, 1.4);
    if (pep > 0 && pep < 1) for (let i = 0; i < 8; i++) { const k = (pep * 3 + i / 8) % 1; P(ctx, bx - 4 + ((i * 5) % 9), lerp(18, by - 2, k), C.k); }
    if (t > 0.6) for (let i = 0; i < Math.min(10, Math.floor((t - 0.6) * 10)); i++) P(ctx, bx - 10 + ((i * 7) % 21), by - 1 - (i % 2), C.k);
    const cxp = bx + 20, gy = 44;
    person(ctx, cxp, gy - 16, { hat: 'chef', face: -1, apron: C.w, pants: C.ink, belt: C.red, arms: 'up', mustache: true });
    if (!act && t < 1.5) {
      const s = Math.floor(t * 8) % 2;
      R(ctx, bx - 2 + s, 8, 5, 10, C.brown2); R(ctx, bx - 1 + s, 6, 3, 2, C.k); R(ctx, bx - 1 + s, 18, 3, 1, C.k);
      for (let i = 0; i < 5; i++) R(ctx, lerp(bx + 3, cxp + 2, i / 4), lerp(12, gy - 15, i / 4), 1, 1, C.w);
    }
    if (act || t >= 1.5) {
      // akcja: widelec zanurza się w misce, kręci szybciej i znów unosi makaron
      const fy = act
        ? (act.a < 0.4 ? lerp(18, by - 2, ease(act.a / 0.4)) : lerp(by - 2, 18, ease(seg(act.a, 0.7, 1.4))))
        : lerp(by - 2, 18, ease(seg(t, 1.5, 2.8)));
      const fx = bx, turns = act && act.a < 1.4 ? t * 22 : t * 10;
      R(ctx, fx, fy - 12, 1, 10, C.grey3); R(ctx, fx - 2, fy - 3, 5, 1, C.grey3);
      for (let i = 0; i < 3; i++) R(ctx, fx - 2 + i * 2, fy - 2, 1, 2, C.grey3);
      ellipse(ctx, fx, fy + 1, 4, 3, pasta);
      for (let i = 0; i < 6; i++) { const a = turns + i; P(ctx, fx + Math.round(Math.cos(a) * 3), fy + 1 + Math.round(Math.sin(a) * 2), shade); }
      for (const ox of [-3, 0, 2]) for (let y = fy + 3; y < by - 1; y++) P(ctx, fx + ox + Math.round(Math.sin(y / 3 + turns)), y, pasta);
      if (act ? act.a > 1.4 : t > 2.8) {
        sparkle(ctx, fx + 7, fy - 4, t); sparkle(ctx, fx - 8, fy + 3, t + 0.4, C.yellow);
        if (showLabel(t, idle)) label(ctx, this.word, 4, C.w);
      }
    }
  },
};

/** FRY: kulka ryżu wpada do oleju, złocieje i wyskakuje na talerz (arancini, supplì…). */
const fry: Scene = {
  word: 'FRY!', dur: 3.8, alt: 'A rice ball drops into hot oil and jumps out golden',
  act: { verb: 'FRY', hint: 'Fry one more rice ball', dur: 2.4 },
  draw(ctx, t, idle, env, act) {
    (env.bg ?? bgEtna)(ctx, t);
    const potX = 60, potY = 44;
    for (let i = 0; i < 6; i++) { const h = 1 + Math.floor(rnd(i * 3 + Math.floor(t * FPS)) * 3); R(ctx, potX - 8 + i * 3, potY + 9 - h, 2, h, i % 2 ? C.orange : C.yellow); }
    R(ctx, potX - 12, potY + 9, 25, 2, C.k);
    R(ctx, potX - 11, potY - 4, 23, 13, C.grey2); R(ctx, potX - 10, potY - 3, 21, 2, '#d9a83a');
    R(ctx, potX - 13, potY - 3, 2, 2, C.grey2); R(ctx, potX + 12, potY - 3, 2, 2, C.grey2);
    // ta sama oś czasu w intro i w akcji, tylko szybsza; każde kolejne arancino ląduje na stosie na talerzu
    const u = act ? act.a : t;
    const tl = act ? { d: [0, 0.4], c: [0.45, 1.4], o: [1.5, 2.0], b: [0.4, 1.5], s: [0.4, 0.7], cheer: 2.0, arm: 0.25 }
      : { d: [0.1, 0.6], c: [0.8, 2.3], o: [2.4, 3.0], b: [0.6, 2.4], s: [0.6, 0.95], cheer: 3.0, arm: 0.3 };
    const drop = seg(u, tl.d[0], tl.d[1]), out = seg(u, tl.o[0], tl.o[1]);
    const color = mixHex('#f2d98c', '#d9771f', seg(u, tl.c[0], tl.c[1]));
    const plated = Math.min(6, (act ? act.n : 0) + (out >= 1 ? 1 : 0));
    if (out >= 1) { /* kulka jest już na talerzu */ } else if (u < tl.d[1]) {
      const ax = lerp(potX - 16, potX, drop), ay = lerp(18, potY - 4, drop * drop) - Math.sin(drop * Math.PI) * 10;
      disc(ctx, ax, ay - 4, 4, color); P(ctx, ax - 2, ay - 6, '#fff3c4');
    } else if (out === 0) {
      const ay = potY - 3 + (Math.floor(u * 6) % 2);
      R(ctx, potX - 4, ay - 4, 9, 3, color); P(ctx, potX - 2, ay - 4, '#fff3c4');
    } else {
      const ax = lerp(potX, potX + 34, out), ay = lerp(potY - 4, potY + 2, out) - Math.sin(out * Math.PI) * 18;
      disc(ctx, ax, ay - 4, 4, color); P(ctx, ax - 2, ay - 6, '#fff3c4');
    }
    if (u > tl.b[0] && u < tl.b[1]) for (let i = 0; i < 7; i++) { const k = (t * 2 + i / 7) % 1; P(ctx, potX - 9 + ((i * 5) % 19), potY - 4 - Math.round(k * 5), k > 0.7 ? '#fff3c4' : '#f6d56a'); }
    const sp = seg(u, tl.s[0], tl.s[1]);
    if (sp > 0 && sp < 1) for (let i = 0; i < 6; i++) P(ctx, potX + (i - 3) * (2 + sp * 4), potY - 5 - Math.sin(sp * Math.PI) * (4 + (i % 3) * 2), '#f6d56a');
    ellipse(ctx, potX + 34, potY + 7, 9, 2, C.w); ellipse(ctx, potX + 34, potY + 7, 6, 1, C.grey3);
    const pile = [[0, 0], [-7, 1], [7, 1], [-3, -6], [4, -6], [0, -11]];
    for (let i = 0; i < plated; i++) {
      const [ox, oy] = pile[i], bx = potX + 34 + ox, byy = potY - 2 + oy;
      disc(ctx, bx, byy, 4, '#d9771f'); P(ctx, bx - 2, byy - 2, '#fff3c4');
    }
    const cheer = u > tl.cheer;
    person(ctx, potX - 30, potY - 12 + hop(t, cheer), { hat: 'beret', hatColor: C.blue2, apron: C.yellow, belt: C.red, hair: C.k, arms: u < tl.arm ? 'forward' : cheer ? 'up' : 'down' });
    if (cheer) {
      sparkle(ctx, potX + 28, potY - 6, t, C.yellow); sparkle(ctx, potX + 40, potY - 2, t + 0.4);
      if (showLabel(t, idle)) label(ctx, this.word, 4, C.w);
    }
  },
};

/** Warstwy od dołu (kolor, prążki, jasna krawędź) i posypka. Domyślnie tiramisù. */
interface Layers { layers: [string, string | null, string | null][]; dust: string }
const RAGU_LASAGNE: Layers = { layers: [['#f2d27a', null, '#f8e4a6'], ['#b8321f', '#8f2316', null], ['#f2d27a', null, '#f8e4a6'], ['#fbf1d6', null, '#efdcae']], dust: '#f6d77e' };
const LAYERS: Record<string, Layers> = {
  'lasagne-alla-bolognese': RAGU_LASAGNE,
  vincisgrassi: RAGU_LASAGNE,
  'timballo-teramano': RAGU_LASAGNE,
  'parmigiana-di-melanzane': { layers: [['#a8652a', '#5b2a4a', null], ['#cf3b22', null, '#fbf1d6'], ['#a8652a', '#5b2a4a', null], ['#cf3b22', null, '#fbf1d6']], dust: '#f6d77e' },
  pizzoccheri: { layers: [['#8a6a4a', '#6b4f34', null], ['#cfd99a', null, '#e6edbf'], ['#8a6a4a', '#6b4f34', null], ['#f3e3b8', null, '#fbf4e4']], dust: '#3d6e1f' },
};
const TIRAMISU: Layers = { layers: [['#c98a4a', C.coffee, '#e0b07a'], ['#fbf1d6', null, '#efdcae'], ['#c98a4a', C.coffee, '#e0b07a'], ['#fbf1d6', null, '#efdcae']], dust: C.cocoa };

/** STACK: warstwy spadają do naczynia, na końcu kakao (tiramisù, lasagne…). */
const stack: Scene = {
  word: 'STACK!', dur: 3.8, alt: 'Layers of biscuit and cream stack up in a dish, dusted with cocoa',
  act: { verb: 'DUST', hint: 'Dust more cocoa on top', dur: 1.4 },
  draw(ctx, t, idle, env, act) {
    bgKitchen(ctx, 'tiles');
    const { layers, dust } = pick(LAYERS, env, TIRAMISU);
    const dx = 64, base = 46, dw = 36;
    R(ctx, dx - dw / 2 - 2, base - 22, 2, 24, '#bfe0ea'); R(ctx, dx + dw / 2, base - 22, 2, 24, '#bfe0ea'); R(ctx, dx - dw / 2 - 2, base + 1, dw + 4, 2, '#bfe0ea');
    let top = base + 1;
    layers.forEach(([fill, stripe, edge], i) => {
      const t0 = 0.2 + i * 0.5, h = i % 2 ? 5 : 4, k = act ? 1 : seg(t, t0, t0 + 0.4);
      if (k === 0) return;
      const yFinal = top - h, y = lerp(-6, yFinal, k * k);
      R(ctx, dx - dw / 2, y, dw, h, fill);
      if (stripe) for (let x = 0; x < dw; x += 6) R(ctx, dx - dw / 2 + x, y, 1, h, stripe);
      if (edge) R(ctx, dx - dw / 2, stripe ? y : y + h - 1, dw, 1, edge);
      if (k >= 1) top = yFinal;
    });
    // akcja: sitko wraca i dosypuje kakao; drobinki zostają i z każdym razem jest ich więcej
    const sift = act ? seg(act.a, 0, 1.0) : seg(t, 2.3, 3.1);
    if (act || sift > 0) {
      if (sift > 0 && sift < 1) {
        const sx = lerp(dx - 14, dx + 10, Math.abs(Math.sin(sift * Math.PI * 2)));
        R(ctx, sx - 5, 6, 11, 3, C.grey2); R(ctx, sx + 6, 7, 6, 1, C.grey2); R(ctx, sx - 4, 9, 9, 1, C.grey3);
        for (let i = 0; i < 6; i++) { const k = (t * 3 + i / 6) % 1; P(ctx, sx - 4 + i * 2, lerp(10, top - 1, k), dust); }
      }
      const cw = act ? dw : Math.round(dw * Math.min(1, sift * 1.2));
      R(ctx, dx - dw / 2, top - 1, cw, 1, dust);
      for (let x = 0; x < cw; x += 3) P(ctx, dx - dw / 2 + x, top - 2, dust);
      if (act) {
        const specks = Math.min(60, Math.round(12 * (act.n - 1 + sift)));
        for (let i = 0; i < specks; i++) P(ctx, dx - dw / 2 + Math.floor(rnd(i + 0.5) * dw), top - 2 - Math.floor(rnd(i + 99) * Math.min(3, 1 + i / 20)), dust);
      }
    }
    const cheer = act ? act.a > 1.0 : t > 3.1;
    person(ctx, dx + 26, base - 18 + hop(t, cheer), { hat: 'chef', face: -1, apron: '#f3c4d8', pants: C.ink, belt: C.pink, hair: C.gold2, arms: cheer ? 'up' : 'down' });
    if (cheer) {
      sparkle(ctx, dx - 14, top - 8, t); sparkle(ctx, dx + 8, top - 10, t + 0.4, C.yellow);
      if (showLabel(t, idle)) label(ctx, this.word, 4, C.ink, C.w);
    }
  },
};

/** Odcinki [a0, a1] z kolejnymi powtórzeniami czynności: w intrze kilka, w akcji jedno. Zwraca postęp bieżącego i liczbę skończonych. */
function reps(u: number, spans: number[][], landAt: number) {
  let done = 0, cur = -1, p = 0;
  for (const [a0, a1] of spans) {
    const k = seg(u, a0, a1);
    if (k >= landAt) done++;
    if (k > 0 && k < landAt) { cur = done; p = k; }
  }
  return { done, cur, p };
}

/* ---------- SLICE: krajalnica w sklepie z wędlinami ---------- */
/** Kolory wędliny: mięso, tłuszcz albo skórka, kropki (tłuszcz w salami i mortadeli). Domyślnie prosciutto. */
const CURED: Record<string, [string, string, string | null]> = {
  'speck-alto-adige': ['#a8413a', '#5e3a17', null],
  'culatello-di-zibello': ['#c4505a', '#fbf1e6', null],
  'mortadella-bologna': ['#f2a7a7', '#e98f8f', '#fbf1e6'],
  'mortadella-di-campotosto': ['#e98f8f', '#d9707a', '#fbf1e6'],
  'lardo-di-arnad': ['#fbf4ea', '#e9b8b0', null],
  'lardo-di-colonnata': ['#fbf4ea', '#e9b8b0', null],
  'soppressata-di-calabria': ['#b8321f', '#8f2316', '#fbf1e6'],
  lucanica: ['#a8413a', '#7e3019', '#fbf1e6'],
};
for (const id of ['bresaola-valtellina', 'carne-salada', 'mocetta']) CURED[id] = ['#8f2316', '#6b1d12', null];

function bgDeli(ctx: Ctx) {
  R(ctx, 0, 0, W, H, '#f3e3b8'); R(ctx, 0, 30, W, 14, '#d9c48a'); R(ctx, 0, 30, W, 1, '#c4ad73');
  R(ctx, 0, 4, W, 1, C.brown2);
  // pod sufitem wiszą szynki i salami
  [[8, 'ham'], [20, 'sal'], [30, 'sal'], [100, 'ham'], [112, 'sal'], [122, 'ham']].forEach(([x, k]) => {
    const hx = x as number;
    R(ctx, hx, 5, 1, 3, C.brown2);
    if (k === 'ham') { ellipse(ctx, hx, 14, 4, 6, '#b8734a'); R(ctx, hx - 1, 7, 3, 2, '#fbf1e6'); }
    else { R(ctx, hx - 1, 8, 3, 13, '#8f2316'); P(ctx, hx, 11, '#fbf1e6'); P(ctx, hx - 1, 16, '#fbf1e6'); }
  });
  R(ctx, 0, 44, W, 3, C.brown); R(ctx, 0, 47, W, 17, '#7a4e22');
  for (let x = 6; x < W; x += 30) R(ctx, x, 50, 22, 11, '#8f5d28');
}

/** SLICE: wędliniarz kręci kołem krajalnicy, plastry spadają na papier (prosciutto, speck, mortadella…). */
const slice: Scene = {
  word: 'SLICE!', dur: 3.6, alt: 'A deli worker slices cured meat on a hand-cranked slicer',
  act: { verb: 'SLICE', hint: 'Cut one more slice', dur: 1.4 },
  draw(ctx, t, idle, env, act) {
    bgDeli(ctx);
    const [meat, fat, dots] = pick<[string, string, string | null]>(CURED, env, ['#d9707a', '#fbf1e6', null]);
    const u = act ? act.a : t;
    const spans = act ? [[0, 0.8]] : [[0.3, 1.1], [1.2, 2.0], [2.1, 2.9]];
    // plaster odpada w połowie ruchu wózka i leci jeszcze przez 0.35 s, więc liczymy go jako „gotowy” po locie
    let cx = 70, moving = false, landed = act ? 2 + act.n : 0, fly: [number, number] | null = null;
    for (const [a0, a1] of spans) {
      const p = seg(u, a0, a1), mid = (a0 + a1) / 2, f = seg(u, mid, mid + 0.35);
      if (p > 0 && p < 1) { cx = 70 - Math.round(Math.sin(p * Math.PI) * 8); moving = true; }
      if (f >= 1) landed++; else if (f > 0) fly = [f, landed];
    }
    const spot = (i: number): [number, number] => { const j = Math.min(i, 14); return [16 + (j % 5) * 5, 42 - Math.floor(j / 5)]; };
    const sliceAt = (x: number, y: number) => { ellipse(ctx, x, y, 3, 1, meat); P(ctx, x + 3, y, fat); P(ctx, x - 3, y, fat); if (dots) P(ctx, x - 1, y, dots); };
    R(ctx, 11, 42, 34, 2, '#b89a6a'); R(ctx, 11, 42, 34, 1, '#c9ad7d');
    for (let i = 0; i < Math.min(landed, 15); i++) { const [x, y] = spot(i); sliceAt(x, y); }
    // krajalnica: czerwona podstawa, ostrze, koło z korbą
    R(ctx, 46, 36, 40, 8, C.red); R(ctx, 46, 36, 40, 1, '#e06a4f'); R(ctx, 44, 43, 44, 1, C.red2);
    disc(ctx, 58, 28, 9, C.grey2); disc(ctx, 58, 28, 8, C.grey3); disc(ctx, 58, 28, 2, C.grey2);
    if (moving) P(ctx, 58 + Math.round(Math.cos(t * 20) * 5), 28 + Math.round(Math.sin(t * 20) * 5), C.grey2);
    R(ctx, cx - 1, 34, 13, 2, C.grey2);
    R(ctx, cx, 24, 10, 10, meat); R(ctx, cx + 8, 24, 2, 10, fat);
    if (dots) for (const [ox, oy] of [[2, 3], [5, 6], [3, 8], [6, 2]]) P(ctx, cx + ox, 24 + oy, dots);
    disc(ctx, 86, 34, 4, C.red2); R(ctx, 86 + Math.round(Math.cos(t * 9) * 3) * (moving ? 1 : 0), 33, 1, 2, C.k);
    if (fly) { const [f, i] = fly, [sx, sy] = spot(i); sliceAt(lerp(50, sx, f), lerp(30, sy, f) - Math.sin(f * Math.PI) * 6); }
    const cheer = act ? act.a > 1.15 : t > 3.0;
    person(ctx, 92, 28 + hop(t, cheer), { face: -1, hat: 'cap', apron: C.w, belt: C.red, pants: C.ink, mustache: true, arms: cheer ? 'up' : 'forward' });
    if (cheer) {
      const [px, py] = spot(Math.max(0, Math.min(landed, 15) - 1));
      sparkle(ctx, px, py - 6, t); sparkle(ctx, 30, 34, t + 0.4, C.yellow);
      if (showLabel(t, idle)) label(ctx, this.word, 8, C.ink, C.w);
    }
  },
};

/* ---------- FOLD: pierożki na stolnicy ---------- */
type FoldShape = 'ring' | 'plin' | 'ear' | 'candy' | 'square' | 'triangle' | 'half';
/** Kształt gotowego pierożka i kolor nadzienia. Domyślnie tortellini. */
const FOLD: Record<string, [FoldShape, string]> = {
  tortellini: ['ring', '#b8734a'],
  'cappellacci-di-zucca': ['ring', C.orange],
  'agnolotti-del-plin': ['plin', '#b8734a'],
  culurgiones: ['ear', '#efe0a8'],
  casoncelli: ['candy', '#b8734a'],
  'tortelli-di-zucca': ['square', C.orange],
  pansoti: ['triangle', C.green],
  cjarsons: ['half', '#8f5d28'],
};
const DOUGH = '#f6e2a8', DOUGH2 = '#e3c47a';
function foldPiece(ctx: Ctx, shape: FoldShape, x: number, y: number) {
  switch (shape) {
    case 'ring': disc(ctx, x, y, 2, DOUGH); P(ctx, x, y, DOUGH2); R(ctx, x - 2, y + 2, 5, 1, DOUGH2); break;
    case 'plin': R(ctx, x - 2, y - 1, 5, 3, DOUGH); P(ctx, x, y - 1, DOUGH2); P(ctx, x, y + 1, DOUGH2); break;
    case 'ear': ellipse(ctx, x, y, 3, 2, DOUGH); for (let i = -2; i <= 2; i++) P(ctx, x + i, y - 1 + (i % 2 ? 0 : -1), DOUGH2); break;
    case 'candy': R(ctx, x - 2, y - 1, 5, 3, DOUGH); P(ctx, x - 3, y - 1, DOUGH); P(ctx, x - 3, y + 1, DOUGH); P(ctx, x + 3, y - 1, DOUGH); P(ctx, x + 3, y + 1, DOUGH); break;
    case 'square': R(ctx, x - 3, y - 2, 6, 5, DOUGH); for (let i = 0; i < 6; i += 2) { P(ctx, x - 3 + i, y - 2, DOUGH2); P(ctx, x - 3 + i, y + 2, DOUGH2); } break;
    case 'triangle': for (let i = 0; i < 4; i++) R(ctx, x - i, y - 2 + i, i * 2 + 1, 1, DOUGH); R(ctx, x - 3, y + 1, 7, 1, DOUGH2); break;
    case 'half': for (let i = 0; i < 3; i++) R(ctx, x - 1 - i, y - 1 + i, 3 + i * 2, 1, DOUGH); R(ctx, x - 3, y + 2, 7, 1, DOUGH2); break;
  }
}

/** FOLD: nonna nakłada nadzienie i zawija pierożki, gotowe trafiają na tacę (tortellini, agnolotti, culurgiones…). */
const fold: Scene = {
  word: 'FOLD!', dur: 3.8, alt: 'A nonna fills and folds fresh pasta parcels on a wooden board',
  act: { verb: 'FOLD', hint: 'Fold one more', dur: 1.3 },
  draw(ctx, t, idle, env, act) {
    bgKitchen(ctx, 'bricks');
    const [shape, filling] = pick<[FoldShape, string]>(FOLD, env, ['ring', '#b8734a']);
    const u = act ? act.a : t;
    const spans = act ? [[0, 1.0]] : [[0.3, 1.3], [1.4, 2.4], [2.5, 3.3]];
    const { done, cur, p } = reps(u, spans, 1);
    // w intrze powstają 3 pierożki, każda akcja dokłada jeden
    const placed = (act ? 2 + act.n : 0) + done;
    // stolnica i taca posypana mąką
    R(ctx, 26, 40, 42, 4, '#c98a4a'); R(ctx, 26, 40, 42, 1, '#e0b07a');
    for (let i = 0; i < 6; i++) P(ctx, 30 + i * 6, 40, C.w);
    R(ctx, 74, 42, 50, 2, '#6b4a2a'); R(ctx, 74, 42, 50, 1, '#8a6a4a');
    const slot = (i: number): [number, number] => { const j = Math.min(i, 13); return [78 + (j % 7) * 7, 39 - Math.floor(j / 7) * 5]; };
    const shown = Math.min(placed, 14);
    for (let i = 0; i < shown; i++) { const [x, y] = slot(i); foldPiece(ctx, shape, x, y); }
    if (cur >= 0) {
      const wx = 46, wy = 39;
      if (p < 0.55) {
        // płat ciasta, nadzienie spada, potem płat składa się na pół
        const h = p < 0.25 ? 6 : Math.round(lerp(6, 3, seg(p, 0.25, 0.55)));
        R(ctx, wx - 5, wy - h, 11, h, DOUGH); R(ctx, wx - 5, wy - h, 11, 1, DOUGH2);
        const fy = p < 0.25 ? lerp(20, wy - 4, seg(p, 0, 0.25)) : wy - 2;
        if (p < 0.4) disc(ctx, wx, fy, 1, filling);
      } else if (p < 0.75) foldPiece(ctx, shape, wx, wy - 2);
      else { const k = seg(p, 0.75, 1), [sx, sy] = slot(placed); foldPiece(ctx, shape, lerp(wx, sx, k), lerp(wy - 2, sy, k) - Math.sin(k * Math.PI) * 8); }
    }
    const busy = cur >= 0 && p > 0.25 && p < 0.55, cheer = act ? act.a > 1.05 : t > 3.3;
    person(ctx, 24, 28 + hop(t, cheer), {
      hat: 'bun', hair: C.grey3, coat: '#7a3b5a', apron: C.w, pants: '#7a3b5a', belt: '#7a3b5a',
      arms: cheer ? 'up' : busy && Math.floor(t * 8) % 2 ? 'forward' : 'forwardLow',
    });
    if (!act && t < 0.3) for (let i = 0; i < 5; i++) P(ctx, 36 + i * 4, 36 - Math.round(rnd(i) * 4) - Math.round(t * 10), C.w);
    if (cheer) {
      const [px, py] = slot(Math.max(0, shown - 1));
      sparkle(ctx, px, py - 6, t); sparkle(ctx, 46, 30, t + 0.4, C.yellow);
      if (showLabel(t, idle)) label(ctx, this.word, 4, C.ink, C.w);
    }
  },
};

/* ---------- BAKE: łopata do pieca opalanego drewnem ---------- */
type BreadShape = 'boule' | 'focaccia' | 'flat' | 'sticks' | 'pan';
/** Kształt, kolor surowy, kolor upieczony, dodatek na wierzchu. Domyślnie bochenek. */
const BREAD: Record<string, [BreadShape, string, string, string | null]> = {
  'pane-di-altamura': ['boule', '#f0dcae', '#b8732e', null],
  'pane-di-matera': ['boule', '#f0dcae', '#a8652a', null],
  'focaccia-genovese': ['focaccia', '#f3dfa0', '#d9a040', '#f6d77e'],
  'focaccia-barese': ['focaccia', '#f3dfa0', '#d9a040', C.red],
  'focaccia-di-recco': ['focaccia', '#f7ecd0', '#e6c27a', C.w],
  sardenaira: ['focaccia', '#f3dfa0', '#d9a040', C.red2],
  'piadina-romagnola': ['flat', '#f7ecd0', '#ecd08a', C.brown],
  'torta-al-testo': ['flat', '#f7ecd0', '#e6c27a', C.brown],
  'pane-carasau': ['flat', '#f7ecd0', '#e0b866', null],
  schuttelbrot: ['flat', '#d9b98a', '#8f5d28', null],
  'grissini-torinesi': ['sticks', '#f3dfa0', '#d9a040', null],
  farinata: ['pan', '#f2d27a', '#d9771f', null],
};
function bread(ctx: Ctx, shape: BreadShape, x: number, y: number, col: string, top: string | null) {
  switch (shape) {
    case 'boule': ellipse(ctx, x, y - 3, 5, 3, col); R(ctx, x - 2, y - 5, 4, 1, mixHex(col, C.w, 0.4)); break;
    case 'focaccia': R(ctx, x - 6, y - 2, 12, 2, col); if (top) for (let i = -5; i < 6; i += 3) P(ctx, x + i, y - 2, top); break;
    case 'flat': R(ctx, x - 6, y - 1, 12, 1, col); if (top) for (let i = -4; i < 6; i += 4) P(ctx, x + i, y - 1, top); break;
    case 'sticks': for (let i = 0; i < 3; i++) R(ctx, x - 6 + i, y - 1 - i, 12, 1, i % 2 ? mixHex(col, C.k, 0.1) : col); break;
    case 'pan': R(ctx, x - 7, y - 1, 14, 1, '#b87333'); R(ctx, x - 6, y - 2, 12, 1, col); P(ctx, x - 7, y - 2, '#b87333'); P(ctx, x + 6, y - 2, '#b87333'); break;
  }
}

/** BAKE: piekarz wsuwa łopatą chleb do pieca, wyjmuje upieczony i odkłada na półkę (chleby, focacce, farinata…). */
const bake: Scene = {
  word: 'BAKE!', dur: 3.8, alt: 'A baker slides bread into a wood-fired oven and pulls it out golden',
  act: { verb: 'BAKE', hint: 'Bake one more', dur: 2.1 },
  draw(ctx, t, idle, env, act) {
    bgKitchen(ctx, 'bricks');
    const [shape, raw, baked, top] = pick<[BreadShape, string, string, string | null]>(BREAD, env, ['boule', '#f0dcae', '#b8732e', null]);
    const u = act ? act.a : t;
    // fazy: wsuwanie, pieczenie, wyjmowanie, odłożenie na półkę
    const T = act ? { in: [0, 0.4], bake: [0.4, 1.0], out: [1.0, 1.4], hop: [1.4, 1.8], cheer: 1.8 }
      : { in: [0.2, 1.0], bake: [1.0, 2.0], out: [2.0, 2.6], hop: [2.6, 3.1], cheer: 3.1 };
    const kin = seg(u, T.in[0], T.in[1]), kb = seg(u, T.bake[0], T.bake[1]), kout = seg(u, T.out[0], T.out[1]), khop = seg(u, T.hop[0], T.hop[1]);
    woodOven(ctx, t, kb > 0 && kb < 1 ? 1 : 0);
    R(ctx, 2, 24, 41, 2, C.brown2); R(ctx, 2, 13, 41, 2, C.brown2);
    const slot = (i: number): [number, number] => { const j = Math.min(i, 5); return [9 + (j % 3) * 13, j < 3 ? 24 : 13]; };
    const shelved = Math.min(6, (act ? act.n : 0) + (khop >= 1 ? 1 : 0));
    for (let i = 0; i < shelved; i++) { const [x, y] = slot(i); bread(ctx, shape, x, y, baked, top); }
    const cheer = u > T.cheer;
    const tip = kout > 0 ? lerp(98, 66, ease(kout)) : lerp(66, 98, ease(kin));
    const col = mixHex(raw, baked, kb);
    if (!cheer) {
      R(ctx, 54, 34, tip - 60, 1, C.brown);
      clipped(ctx, 0, 0, 93, H, () => {
        R(ctx, tip - 6, 34, 12, 1, '#c98a4a');
        if (khop === 0) bread(ctx, shape, tip, 34, col, kb > 0.5 ? top : null);
      });
    }
    if (khop > 0 && khop < 1) { const [sx, sy] = slot(shelved); bread(ctx, shape, lerp(66, sx, khop), lerp(34, sy, khop) - Math.sin(khop * Math.PI) * 10, baked, top); }
    if (kb > 0 && kb < 1) for (let i = 0; i < 3; i++) { const a = (t * 1.5 + i / 3) % 1; P(ctx, 96 + i * 3, 30 - a * 12, '#fff8e6aa'); }
    person(ctx, 44, 28 + hop(t, cheer), { hat: 'chef', apron: C.w, pants: C.ink, belt: C.gold2, arms: cheer ? 'up' : 'forward' });
    if (cheer) {
      const [px, py] = slot(Math.max(0, shelved - 1));
      sparkle(ctx, px + 6, py - 8, t); sparkle(ctx, px - 6, py - 5, t + 0.4, C.yellow);
      if (showLabel(t, idle)) label(ctx, this.word, 4, C.w);
    }
  },
};

/* ---------- CATCH: rybak w łódce zarzuca sieć ---------- */
type CatchKind = 'sardine' | 'cod' | 'mixed' | 'crab' | 'mussel' | 'clam' | 'mullet';
/** Co wpada do sieci. Domyślnie sardynki. */
const CATCH: Record<string, CatchKind> = {
  'sarde-in-saor': 'sardine', 'pasta-con-le-sarde': 'sardine', 'sarde-a-beccafico': 'sardine',
  'baccala-alla-vicentina': 'cod', 'stoccafisso-anconetana': 'cod',
  cacciucco: 'mixed', brodetto: 'mixed', 'brodetto-alla-termolese': 'mixed', 'cappon-magro': 'mixed',
  moeche: 'crab', 'riso-patate-e-cozze': 'mussel', 'fregola-con-arselle': 'clam', 'bottarga-di-cabras': 'mullet',
};
/** Ryba z nosem po lewej: (x, y) to lewy górny róg, wysokość 3 px, ogon za długością. */
function fish(ctx: Ctx, x: number, y: number, len: number, body: string, belly: string, flap: boolean) {
  R(ctx, x + 1, y, len - 2, 1, body); R(ctx, x, y + 1, len, 1, body); R(ctx, x + 1, y + 2, len - 2, 1, belly);
  P(ctx, x + 1, y + 1, C.k);
  if (flap) R(ctx, x + len, y, 1, 3, body); else { P(ctx, x + len, y - 1, body); P(ctx, x + len, y + 3, body); P(ctx, x + len, y + 1, body); }
}
/** Jedna sztuka połowu; `i` urozmaica mieszany połów, `flap` porusza ogonem. */
function catchItem(ctx: Ctx, kind: CatchKind, x: number, y: number, i: number, flap = false) {
  switch (kind) {
    case 'sardine': fish(ctx, x, y, 5, '#5f87a8', '#dfe9ee', flap); break;
    case 'cod': fish(ctx, x, y, 9, '#8a8a6e', '#e8e2c8', flap); break;
    case 'mullet': fish(ctx, x, y, 7, '#7d8d96', '#e8eef0', flap); break;
    case 'mixed': {
      const v = i % 3;
      if (v === 0) fish(ctx, x, y, 5, '#d9573a', '#f3c9a8', flap);
      else if (v === 1) fish(ctx, x, y, 6, '#5f87a8', '#dfe9ee', flap);
      else { R(ctx, x + 1, y, 4, 1, C.orange); R(ctx, x, y + 1, 2, 2, C.orange); P(ctx, x + 5, y - 1, C.orange); P(ctx, x + 4, y + 1, '#f6b27a'); }
      break;
    }
    case 'crab':
      R(ctx, x, y, 4, 2, '#5d7a3a'); P(ctx, x + 1, y - 1, C.k); P(ctx, x + 2, y - 1, C.k);
      P(ctx, x - 1, flap ? y - 1 : y, '#7d9a4a'); P(ctx, x + 4, flap ? y : y - 1, '#7d9a4a');
      P(ctx, x - 1, y + 2, '#5d7a3a'); P(ctx, x + 4, y + 2, '#5d7a3a'); break;
    case 'mussel': R(ctx, x, y + 1, 4, 2, '#232a3a'); R(ctx, x + 1, y, 2, 1, '#232a3a'); P(ctx, x + 1, y + 1, '#4a5a7a'); break;
    case 'clam': R(ctx, x, y + 1, 4, 2, '#e8dcc0'); R(ctx, x + 1, y, 2, 1, '#e8dcc0'); P(ctx, x + 1, y + 2, '#b8a888'); P(ctx, x + 3, y + 1, '#b8a888'); break;
  }
}
/** Morze z cyplem i domami albo laguna z dzwonnicą na horyzoncie i palami (bricole). */
function bgSea(ctx: Ctx, t: number, lagoon: boolean) {
  R(ctx, 0, 0, W, H, lagoon ? '#f6dcb0' : '#bfe6f5'); R(ctx, 0, 0, W, 9, lagoon ? '#f2c890' : '#a6dcf2');
  const cx = ((t * 1.5) % (W + 40)) - 20;
  R(ctx, cx, 6, 12, 2, C.w);
  if (lagoon) {
    const s = '#c9a98a';
    R(ctx, 66, 25, 56, 5, s); R(ctx, 92, 11, 3, 14, s); R(ctx, 91, 10, 5, 1, s); P(ctx, 93, 8, s); P(ctx, 93, 9, s);
    ellipse(ctx, 78, 25, 4, 3, s); ellipse(ctx, 108, 25, 5, 3, s); P(ctx, 108, 21, s);
  } else {
    disc(ctx, 24, 10, 5, C.yellow);
    for (let x = 84; x < W; x++) { const top = Math.round(30 - Math.min(14, (x - 84) * 0.6) + Math.sin(x / 5)); R(ctx, x, top, 1, 30 - top, x % 7 < 4 ? '#8aa04a' : '#7d9a3a'); }
    for (const [hx, hy, c] of [[100, 19, C.orange], [107, 18, C.yellow], [114, 20, C.pink], [120, 17, C.cream]] as [number, number, string][]) {
      R(ctx, hx, hy, 5, 5, c); R(ctx, hx, hy - 1, 5, 1, C.brick); P(ctx, hx + 2, hy + 3, C.brown2);
    }
  }
  const sea = lagoon ? '#5c9a96' : '#2f8fb0', foam = lagoon ? '#8cc0b4' : '#7cc3d8';
  R(ctx, 0, 30, W, H - 30, sea); R(ctx, 0, 30, W, 1, foam);
  for (let i = 0; i < 16; i++) {
    const y = 33 + ((i * 7) % 29), dir = i % 2 ? 1 : -1;
    R(ctx, (((i * 23 + Math.floor(t * 3) * dir) % W) + W) % W, y, 3, 1, foam);
  }
  if (lagoon) for (const [px, lean] of [[112, 0], [115, 1], [118, 0]]) { R(ctx, px, 24, 2, 14, C.brown2); P(ctx, px + lean, 23, C.brown2); }
}

/** CATCH: rybak w łódce zarzuca sieć i wysypuje połów do skrzynki; co trzecia akcja wyciąga coś dziwnego (sarde in saor, brodetto, baccalà…). */
const catchScene: Scene = {
  word: 'CATCH!', dur: 3.8, alt: 'A fisherman in a small boat casts a net and hauls up the catch',
  act: { verb: 'CAST', hint: 'Cast the net again', dur: 2.1 },
  draw(ctx, t, idle, env, act) {
    const lagoon = env.region === '05';
    bgSea(ctx, t, lagoon);
    const kind = pick(CATCH, env, 'sardine');
    const u = act ? act.a : t;
    const T = act ? { th: [0, 0.35], so: [0.35, 0.8], pu: [0.8, 1.3], sw: [1.3, 1.8], ch: 1.8 }
      : { th: [0.2, 0.8], so: [0.8, 1.6], pu: [1.6, 2.4], sw: [2.4, 3.0], ch: 3.0 };
    const kth = seg(u, T.th[0], T.th[1]), kso = seg(u, T.so[0], T.so[1]), kpu = seg(u, T.pu[0], T.pu[1]), ksw = seg(u, T.sw[0], T.sw[1]);
    // co trzecia akcja: but albo ośmiornica, które wracają do wody
    const weird = act && act.n % 3 === 0 ? (act.n % 6 === 3 ? 'boot' : 'octopus') : null;
    const big = kind === 'cod' || kind === 'mullet', per = big ? 1 : 2;
    let count = act || ksw >= 1 ? per + 1 : 0;
    if (act) { for (let i = 1; i < act.n; i++) if (i % 3) count += per; if (!weird && ksw >= 1) count += per; }
    const by = 38 + (Math.sin(t * 3) > 0.3 ? 1 : 0);
    // łódka: kadłub, burta, dziób
    for (let i = 0; i < 6; i++) R(ctx, 10 + i, by + i, 46 - 2 * i, 1, i === 1 ? C.red : C.blue2);
    R(ctx, 8, by - 1, 50, 1, C.brown); P(ctx, 57, by - 2, C.brown); P(ctx, 58, by - 3, C.brown);
    R(ctx, 8, by + 4, 50, 1, lagoon ? '#8cc0b4' : '#7cc3d8');
    // skrzynka z połowem
    const slot = (i: number): [number, number] => {
      if (big) { const j = Math.min(i, 5); return [14 + (j % 2), by - 7 - j * 2]; }
      const j = Math.min(i, 11), row = Math.floor(j / 2);
      return [14 + (j % 2) * 6 + (row % 2), by - 7 - row * 2];
    };
    for (let i = 0; i < Math.min(count, big ? 6 : 12); i++) { const [x, y] = slot(i); catchItem(ctx, kind, x, y, i); }
    R(ctx, 13, by - 4, 15, 4, C.brown); R(ctx, 13, by - 4, 15, 1, '#b07a3a'); R(ctx, 20, by - 4, 1, 4, C.brown2);
    const busy = kth > 0 && ksw < 1, pulling = kpu > 0 && ksw === 0;
    const cheer = u > T.ch;
    const arms = cheer ? (weird ? 'down' : 'up') : pulling ? (Math.floor(t * 6) % 2 ? 'up' : 'forward') : busy ? 'forward' : 'down';
    const px = 30, py = by - 17 + hop(t, cheer && !weird);
    person(ctx, px, py, { hat: 'beret', hatColor: C.red, coat: '#e9e2d0', apron: C.blue, belt: C.blue2, pants: C.ink, mustache: true, arms });
    const hand: [number, number] = arms === 'up' ? [px + 7, py + 1] : [px + 10, py + 6];
    // sieć: w locie, w wodzie, wyciągana z połowem, przenoszona nad skrzynkę
    const rope = (x: number, y: number) => { for (let i = 1; i < 12; i++) P(ctx, lerp(hand[0], x, i / 12), lerp(hand[1], y, i / 12) + Math.sin((i / 12) * Math.PI) * 3, C.cream); };
    const mesh = (cx: number, cy: number, w: number, h: number) => {
      for (let y = 0; y < h; y++) { const rw = Math.max(1, w - Math.floor(y / 2)); for (let x = 0; x < rw; x++) if ((x + y) % 2 === 0) P(ctx, cx - Math.floor(rw / 2) + x, cy + y, '#efe9d8'); }
    };
    const NX = 92;
    if (kth === 0 || ksw >= 1) mesh(48, by - 3, 6, 2);
    else if (kth < 1) {
      const nx = lerp(hand[0], NX, kth), ny = lerp(hand[1], by + 1, kth) - Math.sin(kth * Math.PI) * 18;
      mesh(nx, ny, Math.round(lerp(3, 11, kth)), 3); rope(nx, ny);
    } else if (kpu === 0) {
      // sieć w wodzie: korki, kręgi na wodzie, cienie ryb płyną do sieci
      for (let i = -2; i <= 2; i++) P(ctx, NX + i * 3, by + (Math.floor(t * 4 + i) % 2), i % 2 ? C.red : C.w);
      const r = Math.round(4 + kso * 10);
      R(ctx, NX - r, by + 2, 2, 1, '#cfeef5'); R(ctx, NX + r - 1, by + 2, 2, 1, '#cfeef5');
      for (let j = 0; j < 4; j++) {
        const sx = NX + (j % 2 ? 1 : -1) * (24 - j * 3), k = ease(kso);
        R(ctx, lerp(sx, NX - 2 + j, k), by + 6 + (j % 3) * 3, 3, 1, lagoon ? '#3f7a76' : C.blue2);
      }
      rope(NX, by + 1);
    } else {
      const bx = ksw > 0 ? lerp(NX, 20, ease(ksw)) : NX;
      const byy = ksw > 0 ? 14 - Math.sin(ksw * Math.PI) * 4 : lerp(by + 1, 14, ease(kpu));
      const flap = Math.floor(t * 8) % 2 === 0;
      if (weird && ksw > 0) {
        // dziwny połów wypada z sieci i z pluskiem wraca do morza
        const fy = lerp(byy + 3, by + 2, ksw * ksw);
        if (ksw < 0.95) drawWeird(ctx, weird, NX - 2, fy, flap);
        else for (let i = 0; i < 5; i++) P(ctx, NX - 4 + i * 2, by - 1 - (i % 2) * 2, '#cfeef5');
        mesh(NX, 14, 9, 6); rope(NX, 14);
      } else {
        if (weird) drawWeird(ctx, weird, bx - 2, byy + 2, flap);
        else for (let j = 0; j < (big ? 1 : 3); j++) catchItem(ctx, kind, bx - (big ? 4 : 3) + (j % 2) * 2, byy + 1 + j * 2, j, flap !== (j % 2 === 0));
        mesh(bx, byy, 11, 8); rope(bx, byy);
        if (kpu < 1) for (let i = 0; i < 3; i++) P(ctx, bx - 3 + i * 3, byy + 9 + ((Math.floor(t * 12) + i) % 4) * 2, '#cfeef5');
      }
    }
    if (cheer) {
      if (weird) { if (showLabel(t, idle)) label(ctx, 'OOPS!', 4, C.ink, C.w); }
      else {
        const [sx, sy] = slot(Math.max(0, Math.min(count, big ? 6 : 12) - 1));
        sparkle(ctx, sx + 3, sy - 4, t); sparkle(ctx, 40, by - 22, t + 0.4, C.yellow);
        if (showLabel(t, idle)) label(ctx, this.word, 4, C.ink, C.w);
      }
    }
  },
};
function drawWeird(ctx: Ctx, w: 'boot' | 'octopus', x: number, y: number, flap: boolean) {
  if (w === 'boot') { R(ctx, x, y, 3, 5, '#4a3a2a'); R(ctx, x, y + 4, 6, 2, '#4a3a2a'); R(ctx, x, y, 3, 1, '#6b5a44'); P(ctx, x + 5, y + 6, '#5c9a96'); }
  else {
    disc(ctx, x + 2, y + 1, 2, '#c9567a'); P(ctx, x + 1, y + 1, C.k); P(ctx, x + 3, y + 1, C.k);
    for (let i = 0; i < 4; i++) R(ctx, x + i + (flap && i % 2 ? 1 : 0), y + 3, 1, 3 - (i % 2), '#c9567a');
  }
}

/* ---------- PICK: zbiór na polu ---------- */
type Crop = 'pepper' | 'onion' | 'tomato' | 'radicchio' | 'saffron' | 'round' | 'pod' | 'citrus' | 'artichoke' | 'root';
/** Rodzaj uprawy, kolor plonu, dodatek (szypułka, liście, nakrapianie). Domyślnie papryka. */
const CROPS: Record<string, [Crop, string, string]> = {
  'peperoni-cruschi': ['pepper', '#c8321e', C.green2],
  'cipolla-tropea': ['onion', '#8f2a5a', C.green],
  'pomodoro-san-marzano': ['tomato', '#d9351f', C.green2],
  'radicchio-di-treviso': ['radicchio', '#8f1d3a', C.w],
  'zafferano-dell-aquila': ['saffron', '#8a5ac0', C.red],
  'melanzana-rossa-di-rotonda': ['round', '#d8562a', C.green2],
  'fagioli-di-sarconi': ['pod', '#e3d58a', '#8f2316'],
  'lenticchie-castelluccio': ['pod', '#c9b27a', '#6b4f34'],
  'fagiolina-del-trasimeno': ['pod', '#c4d67e', C.green2],
  'fave-e-cicorie': ['pod', '#7fb043', C.green2],
  bergamotto: ['citrus', '#d6d24a', C.green2],
  'carciofi-alla-giudia': ['artichoke', '#7f9a5a', '#7a3b5a'],
  'liquirizia-di-calabria': ['root', '#7a4a22', C.green],
};
/** Plon do kosza i w locie: (x, y) to lewy górny róg, ok. 4×5 px. */
function produce(ctx: Ctx, crop: Crop, x: number, y: number, col: string, acc: string) {
  switch (crop) {
    case 'pepper': P(ctx, x + 1, y, acc); R(ctx, x, y + 1, 2, 3, col); P(ctx, x + 1, y + 4, col); P(ctx, x, y + 1, '#e86a4a'); break;
    case 'tomato': P(ctx, x + 1, y, acc); R(ctx, x, y + 1, 3, 3, col); P(ctx, x + 1, y + 4, col); P(ctx, x, y + 1, '#f08a6a'); break;
    case 'round': R(ctx, x, y, 3, 1, acc); disc(ctx, x + 1, y + 2, 1, col); R(ctx, x, y + 1, 3, 3, col); P(ctx, x, y + 1, '#f0906a'); break;
    case 'onion': R(ctx, x + 1, y, 1, 2, acc); R(ctx, x, y + 2, 3, 2, col); P(ctx, x + 1, y + 4, '#e6d3b0'); P(ctx, x, y + 2, '#b85a8a'); break;
    case 'radicchio': R(ctx, x, y, 3, 5, col); R(ctx, x + 1, y + 1, 1, 4, acc); break;
    case 'saffron': R(ctx, x, y, 3, 2, col); P(ctx, x + 1, y, acc); R(ctx, x + 1, y + 2, 1, 2, C.green); break;
    case 'pod': R(ctx, x, y + 1, 4, 1, col); R(ctx, x + 1, y + 2, 4, 1, col); P(ctx, x + 2, y + 1, acc); P(ctx, x + 4, y + 2, acc); break;
    case 'citrus': P(ctx, x + 2, y, acc); R(ctx, x, y + 1, 3, 3, col); P(ctx, x, y + 1, '#f0ee9a'); break;
    case 'artichoke': R(ctx, x, y + 1, 3, 3, col); P(ctx, x + 1, y, col); P(ctx, x, y + 1, acc); P(ctx, x + 2, y + 2, acc); P(ctx, x + 1, y + 4, C.green2); break;
    case 'root': R(ctx, x + 1, y, 1, 2, acc); R(ctx, x + 1, y + 2, 1, 4, col); P(ctx, x, y + 3, col); P(ctx, x + 2, y + 5, col); break;
  }
}
const GROUND_CROPS: Crop[] = ['onion', 'radicchio', 'saffron', 'root'];
/** Krzak, tyczka, drzewo albo kępa przy ziemi w punkcie x; `ripe` = plon do zerwania jest na miejscu, `lift` podnosi go z ziemi. */
function cropPlant(ctx: Ctx, crop: Crop, x: number, gy: number, col: string, acc: string, ripe: boolean, lift = 0): [number, number] {
  let spot: [number, number];
  if (crop === 'citrus') {
    R(ctx, x, gy - 20, 2, 20, C.brown2); ellipse(ctx, x + 1, gy - 24, 10, 6, C.green2); ellipse(ctx, x - 1, gy - 26, 6, 3, C.green);
    for (const [ox, oy] of [[-6, -22], [5, -21], [1, -28]]) produce(ctx, crop, x + ox, gy + oy, col, acc);
    spot = [x - 2, gy - 25];
  } else if (GROUND_CROPS.includes(crop)) {
    const leaf = crop === 'radicchio' ? col : C.green;
    for (const ox of [-3, -1, 1, 3]) R(ctx, x + ox, gy - 5 - (ox % 2 ? 1 : 0), 1, 5, leaf);
    if (crop === 'saffron') for (const ox of [-5, 5]) produce(ctx, crop, x + ox, gy - 5, col, acc);
    R(ctx, x - 5, gy - 1, 11, 2, '#8a6a3a');
    spot = [x - 1, gy - 4 - Math.round(lift * 4)];
  } else if (crop === 'artichoke') {
    R(ctx, x, gy - 14, 1, 14, C.green2);
    for (const [ox, oy, w] of [[-5, -4, 5], [1, -6, 5], [-4, -9, 4]]) R(ctx, x + ox, gy + oy, w, 1, '#9fb08a');
    spot = [x - 1, gy - 19];
  } else {
    // krzak na tyczce: papryka, pomidory, strąki
    R(ctx, x, gy - 20, 1, 20, C.brown);
    for (const [ox, oy, rx] of [[0, -16, 3], [-2, -11, 4], [2, -6, 4]]) ellipse(ctx, x + ox, gy + oy, rx, 2, C.green2);
    for (const [ox, oy] of [[3, -13], [-5, -8]]) produce(ctx, crop, x + ox, gy + oy, col, acc);
    spot = [x - 2, gy - 17];
  }
  if (ripe) produce(ctx, crop, spot[0], spot[1], col, acc);
  return spot;
}

/** PICK: rolnik zrywa plony z trzech roślin i rzuca je do kosza (peperoni cruschi, cipolla di Tropea, San Marzano…). */
const pickScene: Scene = {
  word: 'PICK!', dur: 3.7, alt: 'A farmer picks ripe produce and tosses it into a basket',
  act: { verb: 'PICK', hint: 'Pick one more', dur: 1.4 },
  draw(ctx, t, idle, env, act) {
    (env.bg ?? bgSouth)(ctx, t);
    const [crop, col, acc] = pick<[Crop, string, string]>(CROPS, env, ['pepper', '#c8321e', C.green2]);
    const gy = 52, PL = [56, 80, 104];
    // grządka pod roślinami, żeby pole było polem także na bruku czy kafelkach tła
    R(ctx, 42, gy - 1, 76, 4, '#8a6a3a'); R(ctx, 42, gy - 1, 76, 1, '#a8844a');
    for (let x = 45; x < 116; x += 6) P(ctx, x, gy + 1, '#6b4f2a');
    const u = act ? act.a : t;
    const spans = act ? [[0, 1.1]] : [[0.2, 1.2], [1.3, 2.3], [2.4, 3.3]];
    const { done, cur, p } = reps(u, spans, 1);
    // która roślina: w intrze po kolei, w akcji następna po ostatniej
    const plantOf = (j: number) => (act ? (act.n + 2) % 3 : j);
    const prevX = (j: number) => (act ? PL[(act.n + 1) % 3] - 12 : j === 0 ? 30 : PL[j - 1] - 12);
    const inBasket = (act ? 3 + act.n - 1 : 0) + done;
    // kosz
    const slot = (i: number): [number, number] => { const j = Math.min(i, 11); return [15 + (j % 4) * 4 + (Math.floor(j / 4) % 2), gy - 9 - Math.floor(j / 4) * 3]; };
    const shown = Math.min(inBasket, 12);
    for (let i = 0; i < shown; i++) { const [x, y] = slot(i); produce(ctx, crop, x, y, col, acc); }
    R(ctx, 12, gy - 6, 20, 6, '#b8863a'); R(ctx, 12, gy - 6, 20, 1, '#d9a85a');
    for (let x = 13; x < 32; x += 3) R(ctx, x, gy - 5, 1, 5, '#8f5d28');
    const tree = crop === 'citrus', ground = GROUND_CROPS.includes(crop);
    // rośliny; zrywany plon znika z rośliny od chwyceniu do końca rzutu
    let spots: [number, number][] = [];
    PL.forEach((x, i) => {
      const picking = cur >= 0 && plantOf(cur) === i && p >= 0.35;
      spots[i] = cropPlant(ctx, crop, x, gy, col, acc, !picking, 0);
    });
    let fx = 0, walking = false, arms: 'down' | 'forward' | 'forwardLow' | 'up' = 'down';
    if (cur >= 0) {
      const pi = plantOf(cur), tx = PL[pi] - 12;
      const kw = seg(p, 0, 0.35);
      fx = lerp(prevX(cur), tx, ease(kw)); walking = kw > 0 && kw < 1;
      arms = tree ? 'up' : ground ? 'forwardLow' : 'forward';
      const [sx, sy] = spots[pi];
      if (p >= 0.35 && p < 0.55) {
        // chwyt: plon z ziemi wychodzi w górę, z krzaka drga
        const k = seg(p, 0.35, 0.55);
        produce(ctx, crop, sx + (ground ? 0 : Math.round(Math.sin(k * 20))), sy - (ground ? Math.round(k * 5) : 0), col, acc);
        if (ground) for (let i = 0; i < 3; i++) P(ctx, sx - 2 + i * 3, gy - 2 - Math.round(k * 3) - (i % 2), '#8a6a3a');
      } else if (p >= 0.55) {
        const k = seg(p, 0.55, 1), [bx, bY] = slot(inBasket);
        produce(ctx, crop, lerp(sx, bx, k), lerp(sy - (ground ? 5 : 0), bY, k) - Math.sin(k * Math.PI) * 14, col, acc);
        arms = k < 0.3 ? 'up' : 'down';
      }
    } else {
      // po intrze i po akcji rolnik stoi przy ostatniej roślinie
      fx = act ? PL[(act.n + 2) % 3] - 12 : u < 0.2 ? 30 : PL[2] - 12;
    }
    const cheer = act ? act.a > 1.1 : t > 3.3;
    person(ctx, fx, gy - 16 + hop(t, cheer), {
      hat: 'cap', coat: '#c9d6a0', apron: '#8f5d28', belt: C.brown2, pants: C.blue2, mustache: true,
      arms: cheer ? 'up' : arms, frame: walking ? ((Math.floor(t * 6) % 2) as 0 | 1) : 0,
    });
    if (cheer) {
      const [bx, bY] = slot(Math.max(0, shown - 1));
      sparkle(ctx, bx + 1, bY - 4, t); sparkle(ctx, 22, gy - 16, t + 0.4, C.yellow);
      if (showLabel(t, idle)) label(ctx, this.word, 4, C.w);
    }
  },
};

/* ---------- STRETCH: pasta filata w kadzi z gorącą wodą ---------- */
type CurdShape = 'ball' | 'knot' | 'pear';
/** Kształt sera, kolor, cień. Domyślnie mozzarella. */
const CURD: Record<string, [CurdShape, string, string]> = {
  'mozzarella-di-bufala': ['ball', '#fbfaf3', '#ddd8c6'],
  burrata: ['knot', '#fbfaf3', '#ddd8c6'],
  'caciocavallo-agnone': ['pear', '#f2d68c', '#d9b45a'],
  'caciocavallo-podolico': ['pear', '#e6bf6a', '#c4953a'],
  'caciocavallo-silano': ['pear', '#f0d27e', '#d4aa4e'],
};
function curdPiece(ctx: Ctx, shape: CurdShape, x: number, y: number, col: string, shade: string) {
  // (x, y) to środek kuli
  if (shape === 'pear') {
    disc(ctx, x, y + 1, 3, col); R(ctx, x - 1, y - 4, 3, 3, col); P(ctx, x, y - 5, shade); R(ctx, x - 3, y + 3, 7, 1, shade);
  } else {
    disc(ctx, x, y, 3, col); R(ctx, x - 2, y + 3, 5, 1, shade); P(ctx, x - 1, y - 2, C.w);
    if (shape === 'knot') { R(ctx, x - 1, y - 4, 3, 1, col); P(ctx, x, y - 5, shade); }
  }
}

/** STRETCH: serowar ciągnie masę serową z gorącej wody, formuje kulę i wrzuca ją do zimnej wody albo wiesza na drążku (mozzarella, burrata, caciocavallo). */
const stretch: Scene = {
  word: 'STRETCH!', dur: 3.9, alt: 'A cheesemaker stretches hot curd from a steaming vat and shapes it into a ball',
  act: { verb: 'STRETCH', hint: 'Stretch and shape one more', dur: 1.9 },
  draw(ctx, t, idle, env, act) {
    bgKitchen(ctx, 'bricks');
    const [shape, col, shade] = pick<[CurdShape, string, string]>(CURD, env, ['ball', '#fbfaf3', '#ddd8c6']);
    const u = act ? act.a : t;
    const T = act ? { dip: [0, 0.15], s: [[0.15, 0.6]], sh: [0.6, 0.9], to: [0.9, 1.3], sp: [1.3, 1.5], ch: 1.5 }
      : { dip: [0.1, 0.4], s: [[0.4, 1.1], [1.4, 2.1]], sh: [2.1, 2.5], to: [2.5, 3.0], sp: [3.0, 3.25], ch: 3.25 };
    const ksh = seg(u, T.sh[0], T.sh[1]), kto = seg(u, T.to[0], T.to[1]), ksp = seg(u, T.sp[0], T.sp[1]);
    const hung = shape === 'pear';
    const count = 2 + (act || kto >= 1 ? 1 : 0) + (act ? act.n - 1 + (kto >= 1 ? 1 : 0) : 0);
    const SURF = 33, CX = 44;
    // drążek z serami albo misa z zimną wodą
    const slot = (i: number): [number, number] => {
      const j = Math.min(i, hung ? 5 : 9);
      return hung ? [75 + j * 8, 20] : [80 + (j % 5) * 7 + (Math.floor(j / 5) % 2 ? 3 : 0), Math.floor(j / 5) % 2 ? 36 : 39];
    };
    const shown = Math.min(count, hung ? 6 : 10);
    if (hung) {
      R(ctx, 116, 8, 2, 36, C.ink); R(ctx, 70, 10, 48, 2, C.ink);
      for (let i = 0; i < shown; i++) {
        const [x, y] = slot(i), sway = i === shown - 1 && ksp > 0 && ksp < 1 ? Math.round(Math.sin(ksp * 12)) : 0;
        R(ctx, x, 12, 1, 3, C.cream); curdPiece(ctx, shape, x + sway, y, col, shade);
      }
    } else {
      R(ctx, 74, 34, 44, 10, '#c9d6da'); R(ctx, 75, 35, 42, 6, '#9fd3e6'); R(ctx, 74, 34, 44, 1, '#e6eef0');
      for (let i = 0; i < shown; i++) { const [x, y] = slot(i); clipped(ctx, 0, 0, W, 41, () => curdPiece(ctx, shape, x, y, col, shade)); }
      R(ctx, 74, 41, 44, 3, '#c9d6da');
      for (let x = 78; x < 116; x += 9) P(ctx, x + (Math.floor(t * 2) % 3), 37, '#cfeef5');
    }
    // serowar za kadzią; ręce rysujemy osobno, żeby szły za masą serową
    const cheer = u > T.ch;
    const py = 18 + hop(t, cheer);
    person(ctx, 30, py, { hat: 'cap', coat: C.w, apron: '#dfe7ea', belt: C.blue, pants: C.ink, mustache: true, arms: cheer ? 'up' : 'down' });
    // pozycja grudy w rękach
    let hy = 26, strandW = 0, stretching = false;
    if (seg(u, T.dip[0], T.dip[1]) < 1) hy = lerp(26, SURF - 2, seg(u, T.dip[0], T.dip[1]));
    else {
      hy = SURF - 2;
      for (const [a0, a1] of T.s) {
        const k = seg(u, a0, a1);
        if (k > 0 && k < 1) { stretching = true; const up = k < 0.7 ? ease(k / 0.7) : 1 - ease((k - 0.7) / 0.3) * 0.6; hy = lerp(SURF - 2, 10, up); strandW = Math.max(1, Math.round(lerp(5, 1, up))); }
        else if (k >= 1) hy = lerp(SURF - 2, 10, 0.4);
      }
      if (ksh > 0) hy = 20;
    }
    if (kto === 0 && !cheer) {
      if (stretching) {
        for (let y = hy + 2; y < SURF; y++) {
          const wob = Math.round(Math.sin(y / 3 + t * 9) * (strandW > 2 ? 0 : 1));
          R(ctx, CX - Math.floor(strandW / 2) + wob, y, strandW, 1, col);
        }
      }
      if (ksh > 0) curdPiece(ctx, ksh > 0.6 ? shape : 'ball', CX, hy, col, shade);
      else ellipse(ctx, CX, hy, 3, 2, col);
      // ręce: od ramienia do grudy
      for (let i = 0; i <= 6; i++) R(ctx, lerp(37, CX - 4, i / 6), lerp(py + 6, hy, i / 6), 1, 1, C.w);
      P(ctx, CX - 4, hy, C.skin); P(ctx, CX + 4, hy, C.skin);
    } else if (kto > 0 && kto < 1) {
      const [sx, sy] = slot(count - 1);
      curdPiece(ctx, shape, lerp(CX, sx, kto), lerp(20, sy, kto) - Math.sin(kto * Math.PI) * 14, col, shade);
    }
    // kadź z gorącą wodą (zasłania nogi) i para
    R(ctx, 26, SURF, 30, 13, C.brown); R(ctx, 26, SURF + 3, 30, 1, C.grey2); R(ctx, 26, SURF + 9, 30, 1, C.grey2);
    for (let x = 30; x < 56; x += 6) R(ctx, x, SURF + 1, 1, 12, C.brown2);
    R(ctx, 27, SURF, 28, 1, '#e9f1f0');
    for (let i = 0; i < 5; i++) { const a = (t * 0.7 + i / 5) % 1; P(ctx, 29 + i * 6 + Math.round(Math.sin(a * 6 + i) * 1.5), SURF - 2 - a * 14, '#ffffffaa'); }
    if (!hung && ksp > 0 && ksp < 1) {
      const [sx] = slot(count - 1);
      for (let i = 0; i < 6; i++) P(ctx, sx - 5 + i * 2, 33 - Math.sin(ksp * Math.PI) * (3 + (i % 3) * 2), '#cfeef5');
    }
    if (cheer) {
      const [sx, sy] = slot(shown - 1);
      sparkle(ctx, sx + 5, sy - 7, t); sparkle(ctx, CX, 14, t + 0.4, C.yellow);
      if (showLabel(t, idle)) label(ctx, this.word, 2, C.ink, C.w);
    }
  },
};

/* ---------- STIR: garnek na kuchni ---------- */
type AddKind = 'threads' | 'cubes' | 'dots' | 'pour';
interface Pot { from: string; to: string; bits: string[]; add: [AddKind, string]; pot?: string; thick?: boolean }
/** Kolor zawartości na początku i na końcu, drobinki, co wpada do garnka, kolor garnka, czy bulgocze gęsto. Domyślnie risotto. */
const POTS: Record<string, Pot> = {
  'risotto-alla-milanese': { from: '#f3ead0', to: '#f2c230', bits: ['#fff3c4'], add: ['threads', '#c8321e'] },
  'risi-e-bisi': { from: '#f3ead0', to: '#ece6b4', bits: [C.green3, C.green], add: ['dots', C.green3] },
  ribollita: { from: '#b8905a', to: '#8f6a3a', bits: [C.green2, '#f3e3b8'], add: ['cubes', '#e8cf9f'], pot: '#a8452a', thick: true },
  jota: { from: '#c9a87a', to: '#a8865a', bits: ['#e6d3b0', '#d9cf8a'], add: ['dots', '#e6d3b0'] },
  'pappa-al-pomodoro': { from: '#e0703a', to: '#cf4a2a', bits: ['#f3e3b8', C.green], add: ['cubes', '#f3e3b8'], pot: '#a8452a', thick: true },
  'polenta-concia': { from: '#f6dc80', to: '#f2c94a', bits: ['#fff3c4'], add: ['cubes', C.w], thick: true },
  'fonduta-valdostana': { from: '#f3e0a0', to: '#f0cc60', bits: ['#fff3c4'], add: ['cubes', '#f6e7b0'], thick: true },
  'bagna-cauda': { from: '#c9a060', to: '#a8803e', bits: ['#f3ead0'], add: ['dots', '#f3ead0'], pot: '#a8452a' },
  'ragu-napoletano': { from: '#c8402a', to: '#8f2316', bits: ['#5e3a17'], add: ['pour', '#cf3b22'], thick: true },
  cassoeula: { from: '#a8834a', to: '#7a5a2a', bits: [C.green2, '#c9766a'], add: ['cubes', C.green3], thick: true },
  'carbonade-valdostana': { from: '#9a5232', to: '#6b2e1a', bits: ['#5e3a17'], add: ['pour', '#7a1a3a'], pot: '#3a3a3a', thick: true },
  'brasato-al-barolo': { from: '#9a5232', to: '#5e2418', bits: ['#5e3a17', C.orange], add: ['pour', '#7a1a3a'], pot: '#3a3a3a' },
  ossobuco: { from: '#c9884a', to: '#a8652a', bits: ['#efe0c0', C.orange], add: ['pour', '#f3e3b8'] },
  pezzata: { from: '#c9a87a', to: '#a8865a', bits: ['#8f5d28', C.green], add: ['pour', '#e8e2c8'], pot: '#3a3a3a' },
  crapiata: { from: '#c9a060', to: '#a8803e', bits: ['#e6d3b0', '#8f5d28', C.green2], add: ['dots', '#e6d3b0'], pot: '#a8452a' },
  caponata: { from: '#a8652a', to: '#8f4a2a', bits: ['#5b2a4a', '#efe0a8', C.red], add: ['cubes', '#5b2a4a'] },
};

/** STIR: kucharz miesza w garnku, coś do niego wpada i zmienia kolor (risotto, ribollita, polenta, ragù…). */
const stir: Scene = {
  word: 'STIR!', dur: 3.8, alt: 'A cook stirs a steaming pot on the stove with a long wooden spoon',
  act: { verb: 'STIR', hint: 'Add a ladle and stir again', dur: 1.6 },
  draw(ctx, t, idle, env, act) {
    bgKitchen(ctx, 'tiles');
    const pot = pick(POTS, env, POTS['risotto-alla-milanese']);
    const potC = pot.pot ?? '#b8733a', potHi = mixHex(potC, C.w, 0.3), potLo = mixHex(potC, C.k, 0.3);
    const cx = 58, top = 24, bottom = 40;
    // kuchnia: blat z palnikiem, płomienie pod garnkiem
    R(ctx, cx - 26, bottom, 52, 4, '#3a3a3a'); R(ctx, cx - 26, bottom, 52, 1, '#5a5a5a');
    for (let i = 0; i < 13; i++) { const h = 1 + Math.floor(rnd(i * 5 + Math.floor(t * FPS)) * 3); R(ctx, cx - 25 + i * 4, bottom - h, 2, h, i % 2 ? C.orange : '#5fa3e6'); }
    // garnek z chochlą bulionu obok
    R(ctx, 8, 36, 16, 8, C.grey2); R(ctx, 7, 35, 18, 2, C.grey3); ellipse(ctx, 16, 35, 7, 1, '#e8dcb0');
    R(ctx, cx - 20, top, 40, bottom - top, potC); R(ctx, cx - 20, top + 5, 40, 1, potHi); R(ctx, cx - 20, bottom - 2, 40, 2, potLo);
    R(ctx, cx - 18, top + 4, 1, bottom - top - 7, potHi);
    R(ctx, cx - 24, top + 4, 4, 2, potLo); R(ctx, cx + 20, top + 4, 4, 2, potLo);
    const stirring = act ? act.a > 0.3 && act.a < 1.4 : t > 0.9 && t < 3.1;
    const col = act ? pot.to : mixHex(pot.from, pot.to, seg(t, 1.0, 3.0));
    ellipse(ctx, cx, top, 20, 4, potLo); ellipse(ctx, cx, top, 18, 3, col);
    // drobinki krążą razem z łyżką
    const spin = stirring ? t * 5 : 0;
    for (let i = 0; i < 9; i++) { const a = spin + i * 0.7; R(ctx, cx + Math.round(Math.cos(a) * (4 + (i % 3) * 5)), top + Math.round(Math.sin(a) * 2), 2, 1, pot.bits[i % pot.bits.length]); }
    // bąbel, który pęka (gęste dania bulgoczą częściej)
    const bub = (t * (pot.thick ? 1.6 : 0.9)) % 1, bx = cx - 12 + Math.floor(rnd(Math.floor(t * (pot.thick ? 1.6 : 0.9))) * 24);
    if (bub < 0.4) R(ctx, bx, top, 2, 1, mixHex(col, C.w, 0.4)); else if (bub < 0.55) { P(ctx, bx - 1, top - 2, col); P(ctx, bx + 2, top - 2, col); P(ctx, bx, top - 4, col); P(ctx, bx + 1, top - 3, col); }
    // co wpada do garnka: w intrze dodatek dania, w akcji chochla bulionu
    const ka = act ? seg(act.a, 0, 0.5) : seg(t, 0.2, 1.0);
    const [kind, ac] = act ? (['pour', pot.add[0] === 'pour' ? pot.add[1] : '#e8dcb0'] as [AddKind, string]) : pot.add;
    if (ka > 0 && ka < 1) {
      if (kind === 'pour') {
        // chochla: od garnka z bulionem nad garnek, przechyla się i leje
        const lx = act || pot.add[0] !== 'pour' ? lerp(16, cx - 4, ease(seg(ka, 0, 0.5))) : cx - 4, ly = lerp(28, 12, Math.sin(seg(ka, 0, 0.5) * Math.PI / 2));
        R(ctx, lx - 8, ly - 4, 8, 1, C.grey3); disc(ctx, lx, ly, 2, C.grey3);
        if (ka > 0.5) for (let y = ly + 2; y < top; y++) P(ctx, lx + (y % 2), y, ac);
      } else {
        for (let i = 0; i < 6; i++) {
          const k = seg(ka, i * 0.08, 0.6 + i * 0.08), x = cx - 10 + ((i * 7) % 20), y = lerp(4, top - 1, k * k);
          if (k <= 0 || k >= 1) continue;
          if (kind === 'threads') { P(ctx, x, y, ac); P(ctx, x + 1, y + 1, ac); }
          else if (kind === 'cubes') R(ctx, x, y, 2, 2, ac);
          else P(ctx, x, y, ac);
        }
      }
    }
    // para: zwykła i duży kłąb po każdej chochli
    for (let i = 0; i < 4; i++) { const a = (t * 0.6 + i / 4) % 1; P(ctx, cx - 9 + i * 6 + Math.round(Math.sin(a * 6 + i)), top - 3 - a * 16, '#ffffffaa'); }
    const puff = act ? seg(act.a, 0.5, 1.3) : 0;
    if (puff > 0 && puff < 1) for (let i = 0; i < 3; i++) ellipse(ctx, cx - 6 + i * 6, top - 4 - puff * 14 - i * 2, 2 + Math.round(puff * 3), 1 + Math.round(puff * 2), mixHex('#ffffff', '#fbf4e4', puff));
    // kucharz z prawej, łyżka od dłoni do środka garnka
    const cheer = act ? act.a > 1.4 : t > 3.1;
    const px = 88, py = 28 + hop(t, cheer);
    person(ctx, px, py, { face: -1, hat: 'chef', apron: C.w, pants: C.ink, belt: C.red, hair: C.k, mustache: true, arms: cheer ? 'up' : 'forward' });
    if (!cheer) {
      const a = stirring ? t * 5 : 0.6, sx = cx + Math.round(Math.cos(a) * 11), sy = top + Math.round(Math.sin(a) * 2);
      for (let i = 0; i <= 10; i++) P(ctx, lerp(px - 1, sx, i / 10), lerp(py + 6, sy - 1, i / 10), C.brown);
    }
    if (cheer) {
      sparkle(ctx, cx - 14, top - 8, t); sparkle(ctx, cx + 12, top - 10, t + 0.4, C.yellow);
      if (showLabel(t, idle)) label(ctx, this.word, 4, C.ink, C.w);
    }
  },
};

/* ---------- GRILL: ruszt nad węglami ---------- */
type MeatKind = 'steak' | 'skewers' | 'rolls' | 'chops' | 'slab' | 'piglet' | 'bird';
/** Kształt i kolory: surowe, upieczone. Domyślnie bistecca. */
const MEATS: Record<string, [MeatKind, string, string]> = {
  'bistecca-fiorentina': ['steak', '#c9505a', '#7a3a22'],
  arrosticini: ['skewers', '#c9606a', '#8a4a2a'],
  bombette: ['rolls', '#d9909a', '#a8603a'],
  torcinelli: ['rolls', '#b8606a', '#7a3a22'],
  abbacchio: ['chops', '#d98a8a', '#a8603a'],
  pampanella: ['slab', '#c9505a', '#8f2316'],
  porceddu: ['piglet', '#f0b0a0', '#b8662a'],
  'palomba-alla-ghiotta': ['bird', '#b8706a', '#7a4422'],
};
/** Mięso na ruszcie; (x, y) to środek, `marks` dodaje paski z rusztu, `edge` rysuje je z boku (w trakcie obracania). */
function meat(ctx: Ctx, kind: MeatKind, x: number, y: number, col: string, marks: boolean, edge: boolean) {
  const dark = mixHex(col, C.k, 0.45), fat = '#f3e3c0';
  if (edge) { R(ctx, x - 9, y, 18, 1, dark); return; }
  const stripes = (x0: number, w: number, y0: number, h: number) => { if (marks) for (let i = 1; i < w; i += 3) for (let j = 0; j < h; j++) P(ctx, x0 + i + j, y0 + j, dark); };
  switch (kind) {
    case 'steak':
      ellipse(ctx, x, y, 9, 2, col); R(ctx, x - 9, y - 2, 18, 1, fat); R(ctx, x - 1, y - 2, 2, 5, '#f3ead0'); R(ctx, x - 5, y, 10, 1, '#f3ead0');
      stripes(x - 8, 16, y - 1, 3); break;
    case 'skewers': case 'rolls':
      for (let s = 0; s < 3; s++) {
        const sy = y - 2 + s * 2;
        R(ctx, x - 11, sy, 22, 1, C.brown);
        for (let k = 0; k < (kind === 'rolls' ? 4 : 6); k++) {
          const mx = x - 8 + k * (kind === 'rolls' ? 4 : 3);
          if (kind === 'rolls') { R(ctx, mx, sy - 1, 3, 3, col); if (marks) P(ctx, mx + 1, sy - 1, dark); }
          else { R(ctx, mx, sy - 1, 2, 2, k % 2 ? col : mixHex(col, fat, 0.5)); if (marks) P(ctx, mx, sy - 1, dark); }
        }
      }
      break;
    case 'chops':
      for (let k = 0; k < 3; k++) { const cx = x - 7 + k * 7; ellipse(ctx, cx, y, 3, 2, col); R(ctx, cx + 3, y - 1, 3, 1, '#f3ead0'); stripes(cx - 3, 6, y - 1, 2); }
      break;
    case 'slab':
      R(ctx, x - 8, y - 2, 16, 5, col); for (let i = 0; i < 8; i++) P(ctx, x - 7 + ((i * 5) % 15), y - 2 + (i % 4), C.red);
      stripes(x - 8, 16, y - 2, 4); break;
    case 'piglet':
      ellipse(ctx, x, y, 9, 3, col); ellipse(ctx, x - 9, y - 1, 3, 2, col); P(ctx, x - 12, y - 1, dark); P(ctx, x - 8, y - 4, col); P(ctx, x + 9, y - 2, dark);
      R(ctx, x - 6, y + 3, 1, 1, dark); R(ctx, x + 5, y + 3, 1, 1, dark); R(ctx, x - 13, y, 27, 1, C.grey2); stripes(x - 6, 12, y - 2, 3); break;
    case 'bird':
      for (let k = 0; k < 2; k++) { const bx = x - 5 + k * 10; ellipse(ctx, bx, y, 4, 2, col); P(ctx, bx - 4, y - 2, col); P(ctx, bx + 4, y + 1, dark); stripes(bx - 3, 6, y - 1, 2); }
      R(ctx, x - 12, y, 24, 1, C.grey2); break;
  }
}

/** GRILL: grillowanie mięsa nad węglami, obracanie i buchające płomienie (bistecca, arrosticini, bombette…). */
const grill: Scene = {
  word: 'GRILL!', dur: 3.8, alt: 'Meat sizzles on a charcoal grill and is flipped as the flames flare up',
  act: { verb: 'FLIP', hint: 'Flip it and fan the flames', dur: 1.5 },
  draw(ctx, t, idle, env, act) {
    (env.bg ?? bgHills)(ctx, t);
    const [kind, raw, done] = pick<[MeatKind, string, string]>(MEATS, env, ['steak', '#c9505a', '#7a3a22']);
    const u = act ? act.a : t;
    const T = act ? { pl: [0, 0], sz: [0, 0], fl: [0, 0.5], fire: [0.35, 1.1], ch: 1.1 } : { pl: [0.2, 0.8], sz: [0.8, 2.0], fl: [2.0, 2.5], fire: [2.35, 3.0], ch: 3.0 };
    const kpl = act ? 1 : seg(u, T.pl[0], T.pl[1]), ksz = act ? 1 : seg(u, T.sz[0], T.sz[1]), kfl = seg(u, T.fl[0], T.fl[1]), kfire = seg(u, T.fire[0], T.fire[1]);
    // co czwarte obrócenie płomień bucha za wysoko i kucharz odskakuje
    const hot = act !== null && act.n % 4 === 0;
    const gx = 66, gy = 29;
    // ruszt: palenisko na nóżkach, żar, płomienie, kratka; mięso leży nad kratką
    R(ctx, 46, 38, 2, 13, '#2a2a2a'); R(ctx, 84, 38, 2, 13, '#2a2a2a'); R(ctx, 64, 38, 2, 11, '#2a2a2a');
    R(ctx, 42, 32, 48, 7, '#2a2a2a'); R(ctx, 42, 37, 48, 2, '#3a3a3a');
    for (let x = 43; x < 89; x++) P(ctx, x, 32 + (x % 2), rnd(x + Math.floor(t * FPS / 2)) > 0.5 ? C.orange : C.red);
    const fireH = kfire > 0 && kfire < 1 ? Math.sin(kfire * Math.PI) * (hot ? 22 : 10) : 0;
    for (let i = 0; i < 12; i++) {
      const h = Math.round(1 + rnd(i * 7 + Math.floor(t * FPS)) * 2 + fireH * (0.5 + rnd(i) * 0.5));
      R(ctx, 44 + i * 4, 31 - h, 2, h, i % 2 ? C.orange : C.yellow);
      if (h > 4) P(ctx, 44 + i * 4, 30 - h, C.red);
    }
    R(ctx, 42, 31, 48, 1, C.grey3); for (let x = 44; x < 89; x += 4) P(ctx, x, 30, C.grey2);
    // mięso: w intrze kładzione z ręki, potem się przypieka i jest obracane
    const cooked = mixHex(raw, done, act ? 1 : ksz * 0.7 + kfl * 0.3);
    const edge = kfl > 0 && kfl < 1 && Math.abs(Math.cos(kfl * Math.PI)) < 0.45;
    const lift = kfl > 0 && kfl < 1 ? Math.sin(kfl * Math.PI) * 9 : 0;
    const px = 24, py = 34 + hop(t, u > T.ch && !hot);
    const hand: [number, number] = [px + 10, py + 6];
    let mx = gx, my = gy - lift;
    if (kpl < 1) { mx = lerp(hand[0], gx, kpl); my = lerp(hand[1], gy, kpl) - Math.sin(kpl * Math.PI) * 10; }
    if (u >= T.pl[0] || act) meat(ctx, kind, Math.round(mx), Math.round(my), cooked, act !== null || kfl >= 0.5, edge);
    // szczypce od dłoni do mięsa
    if (u < T.ch && (kfl > 0 || kpl < 1)) for (let i = 0; i <= 8; i++) P(ctx, lerp(hand[0], mx - 9, i / 8), lerp(hand[1], my, i / 8), C.grey3);
    // dym i skwierczenie
    for (let i = 0; i < 5; i++) { const a = (t * 0.7 + i / 5) % 1; P(ctx, gx - 8 + i * 4 + Math.round(Math.sin(a * 5 + i) * 2), gy - 4 - a * 22, mixHex('#9a948a', '#ffffff', a)); }
    if (ksz > 0 && ksz < 1) for (let i = 0; i < 4; i++) if (rnd(i + Math.floor(t * FPS)) > 0.5) P(ctx, gx - 8 + i * 5, gy - 4, C.w);
    const cheer = u > T.ch;
    person(ctx, hot && kfire > 0 ? px - 6 : px, py, {
      hat: 'cap', apron: '#c9a87a', belt: C.brown2, pants: C.ink, mustache: true,
      arms: cheer || (hot && kfire > 0) ? 'up' : 'forward',
    });
    if (cheer || (hot && kfire > 0.3)) {
      if (hot) { if (showLabel(t, idle)) label(ctx, 'HOT!', 4, C.yellow); }
      else {
        sparkle(ctx, gx - 12, gy - 8, t); sparkle(ctx, gx + 11, gy - 10, t + 0.4, C.yellow);
        if (showLabel(t, idle)) label(ctx, this.word, 4, C.w);
      }
    }
  },
};

/** REVEAL: scena zapasowa dla każdego dania; kelner przynosi kopułę, pod nią ikona dania. */
export const reveal: Scene = {
  word: 'BUON APPETITO!', dur: 3.4, alt: 'A waiter lifts a silver dome to reveal the dish',
  act: { verb: 'PEEK', hint: 'Cover the dish and reveal it again', dur: 1.4 },
  draw(ctx, t, idle, env, act) {
    bgKitchen(ctx, 'tiles');
    R(ctx, 54, 36, 30, 2, C.red); R(ctx, 54, 38, 30, 1, C.red2); R(ctx, 57, 39, 2, 7, C.brown2); R(ctx, 79, 39, 2, 7, C.brown2);
    const walk = ease(seg(t, 0, 1.6)), gy = 46;
    const wx = lerp(-12, 40, walk), walking = walk > 0 && walk < 1;
    // akcja: kopuła opada na talerz i po chwili znów się unosi
    const lifted = act ? (act.a < 0.35 ? 1 - seg(act.a, 0, 0.35) : seg(act.a, 0.65, 1.0)) : seg(t, 1.9, 2.3);
    const onTable = act ? true : t >= 1.6;
    const plX = onTable ? 68 : wx + 13, plY = onTable ? 35 : gy - 12;
    ellipse(ctx, plX, plY, 8, 1, C.w); R(ctx, plX - 8, plY + 1, 17, 1, C.grey3);
    if (lifted > 0 && env.icon) ctx.drawImage(env.icon, plX - 8, plY - 15, 16, 16);
    const clY = plY - 1 - Math.round(lifted * 12), clX = plX - Math.round(lifted * 10);
    clipped(ctx, 0, clY - 12, W, 12, () => ellipse(ctx, clX, clY, 7, 8, C.grey3));
    R(ctx, clX - 7, clY, 15, 1, C.grey2); R(ctx, clX - 1, clY - 10, 3, 2, C.grey2); P(ctx, clX - 3, clY - 6, C.w); P(ctx, clX - 4, clY - 5, C.w);
    person(ctx, onTable ? 44 : wx, gy - 16, {
      hat: 'none', pants: C.k, belt: C.k, hair: C.k, mustache: true,
      arms: onTable ? (lifted > 0 ? 'up' : 'forward') : 'tray', frame: walking ? ((Math.floor(t * 6) % 2) as 0 | 1) : 0,
    });
    if (act ? act.a > 1.0 : t > 2.3) {
      sparkle(ctx, plX - 10, plY - 12, t); sparkle(ctx, plX + 11, plY - 8, t + 0.5, C.yellow);
      if (showLabel(t, idle)) label(ctx, this.word, 4, C.ink, C.w);
    }
  },
};

export const SCENES: Record<SceneId, Scene> = { roll, toss, pound, twirl, fry, stack, slice, fold, bake, catch: catchScene, pick: pickScene, stretch, stir, grill };
