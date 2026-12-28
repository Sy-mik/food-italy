// Klocki do winiet map z papieru (regions/flat) dla kolejnych regionów (noc 12/13 grudnia 2026). Ten sam język co
// art.ts i calabria.ts: pole winiety 100 × 80, podstawa w y = 80; klasa `o` to wypełniony kształt (na karcie dostaje
// obrys), `l` ciemna linia, `lw` jasna linia, kolory c-* z flat.css, ruch a-* (sway, graze, bob, flag, swing, smoke).
// Każdy klocek stoi podstawą w (x, y), `s` skaluje, `f = -1` odbija w poziomie, `d` przesuwa fazę ruchu.

const T = (x: number, y: number, s = 1, f = 1) => `transform="translate(${x} ${y}) scale(${s * f} ${s})"`;
const dl = (d: number) => (d ? ` style="animation-delay:${d}s"` : '');

/** kłąb dymu nad kominem (sticker() w art.ts wyjmuje te kółka spod filtra naklejki: zapis musi zostać taki) */
export const puff = (x: number, y: number, r: number, d: number) => `<circle class="a-smoke" style="animation-delay:${d}s" cx="${x}" cy="${y}" r="${r}" fill="#ddd5c6"/>`;
export const smoke = (x: number, y: number, r = 2.4) => puff(x, y, r, 0) + puff(x, y, r, -1.2) + puff(x, y, r, -2.4);

/** płatki śniegu, cukier puder, kakao: kropki klasy `cls` spadające z punktów `pts` */
export const flakes = (pts: number[][], cls = 'd-wool', r = 1.5) => pts.map(([x, y], i) => `<circle class="${cls} a-fall" style="animation-delay:${((-i * 1.1) % 2.8).toFixed(1)}s" cx="${x}" cy="${y}" r="${r}"/>`).join('');
/** błysk złota: czteroramienna iskra o środku w (x, y) */
export const glint = (x: number, y: number, r = 5) => `<path class="d-fire3 a-glint" d="M${x} ${y - r}l${r * 0.25} ${r * 0.75} ${r * 0.75} ${r * 0.25}-${r * 0.75} ${r * 0.25}-${r * 0.25} ${r * 0.75}-${r * 0.25}-${r * 0.75}-${r * 0.75}-${r * 0.25} ${r * 0.75}-${r * 0.25}z"/>`;
/** ptak w locie, skrzydła rozpostarte na 12 × s */
export const bird = (x: number, y: number, s = 1, c = 'c-dark') => `<g ${T(x, y, s)}><g class="a-bob"><path class="${c} o" d="M-7-2C-4.5-3.8-2-2.6 0-.4 2-2.6 4.5-3.8 7-2 4.5-2 2.6-.4 1.1 1.2L1.8 3.8H-1.8L-1.1 1.2C-2.6-.4-4.5-2-7-2z"/><circle class="${c}" cx="0" cy="-1" r="1.1"/></g></g>`;

