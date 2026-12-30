// Planer wyjazdu (B-083, docs/PLAN-PLANER.md): widok #plan na cały ekran. Moduł ładuje się dopiero przy wejściu na #plan
// (import() w main.ts), więc nie trafia do paczki startowej. Historię i adres prowadzi main.ts; tu tylko widok,
// a każda zmiana trasy wraca przez `onChange` jako nowy adres (#plan/liguria:2,lazio:3).
import './planner.css';
import { placeRegions, mapsHref, placesFor } from '../places';
import { isPhone } from '../bottom-sheet';
import { cutTitle } from '../cut-title';
import { cityName, regionName } from '../strings';
import { dishStamp } from '../stamp';
import { BORDERS_CREDIT } from '../panel';
import { gygHref, affiliateOn } from '../monetize';
import { dishes, type DishEntry } from '../data';
import { markOf, toggleMark, wanted } from '../progress';
import type { Place } from '../schema';
import { addedRegion, buildPlan, clampDays, legsFor, newLeg, parsePlan, planDishes, planHash, planRegions, MAX_DAYS, MIN_DAYS, type Day, type Leg, type RegionPlan } from './plan';
import { anyApprox, drawRoute, type Stop } from './map';
import { loadBoard, type Board } from './board';
import { placeLabels, regionMap } from './paper';

