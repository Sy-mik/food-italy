// Duża karta miejsca mapy z papieru (B-137): wydzielona z createFlatBoard (index.ts), żeby tę samą kartę (scena, fakty,
// dania, paszport, przeglądanie ← →, gesty palca) otwierała i plansza stolicy, i fokus regionu na mapie kraju
// (src/map/focus-card.ts). Karta zna tylko region R (miejsca, winiety, własne sceny i ich znaczniki) i tagi planszy stolicy
// (TAGS: nazwy, opisy, dania); resztę mówi gospodarz (CardHost): gdzie ją powiesić i w jakim stylu, co z wpisem
// w historii przeglądarki i z mapą pod spodem. Zachowanie na planszy bez zmian (index.ts jest gospodarzem jak dotąd).
import { regionFlag } from '../../../../region-flag';
import './flat.css';
import type { TagInfo } from '../../engine';
import { dishes, dishesByRegion, type DishEntry } from '../../../../data';
import { dishRowsHtml, refreshMarks as refreshPanelMarks, renderPanel } from '../../../../panel';
import { cardDish as urlDish } from '../../../../card-dish';
import { DISH_CARD } from '../../../../demo-flags';
import { markOf, onProgressChange, toggleMark, type Mark } from '../../../../progress';
import { canon, triedIn } from '../../../../passport/rules';
import { passportHref } from '../../../../passport/toast';
import { regionName } from '../../../../strings';
import { cutTitle } from '../../../../cut-title';
import { REGION_CAPITALS } from '../../../../region-capitals';
import { sceneVignette } from './art';
import { coverScene } from './cover-scenes';
import type { FlatRegion } from './region';
import { unfilter } from './unfilter';
import { still } from '../../../../motion-off';
import { shareHtml, wireShare } from '../../../../share';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const shortName = (t: TagInfo) => t.name.split(' · ')[0];
const byDish = (id: string) => dishes.find((d) => d.id === id);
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
const passHtml = (code: string) => `<div class="fm-pp" data-region="${esc(code)}" data-on="0"><span class="fm-pp-stamp"></span>
  <p class="fm-pp-t"></p><a class="fm-pp-a" href="${passportHref(code)}">Open your passport</a></div>`;
/** Pieczątka regionu dopiero po pierwszym spróbowanym daniu (KARTA-PAPIER.md, zasada 7); przedtem jedna linijka.
 *  `thud`: nowa pieczątka spada na kartę (bez ruchu przy ograniczonym ruchu). */
function passFill(box: HTMLElement, thud: boolean) {
  const code = box.dataset.region!, all = canon(dishesByRegion(code)), tried = triedIn(code).length, name = esc(regionName(code));
  const slot = box.querySelector<HTMLElement>('.fm-pp-stamp')!, was = box.dataset.on === '1', on = tried > 0;
  box.dataset.on = on ? '1' : '0';
  box.querySelector('.fm-pp-t')!.innerHTML = !on ? `Tried it? You get the <b>${name}</b> stamp in your passport.`
    : `<b>${name}</b> in your passport<br><span class="fm-pp-n">${tried === all.length ? `All ${all.length} dishes tried: region complete.` : `${tried} of ${all.length} dishes tried.`}</span>`;
  slot.classList.remove('fm-pp-thud');
  if (!on) { slot.replaceChildren(); slot.removeAttribute('role'); slot.removeAttribute('aria-label'); return; }
  slot.innerHTML = `<b>${name}</b><i>${tried} / ${all.length}</i>`;
  slot.setAttribute('role', 'img'); slot.setAttribute('aria-label', `${regionName(code)} stamp, ${tried} of ${all.length}`);
  if (thud && !was) { void slot.offsetWidth; slot.classList.add('fm-pp-thud'); }
}

