// Scena dużej karty dla miejsca Wezuwiusz (regions/flat, tag vesuvio w cities/napoli.ts): stożek z kraterem po prawej,
// grzbiet Monte Somma po lewej, tarasy pomidorów na dolnym zboczu i kiście piennolo pod gankiem domu, B-202 (21 grudnia
// 2026). Styl jak sceny Sardynii (./gavoi.ts, ./shell.ts): pole 320 × 200, pięć arkuszy, kolory klasami c-*; wprost
// wpisane są kolory, których w palecie nie ma (pasy nieba, słońce, góry w mgle, popiół na stożku) i drobne kreski.
// Ruch klasami a-*: chmury (a-ripple), dym z krateru (a-smoke), słońce (a-glow), kiście kołyszą się (a-swing).
// Treść wyłącznie z tagu vesuvio: główny stożek z kraterem po prawej, grzbiet Somma po lewej, tarasy pomidorów
// na dolnym zboczu, kiście piennolo pod gankiem domu na farmie. Fakty: wysokość (Height, znacznik na stożku), ostatnia
// erupcja (Last eruption, znacznik przy kraterze i dymie), kiście Piennolo (znacznik na kiściach). Umowne: wygląd domu,
// układ tarasów, kolory.
import { cloud, fx, shell } from './shell';
import { smoke } from '../kit';

/** Kiść pomidorków piennolo na sznurku, czubek w (0, 0). */
const bunch = (x: number, y: number, s: number, d: number) => `<g transform="translate(${x} ${y}) scale(${s})"><g class="a-swing" style="animation-delay:${d}s"><path d="M0 0v5" stroke="#2a1c12" stroke-width=".7"/>
  ${[[0, 7], [-2.6, 10], [2.6, 10], [0, 12.6], [-2.6, 15], [2.6, 15], [0, 17.6]].map(([a, b]) => `<circle class="c-tomato o" cx="${a}" cy="${b}" r="2"/>`).join('')}</g></g>`;

export function sceneVesuvio(u: string): string {
  const { L, O, S } = fx(u);
  // taras: pas ziemi z kamiennym murkiem i rzędem krzaków pomidorów (zielone kopce z czerwonymi owocami)
  const terrace = (y: number, x0: number, x1: number, seed: number) => {
    const plants: string[] = [];
    for (let x = x0 + 6, i = 0; x < x1 - 4; x += 11, i++) plants.push(`<ellipse class="c-green2 o" cx="${x}" cy="${y + 7}" rx="5.2" ry="3.4"/><circle class="c-tomato o" cx="${x - 2 + ((i + seed) % 3)}" cy="${y + 7.6}" r="1.2"/><circle class="c-tomato o" cx="${x + 2}" cy="${y + 6}" r="1.2"/>`);
    return `<path class="c-redearth o" d="M${x0} ${y}H${x1}v14H${x0}z"/><path class="c-stone3 o" d="M${x0} ${y + 14}H${x1}v3H${x0}z"/>${plants.join('')}`;
  };
  const sky = `<rect width="320" height="200" fill="#86b9d4"/>
  <path ${S} fill="#a3cbdc" d="M0 34c60-4 120 2 180 0s100-3 140 0v166H0z"/><path ${S} fill="#c3dde0" d="M0 62c60-3 120 2 180 0s100-2 140 0v138H0z"/>
  <circle class="a-glow" cx="48" cy="30" r="26" fill="#fff6d6" opacity=".4"/><circle cx="48" cy="30" r="9" fill="#fff6d6"/>${cloud(120, 30, 1, 0)}${cloud(196, 18, 0.7, -4)}${cloud(300, 40, 0.8, -7)}`;
  const mountains = `<path ${L} fill="#8d8a96" d="M0 120L34 98 68 76 96 68 122 80 152 98 190 122V200H0z"/>
  <path ${L} fill="#6f6a78" d="M116 124L176 94 214 58l10-12 8 6 12 0 8-6 12 8 28 32 32 20V200H116z"/>
  <path d="M236 52L222 104M246 54L258 108M240 60L238 112M120 100l40 14M180 112l10 8" stroke="#58525f" stroke-width="1.3" fill="none" stroke-linecap="round"/>
  <path class="c-lava o" d="M224 46l8 6h12l8-6-8-4h-12z"/>${smoke(240, 36, 4)}`;
  const hills = `<path ${L} class="c-green" d="M0 136C50 126 100 132 150 128S260 118 320 126V200H0z"/>
  <path ${L} class="c-green2" d="M0 150C60 142 120 148 190 144S280 140 320 146V200H0z"/>
  <g fill="#efe2c4"><path d="M18 138v-5h7v5zM27 138v-7h8v7zM38 138v-4h6v4z"/></g><g fill="#b4553a"><path d="M17 133l4.5-3 4.5 3zM26 131l5-3 5 3zM37 134l4-2.4 4 2.4z"/></g>`;
  const farm = `${terrace(132, 6, 176, 0)}${terrace(148, 2, 188, 1)}${terrace(164, 0, 200, 2)}
  <path ${L} class="c-green" d="M186 170C220 168 280 170 320 168V200H186z"/>
  <g ${O}><path class="c-lime o" d="M204 174V122h96v52z"/><path class="c-roof o" d="M196 124L252 92l56 32z"/>
    <path class="c-dark o" d="M232 174v-24h16v24zM218 132h8v9h-8zM276 132h8v9h-8z"/>
    <path class="c-wood o" d="M200 146h104v3H200zM208 149h3v25h-3zM252 149h3v25h-3zM296 149h3v25h-3z"/>
    <path class="c-straw o" d="M198 140h108l-4 6H202z"/></g>
  ${[218, 232, 266, 282].map((x, i) => bunch(x, 149, 1.5, -i * 0.6)).join('')}`;
  const front = `<path ${L} class="c-green" d="M0 188C60 184 120 186 180 187S280 184 320 186V200H0z"/>
  <path d="M20 192l1-4 1 4M26 191l1-3 1 3M120 194l1-4 1 4M126 193l1-3 1 3M236 193l1-4 1 4M300 192l1-3 1 3" stroke="#55632a" stroke-width=".9" fill="none"/>
  <path class="c-stone2 o" d="M52 194c0-3 6-3 8 0zM190 195c0-3 7-3 9 0z"/>`;
  return shell(u, 'Paper-cut scene: Vesuvius with its crater on the right and the ridge of Monte Somma on the left, terraces of tomato plants on the lower slope, and a farmhouse with bunches of piennolo tomatoes hanging under its porch', [sky, mountains, hills, farm, front]);
}

/** Znaczniki faktów na scenie (punkty pola 320 × 200): klucze jak w `more` tagu vesuvio. */
export const HS_VESUVIO: Record<string, [number, number]> = { Height: [214, 66], 'Last eruption': [252, 30], Piennolo: [274, 160] };
