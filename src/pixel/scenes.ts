import type { SceneId } from './ids';
import {
  C, FPS, W, type Ctx, R, P, disc, ellipse, clipped, lerp, seg, ease, rnd, mixHex, label, sparkle, showLabel, person, hop,
  bgPoValley, bgKitchen, bgLiguria, bgRome, bgEtna,
} from './engine';

/** Dane z karty dania, których scena może potrzebować (scena zapasowa pokazuje ikonę dania). */
export interface SceneEnv { icon?: CanvasImageSource }
export interface Scene {
  /** Napis na końcu sceny. */
  word: string;
  /** Czas sceny w sekundach; potem pętla spoczynkowa. */
  dur: number;
  /** Krótki opis do aria-label. */
  alt: string;
  draw(ctx: Ctx, t: number, idle: boolean, env: SceneEnv): void;
}

/** ROLL: serowar toczy wielki krąg sera (Parmigiano Reggiano, Grana Padano…). */
const roll: Scene = {
  word: 'ROLL!', dur: 3.6, alt: 'A cheesemaker rolls a huge wheel of cheese',
  draw(ctx, t, idle) {
    bgPoValley(ctx, t);
    const r = 12, gy = 52, p = ease(seg(t, 0.1, 2.7));
    const wx = lerp(-16, 70, p), cy = gy - r;
    if (p > 0 && p < 1) for (let i = 0; i < 4; i++) { const a = (t * 3 + i * 0.25) % 1; P(ctx, wx - r - 2 - a * 12, gy - 1 - a * 4 - (i % 2), mixHex(C.sand, '#ffffff', a)); }
    R(ctx, wx - r + 2, gy, r * 2 - 3, 1, C.gold2);
    disc(ctx, wx, cy, r, C.gold2); disc(ctx, wx, cy, r - 1, C.gold); disc(ctx, wx, cy, r - 4, C.gold3);
    const ang = (wx + 16) / r;
    for (let i = 0; i < 10; i++) { const a = ang + (i * Math.PI * 2) / 10; P(ctx, wx + Math.cos(a) * (r - 2.5), cy + Math.sin(a) * (r - 2.5), C.gold2); }
    R(ctx, wx + Math.cos(ang) * 4 - 1, cy + Math.sin(ang) * 4 - 1, 3, 3, C.red2);
    P(ctx, wx - 5, cy - 6, C.w); P(ctx, wx - 6, cy - 5, C.w);
    const walking = p > 0 && p < 1, cheer = t > 2.8;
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

/** TOSS: pizzaiolo podrzuca ciasto, potem dodatki (pizza, focaccia…). */
const toss: Scene = {
  word: 'TOSS!', dur: 3.8, alt: 'A pizzaiolo tosses pizza dough in the air',
  draw(ctx, t, idle) {
    bgKitchen(ctx, 'bricks');
    disc(ctx, 100, 38, 18, '#c9b8a2'); R(ctx, 80, 38, 40, 6, '#c9b8a2'); R(ctx, 78, 41, 44, 3, C.grey2);
    ellipse(ctx, 100, 38, 8, 5, C.k);
    for (let i = 0; i < 7; i++) { const fh = 2 + Math.floor(rnd(i + Math.floor(t * FPS)) * 4); R(ctx, 94 + i * 2, 42 - fh, 2, fh, i % 2 ? C.orange : C.yellow); }
    R(ctx, 99, 14, 3, 7, C.grey2);
    const cx = 36, gy = 44;
    const t1 = seg(t, 0.2, 1.2), t2 = seg(t, 1.3, 2.4);
    const flying = (t1 > 0 && t1 < 1) || (t2 > 0 && t2 < 1);
    const k = t1 < 1 ? t1 : t2, height = t2 > 0 ? 26 : 18;
    person(ctx, cx, gy - 16, { hat: 'chef', mustache: true, apron: C.w, pants: C.ink, belt: C.green, arms: t < 2.4 ? 'up' : 'forwardLow' });
    if (t < 2.4) {
      const hy = gy - 15, dy = flying ? hy - 4 - Math.sin(k * Math.PI) * height : hy - 4;
      const rx = flying ? Math.max(1, Math.round(7 * Math.abs(Math.cos(t * 14)))) : 7;
      ellipse(ctx, cx + 7, dy, rx, 1, C.cream); R(ctx, cx + 7 - rx, dy, rx * 2 + 1, 1, '#e3cfa0');
    } else {
      const px = 60, py = 46;
      ellipse(ctx, px, py, 12, 3, '#e3c48a'); ellipse(ctx, px, py, 10, 2, C.cream);
      if (t > 2.6) ellipse(ctx, px, py, 9, 2, C.red);
      if (t > 2.85) for (const [mx, my] of [[-6, 0], [-1, -1], [4, 1], [7, -1], [1, 1]]) R(ctx, px + mx, py + my, 2, 1, C.w);
      if (t > 3.1) for (const [bx, by] of [[-3, -1], [3, 0], [-7, 1]]) P(ctx, px + bx, py + by, C.green2);
      if (t > 3.3) {
        for (let i = 0; i < 3; i++) { const a = (t * 0.8 + i / 3) % 1; P(ctx, px - 4 + i * 4 + Math.sin(a * 6), py - 4 - a * 12, '#fff8e6aa'); }
        if (showLabel(t, idle)) label(ctx, this.word, 4, C.w);
      }
    }
  },
};

/** POUND: nonna uciera w marmurowym moździerzu (pesto, sosy…). */
const pound: Scene = {
  word: 'POUND!', dur: 3.6, alt: 'A nonna pounds basil in a marble mortar',
  draw(ctx, t, idle) {
    bgLiguria(ctx, t);
    const mx = 70, gy = 52;
    clipped(ctx, 0, gy - 7, W, 20, () => ellipse(ctx, mx, gy - 6, 13, 8, '#e9e5dc'));
    ellipse(ctx, mx, gy - 7, 11, 2, '#bdb6aa');
    const fill = seg(t, 1.1, 3.0);
    ellipse(ctx, mx, gy - 7, Math.round(lerp(4, 10, fill)), 1, mixHex(C.green3, '#3f8f2a', fill));
    R(ctx, mx - 6, gy, 13, 2, '#cfc9bd');
    for (const [lx, t0] of [[60, 0.1], [74, 0.3], [66, 0.5], [78, 0.65], [70, 0.8]]) {
      const k = seg(t, t0, t0 + 0.55);
      if (k > 0 && k < 1) { const y = lerp(-4, 42, k), sx = lx + Math.sin(k * 9) * 2; R(ctx, sx, y, 3, 2, C.green3); P(ctx, sx + 1, y + 2, C.green2); }
    }
    const nuts = seg(t, 0.9, 1.25);
    if (nuts > 0 && nuts < 1) { R(ctx, 68, lerp(-2, 42, nuts), 2, 1, C.cream); R(ctx, 73, lerp(-6, 42, nuts), 2, 1, C.cream); }
    const pounding = t > 1.1 && t < 3.0;
    const bob = pounding ? (Math.floor(t * 6) % 2) * 3 : 0;
    const nx = mx - 26;
    person(ctx, nx, gy - 16, { hat: 'bun', hair: C.grey3, coat: '#3f4f7a', apron: C.w, pants: '#3f4f7a', belt: '#3f4f7a', arms: 'forwardLow' });
    const tipX = mx - 2 + (pounding ? Math.round(Math.sin(t * 5) * 3) : 0), tipY = gy - 12 + bob;
    for (let i = 0; i < 10; i++) R(ctx, lerp(nx + 11, tipX, i / 9), lerp(gy - 11, tipY, i / 9), 2, 2, C.brown);
    if (pounding && bob === 0) { P(ctx, mx - 6, gy - 11, C.green3); P(ctx, mx + 5, gy - 12, C.green3); }
    if (t > 3.0) {
      sparkle(ctx, mx + 9, gy - 14, t); sparkle(ctx, mx - 9, gy - 16, t + 0.5, C.yellow);
      if (showLabel(t, idle)) label(ctx, this.word, 4, C.w);
    }
  },
};

/** TWIRL: pieprz z młynka, potem makaron nawija się na widelec (cacio e pepe, carbonara…). */
const twirl: Scene = {
  word: 'TWIRL!', dur: 3.8, alt: 'Pepper rains on a bowl of pasta, then a fork twirls it',
  draw(ctx, t, idle) {
    bgRome(ctx);
    const bx = 64, by = 50;
    clipped(ctx, 0, by - 1, W, 20, () => ellipse(ctx, bx, by - 1, 16, 7, C.w));
    ellipse(ctx, bx, by - 1, 14, 2, C.gold3);
    for (let i = 0; i < 9; i++) P(ctx, bx - 12 + i * 3, by - 1 + (i % 2), C.gold2);
    const pep = seg(t, 0.2, 1.4);
    if (pep > 0 && pep < 1) for (let i = 0; i < 8; i++) { const k = (pep * 3 + i / 8) % 1; P(ctx, bx - 4 + ((i * 5) % 9), lerp(18, by - 2, k), C.k); }
    if (t > 0.6) for (let i = 0; i < Math.min(10, Math.floor((t - 0.6) * 10)); i++) P(ctx, bx - 10 + ((i * 7) % 21), by - 1 - (i % 2), C.k);
    const cxp = bx + 20, gy = 44;
    person(ctx, cxp, gy - 16, { hat: 'chef', face: -1, apron: C.w, pants: C.ink, belt: C.red, arms: 'up', mustache: true });
    if (t < 1.5) {
      const s = Math.floor(t * 8) % 2;
      R(ctx, bx - 2 + s, 8, 5, 10, C.brown2); R(ctx, bx - 1 + s, 6, 3, 2, C.k); R(ctx, bx - 1 + s, 18, 3, 1, C.k);
      for (let i = 0; i < 5; i++) R(ctx, lerp(bx + 3, cxp + 2, i / 4), lerp(12, gy - 15, i / 4), 1, 1, C.w);
    }
    if (t >= 1.5) {
      const fy = lerp(by - 2, 18, ease(seg(t, 1.5, 2.8))), fx = bx, turns = t * 10;
      R(ctx, fx, fy - 12, 1, 10, C.grey3); R(ctx, fx - 2, fy - 3, 5, 1, C.grey3);
      for (let i = 0; i < 3; i++) R(ctx, fx - 2 + i * 2, fy - 2, 1, 2, C.grey3);
      ellipse(ctx, fx, fy + 1, 4, 3, C.gold3);
      for (let i = 0; i < 6; i++) { const a = turns + i; P(ctx, fx + Math.round(Math.cos(a) * 3), fy + 1 + Math.round(Math.sin(a) * 2), C.gold2); }
      for (const ox of [-3, 0, 2]) for (let y = fy + 3; y < by - 1; y++) P(ctx, fx + ox + Math.round(Math.sin(y / 3 + turns)), y, C.gold3);
      if (t > 2.8) {
        sparkle(ctx, fx + 7, fy - 4, t); sparkle(ctx, fx - 8, fy + 3, t + 0.4, C.yellow);
        if (showLabel(t, idle)) label(ctx, this.word, 4, C.w);
      }
    }
  },
};

/** FRY: kulka ryżu wpada do oleju, złocieje i wyskakuje na talerz (arancini, supplì…). */
const fry: Scene = {
  word: 'FRY!', dur: 3.8, alt: 'A rice ball drops into hot oil and jumps out golden',
  draw(ctx, t, idle) {
    bgEtna(ctx, t);
    const potX = 60, potY = 44;
    for (let i = 0; i < 6; i++) { const h = 1 + Math.floor(rnd(i * 3 + Math.floor(t * FPS)) * 3); R(ctx, potX - 8 + i * 3, potY + 9 - h, 2, h, i % 2 ? C.orange : C.yellow); }
    R(ctx, potX - 12, potY + 9, 25, 2, C.k);
    R(ctx, potX - 11, potY - 4, 23, 13, C.grey2); R(ctx, potX - 10, potY - 3, 21, 2, '#d9a83a');
    R(ctx, potX - 13, potY - 3, 2, 2, C.grey2); R(ctx, potX + 12, potY - 3, 2, 2, C.grey2);
    const drop = seg(t, 0.1, 0.6), out = seg(t, 2.4, 3.0);
    const color = mixHex('#f2d98c', '#d9771f', seg(t, 0.8, 2.3));
    if (t < 0.6) {
      const ax = lerp(potX - 16, potX, drop), ay = lerp(18, potY - 4, drop * drop) - Math.sin(drop * Math.PI) * 10;
      disc(ctx, ax, ay - 4, 4, color); P(ctx, ax - 2, ay - 6, '#fff3c4');
    } else if (out === 0) {
      const ay = potY - 3 + (Math.floor(t * 6) % 2);
      R(ctx, potX - 4, ay - 4, 9, 3, color); P(ctx, potX - 2, ay - 4, '#fff3c4');
    } else {
      const ax = lerp(potX, potX + 34, out), ay = lerp(potY - 4, potY + 2, out) - Math.sin(out * Math.PI) * 18;
      disc(ctx, ax, ay - 4, 4, color); P(ctx, ax - 2, ay - 6, '#fff3c4');
    }
    if (t > 0.6 && t < 2.4) for (let i = 0; i < 7; i++) { const k = (t * 2 + i / 7) % 1; P(ctx, potX - 9 + ((i * 5) % 19), potY - 4 - Math.round(k * 5), k > 0.7 ? '#fff3c4' : '#f6d56a'); }
    const sp = seg(t, 0.6, 0.95);
    if (sp > 0 && sp < 1) for (let i = 0; i < 6; i++) P(ctx, potX + (i - 3) * (2 + sp * 4), potY - 5 - Math.sin(sp * Math.PI) * (4 + (i % 3) * 2), '#f6d56a');
    ellipse(ctx, potX + 34, potY + 7, 9, 2, C.w); ellipse(ctx, potX + 34, potY + 7, 6, 1, C.grey3);
    const cheer = t > 3.0;
    person(ctx, potX - 30, potY - 12 + hop(t, cheer), { hat: 'beret', hatColor: C.blue2, apron: C.yellow, belt: C.red, hair: C.k, arms: t < 0.3 ? 'forward' : cheer ? 'up' : 'down' });
    if (cheer) {
      sparkle(ctx, potX + 28, potY - 6, t, C.yellow); sparkle(ctx, potX + 40, potY - 2, t + 0.4);
      if (showLabel(t, idle)) label(ctx, this.word, 4, C.w);
    }
  },
};

/** STACK: warstwy spadają do naczynia, na końcu kakao (tiramisù, lasagne…). */
const stack: Scene = {
  word: 'STACK!', dur: 3.8, alt: 'Layers of biscuit and cream stack up in a dish, dusted with cocoa',
  draw(ctx, t, idle) {
    bgKitchen(ctx, 'tiles');
    const dx = 64, base = 46, dw = 36;
    R(ctx, dx - dw / 2 - 2, base - 22, 2, 24, '#bfe0ea'); R(ctx, dx + dw / 2, base - 22, 2, 24, '#bfe0ea'); R(ctx, dx - dw / 2 - 2, base + 1, dw + 4, 2, '#bfe0ea');
    let top = base + 1;
    for (const [kind, t0] of [['bisc', 0.2], ['cream', 0.7], ['bisc', 1.2], ['cream', 1.7]] as const) {
      const h = kind === 'bisc' ? 4 : 5, k = seg(t, t0, t0 + 0.4);
      if (k === 0) continue;
      const yFinal = top - h, y = lerp(-6, yFinal, k * k);
      if (kind === 'bisc') {
        R(ctx, dx - dw / 2, y, dw, h, '#c98a4a');
        for (let x = 0; x < dw; x += 6) R(ctx, dx - dw / 2 + x, y, 1, h, C.coffee);
        R(ctx, dx - dw / 2, y, dw, 1, '#e0b07a');
      } else { R(ctx, dx - dw / 2, y, dw, h, '#fbf1d6'); R(ctx, dx - dw / 2, y + h - 1, dw, 1, '#efdcae'); }
      if (k >= 1) top = yFinal;
    }
    const sift = seg(t, 2.3, 3.1);
    if (sift > 0) {
      if (sift < 1) {
        const sx = lerp(dx - 14, dx + 10, Math.abs(Math.sin(sift * Math.PI * 2)));
        R(ctx, sx - 5, 6, 11, 3, C.grey2); R(ctx, sx + 6, 7, 6, 1, C.grey2); R(ctx, sx - 4, 9, 9, 1, C.grey3);
        for (let i = 0; i < 6; i++) { const k = (t * 3 + i / 6) % 1; P(ctx, sx - 4 + i * 2, lerp(10, top - 1, k), C.cocoa); }
      }
      const cw = Math.round(dw * Math.min(1, sift * 1.2));
      R(ctx, dx - dw / 2, top - 1, cw, 1, C.cocoa);
      for (let x = 0; x < cw; x += 3) P(ctx, dx - dw / 2 + x, top - 2, C.cocoa);
    }
    const cheer = t > 3.1;
    person(ctx, dx + 26, base - 18 + hop(t, cheer), { hat: 'chef', face: -1, apron: '#f3c4d8', pants: C.ink, belt: C.pink, hair: C.gold2, arms: cheer ? 'up' : 'down' });
    if (cheer) {
      sparkle(ctx, dx - 14, top - 8, t); sparkle(ctx, dx + 8, top - 10, t + 0.4, C.yellow);
      if (showLabel(t, idle)) label(ctx, this.word, 4, C.ink, C.w);
    }
  },
};

/** REVEAL: scena zapasowa dla każdego dania; kelner przynosi kopułę, pod nią ikona dania. */
export const reveal: Scene = {
  word: 'BUON APPETITO!', dur: 3.4, alt: 'A waiter lifts a silver dome to reveal the dish',
  draw(ctx, t, idle, env) {
    bgKitchen(ctx, 'tiles');
    R(ctx, 54, 36, 30, 2, C.red); R(ctx, 54, 38, 30, 1, C.red2); R(ctx, 57, 39, 2, 7, C.brown2); R(ctx, 79, 39, 2, 7, C.brown2);
    const walk = ease(seg(t, 0, 1.6)), gy = 46;
    const wx = lerp(-12, 40, walk), walking = walk > 0 && walk < 1;
    const lifted = seg(t, 1.9, 2.3), onTable = t >= 1.6;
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
    if (t > 2.3) {
      sparkle(ctx, plX - 10, plY - 12, t); sparkle(ctx, plX + 11, plY - 8, t + 0.5, C.yellow);
      if (showLabel(t, idle)) label(ctx, this.word, 4, C.ink, C.w);
    }
  },
};

export const SCENES: Record<SceneId, Scene> = { roll, toss, pound, twirl, fry, stack };
