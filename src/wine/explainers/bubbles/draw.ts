// Rysunki planszy bąbelków: przekrój butelki (metoda klasyczna) i autoklawu (metoda Martinotti).
// Jeden SVG na stronę; elementy mają `data-on` z numerami kroków, w których są widoczne (index.ts przełącza klasę .off).
// Bez napisów w SVG: butelka się obraca, a podpisy stoją w HTML pod rysunkiem.

// Ten sam „losowy” układ przy każdym otwarciu.
function rng(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
const f = (n: number) => n.toFixed(1);

/** Drobiny w prostokącie: drożdże (kółka) i cukier (kwadraciki). */
function particles(r: () => number, n: number, x0: number, x1: number, y0: number, y1: number) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0);
    s += i % 2 ? `<rect class="bb-sugar" x="${f(x - 2.5)}" y="${f(y - 2.5)}" width="5" height="5" transform="rotate(${Math.round(r() * 90)} ${f(x)} ${f(y)})"/>`
      : `<circle class="bb-yeast" cx="${f(x)}" cy="${f(y)}" r="3"/>`;
  }
  return s;
}
/** Bąbelki: każdy z własnym opóźnieniem i czasem; kierunek ruchu ustawia CSS (--bx, --by) zależnie od kroku. */
function bubbles(r: () => number, n: number, x0: number, x1: number, y0: number, y1: number, size = 3.2) {
  let s = '';
  for (let i = 0; i < n; i++) {
    s += `<circle class="bb-bub" cx="${f(x0 + r() * (x1 - x0))}" cy="${f(y0 + r() * (y1 - y0))}" r="${f(1.2 + r() * size)}" style="--d:${f(r() * -3)}s;--t:${f(1.6 + r() * 1.8)}s"/>`;
  }
  return s;
}

const BOTTLE_OUT = 'M145 40 L175 40 L175 92 C175 120 206 128 206 160 L206 352 Q206 362 196 362 L124 362 Q114 362 114 352 L114 160 C114 128 145 120 145 92 Z';
const BOTTLE_IN = 'M151 46 L169 46 L169 94 C169 124 200 132 200 162 L200 350 Q200 356 194 356 L180 356 Q160 326 140 356 L126 356 Q120 356 120 350 L120 162 C120 132 151 124 151 94 Z';

export function bottleSvg() {
  const r = rng(11);
  return `<svg class="bb-svg" viewBox="0 0 360 420" role="img" aria-label="Cross-section of a bottle, changing with each step">
  <defs><clipPath id="bb-bcav"><path d="${BOTTLE_IN}"/></clipPath></defs>
  <line class="bb-floor" x1="14" y1="398" x2="346" y2="398"/>
  <g transform="translate(20 8)"><g class="bb-rot">
    <rect class="bb-wine bb-pour" data-on="0" x="157" y="-10" width="6" height="60"/>
    <path class="bb-glass" d="${BOTTLE_OUT}"/>
    <path class="bb-wine" d="${BOTTLE_IN}"/>
    <g clip-path="url(#bb-bcav)">
      <rect class="bb-air" data-on="0,1,5" x="140" y="40" width="40" height="32"/>
      <g data-on="1">${particles(r, 22, 128, 192, 150, 340)}</g>
      <g data-on="2">${particles(r, 8, 128, 192, 170, 340)}${bubbles(r, 16, 124, 180, 170, 345)}</g>
      <rect class="bb-haze" data-on="3" x="120" y="150" width="34" height="210"/>
      <path class="bb-lees" data-on="3" d="M119 170 Q135 255 119 346 Z"/>
      <rect class="bb-lees" data-on="4" x="149" y="44" width="22" height="34"/>
      <g data-on="5">${bubbles(r, 22, 128, 192, 120, 345, 1.6)}</g>
    </g>
    <path class="bb-outline" d="${BOTTLE_OUT}"/>
    <rect class="bb-ice" data-on="4" x="139" y="34" width="42" height="50" rx="4"/>
    <g data-on="1,2,3,4"><rect class="bb-cap" x="141" y="31" width="38" height="11" rx="2"/><path class="bb-capteeth" d="M145 42 v4 M152 42 v4 M160 42 v4 M168 42 v4 M175 42 v4"/></g>
    <g data-on="5"><rect class="bb-cork" x="151" y="38" width="18" height="24"/><path class="bb-cork" d="M142 40 Q142 14 160 14 Q178 14 178 40 Z"/>
      <path class="bb-cage" d="M146 26 L146 54 M174 26 L174 54 M142 54 H178 M152 16 L152 40 M168 16 L168 40"/></g>
  </g></g>
</svg>`;
}