interface Opts {
  /** Zamknięcie z widoku (✕, Escape); main.ts przywraca adres mapy. */
  onClose: () => void;
  /** Nowy adres planu po zmianie trasy (main.ts zapisuje go bez wpisu w historii). */
  onChange: (hash: string) => void;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const alt = (d: DishEntry) => d.name.en ?? d.name.pl;
/** „Checked December 2026”, jak data sprawdzenia w karcie okolicy (panel.ts). */
const checked = (day: string) => new Date(day + 'T12:00:00').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
const dishById = new Map(dishes.map((d) => [d.id, d]));
const dayWord = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`;

/** `shared`: dania z adresu (plan z linku); puste, gdy plan układa się wokół własnej listy „Want to try”. */
/** `foreign`: plan spoza zapisanej podróży (czyjś link, dawna zakładka); zmiany w nim jej nie nadpisują. */
let active: { root: HTMLElement; legs: Leg[]; shared: string[]; foreign: boolean; plan: RegionPlan[]; opts: Opts; close: () => void } | null = null;
const boards = new Map<string, Board | undefined>();

/** Własna podróż w tej przeglądarce (adres planu bez dań): zapisuje ją dopiero zmiana trasy, nie otwarcie cudzego linku. */
const TRIP_KEY = 'flavours-of-italy:trip:v1';
const savedTrip = () => { try { return parsePlan(localStorage.getItem(TRIP_KEY) ?? ''); } catch { return []; } };
const saveTrip = (legs: Leg[]) => { try { localStorage.setItem(TRIP_KEY, planHash(legs)); } catch { /* bez zapisu plan zostaje w adresie */ } };
const wantIds = () => (active?.shared.length ? active.shared : wanted(dishes).map((d) => d.id));

export const isPlannerOpen = () => !!active;

/** Otwiera planer z adresu albo, gdy już jest otwarty, przestawia go na trasę z adresu. */
export function openPlanner(hash: string, opts: Opts) {
  if (active) { load(hash); return; }
  const trigger = document.activeElement as HTMLElement | null;
  const root = document.createElement('div');
  root.className = 'plan-root';
  root.setAttribute('role', 'dialog');
  // na telefonie dolny pasek zostaje pod ręką („My trip” to jedna z jego kart), więc planer nie jest tam modalny
  const bar = isPhone() ? document.getElementById('tabbar') : null;
  if (!bar) root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-labelledby', 'plan-title');
  // reszta strony jest nieaktywna, dopóki planer jest otwarty (jak pełnoekranowe objaśnienia)
  const siblings = [...document.body.children].filter((c): c is HTMLElement => c instanceof HTMLElement && !c.inert && c !== bar);
  siblings.forEach((c) => (c.inert = true));
  document.body.appendChild(root);
  document.documentElement.classList.add('plan-open');
  // Escape zamyka planer i nie dociera do mapy (tam resetuje widok)
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return;
    e.stopImmediatePropagation();
    e.preventDefault();
    close();
  };
  window.addEventListener('keydown', onKey, true);
  // wydruk ma mieć wszystkie lokale, także zwinięte
  const folds = () => root.querySelectorAll<HTMLDetailsElement>('.plan-rest:not([open])').forEach((d) => { d.open = true; });
  window.addEventListener('beforeprint', folds);
  const close = () => {
    if (!active) return;
    active = null;
    window.removeEventListener('keydown', onKey, true);
    window.removeEventListener('beforeprint', folds);
    root.remove();
    siblings.forEach((c) => (c.inert = false));
    document.documentElement.classList.remove('plan-open');
    trigger?.focus();
    opts.onClose();
  };
  active = { root, legs: [], shared: [], foreign: false, plan: [], opts, close };
  load(hash);
  root.querySelector<HTMLElement>('#plan-title')?.focus();
}

/** Zamyka planer (np. adres wyszedł z #plan). */
export const closePlanner = () => active?.close();

/** Trasa i dania z adresu; sam #plan to zapisana podróż, a bez niej trasa z dań „Want to try”. */
function load(hash: string) {
  if (!active) return;
  active.shared = planDishes(hash);
  const add = addedRegion(hash), legs = add ? savedTrip() : parsePlan(hash);
  if (add) {
    if (!legs.some((l) => l.code === add)) legs.push(newLeg(add));
    saveTrip(legs);
  }
  const saved = savedTrip(), own = legs.length || active.shared.length ? legs : saved;
  active.foreign = !!active.shared.length || (!!saved.length && planHash(own) !== planHash(saved));
  setLegs(own.length ? own : legsFor(wantIds()));
}

function setLegs(legs: Leg[]) {
  if (!active) return;
  active.legs = legs;
  active.opts.onChange(planHash(legs, active.shared));
  render();
  const missing = legs.filter((l) => !boards.has(l.code));
  if (missing.length) void Promise.all(missing.map(async (l) => { boards.set(l.code, await loadBoard(l.code)); })).then(() => { if (active) render(); });
}

/* ---------- widok ---------- */
const btn = (act: string, code: string, label: string, text: string, off = false) => `<button type="button" data-act="${act}" data-code="${code}" aria-label="${esc(label)}"${off ? ' disabled' : ''}>${text}</button>`;

/** Dni, kolejność i usuwanie regionu, w jego nagłówku. */
function legHtml(l: Leg, i: number, all: number) {
  const name = regionName(l.code);
  return `<div class="plan-leg"><span class="plan-step" role="group" aria-label="Days in ${esc(name)}">
      ${btn('less', l.code, `One day less in ${name}`, '−', l.days <= MIN_DAYS)}<output aria-live="polite">${dayWord(l.days)}</output>${btn('more', l.code, `One day more in ${name}`, '+', l.days >= MAX_DAYS)}</span>
    <span class="plan-order">${all > 1 ? btn('up', l.code, `Move ${name} earlier`, '↑', i === 0) + btn('down', l.code, `Move ${name} later`, '↓', i === all - 1) : ''}${btn('remove', l.code, `Remove ${name}`, '✕')}</span></div>`;
}

function addHtml(legs: Leg[]) {
  const free = planRegions.filter((r) => !legs.some((l) => l.code === r.code));
  const chips = (rs: typeof free) => `<div class="plan-add-list">${rs.map((r) => `<button type="button" class="plan-chip" data-act="add" data-code="${r.code}"><span aria-hidden="true">+</span> ${esc(regionName(r.code))}</button>`).join('')}</div>`;
  const checked = free.filter((r) => r.places.length), rest = free.filter((r) => !r.places.length);
  return `<div class="plan-add">${checked.length ? `<p class="plan-add-head">${legs.length ? 'Add a region with checked places' : 'Regions with places to eat we checked'}</p>${chips(checked)}` : ''}
    ${rest.length ? `<p class="plan-add-head">${legs.length ? 'Or one' : 'Regions'} with dishes to ask for, no checked places yet</p>${chips(rest)}` : ''}</div>`;
}

const dishLink = (d: DishEntry, sub = alt(d)) => `<a class="plan-dish" href="#dish/${encodeURIComponent(d.id)}">${dishStamp(d, 30)}<span><strong>${esc(d.name.it)}</strong>${sub ? `<small>${esc(sub)}</small>` : ''}</span></a>`;
const dishLinks = (list: DishEntry[]) => `<div class="plan-try">${list.map((d) => dishLink(d)).join('')}</div>`;

/** Wybrane dania i to, gdzie każde stoi w planie, a gdy nie stoi, dlaczego. */
function picksHtml(want: string[], plan: RegionPlan[]) {
  if (!want.length) return `<p class="plan-empty">Mark dishes “Want to try” on the map and the plan is built around them.</p>`;
  const where = (d: DishEntry) => {
    const day = plan.flatMap((r) => r.days).find((x) => x.picks.includes(d));
    if (day) return `Day ${day.n} · ${cityName(day.town)}`;
    const leg = plan.find((r) => r.leg.code === d.region);
    if (!leg) return `Add ${regionName(d.region)} to eat it there`;
    // na planszy regionu też go nie ma: zostaje „Also worth trying”
    return placesFor(d.id).length || leg.other.some((t) => t.dishes.includes(d.id)) ? `Add a day in ${regionName(d.region)} to fit it in` : `Ask for it in ${regionName(d.region)}`;
  };
  const shared = !!active?.shared.length;
  return `<details class="want-list plan-picks"${want.length <= 6 ? ' open' : ''}><summary>${shared ? 'Dishes in this plan' : 'Want to try'} <b>${want.length}</b></summary>
    <div class="plan-try">${want.map((id) => dishById.get(id)!).map((d) => dishLink(d, where(d))).join('')}</div>
    ${shared && want.some((id) => !markOf(id)) ? `<button type="button" class="plan-link" data-keep>Add these dishes to my list</button>` : ''}</details>`;
}

function placeHtml(p: Place) {
  const dishName = (id: string) => dishById.get(id)?.name.it ?? id;
  return `<li class="plan-place">
    <p class="eat-name">${p.website ? `<a href="${esc(p.website)}" target="_blank" rel="noopener">${esc(p.name)}</a>` : esc(p.name)}</p>
    <p class="eat-meta">${esc(p.type[0].toUpperCase() + p.type.slice(1))} · ${p.address ? `${esc(p.address)}, ` : ''}${esc(cityName(p.comune))}${(p.recommendedBy ?? []).map((r) => ` <span class="tag">${esc(r)}</span>`).join('')}</p>
    <ul class="plan-serves">${p.dishes.map((x) => `<li><b>${esc(dishName(x.dish))}</b>${x.note ? ` · ${esc(x.note)}` : ''}</li>`).join('')}</ul>
    <p class="eat-links"><a href="${esc(mapsHref(p))}" target="_blank" rel="noopener">Open in Maps ↗</a>${p.sources.map((u, i) => `<a href="${esc(u)}" target="_blank" rel="noopener">${p.sources.length > 1 ? `Source ${i + 1}` : 'Source'} ↗</a>`).join('')}<span class="plan-checked">Checked ${esc(checked(p.verifiedAt))}</span></p>
  </li>`;
}

/** Jeden link partnerski GetYourGuide na miasto, z tym samym oznaczeniem co pod „Where to eat it” (B-082).
 *  Miasto po angielsku (B-090). Bez identyfikatora partnera (src/monetize.ts) nic się nie renderuje. */
function toursHtml(town: string) {
  const where = cityName(town);
  const href = gygHref(where);
  if (!href) return '';
  return `<p class="eat-aff"><a href="${esc(href)}" target="_blank" rel="sponsored noopener">Food tours in ${esc(where)} on GetYourGuide ↗</a>
    <span class="paid-label">Affiliate link · we may earn a commission</span></p>`;
}

/** Rysunek dnia: scena miejsca z planszy, a w stolicy scena miejsca z daniami tego dnia, każda raz w regionie. */
function sceneHtml(d: Day, b: Board | undefined, used: Set<string>) {
  if (!b) return '';
  const { scenes = {}, cityScene } = b.R, uid = `plan${d.n}-`;
  let art = d.at.spot && scenes[d.at.spot.id];
  if (d.at.capital) {
    const ids = [d.picks, d.dishes].map((l) => new Set(l.map((x) => x.id)));
    const hit = ids.map((set) => b.inCity.find((s) => scenes[s.id] && !used.has(s.id) && s.dishes.some((x) => set.has(x)))).find(Boolean);
    if (hit) used.add(hit.id);
    art = hit ? scenes[hit.id] : cityScene;
  }
  return art ? `<div class="plan-scene fm" aria-hidden="true">${art(uid)}</div>` : '';
}

const LEAD = 2, TRY = 4;
/** Dwa pierwsze lokale i kilka dań od razu, reszta dnia pod jednym rozwinięciem. */
function dayHtml(d: Day, b: Board | undefined, used: Set<string>) {
  const spot = d.at.spot && b?.spots.find((x) => x.id === d.at.spot!.id), town = cityName(d.town);
  const others = d.dishes.filter((x) => !d.picks.includes(x)), first = d.picks.length ? [] : others.slice(0, TRY), later = others.slice(first.length);
  const eats = [...d.places].sort((a, z) => Number(z.dishes.some((x) => d.picks.some((p) => p.id === x.dish))) - Number(a.dishes.some((x) => d.picks.some((p) => p.id === x.dish))));
  const more = eats.length - LEAD, list = (ps: Place[]) => `<ul class="eat-list plan-places">${ps.map(placeHtml).join('')}</ul>`;
  const what = [later.length ? `${later.length} ${later.length === 1 ? 'dish' : 'dishes'}` : '', more > 0 ? `${more} ${more === 1 ? 'place' : 'places'}` : ''].filter(Boolean).join(' and ');
  return `<article class="plan-day">${sceneHtml(d, b, used)}<div class="plan-day-text">
      <h3><span class="plan-day-no">Day ${d.n}</span> ${esc(town)}</h3>
      ${spot ? `<p class="plan-spot">${spot.about ? `<b>${esc(spot.about[0].toUpperCase() + spot.about.slice(1))}.</b> ` : ''}${esc(spot.text.split(/(?<=[.!?])\s/)[0])} <a href="#explainer/capitals/${b!.city}/${esc(spot.id)}">See it on the board</a></p>` : ''}
      ${d.picks.length ? `<p class="plan-try-head">${active?.shared.length ? 'Picked for this plan' : '☆ From your list'}</p>${dishLinks(d.picks)}` : ''}
      ${first.length ? `<p class="plan-try-head">Try today</p>${dishLinks(first)}` : ''}
      ${eats.length ? `<p class="plan-try-head">Where to eat</p>${list(eats.slice(0, LEAD))}`
        : d.dishes.length ? `<p class="plan-ask">We have not checked a place in ${esc(town)} yet. Ask for ${d.dishes.length === 1 ? 'the dish' : 'these'} by name.</p>`
          : spot ? '' : `<p class="muted">No more places on our list in ${esc(town)}. A free day: go back to a favourite.</p>`}
      ${what ? `<details class="plan-rest"><summary>${what} more in ${esc(town)}</summary>${later.length ? dishLinks(later) : ''}${more > 0 ? list(eats.slice(LEAD)) : ''}</details>` : ''}
    </div></article>`;
}

function regionHtml(r: RegionPlan, i: number, all: number) {
  const { code, days } = r.leg, name = regionName(code), b = boards.get(code), used = new Set<string>(), full = days >= MAX_DAYS;
  const towns = [...new Set(r.days.map((d) => d.town))];
  return `<section class="plan-region" aria-label="${esc(name)}">
    <header class="plan-region-head"><h2 class="fm-cut" aria-label="${esc(name)}">${cutTitle(name)}</h2>${legHtml(r.leg, i, all)}</header>
    ${b ? regionMap(b, r, full) : boards.has(code)
      ? `<p class="plan-ask" role="alert">The map and towns of ${esc(name)} did not load. Check your connection. <button type="button" class="plan-link" data-act="retry" data-code="${code}">Try again</button></p>`
      : `<p class="plan-ask" role="status">Loading the map of ${esc(name)}…</p>`}
    ${r.other.length ? `<div class="plan-stops"><p class="plan-try-head">${full ? `${MAX_DAYS} days is the most for one region. Remove a day to swap a place.` : 'Add a day in'}</p>
      <div class="plan-add-list">${r.other.map((t) => `<button type="button" class="plan-chip" data-act="stop" data-code="${code}" data-stop="${esc(t.id)}"${full ? ' disabled' : ''}><span aria-hidden="true">+</span> ${esc(cityName(t.town))}</button>`).join('')}</div></div>` : ''}
    ${r.days.map((d) => dayHtml(d, b, used)).join('')}
    ${r.more.length ? `<div class="plan-more"><p class="plan-try-head">Also worth trying in ${esc(name)}</p>${dishLinks(r.more)}</div>` : ''}
    ${towns.map(toursHtml).join('')}
  </section>`;
}

function render() {
  if (!active) return;
  const { root, legs } = active;
  // fokus wraca na ten sam przycisk po przerysowaniu (stepper, strzałki)
  const f = document.activeElement as HTMLElement | null;
  const keep = f && root.contains(f) && f.dataset.act ? `[data-act="${f.dataset.act}"][data-code="${f.dataset.code}"]${f.dataset.stop ? `[data-stop="${f.dataset.stop}"]` : ''}` : '';
  const want = wantIds(), plan = (active.plan = buildPlan(legs, want, boards)), top = root.scrollTop;
  const total = legs.reduce((k, l) => k + l.days, 0);
  const stops: Stop[] = [];
  for (const r of plan) for (const d of r.days) {
    const prev = stops[stops.length - 1];
    const b = boards.get(r.leg.code), pt = d.at.spot && b?.spots.find((x) => x.id === d.at.spot!.id)?.pt;
    if (!prev || prev.town !== d.town || prev.code !== r.leg.code) stops.push({ town: d.town, code: r.leg.code, province: d.province, day: d.n, coords: pt ? b!.lonlat(pt) : undefined });
  }
  root.innerHTML = `<header class="plan-bar">
      <div class="plan-titles"><p class="plan-kicker">Flavours of Italy</p><h1 id="plan-title" tabindex="-1">${active.foreign ? 'A shared trip' : 'My trip'}</h1></div>
      <div class="plan-actions">
        ${legs.length ? `<button type="button" class="plan-btn" data-print>Print<span> / Save as PDF</span></button>` : ''}
        <button type="button" class="plan-btn plan-close" data-close>✕ <span>Back to the map</span></button>
      </div>
    </header>
    <div class="plan-body${legs.length ? '' : ' plan-new'}">
      ${active.foreign ? `<p class="plan-foreign">This plan came from a link. Changes here do not touch your own trip. <button type="button" class="plan-link" data-own>${savedTrip().length ? 'Replace my trip with this one' : 'Use it as my trip'}</button></p>` : ''}
      <section class="plan-setup" aria-label="Your route">
        ${legs.length ? '' : '<p class="plan-lede">Pick a region and the days you have. You get what to eat day by day, on a paper map of the region.</p>'}
        ${picksHtml(want, plan)}
        ${addHtml(legs)}
        ${legs.length ? `<p class="plan-total"><b>${dayWord(total)}</b> in ${legs.length === 1 ? '1 region' : `${legs.length} regions`} · <button type="button" class="plan-link" data-copy>Copy link to this plan</button><span class="plan-copied" role="status"></span></p>` : ''}
        <figure class="plan-map"${legs.length === 1 && boards.get(legs[0].code) ? ' hidden' : ''}><div class="plan-map-svg"></div>
          ${legs.length ? `<figcaption class="muted">Towns in day order, numbered by the first day in each.${anyApprox(stops) ? ' Towns we have no exact spot for sit in the middle of their province.' : ''}</figcaption>` : ''}</figure>
      </section>
      <section class="plan-days" aria-label="Day by day">
        ${legs.length ? `<p class="plan-print-route">${esc(legs.map((l) => `${regionName(l.code)} (${dayWord(l.days)})`).join(' → '))}</p>${plan.map((r, i) => regionHtml(r, i, plan.length)).join('')}`
          : `<div class="plan-intro"><p>Each day lists dishes worth trying there and the places we picked for them, with the date we last checked each place.</p><p class="muted">Every region has a plan. Checked places to eat so far: ${placeRegions.map((r) => esc(regionName(r.code))).join(', ')}.</p></div>`}
        <footer class="plan-foot muted"><p>Places are picked by hand from the guides and reviews linked on each entry. We do not list opening hours or prices: places change, so check before you go. ${BORDERS_CREDIT} Place locations © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors, ODbL.${affiliateOn() ? ' Links marked “Affiliate link” go to GetYourGuide: if you book through one, we may earn a commission at no extra cost to you. The places we list are not paid for.' : ''}</p></footer>
      </section>
    </div>`;
  void drawRoute(root.querySelector<HTMLElement>('.plan-map-svg')!, legs.map((l) => l.code), stops);
  wire(root);
  placeLabels(root);
  root.scrollTop = top;
  if (keep) (root.querySelector<HTMLElement>(`${keep}:not(:disabled)`) ?? root.querySelector<HTMLElement>('#plan-title'))?.focus({ preventScroll: true });
}

function wire(root: HTMLElement) {
  root.querySelector<HTMLButtonElement>('[data-close]')!.onclick = () => active?.close();
  const print = root.querySelector<HTMLButtonElement>('[data-print]');
  if (print) print.onclick = () => window.print();
  const copy = root.querySelector<HTMLButtonElement>('[data-copy]');
  if (copy) copy.onclick = () => {
    const out = root.querySelector('.plan-copied')!;
    const say = (t: string) => { out.textContent = t; };
    if (!active) return;
    // link niesie dania, żeby odbiorca bez tej listy zobaczył ten sam plan; bez schowka trafia do paska adresu
    const hash = planHash(active.legs, wantIds()), byHand = () => { active?.opts.onChange(hash); say(' Copy the address from the address bar'); };
    if (!navigator.clipboard) return byHand();
    navigator.clipboard.writeText(location.href.split('#')[0] + hash).then(() => say(' Copied'), byHand);
  };
  const keepList = root.querySelector<HTMLButtonElement>('[data-keep]');
  if (keepList) keepList.onclick = () => {
    if (!active) return;
    for (const id of active.shared) if (!markOf(id)) toggleMark(id, 'want');
    render();
    root.querySelector<HTMLElement>('.plan-picks summary')?.focus();
  };
  const own = root.querySelector<HTMLButtonElement>('[data-own]');
  if (own) own.onclick = () => {
    if (!active) return;
    // podróż układa się wokół własnej listy, więc dania z linku najpierw na nią trafiają
    for (const id of active.shared) if (!markOf(id)) toggleMark(id, 'want');
    active.shared = []; active.foreign = false;
    saveTrip(active.legs);
    setLegs(active.legs);
    root.querySelector<HTMLElement>('#plan-title')?.focus();
  };
  root.querySelectorAll<HTMLButtonElement>('[data-act]').forEach((b) => (b.onclick = () => {
    if (!active) return;
    if (b.dataset.act === 'retry') { boards.delete(b.dataset.code!); return setLegs(active.legs); }
    const legs = active.legs.map((l) => ({ ...l }));
    const i = legs.findIndex((l) => l.code === b.dataset.code);
    switch (b.dataset.act) {
      case 'add': legs.push(newLeg(b.dataset.code!)); break;
      case 'stop': {
        // wybór na mapie zamraża dzisiejsze miejsca, żeby dodanie albo zabranie jednego nie zmieniło pozostałych
        const r = active.plan[i], id = b.dataset.stop!, days = r.days.filter((d) => d.at.id === id).length;
        const now = [...new Set(r.days.map((d) => d.at.id))];
        if (!days) { legs[i].stops = [...now, id]; legs[i].days = clampDays(legs[i].days + 1); }
        else if (now.length > 1) { legs[i].stops = now.filter((x) => x !== id); legs[i].days = clampDays(legs[i].days - days); }
        else legs.splice(i, 1);
        break;
      }
      case 'less': legs[i].days = clampDays(legs[i].days - 1); legs[i].stops = legs[i].stops.slice(0, legs[i].days); break;
      case 'more': legs[i].days = clampDays(legs[i].days + 1); break;
      case 'up': if (i > 0) [legs[i - 1], legs[i]] = [legs[i], legs[i - 1]]; break;
      case 'down': if (i < legs.length - 1) [legs[i + 1], legs[i]] = [legs[i], legs[i + 1]]; break;
      case 'remove': legs.splice(i, 1); break;
    }
    if (!active.foreign) saveTrip(legs);
    setLegs(legs);
  }));
}
