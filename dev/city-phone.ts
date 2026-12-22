// Prototyp na telefon: połączenie wariantów A i C z dev/city-views.ts.
// U góry przyklejona plansza z równych klocków 40×40 voxeli, malowana silnikiem plansz (engine.ts) w natywnej rozdzielczości:
// działki to prawdziwe działki miasta przeniesione na pola według kierunku świata, a środek to kafel główny miasta
// zmniejszony 3:1 w voxelach (120 → 40). Pod planszą karty miejsc z daniami; numer na klocku = numer karty.
// Parametr adresu: ?city=milano (domyślnie). Strona jest w buildzie (vite.config.ts), żeby dało się ją sprawdzić na telefonie.
// ?centre=2: miasto zajmuje 2×2 pola (86 voxeli) i jest wycinkiem kafla głównego 1:1, bez zmniejszania;
// wokół niego 12 pól w siatce 4×4. Okno wycinka dobiera się samo (najwyższa zabudowa i miejsca z daniami),
// można je wymusić przez ?cx=0..34&cy=0..34.
// ?view=postcard (wariant C z dev/city-views.ts): u góry przyklejone okno (280 px, ?h=150..420) na scenę: miasto w skali 1:1
// (cały kafel główny), a wokół niego obrazki działek rozstawione jak na planszy, tylko dalej od miasta, żeby się nie zasłaniały.
// Pod oknem karty miejsc. Przy przewijaniu okno przesuwa się i przybliża do miejsca z karty pod nim (działka albo punkt w mieście);
// na samej górze wraca do widoku miasta. Dotknięcie okna otwiera miasto z bliska.
import { dishes, ICONS, iconFor, catVars } from '../src/data';
import { CITIES } from '../src/explainers/capitals/cities';
import { BOARDLESS, CAPITAL_IDS, CAPITAL_NAMES, CAPITAL_OF_REGION, type CapitalId } from '../src/explainers/capitals/members';
import { PLOT_WHERE } from '../src/explainers/capitals/plot-geo';
import { createWorld, buildList, renderPlotSprites, createBoard, WN, ZMIN, ZMAX, SLOT, SAT, MO, N, W, H, type TagInfo, type Board } from '../src/explainers/capitals/engine';
import { shieldSvg } from '../src/explainers/capitals/shields';
import { REGION_CAPITALS } from '../src/region-capitals';
// tylko stolice z planszą 3×3 (Aosta, Trento, Triest i Ankona mają samą mapę z papieru)
const BOARD_IDS = CAPITAL_IDS.filter((c) => !BOARDLESS.includes(c));

const q = new URLSearchParams(location.search);
const cityId: CapitalId = BOARD_IDS.includes(q.get('city') as CapitalId) ? (q.get('city') as CapitalId) : 'milano';
const city = CITIES[cityId], NAME = CAPITAL_NAMES[cityId];
const $ = (id: string) => document.getElementById(id)!;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const short = (t: TagInfo) => t.name.split(' · ')[0];

/* ---------- miejsca: kierunek i odległość ---------- */
const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
const octant = (deg: number) => Math.round(deg / 45) % 8;
const region = Object.entries(CAPITAL_OF_REGION).find(([, c]) => c === cityId)![0];
const home = REGION_CAPITALS[region].coords, where = PLOT_WHERE[cityId] ?? {};
interface Place { tag: number; t: TagInfo; km: number; deg: number; out: boolean; cell?: [number, number]; num?: number }
const places: Place[] = city.tags.map((t, i) => {
  const at = where[t.id];
  if (!at) return { tag: i + 1, t, km: 0, deg: 0, out: false };
  const dx = (at[0] - home[0]) * 111.32 * Math.cos((home[1] * Math.PI) / 180), dy = (at[1] - home[1]) * 110.57;
  return { tag: i + 1, t, km: Math.hypot(dx, dy), deg: ((Math.atan2(dx, dy) * 180) / Math.PI + 360) % 360, out: true };
}).filter((p) => p.t.chip !== false);

/* ---------- świat: źródłowa plansza miasta ---------- */
const NN = WN * WN, NZ = ZMAX - ZMIN;
const I = (x: number, y: number, z: number) => (z - ZMIN) * NN + y * WN + x;
// rzut jak w engine.ts (OX, OY): X = OX + (x - y)*2, Y = OY + (x + y) - 2(z + 1)
const OX = 456, OY = 44;
const sx = (x: number, y: number) => OX + (x - y) * 2, sy = (x: number, y: number, z = 0) => OY + (x + y) - 2 * (z + 1);

