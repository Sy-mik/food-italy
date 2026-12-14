// Pilot płynnego przybliżania (B-079, krok 1 kierunku B-078; badanie R-001): spód mapy z papieru Sardynii, czyli
// płycizna, wybrzeże i arkusze wysokości z regions/data/sardegna.flat.json, narysowany w kamerze mapy Włoch (g.viewport,
// d3-zoom) i przenikany samym kryciem, gdy mapa przybliża się do Sardynii. Bez winiet, podpisów, ramy, tytułu i szpilek:
// znaki, nazwy i wioski mapy kraju zostają nad nim, a kliknięcia przechodzą do regionu i prowincji pod spodem.
// Tylko za flagą ?seamless (src/demo-flags.ts); main.ts wczytuje ten moduł leniwie (import()), dopiero gdy Sardynia jest
// w kadrze i przybliżenie przekroczy ×1,8 (seamlessZoom). Wyniki pomiarów: docs/WIDOK-PLANSZY.md.
//
// Dopasowanie: mapa z papieru ma georeferencję (regions/flat/index.ts, metrics): punkt (długość, szerokość) → km wokół
// `center` = [szerokość, długość], KM_LON = 111,32·cos(szerokość środka), KM_LAT = 110,99, y w dół. Tu odwrotnie: każdy
// wierzchołek z km do (długość, szerokość), potem projekcją mapy kraju. Planszę trzeba obrócić o ok. 2,3° (zbieżność
// południków stożkowej konforemnej na 9°E), a jej układ km nie jest konforemny, więc wierzchołki liczymy dokładnie,
// zamiast jednej macierzy (różnica do najlepszej macierzy do 0,9 km).
//
// Dwa sposoby rysowania, do porównania pomiarem:
//  - 'svg' (domyślnie): przeliczone ścieżki w SVG mapy; cienie arkuszy to przesunięte ciemne kopie (bez feDropShadow,
//    który w WebKit liczy się programowo);
//  - 'img' (?seamless=img): ten sam spód z miękkimi cieniami narysowany raz na Canvas 2D (Path2D, shadowBlur), zapisany
//    jako PNG i wstawiony jako <image> z najlepszą macierzą (przesunięcie, skala, obrót).
// Kolory arkuszy, płycizny i cienia przepisane z regions/flat/flat.css (.fm .p0–.p4, .shallow) i filtra fm-paper (index.ts).
//
// Po pilocie (B-085): razem z regionem ISTAT gasną jego granice prowincji i cień lądu mapy kraju (main.ts rysuje je
// osobno dla Sardynii, w grupach `under`), a kolor warstwy, który region pokazuje wypełnieniem (paszport, nitka,
// przygaszenie przy wybranym innym regionie), kładzie się półprzezroczyście nad spodem (path.seamless-tint, style.css).
import type { GeoProjection } from 'd3-geo';
import GEO from '../explainers/capitals/regions/data/sardegna.flat.json';

/** krycie spodu: 0 przy FADE_K0 (próg prowincji mapy kraju), 1 przy FADE_K1 (Sardynia mniej więcej wypełnia ekran), liniowo po log k */
export const FADE_K0 = 2.2, FADE_K1 = 4;
const NS = 'http://www.w3.org/2000/svg';
const COLOR = { shallow: '#6aa6b6', sheets: ['#f0e1b6', '#dcd59c', '#bcbf7f', '#9ca566', '#7f8e52'], shadow: '#1d1208' };
/** cień arkusza (filtr fm-paper w regions/flat/index.ts): przesunięcie w km; bez rozmycia, więc słabszy */
const SHADOW = { dx: 0.35, dy: 0.55, opacity: 0.32 };
/** płycizna: obwódka wybrzeża szeroka na 7 km (index.ts, path.shallow) */
const SHALLOW_KM = 7;
/** rzadsze wierzchołki (km) płycizny i cieni w wariancie 'svg' */
const SHALLOW_TOL = 1, SHADOW_TOL = 0.8;
/** bitmapa ('img'): pikseli na km, w granicach płótna Safari na iOS (bok 4096, 16,7 Mpx) */
const IMG_PPK = 10;

export type SeamlessMode = 'svg' | 'img';
export interface Seamless {
  /** po zmianie projekcji (render po zmianie okna) */
  reproject(): void;
  /** po każdym kroku zoomu */
  zoom(k: number): void;
  /** gotowe do pokazania (bitmapa narysowana) */
  ready: Promise<void>;
}

/** Pierścienie ścieżki z generatora (tylko M, l, z) jako [długość, szerokość] na przemian. `tol` km: pomija wierzchołki
 *  bliższe niż tyle od poprzedniego (jak `simplify` w generatorze), dla płycizny i cieni, gdzie szczegół nie jest widoczny. */
