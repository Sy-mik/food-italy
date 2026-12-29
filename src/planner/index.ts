// Planer wyjazdu (B-083, docs/PLAN-PLANER.md): widok #plan na cały ekran. Moduł ładuje się dopiero przy wejściu na #plan
// (import() w main.ts), więc nie trafia do paczki startowej. Historię i adres prowadzi main.ts; tu tylko widok,
// a każda zmiana trasy wraca przez `onChange` jako nowy adres (#plan/liguria:2,lazio:3).
import './planner.css';
import { placeRegions, mapsHref, placesFor } from '../places';
import { cityName, regionName } from '../strings';
import { dishStamp } from '../stamp';
import { BORDERS_CREDIT } from '../panel';
import { gygHref, affiliateOn } from '../monetize';
import { dishes, type DishEntry } from '../data';
import { markOf, toggleMark, wanted } from '../progress';
import type { Place } from '../schema';
import { buildPlan, clampDays, legsFor, parsePlan, planDishes, planHash, DEFAULT_DAYS, MAX_DAYS, MIN_DAYS, type Day, type Leg, type RegionPlan } from './plan';
import { anyApprox, drawRoute, type Stop } from './map';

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
let active: { root: HTMLElement; legs: Leg[]; shared: string[]; opts: Opts; close: () => void } | null = null;
const wantIds = () => (active?.shared.length ? active.shared : wanted(dishes).map((d) => d.id));

export const isPlannerOpen = () => !!active;

/** Otwiera planer z adresu albo, gdy już jest otwarty, przestawia go na trasę z adresu. */
export function openPlanner(hash: string, opts: Opts) {
  if (active) { load(hash); return; }
  const trigger = document.activeElement as HTMLElement | null;
  const root = document.createElement('div');
  root.className = 'plan-root';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-labelledby', 'plan-title');
  // reszta strony jest nieaktywna, dopóki planer jest otwarty (jak pełnoekranowe objaśnienia)
  const siblings = [...document.body.children].filter((c): c is HTMLElement => c instanceof HTMLElement && !c.inert);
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
  const close = () => {
    if (!active) return;
    active = null;
    window.removeEventListener('keydown', onKey, true);
    root.remove();
    siblings.forEach((c) => (c.inert = false));
    document.documentElement.classList.remove('plan-open');
    trigger?.focus();
    opts.onClose();
  };
  active = { root, legs: [], shared: [], opts, close };
  load(hash);
  root.querySelector<HTMLElement>('#plan-title')?.focus();
}

/** Zamyka planer (np. adres wyszedł z #plan). */
export const closePlanner = () => active?.close();

/** Trasa i dania z adresu; adres bez regionów dostaje te, w których są lokale dla wybranych dań. */
function load(hash: string) {
  if (!active) return;
  active.shared = planDishes(hash);
  const legs = parsePlan(hash);
  setLegs(legs.length ? legs : legsFor(wantIds()));
}

function setLegs(legs: Leg[]) {
  if (!active) return;
  active.legs = legs;
  active.opts.onChange(planHash(legs, active.shared));
  render();
}

/* ---------- widok ---------- */
function legsHtml(legs: Leg[]) {
  if (!legs.length) return `<p class="plan-empty">Start by adding a region below.</p>`;
  return `<ol class="plan-legs">${legs.map((l, i) => `<li class="plan-leg">
      <span class="plan-leg-name">${esc(regionName(l.code))}</span>
      <span class="plan-step" role="group" aria-label="Days in ${esc(regionName(l.code))}">
        <button type="button" data-act="less" data-code="${l.code}" aria-label="One day less in ${esc(regionName(l.code))}"${l.days <= MIN_DAYS ? ' disabled' : ''}>−</button>
        <output aria-live="polite">${dayWord(l.days)}</output>
        <button type="button" data-act="more" data-code="${l.code}" aria-label="One day more in ${esc(regionName(l.code))}"${l.days >= MAX_DAYS ? ' disabled' : ''}>+</button>
      </span>
      <span class="plan-order">
        <button type="button" data-act="up" data-code="${l.code}" aria-label="Move ${esc(regionName(l.code))} earlier"${i === 0 ? ' disabled' : ''}>↑</button>
        <button type="button" data-act="down" data-code="${l.code}" aria-label="Move ${esc(regionName(l.code))} later"${i === legs.length - 1 ? ' disabled' : ''}>↓</button>
        <button type="button" data-act="remove" data-code="${l.code}" aria-label="Remove ${esc(regionName(l.code))}">✕</button>
      </span></li>`).join('')}</ol>`;
}