/* ---------- drzewa ---------- */
/** okrągłe drzewo liściaste (dąb, kasztan) */
export const tree = (x: number, y: number, s = 1, c = 'c-green2', d = 0) => `<g ${T(x, y, s)}><path class="c-wood o" d="M-1 0v-7h2v7z"/><g class="a-sway"${dl(d)}><path class="${c} o" d="M-8-6c-3-6 2-11 7-10 2-5 10-5 12 0 4 1 5 7 2 10-4 2-17 2-21 0z"/></g></g>`;
/** cyprys: wąski i wysoki */
export const cypress = (x: number, y: number, s = 1, d = 0) => `<g ${T(x, y, s)}><g class="a-sway"${dl(d)}><path class="c-cypress o" d="M0-30c3 5 4 14 3.6 24C3.4-2 2 0 0 0s-3.4-2-3.6-6C-4-16-3-25 0-30z"/></g></g>`;
/** oliwka: krzywy pień, szarozielona korona w kępach */
export const olive = (x: number, y: number, s = 1, d = 0) => `<g ${T(x, y, s)}><path class="c-wood o" d="M-1.6 0c.6-3 0-5-1.4-7l1.6-.6c1 1.4 1.4 2.6 1.6 3.6.4-1.6 1.2-3 2.4-4l1.2 1c-1.6 1.6-2 4-2 7z"/><g class="a-sway"${dl(d)}><path class="c-olive o" d="M-10-8c-2-4 1-7 4-6 1-3 5-4 7-2 2-2 6-1 7 2 3 0 4 4 2 6-3 2-8 1-10 1-3 1-8 1-10-1z"/></g></g>`;
/** pinia (pino domestico): parasol na długim pniu */
export const umbrellaPine = (x: number, y: number, s = 1, d = 0) => `<g ${T(x, y, s)}><path class="c-wood o" d="M-1 0c0-8 1-14 3-20h1.6c-2 6-2.6 12-2.6 20z"/><g class="a-sway"${dl(d)}><path class="c-pine o" d="M-12-19c0-4 6-7 15-7s15 3 15 7c-4 2-26 2-30 0z"/></g></g>`;
/** topola: smukła, rzędami wzdłuż rowów na równinie */
export const poplar = (x: number, y: number, s = 1, d = 0) => `<g ${T(x, y, s)}><path class="c-wood o" d="M-.6 0v-5h1.2v5z"/><g class="a-sway"${dl(d)}><path class="c-green o" d="M0-28c3 3 4.4 10 4 17-.2 4-2 6-4 6s-3.8-2-4-6c-.4-7 1-14 4-17z"/></g></g>`;
/** cytryna albo pomarańcza: zielona korona z owocami `fruit` */
export const fruitTree = (x: number, y: number, s = 1, fruit = 'c-lemon', d = 0) => `<g ${T(x, y, s)}><path class="c-wood o" d="M-1 0v-7h2v7z"/><g class="a-sway"${dl(d)}><path class="c-green2 o" d="M-9-7c-2-6 2-10 6-10 2-3 8-3 9 0 4 1 5 6 3 10-4 2-14 2-18 0z"/>
  ${[[-5, -10], [0, -14], [4, -9], [-1, -8], [6, -13]].map(([a, b]) => `<circle class="${fruit} o" cx="${a}" cy="${b}" r="1.6"/>`).join('')}</g></g>`;
/** palma */
export const palm = (x: number, y: number, s = 1, d = 0) => `<g ${T(x, y, s)}><path class="c-wood o" d="M-1 0q1-12-1-24h2q2 12 1 24z"/><g class="a-sway"${dl(d)}><path class="c-green2 o" d="M0-24c-5-2-10 0-12 3 4-2 8-2 11-2-5 1-8 4-9 8 3-3 6-5 9-6 0 4-1 7-2 9 3-2 4-6 4-9 3 2 5 5 6 8 1-4-1-7-4-9 4 0 8 1 10 3-2-4-7-6-13-5z"/></g></g>`;
/** świerk albo modrzew w górach */
export const fir = (x: number, y: number, s = 1, d = 0) => `<g ${T(x, y, s)}><path class="c-wood o" d="M-.8 0v-4h1.6v4z"/><g class="a-sway"${dl(d)}><path class="c-pine o" d="M0-26l5 8h-2.4l4.4 7h-2.6l5 7h-18.8l5-7h-2.6l4.4-7h-2.4z"/></g></g>`;
/** rząd winorośli na palikach, w perspektywie od (x, y) w prawo na długość `w` */
export const vines = (x: number, y: number, w: number, n = 6, c = 'c-vine') => `<path class="c-wood o" d="M${x} ${y}h${w}v.8h-${w}z"/>${Array.from({ length: n }, (_, i) => {
  const vx = x + 2 + (i * (w - 4)) / Math.max(1, n - 1);
  return `<path class="l" d="M${vx} ${y}v-6"/><path class="${c} o" d="M${vx - 3} ${y - 4}c0-3 2-4 3-4s3 1 3 4c-1 1.4-5 1.4-6 0z"/>`;
}).join('')}`;
/** grono winogron */
export const grapes = (x: number, y: number, s = 1, c = 'c-grape') => `<g ${T(x, y, s)}>${[[0, 0], [-1.6, -2.4], [1.6, -2.4], [0, -4.6], [-3, -4.8], [3, -4.8], [-1.6, -7], [1.6, -7]].map(([a, b]) => `<circle class="${c} o" cx="${a}" cy="${b}" r="1.5"/>`).join('')}<path class="c-leaf o" d="M0-8.5c2-2 5-1 5 1-2 1-4 1-5-1z"/></g>`;

