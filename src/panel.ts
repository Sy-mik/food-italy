import { CATEGORIES, type Category } from './categories';
import { dishes, dishesByRegion, regionsMeta, iconFor, catVars, type DishEntry } from './data';
import { EXPLAINER_META, isExplainerId, type ExplainerId } from './explainers/ids';
import { diagrams } from './explainers/menu';
import { FAMILY_OF } from './explainers/families/members';
import { SHAPE_OF } from './explainers/pasta-atlas/members';
import { SEASON_OF } from './explainers/seasons/members';
import { AGING_OF } from './explainers/aging/members';
import { BORDER_OF } from './explainers/borders/members';
import { CAPITAL_NAMES, CAPITAL_OF, CAPITAL_OF_REGION } from './explainers/capitals/members';
import { similarDishes, tasteHtml, wireTaste } from './taste';
import { cuisineHtml, wireCuisine } from './cuisine';
import { cutTitle } from './cut-title';
import { regionFlag } from './region-flag';
import { isVisited, markVisited } from './visited';
import { threadListHtml, threadsHtml } from './threads';
import { pixelStageHtml, mountPixelStage } from './pixel';
import { nowHtml } from './now-ui';
import { SCENE_IDS, SCENE_SHOWCASE } from './pixel/ids';
import { cityName, regionName, regionSlug } from './strings';
import { shareHtml, wireShare } from './share';
import { dishStamp, hasIllustration } from './stamp';
import { markOf, tally, toggleMark, wanted, type Mark } from './progress';
import { passportHref, stampCount } from './passport/toast';
import { places, placesFor, mapsHref } from './places';
import { gygHref, donateHref, affiliateOn } from './monetize';
import { areaById, spotById, spotMapsHref, KIND_LABEL, type AreaEntry } from './areas';
import type { Place } from './schema';
import { PROVINCE_NAMES } from './province-names';

export type PanelState =
  | { kind: 'intro' }
  | { kind: 'region'; code: string }
  | { kind: 'dish'; id: string; vs?: string | null }
  | { kind: 'area'; id: string }
  | { kind: 'spot'; id: string };

