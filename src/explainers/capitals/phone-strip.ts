// Telefon: „mapa na cały ekran + pasek na dole”, widok makiet regionów (capitals/regions) od 2026-12-09;
// ?phone=cards przywraca dawne okno z kartami pod spodem.
// Trzy odmiany paska (B-072; wybiera je capitals/index.ts z ?phone=):
// - domyślna `min`: zwinięty pasek to jedna niska linia z daniami i produktami bieżącego miejsca (przed wyborem miejsca:
//   całego regionu), bez nazw, opisów i profilu kuchni. Pełne informacje: stuknięcie miejsca na mapie (duża karta na mapie
//   z papieru, gdzie jej nie ma: rozwinięty pasek z kartą miejsca), stuknięcie tła linii albo strzałki, pociągnięcie w górę.
// - `bare` (?phone=bare): zwiniętego paska nie ma, mapa na cały ekran; stuknięcie miejsca jak wyżej.
// - `strip` (?phone=strip): dawny pełny pasek kart, opis niżej.
// Rozwinięty pasek jest we wszystkich odmianach ten sam: karty przesuwane w bok, po jednej (scroll-snap). Pierwsza karta
// to cały region (profil kuchni), kolejne to miejsca po kolei wokół wyspy, od stolicy. Zatrzymanie się na karcie
// przelatuje kamerą do miejsca i kładzie jego scenę na mapie (zoom() w index.ts); w `strip` karty widać też zwinięte,
// a stuknięcie karty rozwija pasek w górę ze szczegółami i daniami, mapa zostaje nad nim. Stuknięcie miejsca na mapie
// przewija pasek do jego karty (w `min` i `bare` zwinięty pasek nie przewija się: miejsce od razu staje się bieżące).
// Gesty: pasek pociągnięty w górę się rozwija, w dół zwija; stuknięcie pustej mapy też go zwija.
// Adres: bieżące miejsce trafia do adresu (#explainer/capitals/<miasto>/<miejsce>, replaceState, bez wpisów w historii),
// więc link otwiera pasek od razu na tej karcie.
import './phone-strip.css';
import { dishes, ICONS, iconFor, catVars } from '../../data';
import type { Board, TagInfo } from './engine';
import { PLOT_WHERE } from './plot-geo';
import { REGION_CAPITALS } from '../../region-capitals';
import { regionName } from '../../strings';
import { cuisineHtml, wireCuisine } from '../../cuisine';
import { CITIES } from './cities';
import { placeRowsHtml } from '../../panel';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
const byId = (id: string) => dishes.find((d) => d.id === id);
/** Miejsca bez punktu w PLOT_WHERE, które na makiecie stoją przy innym miejscu (położenie umowne, plot-geo.ts):
 *  w kolejności kart idą obok niego, a karta mówi tylko, gdzie stoją na mapie, bez kierunku i odległości. */
const NEAR: Record<string, Record<string, string>> = { cagliari: { pastori: 'gavoi' } };
/** data-tag ostatniej karty „More from …” (dania regionu bez miejsca na mapie): kamera pokazuje wtedy cały region */
const MORE = 9999;
const chip = (d: (typeof dishes)[number]) => `<button type="button" class="cp-pc-dish" data-dish="${esc(d.id)}" style="${catVars(d.category)}"><svg viewBox="0 0 64 64" aria-hidden="true">${ICONS.get(iconFor(d)) ?? ''}</svg>${esc(d.name.en ?? d.name.it)}</button>`;

export interface StripOpts {
  /** element .cp nakładki */
  cp: HTMLElement;
  /** zatrzymanie na karcie: 0 = cały region */
  onPick: (tag: number) => void;
  openDish: (id: string) => void;
  /** odmiana zwiniętego paska (opis na górze pliku); domyślnie `min` */
  mode?: StripMode;
}
export type StripMode = 'min' | 'bare' | 'strip';