function rings(d: string, tol = 0): Float64Array[] {
  const c = GEO.center, KM_LAT = 110.99, KM_LON = 111.32 * Math.cos((c[0] * Math.PI) / 180);
  const out: Float64Array[] = [];
  for (const sub of d.split('M').slice(1)) {
    const nums = sub.match(/-?(?:\d+\.?\d*|\.\d+)/g)!.map(Number);
    const r: number[] = [];
    let x = 0, y = 0, kx = Infinity, ky = Infinity;
    for (let i = 0; i < nums.length; i += 2) {
      // pierwsza para bezwzględna (M), dalej względne (l)
      x = i ? x + nums[i] : nums[i]; y = i ? y + nums[i + 1] : nums[i + 1];
      if (tol && i && i < nums.length - 2 && Math.hypot(x - kx, y - ky) < tol) continue;
      kx = x; ky = y;
      r.push(c[1] + x / KM_LON, c[0] - y / KM_LAT);
    }
    if (r.length >= 6) out.push(Float64Array.from(r));
  }
  return out;
}

export function createSeamless(o: {
  after: Element; projection: GeoProjection; mode: SeamlessMode;
  region: () => SVGElement | null;
  /** elementy Sardynii mapy kraju, które gasną razem z regionem (cień lądu, granice prowincji) */
  under: SVGElement[];
}): Seamless {
  const { projection, mode } = o;
  const bandKeys = Object.keys(GEO.bands).sort((a, b) => +a - +b);
  const g = document.createElementNS(NS, 'g');
  g.setAttribute('class', 'seamless');
  g.setAttribute('pointer-events', 'none');
  g.setAttribute('aria-hidden', 'true');
  g.style.display = 'none';
  o.after.after(g);
  let op = -1, pxPerKm = 1;

  /** piksele mapy przy k = 1 na km w środku planszy */
  const scaleAt = () => {
    const c = GEO.center, a = projection([c[1], c[0]])!, b = projection([c[1], c[0] + 1 / 110.99])!;
    return Math.hypot(b[0] - a[0], b[1] - a[1]);
  };

  /** pierścienie w ścieżkę SVG w projekcji mapy kraju */
  const d = (rs: Float64Array[]) => {
    let s = '';
    for (const r of rs) {
      for (let i = 0; i < r.length; i += 2) {
        const p = projection([r[i], r[i + 1]])!;
        s += `${i ? 'L' : 'M'}${p[0].toFixed(2)} ${p[1].toFixed(2)}`;
      }
      s += 'Z';
    }
    return s;
  };
  const coast = rings(GEO.coast);

  let reproject = () => {};
  let ready = Promise.resolve();
  // kolor warstwy nad spodem: nakładka w kształcie lądu mapy z papieru (laguny zostają wodą), nad arkuszami (dopisana
  // na końcu, niżej), przenika razem ze spodem; klasy (thread-on, selected) i --pp kopiowane z regionu, bo ustawiają je
  // map-layers.ts i main.ts bez zoomu
  const tint = document.createElementNS(NS, 'path');
  tint.setAttribute('class', 'seamless-tint');
  const syncTint = () => {
    const r = o.region();
    if (!r) return;
    for (const c of ['thread-on', 'selected']) tint.classList.toggle(c, r.classList.contains(c));
    tint.style.setProperty('--pp', r.style.getPropertyValue('--pp'));
  };
  const watch = new MutationObserver(syncTint);
  const r0 = o.region();
  if (r0) watch.observe(r0, { attributes: true, attributeFilter: ['class', 'style'] });
  syncTint();
  if (mode === 'svg') {
    const bands = bandKeys.map((key) => rings((GEO.bands as Record<string, string>)[key]));
    // płycizna (kreska 7 km) i cienie z rzadszych wierzchołków: gruba kreska z zaokrąglonymi łączeniami była najdroższą
    // częścią warstwy (pomiar w docs/WIDOK-PLANSZY.md)
    const coastThin = rings(GEO.coast, SHALLOW_TOL), bandsThin = bandKeys.map((key) => rings((GEO.bands as Record<string, string>)[key], SHADOW_TOL));
    const el = (attrs: Record<string, string | number>) => {
      const p = document.createElementNS(NS, 'path');
      for (const [k, v] of Object.entries(attrs)) p.setAttribute(k, String(v));
      g.append(p);
      return p;
    };
    const shallow = el({ fill: 'none', stroke: COLOR.shallow, 'stroke-linejoin': 'round' });
    // arkusz i jego cień: najpierw ciemna kopia przesunięta w prawo i w dół, potem arkusz
    const shadowRings = [rings(GEO.coast, SHADOW_TOL), ...bandsThin];
    const sheets = [coast, ...bands].map((rs, i) => ({
      rs, thin: shadowRings[i],
      shadow: el({ fill: COLOR.shadow, 'fill-opacity': SHADOW.opacity }),
      sheet: el({ fill: COLOR.sheets[i] ?? COLOR.sheets.at(-1)! }),
    }));
    reproject = () => {
      pxPerKm = scaleAt();
      shallow.setAttribute('d', d(coastThin));
      shallow.setAttribute('stroke-width', (SHALLOW_KM * pxPerKm).toFixed(3));
      for (const [i, s] of sheets.entries()) {
        s.sheet.setAttribute('d', d(s.rs));
        s.shadow.setAttribute('d', d(s.thin));
        s.shadow.setAttribute('transform', `translate(${(SHADOW.dx * pxPerKm).toFixed(3)} ${(SHADOW.dy * pxPerKm).toFixed(3)})`);
      }
    };
  } else {
    const img = document.createElementNS(NS, 'image');
    const [VX, VY, VW, VH] = GEO.viewBox;
    img.setAttribute('x', String(VX)); img.setAttribute('y', String(VY));
    img.setAttribute('width', String(VW)); img.setAttribute('height', String(VH));
    img.setAttribute('preserveAspectRatio', 'none');
    g.append(img);
    // nieudane rysowanie bitmapy: bez pustej, ukrytej grupy w mapie (main.ts nie próbuje drugi raz w tym trybie)
    ready = bake().then((url) => { img.setAttribute('href', url); }, (e) => { watch.disconnect(); g.remove(); throw e; });
    reproject = () => {
      pxPerKm = scaleAt();
      img.setAttribute('transform', `matrix(${fit().map((v) => v.toFixed(5)).join(' ')})`);
    };
  }

  /** Spód w km mapy z papieru (płycizna, ląd, arkusze) narysowany na Canvas 2D z miękkimi cieniami (shadowBlur jak filtr
   *  fm-paper) i zapisany jako PNG. Nie przez obraz SVG z feDropShadow: WebKit rysował go 2,3–2,9 s bez klatek. */
  async function bake() {
    const [VX, VY, VW, VH] = GEO.viewBox;
    const w = Math.round(VW * IMG_PPK), h = Math.round(VH * IMG_PPK);
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const c = cv.getContext('2d')!;
    c.setTransform(IMG_PPK, 0, 0, IMG_PPK, -VX * IMG_PPK, -VY * IMG_PPK);
    c.shadowColor = 'rgba(29, 18, 8, 0.45)';
    c.shadowOffsetX = 0.35 * IMG_PPK; c.shadowOffsetY = 0.55 * IMG_PPK; c.shadowBlur = 0.9 * IMG_PPK;
    const coast = new Path2D(GEO.coast);
    c.strokeStyle = COLOR.shallow; c.lineWidth = SHALLOW_KM; c.lineJoin = 'round';
    c.stroke(coast);
    c.fillStyle = COLOR.sheets[0]; c.fill(coast);
    bandKeys.forEach((key, i) => { c.fillStyle = COLOR.sheets[i + 1]; c.fill(new Path2D((GEO.bands as Record<string, string>)[key])); });
    const blob = await new Promise<Blob>((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error('toBlob'))), 'image/png'));
    cv.width = cv.height = 0;
    return URL.createObjectURL(blob);
  }

  /** Najlepsza macierz km mapy z papieru → piksele mapy kraju (najmniejsze kwadraty na siatce kadru planszy). */
  function fit(): number[] {
    const [VX, VY, VW, VH] = GEO.viewBox, c = GEO.center, KM_LAT = 110.99, KM_LON = 111.32 * Math.cos((c[0] * Math.PI) / 180);
    const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], bx = [0, 0, 0], by = [0, 0, 0];
    for (let i = 0; i <= 12; i++) for (let j = 0; j <= 15; j++) {
      const x = VX + (VW * i) / 12, y = VY + (VH * j) / 15, t = projection([c[1] + x / KM_LON, c[0] - y / KM_LAT])!, v = [x, y, 1];
      for (let a = 0; a < 3; a++) { for (let b = 0; b < 3; b++) A[a][b] += v[a] * v[b]; bx[a] += v[a] * t[0]; by[a] += v[a] * t[1]; }
    }
    const solve = (b: number[]) => {
      const m = A.map((r, i) => [...r, b[i]]);
      for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) if (k !== i) { const f = m[k][i] / m[i][i]; for (let j = i; j < 4; j++) m[k][j] -= f * m[i][j]; }
      return m.map((r, i) => r[3] / r[i]);
    };
    const [a, cc, e] = solve(bx), [b, d, f] = solve(by);
    return [a, b, cc, d, e, f];
  }

  g.append(tint);
  const reprojectAll = () => { reproject(); tint.setAttribute('d', d(coast)); };
  reprojectAll();
  return {
    reproject: reprojectAll,
    ready,
    zoom(k: number) {
      const t = Math.max(0, Math.min(1, Math.log(k / FADE_K0) / Math.log(FADE_K1 / FADE_K0)));
      const next = Math.round(t * 50) / 50;
      if (next === op) return;
      op = next;
      g.style.display = op ? '' : 'none';
      g.style.opacity = String(op);
      // region ISTAT pod spodem gaśnie w drugiej połowie pasma: przy pełnym kryciu nie ma podwójnego wybrzeża,
      // a kliknięcia dalej trafiają w region (krycie nie zmienia trafiania); tą samą krzywą jego granice prowincji
      // (prowincje zostają klikalne, ich grupa nie gaśnie) i cień lądu, który inaczej przyciemniałby laguny spodu
      const fade = op ? String(1 - op * op) : '';
      const r = o.region();
      if (r) r.style.opacity = fade;
      for (const el of o.under) el.style.opacity = fade;
    },
  };
}
