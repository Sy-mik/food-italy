// Panel strony napojów (docs/PLAN-WINA.md kroki 5–6, docs/PLAN-NAPOJE.md): start → region → prowincja → karta napoju; strona szczepu.
// Karta w kolejności karty dania, ale tylko z tym, co mają dane: „Tried / Want” (krok 8, osobny magazyn napojów),
// szczepy, profil smaku i pary, a dopiero za nimi „Go deeper” (krok 10, plansze z src/wine/explainers; PLAN-WINA U5).
// Dania do „Pairs with” wczytujemy dopiero przy karcie z parami (import()), żeby strona napojów nie ładowała danych dań.
import { regionName } from '../strings';
import { PROVINCE_NAMES } from '../province-names';
import { anthocyaninsHtml } from './anthocyanins';
import { drinks, drinksByRegion, drinkLook, grapes, isKeyDrink, type DrinkEntry } from './data';
import { DRINK_KINDS, FOOD_GROUPS, type DrinkKind } from './styles';
import { publisherOf } from './consortia';
import { hexSvg, type HexAxis } from '../hex';
import { lookName, wineStamp, wineVars } from './stamp';
import { canonOf, markOf, tally, toggleMark } from './progress';
import { ROUTES } from './routes';
import { boards, boardsFor } from './explainers/menu';

export type PanelState =
  | { kind: 'intro' }
  | { kind: 'region'; code: string }
  | { kind: 'province'; code: string; acr: string; name: string }
  | { kind: 'grape'; id: string }
  | { kind: 'routes' }
  | { kind: 'route'; id: string }
  | { kind: 'drink'; id: string };