const TAGS: (TagInfo | null)[] = [null, ...city.tags];
const src = createWorld(TAGS);
city.build(src.w);
// która działka planszy (kolumna, wiersz) należy do którego miejsca: najczęstszy tag na powierzchni działki
const slotOf = new Map<number, [number, number]>();
for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
  if (i === 1 && j === 1) continue;
  const cnt = new Map<number, number>();
  for (let y = 0; y < SAT; y++) for (let x = 0; x < SAT; x++) { const t = src.tagG[I(SLOT[i] + x, SLOT[j] + y, 0)]; if (t) cnt.set(t, (cnt.get(t) ?? 0) + 1); }
  const best = [...cnt.entries()].sort((a, b) => b[1] - a[1])[0];
  if (best && best[1] > 200) slotOf.set(best[0], [i, j]);
}

/* ---------- układ pól: 5×5 pól po 40 voxeli z przerwą 6 (5·40 + 4·6 = 224 = bok świata) ---------- */
// Osie silnika: x rośnie na południe, y na zachód (północ ↖, wschód ↗ na ekranie).
const CELL = 40, STEP = 46, C0 = 2;
const POST = q.get('view') === 'postcard';
const BIG = POST || q.get('centre') === '2';
// duży środek: siatka 5×5 od zera, miasto na polach 2..3 × 2..3, pierścień działek na polach 1..4.
// Rząd i kolumna 0 leżą za pierścieniem: trafia tam działka, którą wysokie miasto zasłania (patrz niżej).
const CSIZE = POST ? N : BIG ? STEP + CELL : CELL;
const CENTRE: [number, number] = BIG ? [2, 2] : [0, 0];
const OCT: [number, number][] = [[-1, 0], [-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1]];
const taken = new Set<string>(BIG ? ['2,2', '2,3', '3,2', '3,3'] : ['0,0']);
const free = (c: [number, number]) => !taken.has(`${c[0]},${c[1]}`);
const take = (p: Place, c: [number, number]) => { taken.add(`${c[0]},${c[1]}`); p.cell = c; };
// najpierw miejsca za miastem, od najbliższego: pole obok miasta w ich kierunku, a gdy zajęte, pole dalej w tym samym kierunku
// duży środek: 12 pól pierścienia, każde ma swój kierunek od środka planszy; miejsce bierze wolne pole o najbliższym kierunku
const RING: [number, number][] = [];
for (let i = 1; i < 5; i++) for (let j = 1; j < 5; j++) if (i === 1 || i === 4 || j === 1 || j === 4) RING.push([i, j]);
const bearing = (c: [number, number]) => ((Math.atan2(-(c[1] - 2.5), -(c[0] - 2.5)) * 180) / Math.PI + 360) % 360;
const turn = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);
for (const p of places.filter((x) => !POST && x.out && slotOf.has(x.tag)).sort((a, b) => a.km - b.km)) {
  if (BIG) { take(p, RING.filter(free).sort((a, b) => turn(bearing(a), p.deg) - turn(bearing(b), p.deg))[0]); continue; }
  const o = octant(p.deg), near = (k: number) => OCT[(o + k + 8) % 8], ring = [0, 1, -1, 2, -2, 3, -3, 4];
  const tries: [number, number][] = [OCT[o], [OCT[o][0] * 2, OCT[o][1] * 2], ...ring.slice(1).map(near), ...ring.slice(1).map((k) => [near(k)[0] * 2, near(k)[1] * 2] as [number, number])];
  take(p, tries.find(free)!);
}
// działki w mieście (np. piekarnia panettone): wolne pole obok miasta, najchętniej z przodu planszy
for (const p of places.filter((x) => !POST && !x.out && slotOf.has(x.tag))) {
  const c = BIG ? RING.filter(free).sort((a, b) => b[0] + b[1] - a[0] - a[1])[0]
    : ([[1, 1], [1, 0], [0, 1], [1, -1], [-1, 1], [0, -1], [-1, 0], [-1, -1]] as [number, number][]).find(free);
  if (c) take(p, c);
}

