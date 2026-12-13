// Arkusz porównawczy winiet map z papieru (docs/NAKLEJKI.md § Sprawdzenie, B-015): wszystkie winiety regionu w rzędzie
// w wielkości z mapy (pole 100 × 80 szerokie na 78 px), bez podpisów, a pod spodem te same winiety powiększone, z podpisem
// z mapy i kluczem winiety. Rysunek jak na mapie: sticker() z art.ts, filtr fm-stickV (kopia z buildMap w flat/index.ts)
// i unfilter.ts, kolory i ruch z flat.css. Rożen stoi w położeniu startowym (na mapie obraca go spin() w index.ts).
// Kolejność: stolica, potem miejsca w kolejności z pliku regionu.
// Parametry adresu: ?region=sardegna (nazwa pliku regionu w regions/flat/; domyślnie all, wszystkie regiony), ?z=3 (powiększenie).
// Tylko `npm run dev`: strona nie wchodzi do builda.
import '../src/explainers/capitals/regions/flat/flat.css';
import { sticker } from '../src/explainers/capitals/regions/flat/art';
import { unfilter } from '../src/explainers/capitals/regions/flat/unfilter';
import type { FlatRegion } from '../src/explainers/capitals/regions/flat/region';
import { CITIES } from '../src/explainers/capitals/cities';
import { REGION_CAPITALS } from '../src/region-capitals';

/** regiony z mapą z papieru: Sardynia i Kalabria w aplikacji domyślnie, pozostałe pod ?region (FLAT_LAZY w regions/index.ts) */
const LOAD: Record<string, () => Promise<FlatRegion>> = {
  sardegna: () => import('../src/explainers/capitals/regions/flat/sardegna').then((m) => m.SARDEGNA_FLAT),
  calabria: () => import('../src/explainers/capitals/regions/flat/calabria').then((m) => m.CALABRIA),
  puglia: () => import('../src/explainers/capitals/regions/flat/puglia').then((m) => m.REGION),
  campania: () => import('../src/explainers/capitals/regions/flat/campania').then((m) => m.REGION),
  toscana: () => import('../src/explainers/capitals/regions/flat/toscana').then((m) => m.REGION),
  lombardia: () => import('../src/explainers/capitals/regions/flat/lombardia').then((m) => m.REGION),
  piemonte: () => import('../src/explainers/capitals/regions/flat/piemonte').then((m) => m.REGION),
  emilia: () => import('../src/explainers/capitals/regions/flat/emilia').then((m) => m.REGION),
  veneto: () => import('../src/explainers/capitals/regions/flat/veneto').then((m) => m.REGION),
  lazio: () => import('../src/explainers/capitals/regions/flat/lazio').then((m) => m.REGION),
  liguria: () => import('../src/explainers/capitals/regions/flat/liguria').then((m) => m.REGION),
  abruzzo: () => import('../src/explainers/capitals/regions/flat/abruzzo').then((m) => m.REGION),
  molise: () => import('../src/explainers/capitals/regions/flat/molise').then((m) => m.REGION),
  umbria: () => import('../src/explainers/capitals/regions/flat/umbria').then((m) => m.REGION),
  basilicata: () => import('../src/explainers/capitals/regions/flat/basilicata').then((m) => m.REGION),
};

/** szerokość pola winiety na mapie w pikselach ekranu (docs/NAKLEJKI.md § Sprawdzenie) */
const SMALL = 78;
const q = new URLSearchParams(location.search);
const only = q.get('region') ?? 'all', zoom = Number(q.get('z') ?? 3);
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

// filtr naklejki winiety, ten sam co fm-stickV w buildMap (flat/index.ts); unfilter() czyta z niego obwódkę i cień
const DEFS = `<defs><filter id="fm-stickV" x="-30%" y="-90%" width="160%" height="210%"><feMorphology in="SourceAlpha" operator="dilate" radius="3.6" result="d"/><feFlood flood-color="#fbf4e4"/><feComposite in2="d" operator="in" result="edge"/>
  <feDropShadow in="edge" dx="1.2" dy="2" stdDeviation="1.4" flood-color="#1d1208" flood-opacity=".5" result="sh"/><feMerge><feMergeNode in="sh"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`;

