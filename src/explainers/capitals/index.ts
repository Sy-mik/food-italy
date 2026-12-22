// „Food capitals”: izometryczna plansza miasta z voxeli (silnik: engine.ts, miasta: cities/).
// Kafel główny to znane miejsce w mieście, działki dookoła pokazują, skąd bierze się jego jedzenie.
// Link: #explainer/capitals/<id miasta> albo /<id dania>: wtedy miasto z members.ts albo stolica regionu dania,
// a w miejscu mapy od razu karta dania w panelu i podświetlona jego działka.
// Wszystko pod .cp, żeby nie mieszać się ze stylami mapy.
// Telefon (nakładka węższa niż 700 px, klasa .cp-cards): plansza stoi w przyklejonym oknie w skali 1:1, pod nią karty miejsc
// (kierunek, km, dania). Przy przewijaniu okno przybliża się do miejsca z karty tuż pod nim, na górze wraca do miasta.
// Prototyp tego widoku: dev/city-phone.ts (?view=postcard).
import './capitals.css';
import type { MountExplainer } from '../index';
import { closeTo } from '../close-to';
import { dishes, ICONS, iconFor, catVars } from '../../data';
import { markOf } from '../../progress';
import { engineFor, SIGN_ICON, type Board, type Sign } from './engine';
import { boardLayout, createBoardView } from './board-view';
import { BOARDLESS, CAPITAL_IDS, CAPITAL_OF, type CapitalId } from './members';
import { CITIES } from './cities';
import { CAPITAL_OF_REGION } from './members';
import { regionName } from '../../strings';
import { dishRowsHtml, placeRowsHtml } from '../../panel';
import { shieldSvg } from './shields';
import { regionFlag } from '../../region-flag';
import { demo } from '../../demo-flags';
import { applyThumbs, createMinimap, thumbImg } from './demos';
import { PLOT_WHERE } from './plot-geo';
import { REGION_CAPITALS } from '../../region-capitals';
import { cuisineHtml, wireCuisine } from '../../cuisine';
import { createPhoneStrip, type PhoneStrip } from './phone-strip';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
/** Ikona dania jako pikselowy obrazek na szyld: SVG z grubszym konturem, bez półprzezroczystych brzegów. */
const sprites = new Map<string, Promise<HTMLCanvasElement | null>>();
function dishSprite(dishId: string) {
  if (!sprites.has(dishId)) sprites.set(dishId, new Promise((done) => {
    const d = dishes.find((x) => x.id === dishId), inner = d && ICONS.get(iconFor(d));
    if (!inner) return done(null);
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = c.height = SIGN_ICON;
      const g = c.getContext('2d')!;
      g.drawImage(img, 0, 0, SIGN_ICON, SIGN_ICON);
      const px = g.getImageData(0, 0, SIGN_ICON, SIGN_ICON), a = px.data;
      for (let i = 0; i < a.length; i += 4) a[i + 3] = a[i + 3] < 110 ? 0 : 255;
      g.putImageData(px, 0, 0);
      done(c);
    };
    img.onerror = () => done(null);
    // kontur 2.5 w 64 px po zmniejszeniu do 18 px znika, więc pogrubiamy go
    const svg = inner.replace(/stroke-width="[\d.]+"/g, 'stroke-width="4.5"');
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${svg}</svg>`);
  }));
  return sprites.get(dishId)!;
}
/** Szyldy dla działek planszy: najwyżej dwa dania na działkę, bez ukrytych miejsc. */
async function boardSigns(board: Board): Promise<Sign[]> {
  const want = board.tags.flatMap((t, tag) => (t && t.chip !== false ? (t.dishes ?? []).slice(0, 2).map((dish) => ({ tag, dish })) : []));
  const imgs = await Promise.all(want.map((w) => dishSprite(w.dish)));
  return want.flatMap((w, i) => (imgs[i] ? [{ ...w, img: imgs[i]!, gold: markOf(w.dish) === 'tried' }] : []));
}

const isCapital = (v: string | undefined): v is CapitalId => CAPITAL_IDS.includes(v as CapitalId);

const LAYOUT = boardLayout('Food capitals', 'Building the city…');


export const mount: MountExplainer = (root, close, ctx) => {
  root.innerHTML = LAYOUT;
  const $ = <T extends Element>(s: string) => root.querySelector<T>(s)!;
  // #explainer/capitals/<miasto albo danie>[/<miejsce>]: miejsce w adresie zapisuje pasek kart na telefonie (phone-strip.ts)
  const [ctxKey, placeKey] = (ctx.dishId ?? '').split('/');
  let placeTodo = placeKey ?? '';
  const home = ctxKey ? dishes.find((d) => d.id === ctxKey) : undefined;
  // Przejście z planszy (telefon: danie z paska albo karty) dodaje wpis po wpisie planszy, więc „wstecz” wraca na planszę.
  // Bez wyjazdu w lewo (ograniczony ruch) close() kończy się od razu, a onClose w main.ts (syncHash) wpisałby w wpis planszy
  // adres panelu spod niej (np. pusty, mapa): pierwszy „wstecz” wychodził wtedy od razu na mapę (B-098). closeTo przywraca
  // wpis planszy, wspólnie z innymi objaśnieniami (B-142).
  const go = (hash: string) => closeTo(close, hash);
  const cv = $<HTMLCanvasElement>('canvas'), info = $<HTMLElement>('.cp-info'), legend = $<HTMLElement>('.cp-legend');
  const building = $<HTMLElement>('.cp-building');
  $<HTMLButtonElement>('[data-close]').onclick = () => { ctx.onUserClose?.(); close(); };
  const touch = matchMedia('(hover: none)').matches;
  const pointHint = touch ? 'Tap anything on the board to see what it is.' : 'Hover or tap anything on the board to see what it is.';

  // W miejscu mapy (ctx.side): plansza wypełnia cały obszar, a opis, legenda i dania idą na czas otwarcia do panelu
  // obok (jego dotychczasowa treść czeka i wraca przy zamknięciu). Na telefonie wszystko zostaje na planszy.
  const side = ctx.side, full = !!side;
  // telefon: okno z planszą + karty (szerokość 0 = nakładka jeszcze niewidoczna, wtedy liczy się szerokość ekranu)
  const phone = !full && (root.getBoundingClientRect().width || innerWidth) < 700;
  const WIN_H = Math.max(200, Math.min(280, Math.round(innerHeight * 0.38)));
  const cp = $<HTMLElement>('.cp');
  let sidePrev: Node[] = [];
  const sideBox = document.createElement('div'), dishList = document.createElement('div');
  if (side) {
    $<HTMLElement>('.cp').classList.add('cp-full');
    // w miejscu mapy jedyną drogą powrotu są okruszki w panelu obok i Esc (docs/PLAN-UX.md, krok 5)
    $<HTMLElement>('.cp-close').remove();
    sideBox.className = 'cp-side';
    sideBox.innerHTML = `<button type="button" class="back" data-cp-back>← ${ctx.from ?? 'All of Italy'}</button><p class="cp-k"></p><div class="cp-side-name"><span class="cp-side-shield"></span><h2></h2></div><p class="cp-side-lede"></p>`;
    // Jedna lista: miejsca z planszy, pod każdym jego dania; dania bez działki na końcu (placesHtml).
    // Najechanie na miejsce albo danie podświetla działkę, kliknięcie miejsca rozwija jego opis.
    dishList.className = 'cp-places';
    sideBox.append(dishList);
    sideBox.querySelector<HTMLButtonElement>('[data-cp-back]')!.onclick = () => { ctx.onUserClose?.(); close(); };
    sidePrev = [...side.childNodes];
    side.replaceChildren(sideBox);
    side.scrollTop = 0;
  }

  let cityId: CapitalId = isCapital(ctxKey) ? ctxKey : CAPITAL_OF[ctxKey] ?? (home && CAPITAL_OF_REGION[home.region]) ?? CAPITAL_IDS[0];
  /** Danie otwarte w panelu obok: jego działka jest podświetlona (też gdy plansza jeszcze się buduje). */
  // telefon (bez panelu obok): wejście z dania od razu wskazuje jego miejsce (karta pod oknem albo w pasku)
  let focusDish = phone && home ? home.id : '';
  const regionOf = (id: CapitalId) => Object.keys(CAPITAL_OF_REGION).find((c) => CAPITAL_OF_REGION[c] === id);
  const tagOfDish = (id: string) => Math.max(0, board?.tags.findIndex((t) => t?.dishes?.includes(id)) ?? 0);
  let board: Board | null = null, hover = 0, pinned = 0, raf = 0, disposed = false, opening = 0;
  /** stolice, które zamiast planszy 3×3 pokazują makietę regionu (capitals/regions); od B-103 (D-035) także mapy z papieru
   *  regionów z płynnym przybliżaniem (SEAMLESS_REGIONS w main.ts): Matera, Bari, Neapol, Campobasso; od B-104 Rzym, L’Aquila, Perugia, Florencja; od B-105 Genua, Turyn, Mediolan; od B-106 Bolonia, Wenecja; od B-126 Aosta, Trydent, Triest i od B-127 Ankona (bez planszy 3×3: BOARDLESS) */
  const REGION_CITIES = new Set(['cagliari', 'palermo', 'catanzaro', 'matera', 'bari', 'napoli', 'campobasso', 'roma', 'laquila', 'perugia', 'firenze', 'genova', 'torino', 'milano', 'bologna', 'venezia', 'aosta', 'trento', 'trieste', 'ancona']);
  // telefon z makietą regionu: makieta na cały ekran, pod nią pasek (phone-strip.ts): domyślnie jedna linia z daniami
  // bieżącego miejsca (B-072); plansze 3×3 mają na telefonie okno z kartami pod spodem (warianty ?phone= usunięto w B-109)
  const qs = new URLSearchParams(location.search);
  const stripMode = phone && (REGION_CITIES.has(cityId) || qs.has('region')) && (BOARDLESS.includes(cityId) || !qs.has('board3x3'));
  const cards = phone && !stripMode;
  let strip: PhoneStrip | null = null;
  /** moduł makiet regionów: undefined = nieładowany, null = w trakcie ładowania */
  let regionMod: typeof import('./regions') | null | undefined;
  /* Makieta regionu: wskazane miejsce przybliża kamerę na wyspie jak zwykle, a gdy ma szczegółową scenę (sicilia-2d.ts),
     ta pojawia się w tym samym miejscu mapy: na przezroczystym tle, w obrocie wyspy, przyklejona do niej przy przewijaniu
     i przybliżaniu, z brzegiem rozmytym w teren. Powrót: przycisk z nazwą regionu albo ponowne kliknięcie miejsca. */
  let regActive = false, cBoard: Board | null = null, cKey = '', insetTag = 0, insetTags: number[] = [], cTags: number[] = [], insetRaf = 0, insetT = 0;
  /** wspólny prostokąt kilku miejsc na płótnie planszy */
  const unionBounds = (b: Board, tags: number[]) => {
    let r: [number, number, number, number] | null = null;
    for (const t of tags) { const q = b.tagBounds(t); if (q) r = r ? [Math.min(r[0], q[0]), Math.min(r[1], q[1]), Math.max(r[2], q[2]), Math.max(r[3], q[3])] : q; }
    return r;
  };
  const stageEl = $<HTMLElement>('.cp-stage');
  const inset = document.createElement('div');
  inset.className = 'cp-inset'; inset.hidden = true; inset.innerHTML = '<canvas role="img"></canvas>';
  stageEl.append(inset);
  const iCv = inset.querySelector('canvas')!;
  const backBtn = document.createElement('button');
  backBtn.type = 'button'; backBtn.className = 'cp-px cp-inset-back'; backBtn.hidden = true;
  $<HTMLElement>('.cp-stagewrap').append(backBtn);
  backBtn.onclick = () => { if (strip?.select(0)) return; pinned = 0; hover = 0; show(); zoom(0); };
  /** voxel sceny to pół voxela makiety (scena ma skalę dwa razy drobniejszą), więc jest stałej wielkości względem wyspy */
  const INSET_SCALE = 0.5;
  let cScale = INSET_SCALE, cZoom = 0, cPin: (() => { isl: [number, number, number]; scn: [number, number, number] } | null) | undefined, cByTag = false;
  /** Zbliżenie przypięte do makiety co do pola: prostokąt wskazanego miejsca (albo całego zbliżenia) w pikselach płótna
   *  makiety, żeby kamera kadrowała to, co widać w zbliżeniu, a nie małą winietkę pod nim. */
  function insetBounds(tag: number): number[] | null {
    const pin = cPin?.(), t = board?.tags[tag];
    if (!pin || !cBoard || !board || !t || regionMod?.closeup(cityId, t.id)?.key !== cKey) return null;
    // miasto z kilkoma miejscami: na szerokim ekranie w kadrze jest cały kafel (obrys wskazuje miejsce, kamera nie skacze
    // między miejscami), na telefonie kadr idzie na samo miejsce, bo cały kafel byłby za mały
    const b = (cByTag && phone ? cBoard.tagBounds(cBoard.T[t.id]) : null) ?? cBoard.bounds(), A = board.project(...pin.isl), B = cBoard.project(...pin.scn);
    return [A[0] + (b[0] - B[0]) * cScale, A[1] + (b[1] - B[1]) * cScale, A[0] + (b[2] - B[0]) * cScale, A[1] + (b[3] - B[1]) * cScale];
  }
  /** co klatkę: scena nad winietą miejsca, w skali bieżącego przybliżenia wyspy (kamera płynnie się przesuwa) */
  function placeInset() {
    insetRaf = 0;
    if (!cBoard || !board || !insetTag) return;
    // punkt zaczepienia: środek miejsc sceny na makiecie i w scenie (scena bez tagów: cała)
    const pin = cPin?.(), main = stageEl.querySelector('canvas')!;
    const r = pin ? null : unionBounds(board, insetTags), sb = pin ? null : unionBounds(cBoard, cTags) ?? cBoard.bounds();
    if (pin) {
      // zbliżenie z dawnej planszy: przypięte co do pola, z ostrym brzegiem (jest przycięte do terenu makiety)
      const z = main.clientWidth / board.size[0], k = z * cScale, [W1, H1] = cBoard.size, a = board.project(...pin.isl), b = cBoard.project(...pin.scn);
      inset.style.width = `${W1 * k}px`; inset.style.height = `${H1 * k}px`;
      inset.style.left = `${main.offsetLeft + a[0] * z - b[0] * k}px`; inset.style.top = `${main.offsetTop + a[1] * z - b[1] * k}px`;
      inset.style.maskImage = 'none'; inset.style.webkitMaskImage = 'none';
      if (inset.style.opacity !== '1' && performance.now() - insetT > 380) inset.style.opacity = '1';
    } else if (r && sb) {
      const z = main.clientWidth / board.size[0], k = z * cScale, [W1, H1] = cBoard.size;
      const cx = main.offsetLeft + ((r[0] + r[2]) / 2) * z, cy = main.offsetTop + ((r[1] + r[3]) / 2) * z;
      const scx = ((sb[0] + sb[2]) / 2) * k, scy = ((sb[1] + sb[3]) / 2) * k;
      inset.style.width = `${W1 * k}px`; inset.style.height = `${H1 * k}px`;
      inset.style.left = `${cx - scx}px`; inset.style.top = `${cy - scy}px`;
      // rozmyty brzeg: elipsa wokół rombu sceny, poza nią scena przechodzi w teren wyspy
      const fb = cBoard.bounds(), fx = ((fb[0] + fb[2]) / 2) * k, fy = ((fb[1] + fb[3]) / 2) * k;
      const m = `radial-gradient(ellipse ${((fb[2] - fb[0]) / 2) * k * 1.02}px ${((fb[3] - fb[1]) / 2) * k * 1.05}px at ${fx}px ${fy}px, #000 72%, transparent 100%)`;
      inset.style.maskImage = m; inset.style.webkitMaskImage = m;
      if (inset.style.opacity !== '1' && performance.now() - insetT > 380) inset.style.opacity = '1';
    }
    insetRaf = requestAnimationFrame(placeInset);
  }
  function zoom(tag: number, animate = true) {
    if (!regActive) { view.zoomTo(tag, animate); return; }
    // duża karta innego miejsca (mapa Sardynii) zamyka się, gdy wskazano inne miejsce, np. w panelu obok
    regionMod?.regionModel(cityId)?.syncCard?.(tag);
    const t = tag ? board?.tags[tag] : null, c = t && regionMod ? regionMod.closeup(cityId, t.id) : null;
    backBtn.hidden = !tag;
    backBtn.textContent = `← ${regionMod?.regionModel(cityId)?.city.label ?? 'BACK'}`;
    // inne miejsce tej samej sceny (np. ognisko obok Gavoi): scena zostaje, przesuwa się tylko kamera
    if (c && cBoard && c.key === cKey) { insetTag = tag; view.zoomTo(tag, animate); return; }
    cBoard?.destroy(); cBoard = null; cKey = ''; insetTag = 0; cancelAnimationFrame(insetRaf); insetRaf = 0;
    inset.hidden = true; inset.style.opacity = '0'; cPin = undefined;
    // makieta chowa winietki, które nowe zbliżenie zastępuje (bez zbliżenia: wszystkie wracają)
    board?.hide(c?.hide?.map((id) => board!.T[id]).filter(Boolean) ?? []);
    // kamera rusza po zbudowaniu zbliżenia: przypięte zbliżenie samo podaje jej kadr (insetBounds)
    if (!c || !t || !board) { view.zoomTo(tag, animate); return; }
    cBoard = c.make.createBoard(iCv, c.city, { night: view.night, noLabel: true, clear: true, rotation: board.rot(), only: c.only, turns: true });
    cBoard.setQuiet(true);
    cKey = c.key;
    cScale = c.scale ?? INSET_SCALE; cZoom = c.zoomMax ?? (cScale < 1 ? 4.5 : 3); cPin = c.pin; cByTag = !!c.byTag;
    cTags = c.city.tags.map((x) => cBoard!.T[x.id]).filter(Boolean);
    insetTags = c.city.tags.map((x) => board!.T[x.id]).filter(Boolean);
    iCv.setAttribute('aria-label', `${c.city.name}, close up. ${c.city.alt}`);
    insetTag = tag; insetT = animate ? performance.now() : 0; inset.hidden = false;
    view.zoomTo(tag, animate);
    placeInset();
    if (cPin) outline();
  }
  /** opis makiety regionu, gdy jest pokazana zamiast planszy miasta (w kartach i w domyślnej karcie zamiast opisu miasta) */
  let regLede = '';
  /** duża karta miejsca nad mapą regionu (Sardynia z papieru, regions/flat/): kliknięte miejsce ją otwiera */
  const regCard = () => (regActive ? regionMod?.regionModel(cityId)?.card : undefined);
  const openCard = (tag: number) => regCard()?.(tag, openDish, goPlace);
  // widok planszy: skale, przybliżenie, gesty, przyciski i karty na telefonie (board-view.ts)
  const view = createBoardView({
    root, full: full || stripMode, cards, winH: WIN_H, board: () => board, pinned: () => pinned,
    onRotate: () => { hover = 0; board?.rotate(); cBoard?.rotate(); show(); },
    onNight: (n) => { cBoard?.setNight(n); },
    pin: (tag) => { pinned = tag; hover = 0; show(); },
    // blok profilu kuchni nie ma data-tag, więc póki jest pod oknem, widać całe miasto (tag 0)
    cardSel: '.cuisine, .cp-pc:not([hidden])',
    bounds: (tag) => insetBounds(tag),
    // zbliżenie w drobniejszej skali (miasto, Mondello: 0.5) dostaje większe przybliżenie, ale nie dwukrotne: przy 6× wyspa
    // dookoła robiła się za gruba
    zoomMax: (tag) => (insetBounds(tag) ? cZoom : 3),
  });
  if (stripMode) strip = createPhoneStrip({ cp, openDish, onPick: (t) => { pinned = t; hover = 0; show(); zoom(t); } });

  const dishBtns = (ids: string[]) => ids.map((id) => dishes.find((d) => d.id === id)).filter((d) => !!d)
    .map((d) => `<button type="button" data-dish="${esc(d.id)}">${esc(d.name.it)}</button>`).join('');

  // Panel przerysowuje się tylko po zmianie wskazanego obiektu: inaczej kliknięcie dania gubiłoby się,
  // gdy legenda traci fokus w trakcie kliknięcia.
  let shown = '';
  function renderInfo() {
    if (strip) return strip.sync(hover || pinned);
    if (full) return renderPlaces();
    if (cards) return renderCards();
    const city = CITIES[cityId], tag = board?.tags[hover || pinned] ?? null;
    legend.querySelectorAll<HTMLButtonElement>('button').forEach((c) => c.classList.toggle('on', +c.dataset.tag! === (hover || pinned)));
    const key = `${cityId}:${tag?.id ?? ''}`;
    if (key === shown) return;
    shown = key;
    if (tag) {
      const thumb = demo('thumbs') && board ? thumbImg(board, tag.id, 'cp-thumb cp-thumb-lg') : '';
      info.innerHTML = `${thumb}<p class="cp-k">ON THE BOARD</p><h2>${esc(tag.name)}</h2><p>${esc(tag.text)}</p>
        ${tag.more ? `<dl>${tag.more.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : ''}
        ${tag.dishes?.length ? `<h3>On the plate</h3><div class="cp-dishes">${dishBtns(tag.dishes)}</div>` : ''}
        ${tag.src ? `<p class="cp-src">Sources: ${tag.src.map(([l, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(l)}</a>`).join(', ')}</p>` : ''}`;
    } else if (full) {
      // w panelu obok dania są niżej na liście, tu tylko podpowiedź
      info.innerHTML = `<p class="cp-hint">${pointHint} Hover a dish below to find its plot.</p>`;
    } else {
      // na telefonie opis miasta stoi na końcu tej karty, pod planszą, a nie w nagłówku (capitals.css)
      info.innerHTML = `<p class="cp-k">${esc(city.name)} on the plate</p><h2>What ${esc(city.name)} eats</h2>
        <p>Dishes on the map that belong to this city. Open one to read its card.</p>
        <div class="cp-dishes">${dishBtns(city.dishes)}</div>
        <p class="cp-hint">${pointHint}${touch ? ' A tapped plot fills the view; tap it again to step back.' : ''} Plots around the city are added one at a time.</p>
        <p class="cp-info-lede">${esc(regLede || city.lede)}</p>`;
    }
    info.querySelectorAll<HTMLButtonElement>('[data-dish]').forEach((b) => (b.onclick = () => openDish(b.dataset.dish!)));
  }
  const byId = (id: string) => dishes.find((d) => d.id === id);
  /** Lista w panelu obok: miejsce → jego dania, potem reszta dań regionu (najpierw te z samego miasta). */
  /** stolice, których miejsca w samym mieście stoją w panelu pod jednym nagłówkiem z herbem (bez miniatur każdego z nich:
   *  na mapie 2D Sycylii miasto to jeden znak, a wycinki kafla miasta jako miniatury wyglądały słabo) */
  const GROUP_TOWN = new Set(['palermo']);
  function placesHtml(id: CapitalId, code: string | undefined, paper = false, glyphs: Record<string, string | undefined> = {}) {
    const city = CITIES[id], seen = new Set<string>();
    const groups = city.tags.map((t, i) => ({ t, i: i + 1 })).filter(({ t }) => t.chip !== false);
    const grouped = GROUP_TOWN.has(id), inTown = (t: { id: string }) => grouped && !whereOf(id, t.id);
    const place = ({ t, i }: (typeof groups)[number]) => {
      const ds = (t.dishes ?? []).map(byId).filter((d) => !!d);
      const fresh = ds.filter((d) => !seen.has(d.id)), again = ds.filter((d) => seen.has(d.id));
      fresh.forEach((d) => seen.add(d.id));
      return `<section class="cp-place${inTown(t) ? ' cp-place-in' : ''}" data-tag="${i}">
        <button type="button" class="cp-place-h" data-tag="${i}" aria-expanded="false">${inTown(t) ? '' : '<span class="cp-place-pin" aria-hidden="true"></span>'}<span class="cp-place-name">${esc(t.name)}</span><span class="cp-place-tog" aria-hidden="true">About</span></button>
        <div class="cp-place-body" hidden></div>
        ${fresh.length ? dishRowsHtml(fresh) : ''}
        ${again.length ? `<p class="cp-also">Also from here: ${again.map((d) => `<button type="button" data-dish="${esc(d.id)}">${esc(d.name.it)}</button>`).join(', ')}</p>` : ''}
      </section>`;
    };
    const town = groups.filter(({ t }) => inTown(t)), out = groups.filter(({ t }) => !inTown(t));
    // mapa z papieru (B-178): lista miejsc jak „Places on the map” w fokusie regionu (placeRowsHtml), nad profilem kuchni
    const rows = paper ? groups.map(({ t }) => { const [name, ...more] = t.name.split(' · '); return { id: t.id, name, about: more.join(' · ') || undefined, dishes: t.dishes ?? [], glyph: glyphs[t.id] }; }) : [];
    if (paper) groups.forEach(({ t }) => (t.dishes ?? []).forEach((d) => seen.add(d)));
    const html = paper ? '' : town.length
      ? `<div class="cp-town"><p class="cp-town-h">${shieldSvg(id, 26)}<span>In ${esc(city.name)}</span><small>${town.length} places</small></p>${town.map(place).join('')}</div>
        ${out.length ? `<p class="cp-town-h cp-town-out"><span>Around ${esc(city.name)}</span><small>${out.length} places</small></p>` : ''}${out.map(place).join('')}`
      : groups.map(place).join('');
    const own = new Set(city.dishes);
    const rest = dishes.filter((d) => !seen.has(d.id) && (d.region === code || own.has(d.id))).sort((a, b) => +own.has(b.id) - +own.has(a.id));
    // ukryte miejsca (chip: false, np. easter egg za obrotem) dostają opis tutaj, dopiero po kliknięciu na planszy
    const secret = `<section class="cp-place cp-secret" hidden><p class="cp-k">FOUND IT</p><h3 class="cp-secret-h"></h3><div class="cp-place-body"></div></section>`;
    const restHtml = (head: string) => rest.length ? `<section class="cp-rest" data-tag="0"><h3 class="cp-side-h">${head} · ${rest.length}</h3>
        <p class="cp-hint">Not on the board yet.</p>${dishRowsHtml(rest)}</section>` : '';
    if (paper) return `${placeRowsHtml(rows)}${secret}${cuisineHtml(code, { city: true })}${restHtml(`More dishes of ${esc(regionName(code!))}`)}`;
    return `<h3 class="cp-side-h">On the board</h3>${secret}${html}
      ${restHtml(code ? `More dishes of ${esc(regionName(code))}` : 'More dishes')}`;
  }
  /** Stan listy: wskazane miejsce podświetlone, przypięte (kliknięte) rozwinięte z opisem. */
  let opened = 0;
  function renderPlaces() {
    const cur = hover || pinned;
    dishList.querySelectorAll<HTMLElement>('.cp-place:not(.cp-secret)').forEach((s) => {
      const i = +s.dataset.tag!;
      s.classList.toggle('on', i === cur);
      s.querySelector('.cp-place-h')!.setAttribute('aria-expanded', String(i === pinned));
    });
    if (opened === pinned) return;
    opened = pinned;
    dishList.querySelectorAll<HTMLElement>('.cp-place-body').forEach((b) => { b.hidden = true; b.innerHTML = ''; });
    const tag = CITIES[cityId].tags[pinned - 1], secret = dishList.querySelector<HTMLElement>('.cp-secret')!;
    secret.hidden = !tag || tag.chip !== false;
    if (!secret.hidden) secret.querySelector('h3')!.textContent = tag!.name;
    const body = secret.hidden ? dishList.querySelector<HTMLElement>(`.cp-place[data-tag="${pinned}"] .cp-place-body`) : secret.querySelector<HTMLElement>('.cp-place-body');
    if (!tag || !body) return;
    body.innerHTML = `${regCard() ? '<button type="button" class="cp-open-card">Open the big card</button>' : ''}<p>${esc(tag.text)}</p>
      ${tag.more ? `<dl>${tag.more.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : ''}
      ${tag.src ? `<p class="cp-src">Sources: ${tag.src.map(([l, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(l)}</a>`).join(', ')}</p>` : ''}`;
    const tagNow = pinned;
    body.querySelector<HTMLButtonElement>('.cp-open-card')?.addEventListener('click', () => openCard(tagNow));
    body.hidden = false;
  }
  /* ---------- telefon: karty miejsc pod oknem z planszą ---------- */
  const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  /** Kierunek i odległość miejsca od miasta (przybliżenie płaskie, wystarcza w obrębie regionu); null = miejsce w samym mieście. */
  function whereOf(id: CapitalId, tagId: string) {
    const code = regionOf(id), home = code ? REGION_CAPITALS[code]?.coords : undefined, at = PLOT_WHERE[id]?.[tagId];
    if (!home || !at) return null;
    const dx = (at[0] - home[0]) * 111.32 * Math.cos((home[1] * Math.PI) / 180), dy = (at[1] - home[1]) * 110.57;
    return { km: Math.hypot(dx, dy), deg: ((Math.atan2(dx, dy) * 180) / Math.PI + 360) % 360 };
  }
  const dishChip = (d: (typeof dishes)[number]) => `<button type="button" class="cp-pc-dish" data-dish="${esc(d.id)}" style="${catVars(d.category)}"><svg viewBox="0 0 64 64" aria-hidden="true">${ICONS.get(iconFor(d)) ?? ''}</svg>${esc(d.name.en ?? d.name.it)}</button>`;
  function cardsHtml(id: CapitalId) {
    const city = CITIES[id], name = esc(city.name), seen = new Set<string>();
    const all = city.tags.map((t, i) => ({ t, tag: i + 1, w: whereOf(id, t.id) })).filter((x) => x.t.chip !== false);
    const inside = all.filter((x) => !x.w), around = all.filter((x) => x.w).sort((a, b) => a.w!.km - b.w!.km);
    const card = ({ t, tag, w }: (typeof all)[number]) => {
      const ds = (t.dishes ?? []).map(byId).filter((d) => !!d);
      ds.forEach((d) => seen.add(d.id));
      const dir = w ? `<svg class="cp-pc-arrow" viewBox="-8 -8 16 16" aria-hidden="true"><circle r="7"/><path d="M0,-5.5 L3.2,3 L0,1.4 L-3.2,3Z" transform="rotate(${w.deg.toFixed(0)})"/></svg>${COMPASS[Math.round(w.deg / 45) % 8]} · ${Math.round(w.km)} km from ${name}` : `In ${name}`;
      return `<section class="cp-pc" data-tag="${tag}">
        <button type="button" class="cp-pc-h" aria-expanded="false"><span class="cp-pc-pic" data-pic="${esc(t.id)}"></span><b>${esc(t.name.split(' · ')[0])}</b><span class="cp-pc-dir">${dir}</span></button>
        <p class="cp-pc-txt">${esc(t.text)}</p>
        <div class="cp-pc-more" hidden>${t.more ? `<dl>${t.more.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : ''}
          ${t.src ? `<p class="cp-src">Sources: ${t.src.map(([l, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(l)}</a>`).join(', ')}</p>` : ''}</div>
        ${ds.length ? `<div class="cp-pc-dishes">${ds.map(dishChip).join('')}</div>` : ''}</section>`;
    };
    const inHtml = inside.map(card).join(''), outHtml = around.map(card).join('');
    const rest = city.dishes.map(byId).filter((d) => !!d && !seen.has(d.id));
    // ukryte miejsce (chip: false) dostaje kartę dopiero po stuknięciu go na planszy
    // profil kuchni regionu na górze kart; przewijanie przez niego trzyma w oknie całe miasto (cardSel niżej, board-view.ts)
    return `${cuisineHtml(regionOf(id), { city: true })}<section class="cp-pc cp-pc-secret" hidden><p class="cp-k">FOUND IT</p><b></b><p class="cp-pc-txt"></p></section>
      ${inHtml ? `<p class="cp-pc-group">IN ${name.toUpperCase()}</p>${inHtml}` : ''}
      ${outHtml ? `<p class="cp-pc-group">AROUND ${name.toUpperCase()}</p>${outHtml}` : ''}
      ${rest.length ? `<section class="cp-pc-rest"><h3>Also from ${name}</h3><div class="cp-pc-dishes">${rest.map((d) => dishChip(d!)).join('')}</div></section>` : ''}
      <p class="cp-hint">Tap a place on the board to jump to its card.</p>
      <p class="cp-info-lede">${esc(regLede || city.lede)}</p>`;
  }
  function wireCards() {
    info.querySelectorAll<HTMLButtonElement>('[data-dish]').forEach((b) => (b.onclick = () => openDish(b.dataset.dish!)));
    wireCuisine(info, openDish);
    info.querySelectorAll<HTMLButtonElement>('.cp-pc-h').forEach((b) => (b.onclick = () => {
      const sec = b.parentElement!, open = !sec.classList.contains('open');
      sec.classList.toggle('open', open); b.setAttribute('aria-expanded', String(open));
      sec.querySelector<HTMLElement>('.cp-pc-more')!.hidden = !open;
      view.scrollToCard(+sec.dataset.tag!);
    }));
  }
  function renderCards() {
    const cur = hover || pinned;
    info.querySelectorAll<HTMLElement>('.cp-pc').forEach((c) => c.classList.toggle('on', !!cur && +c.dataset.tag! === cur));
  }
  /** Obrazki działek na kartach (z gotowej planszy); miejsce bez własnej działki (mniej niż 30% pełnych pikseli) zostaje bez obrazka. */
  function fillThumbs() {
    const sp = board!.plotSprites();
    info.querySelectorAll<HTMLElement>('[data-pic]').forEach((el) => {
      const c = sp[el.dataset.pic!];
      if (!c) return;
      const a = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
      let n = 0; for (let i = 3; i < a.length; i += 4) if (a[i]) n++;
      if (n / (c.width * c.height) > 0.3) el.innerHTML = `<img src="${c.toDataURL()}" alt="">`;
    });
  }
  /** Ukryte miejsce znalezione na planszy: jego karta pojawia się na początku listy. */
  function revealSecret(tag: number) {
    const t = CITIES[cityId].tags[tag - 1], sec = info.querySelector<HTMLElement>('.cp-pc-secret');
    if (!t || !sec) return;
    sec.dataset.tag = String(tag); sec.hidden = false;
    sec.querySelector('b')!.textContent = t.name; sec.querySelector('.cp-pc-txt')!.textContent = t.text;
  }

  /** Karta dania otwiera się przy planszy, która zostaje: w panelu obok albo na telefonie w dolnej karcie nad nią;
   *  „← Milano” („← Lombardy”) w karcie wraca tutaj. */
  function openDish(id: string, home = false) {
    if (!ctx.showDish) return go(`#dish/${encodeURIComponent(id)}`);
    const code = regionOf(cityId);
    ctx.showDish(id, side ? { label: CITIES[cityId].name, restore: () => { side.replaceChildren(sideBox); side.scrollTop = 0; } }
      : { label: code ? regionName(code) : CITIES[cityId].name, restore: outline }, home);
    focus(id);
  }
  /** Podświetla działkę dania (albo nic, gdy danie nie ma działki na planszy). */
  function focus(id: string) {
    // dolna karta nad planszą: tylko obrys na czas dania, po jego zamknięciu plansza i pasek są takie jak przed nim
    if (!full) { board?.highlight(tagOfDish(id)); return; }
    focusDish = id;
    if (!board) return;
    pinned = tagOfDish(id); hover = 0; show();
  }
  ctx.focus = focus;
  ctx.openDish = (id) => openDish(id);
  /** miejsce do obrysowania na planszy; gdy leży na nim przypięte zbliżenie, obrysu nie ma (winietka pod spodem jest zakryta) */
  const hlTag = () => { const t = hover || pinned; return t && insetBounds(t) ? 0 : t; };
  /** obrys wskazanego miejsca: na planszy albo, gdy miejsce leży w przypiętym zbliżeniu, w samym zbliżeniu */
  function outline() {
    board?.highlight(hlTag());
    if (cBoard && cPin) { const t = board?.tags[hover || pinned]; cBoard.highlight(t && insetBounds(hover || pinned) ? cBoard.T[t.id] : 0); }
  }
  /** Miejsce pod punktem ekranu. Przypięte zbliżenie leży na wierzchu planszy, więc w jego obrębie liczy się to, co widać
   *  w zbliżeniu (0 = sceneria), a nie winietka zakryta pod spodem. */
  function tagAtPoint(x: number, y: number): number {
    if (!board) return 0;
    if (cBoard && cPin?.() && !inset.hidden) {
      const r = iCv.getBoundingClientRect(), b = cBoard.bounds(), k = r.width / cBoard.size[0];
      if (x >= r.left + b[0] * k && x <= r.left + b[2] * k && y >= r.top + b[1] * k && y <= r.top + b[3] * k) { const t = cBoard.tags[cBoard.tagAt(x, y)]; return t ? board.T[t.id] ?? 0 : 0; }
    }
    return board.tagAt(x, y);
  }
  function show() { outline(); renderInfo(); minimap?.update(hover || pinned); }
  /** Demo mini-mapki regionu (demos.ts), tworzone po zbudowaniu planszy. */
  let minimap: ReturnType<typeof createMinimap> = null;


  // szyld z daniem: kursor ręki, podświetla swoją działkę, kliknięcie otwiera kartę dania
  cv.onpointermove = (e) => {
    if (e.pointerType !== 'mouse' || !board) return;
    const sign = board.signAt(e.clientX, e.clientY), id = sign?.tag ?? tagAtPoint(e.clientX, e.clientY);
    cv.style.cursor = sign ? 'pointer' : '';
    if (id !== hover) { hover = id; show(); }
  };
  cv.onpointerleave = () => { if (hover) { hover = 0; show(); } };
  cv.onclick = (e) => {
    if (!board || view.moved) return;
    const sign = board.signAt(e.clientX, e.clientY);
    if (sign) { if (full) { pinned = sign.tag; hover = 0; show(); } openDish(sign.dish); return; }
    if (board.openCity?.(e.clientX, e.clientY)) return;
    // telefon z kartami: stuknięcie miejsca przewija do jego karty (okno samo na nie najedzie); mapa z dużą kartą
    // miejsca (regCard) otwiera ją jak w pasku kart
    if (cards) { const t = board.tagAt(e.clientX, e.clientY); if (!t) return; if (board.tags[t]?.chip === false) revealSecret(t); view.scrollToCard(t); if (regCard()) openCard(t); return; }
    // pasek kart: stuknięcie miejsca przewija pasek do jego karty (kamera rusza po zatrzymaniu); ukryte miejsce bez karty: przybliżenie i adres (pinHidden; linia `min` wraca wtedy do regionu: strip.sync)
    // mapa z dużą kartą miejsca (regCard): stuknięcie miejsca otwiera też kartę; bez niej pasek `min` się rozwija
    if (strip) { const t = tagAtPoint(e.clientX, e.clientY); const has = !!t && strip.select(t); if (t && !has) pinHidden(t); if (t) openCard(t); if (has && !regCard()) strip.reveal(); return; }
    // z dużą kartą ponowne kliknięcie miejsca nie odpina go, tylko znów otwiera kartę
    const id = tagAtPoint(e.clientX, e.clientY), card = !!id && !!regCard(); pinned = id === pinned && !card ? 0 : id; hover = 0; show(); zoom(pinned);
    if (card) openCard(id);
    // w panelu obok opis stoi pod legendą: po kliknięciu na planszy przewijamy do niego
    if (full && pinned) dishList.querySelector(`.cp-place[data-tag="${pinned}"], .cp-secret:not([hidden])`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    revealInfo();
  };
  /** Duża karta: strzałki w niej przechodzą do innego miejsca jak kliknięcie na mapie (pinezka, przybliżenie, pasek kart
   *  na telefonie), potem otwiera się jego karta. */
  function goPlace(t: number) {
    // telefon z kartami: lista przewija się do karty miejsca, a okno nad nią samo na nie najedzie
    if (cards) view.scrollToCard(t, false);
    else if (strip) { if (!strip.select(t)) pinHidden(t); }
    else {
      pinned = t; hover = 0; show(); zoom(t);
      if (full) dishList.querySelector(`.cp-place[data-tag="${t}"]`)?.scrollIntoView({ block: 'nearest' });
    }
    openCard(t);
  }
  /** Pasek kart: miejsce bez karty w pasku (ukryte, chip: false) wskazane i przybliżone, a w adresie jak miejsce z karty
   *  (phone-strip.ts, pick), więc link z nim otwiera mapę na tym miejscu (B-076). Miejsca, którego mapa nie rysuje (Largo
   *  Maradona na mapie z papieru Kampanii), nie ma czego wskazać: zostaje cała mapa, bez „← region”. Miejsce leżące
   *  w otwartym zbliżeniu liczy się po prostokącie zbliżenia, jak kadr kamery (bounds w createBoardView; B-098). Różnica
   *  tylko tam, gdzie zbliżenie chowa winietkę (hide); na mapie 2D
   *  Sycylii każde miejsce ma też prostokąt winietki */
  function pinHidden(t: number, animate = true) {
    if (!board || !(insetBounds(t) ?? board.tagBounds(t))) return;
    pinned = t; hover = 0; show(); zoom(t, animate);
    const id = board?.tags[t]?.id, h = `#explainer/capitals/${cityId}/${encodeURIComponent(id ?? '')}`;
    if (id && location.hash.startsWith('#explainer/capitals/') && location.hash !== h) history.replaceState(history.state, '', h);
  }
  /** Telefon (B-080): wpis w historii z dużą kartą miejsca (fmCard, regions/flat/) zawsze pokazuje kartę. Po przeładowaniu
   *  albo „dalej” na taki wpis karta otwiera się znowu dla miejsca z adresu i przejmuje wpis; inaczej zostawałby pusty wpis
   *  (pierwszy „wstecz” niczego nie zmieniał albo otwierał region na wcześniejszym miejscu). */
  function cardFromHistory(select: boolean) {
    if (!strip || !board || !regCard() || !history.state?.fmCard || document.querySelector('.fm-card')) return;
    const [, , c, id] = location.hash.split('/'), t = c === cityId && id ? board.T[decodeURIComponent(id)] : 0;
    const unmark = () => { const { fmCard: _, ...rest } = history.state; history.replaceState(rest, ''); };
    // wpis bez miejsca w adresie: karty nie da się odtworzyć, więc zdejmujemy znacznik (następna karta doda własny wpis)
    if (!t) { if (c === cityId) unmark(); return; }
    // tak samo, gdy miejsce z adresu nie ma dużej karty (ukryte miejsce, np. Largo Maradona, B-089): inaczej następna
    // karta przejęłaby ten wpis bez własnego i „wstecz” wychodziłby z regionu
    if (!select) { openCard(t); if (!document.querySelector('.fm-card')) unmark(); return; }
    // „dalej” zmienia adres, gdy wpis pod kartą pokazuje już inne miejsce (pasek przesunięty po zamknięciu karty): router
    // (main.ts, hashchange) otworzyłby region od nowa, więc na chwilę znacznik fmView, jak przy „wstecz” w regions/flat/
    const stamp = Date.now(), h = location.hash;
    history.replaceState({ ...history.state, fmView: { t: stamp, h } }, '');
    window.setTimeout(() => { if (history.state?.fmView?.t === stamp) { const { fmView: _, ...rest } = history.state; history.replaceState(rest, ''); } }, 1000);
    goPlace(t);
    if (!document.querySelector('.fm-card')) unmark();
  }
  const onPop = () => cardFromHistory(true);
  window.addEventListener('popstate', onPop);
  /** Na telefonie opis stoi pod planszą: po wskazaniu miejsca pokazujemy jego początek, jeśli jest poza ekranem. */
  function revealInfo() {
    if (full || !pinned) return;
    const r = info.getBoundingClientRect();
    if (r.top > innerHeight - 120 || r.bottom < 0) info.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }


  const tabs = $<HTMLElement>('.cp-tabs');
  // w miejscu mapy między miastami przechodzi się przez mapę
  tabs.hidden = full || stripMode || CAPITAL_IDS.length < 2;
  tabs.innerHTML = CAPITAL_IDS.map((id) => `<button type="button" data-city="${id}">${esc(CITIES[id].name)}</button>`).join('');
  tabs.querySelectorAll<HTMLButtonElement>('button').forEach((b) => (b.onclick = () => { if (b.dataset.city !== cityId) { open(b.dataset.city as CapitalId); history.replaceState(history.state?.fmBoard ? { fmBoard: 1, ...(history.state.fmOwn && { fmOwn: 1 }) } : null, '', `#explainer/capitals/${cityId}`); } }));

  // Nakładka wjeżdża z boku (EXPLAINER_META.capitals.slide): budowa czeka na koniec wjazdu, żeby liczenie nie szarpało animacją.
  const slidIn = ctx.morph ?? Promise.all(root.getAnimations().map((a) => a.finished.catch(() => {})));

  /** Obsługa listy w panelu obok (po każdym wypełnieniu dishList). */
  function wireList() {
    wireCuisine(dishList, openDish);
    // danie w grupie miejsca podświetla to miejsce, danie z reszty: swoją działkę, jeśli jakąś ma
    dishList.querySelectorAll<HTMLButtonElement>('.dish-row:not([data-place]), [data-dish]').forEach((b) => {
      const dishId = b.dataset.id ?? b.dataset.dish!, sec = +(b.closest<HTMLElement>('[data-tag]')?.dataset.tag ?? 0);
      b.onclick = () => openDish(dishId);
      b.onmouseenter = b.onfocus = () => board?.highlight(sec || tagOfDish(dishId) || hover || pinned);
      b.onmouseleave = b.onblur = () => board?.highlight(hover || pinned);
    });
    // mapa z papieru (B-178): wiersz miejsca robi to samo co kliknięcie jego karteczki na mapie
    dishList.querySelectorAll<HTMLButtonElement>('[data-place]').forEach((b) => {
      const i = board?.T[b.dataset.place!] ?? 0;
      b.onclick = () => goPlace(i);
      b.onmouseenter = b.onfocus = () => { hover = i; show(); };
      b.onmouseleave = b.onblur = () => { hover = 0; show(); };
    });
    dishList.querySelectorAll<HTMLButtonElement>('.cp-place-h').forEach((b) => {
      const i = +b.dataset.tag!;
      b.onmouseenter = b.onfocus = () => { hover = i; show(); };
      b.onmouseleave = b.onblur = () => { hover = 0; show(); };
      b.onclick = () => { pinned = pinned === i ? 0 : i; hover = 0; show(); zoom(pinned); if (pinned) b.parentElement!.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
    });
  }

  function open(id: CapitalId) {
    regLede = '';
    cityId = id; ctx.onCity?.(id); hover = pinned = 0; view.reset();
    const city = CITIES[id];
    board?.destroy(); board = null;
    minimap?.destroy(); minimap = null;
    $<HTMLElement>('.cp-head h1').textContent = city.name;
    $<HTMLElement>('.cp-shield').innerHTML = shieldSvg(id, 34);
    // w miejscu mapy nazwa i herb stoją tylko w panelu obok (karta na planszy jest ukryta)
    if (side) sideBox.querySelector('.cp-side-shield')!.innerHTML = shieldSvg(id, 30);
    $<HTMLElement>('.cp-lede').textContent = city.lede;
    if (side) {
      const code = regionOf(id);
      sideBox.querySelector('.cp-k')!.innerHTML = `${regionFlag(code)}Food capital${code ? ` · ${esc(regionName(code))}` : ''}`;
      sideBox.querySelector('h2')!.textContent = city.name;
      // profil kuchni regionu nad miejscami (docs/PLAN-PROFIL.md, D1: miasto pokazuje profil swojego regionu)
      dishList.innerHTML = cuisineHtml(code, { city: true }) + placesHtml(id, code); opened = -1;
      wireList();
      sideBox.querySelector<HTMLElement>('.cp-side-lede')!.hidden = false;
      sideBox.querySelector('.cp-side-lede')!.textContent = city.lede;
    }
    cv.setAttribute('aria-label', city.alt);
    tabs.querySelectorAll<HTMLButtonElement>('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.city === id)));
    // telefon: pasek zakładek się przewija, więc bieżące miasto ma być widoczne
    tabs.querySelector<HTMLElement>('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    legend.replaceChildren();
    if (cards) { info.innerHTML = cardsHtml(id); wireCards(); cp.scrollTop = 0; }
    building.hidden = false; building.textContent = 'Building the city…'; building.classList.remove('cp-failed');
    renderInfo();
    // dwie klatki przerwy: najpierw pokazuje się układ strony i napis, potem budowa (kilkaset ms liczenia)
    cancelAnimationFrame(raf);
    const token = ++opening;
    void slidIn.then(() => {
      if (token !== opening || disposed) return;
      raf = requestAnimationFrame(() => (raf = requestAnimationFrame(() => { if (!disposed) build(city); })));
    });
  }
  function build(city: (typeof CITIES)[CapitalId]) {
    // parametry do zrzutów ekranu: ?cpt=<sekunda animacji>&cprot=<0..3>
    const q = new URLSearchParams(location.search);
    // wejście z dania: plansza od razu zbudowana, bo podświetlenie działki silnik pokazuje dopiero po budowie
    // makieta całego regionu zamiast kafla miasta z działkami (regions/), domyślnie dla stolic z REGION_CITIES; ?board3x3
    // przywraca dawną planszę. Moduł z danymi ładuje się dopiero tu.
    // ?region otwiera makietę także dla stolicy spoza REGION_CITIES (mapy z papieru regionów jeszcze bez płynnego przybliżania)
    // stolice bez planszy 3×3 (BOARDLESS) mają tylko mapę z papieru, więc ?board3x3 ich nie dotyczy
    const boardless = BOARDLESS.includes(city.id as CapitalId);
    const useRegion = (REGION_CITIES.has(city.id) || q.has('region')) && (boardless || !q.has('board3x3'));
    if (useRegion && regionMod === undefined) {
      regionMod = null;
      // po błędzie regionMod zostaje null: niżej komunikat (BOARDLESS) albo zwykła plansza, jak po błędzie prepare()
      // osobny .catch, nie drugi argument .then: z nim build Vite 8.4 nie zgłaszał vite:preloadError i strona się nie odświeżała
      void import('./regions').then((m) => { regionMod = m; }).catch((e) => console.warn('capitals: regions failed to load', e))
        .then(() => { if (!disposed && city.id === cityId) build(city); });
      return;
    }
    // mapy z papieru kolejnych regionów (FLAT_LAZY w regions/index.ts: domyślne z REGION_CITIES i spod ?region): dane
    // każdej ładują się osobno, dopiero tutaj
    if (useRegion && regionMod && !regionMod.ready(city.id)) { void regionMod.prepare(city.id).then(() => { if (!disposed && city.id === cityId) build(city); }); return; }
    const reg = useRegion ? regionMod?.regionModel(city.id) : undefined;
    // nieudane wczytanie mapy stolicy bez planszy 3×3: żadnej planszy (silnik rzuciłby wyjątek), tylko komunikat
    if (!reg && boardless) { building.textContent = 'The map could not be loaded. Close it and try again.'; building.classList.add('cp-failed'); building.hidden = false; return; }
    regActive = !!reg; stageEl.classList.toggle('cp-has-inset', regActive);
    // płaska mapa (Sycylia: regions/sicilia-2d.ts, Sardynia: regions/flat/): bez obrotu, wokół mapy morze zamiast nieba
    root.querySelector<HTMLElement>('[data-rot]')!.hidden = !!reg?.map2d;
    $<HTMLElement>('.cp-stagewrap').classList.toggle('cp-map2d', !!reg?.map2d);
    cBoard?.destroy(); cBoard = null; cKey = ''; insetTag = 0; inset.hidden = true; backBtn.hidden = true;
    if (reg) {
      regLede = reg.city.lede;
      $<HTMLElement>('.cp-lede').textContent = reg.city.lede;
      root.querySelectorAll('.cp-info-lede').forEach((p) => (p.textContent = reg.city.lede));
      sideBox.querySelector('.cp-side-lede')?.replaceChildren(reg.city.lede);
      // mapa z papieru (B-178): na górze panelu lista miejsc, niżej kuchnia; opis mapy zostaje tylko jako ALT płótna
      if (side && reg.card) {
        sideBox.querySelector<HTMLElement>('.cp-side-lede')!.hidden = true;
        dishList.innerHTML = placesHtml(cityId, regionOf(cityId), true, reg.glyphs); opened = -1;
      }
      cv.setAttribute('aria-label', reg.city.alt);
      // podpis źródeł wysokości (wymóg licencji): w panelu obok, gdy plansza stoi w miejscu mapy, inaczej pod planszą
      if (!stripMode && !root.querySelector('.cp-credit') && !sideBox.querySelector('.cp-credit')) (side ? sideBox : $<HTMLElement>('.cp-card')).insertAdjacentHTML('beforeend', `<p class="cp-src cp-credit">${reg.credit}</p>`);
    }
    board = (reg ? reg.make : engineFor(city)).createBoard(cv, reg ? reg.city : city, { night: view.night, t: q.has('cpt') ? +q.get('cpt')! : 60, rotation: q.has('cprot') ? +q.get('cprot')! : 0, turns: true });
    view.setSize(board.size);
    if (side && reg?.card) wireList();
    building.hidden = true;
    board.tags.forEach((t, i) => {
      if (!t || t.chip === false) return;
      const b = document.createElement('button'); b.type = 'button'; b.dataset.tag = String(i); b.textContent = t.name;
      // podgląd tylko myszą i klawiaturą: na dotyku stuknięcie zmieniałoby opis nad legendą i przesuwało przycisk spod palca
      const peek = (on: boolean) => { if (on || hover === i) { hover = on ? i : 0; show(); } };
      b.onpointerenter = (e) => { if (e.pointerType === 'mouse') peek(true); };
      b.onpointerleave = (e) => { if (e.pointerType === 'mouse') peek(false); };
      b.onfocus = () => { if (b.matches(':focus-visible')) peek(true); };
      b.onblur = () => peek(false);
      // na dotyku po stuknięciu zostaje fokus (i „hover”), więc kliknięcie go zeruje: drugie stuknięcie odpina miejsce
      b.onclick = () => { pinned = pinned === i ? 0 : i; hover = 0; show(); zoom(pinned); revealInfo(); };
      legend.append(b);
    });
    if (cards) fillThumbs();
    // karty pod oknem przy mapie z dużą kartą miejsca: przycisk, który ją otwiera (jak w pasku kart i w panelu obok);
    // lista najpierw dojeżdża do tej karty, więc po zamknięciu dużej okno pokazuje to miejsce
    if (cards && reg?.card) info.querySelectorAll<HTMLElement>('.cp-pc[data-tag]').forEach((sec) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'cp-open-card'; b.textContent = 'Open the big card';
      // fokus na przycisk jak w pasku kart (phone-strip.ts): po zamknięciu dużej karty wraca tutaj także w Safari (B-076)
      b.onclick = () => { b.focus({ preventScroll: true }); goPlace(+sec.dataset.tag!); };
      sec.querySelector('.cp-pc-txt')?.before(b);
    });
    strip?.render(board, { cityId, code: regionOf(cityId), capital: city.name, lede: regLede || city.lede, credit: reg?.credit ?? '', card: reg?.card ? openCard : undefined });
    if (focusDish) { pinned = tagOfDish(focusDish); show(); }
    // miejsce z adresu (tylko przy pierwszym otwarciu): wskazane i przybliżone; telefon przewija do jego karty niżej
    const fromUrl = !!placeTodo && !!board.T[placeTodo];
    let urlTag = 0;
    if (fromUrl) { pinned = board.T[placeTodo]; show(); }
    placeTodo = '';
    if (demo('thumbs')) { applyThumbs(root, board); applyThumbs(sideBox, board); }
    if (demo('minimap')) minimap = createMinimap($<HTMLElement>('.cp-stagewrap'), cityId, regionOf(cityId), board, (i) => { if (strip?.select(i)) return; if (strip) return pinHidden(i); pinned = i; hover = 0; show(); zoom(i); revealInfo(); });
    const b = board;
    // mapy 2D szyldów nie rysują (setSigns jest puste), a same obrazki dań liczyły się ok. 350 ms na słabym komputerze
    if (!reg?.map2d) void boardSigns(b).then((list) => { if (board === b && !disposed) b.setSigns(list); });
    view.start();
    renderInfo();
    // wejście z dania na telefonie: od razu karta jego miejsca pod oknem
    if (cards && pinned) { const t = pinned; pinned = 0; view.scrollToCard(t, false); }
    // ukryte miejsce z adresu nie ma karty w pasku: przybliżenie jak przy zwykłym miejscu (B-076)
    if (strip && pinned) { const t = pinned; pinned = 0; if (!strip.select(t, false)) pinHidden(t, false); urlTag = t; }
    else if (fromUrl && !cards) zoom(pinned, false);
    cardFromHistory(false);
    // B-205: adres z miejscem na telefonie otwiera od razu dużą kartę, jak na komputerze (wpis fmCard przejmuje cardFromHistory)
    if (fromUrl && urlTag && !document.querySelector('.fm-card')) openCard(urlTag);
    ctx.onReady?.();
  }
  open(cityId);
  // wejście z dania (specjał na mapie, link): od razu jego karta w panelu obok
  if (full && home) openDish(home.id, true);

  return () => {
    disposed = true; cancelAnimationFrame(raf); view.destroy(); window.removeEventListener('popstate', onPop);
    // tekst miasta wraca do treści sprzed otwarcia; karta dania otwarta z miasta zostaje w panelu
    if (side && side.contains(sideBox)) side.replaceChildren(...sidePrev);
    board?.destroy(); minimap?.destroy(); cBoard?.destroy(); cancelAnimationFrame(insetRaf); strip?.destroy();
  };
};
