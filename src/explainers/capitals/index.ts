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
import { dishes, ICONS, iconFor, catVars } from '../../data';
import { markOf } from '../../progress';
import { createBoard, W, H, SIGN_ICON, type Board, type Sign } from './engine';
import { CAPITAL_IDS, CAPITAL_OF, type CapitalId } from './members';
import { CITIES } from './cities';
import { CAPITAL_OF_REGION } from './members';
import { regionName } from '../../strings';
import { dishRowsHtml } from '../../panel';
import { hasShield, shieldSvg } from './shields';
import { demo } from '../../demo-flags';
import { applyThumbs, createMinimap, thumbImg } from './demos';
import { PLOT_WHERE } from './plot-geo';
import { REGION_CAPITALS } from '../../region-capitals';
import { cuisineHtml, wireCuisine } from '../../cuisine';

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

const LAYOUT = `
<div class="cp">
  <header class="cp-head xp-bar">
    <div><div class="cp-name"><span class="cp-shield"></span><div><p class="cp-kicker xp-kicker">Food capitals</p><h1 class="xp-h1"></h1></div></div><p class="cp-lede"></p></div>
    <button type="button" class="cp-close xp-x" data-close aria-label="Close">✕<span> Close</span></button>
  </header>
  <nav class="cp-tabs" aria-label="Cities"></nav>
  <div class="cp-wrap">
    <div class="cp-card">
      <div class="cp-stagewrap">
        <div class="cp-stage"><canvas role="img"></canvas></div>
        <div class="cp-building" role="status">Building the city…</div>
        <div class="cp-controls">
          <button type="button" class="cp-px" data-zoom aria-pressed="false">ZOOM IN</button>
          <button type="button" class="cp-px" data-rot title="Rotate the board 90°">ROTATE</button>
          <button type="button" class="cp-px" data-night aria-pressed="false">NIGHT</button>
          <button type="button" class="cp-px" data-replay>REPLAY</button>
        </div>
      </div>
      <div class="cp-legend" role="group" aria-label="On the board"></div>
    </div>
    <aside class="cp-info" aria-live="polite"></aside>
  </div>
</div>`;