interface Ctx {
  activeCats: Set<Category>;
  onDish: (d: DishEntry) => void;
  onExplainer: (id: ExplainerId, trigger: HTMLElement, dishId?: string) => void;
  /** Wybór regionu z listy regionów w panelu startowym i przyciskiem „← region” w karcie dania: region
   *  z fokusem robi fokus jak kliknięcie na mapie (B-137, od B-152 także „← region”). */
  onRegion: (code: string) => void;
  /** Panel regionu w fokusie (B-137): miejsce na listę miejsc z mapy z papieru; main.ts wypełnia je (placeRowsHtml), gdy
   *  dane miejsc są wczytane, a do tego czasu sekcja jest ukryta i widać pełną listę dań. */
  placesSlot?: boolean;
  /** Warstwa Places: karta okolicy i karta miejsca (docs/PLAN-MIEJSCA.md). */
  onArea?: (id: string) => void;
  onSpot?: (id: string) => void;
  /** Telefon w widoku listy: karta dania to osobna strona, a „wstecz” wraca do listy. */
  backToList?: () => void;
  /** Karta dania otwarta z planszy stolicy (plansza zostaje obok): „wstecz” wraca do miasta. Ważniejsze niż backToList. */
  backTo?: { label: string; go: () => void };
  onReset: () => void;
  /** Link w panelu w rodzaju #dish/… albo #explainer/… */
  onRoute: (href: string) => void;
  /** Porównanie profilu smaku z innym daniem (null = koniec porównania); tylko stan i adres, sekcja przerysowuje się sama. */
  onCompare?: (id: string | null) => void;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const catShort = (c: Category) => CATEGORIES[c].split(' (')[0];

/** Pieczątka dania jak na mapie: krążek w kolorze kategorii, jasny środek, ikona. */
const stamp = (d: DishEntry, size = 40, cls = '') => dishStamp(d, size, cls);
/** Druga nazwa pod włoską: angielska, a gdy jej brak, polska. */
const alt = (d: DishEntry) => d.name.en ?? d.name.pl;
const tags = (d: DishEntry) => (d.tags ?? []).map((t) => `<span class="tag">${esc(t)}</span>`).join('');

/** Skąd danie: miejsce, prowincje (pełne nazwy ze stałej, niezależnie od wczytania granic) albo cały region. */
function where(d: DishEntry) {
  if (d.place) return d.place;
  if (d.provinces?.length) return d.provinces.map((a) => PROVINCE_NAMES[a] ?? a).join(', ');
  return 'Across the region';
}

/** Źródło jako krótki podpis: „Wikipedia (IT) · Pesto alla genovese”. */
function sourceLabel(url: string) {
  try {
    const u = new URL(url);
    const wiki = u.hostname.match(/^(\w+)\.wikipedia\.org$/);
    const page = decodeURIComponent(u.pathname.split('/').filter(Boolean).pop() ?? '').replace(/_/g, ' ');
    const site = wiki ? `Wikipedia (${wiki[1].toUpperCase()})` : u.hostname.replace(/^www\./, '');
    return page ? `${site} · ${page}` : site;
  } catch {
    return url;
  }
}

/* ---------- postęp: „tried” / „want to try” (src/progress.ts) ---------- */
const MARK_GLYPH: Record<Mark, string> = { tried: '✓', want: '☆' };
const MARK_TEXT: Record<Mark, string> = { tried: 'Tried', want: 'Want to try' };
const markDot = (d: DishEntry) => { const m = markOf(d.id); return m ? `<span class="mark-dot mark-${m}" title="${MARK_TEXT[m]}" aria-label="${MARK_TEXT[m]}">${MARK_GLYPH[m]}</span>` : ''; };
/** Link do paszportu z pieczątkami (src/passport); `from`: kod regionu albo id dania, na którego stronie otworzyć. */
const passportLink = (from?: string, text = 'Passport') => `<a class="ql pp-link" href="${passportHref(from)}"><span aria-hidden="true">✦</span> ${text} <b data-pp-count>${stampCount()}</b></a>`;
function progressHtml(list: DishEntry[], what: string, from?: string) {
  const t = tally(list), pct = t.total ? Math.round((t.tried / t.total) * 100) : 0;
  const mine = t.want ? ` <span class="muted">· ${t.want} on your list</span>` : '';
  // panel regionu (B-179, B-225): jedna linia; pasek i licznik paszportu (0/20 jest też w nagłówku) tam odpadają
  if (from) return `<p class="progress-line"><b>${t.tried}</b> of ${t.total} tried${mine} · <a data-route href="${passportHref(from)}"><span aria-hidden="true">✦</span> Stamps in your passport</a></p>`;
  const line = `<p><b>${t.tried}</b> of ${t.total} ${what} tried${mine}</p>`;
  return `<div class="progress-box">
    ${line}
    <div class="progress-bar" role="progressbar" aria-label="Dishes tried" aria-valuemin="0" aria-valuemax="${t.total}" aria-valuenow="${t.tried}"><span style="width:${pct}%"></span></div>
    ${passportLink(from, 'Open your passport')}
  </div>`;
}
const regionTally = (d: DishEntry) => { const t = tally(dishesByRegion(d.region)); return `${t.tried} of ${t.total} tried`; };
/** Ile dań z „Want to try” ma lokal, czyli może stanąć w planie wyjazdu (#plan). */
const plannable = () => wanted(dishes).length;
const planLabel = (n: number) => `Plan a trip with ${n} ${n === 1 ? 'dish' : 'dishes'} from your list`;
function markRowHtml(d: DishEntry) {
  const m = markOf(d.id);
  return `<div class="mark-row" role="group" aria-label="Your list" data-dish="${esc(d.id)}">
    <button type="button" class="mark-btn mark-tried" data-mark="tried" aria-pressed="${m === 'tried'}"><span aria-hidden="true">✓</span> Tried it</button>
    <button type="button" class="mark-btn mark-want" data-mark="want" aria-pressed="${m === 'want'}"><span aria-hidden="true">☆</span> Want to try</button>
    ${shareHtml(`dish/${d.id}/`, d.name.it)}
    <a class="ql mark-plan" href="#plan"${m === 'want' && plannable() ? '' : ' hidden'}>${planLabel(plannable())}</a>
    <span class="mark-note"><a class="mark-region" data-route href="${passportHref(d.region)}" title="Open ${esc(regionName(d.region))} in your passport">${esc(regionName(d.region))}</a> · <span data-tally>${regionTally(d)}</span></span>
  </div>`;
}
/** Odświeża znaczki ✓ / ☆ przy daniach na listach (dishRowsHtml) bez przerysowania, np. w panelu stolicy, gdy danie
 *  oznaczono w dużej karcie miejsca (main.ts, onProgressChange). */
export function refreshMarkDots(root: HTMLElement) {
  root.querySelectorAll<HTMLElement>('button.dish-row[data-id]').forEach((row) => {
    const d = dishes.find((x) => x.id === row.dataset.id), text = row.querySelector('.dish-text');
    if (!d || !text) return;
    row.querySelector('.mark-dot')?.remove();
    text.insertAdjacentHTML('beforebegin', markDot(d));
  });
}
/** Odświeża przyciski w otwartej karcie bez przerysowania panelu (scena 8-bit gra dalej). */
export function refreshMarks(el: HTMLElement) {
  el.querySelectorAll<HTMLElement>('.mark-row').forEach((row) => {
    const d = dishes.find((x) => x.id === row.dataset.dish);
    if (!d) return;
    const m = markOf(d.id);
    row.querySelectorAll<HTMLButtonElement>('[data-mark]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mark === m)));
    row.querySelector('[data-tally]')!.textContent = regionTally(d);
    const plan = row.querySelector<HTMLElement>('.mark-plan')!, n = plannable();
    plan.hidden = m !== 'want' || !n;
    plan.textContent = planLabel(n);
  });
}

/* ---------- „Keep exploring”: dokąd dalej z karty dania (docs/PLAN-ROZWOJU.md, sekcja 12) ---------- */
const FAMILY_NAME: Record<string, string> = { ragu: 'Ragù', rice: 'Rice', pizza: 'Pizza & focaccia', roman: 'Roman pasta' };

/** Do 3 linków: krewny z rodziny, najbliższy smak, następne danie regionu. Pierwszeństwo mają dania
 *  jeszcze nieotwarte (src/visited.ts); żadne danie nie powtarza się w dwóch linkach. */
function nextPicks(d: DishEntry): { why: string; dish: DishEntry }[] {
  const used = new Set([d.id]);
  const pick = (cands: DishEntry[]) => {
    const free = cands.filter((x) => !used.has(x.id));
    const best = free.find((x) => !isVisited(x.id)) ?? free[0];
    if (best) used.add(best.id);
    return best;
  };
  const out: { why: string; dish: DishEntry }[] = [];
  const fam = FAMILY_OF[d.id];
  if (fam) {
    const rel = pick(dishes.filter((x) => FAMILY_OF[x.id] === fam));
    if (rel) out.push({ why: `Same family · ${FAMILY_NAME[fam] ?? fam}`, dish: rel });
  }
  const taste = pick(similarDishes(d, 3) as DishEntry[]);
  if (taste) out.push({ why: 'Closest in taste', dish: taste });
  // region po kolei: zaczynamy od dania za bieżącym i idziemy w kółko
  const reg = dishesByRegion(d.region), i = reg.findIndex((x) => x.id === d.id);
  const next = pick([...reg.slice(i + 1), ...reg.slice(0, i)]);
  if (next) out.push({ why: `Next in ${regionName(d.region)}`, dish: next });
  return out;
}

function nextHtml(d: DishEntry) {
  const picks = nextPicks(d);
  if (!picks.length) return '';
  return `<section class="next"><h3>Keep exploring</h3>${threadsHtml(d.id)}<ul class="dish-list">${picks.map(({ why, dish }) =>
    `<li><button class="dish-row next-row" data-id="${esc(dish.id)}">${stamp(dish)}<span class="dish-text">
      <em>${esc(why)}</em><strong>${esc(dish.name.it)}</strong></span></button></li>`).join('')}</ul></section>`;
}

/* ---------- „Go deeper”: wszystkie objaśnienia dania jako siatka małych kafli (docs/PLAN-UX.md, krok 4) ---------- */
/** `board`: podpis powrotu do planszy, przy której stoi karta; kafel tej samej planszy tylko by do niej wracał, jak „wstecz”. */
function deeperHtml(d: DishEntry, board?: string) {
  const tiles: { id: ExplainerId; label: string }[] = [];
  const add = (id: ExplainerId | null | undefined, label = id ? EXPLAINER_META[id].label : '') => { if (id) tiles.push({ id, label }); };
  add(d.explainer);
  if (FAMILY_OF[d.id] && d.explainer !== 'families') add('families');
  if (SHAPE_OF[d.id]) add('pasta-shapes');
  // ser: miesiące robienia albo otwarcia, nie „sezon” (ser najpierw dojrzewa)
  if (SEASON_OF[d.id]) add('seasons', SEASON_OF[d.id].startsWith('cheese:') ? "When it's made" : undefined);
  if (AGING_OF[d.id]) add('aging');
  if (BORDER_OF[d.id]) add('borders');
  if (CAPITAL_OF[d.id] && board !== CAPITAL_NAMES[CAPITAL_OF[d.id]] && board !== regionName(d.region)) add('capitals', `${EXPLAINER_META.capitals.label}: ${CAPITAL_NAMES[CAPITAL_OF[d.id]]}`);
  if (!tiles.length) return '';
  return `<section class="deeper"><h3>Go deeper</h3><div class="deeper-grid">${tiles.map(({ id, label }) => {
    const m = EXPLAINER_META[id];
    return `<button type="button" class="deeper-tile" data-explainer="${id}" data-dish="${esc(d.id)}" title="${esc(m.sub)}"><span class="how-play" aria-hidden="true">${m.glyph}</span><span>${esc(label)}</span></button>`;
  }).join('')}</div></section>`;
}

/* ---------- przewodnik po daniu z danych (`guide` w data/regions, B-244): składniki, historia, jak zamówić, dobra wersja ---------- */
/** Lokale stoją zaraz po „How to order it”: to odpowiedź, po którą turysta otwiera kartę. */
function guideHtml(d: DishEntry) {
  const g = d.guide, eat = whereToEatHtml(d);
  if (!g) return eat;
  const part = (title: string, text?: string) => (text ? `<h3>${title}</h3><p>${esc(text)}</p>` : '');
  return `<section class="guide">${g.ingredients ? `<p class="made-with"><b>Made with</b> ${g.ingredients.map(esc).join(', ')}</p>` : ''}
    ${part('How to order it', g.order)}</section>${eat}
    ${g.good || g.history ? `<section class="guide">${part('How to spot a good one', g.good)}${part('History', g.history)}</section>` : ''}`;
}

/* ---------- „Place and story”: miejsce z planszy regionu i ciekawostki o daniu (src/dish-places.ts) ---------- */
const FACTS_SHOWN = 3;
/** Teksty miejsc są w pliku miasta (cities/), wczytywanym przy pierwszej karcie; danie bez miejsca nie dostaje sekcji.
 *  `board`: podpis powrotu do planszy, przy której stoi karta; tam bez linków, bo miejsce jest już pod kartą. */
async function storyHtml(d: DishEntry, board?: string) {
  const city = CAPITAL_OF_REGION[d.region];
  if (!city) return '';
  const [{ cityTags }, { dishPlaces }] = await Promise.all([import('./map/focus-places'), import('./dish-places')]);
  const [top, ...rest] = dishPlaces(d.id, await cityTags(city), (id) => dishes.find((x) => x.id === id)?.name.it ?? '');
  if (!top) return '';
  const href = (id: string) => `#explainer/capitals/${city}/${encodeURIComponent(id)}`;
  const facts = (xs: [string, string][]) => `<dl>${xs.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>`;
  // jeden ukryty fakt zajmuje tyle co przycisk, więc zwijamy dopiero od dwóch
  const n = top.facts.length > FACTS_SHOWN + 1 ? FACTS_SHOWN : top.facts.length, more = top.facts.slice(n);
  return `<h3>Place and story</h3><h4>${esc(top.name)}</h4><p>${esc(top.text)}</p>${n ? facts(top.facts.slice(0, n)) : ''}
    ${more.length ? `<details class="list-more"><summary>${more.length} more facts</summary>${facts(more)}</details>` : ''}
    ${board === CAPITAL_NAMES[city] || board === regionName(d.region) ? '' : `<p class="story-links"><a data-route href="${href(top.id)}">See this place on the map</a>${rest.map((t) => `<a data-route href="${href(t.id)}">${esc(t.name)}</a>`).join('')}</p>`}`;
}

/* ---------- „Where to eat”: miejsca z data/places (docs/PLAN-ROZWOJU.md, sekcja 2) ---------- */
const EAT_SHOWN = 3;
export function whereToEatHtml(d: Pick<DishEntry, 'id' | 'region'>) {
  const hits = placesFor(d.id);
  if (!hits.length) return '';
  // jeden ukryty lokal zajmuje tyle co przycisk, więc zwijamy dopiero od dwóch (jak ciekawostki wyżej)
  const n = hits.length > EAT_SHOWN + 1 ? EAT_SHOWN : hits.length, more = hits.slice(n);
  const items = (xs: typeof hits) => `<ul class="eat-list">${xs.map(({ place: p, note }) => placeItemHtml(p, note)).join('')}</ul>`;
  return `<section class="eat"><h3>Where to eat it</h3>${items(hits.slice(0, n))}${more.length ? `<details class="list-more"><summary>${more.length} more places</summary>${items(more)}</details>` : ''}${toursHtml(hits.map((h) => h.place), d.region)}
    <p class="eat-foot muted">Picked by hand from the guides and reviews linked on each entry. Places change, so check before you go.</p></section>`;
}

/** Jeden link partnerski GetYourGuide pod listą lokali (B-082): miasto, gdy wszystkie lokale są w jednej gminie, inaczej
 *  region. Nazwa po angielsku, bo turyści szukają po angielsku (B-090). Bez identyfikatora partnera (src/monetize.ts)
 *  nic się nie renderuje. Oznaczenie stoi przy samym linku. */
function toursHtml(list: Place[], region: string) {
  const towns = [...new Set(list.map((p) => p.comune))];
  const where = towns.length === 1 ? cityName(towns[0]) : regionName(region);
  const href = gygHref(where);
  if (!href) return '';
  return `<p class="eat-aff"><a href="${esc(href)}" target="_blank" rel="sponsored noopener">Food tours in ${esc(where)} on GetYourGuide ↗</a>
    <span class="paid-label">Affiliate link · we may earn a commission</span></p>`;
}

/** Lokal z data/places jako pozycja listy (wspólne dla „Where to eat it” i karty miejsca). */
function placeItemHtml(p: Place, note?: string) {
  return `<li>
      <p class="eat-name">${p.website ? `<a href="${esc(p.website)}" target="_blank" rel="noopener">${esc(p.name)}</a>` : esc(p.name)}</p>
      <p class="eat-meta">${esc(p.type[0].toUpperCase() + p.type.slice(1))} · ${esc(cityName(p.comune))}${(p.recommendedBy ?? []).map((r) => ` <span class="tag">${esc(r)}</span>`).join('')}</p>
      ${note ? `<p class="eat-note">${esc(note)}</p>` : ''}
      <p class="eat-links"><a href="${esc(mapsHref(p))}" target="_blank" rel="noopener">Open in Maps ↗</a>${p.sources.map((u, i) => `<a href="${esc(u)}" target="_blank" rel="noopener" title="${esc(sourceLabel(u))}">${p.sources.length > 1 ? `Source ${i + 1}` : 'Source'} ↗</a>`).join('')}</p>
    </li>`;
}

/* ---------- warstwa Places: karta okolicy i karta miejsca (docs/PLAN-MIEJSCA.md, krok 2) ---------- */
const monthYear = (day: string) => new Date(day + 'T12:00:00').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
const draftNote = (a: AreaEntry) => a.status === 'draft' ? `<p class="area-draft muted">Draft · not on the public map yet</p>` : '';

function areaHtml(a: AreaEntry) {
  return `<button class="back" data-reset>← All of Italy</button>
    <p class="area-kicker">Places</p>
    <h2>${esc(a.name.en)}</h2><p class="subtitle">${esc(PROVINCE_NAMES[a.province] ?? a.province)} · ${esc(regionName(a.region))} · ${a.spots.length} places</p>
    ${draftNote(a)}
    <p class="lede">${esc(a.lede.en)}</p>
    ${a.board ? `<a class="how-btn" data-route href="#explainer/areas/${encodeURIComponent(a.id)}"><span class="how-play" aria-hidden="true">▦</span><span><strong>Open the board</strong><small>The whole area as a model, every place on it</small></span></a>` : ''}
    <ul class="spot-list">${a.spots.map((s) => `<li><button class="spot-row kind-${s.kind}" data-spot="${esc(s.id)}"><span class="spot-dot" aria-hidden="true"></span><span class="dish-text"><strong>${esc(s.name.en)}</strong><em>${esc(KIND_LABEL[s.kind])}</em></span></button></li>`).join('')}</ul>
    ${a.posts.length ? `<section class="from-channel"><h3>From the channel</h3><ul class="sources">${a.posts.map((p) => `<li><a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.title)}</a> <span class="muted">${esc(monthYear(p.date))}</span></li>`).join('')}</ul></section>` : ''}
    <p class="muted area-checked">Checked ${esc(monthYear(a.verifiedAt))}</p>`;
}

function spotHtml(a: AreaEntry, id: string) {
  const s = a.spots.find((x) => x.id === id)!;
  const near = s.dishes.map((d) => dishes.find((x) => x.id === d)).filter((d): d is DishEntry => !!d);
  const eat = s.eat.map((e) => places.find((x) => x.id === e)).filter((p): p is Place => !!p && p.status === 'open');
  return `<button class="back" data-area="${esc(a.id)}">← ${esc(a.name.en)}</button>
    <p class="area-kicker spot-kicker kind-${s.kind}"><span class="spot-dot" aria-hidden="true"></span>${esc(KIND_LABEL[s.kind])}</p>
    <h2>${esc(s.name.en)}</h2><p class="subtitle">${esc(a.name.en)} · ${esc(regionName(a.region))}</p>
    ${draftNote(a)}
    <p class="desc">${esc(s.text.en)}</p>
    ${s.tip ? `<aside class="spot-tip"><p class="spot-tip-head">From the author</p><p>${esc(s.tip.en)}</p></aside>` : ''}
    ${s.facts.length ? `<dl class="facts">${s.facts.map((f) => `<dt>${esc(f.label.en)}</dt><dd>${esc(f.value.en)}</dd>`).join('')}</dl>` : ''}
    <p class="eat-links"><a href="${esc(spotMapsHref(s))}" target="_blank" rel="noopener">Open in Maps ↗</a>${a.board ? `<a data-route href="#explainer/areas/${encodeURIComponent(a.id)}/${encodeURIComponent(s.id)}">See it on the board</a>` : ''}</p>
    ${near.length ? `<h3>Eat nearby</h3>${dishRowsHtml(near)}` : ''}
    ${eat.length ? `<section class="eat"><h3>Where to eat</h3><ul class="eat-list">${eat.map((p) => placeItemHtml(p)).join('')}</ul>${toursHtml(eat, a.region)}</section>` : ''}
    ${a.posts.length ? `<section class="from-channel"><h3>From the channel</h3><ul class="sources">${a.posts.map((p) => `<li><a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.title)}</a></li>`).join('')}</ul></section>` : ''}
    <h3>Sources</h3><ul class="sources">${s.sources.map((u) => `<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(sourceLabel(u))}</a></li>`).join('')}</ul>
    <p class="muted area-checked">Checked ${esc(monthYear(a.verifiedAt))}</p>`;
}

function list(items: DishEntry[]) {
  if (!items.length) return `<p class="muted">No dishes in the selected categories.</p>`;
  return dishRowsHtml(items);
}

/** Miejsce bez dania na liście: rysunek z mapy z papieru (`glyph` w region.spots) na pierścieniu, a bez niego czerwony punkt. */
const noDish = (glyph?: string) => glyph
  ? `<svg class="fm place-glyph" viewBox="-10 -10 20 20" aria-hidden="true"><circle r="9.5" fill="#76604a"/><circle r="7" fill="#fbf4e4"/><svg class="vig" x="-5.7" y="-5.7" width="11.4" height="11.4" viewBox="0 0 20 20">${glyph}</svg></svg>`
  : '<span class="place-nostamp" aria-hidden="true"></span>';

/** Miejsca regionu z mapy z papieru w panelu fokusu (B-137): te same naklejki co na mapie, w wierszach jak dania
 *  (pieczątka pierwszego dania miejsca, nazwa z karty, druga część nazwy, dania); kliknięcie otwiera dużą kartę miejsca.
 *  W fokusie wektorowym (B-153) miejsca z planszy stolicy pod innym tytułem; kliknięcie otwiera planszę na tym miejscu. */
export function placeRowsHtml(rows: { id: string; name: string; about?: string; dishes: string[]; glyph?: string }[], title = 'Places on the map') {
  if (!rows.length) return '';
  return `<h3>${esc(title)}</h3><ul class="dish-list place-list">${rows.map((r) => {
    const ds = r.dishes.map((id) => dishes.find((d) => d.id === id)).filter((d): d is DishEntry => !!d);
    // opis miejsca, który tylko powtarza nazwę dania z linii niżej, odpada (B-232)
    const about = r.about && !ds.some((d) => d.name.it.toLowerCase().includes(r.about!.toLowerCase())) ? r.about : '';
    return `<li><button class="dish-row" data-place="${esc(r.id)}">${ds[0] ? stamp(ds[0]) : noDish(r.glyph)}<span class="dish-text">
        <strong>${esc(r.name)}</strong>${about ? `<small>${esc(about)}</small>` : ''}
        ${ds.length ? `<em>${ds.map((d) => esc(d.name.it)).join(' · ')}</em>` : ''}</span></button></li>`;
  }).join('')}</ul>`;
}

/** Winieta bez ruchu: rożen stoi w położeniu startowym. */
export const stillVig = (vig: string) => vig.replace(/data-spit="(\S+) (\S+) (\S+)[^"]*"/g, 'transform="translate($1 $2) rotate($3)"');
export interface PlaceGroupRow { id: string; name: string; about?: string; dishes: string[]; glyph?: string; map?: { in: boolean; name: string; vig: string } }
/** Miejsca regionu w panelu fokusu na komputerze (B-257): winieta i nazwa z mapy jako nagłówek (kartka miejsca), pod nią dania
 *  (kartka z rozłożonym daniem). Stolica pierwsza: jej nagłówek otwiera planszę, a pod nim stoją dania wszystkich jej miejsc. */
export function placeGroupsHtml(rows: PlaceGroupRow[]) {
  const dish = (r: PlaceGroupRow, id: string, sub?: string) => {
    const d = dishes.find((x) => x.id === id);
    return d ? `<li><button class="dish-row" data-place="${esc(r.id)}" data-id="${esc(id)}">${stamp(d, 34)}${markDot(d)}<span class="dish-text"><strong>${esc(d.name.it)}</strong>${sub ?? alt(d) ? `<small>${esc((sub ?? alt(d))!)}</small>` : ''}</span></button></li>` : '';
  };
  const group = (m: { name: string; vig: string }, id: string, items: string, about = '') => `<li class="pg"><h4><button class="pg-head" data-place="${esc(id)}">
    <svg class="fm pg-vig" viewBox="-4 -4 108 88" aria-hidden="true"><g class="vig still">${stillVig(m.vig)}</g></svg><span><b>${esc(m.name)}</b>${about && `<small>${esc(about)}</small>`}</span></button></h4>${items && `<ul class="dish-list">${items}</ul>`}</li>`;
  const inCity = rows.filter((r) => r.map?.in), rest = rows.filter((r) => r.map && !r.map.in);
  // miejsce w stolicy bez dania (np. okienko na wino): wiersz z samą nazwą
  const city = inCity.map((r) => r.dishes.map((id) => dish(r, id, r.name)).join('') || `<li><button class="dish-row" data-place="${esc(r.id)}">${noDish(r.glyph)}<span class="dish-text"><strong>${esc(r.name)}</strong></span></button></li>`).join('');
  return `<h3>Places and their dishes</h3><ul class="place-groups">${inCity[0] ? group(inCity[0].map!, '', city) : ''}${rest.map((r) => group(r.map!, r.id, r.dishes.map((id) => dish(r, id)).join(''), r.dishes.length ? '' : r.about)).join('')}</ul>`;
}

/** Wiersze dań (pieczątka, znacznik postępu, nazwy, kategoria i miejsce). Też w widoku listy (src/listview.ts). */
export function dishRowsHtml(items: DishEntry[]) {
  return `<ul class="dish-list">${items
    .map(
      (d) => `<li><button class="dish-row" data-id="${esc(d.id)}">${stamp(d)}${markDot(d)}<span class="dish-text">
        <strong>${esc(d.name.it)}</strong>${alt(d) ? `<small>${esc(alt(d)!)}</small>` : ''}
        <em>${esc(catShort(d.category))} · ${esc(where(d))}</em></span>${tags(d)}</button></li>`,
    )
    .join('')}</ul>`;
}

/** Skróty: plansze (explainers/menu.ts), „This month in Italy” i dania według sceny 8-bit. Prawdziwe linki (można je
 *  skopiować i wysłać). `compact` (nagłówek na desktopie): „Explore ▾” i paszport, nic więcej (docs/PLAN-UX.md, krok 3).
 *  Bez niego (panel startowy na telefonie): przycisk na planszę i menu na scenę. */
export function shortcutsHtml() {
  // wizytówka sceny na górze, potem pozostałe dania tej sceny
  const menus = SCENE_IDS.map((id) => {
    const all = dishes.filter((d) => d.scene === id);
    const first = all.find((d) => d.id === SCENE_SHOWCASE[id]);
    return { id, list: first ? [first, ...all.filter((d) => d !== first)] : all };
  }).filter((m) => m.list.length);
  const xs = diagrams();
  const item = (d: DishEntry, show = false) => `<a class="ql-item${show ? ' ql-show' : ''}" href="#dish/${encodeURIComponent(d.id)}">${esc(d.name.it)}<small>${esc(regionName(d.region))}</small></a>`;
  const sceneName = (id: string) => id[0].toUpperCase() + id.slice(1);
  const n = menus.reduce((k, m) => k + m.list.length, 0);
  return `<details class="ql-menu xm-menu"><summary class="ql ql-drop">Explore</summary>
    <div class="ql-pop xm-pop">
      ${nowHtml('explore')}
      ${xs.length ? `<p class="xm-head">Boards and diagrams</p>${xs.map((m) => `<a class="ql-item xm-item" href="${esc(m.href)}" title="${esc(m.sub)}"><span class="xm-glyph" aria-hidden="true">${m.glyph}</span><span class="xm-text">${esc(m.title)}<small>${esc(m.sub)}</small></span></a>`).join('')}` : ''}
      ${menus.length ? `<details class="xm-scenes"><summary>Dishes by 8-bit scene <small>${n}</small></summary>
        <div class="xm-scene-grid">${menus.map((m) => `<div class="ql-group"><p class="ql-head">${esc(sceneName(m.id))}</p>${m.list.map((d, i) => item(d, i === 0)).join('')}</div>`).join('')}</div></details>` : ''}
      <a class="ql-item xm-item xm-passport" href="${passportHref()}"><span class="xm-glyph" aria-hidden="true">✦</span><span class="xm-text"><b>Passport</b><small>Your stamps and badges, <span data-pp-count>${stampCount()}</span></small></span></a>
    </div></details><a class="ql trip-link" href="#plan">My trip</a>${passportLink()}`;
}

/** Wejście do podróży (#plan, B-083, docs/PLAN-PLANER.md): w panelu startowym i w karcie regionu, gdzie dopisuje region.
 *  Sam planer jest w osobnym module (src/planner), tu tylko link. */
function planEntryHtml(code?: string) {
  const n = code ? 0 : plannable();
  return `<p class="plan-entry"><a class="ql" href="#plan${code ? `/+${code}` : ''}">${code ? `Add ${esc(regionName(code))} to my trip` : 'My trip'}</a>
    <span class="muted">${n ? `Starts with ${n} ${n === 1 ? 'dish' : 'dishes'} from your list` : 'Day by day, on a paper map of the region'}</span></p>`;
}

/** „Start with a dish” w panelu startowym (B-230): kilka dań, które zna prawie każdy. */
export const STARTERS = ['pizza-napoletana', 'carbonara', 'tortellini', 'pesto-genovese', 'risotto-alla-milanese', 'arancine', 'tiramisu', 'cannolo'];
const starterHtml = () => `<section class="starters"><h3>Start with a dish</h3><div class="starter-grid">${STARTERS.flatMap((id) => dishes.find((d) => d.id === id) ?? [])
  .map((d) => `<a class="ql-item starter" href="#dish/${d.id}">${dishStamp(d, 52)}<span>${esc(d.name.it)}</span></a>`).join('')}</div></section>`;

/** Uznanie autorstwa granic ISTAT (CC-BY); wspólne dla panelu i stopki planera. */
export const BORDERS_CREDIT = `Borders © <a href="https://www.istat.it/" target="_blank" rel="noopener">ISTAT</a>, CC-BY, via
  <a href="https://github.com/openpolis/geojson-italy" target="_blank" rel="noopener">openpolis/geojson-italy</a>.`;

const credits = () => `${supportHtml()}<p class="panel-credits"><a href="${import.meta.env.BASE_URL}dishes/">All dishes, region by region</a>.
  ${BORDERS_CREDIT}
  Town names © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors, ODbL.
  Dish notes are our own summaries of the sources listed on each card.${affiliateOn() ? `
  Links marked “Affiliate link” go to GetYourGuide: if you book through one, we may earn a commission at no extra cost to you.
  The places we list are not paid for.` : ''}</p>`;

/** Przycisk darowizn nad stopką panelu startowego (B-082); bez adresu w src/monetize.ts nic się nie renderuje. */
function supportHtml() {
  const href = donateHref();
  if (!href) return '';
  return `<p class="support"><a class="support-btn" href="${esc(href)}" target="_blank" rel="noopener">Support the map ↗</a>
    <span class="paid-label">Voluntary donation. The map stays free either way.</span></p>`;
}

export function renderPanel(el: HTMLElement, p: PanelState, ctx: Ctx) {
  const vis = (d: DishEntry) => ctx.activeCats.has(d.category);
  let html = '';

  if (p.kind === 'intro') {
    const counts = [...regionsMeta.values()]
      .map((r) => ({ code: r.region, n: dishesByRegion(r.region).length }))
      .sort((a, b) => a.code.localeCompare(b.code));
    // kolejność z docs/PLAN-UX.md, krok 3: powitanie, ten miesiąc, postęp i paszport, nitki, regiony
    html = `<h2>Benvenuti</h2>
      <p class="lede">A map of what Italy eats: ${dishes.length} dishes across ${regionsMeta.size} regions. Pick a region on the map or a dish below, and mark what you have tried as you go.</p>
      ${starterHtml()}
      ${nowHtml()}
      ${planEntryHtml()}
      ${progressHtml(dishes, 'dishes')}
      ${wanted(dishes).length ? `<details class="want-list"><summary>Want to try <b>${wanted(dishes).length}</b></summary>${list(wanted(dishes))}</details>` : ''}
      <section class="intro-threads"><h3>Threads to follow</h3><p class="muted">Short trails of dishes that belong together.</p>${threadListHtml()}</section>
      <ul class="region-list">${counts.map(({ code, n }) => `<li><button data-pick-region="${code}"><span>${esc(regionName(code))}</span><b>${tally(dishesByRegion(code)).tried ? `<i>${tally(dishesByRegion(code)).tried}</i>/` : ''}${n}</b></button></li>`).join('')}</ul>
      ${credits()}`;
  } else if (p.kind === 'region') {
    const meta = regionsMeta.get(p.code)!;
    const items = dishesByRegion(p.code).filter(vis);
    const capitalOfRegion = CAPITAL_OF_REGION[p.code];
    html = `<button class="back" data-reset>← All of Italy</button>
      <h2 class="fm-cut" aria-label="${esc(regionName(p.code))}">${cutTitle(regionName(p.code))}${regionFlag(p.code)}</h2><p class="subtitle">${meta.name.it !== regionName(p.code) ? `${esc(meta.name.it)} · ` : ''}${items.length} dishes</p>
      ${progressHtml(dishesByRegion(p.code), 'dishes', p.code)}
      <p class="share-row">${shareHtml(`region/${regionSlug(p.code)}/`, `Food of ${regionName(p.code)}`)}</p>
      ${ctx.placesSlot ? `<section class="place-sec" data-places hidden></section>` : ''}
      <section data-region-dishes><h3>Dishes</h3>${list(items)}</section>
      ${planEntryHtml(p.code)}
      ${cuisineHtml(p.code)}
      ${capitalOfRegion ? `<button class="how-btn how-family" data-explainer="capitals" data-dish="${capitalOfRegion}"><span class="how-play" aria-hidden="true">${EXPLAINER_META.capitals.glyph}</span><span><strong>${esc(EXPLAINER_META.capitals.label)}: ${esc(CAPITAL_NAMES[capitalOfRegion])}</strong><small>${esc(EXPLAINER_META.capitals.sub)}</small></span></button>` : ''}`;
  } else if (p.kind === 'area') {
    html = areaHtml(areaById(p.id)!);
  } else if (p.kind === 'spot') {
    html = spotHtml(spotById(p.id)!.area, p.id);
  } else {
    const d = dishes.find((x) => x.id === p.id)!;
    // otwarta karta liczy się do postępu nitek, zanim policzymy ramkę nitki i „Keep exploring”
    markVisited(d.id);
    // danie z ilustracją: talerz w dużej okrągłej pieczątce przy nazwie
    const plate = hasIllustration(d);
    // kolejność z docs/PLAN-UX.md, krok 4: nazwa, oznaczenia i opis na pierwszym ekranie; scena, smak i miejsca niżej;
    // wszystkie objaśnienia w jednej siatce „Go deeper”; fakty i źródła na końcu
    html = `${ctx.backTo ? `<button class="back" data-back-to>← ${esc(ctx.backTo.label)}</button>` : ctx.backToList ? `<button class="back" data-list-back>← Back to list</button>` : `<button class="back" data-region="${d.region}">← ${esc(regionName(d.region))}</button>`}
      <div class="dish-head${plate ? ' has-plate' : ''}${d.name.it.split(' ').some((w) => w.length > 13) ? ' long' : ''}">${plate ? stamp(d, 112, 'plate') : stamp(d, 56)}<div><h2 class="dish-name">${esc(d.name.it)}</h2>${alt(d) ? `<p class="subtitle">${esc(alt(d)!)}</p>` : ''}</div></div>
      <p class="meta">${regionFlag(d.region)}<span class="cat" style="${catVars(d.category)}">${esc(CATEGORIES[d.category])}</span>${tags(d)}</p>
      <p class="desc">${esc(d.description.en ?? d.description.pl ?? '')}</p>
      ${markRowHtml(d)}
      ${guideHtml(d)}
      <section class="story" data-story="${esc(d.id)}" hidden></section>
      ${pixelStageHtml(d)}
      ${tasteHtml(d, p.vs)}
      ${d.category === 'formaggio' || d.category === 'salume' ? `<section class="nutrition" data-nutrition="${esc(d.id)}" hidden></section>` : ''}
      ${deeperHtml(d, ctx.backTo?.label)}
      <section class="drink-with" data-drink-with="${esc(d.id)}" hidden></section>
      ${nextHtml(d)}
      <dl class="facts"><dt>Region</dt><dd>${esc(regionName(d.region))}</dd><dt>From</dt><dd>${esc(where(d))}</dd></dl>
      <h3>Sources</h3><ul class="sources">${d.sources.map((s) => `<li><a href="${esc(s)}" target="_blank" rel="noopener">${esc(sourceLabel(s))}</a></li>`).join('')}</ul>`;
  }

  el.innerHTML = html;
  el.dataset.kind = p.kind;
  el.scrollTop = 0;
  if (p.kind === 'dish') {
    const d = dishes.find((x) => x.id === p.id)!;
    mountPixelStage(el, d);
    wireTaste(el, d, (id) => { p.vs = id; ctx.onCompare?.(id); });
  }
  el.querySelectorAll<HTMLButtonElement>('[data-id]').forEach((b) => (b.onclick = () => ctx.onDish(dishes.find((d) => d.id === b.dataset.id)!)));
  el.querySelectorAll<HTMLButtonElement>('[data-region]').forEach((b) => (b.onclick = () => ctx.onRegion(b.dataset.region!)));
  el.querySelectorAll<HTMLButtonElement>('[data-pick-region]').forEach((b) => (b.onclick = () => ctx.onRegion(b.dataset.pickRegion!)));
  wireCuisine(el, (id) => { const d = dishes.find((x) => x.id === id); if (d) ctx.onDish(d); });
  el.querySelectorAll<HTMLButtonElement>('[data-reset]').forEach((b) => (b.onclick = ctx.onReset));
  el.querySelectorAll<HTMLButtonElement>('[data-spot]').forEach((b) => (b.onclick = () => ctx.onSpot?.(b.dataset.spot!)));
  el.querySelectorAll<HTMLButtonElement>('[data-area]').forEach((b) => (b.onclick = () => ctx.onArea?.(b.dataset.area!)));
  const st = el.querySelector<HTMLElement>('[data-story]');
  if (st) void storyHtml(dishes.find((x) => x.id === st.dataset.story)!, ctx.backTo?.label).then((h) => { if (h && st.isConnected) { st.innerHTML = h; st.hidden = false; wireLinks(st, ctx.onRoute); } })
    .catch((e) => console.warn('story failed to load', e));
  // „Drink with it” (docs/PLAN-WINA.md krok 7): indeks par z napojami wczytujemy dopiero tutaj, osobnym kawałkiem
  const dw = el.querySelector<HTMLElement>('[data-drink-with]');
  if (dw) void import('./wine/pairs-index').then(({ drinkWithHtml }) => { const h = drinkWithHtml(dw.dataset.drinkWith!); if (h && dw.isConnected) { dw.innerHTML = h; dw.hidden = false; } });
  // wartości odżywcze sera lub wędliny (moduł Seasons, krok S5): tabele CREA w osobnym kawałku; bez pozycji w CREA sekcja zostaje ukryta
  const nu = el.querySelector<HTMLElement>('[data-nutrition]');
  if (nu) void import('./seasons/nutrition-html').then(({ dishNutritionHtml }) => {
    const d = dishes.find((x) => x.id === nu.dataset.nutrition)!;
    const h = dishNutritionHtml(d.id, d.name.it);
    if (h && nu.isConnected) { nu.innerHTML = h; nu.hidden = false; }
  });
  el.querySelectorAll<HTMLButtonElement>('[data-list-back]').forEach((b) => (b.onclick = () => ctx.backToList?.()));
  el.querySelectorAll<HTMLButtonElement>('[data-back-to]').forEach((b) => (b.onclick = () => ctx.backTo?.go()));
  el.querySelectorAll<HTMLButtonElement>('.mark-row [data-mark]').forEach((b) => (b.onclick = () => {
    const id = b.closest<HTMLElement>('.mark-row')!.dataset.dish!;
    toggleMark(id, b.dataset.mark as Mark);
    // na telefonie link do planu wyskakuje pod krawędzią panelu, więc podjeżdża w kadr
    b.closest('.mark-row')?.querySelector('.mark-plan:not([hidden])')?.scrollIntoView({ block: 'nearest' });
  }));
  wireLinks(el, ctx.onRoute);
  wireShare(el);
  el.querySelectorAll<HTMLButtonElement>('[data-explainer]').forEach((b) => {
    const id = b.dataset.explainer;
    if (isExplainerId(id)) b.onclick = () => ctx.onExplainer(id, b, b.dataset.dish);
  });
}

/** Przewinięcie dania po powrocie z objaśnienia (B-238). Scena 8-bit i wartości odżywcze dochodzą po chwili, więc przez
 *  najwyżej 1,5 s ponawia, aż treść będzie dość długa. */
export function scrollBack(el: HTMLElement, top: number) {
  const until = performance.now() + 1500;
  const go = () => { el.scrollTop = top; if (el.scrollTop < top - 1 && el.isConnected && performance.now() < until) requestAnimationFrame(go); };
  go();
}

/** Linki #… obsługujemy bez przeładowania; z klawiszem (nowa karta) działają normalnie. */
export function wireLinks(root: HTMLElement, onRoute: (href: string) => void) {
  root.querySelectorAll<HTMLAnchorElement>('a.ql, a.ql-item, a[data-route]').forEach((a) => (a.onclick = (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    // zamykamy całe menu, także zagnieżdżone grupy (Explore ▾ › Dishes by 8-bit scene)
    for (let d = a.closest('details'); d; d = d.parentElement?.closest('details') ?? null) d.removeAttribute('open');
    onRoute(a.getAttribute('href')!);
  }));
  // otwarte jest najwyżej jedno menu scen
  root.querySelectorAll<HTMLDetailsElement>('details.ql-menu').forEach((d) => d.addEventListener('toggle', () => {
    if (d.open) root.querySelectorAll<HTMLDetailsElement>('details.ql-menu[open]').forEach((o) => o !== d && (o.open = false));
  }));
  if (!menusOutsideClick) {
    menusOutsideClick = true;
    document.addEventListener('click', (e) => {
      // przycisk Explore w dolnym pasku sam przełącza menu (main.ts), więc go tu pomijamy
      if ((e.target as Element).closest?.('[data-tab-explore]')) return;
      document.querySelectorAll<HTMLDetailsElement>('details.ql-menu[open]').forEach((d) => { if (!d.contains(e.target as Node)) d.open = false; });
    });
  }
}
let menusOutsideClick = false;
