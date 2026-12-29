// Książka stolicy (B-237, B-265): kliknięcie samej stolicy w fokusie regionu (main.ts) i na planszy (regions/flat/index.ts)
// otwiera książkę pop-up. Strona -1 to spis: miejsca w mieście, a pod każdym jego dania; dalej jedna rozkładówka na miejsce.
// Dane i sceny te same co w dużej karcie miejsca (regions/flat/card.ts); danie rozkłada się na książce jak na karcie (B-255).
// Historia: każda strona i każde danie to wpis z tym samym adresem i znacznikiem fmBook, więc „wstecz” cofa strony, a na
// końcu zamyka książkę. Bez zmiany adresu nie ma hashchange, a swoje popstate książka zatrzymuje, więc router nic nie robi.
import '../explainers/capitals/regions/flat/flat.css';
import './city-book.css';
import { isPhone } from '../bottom-sheet';
import { cardDish } from '../card-dish';
import { cutTitle } from '../cut-title';
import { dishes, type DishEntry } from '../data';
import type { TagInfo } from '../explainers/capitals/engine';
import { fold, popUp } from '../explainers/capitals/regions/flat/card';
import type { FlatRegion } from '../explainers/capitals/regions/flat/region';
import { unfilter } from '../explainers/capitals/regions/flat/unfilter';
import { still } from '../motion-off';
import { dishRowsHtml, refreshMarkDots, refreshMarks, renderPanel, scrollBack, stillVig } from '../panel';
import { onProgressChange } from '../progress';
import { REGION_CAPITALS } from '../region-capitals';
import { regionFlag } from '../region-flag';

/** `prev`: strona wpisu pod spodem (undefined: pod spodem nie ma książki); `depth`: ile wpisów ma książka do tego miejsca */
interface Mark { id: number; depth: number; page: number; dish?: string; prev?: number }
interface Place { name: string; about: string; t: TagInfo; ds: DishEntry[] }

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const byId = (id: string) => dishes.find((d) => d.id === id);
const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
let uid = 0, drop: (() => void) | null = null;

/** Miejsca w samej stolicy: pieczątka przy mieście albo (Kalabria, B-102) winieta stojąca w punkcie stolicy. */
function placesIn(R: FlatRegion, tags: (TagInfo | null)[]): Place[] {
  const [lon, lat] = REGION_CAPITALS[R.code].coords;
  return tags.flatMap((t) => {
    const s = t && t.chip !== false && R.spots[t.id];
    if (!t || !s || !(s.stamp || (s.at && Math.hypot(s.at[0] - lon, s.at[1] - lat) < 0.03))) return [];
    const [name, ...rest] = t.name.split(' · ');
    return [{ name, about: rest.join(' · '), t, ds: (t.dishes ?? []).map(byId).filter((d) => !!d) }];
  });
}

/** Otwiera książkę; false, gdy stolica nie ma swoich miejsc. `shown`: plansza pod spodem wstrzymuje ruch. Na wpisie książki (powrót
 *  z objaśnienia na planszę, B-238) otwiera ją na stronie i daniu z tego wpisu. */
