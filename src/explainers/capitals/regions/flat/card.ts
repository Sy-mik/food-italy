// Duża karta miejsca mapy z papieru (B-137): wydzielona z createFlatBoard (index.ts), żeby tę samą kartę (scena, fakty,
// dania, paszport, przeglądanie ← →, gesty palca) otwierała i plansza stolicy, i fokus regionu na mapie kraju
// (src/map/focus-card.ts). Karta zna tylko region R (miejsca, winiety, własne sceny i ich znaczniki) i tagi planszy stolicy
// (TAGS: nazwy, opisy, dania); resztę mówi gospodarz (CardHost): gdzie ją powiesić i w jakim stylu, co z wpisem
// w historii przeglądarki i z mapą pod spodem. Zachowanie na planszy bez zmian (index.ts jest gospodarzem jak dotąd).
import './flat.css';
import type { TagInfo } from '../../engine';
import { dishes, dishesByRegion, type DishEntry } from '../../../../data';
import { dishRowsHtml } from '../../../../panel';
import { markOf, onProgressChange, toggleMark, triedAt, type Mark } from '../../../../progress';
import { canon, triedIn } from '../../../../passport/rules';
import { regionStamp, stampDate, tiltFor } from '../../../../passport/pixelart';
import { passportHref } from '../../../../passport/toast';
import { regionName } from '../../../../strings';
import { REGION_CAPITALS } from '../../../../region-capitals';
import { sceneVignette } from './art';
import type { FlatRegion } from './region';
import { unfilter } from './unfilter';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const shortName = (t: TagInfo) => t.name.split(' · ')[0];
const byDish = (id: string) => dishes.find((d) => d.id === id);
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const TEST_Q = new URLSearchParams(location.search);
const still = () => reduceMotion.matches || TEST_Q.has('noanim');
/** Rożen na scenie karty: obrót wokół osi to spłaszczanie w pionie, ze stroną skóry (spit-a) i mięsa (spit-b). */
interface Spit { el: SVGGElement; cx: number; cy: number; a: number; per: number; ph: number; sa: HTMLElement | null; sb: HTMLElement | null }
type Go = (tag: number) => void;

/* ---------- paszport w dużej karcie: „Tried it / Want to try” przy daniu i pieczątka regionu ----------
   Ten sam magazyn co panel dania i paszport (src/progress.ts): oznaczenie tutaj liczy się wszędzie. Pieczątka to ta
   sama pieczątka wjazdowa co w paszporcie (passport/pixelart.ts); pojawia się po pierwszym spróbowanym daniu regionu.
   Rozmowa 11–12 grudnia 2026, punkt 6 listy ulepszeń karty. */
function markRow(d: DishEntry) {
  const m = markOf(d.id);
  return `<div class="mark-row fm-mark" role="group" aria-label="${esc(d.name.it)}: your list" data-dish="${esc(d.id)}">
    <button type="button" class="mark-btn mark-tried" data-mark="tried" aria-pressed="${m === 'tried'}"><span aria-hidden="true">✓</span> Tried it</button>
    <button type="button" class="mark-btn mark-want" data-mark="want" aria-pressed="${m === 'want'}"><span aria-hidden="true">☆</span> Want to try</button></div>`;
}
const passHtml = (code: string) => `<div class="fm-pp" data-region="${esc(code)}"><span class="fm-pp-stamp" data-on=""></span>
  <p class="fm-pp-t"><b>${esc(regionName(code))}</b> in your passport<br><span class="fm-pp-n"></span></p>
  <a class="fm-pp-a" href="${passportHref(code)}">Open your passport</a></div>`;
