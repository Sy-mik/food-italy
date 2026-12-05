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
import { isMined } from './coins';
import { threadChipsHtml, threadListHtml, threadsHtml, wireChips } from './threads';
import { pixelStageHtml, mountPixelStage } from './pixel';
import { coinMenuHtml } from './coins-ui';
import { nowHtml } from './now-ui';
import { SCENE_IDS, SCENE_SHOWCASE } from './pixel/ids';
import { regionName } from './strings';
import { dishStamp, hasIllustration } from './stamp';
import { markOf, tally, toggleMark, wanted, type Mark } from './progress';
import { passportHref, stampCount } from './passport/toast';
import { placesFor, mapsHref } from './places';

export type PanelState =
  | { kind: 'intro' }
  | { kind: 'region'; code: string }
  | { kind: 'province'; code: string; acr: string; name: string; contains: (c: [number, number]) => boolean }
  | { kind: 'dish'; id: string; vs?: string | null };

interface Ctx {
  activeCats: Set<Category>;
  provinces: unknown[];
  onDish: (d: DishEntry) => void;
  onExplainer: (id: ExplainerId, trigger: HTMLElement, dishId?: string) => void;
  onRegion: (code: string) => void;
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

/** Nazwy prowincji z geodanych (sigla → nazwa), uzupełniane po wczytaniu prowincji. */
const provNames = new Map<string, string>();
function where(d: DishEntry) {
  if (d.place) return d.place;
  if (d.provinces?.length) return d.provinces.map((a) => provNames.get(a) ?? a).join(', ');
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
  return `<div class="progress-box">
    <p><b>${t.tried}</b> of ${t.total} ${what} tried${t.want ? ` <span class="muted">· ${t.want} on your list</span>` : ''}</p>
    <div class="progress-bar" role="progressbar" aria-label="Dishes tried" aria-valuemin="0" aria-valuemax="${t.total}" aria-valuenow="${t.tried}"><span style="width:${pct}%"></span></div>
    ${passportLink(from, from ? 'Stamps in your passport' : 'Open your passport')}
  </div>`;
}
const regionNote = (d: DishEntry) => { const t = tally(dishesByRegion(d.region)); return `${regionName(d.region)}: ${t.tried} of ${t.total} tried`; };
function markRowHtml(d: DishEntry) {
  const m = markOf(d.id);
  return `<div class="mark-row" role="group" aria-label="Your list" data-dish="${esc(d.id)}">
    <button type="button" class="mark-btn mark-tried" data-mark="tried" aria-pressed="${m === 'tried'}"><span aria-hidden="true">✓</span> Tried it</button>
    <button type="button" class="mark-btn mark-want" data-mark="want" aria-pressed="${m === 'want'}"><span aria-hidden="true">☆</span> Want to try</button>
    <span class="mark-note">${esc(regionNote(d))}</span>
    ${passportLink(d.id)}
  </div>`;
}
/** Odświeża przyciski w otwartej karcie bez przerysowania panelu (scena 8-bit gra dalej). */
export function refreshMarks(el: HTMLElement) {
  el.querySelectorAll<HTMLElement>('.mark-row').forEach((row) => {
    const d = dishes.find((x) => x.id === row.dataset.dish);
    if (!d) return;
    const m = markOf(d.id);
    row.querySelectorAll<HTMLButtonElement>('[data-mark]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mark === m)));
    row.querySelector('.mark-note')!.textContent = regionNote(d);
  });
}

/* ---------- „Keep exploring”: dokąd dalej z karty dania (docs/PLAN-ROZWOJU.md, sekcja 12) ---------- */
const FAMILY_NAME: Record<string, string> = { ragu: 'Ragù', rice: 'Rice', pizza: 'Pizza & focaccia', roman: 'Roman pasta' };

/** Do 3 linków: krewny z rodziny, najbliższy smak, następne danie regionu. Pierwszeństwo mają dania
 *  z niewykopanym pieniążkiem; żadne danie nie powtarza się w dwóch linkach. */
function nextPicks(d: DishEntry): { why: string; dish: DishEntry }[] {
  const used = new Set([d.id]);
  const pick = (cands: DishEntry[]) => {
    const free = cands.filter((x) => !used.has(x.id));
    const best = free.find((x) => !isMined(x.id)) ?? free[0];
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
  return `<section class="next"><h3>Keep exploring</h3>${threadsHtml(d.id)}<ul class="dish-list">${picks.map(({ why, dish }) => {
    const coin = isMined(dish.id) ? 'Coin already found' : 'Coin still to dig up';
    return `<li><button class="dish-row next-row" data-id="${esc(dish.id)}">${stamp(dish)}<span class="dish-text">
      <em>${esc(why)}</em><strong>${esc(dish.name.it)}</strong></span>
      <span class="next-coin${isMined(dish.id) ? ' mined' : ''}" style="${catVars(dish.category)}" title="${coin}" aria-label="${coin}" role="img"></span></button></li>`;
  }).join('')}</ul></section>`;
}

/* ---------- „Where to eat”: miejsca z data/places (docs/PLAN-ROZWOJU.md, sekcja 2) ---------- */
function whereToEatHtml(d: DishEntry) {
  const hits = placesFor(d.id);
  if (!hits.length) return '';
  return `<section class="eat"><h3>Where to eat it</h3><ul class="eat-list">${hits.map(({ place: p, note }) => `<li>
      <p class="eat-name">${p.website ? `<a href="${esc(p.website)}" target="_blank" rel="noopener">${esc(p.name)}</a>` : esc(p.name)}</p>
      <p class="eat-meta">${esc(p.type[0].toUpperCase() + p.type.slice(1))} · ${esc(p.comune)}${(p.recommendedBy ?? []).map((r) => ` <span class="tag">${esc(r)}</span>`).join('')}</p>
      ${note ? `<p class="eat-note">${esc(note)}</p>` : ''}
      <p class="eat-links"><a href="${esc(mapsHref(p))}" target="_blank" rel="noopener">Open in Maps ↗</a>${p.sources.map((u, i) => `<a href="${esc(u)}" target="_blank" rel="noopener" title="${esc(sourceLabel(u))}">${p.sources.length > 1 ? `Source ${i + 1}` : 'Source'} ↗</a>`).join('')}</p>
    </li>`).join('')}</ul>
    <p class="eat-foot muted">Picked by hand from the guides and reviews linked on each entry. Places change, so check before you go.</p></section>`;
}

function list(items: DishEntry[]) {
  if (!items.length) return `<p class="muted">No dishes in the selected categories.</p>`;
  return dishRowsHtml(items);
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

/** Skróty: interaktywne diagramy (explainers/menu.ts) i dania ze scenami 8-bit. Prawdziwe linki (można je
 *  skopiować i wysłać). Na desktopie stoją w nagłówku, na telefonie w panelu startowym. */
/** Skróty: paszport, diagramy i sceny 8-bit. `compact` (nagłówek na desktopie): diagramy i sceny
 *  jako dwa rozwijane menu, żeby nagłówek mieścił się w jednym rzędzie. Bez niego (panel na telefonie): przycisk na diagram i menu na scenę. */
export function shortcutsHtml(compact = false) {
  // wizytówka sceny na górze, potem pozostałe dania tej sceny
  const menus = SCENE_IDS.map((id) => {
    const all = dishes.filter((d) => d.scene === id);
    const first = all.find((d) => d.id === SCENE_SHOWCASE[id]);
    return { id, list: first ? [first, ...all.filter((d) => d !== first)] : all };
  }).filter((m) => m.list.length);
  const xs = diagrams();
  const item = (d: DishEntry, show = false) => `<a class="ql-item${show ? ' ql-show' : ''}" href="#dish/${encodeURIComponent(d.id)}">${esc(d.name.it)}<small>${esc(regionName(d.region))}</small></a>`;
  if (compact) {
    const n = menus.reduce((k, m) => k + m.list.length, 0);
    return `${passportLink()}${coinMenuHtml()}${nowHtml('menu')}
      ${xs.length ? `<details class="ql-menu"><summary class="ql ql-drop">Diagrams <small>${xs.length}</small></summary>
        <div class="ql-pop">${xs.map((m) => `<a class="ql-item ql-xp-item" href="${esc(m.href)}" title="${esc(m.sub)}"><span>${m.glyph} ${esc(m.title)}</span></a>`).join('')}</div></details>` : ''}
      ${menus.length ? `<details class="ql-menu"><summary class="ql ql-drop ql-8bit">8-bit <small>${n}</small></summary>
        <div class="ql-pop ql-pop-wide">${menus.map((m) => `<div class="ql-group"><p class="ql-head">${m.id.toUpperCase()}</p>${m.list.map((d, i) => item(d, i === 0)).join('')}</div>`).join('')}</div></details>` : ''}`;
  }
  return `${passportLink()}${coinMenuHtml()}${xs.length ? `<span class="ql-label ql-label-plain">Diagrams:</span>${xs.map((m) => `<a class="ql ql-xp" href="${esc(m.href)}" title="${esc(m.sub)}">${m.glyph} ${esc(m.title)}</a>`).join('')}` : ''}
    ${menus.length ? `<span class="ql-label">8-bit:</span>${menus.map((m) => `<details class="ql-menu">
      <summary class="ql ql-scene">${m.id.toUpperCase()} <small>${m.list.length}</small></summary>
      <div class="ql-pop">${m.list.map((d) => `<a class="ql-item" href="#dish/${encodeURIComponent(d.id)}">${esc(d.name.it)}<small>${esc(regionName(d.region))}</small></a>`).join('')}</div>
    </details>`).join('')}` : ''}`;
}

const credits = `<p class="panel-credits">Borders © <a href="https://www.istat.it/" target="_blank" rel="noopener">ISTAT</a>, CC-BY, via
  <a href="https://github.com/openpolis/geojson-italy" target="_blank" rel="noopener">openpolis/geojson-italy</a>.
  Dish notes are our own summaries of the sources listed on each card.</p>`;

export function renderPanel(el: HTMLElement, p: PanelState, ctx: Ctx) {
  for (const f of ctx.provinces as { properties: { prov_acr: string; prov_name: string } }[])
    provNames.set(f.properties.prov_acr, f.properties.prov_name);
  const vis = (d: DishEntry) => ctx.activeCats.has(d.category);
  let html = '';

  if (p.kind === 'intro') {
    const counts = [...regionsMeta.values()]
      .map((r) => ({ code: r.region, n: dishesByRegion(r.region).length }))
      .sort((a, b) => a.code.localeCompare(b.code));
    html = `<h2>Benvenuti</h2>
      <p class="lede">A map of what Italy eats, region by region. Pick a region or its capital on the map, or one below. Zoom in on a region to see the villages each food capital draws on.</p>
      <p class="muted">${dishes.length} dishes across ${regionsMeta.size} regions. Mark what you have tried as you go.</p>
      ${progressHtml(dishes, 'dishes')}
      ${wanted(dishes).length ? `<details class="want-list"><summary>Want to try <b>${wanted(dishes).length}</b></summary>${list(wanted(dishes))}</details>` : ''}
      ${nowHtml()}
      <section class="intro-threads"><h3>Threads to follow</h3><p class="muted">Short trails of dishes. Dig up each dish’s coin along the way; finish one for a golden coin.</p>${threadListHtml()}</section>
      <nav class="intro-shortcuts" aria-label="Shortcuts"><h3>Try these</h3>${shortcutsHtml()}</nav>
      <ul class="region-list">${counts.map(({ code, n }) => `<li><button data-region="${code}"><span>${esc(regionName(code))}</span><b>${tally(dishesByRegion(code)).tried ? `<i>${tally(dishesByRegion(code)).tried}</i>/` : ''}${n}</b></button></li>`).join('')}</ul>
      ${credits}`;
  } else if (p.kind === 'region') {
    const meta = regionsMeta.get(p.code)!;
    const items = dishesByRegion(p.code).filter(vis);
    const capitalOfRegion = CAPITAL_OF_REGION[p.code];
    html = `<button class="back" data-reset>← All of Italy</button>
      <h2>${esc(regionName(p.code))}</h2><p class="subtitle">${meta.name.it !== regionName(p.code) ? `${esc(meta.name.it)} · ` : ''}${items.length} dishes</p>
      ${progressHtml(dishesByRegion(p.code), 'dishes', p.code)}
      ${capitalOfRegion ? `<button class="how-btn how-family" data-explainer="capitals" data-dish="${capitalOfRegion}"><span class="how-play" aria-hidden="true">${EXPLAINER_META.capitals.glyph}</span><span><strong>${esc(EXPLAINER_META.capitals.label)}: ${esc(CAPITAL_NAMES[capitalOfRegion])}</strong><small>${esc(EXPLAINER_META.capitals.sub)}</small></span></button>` : ''}
      ${list(items)}`;
  } else if (p.kind === 'province') {
    const all = dishesByRegion(p.code).filter(vis);
    const here = all.filter((d) => d.provinces?.includes(p.acr) || (d.coords && p.contains(d.coords)));
    const regional = all.filter((d) => !d.provinces && !d.coords);
    html = `<button class="back" data-region="${p.code}">← ${esc(regionName(p.code))}</button>
      <h2>${esc(p.name)} <span class="acr">${esc(p.acr)}</span></h2><p class="subtitle">Province · ${esc(regionName(p.code))}</p>
      <h3>From this province</h3>${here.length ? list(here) : `<p class="muted">Nothing here yet. The map keeps growing.</p>`}
      ${regional.length ? `<h3>Found across the region</h3>${list(regional)}` : ''}`;
  } else {
    const d = dishes.find((x) => x.id === p.id)!;
    const xp = d.explainer ? EXPLAINER_META[d.explainer] : null;
    const fam = FAMILY_OF[d.id] && d.explainer !== 'families' ? EXPLAINER_META.families : null;
    const shape = SHAPE_OF[d.id] ? EXPLAINER_META['pasta-shapes'] : null;
    const season = SEASON_OF[d.id] ? EXPLAINER_META.seasons : null;
    const aging = AGING_OF[d.id] ? EXPLAINER_META.aging : null;
    const border = BORDER_OF[d.id] ? EXPLAINER_META.borders : null;
    const capital = CAPITAL_OF[d.id] ? EXPLAINER_META.capitals : null;
    // danie z ilustracją: talerz w dużej okrągłej pieczątce przy nazwie
    const plate = hasIllustration(d);
    html = `${ctx.backTo ? `<button class="back" data-back-to>← ${esc(ctx.backTo.label)}</button>` : ctx.backToList ? `<button class="back" data-list-back>← Back to list</button>` : `<button class="back" data-region="${d.region}">← ${esc(regionName(d.region))}</button>`}
      ${pixelStageHtml(d)}${threadChipsHtml(d.id)}
      <div class="dish-head${plate ? ' has-plate' : ''}">${plate ? stamp(d, 112, 'plate') : stamp(d, 56)}<div><h2 class="dish-name">${esc(d.name.it)}</h2>${alt(d) ? `<p class="subtitle">${esc(alt(d)!)}</p>` : ''}</div></div>
      <p class="meta"><span class="cat" style="${catVars(d.category)}">${esc(CATEGORIES[d.category])}</span>${tags(d)}</p>
      ${markRowHtml(d)}
      <p class="desc">${esc(d.description.en ?? d.description.pl ?? '')}</p>
      ${xp ? `<button class="how-btn" data-explainer="${d.explainer}" data-dish="${esc(d.id)}"><span class="how-play" aria-hidden="true">${xp.glyph}</span><span><strong>${esc(xp.label)}</strong><small>${esc(xp.sub)}</small></span></button>` : ''}
      ${fam ? `<button class="how-btn how-family" data-explainer="families" data-dish="${esc(d.id)}"><span class="how-play" aria-hidden="true">${fam.glyph}</span><span><strong>${esc(fam.label)}</strong><small>${esc(fam.sub)}</small></span></button>` : ''}
      ${shape ? `<button class="how-btn how-family" data-explainer="pasta-shapes" data-dish="${esc(d.id)}"><span class="how-play" aria-hidden="true">${shape.glyph}</span><span><strong>${esc(shape.label)}</strong><small>${esc(shape.sub)}</small></span></button>` : ''}
      ${season ? `<button class="how-btn how-family" data-explainer="seasons" data-dish="${esc(d.id)}"><span class="how-play" aria-hidden="true">${season.glyph}</span><span><strong>${esc(season.label)}</strong><small>${esc(season.sub)}</small></span></button>` : ''}
      ${aging ? `<button class="how-btn how-family" data-explainer="aging" data-dish="${esc(d.id)}"><span class="how-play" aria-hidden="true">${aging.glyph}</span><span><strong>${esc(aging.label)}</strong><small>${esc(aging.sub)}</small></span></button>` : ''}
      ${border ? `<button class="how-btn how-family" data-explainer="borders" data-dish="${esc(d.id)}"><span class="how-play" aria-hidden="true">${border.glyph}</span><span><strong>${esc(border.label)}</strong><small>${esc(border.sub)}</small></span></button>` : ''}
      ${capital ? `<button class="how-btn how-family" data-explainer="capitals" data-dish="${esc(d.id)}"><span class="how-play" aria-hidden="true">${capital.glyph}</span><span><strong>${esc(capital.label)}: ${esc(CAPITAL_NAMES[CAPITAL_OF[d.id]])}</strong><small>${esc(capital.sub)}</small></span></button>` : ''}
      ${tasteHtml(d, p.vs)}
      <dl class="facts"><dt>Region</dt><dd>${esc(regionName(d.region))}</dd><dt>From</dt><dd>${esc(where(d))}</dd></dl>
      ${whereToEatHtml(d)}
      ${nextHtml(d)}
      <h3>Sources</h3><ul class="sources">${d.sources.map((s) => `<li><a href="${esc(s)}" target="_blank" rel="noopener">${esc(sourceLabel(s))}</a></li>`).join('')}</ul>`;
  }

  el.innerHTML = html;
  el.dataset.kind = p.kind;
  el.scrollTop = 0;
  if (p.kind === 'dish') {
    const d = dishes.find((x) => x.id === p.id)!;
    mountPixelStage(el, d);
    wireChips(el);
    wireTaste(el, d, (id) => { p.vs = id; ctx.onCompare?.(id); });
  }
  el.querySelectorAll<HTMLButtonElement>('[data-id]').forEach((b) => (b.onclick = () => ctx.onDish(dishes.find((d) => d.id === b.dataset.id)!)));
  el.querySelectorAll<HTMLButtonElement>('[data-region]').forEach((b) => (b.onclick = () => ctx.onRegion(b.dataset.region!)));
  el.querySelectorAll<HTMLButtonElement>('[data-reset]').forEach((b) => (b.onclick = ctx.onReset));
  el.querySelectorAll<HTMLButtonElement>('[data-list-back]').forEach((b) => (b.onclick = () => ctx.backToList?.()));
  el.querySelectorAll<HTMLButtonElement>('[data-back-to]').forEach((b) => (b.onclick = () => ctx.backTo?.go()));
  el.querySelectorAll<HTMLButtonElement>('.mark-row [data-mark]').forEach((b) => (b.onclick = () => {
    const id = b.closest<HTMLElement>('.mark-row')!.dataset.dish!;
    toggleMark(id, b.dataset.mark as Mark);
  }));
  wireLinks(el, ctx.onRoute);
  el.querySelectorAll<HTMLButtonElement>('[data-explainer]').forEach((b) => {
    const id = b.dataset.explainer;
    if (isExplainerId(id)) b.onclick = () => ctx.onExplainer(id, b, b.dataset.dish);
  });
}

/** Linki #… obsługujemy bez przeładowania; z klawiszem (nowa karta) działają normalnie. */
export function wireLinks(root: HTMLElement, onRoute: (href: string) => void) {
  root.querySelectorAll<HTMLAnchorElement>('a.ql, a.ql-item').forEach((a) => (a.onclick = (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    a.closest('details')?.removeAttribute('open');
    onRoute(a.getAttribute('href')!);
  }));
  // otwarte jest najwyżej jedno menu scen
  root.querySelectorAll<HTMLDetailsElement>('details.ql-menu').forEach((d) => d.addEventListener('toggle', () => {
    if (d.open) root.querySelectorAll<HTMLDetailsElement>('details.ql-menu[open]').forEach((o) => o !== d && (o.open = false));
  }));
  if (!menusOutsideClick) {
    menusOutsideClick = true;
    document.addEventListener('click', (e) => {
      document.querySelectorAll<HTMLDetailsElement>('details.ql-menu[open]').forEach((d) => { if (!d.contains(e.target as Node)) d.open = false; });
    });
  }
}
let menusOutsideClick = false;