/* ---------- zwierzęta ---------- */
/** krowa; `c`: sierść (c-cow biała z łatami, c-white biała bez łat, c-brown brązowa, c-grey szara), `patch`: łaty */
export const cow = (x: number, y: number, s = 1, f = 1, d = 0, c = 'c-cow', patch = true) => `<g ${T(x, y, s, f)}><g class="a-graze"${dl(d)}><path class="${c} o" d="M-9-9h14c2 0 3 1 3 3v4c0 1-1 2-2 2H-8c-2 0-3-1-3-3v-3c0-2 1-3 2-3z"/>
  ${patch ? '<path class="c-dark o" d="M-6-9h4l-1 4h-4zM2-6l3 1-1 3-3-1z"/>' : ''}<path class="${c} o" d="M8-8l5 1 1 5-2 1-5-1z"/><path class="c-dark o" d="M12.5-2.5l1.6.2v1.4l-1.8-.2z"/><path class="l" d="M-8 0v4M-4 0v4M3 0v4M6 0v4"/></g></g>`;
/** owca; `face`: kolor głowy (c-dark ciemna, c-sheep biała) */
export const sheep = (x: number, y: number, s = 1, f = 1, d = 0, face = 'c-dark') => `<g ${T(x, y, s, f)}><g class="a-graze"${dl(d)}><path class="c-sheep o" d="M-6 -3c-1-4 3-6 5-5 2-3 6-2 7 1 3 0 4 4 2 6-1 2-3 2-4 1-2 2-5 2-7 0-2 1-4 0-3-3z"/><path class="${face} o" d="M5 -5c2-1 4 0 4 2s-2 3-3 2z"/><path class="l" d="M-3 0v3M3 0v3"/></g></g>`;
/** koza z rogami */
export const goat = (x: number, y: number, s = 1, f = 1, d = 0) => `<g ${T(x, y, s, f)}><g class="a-graze"${dl(d)}><path class="c-brown o" d="M-7-8h11c2 0 3 1 3 3v2c0 1-1 2-2 2h-11c-2 0-3-1-3-3v-1c0-2 1-3 2-3z"/><path class="c-brown o" d="M6-7l3-4 3 1-1 5-3 1z"/><path class="l" d="M9-11c1-2 3-3 4-2M-6-1v4M-3-1v4M2-1v4M5-1v4M11-6l1 2"/></g></g>`;
/** świnia */
export const pig = (x: number, y: number, s = 1, f = 1, d = 0, c = 'c-pig') => `<g ${T(x, y, s, f)}><g class="a-graze"${dl(d)}><path class="${c} o" d="M-8-3c0-4 4-6 9-6s8 2 9 5l2 1v3h-2c-1 1-3 2-9 2s-9-1-9-5z"/><path class="${c} o" d="M5-8l2-3 1 3z"/><circle class="c-dark" cx="8" cy="-5" r=".6"/><path class="l" d="M-6 1v2.6M-2 1v2.6M3 1v2.6M6 1v2.6M-8-4c-2 0-2-2-1-2"/></g></g>`;
/** bawolica: ciemna, z rogami zagiętymi do tyłu */
export const buffalo = (x: number, y: number, s = 1, f = 1, d = 0) => `<g ${T(x, y, s, f)}><g class="a-graze"${dl(d)}><path class="c-buffalo o" d="M-9-9h14c2 0 3 1 3 3v4c0 1-1 2-2 2H-8c-2 0-3-1-3-3v-3c0-2 1-3 2-3z"/><path class="c-buffalo o" d="M8-8l5 1 1 5-2 1-5-1z"/><path class="l" d="M9-8c-1-3 2-5 5-3M-8 0v4M-4 0v4M3 0v4M6 0v4"/></g></g>`;
/** koń z jeźdźcem (butteri w Maremmie) */
export const rider = (x: number, y: number, s = 1, f = 1) => `<g ${T(x, y, s, f)}><path class="c-brown o" d="M-8-10h13l4-4 3 1-1 4-4 3v1c0 1-1 2-2 2H-8c-2 0-3-1-3-3v-1c0-2 1-3 3-3z"/><path class="l" d="M-8-4v8M-5-4v8M3-4v8M6-4v8M-10-9l-3 4"/>
  <path class="c-dark o" d="M-3-11l-1-7h4l1 7z"/><circle class="c-pork o" cx="-2" cy="-20" r="2"/><path class="c-dark o" d="M-5.4-21.4h6.8l-1-1.4h-4.8z"/><path class="l" d="M0-16l9 9"/></g>`;