const TANK_OUT = 'M50 100 Q50 50 130 50 Q210 50 210 100 L210 300 L140 350 L120 350 L50 300 Z';
const TANK_IN = 'M60 102 Q60 60 130 60 Q200 60 200 102 L200 296 L137 341 L123 341 L60 296 Z';
const TANK2_OUT = 'M262 140 Q262 110 300 110 Q338 110 338 140 L338 232 L306 250 L294 250 L262 232 Z';
const TANK2_IN = 'M269 141 Q269 117 300 117 Q331 117 331 141 L331 228 L304 244 L296 244 L269 228 Z';
const SMALL_OUT = 'M293 272 H307 V298 C307 310 320 312 320 326 V381 Q320 385 316 385 H284 Q280 385 280 381 V326 C280 312 293 310 293 298 Z';
const SMALL_IN = 'M296 284 H304 V299 C304 312 317 314 317 327 V380 Q317 382 315 382 H285 Q283 382 283 380 V327 C283 314 296 312 296 299 Z';

export function tankSvg() {
  const r = rng(29);
  return `<svg class="bb-svg" viewBox="0 0 360 420" role="img" aria-label="Cross-section of a pressure tank, changing with each step">
  <defs><clipPath id="bb-tcav"><path d="${TANK_IN}"/></clipPath><clipPath id="bb-t2cav"><path d="${TANK2_IN}"/></clipPath></defs>
  <line class="bb-floor" x1="14" y1="398" x2="346" y2="398"/>
  <path class="bb-leg" d="M62 296 V398 M198 296 V398 M52 398 H72 M188 398 H208"/>
  <path class="bb-steel" d="${TANK_OUT}"/>
  <path class="bb-air" d="${TANK_IN}"/>
  <g clip-path="url(#bb-tcav)">
    <rect class="bb-wine" data-on="0,1,2,3" x="50" y="92" width="170" height="260"/>
    <rect class="bb-wine bb-drain" data-on="4" x="50" y="250" width="170" height="100"/>
    <g data-on="1">${particles(r, 34, 70, 190, 110, 290)}</g>
    <g data-on="2">${particles(r, 10, 70, 190, 130, 290)}${bubbles(r, 34, 66, 194, 120, 320, 4)}</g>
    <rect class="bb-haze" data-on="3" x="50" y="270" width="170" height="80"/>
    <rect class="bb-lees" data-on="3,4,5" x="50" y="312" width="170" height="40"/>
  </g>
  <path class="bb-outline" d="${TANK_OUT}"/>
  <path class="bb-rim" d="M60 102 Q60 60 130 60 Q200 60 200 102 L200 296 L137 341 L123 341 L60 296 Z"/>
  <rect class="bb-valve" x="122" y="350" width="16" height="12"/>
  <path class="bb-pipe-ink" d="M130 50 V40"/>
  <circle class="bb-gauge" cx="130" cy="24" r="16"/>
  <path class="bb-gauge-ticks" d="M118 24 h3 M139 24 h3 M130 12 v3 M121.5 15.5 l2 2 M138.5 15.5 l-2 2"/>
  <line class="bb-needle" x1="130" y1="24" x2="130" y2="12"/>
  <circle class="bb-gauge-hub" cx="130" cy="24" r="2.2"/>
  <rect class="bb-hatch-lid" data-on="1,2,3,4,5" x="96" y="46" width="22" height="7" rx="2"/>

  <g data-on="4,5">
    <path class="bb-pipe-out" d="M130 362 V376 H242 V350 M242 300 V92 H300 V110"/>
    <path class="bb-pipe" d="M130 362 V376 H242 V350 M242 300 V92 H300 V110"/>
    <rect class="bb-filter" x="222" y="300" width="40" height="50" rx="3"/>
    <rect class="bb-lees" x="224" y="334" width="36" height="14"/>
    <path class="bb-filter-lines" d="M226 312 H258 M226 320 H258 M226 328 H258"/>
    <rect class="bb-filter-out" x="222" y="300" width="40" height="50" rx="3"/>
    <path class="bb-steel bb-cold" d="${TANK2_OUT}"/>
    <path class="bb-wine" d="${TANK2_IN}"/>
    <g clip-path="url(#bb-t2cav)"><rect class="bb-air" x="262" y="110" width="80" height="22"/>${bubbles(r, 10, 274, 326, 150, 235, 1.4)}</g>
    <path class="bb-outline" d="${TANK2_OUT}"/>
    <path class="bb-snow" d="M326 94 m-7 0 h14 m-7 -7 v14 m-5 -12 l10 10 m0 -10 l-10 10" data-on="4"/>
  </g>
  <g data-on="5">
    <rect class="bb-valve" x="295" y="250" width="10" height="34"/>
    <path class="bb-glass" d="${SMALL_OUT}"/>
    <path class="bb-wine" d="${SMALL_IN}"/>
    <path class="bb-outline" d="${SMALL_OUT}"/>
    ${bubbles(r, 7, 287, 313, 330, 378, 1.2)}
  </g>
</svg>`;
}