export function openCityBook(R: FlatRegion, tags: (TagInfo | null)[], shown?: (open: boolean) => void): boolean {
  const places = placesIn(R, tags), n = places.length, city = REGION_CAPITALS[R.code].name;
  if (!n) return false;
  drop?.();
  const was = history.state?.fmBook as Mark | undefined;
  const from = document.activeElement as HTMLElement | null, id = was?.id ?? Date.now();

  /* ---------- strony ---------- */
  // rysunek miasta: własna scena (scenes/stolice.ts) albo winieta z mapy na arkuszach pop-upu (tło jak w sceneVignette, art.ts)
  const cityScene = () => R.cityScene ? stillVig(R.cityScene(`cb${++uid}`)) : `<svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${esc(city)}"><g class="vig scene">
    <g data-layer="0"><rect width="320" height="200" fill="#e9dcc0"/></g><g data-layer="1"><path fill="#dcd59c" d="M0 150c60-8 120-6 180-4s100-6 140-2v56H0z"/></g>
    <g data-layer="3"><g transform="translate(70 14) scale(1.8)">${stillVig(R.vig[R.cityVig])}</g></g></g></svg>`;
  const scene = (i: number) => { const own = i >= 0 && R.scenes?.[places[i].t.id]; return own ? stillVig(own(`cb${++uid}`)) : cityScene(); };
  // miniatura bez cieni z filtrów: przy tej wielkości ich nie widać, a liczenie sześciu scen zatrzymywało otwarcie
  const thumb = (i: number) => scene(i).replace(/ filter="url\([^"]*"/g, '');
  const cards = (ds: DishEntry[]) => ds.map((d) => `<div class="fm-card-dish">${dishRowsHtml([d])}</div>`).join('');
  const total = new Set(places.flatMap((p) => p.ds)).size;
  const cityHead = `<p class="fm-card-k">${regionFlag(R.code)}Capital of ${esc(R.name)} · ${count(n, 'place', 'places')} · ${count(total, 'dish', 'dishes')}</p><h2 class="fm-cut" aria-label="${esc(city)}">${cutTitle(city)}</h2>`;
  const contents = () => `<div class="cb-toc">${places.map((p, i) => `<section class="cb-line" data-line="${i}"><button type="button" class="cb-thumb" data-page="${i}" tabindex="-1" aria-hidden="true">${thumb(i)}</button>
    <div><h3><button type="button" class="cb-name" data-page="${i}">${esc(p.name)} <span aria-hidden="true">→</span></button></h3>${p.ds.length ? dishRowsHtml(p.ds) : `<small>${esc(p.about)}</small>`}</div></section>`).join('')}</div>`;
  const story = ({ t, name, ds }: Place) => `<button type="button" class="cb-up" data-page="-1">↑ All places in ${esc(city)}</button><h2 class="fm-cut" aria-label="${esc(name)}">${cutTitle(name)}</h2>
    ${isPhone() ? cards(ds) : ''}<p>${esc(t.text)}</p>${(t.more ?? []).map(([k, v]) => `<div class="fm-scrap"><b>${esc(k)}</b> ${esc(v)}</div>`).join('')}
    ${t.src?.length ? `<p class="fm-card-src">Sources: ${t.src.map(([l, h]) => `<a href="${esc(h)}" target="_blank" rel="noopener">${esc(l)}</a>`).join(', ')}</p>` : ''}`;
  // komputer: pod sceną nazwa miasta albo dania miejsca; telefon: górna strona to sama scena, reszta na dolnej
  const left = (i: number) => `<div class="fm-card-scene">${scene(i)}</div>${isPhone() ? '' : `<div class="fm-card-text">${i < 0 ? cityHead : cards(places[i].ds)}</div>`}`;
  const right = (i: number) => `<div class="fm-card-text">${i < 0 ? `${isPhone() ? cityHead : ''}${contents()}` : story(places[i])}</div>`;

  /* ---------- okno ---------- */
  const el = document.createElement('div');
  el.className = 'fm-card fm-card-over cb';
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', `${city}: places and dishes`);
  // Escape należy do książki (explainers/index.ts nie zamyka wtedy planszy)
  el.dataset.ownEscape = '';
  el.innerHTML = `<div class="cb-book"><div class="cb-half cb-l"></div><div class="cb-half cb-r" tabindex="-1"></div>
    <nav class="cb-nav" aria-label="Pages"><button type="button" data-step="-1"><span aria-hidden="true">←</span> <b></b></button><button type="button" class="fm-card-x">✕ Back to the map</button><button type="button" data-step="1"><b></b> <span aria-hidden="true">→</span></button></nav></div>`;
  const book = el.firstElementChild as HTMLElement, L = book.querySelector<HTMLElement>('.cb-l')!, Rt = book.querySelector<HTMLElement>('.cb-r')!;
  const put = (half: HTMLElement, html: string) => { half.innerHTML = html; unfilter(half); half.scrollTop = 0; };
  /** Rozkładówka `i`: scena staje z kartki i na komputerze pochyla się za myszą (jak w card.ts). */
  function land(i: number, fresh = true) {
    if (fresh) { put(L, left(i)); put(Rt, right(i)); }
    const s = L.querySelector<HTMLElement>('.fm-card-scene')!, tilt = popUp(s);
    if (!tilt || isPhone()) return;
    s.onpointermove = (e) => {
      if (e.pointerType !== 'mouse' || still()) return;
      const r = s.getBoundingClientRect();
      tilt.style.transform = `rotateX(${(5 - ((e.clientY - r.top) / r.height) * 10).toFixed(1)}deg) rotateY(${(((e.clientX - r.left) / r.width) * 14 - 7).toFixed(1)}deg)`;
    };
    s.onpointerleave = () => (tilt.style.transform = '');
  }
  function labels(i: number) {
    book.querySelectorAll<HTMLButtonElement>('[data-step]').forEach((b) => {
      const to = i + +b.dataset.step!;
      b.style.visibility = to < -1 || to >= n ? 'hidden' : '';
      b.querySelector('b')!.textContent = to < 0 ? city : places[to]?.name ?? '';
    });
  }
  /** Kartka na grzbiecie (telefon: w poziomie): `front` z prawej połowy, `back` na odwrocie ląduje na lewej. */
  async function flip(front: string, back: string, forward: boolean) {
    const leaf = document.createElement('div'), turned = isPhone() ? 'rotateX(180deg)' : 'rotateY(-180deg)';
    leaf.className = 'cb-leaf'; leaf.inert = true;
    leaf.innerHTML = `<div class="cb-half">${front}</div><div class="cb-half cb-back">${back}</div>`;
    unfilter(leaf); book.append(leaf);
    await leaf.animate([{ transform: 'none' }, { transform: turned }], { duration: 760, easing: 'cubic-bezier(.45,.05,.35,1)', direction: forward ? 'normal' : 'reverse', fill: 'both' }).finished.catch(() => {});
    leaf.remove();
  }
  async function turn(a: number, b: number) {
    labels(b);
    if (!still()) {
      if (b > a) { const old = Rt.innerHTML; put(Rt, right(b)); await flip(old, left(b), true); if (el.isConnected) put(L, left(b)); }
      else { put(L, left(b)); L.classList.add('cb-flat'); await flip(right(b), left(a), false); L.classList.remove('cb-flat'); if (el.isConnected) put(Rt, right(b)); }
    }
    // połowa odsłonięta pod kartką już stoi: drugi raz rysuje się tylko ta, na którą kartka spadła
    if (el.isConnected) land(b, still());
  }

  /* ---------- danie rozłożone na książce ---------- */
  let sheet: HTMLElement | null = null, top: number = was ? history.state.fmTop ?? 0 : 0;
  function unfold(dish: string) {
    const fresh = !sheet;
    if (!sheet) {
      sheet = document.createElement('div'); sheet.className = 'fm-unfold';
      sheet.innerHTML = '<div class="panel" role="group" tabindex="-1"></div>';
      book.append(sheet); L.inert = Rt.inert = true;
    }
    const body = sheet.firstElementChild as HTMLElement, go = (h: string) => { if (!cardDish.explain(h)) close(() => { location.hash = h; }); else if (shown) drop?.(); };
    renderPanel(body, { kind: 'dish', id: dish }, {
      activeCats: new Set(), onDish: (d) => openDish(d.id), onReset: () => close(), onRegion: () => close(), onRoute: go,
      onExplainer: (x, _, d) => go(`#explainer/${x}${d ? `/${encodeURIComponent(d)}` : ''}`), backTo: { label: R.name, go: foldUp },
    });
    body.querySelector('[data-back-to]')!.textContent = '↑ Fold it up';
    body.setAttribute('aria-label', byId(dish)!.name.it); scrollBack(body, top); top = 0; body.focus({ preventScroll: true });
    return fresh ? fold(sheet, true) : undefined;
  }
  async function foldAway(dish: string, move: boolean) {
    const s = sheet!;
    sheet = null; L.inert = Rt.inert = false;
    if (move) { book.querySelector<HTMLElement>(`.cb-half .dish-row[data-id="${dish}"]`)?.focus({ preventScroll: true }); await fold(s, false); }
    s.remove();
  }

  /* ---------- stan: wpis w historii mówi, co widać; ruch dogania go krok po kroku (szybkie klikanie, „wstecz” w trakcie) ---------- */
  let at: Mark = was ?? { id, depth: 0, page: -1 }, page = at.page, dish: string | undefined, busy = true;
  async function catchUp() {
    if (busy) return;
    busy = true;
    while (el.isConnected && (page !== at.page || dish !== at.dish)) {
      const turning = page !== at.page;
      if (dish && (turning || !at.dish)) { const d = dish; dish = undefined; await foldAway(d, !turning); }
      else if (turning) { const a = page; page = at.page; await turn(a, page); }
      else { dish = at.dish; await unfold(dish!); }
    }
    busy = false;
    // kliknięty przycisk zniknął razem ze stroną: fokus zostaje w książce
    if (el.isConnected && !el.contains(document.activeElement)) Rt.focus({ preventScroll: true });
  }
  function push(to: number, d?: string) {
    at = { id, depth: at.depth + 1, page: to, dish: d, prev: at.depth ? at.page : undefined };
    history.pushState({ ...history.state, fmBook: at }, '');
    void catchUp();
  }
  const swap = (m: Partial<Mark>) => { at = { ...at, ...m }; history.replaceState({ ...history.state, fmBook: at }, ''); void catchUp(); };
  // „wstecz” dochodzi dopiero w popstate: do tego czasu nic nowego (drugi klik w ✕ wyszedłby z fokusu albo planszy)
  let popping = false;
  const pop = (steps: number) => { popping = true; history.go(-steps); };
  function goPage(to: number) {
    if (popping || to < -1 || to >= n || (to === at.page && !at.dish)) return;
    // strona, z której przyszliśmy: krok wstecz zamiast nowego wpisu
    if (at.prev === to) pop(1); else push(to);
  }
  const openDish = (d: string, to = at.page) => { if (!popping && byId(d)) { if (at.dish) swap({ dish: d }); else push(to, d); } };
  // danie ze strony miejsca ma pod sobą tę stronę; ze spisu nie ma, więc wpis dania staje się wpisem strony
  const foldUp = () => { if (popping) return; if (at.prev === at.page) pop(1); else swap({ dish: undefined }); };
  let after: (() => void) | undefined;
  function close(then?: () => void) { if (popping) return; after = then; pop(at.depth); }

  const onPop = (e: PopStateEvent) => {
    e.stopImmediatePropagation(); popping = false;
    const m = history.state?.fmBook as Mark | undefined;
    if (m?.id === id) { at = m; void catchUp(); return; }
    const then = after;
    drop?.(); then?.();
  };
  const onKey = (e: KeyboardEvent) => {
    if (el.inert) return; // nad książką leży objaśnienie
    const step = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (at.dish) foldUp(); else if (at.page >= 0) goPage(-1); else close(); }
    else if (step && !at.dish && !e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); e.stopImmediatePropagation(); goPage(at.page + step); }
    else if (e.key === 'Tab') {
      // okno modalne: Tab krąży w książce (jak w card.ts)
      const f = [...el.querySelectorAll<HTMLElement>('button, a[href], summary')].filter((x) => x.tabIndex >= 0 && x.checkVisibility({ visibilityProperty: true }) && !x.closest('[inert]'));
      const last = f[f.length - 1], cur = document.activeElement, out = !el.contains(cur);
      if (e.shiftKey && (cur === f[0] || out)) { e.preventDefault(); last?.focus(); } else if (!e.shiftKey && (cur === last || out)) { e.preventDefault(); f[0]?.focus(); }
    }
  };
  // adres zmieniony pod książką (wpisany, link): książka znika, a resztę robi router
  const onHash = () => { if (!history.state?.fmBook) drop?.(); };
  // zmiana układu (obrót telefonu): strona rysuje się od nowa
  const phone = matchMedia('(max-width: 800px)'), onLayout = () => { if (!busy) land(page); };
  const offProgress = onProgressChange(() => { refreshMarkDots(L); refreshMarkDots(Rt); if (sheet) refreshMarks(sheet); });
  drop = () => {
    drop = null;
    window.removeEventListener('popstate', onPop, true); window.removeEventListener('keydown', onKey, true); window.removeEventListener('hashchange', onHash);
    phone.removeEventListener('change', onLayout); offProgress(); el.remove(); shown?.(false);
    if (from?.isConnected) from.focus?.({ preventScroll: true });
  };
  window.addEventListener('popstate', onPop, true); window.addEventListener('keydown', onKey, true); window.addEventListener('hashchange', onHash);
  phone.addEventListener('change', onLayout);
  el.addEventListener('click', (e) => {
    const t = e.target as Element, b = t.closest<HTMLElement>('button');
    if (t === el || b?.matches('.fm-card-x')) return close();
    // przyciski w rozłożonym daniu obsługuje sam panel
    if (!b || t.closest('.fm-unfold')) return;
    if (b.dataset.step) goPage(at.page + +b.dataset.step);
    else if (b.dataset.page) goPage(+b.dataset.page);
    else if (b.dataset.id) openDish(b.dataset.id, +(b.closest<HTMLElement>('[data-line]')?.dataset.line ?? at.page));
  });

  document.body.append(el); shown?.(true);
  if (!was) push(-1);
  labels(page);
  const ready = () => { if (!el.isConnected) return; book.classList.remove('cb-shut'); if (still() || was) land(page); else { put(L, left(-1)); land(-1, false); } busy = false; void catchUp(); };
  if (still() || was) ready();
  else {
    // okładka w ruchu: duża scena bez cieni, bo zamiana filtrów na kopie (unfilter) opóźniałaby otwarcie
    put(Rt, right(-1)); book.classList.add('cb-shut');
    void flip(`<div class="cb-cover"><div>${R.cityScene ? thumb(-1) : cityScene()}</div><h2>${esc(city)}</h2><p>${esc(R.name)}</p></div>`, left(-1), true).then(ready);
  }
  Rt.focus({ preventScroll: true });
  return true;
}