/* ---------- zabudowa ---------- */
/** dom: ściana `wall` w × h, dach dwuspadowy `roof`, okno i drzwi */
export const house = (x: number, y: number, w: number, h: number, wall = 'c-stone', roof = 'c-roof', door = true) => `<path class="${wall} o" d="M${x} ${y}v-${h}h${w}v${h}z"/><path class="${roof} o" d="M${x - 1.6} ${y - h + 0.4}l${w / 2 + 1.6}-${Math.min(7, w * 0.36)} ${w / 2 + 1.6} ${Math.min(7, w * 0.36)}z"/>
  <path class="c-dark o" d="M${x + w * 0.2} ${y - h * 0.66}h${Math.max(2, w * 0.16)}v${Math.max(2.4, h * 0.2)}h-${Math.max(2, w * 0.16)}z${w > 12 ? `M${x + w * 0.64} ${y - h * 0.66}h${Math.max(2, w * 0.16)}v${Math.max(2.4, h * 0.2)}h-${Math.max(2, w * 0.16)}z` : ''}"/>${door ? `<path class="c-dark o" d="M${x + w * 0.42} ${y}v-${Math.min(h * 0.4, 6)}h${Math.max(2.6, w * 0.18)}v${Math.min(h * 0.4, 6)}z"/>` : ''}`;
/** płaski dom (południe): ściana i gzyms, bez dachu spadzistego */
export const flatHouse = (x: number, y: number, w: number, h: number, wall = 'c-lime') => `<path class="${wall} o" d="M${x} ${y}v-${h}h${w}v${h}z"/><path class="c-stone2 o" d="M${x - 0.6} ${y - h}h${w + 1.2}v1.2h-${w + 1.2}z"/><path class="c-dark o" d="M${x + w * 0.3} ${y}v-${Math.min(5, h * 0.45)}h${Math.max(2.4, w * 0.22)}v${Math.min(5, h * 0.45)}z"/>`;
/** dzwonnica: wieża z oknami dzwonu i dachem; `top`: 'pyr' ostrosłup, 'flat' blanki, 'dome' kopułka */
export const tower = (x: number, y: number, w: number, h: number, wall = 'c-stone', top: 'pyr' | 'flat' | 'dome' = 'pyr', roof = 'c-roof') => `<path class="${wall} o" d="M${x} ${y}v-${h}h${w}v${h}z"/>
  <path class="c-dark o" d="M${x + w * 0.3} ${y - h + 5}a${w * 0.2} ${w * 0.2} 0 01${w * 0.4} 0v${w * 0.5}h-${w * 0.4}z"/>${top === 'pyr' ? `<path class="${roof} o" d="M${x - 0.8} ${y - h}l${w / 2 + 0.8}-${w * 1.1} ${w / 2 + 0.8} ${w * 1.1}z"/>`
  : top === 'dome' ? `<path class="${roof} o" d="M${x} ${y - h}a${w / 2} ${w * 0.6} 0 01${w} 0z"/>` : `<path class="${wall} o" d="M${x - 0.8} ${y - h}v-2.6h${w * 0.2}v1.4h${w * 0.2}v-1.4h${w * 0.2}v1.4h${w * 0.2}v-1.4h${w * 0.2 + 1.6}v2.6z"/>`}`;