const vox = new Uint16Array(NN * NZ), tg = new Uint8Array(NN * NZ);
const origin = (c: [number, number]): [number, number] => POST ? [MO, MO] : BIG ? [c[0] * STEP, c[1] * STEP] : [(C0 + c[0]) * STEP, (C0 + c[1]) * STEP];
// działki: kopia voxel w voxel (z gruntem i całą wysokością); wołane po środku, bo duży środek może jeszcze przesunąć działki
function copyPlots() {
  for (const p of places) {
    if (!p.cell) continue;
    const [i, j] = slotOf.get(p.tag)!, [ox, oy] = origin(p.cell);
    for (let z = ZMIN; z < ZMAX; z++) for (let y = 0; y < CELL; y++) for (let x = 0; x < CELL; x++) {
      const a = I(SLOT[i] + x, SLOT[j] + y, z), b = I(ox + x, oy + y, z);
      if (src.vox[a]) { vox[b] = src.vox[a]; tg[b] = src.tagG[a]; }
    }
  }
}
// środek: kafel główny 120×120 zmniejszony 3:1. Powierzchnia = najczęstszy materiał z 3×3 kolumn,
// wyżej każdy voxel to kostka 3×3×3 źródła: pełny, gdy zajęta jest co najmniej jej trzecia część.
if (BIG) {
  // duży środek: wycinek 86×86 kafla głównego voxel w voxel. Okno o największej sumie (wysokość zabudowy + premia za miejsca z daniami).
  const [ox, oy] = origin(CENTRE), M = N - CSIZE, S1 = N + 1, sat = new Float64Array(S1 * S1);
  for (let v = 0; v < N; v++) for (let u = 0; u < N; u++) {
    let top = 0, tagged = 0;
    for (let z = ZMAX - 1; z >= 1; z--) { const k = I(MO + u, MO + v, z); if (src.vox[k]) { if (!top) top = z; if (src.tagG[k]) { tagged = 1; break; } } }
    sat[(v + 1) * S1 + u + 1] = top + tagged * 30 + sat[v * S1 + u + 1] + sat[(v + 1) * S1 + u] - sat[v * S1 + u];
  }
  const sum = (u: number, v: number) => sat[(v + CSIZE) * S1 + u + CSIZE] - sat[v * S1 + u + CSIZE] - sat[(v + CSIZE) * S1 + u] + sat[v * S1 + u];
  let u0 = M >> 1, v0 = M >> 1, best = sum(u0, v0);
  for (let v = 0; v <= M; v++) for (let u = 0; u <= M; u++) { const s = sum(u, v); if (s > best) { best = s; u0 = u; v0 = v; } }
  const clampM = (s: string | null, d: number) => (s === null || isNaN(+s) ? d : Math.max(0, Math.min(M, Math.round(+s))));
  u0 = clampM(q.get('cx'), u0); v0 = clampM(q.get('cy'), v0);
  console.info(`centre crop: cx=${u0} cy=${v0}`);
  for (let z = ZMIN; z < ZMAX; z++) for (let y = 0; y < CSIZE; y++) for (let x = 0; x < CSIZE; x++) {
    const a = I(MO + u0 + x, MO + v0 + y, z), b = I(ox + x, oy + y, z);
    vox[b] = src.vox[a]; tg[b] = src.tagG[a];
  }
} else {
  const [ox, oy] = origin([0, 0]), N3 = 3;
  const mode = (arr: number[]) => { const m = new Map<number, number>(); let best = 0, bn = 0; for (const v of arr) { const n = (m.get(v) ?? 0) + 1; m.set(v, n); if (n > bn) { bn = n; best = v; } } return best; };
  for (let v = 0; v < CELL; v++) for (let u = 0; u < CELL; u++) {
    const x0 = MO + u * N3, y0 = MO + v * N3;
    // powierzchnia (kanały w Wenecji leżą niżej: bierzemy najwyższy voxel do z = -2)
    const surf: number[] = [], st: number[] = [];
    for (let dy = 0; dy < N3; dy++) for (let dx = 0; dx < N3; dx++) for (let z = 0; z >= -2; z--) {
      const m = src.vox[I(x0 + dx, y0 + dy, z)]; if (m) { surf.push(m); st.push(src.tagG[I(x0 + dx, y0 + dy, z)]); break; }
    }
    if (surf.length) { vox[I(ox + u, oy + v, 0)] = mode(surf); tg[I(ox + u, oy + v, 0)] = mode(st); }
    for (let z = -1; z >= -6; z--) vox[I(ox + u, oy + v, z)] = src.vox[I(x0 + 1, y0 + 1, z)];
    for (let zt = 1; zt < Math.floor(ZMAX / N3); zt++) {
      const ms: number[] = [], ts: number[] = [];
      for (let dz = 0; dz < N3; dz++) for (let dy = 0; dy < N3; dy++) for (let dx = 0; dx < N3; dx++) {
        const k = I(x0 + dx, y0 + dy, 1 + (zt - 1) * N3 + dz); if (src.vox[k]) { ms.push(src.vox[k]); ts.push(src.tagG[k]); }
      }
      if (ms.length >= 9) { vox[I(ox + u, oy + v, zt)] = mode(ms); tg[I(ox + u, oy + v, zt)] = mode(ts); }
    }
  }
}
// duży środek: działka z tyłu, którą miasto zasłania w ponad 30%, odsuwa się o jedno pole dalej (o ile tam widać ją lepiej).
// Maska = rzut voxeli miasta na ekran z ich głębią (x + y); voxel działki jest zasłonięty, gdy trafia w maskę i leży głębiej.
if (BIG) {
  const MW = 2 * WN + 2, V0 = 2 * ZMAX, mask = new Int16Array(MW * (2 * WN + V0 + 8)).fill(-1);
  const [cx, cy] = origin(CENTRE);
  for (let z = 1; z < ZMAX; z++) for (let y = cy; y < cy + CSIZE; y++) for (let x = cx; x < cx + CSIZE; x++) {
    if (!vox[I(x, y, z)]) continue;
    const u = x - y + WN, v = x + y - 2 * z + V0, d = x + y;
    for (let dv = 0; dv < 4; dv++) for (let du = -1; du < 1; du++) { const k = (v + dv) * MW + u + du; if (mask[k] < d) mask[k] = d; }
  }
  const hidden = (p: Place, c: [number, number]) => {
    const [i, j] = slotOf.get(p.tag)!, [ox, oy] = origin(c);
    let n = 0, h = 0;
    for (let z = 0; z < ZMAX; z++) for (let y = 0; y < CELL; y++) for (let x = 0; x < CELL; x++) {
      if (!src.vox[I(SLOT[i] + x, SLOT[j] + y, z)]) continue;
      const X = ox + x, Y = oy + y; n++;
      if (mask[(X + Y - 2 * z + V0 + 1) * MW + X - Y + WN] > X + Y) h++;
    }
    return n ? h / n : 0;
  };
  for (const p of places) {
    const c = p.cell;
    if (!c || (c[0] !== 1 && c[1] !== 1)) continue;
    const far: [number, number] = [c[0] === 1 ? 0 : c[0], c[1] === 1 ? 0 : c[1]];
    const a = hidden(p, c);
    if (free(far) && a > 0.3 && hidden(p, far) < a) { console.info(`pushed out: ${p.t.id} (${Math.round(a * 100)}% hidden)`); taken.delete(`${c[0]},${c[1]}`); take(p, far); }
  }
}
copyPlots();

