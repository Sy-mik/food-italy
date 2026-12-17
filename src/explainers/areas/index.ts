// Plansza okolicy warstwy Places (docs/PLAN-MIEJSCA.md, krok 3): ten sam silnik voxeli i ten sam widok co plansze stolic
// (capitals/engine.ts, capitals/board-view.ts), ale tagi to miejsca z data/areas, a nie miejsca związane z daniami.
// Link: #explainer/areas/<id okolicy>[/<id miejsca>]: plansza z podświetlonym miejscem. Nakładka na całą stronę;
// na telefonie (węższa niż 700 px) plansza w przyklejonym oknie, pod nią karty miejsc kierujące kamerą, jak w miastach.
import '../capitals/capitals.css';
import type { MountExplainer } from '../index';
import { closeTo } from '../close-to';
import { createBoard, engine, type Board } from '../capitals/engine';
import { boardLayout, createBoardView } from '../capitals/board-view';
import { areaById, KIND_LABEL, type AreaEntry } from '../../areas';
import { BOARDS, areaCity } from './boards';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export const mount: MountExplainer = (root, close, ctx) => {
  const [areaId, spotId] = (ctx.dishId ?? '').split('/');
  // ?board=<id>: inna plansza tej samej okolicy (pilot z danych OSM obok wersji 1)
  const alt = BOARDS[new URLSearchParams(location.search).get('board') ?? ''];
  const area = areaById(areaId), def = area && alt?.area === area.id ? alt : area?.board ? BOARDS[area.board] : undefined;
  root.innerHTML = boardLayout('Places', 'Building the area…');
  const $ = <T extends Element>(s: string) => root.querySelector<T>(s)!;
  $<HTMLButtonElement>('[data-close]').onclick = close;
  if (!area || !def) {
    $<HTMLElement>('.cp-head h1').textContent = area ? area.name.en : 'Unknown area';
    $<HTMLElement>('.cp-wrap').innerHTML = `<p class="cp-hint">${area ? 'This area has no board yet.' : 'There is no area at this address.'}</p>`;
    return () => {};
  }
  const city = areaCity(area, def);
  // plansza z własnym światem (bez działek) ma własną instancję silnika i własny rozmiar płótna
  const wd = def.world, og = wd?.origin ?? 0, sy = wd?.sideY ?? wd?.side ?? 0;
  // początek kafla podany jako para (osobno x i y) idzie do silnika jako dopłata pól przed kaflem
  const make = wd ? engine({ side: wd.side, sideY: wd.sideY, origin: typeof og === 'number' ? og : 0, pad: typeof og === 'number' ? undefined : og, plots: false, top: wd.top, zmax: wd.zmax }).createBoard : createBoard;
  const size: [number, number] | undefined = wd ? [(wd.side + sy) * 2 + 16, wd.side + sy + (wd.top ?? 44) + 20] : undefined;
  const go = (hash: string) => closeTo(close, hash);
  const cv = $<HTMLCanvasElement>('canvas'), info = $<HTMLElement>('.cp-info'), legend = $<HTMLElement>('.cp-legend'), building = $<HTMLElement>('.cp-building');
  const cp = $<HTMLElement>('.cp');
  $<HTMLElement>('.cp-tabs').hidden = true;
  $<HTMLElement>('.cp-head h1').textContent = area.name.en;
  $<HTMLElement>('.cp-lede').textContent = area.lede.en;
  let credit: HTMLParagraphElement | null = null;
  if (def.credit) {
    // podpisy wymagane przez licencje danych (ODbL dla OSM, warunki źródeł kafli wysokości); na telefonie pod kartami
    // miejsc (dopinane niżej), bo nad planszą spychały okno w dół
    const p = (credit = document.createElement('p'));
    p.className = 'cp-src cp-credit';
    p.innerHTML = 'Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>, ODbL 1.0.'
      + (def.credit === 'osm+terrain' ? ' Elevation: <a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md" target="_blank" rel="noopener">Terrain Tiles</a>; SRTM data courtesy of the U.S. Geological Survey; ETOPO1 terrain data, U.S. National Oceanic and Atmospheric Administration; Europe terrain data produced using Copernicus data and information funded by the European Union, EU-DEM layers.' : '');
  }
  cv.setAttribute('aria-label', city.alt);
  const touch = matchMedia('(hover: none)').matches;
  const cards = (root.getBoundingClientRect().width || innerWidth) < 700;
  // plansza z własnym światem jest duża i przesuwana palcem, więc dostaje wyższe okno niż plansze stolic
  const WIN_H = def.world ? Math.max(260, Math.round(innerHeight * 0.52)) : Math.max(200, Math.min(280, Math.round(innerHeight * 0.38)));

  let board: Board | null = null, hover = 0, pinned = 0, raf = 0, disposed = false;
  const view = createBoardView({
    root, full: false, cards, winH: WIN_H, size, pan: !!def.world, board: () => board, pinned: () => pinned,
    onRotate: () => { hover = 0; board?.rotate(); show(); },
    onNight: () => {},
    pin: (tag) => { pinned = tag; hover = 0; show(); },
  });

  const spotOf = (tag: number) => { const t = board?.tags[tag] ?? city.tags[tag - 1]; return t ? area.spots.find((s) => s.id === t.id) : undefined; };
  /** Karta miejsca z danych (nakładka na szerokim ekranie): rodzaj, opis, fakty, źródła i link do karty na mapie. */
  function spotHtml(a: AreaEntry, tag: number) {
    const s = spotOf(tag)!, t = city.tags[tag - 1];
    return `<p class="cp-k">${esc(KIND_LABEL[s.kind].toUpperCase())} · ${esc(a.name.en.toUpperCase())}</p><h2>${esc(s.name.en)}</h2><p>${esc(s.text.en)}</p>
      ${t.more ? `<dl>${t.more.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : ''}
      ${t.src ? `<p class="cp-src">Sources: ${t.src.map(([l, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(l)}</a>`).join(', ')}</p>` : ''}
      <p><button type="button" class="cp-px cp-open-card" data-spot="${esc(s.id)}">OPEN THE CARD</button></p>`;
  }
  let shown = -1;
  function renderInfo() {
    if (cards) { info.querySelectorAll<HTMLElement>('.cp-pc').forEach((c) => c.classList.toggle('on', !!(hover || pinned) && +c.dataset.tag! === (hover || pinned))); return; }
    const cur = hover || pinned;
    legend.querySelectorAll<HTMLButtonElement>('button').forEach((c) => c.classList.toggle('on', +c.dataset.tag! === cur));
    if (cur === shown) return;
    shown = cur;
    info.innerHTML = cur && spotOf(cur) ? spotHtml(area!, cur)
      : `<p class="cp-k">ON THE BOARD</p><h2>${esc(area!.name.en)}</h2><p>${esc(area!.lede.en)}</p>
        <p class="cp-hint">${touch ? 'Tap' : 'Hover or tap'} a place on the board, or pick one below the board.</p>`;
    wireSpotLinks(info);
  }
  const wireSpotLinks = (el: HTMLElement) => el.querySelectorAll<HTMLButtonElement>('[data-spot]').forEach((b) => (b.onclick = () => go(`#spot/${encodeURIComponent(b.dataset.spot!)}`)));

  /** Telefon: karta na każde miejsce z planszy (jak karty miast), stuknięcie nagłówka rozwija fakty i źródła. */
  function cardsHtml() {
    return city.tags.map((t, i) => {
      const s = area!.spots.find((x) => x.id === t.id)!;
      return `<section class="cp-pc" data-tag="${i + 1}">
        <button type="button" class="cp-pc-h" aria-expanded="false"><span class="cp-pc-pic" data-pic="${esc(t.id)}"></span><b>${esc(t.name)}</b><span class="cp-pc-dir">${esc(KIND_LABEL[s.kind])}</span></button>
        <p class="cp-pc-txt">${esc(t.text)}</p>
        <div class="cp-pc-more" hidden>${t.more ? `<dl>${t.more.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : ''}
          ${t.src ? `<p class="cp-src">Sources: ${t.src.map(([l, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(l)}</a>`).join(', ')}</p>` : ''}
          <p><button type="button" class="cp-px cp-open-card" data-spot="${esc(t.id)}">OPEN THE CARD</button></p></div></section>`;
    }).join('') + `<p class="cp-hint">Tap a place on the board to jump to its card.</p><p class="cp-info-lede">${esc(area!.lede.en)}</p>`;
  }
  if (credit && !cards) $<HTMLElement>('.cp-card').append(credit);
  if (cards) {
    info.innerHTML = cardsHtml();
    if (credit) info.append(credit);
    wireSpotLinks(info);
    info.querySelectorAll<HTMLButtonElement>('.cp-pc-h').forEach((b) => (b.onclick = () => {
      const sec = b.parentElement!, open = !sec.classList.contains('open');
      sec.classList.toggle('open', open); b.setAttribute('aria-expanded', String(open));
      sec.querySelector<HTMLElement>('.cp-pc-more')!.hidden = !open;
      if (open) turnFor(+sec.dataset.tag!);
      view.scrollToCard(+sec.dataset.tag!);
    }));
  }

  function show() { board?.highlight(hover || pinned); renderInfo(); }
  /** Miejsce zasłonięte w bieżącym obrocie (pole `views` planszy): przed przybliżeniem plansza obraca się do obrotu, w którym
   *  je widać. Tylko po wyraźnym wyborze (adres, przycisk pod planszą, nagłówek karty), nie przy przewijaniu kart, bo każdy
   *  nowy obrót dużej planszy liczy się kilka sekund. */
  function turnFor(tag: number) {
    const id = tag ? board?.tags[tag]?.id : undefined, r = id ? def!.views?.[id] : undefined;
    if (!board || r === undefined) return;
    for (let k = (r - board.rot() + 4) & 3; k > 0; k--) board.rotate();
    hover = 0;
  }

  // kursor: wskazane miejsce podświetla się i pokazuje kartę obok; kliknięcie je przypina i przybliża
  cv.onpointermove = (e) => {
    if (e.pointerType !== 'mouse' || !board) return;
    const id = board.tagAt(e.clientX, e.clientY);
    if (id !== hover) { hover = id; show(); }
  };
  cv.onpointerleave = () => { if (hover) { hover = 0; show(); } };
  cv.onclick = (e) => {
    if (!board || view.moved) return;
    const id = board.tagAt(e.clientX, e.clientY);
    if (cards) { if (id) view.scrollToCard(id); return; }
    pinned = id === pinned ? 0 : id; hover = 0; show(); view.zoomTo(pinned);
  };

  function build() {
    const q = new URLSearchParams(location.search);
    board = make(cv, city, { night: view.night, t: q.has('cpt') ? +q.get('cpt')! : 60, rotation: q.has('cprot') ? +q.get('cprot')! : 0, turns: true });
    building.hidden = true;
    board.tags.forEach((t, i) => {
      if (!t) return;
      const b = document.createElement('button'); b.type = 'button'; b.dataset.tag = String(i); b.textContent = t.name;
      const peek = (on: boolean) => { if (on || hover === i) { hover = on ? i : 0; show(); } };
      b.onpointerenter = (e) => { if (e.pointerType === 'mouse') peek(true); };
      b.onpointerleave = (e) => { if (e.pointerType === 'mouse') peek(false); };
      b.onfocus = () => { if (b.matches(':focus-visible')) peek(true); };
      b.onblur = () => peek(false);
      b.onclick = () => { pinned = pinned === i ? 0 : i; hover = 0; turnFor(pinned); show(); view.zoomTo(pinned); };
      legend.append(b);
    });
    if (cards) {
      // obrazki miejsc na kartach z gotowej planszy (jak w miastach)
      const sp = board.plotSprites();
      info.querySelectorAll<HTMLElement>('[data-pic]').forEach((el) => { const c = sp[el.dataset.pic!]; if (c) el.innerHTML = `<img src="${c.toDataURL()}" alt="">`; });
    }
    // miejsce z adresu (#explainer/areas/<okolica>/<miejsce>): podświetlone, a na telefonie od razu jego karta pod oknem;
    // zasłonięte w widoku startowym obraca planszę jeszcze przed pierwszym kadrem
    const want = spotId ? board.T[spotId] ?? 0 : 0;
    turnFor(want);
    view.start();
    if (want) { if (cards) view.scrollToCard(want, false); else { pinned = want; show(); view.zoomTo(want, false); } }
    else show();
  }
  // nakładka bez wjazdu z boku: dwie klatki przerwy, żeby najpierw pokazał się układ i napis, potem budowa
  raf = requestAnimationFrame(() => (raf = requestAnimationFrame(() => { if (!disposed) build(); })));
  cp.scrollTop = 0;

  return () => { disposed = true; cancelAnimationFrame(raf); view.destroy(); board?.destroy(); };
};