/** kopuła na bębnie (katedra) */
export const dome = (cx: number, y: number, r: number, wall = 'c-stone', cap = 'c-roof') => `<path class="${wall} o" d="M${cx - r * 0.8} ${y}v-${r * 0.7}h${r * 1.6}v${r * 0.7}z"/><path class="${cap} o" d="M${cx - r} ${y - r * 0.7}a${r} ${r * 1.1} 0 01${r * 2} 0z"/><path class="${wall} o" d="M${cx - 1} ${y - r * 1.8}h2v-2h-2z"/><path class="l" d="M${cx - r * 0.5} ${y - r * 0.8}q${r * 0.5}-${r} ${r * 0.5}-${r * 1.05}M${cx + r * 0.5} ${y - r * 0.8}q-${r * 0.5}-${r} -${r * 0.5}-${r * 1.05}"/>`;
/** trullo: biała okrągła ściana i szary stożek kamieni z białym szczytem */
export const trullo = (x: number, y: number, s = 1) => `<g ${T(x, y, s)}><path class="c-lime o" d="M-8 0v-9h16v9z"/><path class="c-trullo o" d="M-9-9L0-25 9-9z"/><path class="l" d="M-6-13h12M-4-17h8M-2-21h4"/><path class="c-lime o" d="M-1.4-25l1.4-3.4 1.4 3.4z"/><circle class="c-lime o" cx="0" cy="-29.4" r="1.2"/><path class="c-dark o" d="M-2 0v-5a2 2 0 014 0v5z"/></g>`;
/** mur z kamienia na sucho od x do x + w */
export const dryWall = (x: number, y: number, w: number, h = 3) => `<path class="c-stone2 o" d="M${x} ${y}v-${h}h${w}v${h}z"/><path class="l" d="${Array.from({ length: Math.floor(w / 4) }, (_, i) => `M${x + 2 + i * 4} ${y - (i % 2 ? h : h / 2)}v${h / 2}`).join('')}M${x} ${y - h / 2}h${w}"/>`;
/** płot z żerdzi */
export const fence = (x: number, y: number, w: number) => `<path class="l" d="M${x} ${y - 3}h${w}M${x} ${y - 1.4}h${w}${Array.from({ length: Math.floor(w / 5) + 1 }, (_, i) => `M${x + i * 5} ${y}v-4.4`).join('')}"/>`;

/* ---------- woda ---------- */
export const sea = (y: number, x0 = 0, x1 = 100) => `<path class="c-water o" d="M${x0} 80V${y}c${(x1 - x0) * 0.25}-1.6 ${(x1 - x0) * 0.5}-1.6 ${(x1 - x0) * 0.75} 0s${(x1 - x0) * 0.2} 1.6 ${(x1 - x0) * 0.25} 0V80z"/>`;
export const ripples = (pts: number[][]) => `<path class="lw a-ripple" d="${pts.map(([x, y, w = 7]) => `M${x} ${y}h${w}`).join('')}"/>`;
/** łódka rybacka z masztem albo bez */
export const boat = (x: number, y: number, s = 1, f = 1, hull = 'c-wood', stripe = 'c-red', d = 0) => `<g ${T(x, y, s, f)}><g class="a-bob"${dl(d)}><path class="${hull} o" d="M-11 0h22l-3 4.4H-8z"/><path class="${stripe} o" d="M-11 0h22v1.2H-11z"/><path class="c-white o" d="M-3 0V-2h7v2z"/></g></g>`;
/** łódź z żaglem łacińskim */
export const sailboat = (x: number, y: number, s = 1, f = 1, d = 0) => `<g ${T(x, y, s, f)}><g class="a-bob"${dl(d)}><path class="c-wood o" d="M-10 0h20l-4 4H-6z"/><path class="c-white o" d="M-1 0V-18L11-1z"/><path class="l" d="M-1 0v-18"/></g></g>`;