/* ---------- malowanie (dzień, bez ruchu) i przycięcie do zajętych pikseli ---------- */
const L = buildList(vox, tg, [], 0);
const buf = new Uint32Array(W * H), col = L.col[0];
for (let i = 0; i < L.n; i++) {
  const c = i * 5, p0 = L.Y[i] * W + L.X[i], p1 = p0 + W, p2 = p1 + W, p3 = p2 + W;
  buf[p0 - 1] = buf[p0] = buf[p1 - 2] = buf[p1 - 1] = buf[p1] = buf[p1 + 1] = col[c];
  buf[p2 - 2] = buf[p2 - 1] = col[c + 1]; buf[p2] = buf[p2 + 1] = col[c + 3];
  buf[p3 - 2] = buf[p3 - 1] = col[c + 2]; buf[p3] = buf[p3 + 1] = col[c + 4];
}
let bx0 = W, by0 = H, bx1 = 0, by1 = 0;
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (buf[y * W + x]) { if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y; }
const PAD = 14;
bx0 = Math.max(0, bx0 - PAD); by0 = Math.max(0, by0 - PAD - 6); bx1 = Math.min(W - 1, bx1 + PAD); by1 = Math.min(H - 1, by1 + PAD + 14);
const cw = bx1 - bx0 + 1, ch = by1 - by0 + 1;
const cv = $('cv') as unknown as HTMLCanvasElement;
cv.width = cw; cv.height = ch;
{
  const g = cv.getContext('2d')!, im = g.createImageData(cw, ch), dst = new Uint32Array(im.data.buffer);
  for (let y = 0; y < ch; y++) dst.set(buf.subarray((by0 + y) * W + bx0, (by0 + y) * W + bx0 + cw), y * cw);
  g.putImageData(im, 0, 0);
}
cv.setAttribute('aria-label', `${NAME} in the middle, its food places around it in their real direction`);
$('building').hidden = true;

/* ---------- numery: najpierw miejsca za miastem od najbliższego, potem działki w mieście ---------- */
const outs = places.filter((p) => p.cell && p.out).sort((a, b) => a.km - b.km);
const townTiles = places.filter((p) => p.cell && !p.out);
const townRest = places.filter((p) => !p.cell);
[...outs, ...townTiles].forEach((p, i) => { p.num = i + 1; });