function addHtml(legs: Leg[]) {
  const free = placeRegions.filter((r) => !legs.some((l) => l.code === r.code));
  if (!free.length) return '';
  return `<div class="plan-add"><p class="plan-add-head">${legs.length ? 'Add another region' : 'Regions with places to eat'}</p>
    <div class="plan-add-list">${free.map((r) => `<button type="button" class="plan-chip" data-act="add" data-code="${r.code}"><span aria-hidden="true">+</span> ${esc(regionName(r.code))}</button>`).join('')}</div></div>`;
}

const dishLink = (d: DishEntry, sub = alt(d)) => `<a class="plan-dish" href="#dish/${encodeURIComponent(d.id)}">${dishStamp(d, 30)}<span><strong>${esc(d.name.it)}</strong>${sub ? `<small>${esc(sub)}</small>` : ''}</span></a>`;
const dishLinks = (list: DishEntry[]) => `<div class="plan-try">${list.map((d) => dishLink(d)).join('')}</div>`;

/** Wybrane dania i to, gdzie każde stoi w planie, a gdy nie stoi, dlaczego. */
function picksHtml(want: string[], plan: RegionPlan[]) {
  if (!want.length) return `<p class="plan-empty">Mark dishes “Want to try” on the map and the plan is built around them.</p>`;
  const where = (d: DishEntry) => {
    const day = plan.flatMap((r) => r.days).find((x) => x.picks.includes(d));
    if (day) return `Day ${day.n} · ${cityName(day.town)}`;
    if (!placesFor(d.id).length) return `${regionName(d.region)} · no place on our list yet`;
    return plan.some((r) => r.leg.code === d.region) ? `Add a day in ${regionName(d.region)} to fit it in` : `Add ${regionName(d.region)} to eat it there`;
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

const rest = (d: Day) => d.dishes.filter((x) => !d.picks.includes(x));

function regionHtml(r: RegionPlan) {
  const first = r.days[0]?.n, last = r.days[r.days.length - 1]?.n;
  const towns = [...new Set(r.days.map((d) => d.town))];
  return `<section class="plan-region">
    <h2>${esc(regionName(r.leg.code))} <small>${first === last ? `Day ${first}` : `Days ${first}–${last}`}</small></h2>
    ${r.days.map((d) => `<article class="plan-day">
      <h3><span class="plan-day-no">Day ${d.n}</span> ${esc(cityName(d.town))}</h3>
      ${d.places.length ? `${d.picks.length ? `<p class="plan-try-head">${active?.shared.length ? 'Picked for this plan' : '☆ From your list'}</p>${dishLinks(d.picks)}` : ''}
      ${rest(d).length ? `<p class="plan-try-head">${d.picks.length ? 'Also served here' : 'Try today'}</p>${dishLinks(rest(d))}` : ''}
      <p class="plan-try-head">Where to eat</p><ul class="eat-list plan-places">${d.places.map(placeHtml).join('')}</ul>`
        : `<p class="muted">No more places on our list in ${esc(cityName(d.town))}. A free day: go back to a favourite.</p>`}
    </article>`).join('')}
    ${r.skipped.length ? `<p class="plan-skip muted">Not on this plan: ${r.skipped.map((t) => esc(cityName(t))).join(', ')}. Add a day in ${esc(regionName(r.leg.code))} to include ${r.skipped.length === 1 ? 'it' : 'them'}.</p>` : ''}
    ${r.more.length ? `<div class="plan-more"><p class="plan-try-head">Also worth trying in ${esc(regionName(r.leg.code))}</p>${dishLinks(r.more)}</div>` : ''}
    ${towns.map(toursHtml).join('')}
  </section>`;
}

function render() {
  if (!active) return;
  const { root, legs } = active;
  // fokus wraca na ten sam przycisk po przerysowaniu (stepper, strzałki)
  const f = document.activeElement as HTMLElement | null;
  const keep = f && root.contains(f) && f.dataset.act ? `[data-act="${f.dataset.act}"][data-code="${f.dataset.code}"]` : '';
  const want = wantIds(), plan = buildPlan(legs, want);
  const total = legs.reduce((k, l) => k + l.days, 0);
  const stops: Stop[] = [];
  for (const r of plan) for (const d of r.days) {
    const prev = stops[stops.length - 1];
    if (!prev || prev.town !== d.town || prev.code !== r.leg.code) stops.push({ town: d.town, code: r.leg.code, province: d.province, day: d.n });
  }
  root.innerHTML = `<header class="plan-bar">
      <div class="plan-titles"><p class="plan-kicker">Flavours of Italy</p><h1 id="plan-title" tabindex="-1">Plan a food trip</h1></div>
      <div class="plan-actions">
        ${legs.length ? `<button type="button" class="plan-btn" data-print>Print<span> / Save as PDF</span></button>` : ''}
        <button type="button" class="plan-btn plan-close" data-close>✕ <span>Back to the map</span></button>
      </div>
    </header>
    <div class="plan-body">
      <section class="plan-setup" aria-label="Your route">
        <p class="plan-lede">Pick the regions you are visiting and the days you have in each. You get what to eat day by day, with places from our list.</p>
        ${picksHtml(want, plan)}
        ${legsHtml(legs)}
        ${addHtml(legs)}
        ${legs.length ? `<p class="plan-total"><b>${dayWord(total)}</b> in ${legs.length === 1 ? '1 region' : `${legs.length} regions`} · <button type="button" class="plan-link" data-copy>Copy link to this plan</button><span class="plan-copied" role="status"></span></p>` : ''}
        <figure class="plan-map"><div class="plan-map-svg"></div>
          ${legs.length ? `<figcaption class="muted">Towns in day order, numbered by the first day in each.${anyApprox(stops) ? ' Towns we have no exact spot for sit in the middle of their province.' : ''}</figcaption>` : ''}</figure>
      </section>
      <section class="plan-days" aria-label="Day by day">
        ${legs.length ? `<p class="plan-print-route">${esc(legs.map((l) => `${regionName(l.code)} (${dayWord(l.days)})`).join(' → '))}</p>${plan.map(regionHtml).join('')}`
          : `<div class="plan-intro"><p>Each day lists dishes worth trying there and the places we picked for them, with the date we last checked each place.</p><p class="muted">We cover ${placeRegions.length} regions so far: ${placeRegions.map((r) => esc(regionName(r.code))).join(', ')}.</p></div>`}
        <footer class="plan-foot muted"><p>Places are picked by hand from the guides and reviews linked on each entry. We do not list opening hours or prices: places change, so check before you go. ${BORDERS_CREDIT} Place locations © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors, ODbL.${affiliateOn() ? ' Links marked “Affiliate link” go to GetYourGuide: if you book through one, we may earn a commission at no extra cost to you. The places we list are not paid for.' : ''}</p></footer>
      </section>
    </div>`;
  void drawRoute(root.querySelector<HTMLElement>('.plan-map-svg')!, legs.map((l) => l.code), stops);
  wire(root);
  if (keep) (root.querySelector<HTMLElement>(`${keep}:not(:disabled)`) ?? root.querySelector<HTMLElement>('#plan-title'))?.focus();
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
    active.shared = [];
    setLegs(active.legs);
    root.querySelector<HTMLElement>('.plan-picks summary')?.focus();
  };
  root.querySelectorAll<HTMLButtonElement>('[data-act]').forEach((b) => (b.onclick = () => {
    if (!active) return;
    const legs = active.legs.map((l) => ({ ...l }));
    const i = legs.findIndex((l) => l.code === b.dataset.code);
    switch (b.dataset.act) {
      case 'add': {
        const r = placeRegions.find((x) => x.code === b.dataset.code);
        if (r) legs.push({ code: r.code, slug: r.slug, days: DEFAULT_DAYS });
        break;
      }
      case 'less': legs[i].days = clampDays(legs[i].days - 1); break;
      case 'more': legs[i].days = clampDays(legs[i].days + 1); break;
      case 'up': if (i > 0) [legs[i - 1], legs[i]] = [legs[i], legs[i - 1]]; break;
      case 'down': if (i < legs.length - 1) [legs[i + 1], legs[i]] = [legs[i], legs[i + 1]]; break;
      case 'remove': legs.splice(i, 1); break;
    }
    setLegs(legs);
  }));
}