/* ---------- jedzenie i sprzęty ---------- */
/** krąg sera (z boku): szerokość w, wysokość h */
export const wheel = (x: number, y: number, w = 12, h = 5, c = 'c-cheese') => `<path class="${c} o" d="M${x} ${y - 1}v-${h - 2}c0-1 ${w * 0.25}-2 ${w / 2}-2s${w / 2} 1 ${w / 2} 2v${h - 2}c0 1-${w * 0.25} 2-${w / 2} 2s-${w / 2}-1-${w / 2}-2z"/><path class="l" d="M${x} ${y - h + 1}c0 1 ${w * 0.25} 2 ${w / 2} 2s${w / 2}-1 ${w / 2}-2"/>`;
/** regał z kręgami sera: `cols` × `rows` na półkach */
export const cheeseShelf = (x: number, y: number, cols: number, rows: number, w = 9, h = 4, c = 'c-cheese') => {
  let o = `<path class="c-wood o" d="M${x - 1.4} ${y}v-${rows * (h + 2.4) + 1.6}h1.4v${rows * (h + 2.4) + 1.6}zM${x + cols * (w + 1.4)} ${y}v-${rows * (h + 2.4) + 1.6}h1.4v${rows * (h + 2.4) + 1.6}z"/>`;
  for (let r = 0; r < rows; r++) {
    const yy = y - r * (h + 2.4);
    o += `<path class="c-wood o" d="M${x - 1.4} ${yy}h${cols * (w + 1.4) + 2.8}v-1.2h-${cols * (w + 1.4) + 2.8}z"/>`;
    for (let i = 0; i < cols; i++) o += wheel(x + i * (w + 1.4), yy - 1.2, w, h, c);
  }
  return o;
};
/** belka na dwóch słupkach z zawieszonymi rzeczami: `item(x, y)` rysuje jedną rzecz pod punktem zawieszenia */
export const beam = (x: number, y: number, w: number, h: number, xs: number[], item: (x: number, y: number) => string, swing = true) => `<path class="c-wood o" d="M${x} ${y - h}h${w}v1.4h-${w}zM${x} ${y}v-${h}h1.4v${h}zM${x + w - 1.4} ${y}v-${h}h1.4v${h}z"/>${xs.map((ix, i) => `<g${swing ? ` class="a-swing" style="animation-delay:${-i * 0.6}s"` : ''}><path class="l" d="M${ix} ${y - h + 1.4}v1.6"/>${item(ix, y - h + 3)}</g>`).join('')}`;
/** salami (wisi od punktu) */
export const salame = (x: number, y: number, c = 'c-salame', len = 10) => `<path class="${c} o" d="M${x - 1.8} ${y + 1}c0-1 .8-1.4 1.8-1.4s1.8.4 1.8 1.4v${len - 2}c0 1.4-.8 2.4-1.8 2.4s-1.8-1-1.8-2.4z"/><path class="l" d="M${x - 1.8} ${y + len * 0.4}h3.6M${x - 1.8} ${y + len * 0.7}h3.6"/>`;
/** szynka (prosciutto): gruszka zwężona ku górze, z kostką */
export const ham = (x: number, y: number, s = 1) => `<g ${T(x, y, s)}><path class="c-ham o" d="M-1 0h2l1 3c3 2 5 6 5 10 0 4-3 6-7 6s-7-2-7-6c0-4 2-8 5-10z"/><path class="c-fat o" d="M-6 13c0 3 2.6 5 6 5s6-2 6-5c-1 2-3 3-6 3s-5-1-6-3z"/><path class="c-white o" d="M-.8 0h1.6v-2h-1.6z"/></g>`;
/** caciocavallo w parze na sznurku */
export const caciocavallo = (x: number, y: number) => `<path class="c-cheese o" d="M${x} ${y}c-1.8 0-2.6 1.6-2.2 3.4.4 1.6-1.2 2.6-1.2 4.6 0 2.4 1.6 3.6 3.4 3.6s3.4-1.2 3.4-3.6c0-2-1.6-3-1.2-4.6.4-1.8-.4-3.4-2.2-3.4z"/>`;
/** beczka leżąca: środek (x, y), promień r */
export const barrel = (x: number, y: number, r = 5, c = 'c-wood') => `<ellipse class="${c} o" cx="${x}" cy="${y}" rx="${r * 1.2}" ry="${r}"/><path class="l" d="M${x - r * 0.5} ${y - r * 0.95}v${r * 1.9}M${x + r * 0.5} ${y - r * 0.95}v${r * 1.9}"/><ellipse class="c-stone2 o" cx="${x - r * 1.1}" cy="${y}" rx="${r * 0.3}" ry="${r * 0.8}"/>`;
/** piec chlebowy z kopułą i ogniem w otworze */
export const oven = (x: number, y: number, w = 26, h = 16, c = 'c-stone2') => `<path class="${c} o" d="M${x} ${y}c0-${h * 1.2} ${w * 0.2}-${h * 1.6} ${w / 2}-${h * 1.6}s${w / 2} ${h * 0.4} ${w / 2} ${h * 1.6}z"/><path class="l" d="M${x + w * 0.12} ${y - h * 0.6}c${w * 0.2}-${h * 0.15} ${w * 0.56}-${h * 0.15} ${w * 0.76} 0"/>
  <path class="c-dark o" d="M${x + w * 0.34} ${y}v-${h * 0.4}a${w * 0.16} ${w * 0.16} 0 01${w * 0.32} 0v${h * 0.4}z"/><g class="a-flame"><path class="c-fire o" d="M${x + w * 0.38} ${y}c0-${h * 0.24} ${w * 0.06}-${h * 0.36} ${w * 0.12}-${h * 0.46} ${w * 0.04} ${h * 0.14} ${w * 0.08} ${h * 0.16} ${w * 0.1} ${h * 0.24} ${w * 0.02}-${h * 0.1} ${w * 0.04}-${h * 0.14} ${w * 0.04}-${h * 0.14} ${w * 0.02} ${h * 0.12} 0 ${h * 0.28}-${w * 0.02} ${h * 0.36}z"/></g>`;