/* ---------- nakładka: obszary dotyku, obrysy i numery ---------- */
const svg = $('overlay') as unknown as SVGSVGElement;
svg.setAttribute('viewBox', `${bx0} ${by0} ${cw} ${ch}`);
const SIDE = 14; // grunt pod działką: 6 voxeli = 12 px + krawędź
function cellGeom(c: [number, number], size = CELL) {
  const [ox, oy] = origin(c), x1 = ox + size, y1 = oy + size;
  const T = [sx(ox, oy), sy(ox, oy)], R = [sx(x1, oy), sy(x1, oy)], B = [sx(x1, y1), sy(x1, y1)], Lp = [sx(ox, y1), sy(ox, y1)];
  return { T, R, B, L: Lp };
}
let ov = '';
const cellHtml = (key: string, c: [number, number], label: string, aria: string, size = CELL) => {
  const { T, R, B, L: Lp } = cellGeom(c, size), up = 70;
  const ring = `${Lp[0]},${Lp[1]} ${T[0]},${T[1]} ${R[0]},${R[1]} ${R[0]},${R[1] + SIDE} ${B[0]},${B[1] + SIDE} ${Lp[0]},${Lp[1] + SIDE}`;
  const hit = `${Lp[0]},${Lp[1] - up} ${T[0]},${T[1] - up} ${R[0]},${R[1] - up} ${R[0]},${R[1] + SIDE} ${B[0]},${B[1] + SIDE} ${Lp[0]},${Lp[1] + SIDE}`;
  return `<g class="ov-cell" data-k="${key}"><polygon class="ov-hit" points="${hit}" role="button" tabindex="0" aria-label="${esc(aria)}"/>`
    + `<polygon class="ov-ring" points="${ring}"/>`
    + `<g class="ov-num" transform="translate(${B[0]},${B[1] - 14})"><circle r="11"/><text style="font-size:13px">${label}</text></g></g>`;
};
for (const p of [...outs, ...townTiles]) ov += cellHtml(p.t.id, p.cell!, String(p.num), `${p.num}. ${p.t.name}`);
ov += cellHtml('city', CENTRE, '⤢', `See ${NAME} up close`, CSIZE);
if (!POST) svg.innerHTML = ov;

/* ---------- karty ---------- */
const sprites = renderPlotSprites(city);
const spriteUrl = (id: string) => {
  const c = sprites[id];
  if (!c) return '';
  const a = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
  let n = 0; for (let i = 3; i < a.length; i += 4) if (a[i]) n++;
  return n / (c.width * c.height) > 0.3 ? c.toDataURL() : '';
};
const dish = (id: string) => dishes.find((d) => d.id === id);
function dishChip(id: string) {
  const d = dish(id);
  if (!d) return '';
  return `<span class="dish" style="${catVars(d.category)}"><svg viewBox="0 0 64 64" aria-hidden="true">${ICONS.get(iconFor(d)) ?? ''}</svg>${esc(d.name.en ?? d.name.it)}</span>`;
}
const arrow = (deg: number) => `<svg class="arrow" viewBox="-8 -8 16 16" aria-hidden="true"><circle r="7"/><path d="M0,-5.5 L3.2,3 L0,1.4 L-3.2,3Z" transform="rotate(${deg.toFixed(0)})"/></svg>`;
const card = (p: Place) => {
  const img = spriteUrl(p.t.id);
  return `<button type="button" class="card" data-k="${p.cell ? p.t.id : 'town'}" data-id="${p.t.id}" aria-expanded="false">
    <span class="pic">${img ? `<img src="${img}" alt="">` : '<span style="font-size:26px">⌂</span>'}${POST ? '' : `<span class="num">${p.num ?? '⌂'}</span>`}</span>
    <b>${esc(short(p.t))}</b>
    <span class="dir">${p.out ? `${arrow(p.deg)}${COMPASS[octant(p.deg)]} · ${Math.round(p.km)} km from ${NAME}` : `In ${NAME}`}</span>
    <span class="txt">${esc(p.t.text)}</span>
    <span class="dishes">${(p.t.dishes ?? []).map(dishChip).join('')}</span></button>`;
};
const tagged = new Set(places.flatMap((p) => p.t.dishes ?? []));
const rest = city.dishes.filter((d) => !tagged.has(d));
const around = POST ? places.filter((p) => p.out).sort((a, b) => a.km - b.km) : outs;
const inside = POST ? places.filter((p) => !p.out) : [...townTiles, ...townRest];
const gAround = `<p class="ph-group">AROUND ${NAME.toUpperCase()}</p>${around.map(card).join('')}`;
const gInside = `<p class="ph-group ph-group-row">IN ${NAME.toUpperCase()}${POST ? '' : '<button type="button" class="ph-see" data-see>See the city ⤢</button>'}</p>${inside.map(card).join('')}`;
// pocztówka pokazuje miasto, więc najpierw miejsca w mieście
$('cards').innerHTML = (POST ? gInside + gAround : gAround + gInside)
  + (rest.length ? `<div class="ph-also"><b>Also from ${NAME}</b><div class="dishes">${rest.map(dishChip).join('')}</div></div>` : '');