export interface Ctx {
  /** filtr stylów i rodzajów (okienko „Filters”) */
  visible: (d: DrinkEntry) => boolean;
  onDrink: (d: DrinkEntry) => void;
  onRegion: (code: string) => void;
  onReset: () => void;
  onGrape: (id: string) => void;
  /** Cellar book na stronie regionu. */
  onCellar: (code: string) => void;
  /** Trasa na mapie (warstwa Route). */
  onRoute: (id: string) => void;
  /** Telefon w widoku listy: karta jest osobną stroną, „wstecz” wraca do listy. */
  listPage?: boolean;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const BASE = import.meta.env.BASE_URL;

export const stampOf = (d: DrinkEntry, size = 40, cls = '') => wineStamp(drinkLook(d), size, d.icon, cls);

/** Plakietka oznaczenia: DOCG/DOC/IGT przy winie, IG albo Brand przy innym napoju. */
const badge = (d: DrinkEntry) => (d.type === 'wine' ? d.denomination : d.status === 'IG' ? 'IG' : 'Brand');
const badgeTitle = (d: DrinkEntry) =>
  d.type === 'wine' ? 'Protected designation of origin (official MASAF list)'
    : d.status === 'IG' ? 'Protected geographical indication (EU register eAmbrosia)' : 'A brand, described from the sources below';

/** Skąd napój: miejsce, prowincje (pełne nazwy) albo cały region. */
function where(d: DrinkEntry) {
  if (d.place) return d.place;
  if (d.provinces?.length) return d.provinces.map((a) => PROVINCE_NAMES[a] ?? a).join(', ');
  return 'Across the region';
}

/** Krótki podpis źródła. */
function sourceLabel(url: string) {
  try {
    const u = new URL(url);
    const wiki = u.hostname.match(/^(\w+)\.wikipedia\.org$/);
    if (wiki) return `Wikipedia (${wiki[1].toUpperCase()}) · ${decodeURIComponent(u.pathname.split('/').pop() ?? '').replace(/_/g, ' ')}`;
    const publisher = publisherOf(url);
    if (publisher) return `${publisher} · ${u.hostname.replace(/^www\./, '')}`;
    if (u.hostname.endsWith('masaf.gov.it')) return 'MASAF · official list of Italian DOP wines';
    if (u.hostname === 'webgate.ec.europa.eu') return `eAmbrosia · EU register of geographical indications (${u.pathname.split('/').pop()})`;
    return u.hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

/** Druga linia pod nazwą: styl wina albo rodzaj napoju i miejsce. */
const subline = (d: DrinkEntry) => `${lookName(drinkLook(d))} · ${badge(d)} · ${where(d)}`;

export function drinkRowsHtml(items: DrinkEntry[]) {
  return `<ul class="dish-list">${items.map((d) => `<li><button class="dish-row" data-drink="${esc(d.id)}">${stampOf(d)}<span class="dish-text">
    <strong>${esc(d.name.it)}</strong>${d.name.en ? `<small>${esc(d.name.en)}</small>` : ''}<em>${esc(subline(d))}</em></span></button></li>`).join('')}</ul>`;
}

/** Pozostałe DOC/IGT regionu w zwiniętej sekcji (na mapie: plakietki „+N DOC”). */
export function moreDocHtml(more: DrinkEntry[], open = false) {
  if (!more.length) return '';
  return `<details class="more-doc"${open ? ' open' : ''}><summary>${more.length} more DOC ${more.length === 1 ? 'wine' : 'wines'}</summary>${drinkRowsHtml(more)}</details>`;
}

/** Lista z podziałem na wina i inne napoje. */
function groupedHtml(items: DrinkEntry[]) {
  if (!items.length) return `<p class="muted">Nothing here matches the filters.</p>`;
  const w = items.filter((d) => d.type === 'wine'), s = items.filter((d) => d.type === 'spirit');
  return `${w.length ? `<h3>Wines <small class="muted">${w.length}</small></h3>${drinkRowsHtml(w)}` : ''}${s.length ? `<h3>Other drinks <small class="muted">${s.length}</small></h3>${drinkRowsHtml(s)}` : ''}`;
}

const responsibly = `<p class="enjoy-responsibly">Enjoy responsibly. This page describes drinks; it does not sell or recommend alcohol.</p>`;
const credits = `<p class="panel-credits">Borders © <a href="https://www.istat.it/" target="_blank" rel="noopener">ISTAT</a>, CC-BY, via
  <a href="https://github.com/openpolis/geojson-italy" target="_blank" rel="noopener">openpolis/geojson-italy</a>.
  Designations from the official MASAF list and the EU register eAmbrosia; notes are our own summaries of the sources on each card.</p>`;

/** Osie sześciokąta wina (krok 11), zgodnie z ruchem wskazówek zegara od góry. */
const WINE_HEX: HexAxis[] = [
  { key: 'sweetness', label: 'Sweet' }, { key: 'acidity', label: 'Acidity' }, { key: 'tannin', label: 'Tannin' },
  { key: 'body', label: 'Body' }, { key: 'alcohol', label: 'Alcohol' }, { key: 'aroma', label: 'Aroma' },
];
const tasteOf = (d: DrinkEntry) => (d.type === 'wine' ? d.taste : undefined);
/** Wino o najbliższym profilu (odległość na 6 osiach), tylko wśród win. */
function closestInTaste(d: DrinkEntry) {
  const t = tasteOf(d);
  if (!t) return [];
  return drinks.filter((x) => x.id !== d.id && tasteOf(x))
    .map((x) => ({ x, dist: Math.hypot(...WINE_HEX.map((a) => (tasteOf(x) as Record<string, number>)[a.key] - (t as Record<string, number>)[a.key])) }))
    .sort((a, b) => a.dist - b.dist).map((r) => r.x);
}
function tasteSection(d: DrinkEntry) {
  const t = tasteOf(d);
  if (!t) return '';
  const label = `Estimated taste profile of ${d.name.it}: ` + WINE_HEX.map((a) => `${a.label.toLowerCase()} ${(t as Record<string, number>)[a.key]}`).join(', ');
  return `<section class="taste drink-taste"><h3>Taste profile <small>Estimated · 0 to 5</small></h3>${hexSvg(t as Record<string, number>, WINE_HEX, undefined, label)}</section>`;
}
/** „Goes well with” (krok 11): tabela grup jedzenia ze źródła wpisu. */
function goesWithSection(d: DrinkEntry) {
  if (!d.goesWith?.length) return '';
  return `<section class="goes-with"><h3>Goes well with</h3>
    <table><tbody>${d.goesWith.map((g) => `<tr><th scope="row">${esc(FOOD_GROUPS[g.group].label)}</th><td>${g.note ? esc(g.note) : ''}</td></tr>`).join('')}</tbody></table>
    ${d.goesWithSource ? `<p class="muted gw-src">From <a href="${esc(d.goesWithSource)}" target="_blank" rel="noopener">${esc(sourceLabel(d.goesWithSource))}</a></p>` : ''}</section>`;
}

/** Kolejne napoje do odkrycia: ten sam szczep, ten sam rodzaj, następny w regionie. Bez powtórzeń. */
function nextPicks(d: DrinkEntry) {
  const used = new Set([d.id]);
  const out: { why: string; d: DrinkEntry }[] = [];
  const add = (why: string, cands: DrinkEntry[]) => { const x = cands.find((c) => !used.has(c.id)); if (x) { used.add(x.id); out.push({ why, d: x }); } };
  add('Closest in taste', closestInTaste(d));
  if (d.type === 'wine') {
    const g = d.grapes[0].grape;
    add(`Also from ${grapes.get(g)?.name ?? g}`, drinks.filter((x) => x.type === 'wine' && x.grapes.some((y) => y.grape === g)));
  } else add(`Another ${lookName(d.kind).toLowerCase()}`, drinks.filter((x) => x.type === 'spirit' && x.kind === d.kind));
  const reg = drinksByRegion(d.region), i = reg.findIndex((x) => x.id === d.id);
  add(`Next in ${regionName(d.region)}`, [...reg.slice(i + 1), ...reg.slice(0, i)]);
  return out;
}

/** Strona szczepu: kolor, inne nazwy ze źródła i wszystkie wina z tym szczepem. */
function grapeHtml(id: string, vis: (d: DrinkEntry) => boolean) {
  const g = grapes.get(id)!;
  const ws = drinks.filter((d) => d.type === 'wine' && d.grapes.some((x) => x.grape === id));
  const shown = ws.filter(vis);
  return `<button class="back" data-reset>← All of Italy</button>
    <h2>${esc(g.name)}</h2><p class="subtitle">${g.colour === 'white' ? 'White' : 'Red'} grape · ${ws.length} ${ws.length === 1 ? 'wine' : 'wines'}</p>
    ${g.synonyms?.length ? `<p><span class="muted">Also called</span> ${g.synonyms.map(esc).join(', ')}</p>` : ''}
    <h3>Wines with ${esc(g.name)}</h3>${shown.length ? drinkRowsHtml(shown) : `<p class="muted">None of them match the filters above the map.</p>`}
    ${anthocyaninsHtml(id)}
    <h3>Sources</h3><ul class="sources">${g.sources.map((s) => `<li><a href="${esc(s)}" target="_blank" rel="noopener">${esc(sourceLabel(s))}</a></li>`).join('')}</ul>`;
}

/** „Tried it / Want to try” jak na karcie dania; licznik regionu liczy kanon (Cellar book). */
const regionTally = (code: string) => { const t = tally(canonOf(code)); return `${t.tried} of ${t.total} in the cellar book`; };
function markRowHtml(d: DrinkEntry) {
  const m = markOf(d.id);
  return `<div class="mark-row" role="group" aria-label="Your list" data-mark-drink="${esc(d.id)}">
    <button type="button" class="mark-btn mark-tried" data-mark="tried" aria-pressed="${m === 'tried'}"><span aria-hidden="true">✓</span> Tried it</button>
    <button type="button" class="mark-btn mark-want" data-mark="want" aria-pressed="${m === 'want'}"><span aria-hidden="true">☆</span> Want to try</button>
    <span class="mark-note"><button type="button" class="mark-region" data-cellar="${d.region}" title="Open ${esc(regionName(d.region))} in your cellar book">${esc(regionName(d.region))}</button> · <span data-tally>${regionTally(d.region)}</span>${d.canon ? '' : ' <small class="muted">(not in the canon)</small>'}</span>
  </div>`;
}
/** Odświeża przyciski w otwartej karcie bez przerysowania panelu. */
export function refreshMarks(el: HTMLElement) {
  el.querySelectorAll<HTMLElement>('[data-mark-drink]').forEach((row) => {
    const d = drinks.find((x) => x.id === row.dataset.markDrink);
    if (!d) return;
    const m = markOf(d.id);
    row.querySelectorAll<HTMLButtonElement>('[data-mark]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mark === m)));
    row.querySelector('[data-tally]')!.textContent = regionTally(d.region);
  });
}

/** „Go deeper”: plansze, które mówią o tym napoju (src/wine/explainers/menu.ts). Linki #explainer/<id>/<napój>. */
function deeperSection(d: DrinkEntry) {
  const bs = boardsFor(d);
  if (!bs.length) return '';
  const label = (t: string) => t.replace('{level}', d.type === 'wine' ? d.denomination : '');
  return `<section class="deeper"><h3>Go deeper</h3><ul class="deeper-list">${bs.map((b) =>
    `<li><a class="deeper-row" href="#explainer/${b.id}/${encodeURIComponent(d.id)}"><span class="xm-glyph" aria-hidden="true">${b.glyph}</span><span><strong>${esc(label(b.deeper))}</strong><small>${esc(b.title)}</small></span><span class="deeper-go" aria-hidden="true">→</span></a></li>`).join('')}</ul></section>`;
}

/** Menu plansz w panelu startowym. */
function exploreSection() {
  const bs = boards();
  if (!bs.length) return '';
  return `<section class="explore"><h3>Explore</h3><ul class="deeper-list">${bs.map((b) =>
    `<li><a class="deeper-row" href="#explainer/${b.id}"><span class="xm-glyph" aria-hidden="true">${b.glyph}</span><span><strong>${esc(b.title)}</strong><small>${esc(b.sub)}</small></span></a></li>`).join('')}</ul></section>`;
}

function cardHtml(d: DrinkEntry, listPage = false) {
  const regs = [d.region, ...(d.alsoIn ?? [])];
  const made = d.type === 'wine'
    ? `<section class="drink-made"><h3>Grapes</h3><ul class="grape-chips">${d.grapes.map((g) => {
        const gr = grapes.get(g.grape);
        return `<li><button type="button" class="grape-chip grape-${gr?.colour ?? 'red'}" data-grape="${esc(g.grape)}">${esc(gr?.name ?? g.grape)}</button>${g.note ? ` <small>${esc(g.note)}</small>` : ''}</li>`;
      }).join('')}</ul></section>`
    : `<section class="drink-made"><h3>Made from</h3><p>${esc(d.base)}</p>${d.botanicals?.length ? `<p class="muted">With ${d.botanicals.map(esc).join(', ')}</p>` : ''}</section>`;
  const picks = nextPicks(d);
  return `${listPage ? `<button class="back" data-reset>← List</button>` : `<button class="back" data-region="${d.region}">← ${esc(regionName(d.region))}</button>`}
    <div class="dish-head">${stampOf(d, 56)}<div><h2 class="dish-name">${esc(d.name.it)}</h2>${d.name.en ? `<p class="subtitle">${esc(d.name.en)}</p>` : ''}</div></div>
    <p class="meta"><span class="cat" style="${wineVars(drinkLook(d))}">${esc(lookName(drinkLook(d)))}</span><span class="tag drink-badge" title="${esc(badgeTitle(d))}">${badge(d)}</span></p>
    ${markRowHtml(d)}
    <p class="desc">${esc(d.description.en)}</p>
    ${made}
    ${tasteSection(d)}
    ${goesWithSection(d)}
    ${d.pairs?.length ? `<section class="drink-pairs" data-pairs="${esc(d.pairs.join(' '))}" data-pair-src="${esc(JSON.stringify(d.pairsSources ?? {}))}"><h3>Pairs with</h3><p class="muted">Loading dishes…</p></section>` : ''}
    ${deeperSection(d)}
    ${picks.length ? `<section class="next"><h3>Keep exploring</h3><ul class="dish-list">${picks.map(({ why, d: x }) =>
      `<li><button class="dish-row next-row" data-drink="${esc(x.id)}">${stampOf(x)}<span class="dish-text"><em>${esc(why)}</em><strong>${esc(x.name.it)}</strong></span></button></li>`).join('')}</ul></section>` : ''}
    <dl class="facts">
      <dt>${regs.length > 1 ? 'Regions' : 'Region'}</dt><dd>${regs.map((c) => esc(regionName(c))).join(', ')}</dd>
      <dt>From</dt><dd>${esc(where(d))}</dd>
      ${d.type === 'spirit' && d.producer ? `<dt>Producer</dt><dd>${esc(d.producer)}</dd>` : ''}
      ${d.type === 'spirit' && d.founded ? `<dt>Since</dt><dd>${d.founded}</dd>` : ''}
      <dt>Designation</dt><dd>${esc(badgeTitle(d))}</dd>
    </dl>
    <h3>Sources</h3><ul class="sources">${d.sources.map((s) => `<li><a href="${esc(s)}" target="_blank" rel="noopener">${esc(sourceLabel(s))}</a></li>`).join('')}</ul>`;
}

/** Dania z `pairs`: nazwa, pieczątka i link do karty dania na stronie dań. Moduły dań wczytujemy na żądanie. */
async function fillPairs(el: HTMLElement) {
  const box = el.querySelector<HTMLElement>('[data-pairs]');
  if (!box) return;
  const ids = box.dataset.pairs!.split(' ');
  const [{ dishes, ICONS: DISH_ICONS }, { dishStamp }] = await Promise.all([import('../data'), import('../stamp')]);
  if (!box.isConnected) return;
  const rows = ids.map((id) => dishes.find((x) => x.id === id)).filter((x) => !!x);
  const row = (x: (typeof rows)[number]) =>
    `<li><a class="dish-row" href="${BASE}#dish/${encodeURIComponent(x.id)}">${dishStamp(x, 40)}<span class="dish-text"><strong>${esc(x.name.it)}</strong>${x.name.en ? `<small>${esc(x.name.en)}</small>` : ''}<em>${esc(regionName(x.region))} · on the food map</em></span></a></li>`;
  // jak „Drink with it”: 5 od razu, reszta zwinięta (nie zwijamy jednej pozycji)
  const top = rows.length > 6 ? rows.slice(0, 5) : rows, more = rows.slice(top.length);
  box.innerHTML = `<h3>Pairs with</h3><ul class="dish-list">${top.map(row).join('')}</ul>${more.length
    ? `<details class="list-more"><summary>${more.length} more dishes</summary><ul class="dish-list">${more.map(row).join('')}</ul></details>` : ''}`;
  // pieczątka dania bez ilustracji to <use href="#ic-…">, a strona napojów nie ma tych symboli: wstawiamy rysunek wprost
  for (const u of box.querySelectorAll('use')) {
    const inner = DISH_ICONS.get((u.getAttribute('href') ?? '').replace('#ic-', ''));
    if (inner) u.parentElement!.innerHTML = inner;
  }
  // pary ze źródeł dań (pairsSources): pod listą „From …”, jak przy „Goes well with”
  const src = JSON.parse(box.dataset.pairSrc || '{}') as Record<string, string>;
  const cited = rows.filter((x) => src[x.id]);
  if (cited.length) box.insertAdjacentHTML('beforeend', `<p class="muted gw-src">Pairing from ${cited.map((x) =>
    `${cited.length > 1 ? `${esc(x.name.it)}: ` : ''}<a href="${esc(src[x.id])}" target="_blank" rel="noopener">${esc(sourceLabel(src[x.id]))}</a>`).join('; ')}</p>`);
}

export function renderPanel(el: HTMLElement, p: PanelState, ctx: Ctx) {
  const vis = ctx.visible;
  let html = '';
  if (p.kind === 'intro') {
    const codes = [...new Set(drinks.flatMap((d) => [d.region, ...(d.alsoIn ?? [])]))].sort();
    const nW = drinks.filter((d) => d.type === 'wine').length, nS = drinks.length - nW;
    html = `<h2>Drinks of Italy</h2>
      <p class="lede">${nW} wines and ${nS} other drinks (grappa, liqueurs, vermouth, aperitivi and amari) across ${codes.length} regions. Pick a region on the map, then a stamp.</p>
      <p><a class="wine-link" href="${BASE}">Back to the food map</a></p>
      <ul class="region-list">${codes.map((c) => ({ c, n: drinksByRegion(c).filter(vis).length })).filter(({ n }) => n).map(({ c, n }) => `<li><button data-region="${c}"><span>${esc(regionName(c))}</span><b>${n}</b></button></li>`).join('')}</ul>
      ${exploreSection()}
      <section class="wine-styles"><h3>What the stamps mean</h3>
        <ul>${(Object.keys(DRINK_KINDS) as DrinkKind[]).filter((k) => k !== 'wine').map((k) => `<li>${wineStamp(k, 36)}<span class="ws-chip" style="${wineVars(k)}">${lookName(k)}</span></li>`).join('')}</ul>
        <p class="muted">Wines are coloured by style: red, white, rosé, sparkling, lightly sparkling, sweet and fortified.</p>
      </section>
      ${responsibly}
      ${credits}`;
  } else if (p.kind === 'region') {
    const items = drinksByRegion(p.code).filter(vis);
    const key = items.filter(isKeyDrink), more = items.filter((d) => !isKeyDrink(d));
    html = `<button class="back" data-reset>← All of Italy</button>
      <h2>${esc(regionName(p.code))}</h2><p class="subtitle">${items.length} drinks</p>
      ${groupedHtml(key)}${moreDocHtml(more)}`;
  } else if (p.kind === 'province') {
    const all = drinksByRegion(p.code).filter(vis);
    const here = all.filter((d) => d.provinces?.includes(p.acr));
    const regional = all.filter((d) => !d.provinces?.length);
    html = `<button class="back" data-region="${p.code}">← ${esc(regionName(p.code))}</button>
      <h2>${esc(p.name)} <span class="acr">${esc(p.acr)}</span></h2><p class="subtitle">Province · ${esc(regionName(p.code))}</p>
      <h3>From this province</h3>${here.length ? drinkRowsHtml(here) : `<p class="muted">Nothing here yet. The map keeps growing.</p>`}
      ${regional.length ? `<h3>Made across the region</h3>${drinkRowsHtml(regional)}` : ''}`;
  } else if (p.kind === 'routes') {
    html = `<button class="back" data-reset>← All of Italy</button>
      <h2>Routes</h2><p class="lede">One grape across several regions. Pick a route to see it on the map, numbered in order.</p>
      <ul class="route-list">${ROUTES.map((r) => `<li><button type="button" class="route-row" data-route="${r.id}"><strong>${esc(r.title)}</strong><small>${r.wines.length} wines · ${esc(grapes.get(r.grape)?.name ?? r.grape)}</small><span>${esc(r.sub)}</span></button></li>`).join('')}</ul>`;
  } else if (p.kind === 'route') {
    const r = ROUTES.find((x) => x.id === p.id)!;
    const ws = r.wines.map((id) => drinks.find((d) => d.id === id)!).filter(Boolean);
    const t = tally(ws);
    html = `<button class="back" data-routes>← All routes</button>
      <p class="kicker">Route · ${t.tried} of ${ws.length} tried</p><h2>${esc(r.title)}</h2><p class="lede">${esc(r.sub)}</p>
      <ol class="route-steps">${ws.map((d, i) => `<li><button class="dish-row" data-drink="${esc(d.id)}"><span class="route-n${markOf(d.id) === 'tried' ? ' seen' : ''}" style="${wineVars(drinkLook(d))}">${i + 1}</span>${stampOf(d)}<span class="dish-text"><strong>${esc(d.name.it)}</strong><em>${esc(regionName(d.region))} · ${esc(d.type === 'wine' ? d.grapes.find((g) => g.grape === r.grape)?.note ?? '' : '')}</em></span></button></li>`).join('')}</ol>
      <p><button type="button" class="wine-link cb-map" data-grape="${r.grape}">All wines from ${esc(grapes.get(r.grape)?.name ?? r.grape)}</button></p>`;
  } else if (p.kind === 'grape') {
    html = grapeHtml(p.id, vis);
  } else {
    html = cardHtml(drinks.find((x) => x.id === p.id)!, ctx.listPage);
  }
  el.innerHTML = html;
  el.dataset.kind = p.kind;
  el.scrollTop = 0;
  el.querySelectorAll<HTMLButtonElement>('[data-drink]').forEach((b) => (b.onclick = () => ctx.onDrink(drinks.find((d) => d.id === b.dataset.drink)!)));
  el.querySelectorAll<HTMLButtonElement>('[data-region]').forEach((b) => (b.onclick = () => ctx.onRegion(b.dataset.region!)));
  el.querySelectorAll<HTMLButtonElement>('[data-reset]').forEach((b) => (b.onclick = ctx.onReset));
  el.querySelectorAll<HTMLButtonElement>('[data-route]').forEach((b) => (b.onclick = () => ctx.onRoute(b.dataset.route!)));
  el.querySelectorAll<HTMLButtonElement>('[data-routes]').forEach((b) => (b.onclick = () => ctx.onRoute('')));
  el.querySelectorAll<HTMLButtonElement>('[data-cellar]').forEach((b) => (b.onclick = () => ctx.onCellar(b.dataset.cellar!)));
  el.querySelectorAll<HTMLButtonElement>('[data-mark-drink] [data-mark]').forEach((b) => (b.onclick = () => {
    toggleMark(b.closest<HTMLElement>('[data-mark-drink]')!.dataset.markDrink!, b.dataset.mark as 'tried' | 'want');
  }));
  el.querySelectorAll<HTMLButtonElement>('[data-grape]').forEach((b) => (b.onclick = () => ctx.onGrape(b.dataset.grape!)));
  if (p.kind === 'drink') void fillPairs(el);
}