/** kocioł na trójnogu nad ogniem */
export const cauldron = (x: number, y: number, s = 1, c = 'c-copper') => `<g ${T(x, y, s)}><path class="l" d="M-9 0l9-20 9 20M0-20v4"/><path class="${c} o" d="M-7-14h14c0 6-3 9-7 9s-7-3-7-9z"/><path class="c-copper2 o" d="M-7.6-15h15.2v1.6H-7.6z"/>
  <g class="a-flame"><path class="c-fire o" d="M-5 0c-1-3 1-5 3-6 0 2 1 2 2 3 0-2 2-3 3-4 0 3 2 4 1 7z"/></g><g class="a-flame2"><path class="c-flame o" d="M-2 0c0-2 1-3 2-3.6 0 1.4 1 2 1 3.6z"/></g></g>`;
/** stół z obrusem: blat od x na szerokość w */
export const table = (x: number, y: number, w: number, cloth = 'c-white', h = 8) => `<path class="c-wood o" d="M${x + 1} ${y}v-${h}h1.6v${h}zM${x + w - 2.6} ${y}v-${h}h1.6v${h}z"/><path class="${cloth} o" d="M${x} ${y - h}h${w}v-1.6h-${w}z"/><path class="${cloth} o" d="M${x} ${y - h + 0.2}h${w}l-.8 2.6h-${w - 1.6}z"/>`;
/** markiza w paski nad straganem albo sklepem: od x na szerokość w */
export const awning = (x: number, y: number, w: number, a = 'c-red', b = 'c-white') => {
  const n = Math.max(3, Math.round(w / 4.6)), t = w / n, bt = (w - 4) / n;
  return `<path class="${a} o" d="M${x} ${y}h${w}l-2 5.6h-${w - 4}z"/>${Array.from({ length: n }, (_, i) => (i % 2 ? `<path class="${b} o" d="M${x + i * t} ${y}h${t}L${x + 2 + (i + 1) * bt} ${y + 5.6}h-${bt}z"/>` : '')).join('')}`;
};
/** skrzynka z warzywami: `c` kolor zawartości */
export const crate = (x: number, y: number, w = 10, c = 'c-leaf') => `<path class="${c} o" d="M${x + 0.6} ${y - 4}c0-2 ${w * 0.2}-3 ${w / 2}-3s${w / 2 - 0.6} 1 ${w / 2 - 0.6} 3z"/><path class="c-wood o" d="M${x} ${y}v-4.4h${w}v4.4z"/><path class="l" d="M${x} ${y - 2.2}h${w}"/>`;
/** bochenek chleba (okrągły) */
export const loaf = (x: number, y: number, w = 8, c = 'c-bread') => `<path class="${c} o" d="M${x - w / 2} ${y}c0-${w * 0.5} ${w * 0.2}-${w * 0.62} ${w / 2}-${w * 0.62}s${w / 2} ${w * 0.12} ${w / 2} ${w * 0.62}z"/><path class="l" d="M${x - w * 0.2} ${y - w * 0.4}l${w * 0.12} ${w * 0.16}M${x + w * 0.06} ${y - w * 0.46}l${w * 0.12} ${w * 0.16}"/>`;
/** ludzik: stoi w (x, y), `c` ubranie, `arm`: rysunek ramienia ('up', 'out', 'down') */
export const person = (x: number, y: number, s = 1, c = 'c-dark', arm: 'up' | 'out' | 'down' = 'down', hat = '') => `<g ${T(x, y, s)}><path class="${c} o" d="M-3 0l.6-11h4.8L3 0h-2l-1-7-1 7z"/><path class="${c} o" d="M-3.4-10.6l.6-6.4c.6-1.2 5-1.2 5.6 0l.6 6.4z"/><circle class="c-pork o" cx="0" cy="-19.4" r="2.2"/>
  <path class="l" d="${arm === 'up' ? 'M2.6-16l3-5' : arm === 'out' ? 'M2.6-16l5 2' : 'M2.6-16l1 6'}"/>${hat ? `<path class="${hat} o" d="M-3-20.6h6l-1-1.8h-4z"/>` : ''}</g>`;