export const mount: MountExplainer = (root, close, ctx) => {
  root.innerHTML = LAYOUT;
  const $ = <T extends Element>(s: string) => root.querySelector<T>(s)!;
  const home = ctx.dishId ? dishes.find((d) => d.id === ctx.dishId) : undefined;
  const go = (hash: string) => { close(); location.hash = hash; };
  const stage = $<HTMLElement>('.cp-stage'), cv = $<HTMLCanvasElement>('canvas'), info = $<HTMLElement>('.cp-info'), legend = $<HTMLElement>('.cp-legend');
  const building = $<HTMLElement>('.cp-building'), btnZoom = $<HTMLButtonElement>('[data-zoom]'), btnNight = $<HTMLButtonElement>('[data-night]');
  $<HTMLButtonElement>('[data-close]').onclick = close;
  const touch = matchMedia('(hover: none)').matches;
  const pointHint = touch ? 'Tap anything on the board to see what it is.' : 'Hover or tap anything on the board to see what it is.';

  // W miejscu mapy (ctx.side): plansza wypełnia cały obszar, a opis, legenda i dania idą na czas otwarcia do panelu
  // obok (jego dotychczasowa treść czeka i wraca przy zamknięciu). Na telefonie wszystko zostaje na planszy.
  const side = ctx.side, full = !!side;
  // telefon: okno z planszą + karty (szerokość 0 = nakładka jeszcze niewidoczna, wtedy liczy się szerokość ekranu)
  const cards = !full && (root.getBoundingClientRect().width || innerWidth) < 700;
  const WIN_H = Math.max(200, Math.min(280, Math.round(innerHeight * 0.38)));
  const cp = $<HTMLElement>('.cp'), wrap = $<HTMLElement>('.cp-stagewrap');
  if (cards) { cp.classList.add('cp-cards'); stage.style.height = `${WIN_H}px`; stage.style.overflow = 'hidden'; }
  let sidePrev: Node[] = [];
  const sideBox = document.createElement('div'), dishList = document.createElement('div');
  if (side) {
    $<HTMLElement>('.cp').classList.add('cp-full');
    // w miejscu mapy jedyną drogą powrotu są okruszki w panelu obok i Esc (docs/PLAN-UX.md, krok 5)
    $<HTMLElement>('.cp-close').remove();
    sideBox.className = 'cp-side';
    sideBox.innerHTML = `<button type="button" class="back" data-cp-back>← All of Italy</button><p class="cp-k"></p><div class="cp-side-name"><span class="cp-side-shield"></span><h2></h2></div><p class="cp-side-lede"></p>`;
    // Jedna lista: miejsca z planszy, pod każdym jego dania; dania bez działki na końcu (placesHtml).
    // Najechanie na miejsce albo danie podświetla działkę, kliknięcie miejsca rozwija jego opis.
    dishList.className = 'cp-places';
    sideBox.append(dishList);
    sideBox.querySelector<HTMLButtonElement>('[data-cp-back]')!.onclick = close;
    sidePrev = [...side.childNodes];
    side.replaceChildren(sideBox);
    side.scrollTop = 0;
  }

  let cityId: CapitalId = isCapital(ctx.dishId) ? ctx.dishId : CAPITAL_OF[ctx.dishId ?? ''] ?? (home && CAPITAL_OF_REGION[home.region]) ?? CAPITAL_IDS[0];
  /** Danie otwarte w panelu obok: jego działka jest podświetlona (też gdy plansza jeszcze się buduje). */
  let focusDish = '';
  const regionOf = (id: CapitalId) => Object.keys(CAPITAL_OF_REGION).find((c) => CAPITAL_OF_REGION[c] === id);
  const tagOfDish = (id: string) => Math.max(0, board?.tags.findIndex((t) => t?.dishes?.includes(id)) ?? 0);
  let board: Board | null = null, night = false, hover = 0, pinned = 0, raf = 0, disposed = false, opening = 0;

  const dishBtns = (ids: string[]) => ids.map((id) => dishes.find((d) => d.id === id)).filter((d) => !!d)
    .map((d) => `<button type="button" data-dish="${esc(d.id)}">${esc(d.name.it)}</button>`).join('');

  // Panel przerysowuje się tylko po zmianie wskazanego obiektu: inaczej kliknięcie dania gubiłoby się,
  // gdy legenda traci fokus w trakcie kliknięcia.
  let shown = '';
  function renderInfo() {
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
        <p class="cp-info-lede">${esc(city.lede)}</p>`;
    }
    info.querySelectorAll<HTMLButtonElement>('[data-dish]').forEach((b) => (b.onclick = () => openDish(b.dataset.dish!)));
  }
  const byId = (id: string) => dishes.find((d) => d.id === id);
  /** Lista w panelu obok: miejsce → jego dania, potem reszta dań regionu (najpierw te z samego miasta). */
  function placesHtml(id: CapitalId, code: string | undefined) {
    const city = CITIES[id], seen = new Set<string>();
    const groups = city.tags.map((t, i) => ({ t, i: i + 1 })).filter(({ t }) => t.chip !== false);
    const html = groups.map(({ t, i }) => {
      const ds = (t.dishes ?? []).map(byId).filter((d) => !!d);
      const fresh = ds.filter((d) => !seen.has(d.id)), again = ds.filter((d) => seen.has(d.id));
      fresh.forEach((d) => seen.add(d.id));
      return `<section class="cp-place" data-tag="${i}">
        <button type="button" class="cp-place-h" data-tag="${i}" aria-expanded="false"><span class="cp-place-pin" aria-hidden="true"></span><span class="cp-place-name">${esc(t.name)}</span><span class="cp-place-tog" aria-hidden="true">About</span></button>
        <div class="cp-place-body" hidden></div>
        ${fresh.length ? dishRowsHtml(fresh) : ''}
        ${again.length ? `<p class="cp-also">Also from here: ${again.map((d) => `<button type="button" data-dish="${esc(d.id)}">${esc(d.name.it)}</button>`).join(', ')}</p>` : ''}
      </section>`;
    }).join('');
    const own = new Set(city.dishes);
    const rest = dishes.filter((d) => !seen.has(d.id) && (d.region === code || own.has(d.id))).sort((a, b) => +own.has(b.id) - +own.has(a.id));
    // ukryte miejsca (chip: false, np. easter egg za obrotem) dostają opis tutaj, dopiero po kliknięciu na planszy
    return `<h3 class="cp-side-h">On the board</h3><section class="cp-place cp-secret" hidden><p class="cp-k">FOUND IT</p><h3 class="cp-secret-h"></h3><div class="cp-place-body"></div></section>${html}
      ${rest.length ? `<section class="cp-rest" data-tag="0"><h3 class="cp-side-h">${code ? `More dishes of ${esc(regionName(code))}` : 'More dishes'} · ${rest.length}</h3>
        <p class="cp-hint">Not on the board yet.</p>${dishRowsHtml(rest)}</section>` : ''}`;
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
    body.innerHTML = `<p>${esc(tag.text)}</p>
      ${tag.more ? `<dl>${tag.more.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : ''}
      ${tag.src ? `<p class="cp-src">Sources: ${tag.src.map(([l, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(l)}</a>`).join(', ')}</p>` : ''}`;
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
    // profil kuchni regionu na górze kart; przewijanie przez niego trzyma w oknie całe miasto (onCardsScroll)
    return `${cuisineHtml(regionOf(id), { city: true })}<section class="cp-pc cp-pc-secret" hidden><p class="cp-k">FOUND IT</p><b></b><p class="cp-pc-txt"></p></section>
      ${inHtml ? `<p class="cp-pc-group">IN ${name.toUpperCase()}</p>${inHtml}` : ''}
      ${outHtml ? `<p class="cp-pc-group">AROUND ${name.toUpperCase()}</p>${outHtml}` : ''}
      ${rest.length ? `<section class="cp-pc-rest"><h3>Also from ${name}</h3><div class="cp-pc-dishes">${rest.map((d) => dishChip(d!)).join('')}</div></section>` : ''}
      <p class="cp-hint">Tap a place on the board to jump to its card.</p>
      <p class="cp-info-lede">${esc(city.lede)}</p>`;
  }
  function wireCards() {
    info.querySelectorAll<HTMLButtonElement>('[data-dish]').forEach((b) => (b.onclick = () => openDish(b.dataset.dish!)));
    wireCuisine(info, openDish);
    info.querySelectorAll<HTMLButtonElement>('.cp-pc-h').forEach((b) => (b.onclick = () => {
      const sec = b.parentElement!, open = !sec.classList.contains('open');
      sec.classList.toggle('open', open); b.setAttribute('aria-expanded', String(open));
      sec.querySelector<HTMLElement>('.cp-pc-more')!.hidden = !open;
      scrollToCard(+sec.dataset.tag!);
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
  /** Przewija kartę miejsca tuż pod okno i od razu kieruje na nie widok (po drodze inne karty nie przejmują okna). */
  let lockTag = 0, lockUntil = 0;
  function scrollToCard(tag: number, smooth = true) {
    const el = info.querySelector<HTMLElement>(`.cp-pc[data-tag="${tag}"]:not([hidden])`);
    if (!el) return;
    lockTag = tag; lockUntil = performance.now() + 1500;
    const top = cp.scrollTop + el.getBoundingClientRect().top - cp.getBoundingClientRect().top - parseFloat(getComputedStyle(cp).paddingTop) - wrap.offsetHeight - 10;
    cp.scrollTo({ top: Math.max(0, top), behavior: smooth ? 'smooth' : 'auto' });
    if (pinned !== tag) { pinned = tag; hover = 0; show(); zoomTo(tag); }
  }
  /** Przewijanie: okno pokazuje miejsce z pierwszej karty pod nim; zanim okno się przyklei (i za ostatnią kartą), całe miasto. */
  function onCardsScroll() {
    if (!board) return;
    // okno przykleja się pod górnym odstępem .cp (obszar przyklejania nie obejmuje paddingu)
    const wr = wrap.getBoundingClientRect(), stuck = wr.top <= cp.getBoundingClientRect().top + parseFloat(getComputedStyle(cp).paddingTop) + 1;
    // blok profilu kuchni nie ma data-tag, więc póki jest pod oknem, widać całe miasto (tag 0)
    const el = stuck ? [...info.querySelectorAll<HTMLElement>('.cuisine, .cp-pc:not([hidden])')].find((c) => c.getBoundingClientRect().bottom > wr.bottom + 48) : undefined;
    const tag = el ? +(el.dataset.tag ?? 0) : 0;
    if ((performance.now() < lockUntil && tag !== lockTag) || tag === pinned) return;
    pinned = tag; hover = 0; show(); zoomTo(tag);
  }
  if (cards) {
    cp.addEventListener('scroll', onCardsScroll, { passive: true });
    // koniec płynnego przewijania zdejmuje blokadę wcześniej (przeglądarki bez scrollend czekają do jej końca)
    cp.addEventListener('scrollend', () => { lockUntil = 0; });
  }
  /** Ukryte miejsce znalezione na planszy: jego karta pojawia się na początku listy. */
  function revealSecret(tag: number) {
    const t = CITIES[cityId].tags[tag - 1], sec = info.querySelector<HTMLElement>('.cp-pc-secret');
    if (!t || !sec) return;
    sec.dataset.tag = String(tag); sec.hidden = false;
    sec.querySelector('b')!.textContent = t.name; sec.querySelector('.cp-pc-txt')!.textContent = t.text;
  }

  /** W miejscu mapy karta dania otwiera się w panelu obok i plansza zostaje; „← Milano” w karcie wraca tutaj. */
  function openDish(id: string) {
    if (!side || !ctx.showDish) return go(`#dish/${encodeURIComponent(id)}`);
    ctx.showDish(id, { label: CITIES[cityId].name, restore: () => { side.replaceChildren(sideBox); side.scrollTop = 0; } });
    focus(id);
  }
  /** Podświetla działkę dania (albo nic, gdy danie nie ma działki na planszy). */
  function focus(id: string) {
    focusDish = id;
    if (!board) return;
    pinned = tagOfDish(id); hover = 0; show();
  }
  ctx.focus = focus;
  function show() { board?.highlight(hover || pinned); renderInfo(); minimap?.update(hover || pinned); }
  /** Demo mini-mapki regionu (demos.ts), tworzone po zbudowaniu planszy. */
  let minimap: ReturnType<typeof createMinimap> = null;

  /* powiększenie: „fit” (cała plansza), 1:1 na wąskim ekranie, 2× */
  let levels: number[] = [0], zi = 0, cfx = 0.5, cfy = 0.5;
  function setZoom(i: number, fx = cfx, fy = cfy) {
    zi = i; const z = levels[i];
    // telefon: cały kadr bez przewijania; okno rośnie tylko przy ręcznym powiększeniu (ZOOM IN, dwa palce), żeby było co przesuwać
    if (cards) { stage.style.height = `${WIN_H}px`; stage.style.overflow = 'hidden'; }
    else if (!full) {
      stage.style.height = narrow ? `${i && !zoomed ? Math.round(Math.min(H * z, innerHeight * 0.56)) : baseH}px` : '';
      stage.style.overflow = narrow && !i ? 'hidden' : '';
    }
    cv.style.width = z ? `${W * z}px` : '100%'; cv.style.maxWidth = z ? 'none' : '';
    const last = i === levels.length - 1 && levels.length > 1;
    btnZoom.textContent = last ? 'ZOOM OUT' : 'ZOOM IN'; btnZoom.setAttribute('aria-pressed', String(i > 0));
    stage.scrollLeft = cv.clientWidth * fx - stage.clientWidth / 2; stage.scrollTop = cv.clientHeight * fy - stage.clientHeight / 2;
  }
  btnZoom.onclick = () => { if (zoomed && zi) { zoomTo(0); return; } setZoom((zi + 1) % levels.length); };
  /** Przybliżenie do miejsca: po kliknięciu działki (na planszy albo w panelu) wypełnia ona kadr, 0 wraca do całego miasta.
   *  W szerokiej nakładce tylko przesuwa widok na miejsce, bez zmiany skali. */
  let zoomed = 0, zanim = 0;
  function zoomTo(tag: number, animate = true) {
    if (!board) return;
    const b = tag ? board.tagBounds(tag) : null;
    if (!full && !narrow) { if (b) setZoom(zi, (b[0] + b[2]) / 2 / W, (b[1] + b[3]) / 2 / H); return; }
    baseLevels(); board.setQuiet(!!b);
    if (!b) { zoomed = 0; glide(0, levels[0], cfx, cfy, animate); return; }
    // na telefonie kadr jest mały, więc margines na etykietę działki węższy, a skala najwyżej 2× (piksele 1:2)
    const padX = full ? 56 : 20, padY = full ? 56 : 36, fit = levels[0];
    const z = Math.max(fit, Math.min((stage.clientWidth - 2 * padX) / (b[2] - b[0] + 1), ((full ? stage.clientHeight : baseH) - 2 * padY) / (b[3] - b[1] + 1), full ? fit * 3 : 2));
    levels = [fit, z]; zoomed = tag;
    glide(1, z, (b[0] + b[2]) / 2 / W, (b[1] + b[3]) / 2 / H, animate);
  }
  /** Płynna zmiana skali i środka widoku (ok. 0,4 s); na końcu zwykłe setZoom, które ustawia też przycisk. */
  function glide(i: number, z: number, fx: number, fy: number, animate: boolean) {
    cancelAnimationFrame(zanim);
    const sr = stage.getBoundingClientRect(), cr = cv.getBoundingClientRect();
    const z0 = cr.width / W, fx0 = (sr.left + stage.clientWidth / 2 - cr.left) / cr.width, fy0 = (sr.top + stage.clientHeight / 2 - cr.top) / cr.height;
    if (!animate || matchMedia('(prefers-reduced-motion: reduce)').matches) { setZoom(i, fx, fy); return; }
    const t0 = performance.now();
    const step = (now: number) => {
      const u = Math.min(1, (now - t0) / 420), e = u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2;
      cv.style.width = `${W * (z0 + (z - z0) * e)}px`; cv.style.maxWidth = 'none';
      stage.scrollLeft = cv.clientWidth * (fx0 + (fx - fx0) * e) - stage.clientWidth / 2;
      stage.scrollTop = cv.clientHeight * (fy0 + (fy - fy0) * e) - stage.clientHeight / 2;
      if (u < 1) zanim = requestAnimationFrame(step); else setZoom(i, fx, fy);
    };
    zanim = requestAnimationFrame(step);
  }
  /** Po obrocie albo zmianie okna: przelicz skale, a przybliżone miejsce zostaje w kadrze. */
  function refit() { baseLevels(); if (zoomed && zi) zoomTo(zoomed, false); else setZoom(Math.min(zi, levels.length - 1)); }
  /** Na całym obszarze: cała plansza bez przycinania (po obrocie działki trafiają na różne brzegi), a pasy nad i pod
   *  nią mają kolory brzegów nieba (capitals.css, .cp-full .cp-stagewrap). */
  /** W miejscu mapy: skala dopasowana do samego miasta (bez pustego nieba), z marginesem na przyciski i etykietę działki;
   *  nigdy mniejsza niż cała plansza. Środek widoku na środku miasta. */
  function fitLevels() {
    const b = board!.bounds(), padX = 28, padY = 48, sw = stage.clientWidth, sh = stage.clientHeight;
    const s = Math.max(Math.min(sw / W, sh / H), Math.min((sw - 2 * padX) / (b[2] - b[0]), (sh - 2 * padY) / (b[3] - b[1])));
    cfx = (b[0] + b[2]) / 2 / W; cfy = (b[1] + b[3]) / 2 / H;
    levels = [s, s * 2];
  }
  /** Skale bez przybliżonego miejsca. W nakładce na wąskim ekranie (telefon): całe miasto na szerokość okna, 1:1 i 2×,
   *  a okno planszy ma wysokość płótna w skali miasta, więc na starcie nic się nie przewija. Na szerokim: cała plansza i 2×. */
  let narrow = false, lastW = 0, baseH = 0;
  function baseLevels() {
    if (full) return fitLevels();
    // telefon z kartami: miasto 1:1 w oknie o stałej wysokości, przybliżenie do miejsca najwyżej 2×
    // środek okna na kafelku głównym, nie na środku całej planszy (działki bywają rozłożone nierówno, więc tamten się rozjeżdżał)
    if (cards) { const b = board!.mainBounds(); narrow = true; cfx = (b[0] + b[2]) / 2 / W; cfy = (b[1] + b[3]) / 2 / H; levels = [1, 2]; baseH = WIN_H; return; }
    const sw = stage.clientWidth;
    narrow = sw < 700;
    if (!narrow) { levels = [0, 2]; return; }
    const b = board!.bounds(), city = Math.max(sw / W, Math.min(1, (sw - 16) / (b[2] - b[0])));
    cfx = (b[0] + b[2]) / 2 / W; cfy = (b[1] + b[3]) / 2 / H;
    levels = city < 0.8 ? [city, 1, 2] : [city, 2];
    baseH = Math.ceil(H * city);
  }
  // obrót telefonu albo zmiana okna: przelicz skale (w nakładce tylko po zmianie szerokości, bo wysokość okna ustawiamy sami)
  const ro = new ResizeObserver(() => {
    if (!board) return;
    if (full) { refit(); return; }
    if (stage.clientWidth === lastW) return;
    lastW = stage.clientWidth;
    const was = narrow; baseLevels();
    if (narrow !== was) { zoomed = 0; zi = 0; board.setQuiet(false); }
    // szeroka nakładka: skale się nie zmieniają, więc widok zostaje tam, gdzie go przesunięto
    if (narrow || was) refit();
  });
  ro.observe(stage);
  cv.ondblclick = (e) => { if (narrow) return; const r = cv.getBoundingClientRect(); setZoom((zi + 1) % levels.length, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); };

  // dwa palce: skok o poziom powiększenia wokół środka gestu (jeden palec przewija natywnie)
  let pinch: { d: number } | null = null;
  const tdist = (t: TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  stage.addEventListener('touchstart', (e) => { if (cards) return; if (e.touches.length === 2) { pinch = { d: tdist(e.touches) }; moved = true; } }, { passive: true });
  stage.addEventListener('touchmove', (e) => {
    if (!pinch || e.touches.length !== 2) return;
    e.preventDefault();
    const d = tdist(e.touches), k = d / pinch.d, r = cv.getBoundingClientRect();
    const fx = ((e.touches[0].clientX + e.touches[1].clientX) / 2 - r.left) / r.width, fy = ((e.touches[0].clientY + e.touches[1].clientY) / 2 - r.top) / r.height;
    if (k > 1.3 && zi < levels.length - 1) { setZoom(zi + 1, fx, fy); pinch.d = d; }
    else if (k < 0.75 && zi > 0) { if (zoomed) zoomTo(0); else setZoom(zi - 1, fx, fy); pinch.d = d; }
  }, { passive: false });
  stage.addEventListener('touchend', (e) => { if (e.touches.length < 2) pinch = null; });

  // przeciąganie myszą po powiększeniu (dotyk przewija natywnie)
  let drag: number[] | null = null, moved = false;
  stage.onpointerdown = (e) => { if (!pinch) moved = false; if (e.pointerType === 'mouse' && (stage.scrollWidth > stage.clientWidth || stage.scrollHeight > stage.clientHeight)) drag = [e.clientX + stage.scrollLeft, e.clientY + stage.scrollTop, e.clientX, e.clientY]; };
  const onMove = (e: PointerEvent) => { if (!drag) return; if (Math.abs(e.clientX - drag[2]) + Math.abs(e.clientY - drag[3]) > 4) moved = true; stage.scrollLeft = drag[0] - e.clientX; stage.scrollTop = drag[1] - e.clientY; };
  const onUp = () => { drag = null; };
  window.addEventListener('pointermove', onMove); window.addEventListener('pointerup', onUp);

  // szyld z daniem: kursor ręki, podświetla swoją działkę, kliknięcie otwiera kartę dania
  cv.onpointermove = (e) => {
    if (e.pointerType !== 'mouse' || !board) return;
    const sign = board.signAt(e.clientX, e.clientY), id = sign?.tag ?? board.tagAt(e.clientX, e.clientY);
    cv.style.cursor = sign ? 'pointer' : '';
    if (id !== hover) { hover = id; show(); }
  };
  cv.onpointerleave = () => { if (hover) { hover = 0; show(); } };
  cv.onclick = (e) => {
    if (!board || moved) return;
    const sign = board.signAt(e.clientX, e.clientY);
    if (sign) { pinned = sign.tag; hover = 0; show(); openDish(sign.dish); return; }
    // telefon z kartami: stuknięcie miejsca przewija do jego karty (okno samo na nie najedzie)
    if (cards) { const t = board.tagAt(e.clientX, e.clientY); if (!t) return; if (board.tags[t]?.chip === false) revealSecret(t); scrollToCard(t); return; }
    const id = board.tagAt(e.clientX, e.clientY); pinned = id === pinned ? 0 : id; hover = 0; show(); zoomTo(pinned);
    // w panelu obok opis stoi pod legendą: po kliknięciu na planszy przewijamy do niego
    if (full && pinned) dishList.querySelector(`.cp-place[data-tag="${pinned}"], .cp-secret:not([hidden])`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    revealInfo();
  };
  /** Na telefonie opis stoi pod planszą: po wskazaniu miejsca pokazujemy jego początek, jeśli jest poza ekranem. */
  function revealInfo() {
    if (full || !pinned) return;
    const r = info.getBoundingClientRect();
    if (r.top > innerHeight - 120 || r.bottom < 0) info.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  // obrót wokół zaznaczonego miejsca: po obrocie jego działka zostaje na środku kadru (bez zaznaczenia: środek miasta)
  $<HTMLButtonElement>('[data-rot]').onclick = () => {
    hover = 0; board?.rotate(); show();
    if (!board) return;
    if (full || narrow) refit();
    const b = pinned ? board.tagBounds(pinned) : null;
    if (b && !((full || narrow) && zoomed && zi)) setZoom(zi, (b[0] + b[2]) / 2 / W, (b[1] + b[3]) / 2 / H);
  };
  $<HTMLButtonElement>('[data-replay]').onclick = () => board?.replay();
  btnNight.onclick = () => { night = !night; root.querySelector('.cp')!.classList.toggle('cp-is-night', night); btnNight.setAttribute('aria-pressed', String(night)); btnNight.textContent = night ? 'DAY' : 'NIGHT'; board?.setNight(night); };

  const tabs = $<HTMLElement>('.cp-tabs');
  // w miejscu mapy między miastami przechodzi się przez mapę
  tabs.hidden = full || CAPITAL_IDS.length < 2;
  tabs.innerHTML = CAPITAL_IDS.map((id) => `<button type="button" data-city="${id}">${esc(CITIES[id].name)}</button>`).join('');
  tabs.querySelectorAll<HTMLButtonElement>('button').forEach((b) => (b.onclick = () => { if (b.dataset.city !== cityId) { open(b.dataset.city as CapitalId); history.replaceState(null, '', `#explainer/capitals/${cityId}`); } }));

  // Nakładka wjeżdża z boku (EXPLAINER_META.capitals.slide): budowa czeka na koniec wjazdu, żeby liczenie nie szarpało animacją.
  const slidIn = Promise.all(root.getAnimations().map((a) => a.finished.catch(() => {})));

  function open(id: CapitalId) {
    cityId = id; hover = pinned = zoomed = 0;
    const city = CITIES[id];
    board?.destroy(); board = null;
    minimap?.destroy(); minimap = null;
    $<HTMLElement>('.cp-head h1').textContent = city.name;
    $<HTMLElement>('.cp-shield').innerHTML = hasShield(id) ? shieldSvg(id, 34) : '';
    // w miejscu mapy nazwa i herb stoją tylko w panelu obok (karta na planszy jest ukryta)
    if (side) sideBox.querySelector('.cp-side-shield')!.innerHTML = hasShield(id) ? shieldSvg(id, 30) : '';
    $<HTMLElement>('.cp-lede').textContent = city.lede;
    if (side) {
      const code = regionOf(id);
      sideBox.querySelector('.cp-k')!.textContent = `Food capital${code ? ` · ${regionName(code)}` : ''}`;
      sideBox.querySelector('h2')!.textContent = city.name;
      // profil kuchni regionu nad miejscami (docs/PLAN-PROFIL.md, D1: miasto pokazuje profil swojego regionu)
      dishList.innerHTML = cuisineHtml(code, { city: true }) + placesHtml(id, code); opened = -1;
      wireCuisine(dishList, openDish);
      // danie w grupie miejsca podświetla to miejsce, danie z reszty: swoją działkę, jeśli jakąś ma
      dishList.querySelectorAll<HTMLButtonElement>('.dish-row, [data-dish]').forEach((b) => {
        const dishId = b.dataset.id ?? b.dataset.dish!, sec = +(b.closest<HTMLElement>('[data-tag]')?.dataset.tag ?? 0);
        b.onclick = () => openDish(dishId);
        b.onmouseenter = b.onfocus = () => board?.highlight(sec || tagOfDish(dishId) || hover || pinned);
        b.onmouseleave = b.onblur = () => board?.highlight(hover || pinned);
      });
      dishList.querySelectorAll<HTMLButtonElement>('.cp-place-h').forEach((b) => {
        const i = +b.dataset.tag!;
        b.onmouseenter = b.onfocus = () => { hover = i; show(); };
        b.onmouseleave = b.onblur = () => { hover = 0; show(); };
        b.onclick = () => { pinned = pinned === i ? 0 : i; hover = 0; show(); zoomTo(pinned); if (pinned) b.parentElement!.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
      });
      sideBox.querySelector('.cp-side-lede')!.textContent = city.lede;
    }
    cv.setAttribute('aria-label', city.alt);
    tabs.querySelectorAll<HTMLButtonElement>('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.city === id)));
    // telefon: pasek zakładek się przewija, więc bieżące miasto ma być widoczne
    tabs.querySelector<HTMLElement>('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    legend.replaceChildren();
    if (cards) { info.innerHTML = cardsHtml(id); wireCards(); cp.scrollTop = 0; }
    building.hidden = false;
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
    board = createBoard(cv, city, { night, t: q.has('cpt') ? +q.get('cpt')! : 60, rotation: q.has('cprot') ? +q.get('cprot')! : 0 });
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
      b.onclick = () => { pinned = pinned === i ? 0 : i; hover = 0; show(); zoomTo(pinned); revealInfo(); };
      legend.append(b);
    });
    if (cards) fillThumbs();
    if (focusDish) { pinned = tagOfDish(focusDish); show(); }
    if (demo('thumbs')) { applyThumbs(root, board); applyThumbs(sideBox, board); }
    if (demo('minimap')) minimap = createMinimap($<HTMLElement>('.cp-stagewrap'), cityId, regionOf(cityId), board, (i) => { pinned = i; hover = 0; show(); zoomTo(i); revealInfo(); });
    const b = board;
    void boardSigns(b).then((list) => { if (board === b && !disposed) b.setSigns(list); });
    if (full) { fitLevels(); setZoom(0); }
    else { baseLevels(); lastW = stage.clientWidth; setZoom(0); }
    renderInfo();
    // wejście z dania na telefonie: od razu karta jego miejsca pod oknem
    if (cards && pinned) { const t = pinned; pinned = 0; scrollToCard(t, false); }
  }
  open(cityId);
  // wejście z dania (specjał na mapie, link): od razu jego karta w panelu obok
  if (full && home) openDish(home.id);

  return () => {
    disposed = true; cancelAnimationFrame(raf); ro.disconnect();
    // tekst miasta wraca do treści sprzed otwarcia; karta dania otwarta z miasta zostaje w panelu
    if (side && side.contains(sideBox)) side.replaceChildren(...sidePrev);
    window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp);
    board?.destroy(); minimap?.destroy();
  };
};