$('title').textContent = NAME;
$('shield').innerHTML = shieldSvg(cityId, 30);
document.title = `${NAME}: blocks + cards`;

/* ---------- powiązanie klocek ↔ karta ---------- */
const screen = $('screen'), board = $('board');
let focusPost: (id: string | null) => void = () => {};
let lock = 0; // po dotknięciu klocka przewijanie nie zmienia wskazania, dopóki karta nie dojedzie
function setOn(key: string | null, id: string | null) {
  svg.querySelectorAll<SVGGElement>('.ov-cell').forEach((g) => g.classList.toggle('on', g.dataset.k === key));
  document.querySelectorAll<HTMLElement>('.card').forEach((c) => c.classList.toggle('on', c.dataset.id === id));
}
function cardTop(el: HTMLElement) { return el.getBoundingClientRect().top - screen.getBoundingClientRect().top; }
function scrollToCard(el: HTMLElement) {
  lock = performance.now() + 700;
  // po przewinięciu plansza jest już mała, więc karta ma stanąć tuż pod małą planszą
  const h = small ? board.offsetHeight : fullH * SMALL;
  screen.scrollTo({ top: Math.max(1, screen.scrollTop + cardTop(el) - h - 8 - (small ? 0 : fullH - fullH * SMALL)), behavior: 'smooth' });
  setSmall(true);
}
/* ---------- plansza maleje przy przewijaniu kart (w miejscu, z przejściem), wraca na samej górze ---------- */
const SMALL = 0.52, stage = board.querySelector<HTMLElement>('.ph-stage')!;
let fullH = 0, small = false;
function measureBoard() { if (POST) return; stage.style.transform = ''; board.style.height = ''; fullH = board.offsetHeight; setSmall(small, true); }
function setSmall(v: boolean, force = false) {
  if (POST || (v === small && !force)) return;
  small = v;
  board.classList.toggle('small', v);
  board.style.height = `${v ? fullH * SMALL : fullH}px`;
  stage.style.transform = v ? `scale(${SMALL})` : '';
}
requestAnimationFrame(measureBoard);
window.addEventListener('resize', measureBoard);
svg.querySelectorAll<SVGGElement>('.ov-cell').forEach((g) => {
  const go = () => {
    if (g.dataset.k === 'city') { openCity(); return; }
    const el = document.querySelector<HTMLElement>(`.card[data-k="${g.dataset.k}"]`);
    if (!el) return;
    setOn(g.dataset.k!, el.dataset.id!); scrollToCard(el);
  };
  const hit = g.querySelector('.ov-hit')!;
  hit.addEventListener('click', go);
  hit.addEventListener('keydown', (e) => { const k = (e as KeyboardEvent).key; if (k === 'Enter' || k === ' ') { e.preventDefault(); go(); } });
});
document.querySelectorAll<HTMLElement>('.card').forEach((el) => el.addEventListener('click', () => {
  const open = el.getAttribute('aria-expanded') !== 'true';
  el.setAttribute('aria-expanded', String(open));
  el.querySelector('.txt')!.classList.toggle('open', open);
  el.classList.toggle('open', open);
  setOn(el.dataset.k!, el.dataset.id!);
  focusPost(el.dataset.id!);
}));
// przewijanie: wskazana jest pierwsza karta tuż pod planszą
function onScroll() {
  if (POST) {
    const edge = board.getBoundingClientRect().bottom + 4, top = screen.scrollTop <= 4;
    const first = top ? undefined : [...document.querySelectorAll<HTMLElement>('.card')].find((c) => c.getBoundingClientRect().bottom > edge + 40);
    setOn(first?.dataset.k ?? null, first?.dataset.id ?? null); focusPost(first?.dataset.id ?? null);
    return;
  }
  if (screen.scrollTop > 24) setSmall(true); else if (screen.scrollTop <= 2) setSmall(false);
  if (performance.now() < lock) return;
  const edge = board.getBoundingClientRect().bottom + 4;
  const first = [...document.querySelectorAll<HTMLElement>('.card')].find((c) => c.getBoundingClientRect().bottom > edge + 40);
  if (first && screen.scrollTop > 4) setOn(first.dataset.k!, first.dataset.id!);
  else if (screen.scrollTop <= 4) setOn(null, null);
}
screen.addEventListener('scroll', onScroll, { passive: true });