/** góra ze śniegiem na szczycie */
export const mountain = (x: number, y: number, w: number, h: number, c = 'c-rockg', snow = true) => `<path class="${c} o" d="M${x} ${y}l${w * 0.5}-${h} ${w * 0.5} ${h}z"/>${snow ? `<path class="c-snow o" d="M${x + w * 0.5 - w * 0.16} ${y - h * 0.68}l${w * 0.16}-${h * 0.32} ${w * 0.16} ${h * 0.32}-${w * 0.06} ${h * 0.08}-${w * 0.05}-${h * 0.06}-${w * 0.05} ${h * 0.08}-${w * 0.05}-${h * 0.07}z"/>` : ''}`;
/** pole w bruzdach: wypełnienie `c` i linie bruzd */
export const field = (d: string, c = 'c-wheat', lines = '') => `<path class="${c} o" d="${d}"/>${lines ? `<path class="l" d="${lines}"/>` : ''}`;
/** łan zboża: kłosy w rzędzie od x na szerokość w */
export const wheat = (x: number, y: number, w: number, n = 8, d = 0) => `<g class="a-sway"${dl(d)}>${Array.from({ length: n }, (_, i) => { const ix = x + (i * w) / Math.max(1, n - 1);
  return `<path class="l" d="M${ix} ${y}v-7"/><path class="c-wheat o" d="M${ix} ${y - 6}c-1.2-1-1.2-4 0-5.4 1.2 1.4 1.2 4.4 0 5.4z"/>`; }).join('')}</g>`;
/** flaga na maszcie (kolory `a`, `b`, `c` pasów pionowych) */
export const flag = (x: number, y: number, a = 'c-green', b = 'c-white', c = 'c-red') => `<path class="l" d="M${x} ${y}v-9"/><g class="a-flag"><path class="${a} o" d="M${x + 0.5} ${y - 9}h2.6v5h-2.6z"/><path class="${b} o" d="M${x + 3.1} ${y - 9}h2.6v5h-2.6z"/><path class="${c} o" d="M${x + 5.7} ${y - 9}h2.6v5h-2.6z"/></g>`;

/** punkty [długość, szerokość] na km mapy regionu (ta sama projekcja co metrics() w index.ts) i ścieżka wielokąta z nich */
export function lonlat(center: number[]) {
  const KM_LAT = 110.99, KM_LON = 111.32 * Math.cos((center[0] * Math.PI) / 180);
  const P = (lon: number, lat: number): [number, number] => [(lon - center[1]) * KM_LON, -(lat - center[0]) * KM_LAT];
  const poly = (pts: number[][]) => 'M' + pts.map(([lon, lat]) => P(lon, lat).map((v) => v.toFixed(1)).join(' ')).join('L') + 'z';
  return { P, poly };
}