/** Licznik i pieczątka regionu; `thud`: nowa pieczątka uderza w kartę (bez ruchu przy ograniczonym ruchu). */
function passFill(box: HTMLElement, thud: boolean) {
  const code = box.dataset.region!, all = canon(dishesByRegion(code)), tried = triedIn(code);
  box.querySelector('.fm-pp-n')!.textContent = !tried.length ? `Try any of its ${all.length} dishes to get the stamp.`
    : tried.length === all.length ? `All ${all.length} dishes tried: region complete.` : `${tried.length} of ${all.length} dishes tried.`;
  const slot = box.querySelector<HTMLElement>('.fm-pp-stamp')!, on = tried.length > 0;
  if (slot.dataset.on === (on ? '1' : '0')) return;
  slot.dataset.on = on ? '1' : '0';
  slot.classList.remove('fm-pp-thud');
  if (!on) { slot.replaceChildren(); slot.removeAttribute('role'); slot.removeAttribute('aria-label'); return; }
  const ts = tried.map((d) => triedAt(d.id)).filter((x): x is number => Number.isFinite(x));
  const c = regionStamp(code, ts.length ? stampDate(Math.min(...ts)) : null);
  slot.replaceChildren(c);
  slot.setAttribute('role', 'img'); slot.setAttribute('aria-label', `${regionName(code)} stamp`);
  slot.style.setProperty('--tilt', `${tiltFor(Number(code) * 3)}deg`);
  if (thud) { void slot.offsetWidth; slot.classList.add('fm-pp-thud'); }
}

/** Ziarno papieru: szum na płótnie jako tło nakładki (raz na stronę). Ciemny i półprzezroczysty, w zwykłym mieszaniu,
 *  bez mix-blend-mode (B-139, D-055): jasny szum z multiply Safari na iPhonie kładł bez mnożenia, jako jasną zasłonę na
 *  mapę i naklejki. Szum daje prawie to samo co dawne mnożenie przez jasny szum (v, v·0,97, v·0,9 przy v = 200…255): krycie
 *  piksela a = 1 − 0,9·v/255 to przyciemnienie kanału niebieskiego (dokładne na każdym tle), a brązowy kolor piksela
 *  sprawia, że czerwony i zielony ciemnieją słabiej, jak przy mnożeniu. Tło odniesienia R i G = 170 to kompromis między
 *  papierem a morzem: na morzu czerwony wychodzi jaśniejszy o ok. 5 z 255, na lądzie ciemniejszy o ok. 1 (B-139, pomiar
 *  w docs/WIDOK-PLANSZY.md). Krycie warstwy (.fm-grain w flat.css) działa jak dawniej. Też tło mapy planszy (index.ts). */
let grain = '';
export function grainUrl() {
  if (grain) return grain;
  const c = document.createElement('canvas'); c.width = c.height = 160;
  const g = c.getContext('2d')!, im = g.createImageData(160, 160);
  for (let i = 0; i < im.data.length; i += 4) {
    const v = (200 + Math.random() * 55) / 255, a = 1 - 0.9 * v;
    im.data[i] = (170 * 0.1 * v) / a; im.data[i + 1] = (170 * 0.07 * v) / a; im.data[i + 2] = 0; im.data[i + 3] = 255 * a;
  }
  g.putImageData(im, 0, 0);
  return (grain = c.toDataURL());
}

/** Gospodarz karty: plansza stolicy (regions/flat/index.ts) albo fokus regionu na mapie kraju (src/map/focus-card.ts). */
export interface CardHost {
  /** rodzic karty i styl telefonu (karta na całą nakładkę albo ekran, z gestami palca); `cls`: dodatkowa klasa */
  place(): { parent: HTMLElement; phone: boolean; cls?: string };
  /** karta na ekranie albo zdjęta (plansza: mapa pod kartą stoi) */
  shown?(open: boolean): void;
  /** karta wstawiona: gospodarz może dodać albo przejąć wpis w historii */
  opened?(tag: number, u: string): void;
  /** zamknięcie przez użytkownika (przycisk, Escape, przesunięcie w dół, danie z karty, paszport): true, gdy gospodarz
   *  zdejmuje swój wpis w historii i sam wywoła `then` po jego zdjęciu; false: karta woła `then` od razu */
  userClose?(then?: () => void): boolean;
  /** karta ma wpis w historii (link „Open your passport” czeka wtedy na jego zdjęcie, jak dania) */
  hasEntry?(): boolean;
}
export interface FlatCard {
  /** karta miejsca `tag` (indeks w TAGS); `openDish`: danie z karty; `go`: przejście strzałkami (inaczej sama karta) */
  open(tag: number, openDish: (id: string) => void, go?: Go): void;
  /** zamknięcie jak przez użytkownika (z historią gospodarza) */
  close(then?: () => void): void;
  /** zdjęcie z ekranu bez historii */
  drop(): void;
  isOpen(): boolean;
  /** miejsce otwartej (albo ostatniej) karty */
  tag(): number;
  destroy(): void;
}