interface Item { key: string; label: string; sub?: string }

/** winiety regionu w kolejności: stolica, potem miejsca; podpis jak na mapie (buildMap w flat/index.ts) */
function itemsOf(R: FlatRegion): Item[] {
  const tags = (CITIES as Record<string, { tags: { id: string; name: string }[] }>)[R.city]?.tags ?? [];
  const tagName = (id: string) => tags.find((t) => t.id === id)?.name.split(' · ')[0] ?? id;
  const out: Item[] = [{ key: R.cityVig, label: REGION_CAPITALS[R.code]?.name ?? R.name, sub: 'capital' }];
  for (const [id, s] of Object.entries(R.spots)) {
    if (!s.vig) continue;
    out.push({ key: s.vig, label: s.name ?? tagName(id), sub: s.near ? `beside ${tagName(s.near)}` : s.sub });
  }
  return out;
}

/** jedna winieta: pole 100 × 80 o szerokości `w` px; rożen bez obrotu, w położeniu startowym jak nieruchoma kopia sticker() */
function cell(R: FlatRegion, it: Item, w: number, caption: boolean) {
  const vig = (R.vig[it.key] ?? '').replace(/data-spit="(\S+) (\S+) (\S+)[^"]*"/g, 'transform="translate($1 $2) rotate($3)"');
  const svg = `<svg viewBox="0 0 100 80" width="${w}" height="${w * 0.8}" overflow="visible" role="img" aria-label="${esc(it.label)}">${sticker(vig, '', 'fm-stickV')}</svg>`;
  const cap = caption ? `<div class="vs-cap"><b>${esc(it.label)}</b>${it.sub ? `<span>${esc(it.sub)}</span>` : ''}<code>${esc(it.key)}</code></div>` : '';
  return `<div class="vs-cell" title="${caption ? '' : esc(it.key)}"><div class="fm">${svg}</div>${cap}</div>`;
}

const pick = document.getElementById('pick') as HTMLSelectElement;
pick.innerHTML = ['all', ...Object.keys(LOAD)].map((k) => `<option value="${k}"${k === only ? ' selected' : ''}>${k === 'all' ? 'wszystkie' : k}</option>`).join('');
pick.onchange = () => { q.set('region', pick.value); location.search = q.toString(); };

const keys = only === 'all' ? Object.keys(LOAD) : LOAD[only] ? [only] : [];
const sheet = document.getElementById('sheet')!;
// definicja filtra raz na stronę (unfilter szuka jej też w dokumencie)
sheet.insertAdjacentHTML('beforebegin', `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${DEFS}</svg>`);
let total = 0;
for (const k of keys) {
  const R = await LOAD[k]();
  const items = itemsOf(R);
  total += items.length;
  const sec = document.createElement('section');
  sec.id = k;
  sec.innerHTML = `<h2>${esc(R.name)} <small>${items.length} winiet · ${k}</small></h2>
    <div class="vs-row vs-small">${items.map((it) => cell(R, it, SMALL, false)).join('')}</div>
    <div class="vs-row vs-big">${items.map((it) => cell(R, it, SMALL * zoom, true)).join('')}</div>`;
  sheet.append(sec);
  // obwódka i cień naklejki jako zwykły rysunek, jak na mapie (unfilter liczy style, więc dopiero po wstawieniu)
  unfilter(sec);
}
document.getElementById('summary')!.textContent = keys.length
  ? `${keys.length} ${keys.length === 1 ? 'region' : 'regionów'}, ${total} winiet. Mały rząd: ${SMALL} px jak na mapie, bez podpisów; duży: ×${zoom}.`
  : `Nieznany region „${only}”.`;
document.body.dataset.ready = '1';