/* ---------- miasto z bliska: prawdziwa plansza (ruch, noc, obrót) przycięta do kafla głównego ---------- */
// Kadr kafla głównego na płótnie 912×512: od lewego do prawego rogu kafla, od nieba nad nim do przedniego rogu z gruntem.
const CX0 = sx(MO, MO + N) - 6, CX1 = sx(MO + N, MO) + 6, CY0 = 40, CY1 = sy(MO + N, MO + N) + 16;
const CW = CX1 - CX0, CH = CY1 - CY0;
const cz = $('cz'), czView = $('cz-view'), czInner = $('cz-inner'), czPins = $('cz-pins'), czSheet = $('cz-sheet');
const czCv = $('cz-cv') as unknown as HTMLCanvasElement;
const inTown = places.filter((p) => !p.out && !slotOf.has(p.tag));
let cboard: Board | null = null, zoom = 1, picked = 0, night = false;
function layout(keep = true) {
  const vw = czView.clientWidth, k = (zoom * vw) / CW;
  // środek widoku zostaje w tym samym miejscu miasta
  const fx = keep && czInner.offsetWidth ? (czView.scrollLeft + vw / 2) / czInner.offsetWidth : 0.5;
  const fy = keep && czInner.offsetHeight ? (czView.scrollTop + czView.clientHeight / 2) / czInner.offsetHeight : 0.5;
  czInner.style.width = `${CW * k}px`; czInner.style.height = `${CH * k}px`;
  czCv.style.width = `${W * k}px`; czCv.style.left = `${-CX0 * k}px`; czCv.style.top = `${-CY0 * k}px`;
  czView.scrollLeft = fx * CW * k - vw / 2; czView.scrollTop = fy * CH * k - czView.clientHeight / 2;
  czInner.classList.toggle('fits', CH * k < czView.clientHeight);
  pins();
  $('cz-zoom').textContent = `${zoom.toFixed(1).replace('.0', '')}×`;
}
function pins() {
  if (!cboard) return;
  const k = czInner.offsetWidth / CW;
  czPins.innerHTML = inTown.map((p) => {
    const b = cboard!.tagBounds(p.tag);
    if (!b) return '';
    return `<button type="button" class="cz-pin${p.tag === picked ? ' on' : ''}" data-tag="${p.tag}" style="left:${((b[0] + b[2]) / 2 - CX0) * k}px;top:${(b[1] - CY0) * k}px">${esc(short(p.t))}</button>`;
  }).join('');
  czPins.querySelectorAll<HTMLButtonElement>('.cz-pin').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); pick(+b.dataset.tag!); }));
}
function pick(tag: number) {
  picked = picked === tag ? 0 : tag;
  cboard?.highlight(picked);
  const p = inTown.find((x) => x.tag === picked);
  czSheet.hidden = !p;
  if (p) { czSheet.innerHTML = `<button type="button" class="cz-sheet-x" aria-label="Close">✕</button>${card(p)}`; czSheet.querySelector('.cz-sheet-x')!.addEventListener('click', () => pick(0)); czSheet.querySelector('.card')!.classList.add('open'); }
  pins();
}
function openCity() {
  cz.classList.toggle('night', night);
  cz.hidden = false; zoom = 1; picked = 0; czSheet.hidden = true;
  $('cz-title').textContent = `${NAME} up close`;
  $('cz-building').hidden = false;
  cboard = createBoard(czCv, city, { night });
  cboard.setQuiet(true);
  // ekran telefonu jest pionowy, miasto poziome: na start przybliżamy tak, żeby miasto wypełniło ok. 80% wysokości
  requestAnimationFrame(() => {
    const k1 = czView.clientWidth / CW;
    zoom = Math.round(Math.min(2.5, Math.max(1, (czView.clientHeight * 0.8) / (CH * k1))) * 10) / 10;
    layout(false);
  });
  // tagi mają prostokąty dopiero po zbudowaniu listy voxeli
  setTimeout(() => { $('cz-building').hidden = true; pins(); }, 2900);
}
function closeCity() { cboard?.destroy(); cboard = null; cz.hidden = true; }
document.querySelector('[data-see]')?.addEventListener('click', openCity);
if (POST) {
  board.classList.add('post');
  const SH = Math.max(150, Math.min(420, +(q.get('h') ?? 280) || 280));
  board.style.height = `${SH}px`;
  stage.style.width = `${cw}px`; stage.style.height = `${ch}px`;
  board.insertAdjacentHTML('beforeend', '<span class="ph-cap" id="cap" hidden></span><button type="button" class="ph-see ph-peek">Explore ⤢</button>');
  board.addEventListener('click', openCity);
  // prostokąty miejsc w mieście na namalowanym płótnie (z listy voxeli)
  const tb = new Map<number, number[]>();
  for (let i = 0; i < L.n; i++) {
    const t = L.tag[i]; if (!t) continue;
    const b = tb.get(t) ?? [1e9, 1e9, -1e9, -1e9], x = L.X[i], y = L.Y[i];
    b[0] = Math.min(b[0], x - 2); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x + 2); b[3] = Math.max(b[3], y + 4); tb.set(t, b);
  }
  // cele kamery: działka = jej obrazek postawiony w kierunku pola z planszy, 30 voxeli dalej niż na planszy; miejsce w mieście = jego prostokąt
  interface Target { x: number; y: number; w: number; h: number; el?: HTMLElement }
  const targets = new Map<string, Target>(), D = N / 2 + CELL / 2 + 30, mid = MO + N / 2;
  for (const p of places) {
    const sl = slotOf.get(p.tag), c = sprites[p.t.id];
    if (sl && c) {
      const wx = mid + (sl[0] - 1) * D, wy = mid + (sl[1] - 1) * D;
      const px = sx(wx, wy) - bx0, bottom = sy(wx, wy) - by0 + CELL + SIDE;
      const img = document.createElement('img');
      img.src = c.toDataURL(); img.alt = ''; img.className = 'post-plot';
      img.style.cssText = `left:${px - c.width / 2}px;top:${bottom - c.height}px;z-index:${sl[0] + sl[1] < 2 ? 0 : 2}`;
      stage.append(img);
      targets.set(p.t.id, { x: px, y: bottom - c.height / 2, w: c.width, h: c.height, el: img });
    } else {
      const b = tb.get(p.tag);
      if (b) targets.set(p.t.id, { x: (b[0] + b[2]) / 2 - bx0, y: (b[1] + b[3]) / 2 - by0, w: b[2] - b[0], h: b[3] - b[1] });
    }
  }
  const cap = $('cap');
  let cur: string | null | undefined;
  focusPost = (id) => {
    if (id === cur) return;
    cur = id;
    const SW = board.clientWidth, t = id ? targets.get(id) : undefined, p = id ? places.find((x) => x.t.id === id) : undefined;
    let x = cw / 2, y = ch * 0.5, k = 1;
    if (t) { x = t.x; y = t.y; k = t.el ? Math.min(2.2, (0.86 * SW) / t.w, (0.8 * SH) / t.h) : Math.max(1.5, Math.min(3, (0.5 * SW) / t.w, (0.5 * SH) / t.h)); }
    stage.style.transform = `translate(${SW / 2 - x * k}px, ${SH / 2 - y * k}px) scale(${k})`;
    stage.querySelectorAll<HTMLElement>('.post-plot').forEach((el) => el.classList.toggle('on', el === t?.el));
    cap.hidden = !(t && p);
    if (t && p) cap.textContent = short(p.t);
  };
  focusPost(null);
  window.addEventListener('resize', () => { const c = cur; cur = undefined; focusPost(c ?? null); });
}
$('cz-back').addEventListener('click', closeCity);
$('cz-in').addEventListener('click', () => { zoom = Math.min(4, zoom + 1); layout(); });
$('cz-out').addEventListener('click', () => { zoom = Math.max(1, zoom - 1); layout(); });
$('cz-rot').addEventListener('click', () => { cboard?.rotate(); czPins.innerHTML = ''; setTimeout(pins, 900); });
$('cz-night').addEventListener('click', (e) => { night = !night; cboard?.setNight(night); (e.currentTarget as HTMLElement).setAttribute('aria-pressed', String(night)); cz.classList.toggle('night', night); });
czCv.addEventListener('click', (e) => {
  const t = cboard?.tagAt(e.clientX, e.clientY) ?? 0;
  pick(inTown.some((p) => p.tag === t) ? t : 0);
});
// szczypanie: płynne przybliżenie 1–4×
let pinchD = 0, pinchZ = 1;
const dist = (t: TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
czView.addEventListener('touchstart', (e) => { if (e.touches.length === 2) { pinchD = dist(e.touches); pinchZ = zoom; } }, { passive: true });
czView.addEventListener('touchmove', (e) => {
  if (e.touches.length !== 2 || !pinchD) return;
  e.preventDefault();
  zoom = Math.min(4, Math.max(1, (pinchZ * dist(e.touches)) / pinchD)); layout();
}, { passive: false });
czView.addEventListener('touchend', () => { pinchD = 0; });
// ?up: od razu miasto z bliska (zrzuty ekranu)
if (q.get('up') !== null) openCity();