export function createPhoneStrip(o: StripOpts) {
  const mode = o.mode ?? 'min';
  const el = document.createElement('section');
  el.className = `cps${mode === 'strip' ? '' : ` cps-${mode}`}`; el.setAttribute('aria-label', 'Places');
  // linia `min`: dania bieżącego miejsca (przewijane w bok) i strzałka, która rozwija pasek
  el.innerHTML = `${mode === 'min' ? '<div class="cps-line"><div class="cps-line-row"></div><button type="button" class="cps-line-up" aria-label="More about this region" aria-expanded="false">▲</button></div>' : ''}<div class="cps-row"></div>`;
  o.cp.append(el);
  o.cp.classList.add('cp-full', 'cp-strip');
  const row = el.querySelector<HTMLElement>('.cps-row')!;
  const minEl = el.querySelector<HTMLElement>('.cps-line'), minRow = el.querySelector<HTMLElement>('.cps-line-row');
  /** linia `min` dla każdej karty (data-tag): chipy dań, a miejsce bez dań tylko z nazwą */
  let minHtml = new Map<number, string>();
  function fillMin(tag: number) {
    if (!minRow) return;
    minRow.innerHTML = minHtml.get(tag) ?? minHtml.get(0) ?? '';
    minEl!.querySelector('.cps-line-up')!.setAttribute('aria-label', `More about this ${tag > 0 && tag !== MORE && minHtml.has(tag) ? 'place' : 'region'}`);
    minRow.scrollLeft = 0;
    minRow.querySelectorAll<HTMLButtonElement>('[data-dish]').forEach((b) => (b.onclick = () => o.openDish(b.dataset.dish!)));
  }
  // stuknięcie linii poza chipem dania (chip otwiera danie) albo ▲ (też z klawiatury) rozwija pasek z kartą bieżącego
  // miejsca; linia z przyciskiem znika, więc fokus idzie na nagłówek tej karty, a nie na body
  minEl?.addEventListener('click', (e) => {
    if ((e.target as Element).closest('[data-dish]')) return;
    setOpen(true);
    row.querySelector<HTMLElement>(`.cps-card[data-tag="${Math.max(0, cur)}"] .cps-h`)?.focus({ preventScroll: true });
  });
  /** lock: karta, do której pasek jedzie po select(); po drodze inne karty nie ruszają kamery. Dotyk paska albo 1,5 s ją zdejmuje. */
  let cur = -1, settle = 0, lock = -1, lockUntil = 0;
  /** makieta i stolica z ostatniego render(): do adresu i do stuknięć w mapę */
  let bd: Board | null = null, cityId = '';
  const unlock = () => { lock = -1; };
  row.addEventListener('pointerdown', unlock, { passive: true });
  row.addEventListener('touchstart', unlock, { passive: true });

  /** Kolejność kart: wokół środka miejsc zgodnie z ruchem wskazówek zegara, zaczynając od stolicy. */
  function order(cityId: string, code: string | undefined, tags: { t: TagInfo; tag: number }[]) {
    const home = code ? REGION_CAPITALS[code]?.coords : undefined, geo = PLOT_WHERE[cityId] ?? {};
    const near = NEAR[cityId] ?? {}, at = (id: string) => geo[id] ?? geo[near[id]] ?? home ?? [0, 0];
    const cx = tags.reduce((s, x) => s + at(x.t.id)[0], 0) / Math.max(1, tags.length), cy = tags.reduce((s, x) => s + at(x.t.id)[1], 0) / Math.max(1, tags.length);
    const brg = (id: string) => { const p = at(id); return (Math.atan2(p[0] - cx, p[1] - cy) + 2 * Math.PI) % (2 * Math.PI); };
    const sorted = [...tags].sort((a, b) => brg(a.t.id) - brg(b.t.id));
    const first = sorted.findIndex((x) => !geo[x.t.id] && !near[x.t.id]);
    return first > 0 ? [...sorted.slice(first), ...sorted.slice(0, first)] : sorted;
  }
  /** kierunek i odległość od stolicy (płasko, wystarcza w obrębie regionu) */
  function where(cityId: string, code: string | undefined, id: string, capital: string, board: Board) {
    const near = NEAR[cityId]?.[id];
    if (near) return `On the map by ${esc(board.tags[board.T[near]]?.name.split(' · ')[0] ?? near)}`;
    const home = code ? REGION_CAPITALS[code]?.coords : undefined, p = PLOT_WHERE[cityId]?.[id];
    if (!home || !p) return `In ${esc(capital)}`;
    const dx = (p[0] - home[0]) * 111.32 * Math.cos((home[1] * Math.PI) / 180), dy = (p[1] - home[1]) * 110.57;
    const deg = ((Math.atan2(dx, dy) * 180) / Math.PI + 360) % 360;
    return `<svg class="cp-pc-arrow" viewBox="-8 -8 16 16" aria-hidden="true"><circle r="7"/><path d="M0,-5.5 L3.2,3 L0,1.4 L-3.2,3Z" transform="rotate(${deg.toFixed(0)})"/></svg>${COMPASS[Math.round(deg / 45) % 8]} · ${Math.round(Math.hypot(dx, dy))} km from ${esc(capital)}`;
  }

  /** Karty z tagów gotowej makiety (te same co na planszy stolicy). */
  /** `card`: mapa z dużą kartą miejsca (Sardynia z papieru, regions/flat/): rozwinięta karta miejsca ma przycisk, który ją otwiera */
  function render(board: Board, a: { cityId: string; code: string | undefined; capital: string; lede: string; credit: string; card?: (tag: number) => void }) {
    bd = board; cityId = a.cityId;
    const places = order(a.cityId, a.code, board.tags.flatMap((t, tag) => (t && t.chip !== false ? [{ t, tag }] : [])));
    const n = places.length, region = a.code ? regionName(a.code) : a.capital;
    const head = `<section class="cps-card cps-region" data-tag="0">
      <button type="button" class="cps-h" aria-expanded="false"><span class="cps-n">${esc(region.toUpperCase())}</span><b>${n} places to eat your way around</b><span class="cps-dir">Swipe →  ·  pull up to read more</span></button>
      <div class="cps-body">${a.card ? placeRowsHtml(places.map(({ t }) => { const [name, ...more] = t.name.split(' · '); return { id: String(t.id), name, about: more.join(' · ') || undefined, dishes: t.dishes ?? [] }; })) : ''}${cuisineHtml(a.code, { city: true })}${a.card ? '' : `<p class="cps-lede">${esc(a.lede)}</p>`}<p class="cp-src cp-credit">${a.credit}</p></div></section>`;
    const cards = places.map(({ t, tag }, i) => {
      const ds = (t.dishes ?? []).map(byId).filter((d) => !!d);
      return `<section class="cps-card" data-tag="${tag}">
        <button type="button" class="cps-h" aria-expanded="false"><span class="cps-n">${i + 1} / ${n}</span><b>${esc(t.name.split(' · ')[0])}</b><span class="cps-dir">${where(a.cityId, a.code, t.id, a.capital, board)}</span></button>
        <div class="cps-body">${a.card ? `<button type="button" class="cp-open-card" data-card="${tag}">Open the big card</button>` : ''}<p class="cps-txt">${esc(t.text)}</p>
          ${ds.length ? `<div class="cp-pc-dishes">${ds.map(chip).join('')}</div>` : ''}
          ${t.more ? `<dl>${t.more.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : ''}
          ${t.src ? `<p class="cp-src">Sources: ${t.src.map(([l, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(l)}</a>`).join(', ')}</p>` : ''}</div></section>`;
    }).join('');
    // dania regionu, których nie ma na żadnym miejscu makiety (najpierw te z listy stolicy), jak „More dishes” na komputerze
    const seen = new Set(places.flatMap(({ t }) => t.dishes ?? [])), own = new Set(CITIES[a.cityId as keyof typeof CITIES]?.dishes ?? []);
    const rest = dishes.filter((d) => !seen.has(d.id) && (d.region === a.code || own.has(d.id))).sort((x, y) => +own.has(y.id) - +own.has(x.id));
    const more = rest.length ? `<section class="cps-card cps-more" data-tag="${MORE}">
      <button type="button" class="cps-h" aria-expanded="false"><span class="cps-n">MORE FROM ${esc(region.toUpperCase())}</span><b>${rest.length} more ${rest.length === 1 ? 'dish' : 'dishes'}</b><span class="cps-dir">Not on the map yet</span></button>
      <div class="cps-body"><div class="cp-pc-dishes">${rest.map(chip).join('')}</div></div></section>` : '';
    row.innerHTML = head + cards + more;
    // linia `min`: region pokazuje dania wszystkich miejsc po kolei i te bez miejsca, „More from …” tylko te drugie
    const line = (ds: (typeof dishes)[number][]) => `<div class="cp-pc-dishes">${ds.map(chip).join('')}</div>`;
    const all = [...new Set([...places.flatMap(({ t }) => t.dishes ?? []), ...rest.map((d) => d.id)])].map(byId).filter((d) => !!d);
    // region bez dań: sama nazwa regionu, jak miejsce bez dań
    minHtml = new Map([[0, all.length ? line(all) : `<span class="cps-line-name">${esc(region)}</span>`], [MORE, line(rest)], ...places.map(({ t, tag }): [number, string] => {
      const ds = (t.dishes ?? []).map(byId).filter((d) => !!d);
      return [tag, ds.length ? line(ds) : `<span class="cps-line-name">${esc(t.name.split(' · ')[0])}</span>`];
    })]);
    fillMin(0);
    row.querySelectorAll<HTMLButtonElement>('[data-dish]').forEach((b) => (b.onclick = () => o.openDish(b.dataset.dish!)));
    wireCuisine(row, o.openDish);
    // mapa z papieru (B-178): wiersz miejsca w karcie regionu jak stuknięcie jego karteczki na mapie
    row.querySelectorAll<HTMLButtonElement>('[data-place]').forEach((b) => (b.onclick = () => { const tag = board.T[b.dataset.place!]; if (tag && select(tag)) { b.focus({ preventScroll: true }); a.card?.(tag); } }));
    // fokus na przycisk przed otwarciem: Safari (iPhone) nie daje go po stuknięciu, a zamknięta karta oddaje fokus temu,
    // co go miało przed otwarciem (bez tego body, B-076)
    row.querySelectorAll<HTMLButtonElement>('[data-card]').forEach((b) => (b.onclick = () => { b.focus({ preventScroll: true }); a.card?.(+b.dataset.card!); }));
    row.querySelectorAll<HTMLButtonElement>('.cps-h').forEach((b) => (b.onclick = () => {
      const card = b.parentElement!;
      // stuknięcie karty obok bieżącej najpierw ją przewija na środek, dopiero bieżąca się rozwija
      if (+card.dataset.tag! !== cur) { select(+card.dataset.tag!); return; }
      setOpen(!el.classList.contains('open'));
    }));
    row.scrollLeft = 0; cur = -1; mark(0);
  }
  function setOpen(open: boolean) {
    const was = el.classList.contains('open');
    el.classList.toggle('open', open); o.cp.classList.toggle('cps-open', open);
    el.querySelectorAll('.cps-h, .cps-line-up').forEach((b) => b.setAttribute('aria-expanded', String(open)));
    // `min` i `bare`: zwinięte karty były ukryte, więc rząd od razu staje na karcie bieżącego miejsca (bez przewijania,
    // które po zatrzymaniu wzięłoby kartę ze środka); blokada jak w select(), gdyby przeglądarka jeszcze przesunęła rząd
    if (open && !was && mode !== 'strip') {
      const c = row.querySelector<HTMLElement>(`.cps-card[data-tag="${Math.max(0, cur)}"]`);
      if (c) { lock = Math.max(0, cur); lockUntil = performance.now() + 500; row.scrollLeft = c.offsetLeft - (row.clientWidth - c.offsetWidth) / 2; }
    }
    if (!open) row.querySelectorAll<HTMLElement>('.cps-body').forEach((b) => (b.scrollTop = 0));
    fitOpen();
  }
  /** Rozwinięty pasek ma wysokość treści bieżącej karty, najwyżej połowę ekranu (reszta przewija się w karcie),
   *  żeby krótki opis nie zostawiał pustej karty zamiast mapy. Zwinięty: wysokość z arkusza stylów. */
  function fitOpen() {
    if (!el.classList.contains('open')) { el.style.height = ''; return; }
    const card = row.querySelector<HTMLElement>(`.cps-card[data-tag="${cur}"]`) ?? nearest();
    if (!card) return;
    const h = card.querySelector<HTMLElement>('.cps-h')!, body = card.querySelector<HTMLElement>('.cps-body')!, cs = getComputedStyle(el);
    const need = h.offsetHeight + body.scrollHeight + card.offsetHeight - card.clientHeight + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + parseFloat(cs.borderTopWidth) + 4;
    el.style.height = `${Math.round(Math.min(need, o.cp.clientHeight * 0.5))}px`;
  }
  const cardsEls = () => [...row.querySelectorAll<HTMLElement>('.cps-card')];
  /** karta najbliżej środka paska */
  function nearest() {
    const r = row.getBoundingClientRect(), mid = r.left + r.width / 2;
    let best: HTMLElement | null = null, bd = Infinity;
    for (const c of cardsEls()) { const q = c.getBoundingClientRect(), d = Math.abs(q.left + q.width / 2 - mid); if (d < bd) { bd = d; best = c; } }
    return best;
  }
  function mark(tag: number) { cardsEls().forEach((c) => c.classList.toggle('on', +c.dataset.tag! === tag)); }
  /** po zatrzymaniu przewijania: kamera na miejsce z karty na środku (w trakcie tylko podświetlenie, scena buduje się raz) */
  function settled() {
    settle = 0;
    const c = nearest(); if (!c) return;
    const tag = +c.dataset.tag!;
    if (lock >= 0 && tag !== lock && performance.now() < lockUntil) return;
    lock = -1;
    if (tag === cur) return;
    pick(tag);
  }
  /** karta na środku staje się bieżąca: kamera, wysokość rozwiniętego paska i adres */
  function pick(tag: number) {
    cur = tag; mark(tag); fillMin(tag); o.onPick(tag === MORE ? 0 : tag); fitOpen();
    const id = tag && tag !== MORE ? bd?.tags[tag]?.id : '', h = `#explainer/capitals/${cityId}${id ? `/${encodeURIComponent(id)}` : ''}`;
    if (cityId && location.hash.startsWith('#explainer/capitals/') && location.hash !== h) history.replaceState(history.state, '', h);
  }
  row.addEventListener('scroll', () => {
    const c = nearest(); if (c && lock < 0) mark(+c.dataset.tag!);
    clearTimeout(settle); settle = window.setTimeout(settled, 140);
  }, { passive: true });
  row.addEventListener('scrollend', () => { clearTimeout(settle); settled(); });

  /** Przewija pasek do karty miejsca; false, gdy miejsce nie ma karty (ukryte). */
  function select(tag: number, smooth = true) {
    const c = row.querySelector<HTMLElement>(`.cps-card[data-tag="${tag}"]`);
    if (!c) return false;
    // `min` i `bare` ze zwiniętym paskiem: kart nie widać, więc nie ma czego przewijać
    if (mode !== 'strip' && !el.classList.contains('open')) { lock = -1; if (tag !== cur) pick(tag); return true; }
    const left = c.offsetLeft - (row.clientWidth - c.offsetWidth) / 2;
    if (Math.abs(row.scrollLeft - left) < 2) { lock = -1; if (tag !== cur) pick(tag); return true; }
    lock = tag; lockUntil = performance.now() + 1500; mark(tag);
    // gdy przewijanie do karty przerwie coś innego niż dotyk, po wygaśnięciu blokady kamera bierze kartę ze środka
    window.setTimeout(() => { if (lock === tag) { lock = -1; settled(); } }, 1600);
    row.scrollTo({ left, behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto' });
    if (!smooth) { clearTimeout(settle); settled(); }
    return true;
  }
  /* ---------- gesty: pociągnięcie paska w górę i w dół, stuknięcie pustej mapy ---------- */
  let drag: { x: number; y: number; h: number; v: boolean | null; body: HTMLElement | null } | null = null;
  el.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1) { drag = null; return; }
    const t = e.touches[0];
    drag = { x: t.clientX, y: t.clientY, h: el.offsetHeight, v: null, body: (e.target as Element).closest<HTMLElement>('.cps-body') };
  }, { passive: true });
  el.addEventListener('touchmove', (e) => {
    if (!drag || e.touches.length !== 1) return;
    const t = e.touches[0], dx = t.clientX - drag.x, dy = t.clientY - drag.y, open = el.classList.contains('open');
    if (drag.v === null) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      // gest pionowy: zwinięty pasek w górę się rozwija; rozwinięty w dół się zwija, ale dopiero gdy jego treść
      // jest przewinięta na samą górę (inaczej palec przewija tekst karty); poziomy zostaje przeglądarce (karty)
      drag.v = Math.abs(dy) > Math.abs(dx) * 1.3 && (open ? dy > 0 && !(drag.body && drag.body.scrollTop > 0) : dy < 0);
      if (drag.v) el.classList.add('cps-drag');
    }
    if (!drag.v) return;
    e.preventDefault();
    el.style.height = `${Math.round(Math.max(drag.h * 0.7, Math.min(o.cp.clientHeight * 0.5, drag.h - dy)))}px`;
  }, { passive: false });
  const endDrag = () => {
    const d = drag; drag = null;
    if (!d?.v) return;
    el.classList.remove('cps-drag');
    const open = el.classList.contains('open'), moved = el.offsetHeight - d.h;
    const want = open ? moved > -40 : moved > 40;
    if (want !== open) setOpen(want); else if (open) fitOpen(); else el.style.height = '';
  };
  el.addEventListener('touchend', endDrag);
  el.addEventListener('touchcancel', endDrag);
  // stuknięcie mapy poza miejscami zwija rozwinięty pasek (miejsca obsługuje index.ts: przewijają pasek do karty)
  const mapCv = o.cp.querySelector<HTMLCanvasElement>('.cp-stage canvas');
  let down: [number, number] | null = null;
  const onDown = (e: PointerEvent) => { down = [e.clientX, e.clientY]; };
  const onTap = (e: MouseEvent) => {
    const d = down; down = null;
    if (!d || Math.hypot(e.clientX - d[0], e.clientY - d[1]) > 10 || !el.classList.contains('open') || !bd) return;
    if (!bd.tagAt(e.clientX, e.clientY)) setOpen(false);
  };
  mapCv?.addEventListener('pointerdown', onDown);
  mapCv?.addEventListener('click', onTap);

  return {
    render, select,
    /** stuknięte miejsce na mapie bez dużej karty: w `min` i `bare` rozwija pasek z jego kartą (w `strip` karta już widać) */
    reveal() { if (mode !== 'strip') setOpen(true); },
    /** wskazanie spoza paska (np. ukryte miejsce): tylko podświetlenie */
    // `min` i `bare`: linia wraca do dań regionu, a żadna karta nie jest bieżąca, więc ponowne stuknięcie poprzedniego
    // miejsca znów je wybiera (kamera, adres, linia)
    sync(tag: number) {
      if (tag === cur || row.querySelector(`.cps-card[data-tag="${tag}"]`)) return;
      mark(-1);
      if (mode !== 'strip') { cur = -1; fillMin(0); }
    },
    destroy() { clearTimeout(settle); el.remove(); mapCv?.removeEventListener('pointerdown', onDown); mapCv?.removeEventListener('click', onTap); },
  };
}
export type PhoneStrip = ReturnType<typeof createPhoneStrip>;
