import type { SceneId } from './ids';
import {
  C, FPS, W, H, type Ctx, R, P, disc, ellipse, clipped, lerp, seg, ease, rnd, mixHex, label, sparkle, showLabel, person, hop,
  bgPoValley, bgKitchen, bgLiguria, bgRome, bgEtna, type Backdrop,
} from './engine';

/** Dane z karty dania, których scena może potrzebować (scena zapasowa pokazuje ikonę dania). */
/** Dane z karty dania: ikona (dla REVEAL), tło regionu (sceny plenerowe) i id dania (warianty kolorów). */
export interface SceneEnv { icon?: CanvasImageSource; bg?: Backdrop; dish?: string }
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

export const SCENES: Record<SceneId, Scene> = { roll, toss, pound, twirl, fry, stack, slice, fold, bake };