/** Duża karta miejsc regionu R; TAGS: [null, ...tagi planszy stolicy] (indeksy jak na planszy). */
export function createFlatCard(R: FlatRegion, TAGS: (TagInfo | null)[], host: CardHost): FlatCard {
  const SPOTS = R.spots;
  const known: Record<string, number> = {};
  TAGS.forEach((t, i) => { if (t) known[t.id] = i; });
  const T = (id: string) => known[id] ?? 0;

  /* ---------- rożen na scenie otwartej karty (pętla tylko, gdy karta ma swoje) ---------- */
  let spits: Spit[] = [], raf = 0;
  function collect() {
    spits = (cardEl ? [...cardEl.querySelectorAll<SVGGElement>('[data-spit]')] : []).map((el) => {
      const [cx, cy, a, per, ph] = el.dataset.spit!.split(' ').map(Number);
      return { el, cx, cy, a, per, ph, sa: el.querySelector<HTMLElement>('.spit-a'), sb: el.querySelector<HTMLElement>('.spit-b') };
    });
  }
  function spin(t: number) {
    raf = 0;
    const st = still();
    for (const s of spits) {
      const c = st ? 1 : Math.cos(2 * Math.PI * (t / 1000 / s.per + s.ph));
      const k = (c < 0 ? -1 : 1) * Math.max(Math.abs(c), 0.07), skin = c >= 0;
      s.el.setAttribute('transform', `translate(${s.cx} ${s.cy}) rotate(${s.a}) scale(1 ${k.toFixed(3)})`);
      if (s.sa && s.sb && (s.sa.style.display === 'none') === skin) { s.sa.style.display = skin ? '' : 'none'; s.sb.style.display = skin ? 'none' : ''; }
    }
    if (!st && spits.length && cardEl) raf = requestAnimationFrame(spin);
  }

  // kolejność kart przy przeglądaniu (← →): jak lista miejsc w panelu obok, w kółko
  const ORDER = TAGS.flatMap((t, i) => (t && t.chip !== false && SPOTS[t.id] ? [i] : []));
  let cardDish: (id: string) => void = () => {}, cardGo: Go | undefined, navFocus: '' | 'prev' | 'next' = '';
  let cardEl: HTMLElement | null = null, cardFrom: Element | null = null, uid = 0, cardTag = 0;
  /** znaczniki sceny otwartej karty: zamknięcie dymka (true, gdy był otwarty) i sprzątanie */
  let hsTipClose: (() => boolean) | null = null, hsStop: (() => void) | null = null;
  /** następne albo poprzednie miejsce; `button`: po przejściu fokus na tym samym przycisku nowej karty */
  function page(dir: 'prev' | 'next', button = false) {
    const i = ORDER.indexOf(cardTag);
    if (!cardEl || i < 0 || ORDER.length < 2) return;
    const tag = ORDER[(i + (dir === 'next' ? 1 : ORDER.length - 1)) % ORDER.length];
    navFocus = button ? dir : '';
    if (cardGo) cardGo(tag); else openCard(tag, cardDish);
  }
  const onKey = (e: KeyboardEvent) => {
    if (!cardEl) return;
    // Escape: najpierw dymek znacznika na scenie, potem karta
    if (e.key === 'Escape') { e.stopImmediatePropagation(); e.preventDefault(); if (!hsTipClose?.()) closeCard(); return; }
    if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
      e.stopImmediatePropagation(); e.preventDefault(); page(e.key === 'ArrowLeft' ? 'prev' : 'next'); return;
    }
    // Tab nie wychodzi z karty (okno modalne): z ostatniego elementu wraca do pierwszego i odwrotnie
    if (e.key !== 'Tab') return;
    const f = [...cardEl.querySelectorAll<HTMLElement>('button, a[href]')].filter((el) => el.offsetParent);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1], at = document.activeElement;
    if (e.shiftKey && (at === first || !cardEl.contains(at))) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && (at === last || !cardEl.contains(at))) { e.preventDefault(); first.focus(); }
  };
  /** Zamknięcie przez użytkownika (przycisk, Escape, przesunięcie w dół): karta i jej wpis w historii (gospodarz,
   *  host.userClose); `then` po zdjęciu wpisu. */
  function closeCard(then?: () => void) {
    if (!cardEl) return;
    dropCard();
    if (host.userClose?.(then)) return;
    then?.();
  }
  /** Zdejmuje kartę z ekranu, bez historii (przejście do innej karty, wskazanie innego miejsca, zamknięcie mapy). */
  function dropCard() {
    if (!cardEl) return;
    hsStop?.(); hsStop = hsTipClose = null;
    cardEl.remove(); cardEl = null;
    host.shown?.(false);
    window.removeEventListener('keydown', onKey, true);
    collect(); cancelAnimationFrame(raf); raf = 0;
    if (cardFrom instanceof HTMLElement && cardFrom.isConnected) cardFrom.focus({ preventScroll: true });
  }
  function openCard(tag: number, openDish: (id: string) => void, go?: Go) {
    const t = TAGS[tag], s = t && SPOTS[t.id];
    if (!t || !s) return;
    dropCard();
    cardFrom = document.activeElement; cardTag = tag; cardDish = openDish; cardGo = go;
    const u = `${++uid}`, name = shortName(t);
    const vig = s.vig ?? R.cityVig, own = R.scenes?.[t.id];
    // własne sceny regionu (R.scenes); inaczej winieta z mapy w powiększeniu
    const scene = own ? own(u) : sceneVignette(R.vig[vig], esc(name), u);
    const kicker = s.near ? `Beside ${shortName(TAGS[T(s.near)] ?? t)} · no single place` : s.stamp ? `In ${REGION_CAPITALS[R.code].name}` : `${s.sub ? `${s.sub} · ` : ''}${R.name}`;
    const ds = (t.dishes ?? []).map(byDish).filter((d) => !!d);
    // znaczniki na scenie: numer ciekawostki (1, 2, …) tylko dla tych, które mają punkt na rysunku
    const hsAt = own ? R.hotspots?.[t.id] ?? {} : {}, hsN: number[] = [];
    let hsCount = 0;
    (t.more ?? []).forEach(([k], i) => { if (hsAt[k]) hsN[i] = ++hsCount; });
    // pasek na dole karty: poprzednie i następne miejsce z nazwami, w środku numer karty
    const at = ORDER.indexOf(tag), n = ORDER.length;
    const navBtn = (dir: 'prev' | 'next') => {
      const o = TAGS[ORDER[(at + (dir === 'next' ? 1 : n - 1)) % n]]!, os = SPOTS[o.id];
      const lbl = `<span class="fm-card-nl">${esc(os?.short ?? shortName(o))}</span>`, arrow = `<span aria-hidden="true">${dir === 'next' ? '→' : '←'}</span>`;
      return `<button type="button" class="fm-card-${dir}" aria-label="${dir === 'next' ? 'Next' : 'Previous'} place: ${esc(shortName(o))}">${dir === 'next' ? lbl + arrow : arrow + lbl}</button>`;
    };
    const nav = at >= 0 && n > 1 ? `<nav class="fm-card-nav" aria-label="Places on the map">${navBtn('prev')}<span class="fm-card-n">${at + 1} / ${n}</span>${navBtn('next')}</nav>` : '';
    // telefon (pasek kart): karta na całą nakładkę; inaczej okno nad całą stroną, także nad panelem obok, który
    // pokazuje ten sam opis miejsca (rozmowa 11 grudnia 2026: tekst był widać dwa razy); gdzie, mówi gospodarz
    const { parent, phone, cls } = host.place();
    cardEl = document.createElement('div');
    cardEl.className = `fm-card${phone ? ' fm-card-phone' : ''}${cls ? ` ${cls}` : ''}`;
    cardEl.setAttribute('role', 'dialog'); cardEl.setAttribute('aria-modal', 'true'); cardEl.setAttribute('aria-labelledby', `fm-ct-${u}`);
    // Escape zamyka tylko kartę (explainers/index.ts pomija zamknięcie objaśnienia, gdy jest element z data-own-escape)
    cardEl.dataset.ownEscape = '';
    // fokus na treść karty, nie na przycisk (po kliknięciu myszą obwódka na przycisku wyglądała jak zaznaczenie);
    // treść przewija się pod przyciskiem, który stoi w miejscu
    cardEl.innerHTML = `<div class="fm-card-box"><button type="button" class="fm-card-x">✕ Back to the map</button>
      <div class="fm-card-in" tabindex="-1"><div class="fm-card-left"><div class="fm-card-scene">${scene}<div class="fm-grain" style="background-image:url(${grainUrl()});${location.search.includes('nograin') ? 'display:none' : ''}"></div></div>
        ${t.more?.length ? `<dl class="fm-card-facts">${t.more.map(([k, v], i) => `<div data-fact="${i}"><dt>${hsN[i] ? `<span class="fm-hs-n" aria-hidden="true">${hsN[i]}</span>` : ''}${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}</div>
      <div class="fm-card-text"><p class="fm-card-k">${esc(kicker)}</p><h2 id="fm-ct-${u}">${esc(name)}</h2>
        ${ds.map((d) => `<div class="fm-card-dish" data-dish="${esc(d.id)}">${dishRowsHtml([d])}${markRow(d)}</div>`).join('')}
        <p>${esc(t.text)}</p>
        ${t.src?.length ? `<p class="fm-card-src">Sources: ${t.src.map(([l, href]) => `<a href="${esc(href)}" target="_blank" rel="noopener">${esc(l)}</a>`).join(', ')}</p>` : ''}
        ${ds[0] ? passHtml(ds[0].region) : ''}
      </div></div>${nav}</div>`;
    parent.append(cardEl);
    // wpis w historii dla karty, jeśli gospodarz go chce (plansza na telefonie: index.ts, B-077/B-080; fokus: main.ts)
    host.opened?.(tag, u);
    if (!TEST_Q.has('oldfx')) unfilter(cardEl.querySelector('.fm-card-scene') ?? cardEl);
    // mapa pod kartą stoi (plansza: .fm-card-open w flat.css; Canvas: bez rysowania, póki karta jest otwarta)
    host.shown?.(true);
    cardEl.querySelector<HTMLButtonElement>('.fm-card-x')!.onclick = () => closeCard();
    cardEl.onclick = (e) => { if (e.target === cardEl) closeCard(); };
    wireDishes(cardEl);
    cardEl.querySelectorAll<HTMLButtonElement>('.fm-mark [data-mark]').forEach((b) => (b.onclick = () => toggleMark(b.closest<HTMLElement>('.fm-mark')!.dataset.dish!, b.dataset.mark as Mark)));
    cardEl.querySelectorAll<HTMLElement>('.fm-pp').forEach((b) => passFill(b, false));
    // „Open your passport” na telefonie: najpierw zdjęcie wpisu karty z historii, potem przejście (jak dania, wireDishes)
    cardEl.querySelectorAll<HTMLAnchorElement>('.fm-pp-a').forEach((a) => a.addEventListener('click', (e) => {
      if (!host.hasEntry?.() || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      const href = a.getAttribute('href')!;
      closeCard(() => { location.hash = href; });
    }));
    if (hsCount) wireHotspots(cardEl, t, hsAt, hsN);
    cardEl.querySelector<HTMLButtonElement>('.fm-card-prev')?.addEventListener('click', () => page('prev', true));
    cardEl.querySelector<HTMLButtonElement>('.fm-card-next')?.addEventListener('click', () => page('next', true));
    // telefon: przesunięcie palcem w bok przechodzi do sąsiedniej karty (pionowe przewija treść); przesunięcie w dół,
    // gdy treść jest przewinięta na samą górę, ciągnie kartę za palcem i po 110 px (albo szybkim ruchu) ją zamyka (B-077).
    // Nasłuchy na całej karcie, nie tylko na treści: od B-091 przycisk zamknięcia ma na telefonie własny pasek nad treścią,
    // a tam palec najczęściej łapie kartę; pasek z poprzednim i następnym miejscem na dole zostaje poza gestem, jak dotąd
    const inner = cardEl.querySelector<HTMLElement>('.fm-card-in')!, box = cardEl.querySelector<HTMLElement>('.fm-card-box')!;
    let sw: number[] | null = null, top = false, pull = 0;
    const unpull = () => { pull = 0; box.classList.remove('fm-card-drag'); box.style.transform = ''; };
    box.addEventListener('touchstart', (e) => {
      sw = e.touches.length === 1 && !(e.target as Element).closest('.fm-card-nav') ? [e.touches[0].clientX, e.touches[0].clientY, performance.now()] : null;
      top = phone && !!sw && inner.scrollTop <= 0;
      if (pull) unpull();
    }, { passive: true });
    if (phone) box.addEventListener('touchmove', (e) => {
      if (!sw || !top || e.touches.length !== 1) { if (pull) unpull(); return; }
      const dx = e.touches[0].clientX - sw[0], dy = e.touches[0].clientY - sw[1];
      // ruch w górę albo w bok: zwykłe przewijanie i przesuwanie, karta już nie jedzie za palcem
      if (dy <= 0 || inner.scrollTop > 0 || (!pull && (dy < 10 || dy < Math.abs(dx) * 1.4))) { if (pull) unpull(); if (dy < 0 || inner.scrollTop > 0) top = false; return; }
      pull = dy; box.classList.add('fm-card-drag'); box.style.transform = `translateY(${Math.round(dy * 0.7)}px)`;
    }, { passive: true });
    box.addEventListener('touchend', (e) => {
      const p = e.changedTouches[0];
      if (!sw || !p) return;
      const dx = p.clientX - sw[0], dy = p.clientY - sw[1], ms = performance.now() - sw[2], fast = ms < 1000;
      sw = null;
      if (pull) {
        const go = dy > 110 || (dy > 50 && ms < 300);
        unpull();
        if (go) closeCard();
        return;
      }
      if (fast && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.6) page(dx < 0 ? 'next' : 'prev');
    }, { passive: true });
    box.addEventListener('touchcancel', () => { sw = null; if (pull) unpull(); }, { passive: true });
    window.addEventListener('keydown', onKey, true);
    collect();
    if (!raf) spin(performance.now());
    (navFocus ? cardEl.querySelector<HTMLElement>(`.fm-card-${navFocus}`) ?? inner : inner).focus({ preventScroll: true });
    navFocus = '';
  }
  /** Znaczniki na scenie: przyciski z numerami ciekawostek nad rysunkiem (położenie jak przycięcie sceny: slice), dymek
   *  z ciekawostką po kliknięciu, a najechanie na znacznik albo na ciekawostkę na liście podświetla parę. */
  function wireHotspots(card: HTMLElement, t: TagInfo, at: Record<string, [number, number]>, nums: number[]) {
    const scene = card.querySelector<HTMLElement>('.fm-card-scene')!, facts = [...card.querySelectorAll<HTMLElement>('.fm-card-facts [data-fact]')];
    const more = t.more ?? [];
    const btns = more.flatMap(([k], i) => {
      const p = at[k];
      if (!p || !nums[i]) return [];
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'fm-hs'; b.dataset.fact = String(i); b.textContent = String(nums[i]);
      b.setAttribute('aria-label', `${nums[i]}: ${k}`); b.setAttribute('aria-expanded', 'false');
      scene.append(b);
      return [{ b, i, p }];
    });
    const tip = document.createElement('div');
    tip.className = 'fm-hs-tip'; tip.setAttribute('role', 'status'); tip.hidden = true;
    scene.append(tip);
    let open = -1;
    const box = () => { const W = scene.clientWidth, H = scene.clientHeight, k = Math.max(W / 320, H / 200); return { W, H, k, ox: (W - 320 * k) / 2, oy: (H - 200 * k) / 2 }; };
    function place() {
      const g = box();
      for (const { b, p } of btns) { b.style.left = `${g.ox + p[0] * g.k}px`; b.style.top = `${g.oy + p[1] * g.k}px`; }
      if (open >= 0) placeTip();
    }
    function placeTip() {
      const it = btns.find((x) => x.i === open);
      if (!it) return;
      const g = box(), x = g.ox + it.p[0] * g.k, y = g.oy + it.p[1] * g.k, w = Math.min(290, g.W - 16);
      tip.style.width = `${w}px`;
      tip.style.left = `${Math.max(8, Math.min(g.W - w - 8, x - w / 2))}px`;
      // nad znacznikiem, gdy jest w dolnej połowie sceny, inaczej pod nim
      if (y > g.H / 2) { tip.style.top = ''; tip.style.bottom = `${g.H - y + 20}px`; } else { tip.style.bottom = ''; tip.style.top = `${y + 20}px`; }
    }
    const light = (i: number) => {
      for (const { b, i: j } of btns) b.classList.toggle('on', j === i);
      facts.forEach((f) => f.classList.toggle('on', +f.dataset.fact! === i));
    };
    function show(i: number) {
      open = i;
      const [k, v] = more[i];
      tip.innerHTML = `<b>${esc(k)}</b> ${esc(v)}`;
      tip.hidden = false;
      for (const { b, i: j } of btns) b.setAttribute('aria-expanded', String(j === i));
      light(i); placeTip();
    }
    function hide() {
      if (open < 0) return false;
      open = -1; tip.hidden = true;
      for (const { b } of btns) b.setAttribute('aria-expanded', 'false');
      light(-1);
      return true;
    }
    for (const { b, i } of btns) {
      b.onclick = (e) => { e.stopPropagation(); if (open === i) hide(); else show(i); };
      b.onmouseenter = b.onfocus = () => light(i);
      b.onmouseleave = b.onblur = () => light(open);
    }
    // podświetlają się tylko ciekawostki ze znacznikiem na scenie
    facts.filter((f) => nums[+f.dataset.fact!]).forEach((f) => { f.onmouseenter = () => light(+f.dataset.fact!); f.onmouseleave = () => light(open); });
    // stuknięcie w scenę poza znacznikiem zamyka dymek
    scene.addEventListener('click', (e) => { if (!(e.target as Element).closest('.fm-hs, .fm-hs-tip')) hide(); });
    const ro2 = new ResizeObserver(place);
    ro2.observe(scene);
    place();
    hsTipClose = hide;
    hsStop = () => ro2.disconnect();
  }
  /** oznaczenie dania (tutaj, w panelu obok albo w innej karcie przeglądarki): przyciski, kropki przy daniach, pieczątka */
  function refreshMarks() {
    if (!cardEl) return;
    cardEl.querySelectorAll<HTMLElement>('.fm-card-dish').forEach((g) => {
      const d = byDish(g.dataset.dish!), m = d && markOf(d.id);
      if (!d) return;
      g.querySelectorAll<HTMLButtonElement>('[data-mark]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mark === m)));
      const list = g.querySelector('.dish-list');
      if (list) { list.outerHTML = dishRowsHtml([d]); wireDishes(g); }
    });
    cardEl.querySelectorAll<HTMLElement>('.fm-pp').forEach((b) => passFill(b, true));
  }
  const offProgress = onProgressChange(refreshMarks);
  function wireDishes(root: HTMLElement) {
    root.querySelectorAll<HTMLButtonElement>('.dish-row').forEach((b) => (b.onclick = () => { const id = b.dataset.id!; closeCard(() => cardDish(id)); }));
  }
  return {
    open: openCard,
    close: closeCard,
    drop: dropCard,
    isOpen: () => !!cardEl,
    tag: () => cardTag,
    destroy() { dropCard(); offProgress(); cancelAnimationFrame(raf); raf = 0; },
  };
}