/** Krawędź kartki: wielokąt o skoku 20 px i odchyleniu do 5 px (clip-path z px, więc liczony na rozmiar kartki). */
function jag(w: number, h: number) {
  const s = 20, d = (i: number) => (((Math.sin(i * 78.233) * 43758.5453) % 1) + 1) % 1 * 5, p: string[] = [];
  let i = 0;
  for (let x = 0; x < w; x += s) p.push(`${x}px ${d(i++).toFixed(1)}px`);
  for (let y = 0; y < h; y += s) p.push(`${(w - d(i++)).toFixed(1)}px ${y}px`);
  for (let x = w; x > 0; x -= s) p.push(`${x}px ${(h - d(i++)).toFixed(1)}px`);
  for (let y = h; y > 0; y -= s) p.push(`${d(i++).toFixed(1)}px ${y}px`);
  return `polygon(${p.join(',')})`;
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

/** Scena jako pop-up (KARTA-PAPIER.md, zasada 2): scena rozcięta na arkusze `<g data-layer="0…4">` (0 = niebo, 4 = pas
 *  z przodu) staje jako 5 osobnych <svg> na głębokościach Z (SVG nie składa się w 3D wewnątrz jednego <svg>). Ruchome
 *  części (a-*) zostają na swoich arkuszach. Zwraca ramę do przechylania albo null, gdy scena nie ma arkuszy (winieta). */
const HS_Z = 30; // numerki faktów: przed najwyższym arkuszem (22)
const SHEET_Z = [-40, -22, -8, 8, 22], SHEET_EXTRA = [1.05, 1.03, 1.02, 1.015, 1.01], PERSPECTIVE = 700;
export function popUp(scene: HTMLElement) {
  const svg = scene.querySelector('svg');
  if (!svg?.querySelector('g[data-layer]')) return null;
  const pop = document.createElement('div'), tilt = document.createElement('div');
  pop.className = 'fm-pop'; tilt.className = 'fm-pop-in';
  if (still()) pop.classList.add('fm-pop-still');
  SHEET_Z.forEach((z, i) => {
    const sheet = svg.cloneNode(true) as SVGSVGElement;
    if (i) sheet.querySelector('defs')?.remove(); // gradienty i wzory (url(#…)) działają w całym dokumencie, defs tylko w arkuszu 0
    sheet.querySelectorAll<SVGGElement>('g[data-layer]').forEach((g) => { if (g.dataset.layer !== String(i)) g.remove(); });
    // przy spoczynku arkusz wygląda jak w płaskiej scenie (perspektywa kurczy go o 700 / (700 − z)); tylne są większe,
    // żeby przy przechyle nie wyszły krawędzie
    const m = (((PERSPECTIVE - z) / PERSPECTIVE) * SHEET_EXTRA[i] - 1) * 50;
    sheet.setAttribute('class', 'fm-sheet'); sheet.style.cssText = `--z:${z}px;--i:${i};inset:${(-m).toFixed(2)}%;width:${(100 + 2 * m).toFixed(2)}%;height:${(100 + 2 * m).toFixed(2)}%`;
    // cięcie papieru wypalone w rysunku zamiast filtra CSS (pomiar w raporcie B-177): biały brzeg 2 px i miękki cień 3 px
    // na arkusz niżej to dwie przesunięte sylwetki arkusza (kolor z flat.css, .fm-sil-*), poza niebem. Leżą w osobnym,
    // nieruchomym <svg> tuż za arkuszem, żeby ruch a-* przemalowywał tylko sam arkusz
    const layer = sheet.querySelector('g[data-layer]');
    if (i && layer) {
      const cut = sheet.cloneNode(true) as SVGSVGElement, cl = cut.querySelector('g[data-layer]')!;
      cut.removeAttribute('role'); cut.removeAttribute('aria-label'); cut.setAttribute('aria-hidden', 'true');
      cut.style.setProperty('--z', `${z - 0.3}px`);
      for (const [cls, dy, op] of [['fm-sil-d', -1.5, 0.3], ['fm-sil-w', -0.9, 1]] as const) {
        const c = cl.cloneNode(true) as SVGGElement;
        c.removeAttribute('data-layer'); c.setAttribute('class', cls); c.setAttribute('transform', `translate(0 ${dy})`);
        if (op < 1) c.setAttribute('opacity', String(op));
        cl.before(c);
      }
      cl.remove(); tilt.append(cut);
    }
    if (i) { sheet.removeAttribute('role'); sheet.removeAttribute('aria-label'); sheet.setAttribute('aria-hidden', 'true'); }
    tilt.append(sheet);
  });
  pop.append(tilt); svg.replaceWith(pop);
  return tilt;
}

/** Składanie kartki z daniem (B-255): trzy części z kopią treści, każda na zawiasie u dołu poprzedniej, rozkładają się
 *  po kolei w dół (`open`) albo składają z powrotem. Na czas ruchu zastępują prawdziwą treść (pierwsze dziecko `el`). */
export async function fold(el: HTMLElement, open: boolean) {
  if (still()) return;
  const src = el.firstElementChild as HTMLElement, h = el.clientHeight / 3, rig = document.createElement('div');
  rig.className = 'fm-folds'; rig.setAttribute('aria-hidden', 'true'); rig.inert = true;
  const anims: [HTMLElement, Keyframe[], number][] = [], copies: HTMLElement[] = [];
  let host: HTMLElement = rig;
  [88, 178, -176].forEach((deg, i) => {
    const part = document.createElement('div'), copy = src.cloneNode(true) as HTMLElement;
    part.className = 'fm-fold'; part.style.cssText = `height:${h}px;top:${i ? h : 0}px`;
    part.innerHTML = '<div class="fm-fold-f"></div><div class="fm-fold-b"></div>';
    copy.style.cssText = `position:absolute;left:0;top:${-i * h}px;width:100%;height:${h * 3}px`;
    const shade = document.createElement('i');
    part.firstElementChild!.append(copy, shade);
    host.append(part); host = part; copies.push(copy);
    anims.push([part, [{ transform: `rotateX(${deg}deg)` }, { transform: 'none' }], i], [shade, [{ opacity: 1 }, { opacity: 0 }], i]);
  });
  el.append(rig);
  copies.forEach((c) => (c.scrollTop = src.scrollTop));
  el.classList.add('fm-folding');
  const D = 300, STEP = 190;
  await Promise.all(anims.map(([n, k, i]) => n.animate(k, { duration: D, delay: STEP * (open ? i : 2 - i), fill: 'both', direction: open ? 'normal' : 'reverse', easing: 'cubic-bezier(0.3, 1.25, 0.5, 1)' }).finished)).catch(() => {});
  rig.remove(); el.classList.remove('fm-folding');
}

/** Gospodarz karty: plansza stolicy (regions/flat/index.ts) albo fokus regionu na mapie kraju (src/map/focus-card.ts). */
export interface CardHost {
  /** rodzic karty i styl telefonu (karta na całą nakładkę albo ekran, z gestami palca); `cls`: dodatkowa klasa; `keep`:
   *  danie otwiera się nad kartą, więc karta zostaje pod nim */
  place(): { parent: HTMLElement; phone: boolean; cls?: string; keep?: boolean };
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
  let hsTipClose: (() => boolean) | null = null, hsStop: (() => void) | null = null, jagStop: (() => void) | null = null;
  /** następne albo poprzednie miejsce; `button`: po przejściu fokus na tym samym przycisku nowej karty */
  function page(dir: 'prev' | 'next', button = false) {
    const i = ORDER.indexOf(cardTag);
    if (!cardEl || i < 0 || ORDER.length < 2) return;
    if (sheet) return closeSheet(() => page(dir, button));
    const tag = ORDER[(i + (dir === 'next' ? 1 : ORDER.length - 1)) % ORDER.length];
    navFocus = button ? dir : '';
    if (cardGo) cardGo(tag); else openCard(tag, cardDish);
  }
  /* ---------- danie rozłożone na karcie (B-255) ----------
     Karta z wpisem w historii (fokus, telefon) daje daniu własny wpis (fmDish) z adresem …/<miejsce>/<danie>, więc „wstecz”
     składa samo danie. Składanie przyciskiem i Esc cofa ten wpis; hashchange (onHash) dopiero wtedy je składa. */
  let sheet: HTMLElement | null = null, sheetRow: string | null = null, afterFold: (() => void) | undefined;
  /** `move`: rozkładanie w ruchu; bez niego, gdy karta otwiera się od razu z daniem (link, ikona na mapie) */
  function openSheet(id: string, move = true) {
    const card = cardEl, d = byDish(id);
    if (!card || !d) return;
    if (sheet) sheet.remove(); else sheetRow = id;
    // szeroka karta: kartka leży na kolumnie z tekstem, a scena zostaje obok; telefon i wąskie okno: na całej karcie
    const full = card.classList.contains('fm-card-phone') || matchMedia('(max-width: 860px)').matches;
    const el = document.createElement('div'), go = (h: string) => closeCard(() => { location.hash = h; });
    el.className = `fm-unfold${full ? ' fm-unfold-full' : ''}`;
    el.innerHTML = `<div class="panel" role="group" tabindex="-1" aria-label="${esc(d.name.it)}"></div>`;
    const body = el.firstElementChild as HTMLElement;
    // ta sama treść co w panelu; danie z niej rozkłada się tutaj, a reszta (region, objaśnienie, miejsce) zamyka kartę
    renderPanel(body, { kind: 'dish', id }, {
      activeCats: new Set(), onDish: (x) => openSheet(x.id), onReset: () => closeCard(), onRegion: () => closeCard(), onRoute: go,
      onExplainer: (x, _, dish) => go(`#explainer/${x}${dish ? `/${encodeURIComponent(dish)}` : ''}`),
      backTo: { label: regionName(R.code), go: () => closeSheet() },
    });
    body.querySelector('[data-back-to]')!.textContent = '↑ Fold it up';
    card.querySelector('.fm-card-paper')!.append(el);
    card.querySelector<HTMLElement>(full ? '.fm-card-in' : '.fm-card-text')!.inert = true;
    sheet = el;
    const url = `#explainer/capitals/${R.city}/${encodeURIComponent(TAGS[cardTag]!.id)}/${encodeURIComponent(id)}`;
    if (history.state?.fmDish) history.replaceState(history.state, '', url);
    else if (host.hasEntry?.()) history.pushState({ ...history.state, fmDish: 1 }, '', url);
    body.focus({ preventScroll: true });
    if (move) void fold(el, true);
  }
  /** Złożenie przez użytkownika; `then`: potem coś jeszcze (zamknięcie karty, inne miejsce), już bez ruchu. */
  function closeSheet(then?: () => void) {
    if (!history.state?.fmDish) return foldAway(then);
    afterFold = then;
    history.back();
  }
  const onHash = () => {
    if (!cardEl) return;
    if (sheet && !history.state?.fmDish) { const then = afterFold; afterFold = undefined; foldAway(then); }
    else if (!sheet && history.state?.fmDish) openSheet(decodeURIComponent(location.hash.split('/')[4] ?? ''));
  };
  function foldAway(then?: () => void) {
    const el = sheet, card = cardEl;
    if (!el || !card) return;
    sheet = null;
    card.querySelectorAll<HTMLElement>('.fm-card-in, .fm-card-text').forEach((x) => (x.inert = false));
    card.querySelector<HTMLElement>(`.fm-card-dish[data-dish="${sheetRow}"] .dish-row`)?.focus({ preventScroll: true });
    if (then) { el.remove(); then(); } else void fold(el, false).then(() => el.remove());
  }
  const onKey = (e: KeyboardEvent) => {
    // nieaktywna: nad kartą leży danie
    if (!cardEl || cardEl.closest('[inert]')) return;
    // Escape: najpierw dymek znacznika na scenie, potem karta
    if (e.key === 'Escape') { e.stopImmediatePropagation(); e.preventDefault(); if (sheet) closeSheet(); else if (!hsTipClose?.()) closeCard(); return; }
    if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
      e.stopImmediatePropagation(); e.preventDefault(); page(e.key === 'ArrowLeft' ? 'prev' : 'next'); return;
    }
    // Tab nie wychodzi z karty (okno modalne): z ostatniego elementu wraca do pierwszego i odwrotnie
    if (e.key !== 'Tab') return;
    const f = [...cardEl.querySelectorAll<HTMLElement>('button, a[href]')].filter((el) => el.offsetParent && !el.closest('[inert]'));
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1], at = document.activeElement;
    if (e.shiftKey && (at === first || !cardEl.contains(at))) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && (at === last || !cardEl.contains(at))) { e.preventDefault(); first.focus(); }
  };
  /** Zamknięcie przez użytkownika (przycisk, Escape, przesunięcie w dół): karta i jej wpis w historii (gospodarz,
   *  host.userClose); `then` po zdjęciu wpisu. */
  function closeCard(then?: () => void) {
    if (!cardEl) return;
    if (sheet) return closeSheet(() => closeCard(then));
    dropCard();
    if (host.userClose?.(then)) return;
    then?.();
  }
  /** Zdejmuje kartę z ekranu, bez historii (przejście do innej karty, wskazanie innego miejsca, zamknięcie mapy). */
  function dropCard() {
    if (!cardEl) return;
    hsStop?.(); hsStop = hsTipClose = null;
    jagStop?.(); jagStop = null;
    cardEl.remove(); cardEl = sheet = null;
    host.shown?.(false);
    window.removeEventListener('keydown', onKey, true);
    window.removeEventListener('hashchange', onHash);
    collect(); cancelAnimationFrame(raf); raf = 0;
    if (cardFrom instanceof HTMLElement && cardFrom.isConnected) cardFrom.focus({ preventScroll: true });
  }
  function openCard(tag: number, openDish: (id: string) => void, go?: Go) {
    const t = TAGS[tag], s = t && SPOTS[t.id];
    if (!t || !s) return;
    dropCard();
    cardFrom = document.activeElement; cardTag = tag; cardDish = openDish; cardGo = go;
    const u = `${++uid}`, name = shortName(t);
    const vig = s.vig ?? R.cityVig, cover = coverScene(t.id), own = cover ? undefined : R.scenes?.[t.id];
    // własne sceny regionu (R.scenes); inaczej winieta z mapy w powiększeniu
    const scene = cover ?? (own ? own(u) : sceneVignette(R.vig[vig], esc(name), u));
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
    const nav = at >= 0 && n > 1 ? `<nav class="fm-card-nav" aria-label="Places on the map">${navBtn('prev')}<span class="fm-card-n"><span class="fm-card-dots" aria-hidden="true">${ORDER.map((_, k) => `<i${k === at ? ' class="on"' : ''}></i>`).join('')}</span><span class="fm-sr">Place ${at + 1} of ${n}</span></span>${navBtn('next')}</nav>` : '';
    // fakty: z numerkiem na scenie to zakładki pod sceną (otwierają notatkę przy numerku), bez numerka skrawki pod źródłami,
    // a przy obrazie w stylu okładek (cover) skrawki pod obrazem, jako dodatek
    const more = t.more ?? [];
    const tabs = more.flatMap(([k], i) => (hsN[i] ? [`<button type="button" class="fm-tab" data-fact="${i}" aria-label="Fact ${hsN[i]}: ${esc(k)}" aria-expanded="false" aria-controls="fm-note-${u}"><span class="fm-hs-n" aria-hidden="true">${hsN[i]}</span>${esc(k)}</button>`] : []));
    const scraps = more.flatMap(([k, v], i) => (hsN[i] ? [] : [`<div class="fm-scrap"><b>${esc(k)}</b> ${esc(v)}</div>`]));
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
    cardEl.innerHTML = `<div class="fm-card-sheet"><div class="fm-card-paper"><div class="fm-card-shadow" aria-hidden="true"><div></div></div><div class="fm-card-box"><button type="button" class="fm-card-x">✕ Back to the map</button>
      <div class="fm-card-in" tabindex="-1"><div class="fm-card-left"><div class="fm-card-scene">${scene}${cover ? '' : `<div class="fm-grain" style="background-image:url(${grainUrl()});${location.search.includes('nograin') ? 'display:none' : ''}"></div>`}</div>
        ${tabs.length ? `<div class="fm-card-facts" role="group" aria-label="Notes on the scene">${tabs.join('')}</div>` : ''}</div>
      <div class="fm-card-text"><p class="fm-card-k">${regionFlag(R.code)}${esc(kicker)}</p><h2 id="fm-ct-${u}" class="fm-cut" aria-label="${esc(name)}">${cutTitle(name)}</h2>
        ${ds.map((d) => `<div class="fm-card-dish" data-dish="${esc(d.id)}">${dishRowsHtml([d])}${markRow(d)}</div>`).join('')}
        <p>${esc(t.text)}</p>
        <p class="share-row">${shareHtml(`place/${R.city}/${t.id}/`, name)}</p>
        ${t.src?.length ? `<p class="fm-card-src">Sources: ${t.src.map(([l, href]) => `<a href="${esc(href)}" target="_blank" rel="noopener">${esc(l)}</a>`).join(', ')}</p>` : ''}
        ${cover ? '' : scraps.join('')}
        ${ds[0] ? passHtml(ds[0].region) : ''}
      </div>${cover && scraps.length ? `<div class="fm-card-extra">${scraps.join('')}</div>` : ''}</div></div></div>${nav}</div>`;
    parent.append(cardEl);
    // wpis w historii dla karty, jeśli gospodarz go chce (plansza na telefonie: index.ts, B-077/B-080; fokus: main.ts)
    host.opened?.(tag, u);
    unfilter(cardEl.querySelector('.fm-card-scene') ?? cardEl);
    // scena jako pop-up; przechył za kursorem (do ±7° w poziomie i ±5° w pionie) tylko na komputerze, mysz, bez ograniczonego ruchu
    const sceneEl = cardEl.querySelector<HTMLElement>('.fm-card-scene')!, tiltEl = popUp(sceneEl);
    if (tiltEl && !phone) {
      sceneEl.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse' || still()) return;
        const r = sceneEl.getBoundingClientRect(), nx = ((e.clientX - r.left) / r.width) * 2 - 1, ny = ((e.clientY - r.top) / r.height) * 2 - 1;
        tiltEl.style.transform = `rotateX(${(-ny * 5).toFixed(2)}deg) rotateY(${(nx * 7).toFixed(2)}deg)`;
      });
      sceneEl.addEventListener('pointerleave', () => { tiltEl.style.transform = ''; });
    }
    // mapa pod kartą stoi (plansza: .fm-card-open w flat.css; Canvas: bez rysowania, póki karta jest otwarta)
    host.shown?.(true);
    cardEl.querySelector<HTMLButtonElement>('.fm-card-x')!.onclick = () => closeCard();
    cardEl.onclick = (e) => { if (e.target === cardEl) closeCard(); };
    wireDishes(cardEl);
    wireShare(cardEl);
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
    const inner = cardEl.querySelector<HTMLElement>('.fm-card-in')!, box = cardEl.querySelector<HTMLElement>('.fm-card-sheet')!;
    let sw: number[] | null = null, top = false, pull = 0;
    const unpull = () => { pull = 0; box.classList.remove('fm-card-drag'); box.style.transform = ''; };
    box.addEventListener('touchstart', (e) => {
      sw = e.touches.length === 1 && !(e.target as Element).closest('.fm-card-nav, .fm-unfold') ? [e.touches[0].clientX, e.touches[0].clientY, performance.now()] : null;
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
    const paper = cardEl.querySelector<HTMLElement>('.fm-card-paper')!;
    const mid = () => inner.classList.toggle('fm-mid', !inner.querySelector('.fm-card-extra') && inner.scrollHeight <= inner.clientHeight + 1);
    const ro = new ResizeObserver(() => {
      paper.style.setProperty('--jag', jag(paper.clientWidth, paper.clientHeight));
      // B-194: scena z faktami na środku wysokości tekstu tylko wtedy, gdy nic się nie przewija (inaczej scena zjechałaby pod krawędź okna)
      mid();
    });
    ro.observe(paper);
    // B-196: papier na max-height nie zmienia rozmiaru, gdy font się doładuje, a zmienia się przewijanie: przelicz po załadowaniu fontu
    document.fonts.addEventListener('loadingdone', mid);
    jagStop = () => { ro.disconnect(); document.fonts.removeEventListener('loadingdone', mid); };
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('hashchange', onHash);
    collect();
    if (!raf) spin(performance.now());
    (navFocus ? cardEl.querySelector<HTMLElement>(`.fm-card-${navFocus}`) ?? inner : inner).focus({ preventScroll: true });
    navFocus = '';
    const [c, pl, want] = urlDish.want.split('/');
    if (DISH_CARD && want && c === R.city && pl === t.id) openSheet(want, false);
    urlDish.want = '';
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
      b.setAttribute('aria-label', `Fact ${nums[i]}: ${k}`); b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', `fm-note-${uid}`);
      // numerek stoi w ramie przechylanej (tuż przed najwyższym arkuszem), więc przechyla się ze sceną; bez pop-upu: na scenie
      (scene.querySelector('.fm-pop-in') ?? scene).append(b);
      return [{ b, i, p }];
    });
    const tip = document.createElement('div');
    // grupa, nie live region: notatka otwiera się sama przy każdej karcie, czytnik czytałby ją za każdym razem
    tip.className = 'fm-hs-tip'; tip.id = `fm-note-${uid}`; tip.setAttribute('role', 'group'); tip.hidden = true;
    scene.append(tip);
    let open = -1, from: HTMLElement | null = null;
    const box = () => { const W = scene.clientWidth, H = scene.clientHeight, k = Math.max(W / 320, H / 200); return { W, H, k, ox: (W - 320 * k) / 2, oy: (H - 200 * k) / 2 }; };
    function place() {
      const g = box();
      // numerek na głębokości HS_Z kurczy się ku punktowi zbiegu perspektywy, więc przesuwamy go, by przy spoczynku stał nad swoim miejscem
      const f = scene.querySelector('.fm-pop-in') ? (PERSPECTIVE - HS_Z) / PERSPECTIVE : 1, vx = g.W / 2, vy = g.H * 0.2;
      for (const { b, p } of btns) {
        const x = g.ox + p[0] * g.k, y = g.oy + p[1] * g.k;
        b.style.left = `${(vx + (x - vx) / f).toFixed(1)}px`; b.style.top = `${(vy + (y - vy) / f).toFixed(1)}px`;
      }
      if (open >= 0) placeTip();
    }
    function placeTip() {
      const it = btns.find((x) => x.i === open);
      if (!it) return;
      const g = box(), x = g.ox + it.p[0] * g.k, y = g.oy + it.p[1] * g.k, w = Math.min(250, g.W - 16);
      tip.style.width = `${w}px`;
      const h = tip.offsetHeight;
      // notatka po skosie od numerka (na lewo, gdy numerek jest w prawej połowie; nad nim, gdy jest w dolnej), z odstępem
      // na narysowany przedmiot, żeby nie zasłaniała tego, co opisuje (B-210)
      const left = x > g.W / 2 ? x - w - 56 : x + 56, top = y > g.H / 2 ? y - h - 44 : y + 44;
      tip.style.left = `${Math.max(8, Math.min(g.W - w - 8, left))}px`;
      tip.style.top = `${Math.max(14, Math.min(g.H - h - 8, top))}px`;
    }
    const light = (i: number) => {
      for (const { b, i: j } of btns) b.classList.toggle('on', j === i);
      // zakładka i numerek mają ten sam warunek (hsN liczony z hsAt w openCard), więc każda zakładka ma swój numerek
      facts.forEach((f) => f.classList.toggle('on', +f.dataset.fact! === i));
    };
    /** `by`: zakładka albo numerek, który otworzył notatkę (po zamknięciu wraca na niego fokus); domyślnie numerek */
    function show(i: number, by?: HTMLElement) {
      open = i; from = by ?? btns.find((x) => x.i === i)?.b ?? null;
      const [k, v] = more[i];
      tip.innerHTML = `<i class="fm-pin" aria-hidden="true"></i><button type="button" class="fm-hs-x" aria-label="Close note">✕</button><span class="fm-hs-tn">${nums[i]}</span><b>${esc(k)}</b><p>${esc(v)}</p>`;
      tip.style.setProperty('--rot', `${i % 2 ? 1.4 : -1.2}deg`); tip.setAttribute('aria-label', `Fact ${nums[i]}: ${k}`);
      tip.querySelector<HTMLButtonElement>('.fm-hs-x')!.onclick = (e) => { e.stopPropagation(); hide(true); };
      tip.hidden = false;
      for (const { b, i: j } of btns) b.setAttribute('aria-expanded', String(j === i));
      for (const f of facts) f.setAttribute('aria-expanded', String(+f.dataset.fact! === i));
      light(i); placeTip();
    }
    /** `back`: fokus wraca na zakładkę albo numerek (✕, Esc z fokusem w notatce), żeby nie przepadł na body */
    function hide(back = tip.contains(document.activeElement)) {
      if (open < 0) return false;
      open = -1; tip.hidden = true;
      if (back) from?.focus({ preventScroll: true });
      for (const { b } of btns) b.setAttribute('aria-expanded', 'false');
      for (const f of facts) f.setAttribute('aria-expanded', 'false');
      light(-1);
      return true;
    }
    for (const { b, i } of btns) {
      b.onclick = (e) => { e.stopPropagation(); if (open === i) hide(); else show(i, b); };
      b.onmouseenter = b.onfocus = () => light(i);
      b.onmouseleave = b.onblur = () => light(open);
    }
    // podświetlają się tylko ciekawostki ze znacznikiem na scenie
    facts.forEach((f) => { const i = +f.dataset.fact!; f.onmouseenter = () => light(i); f.onmouseleave = () => light(open); f.onclick = () => (open === i ? hide() : show(i, f)); });
    // stuknięcie w scenę poza znacznikiem zamyka dymek
    scene.addEventListener('click', (e) => { if (!(e.target as Element).closest('.fm-hs, .fm-hs-tip')) hide(); });
    const ro2 = new ResizeObserver(place);
    ro2.observe(scene);
    place();
    // pierwszy fakt jest otwarty od razu przy wejściu na kartę; nie na telefonie, bo tam zasłania pół rysunku
    if (btns.length && !card.classList.contains('fm-card-phone')) show(btns[0].i);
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
    if (sheet) refreshPanelMarks(sheet);
  }
  const offProgress = onProgressChange(refreshMarks);
  function wireDishes(root: HTMLElement) {
    root.querySelectorAll<HTMLButtonElement>('.dish-row').forEach((b) => (b.onclick = () => { const id = b.dataset.id!; if (DISH_CARD) openSheet(id); else if (host.place().keep) cardDish(id); else closeCard(() => cardDish(id)); }));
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
