// Wspólna obsługa widoku planszy z voxeli (docs/PLAN-MIEJSCA.md, krok 3): skale i przybliżenie do miejsca, płynne
// przejścia, swobodne przybliżanie (dwa palce, kółko i gładzik, klawisze + i −, dwa stuknięcia), przeciąganie myszą,
// przyciski ZOOM / ROTATE / NIGHT i telefon z kartami
// (plansza w przyklejonym oknie, przewijanie kart kieruje kamerę). Używają jej plansze stolic (capitals/index.ts)
// i plansze okolic warstwy Places (areas/index.ts). Moduł nie wie nic o daniach ani o tym, co opisują tagi.
// Układ HTML: boardLayout() (klasy .cp z capitals.css).
import { W as STD_W, H as STD_H, type Board } from './engine';

/** Szkielet nakładki z planszą: nagłówek, zakładki, płótno z przyciskami, legenda i opis (style: capitals.css). */
export function boardLayout(kicker: string, building: string) {
  return `
<div class="cp">
  <header class="cp-head xp-bar">
    <div><div class="cp-name"><span class="cp-shield"></span><div><p class="cp-kicker xp-kicker">${kicker}</p><h1 class="xp-h1"></h1></div></div><p class="cp-lede"></p></div>
    <button type="button" class="cp-close xp-x" data-close aria-label="Close">✕<span> Close</span></button>
  </header>
  <nav class="cp-tabs" aria-label="Cities"></nav>
  <div class="cp-wrap">
    <div class="cp-card">
      <div class="cp-stagewrap">
        <div class="cp-stage"><canvas role="img"></canvas></div>
        <div class="cp-building" role="status">${building}</div>
        <div class="cp-controls">
          <button type="button" class="cp-px" data-zoom aria-pressed="false">ZOOM IN</button>
          <button type="button" class="cp-px" data-rot title="Rotate the board 90°">ROTATE</button>
          <button type="button" class="cp-px" data-night aria-pressed="false">NIGHT</button>
        </div>
      </div>
      <div class="cp-legend" role="group" aria-label="On the board"></div>
    </div>
    <aside class="cp-info" aria-live="polite"></aside>
  </div>
</div>`;
}

export interface BoardViewOpts {
  /** element z boardLayout() */
  root: HTMLElement;
  /** plansza w miejscu mapy (cała powierzchnia, opis w panelu obok) */
  full: boolean;
  /** telefon: okno z planszą i karty pod nim */
  cards: boolean;
  /** wysokość okna planszy na telefonie */
  winH: number;
  board: () => Board | null;
  /** wskazane miejsce (tag): po obrocie zostaje w kadrze */
  pinned: () => number;
  /** przed obrotem i po nim: obrót planszy i przerysowanie opisu robi wywołujący */
  onRotate: () => void;
  onNight: (night: boolean) => void;
  /** telefon z kartami: przewinięcie do karty albo kart pod oknem wskazuje to miejsce (0 = całe miasto) */
  pin: (tag: number) => void;
  /** telefon z kartami: elementy, które przy przewijaniu decydują o kadrze (karty z data-tag; bez data-tag = całe miasto) */
  cardSel?: string;
  /** rozmiar płótna planszy, gdy inny niż standardowe 912×512 (plansze okolic z własnym światem) */
  size?: [number, number];
  /** telefon z kartami, duża plansza: okno planszy przesuwa się palcem (z bezwładnością) i powiększa płynnie dwoma palcami;
   *  start pokazuje więcej niż 1:1. Bez tego okno przewija tylko wybór karty (plansze stolic). */
  pan?: boolean;
  /** własny prostokąt miejsca na płótnie zamiast board.tagBounds (zbliżenie położone na makiecie regionu); null = zwykły */
  bounds?: (tag: number) => number[] | null;
  /** największe przybliżenie do miejsca jako krotność skali całej planszy (domyślnie 3) */
  zoomMax?: (tag: number) => number;
}

export function createBoardView(o: BoardViewOpts) {
  const $ = <T extends Element>(s: string) => o.root.querySelector<T>(s)!;
  const cp = $<HTMLElement>('.cp'), stage = $<HTMLElement>('.cp-stage'), cv = $<HTMLCanvasElement>('canvas'), wrap = $<HTMLElement>('.cp-stagewrap');
  const info = $<HTMLElement>('.cp-info'), btnZoom = $<HTMLButtonElement>('[data-zoom]'), btnNight = $<HTMLButtonElement>('[data-night]');
  const { full, cards } = o, pan = cards && !!o.pan;
  let [W, H] = o.size ?? [STD_W, STD_H];
  // proporcje okna planszy w arkuszu stylów są standardowe; inne płótno ustawia własne
  /** Rozmiar płótna bieżącej planszy (miasta z własnym światem mają inne niż standardowe); wołać przed start(). */
  function setSize(size: [number, number]) {
    [W, H] = size;
    if (!full && !cards) stage.style.aspectRatio = W === STD_W && H === STD_H ? '' : `${W} / ${H}`;
  }
  if (o.size) setSize(o.size);
  const WIN_H = o.winH;
  if (cards) { cp.classList.add('cp-cards'); stage.style.height = `${WIN_H}px`; stage.style.overflow = 'hidden'; }
  // gesty na oknie obsługujemy sami: palec na planszy przesuwa planszę, a nie stronę z kartami
  if (pan) stage.style.touchAction = 'none';

  /* powiększenie: „fit” (cała plansza), 1:1 na wąskim ekranie, 2× */
  let levels: number[] = [0], zi = 0, cfx = 0.5, cfy = 0.5;
  function setZoom(i: number, fx = cfx, fy = cfy) {
    zi = i; freeZ = 0; const z = levels[i];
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
    const board = o.board();
    if (!board) return;
    const b = tag ? o.bounds?.(tag) ?? board.tagBounds(tag) : null;
    if (!full && !narrow) { if (b) setZoom(zi, (b[0] + b[2]) / 2 / W, (b[1] + b[3]) / 2 / H); return; }
    baseLevels(); board.setQuiet(!!b);
    if (!b) { zoomed = 0; glide(0, levels[0], cfx, cfy, animate); return; }
    // na telefonie kadr jest mały, więc margines na etykietę działki węższy, a skala najwyżej 2× (piksele 1:2)
    const padX = full ? 56 : 20, padY = full ? 56 : 36, fit = levels[0];
    const z = Math.max(fit, Math.min((stage.clientWidth - 2 * padX) / (b[2] - b[0] + 1), ((full ? stage.clientHeight : baseH) - 2 * padY) / (b[3] - b[1] + 1), full ? fit * (o.zoomMax?.(tag) ?? 3) : 2));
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
  /** Po obrocie albo zmianie okna: przelicz skale, a przybliżone miejsce zostaje w kadrze. Skala ustawiona ręcznie
   *  (dwa palce, kółko, klawisze) zostaje taka sama, ze środkiem widoku w tym samym miejscu planszy. */
  function refit() {
    baseLevels();
    if (freeZ) { const [a, b] = zoomRange(); setFree(Math.max(a, Math.min(b, freeZ)), cfrac[0], cfrac[1]); return; }
    if (zoomed && zi) zoomTo(zoomed, false); else setZoom(Math.min(zi, levels.length - 1));
  }
  /** W miejscu mapy: skala dopasowana do samego miasta (bez pustego nieba), z marginesem na przyciski i etykietę działki;
   *  nigdy mniejsza niż cała plansza. Środek widoku na środku miasta. Pasy nad i pod planszą mają kolory brzegów nieba
   *  (capitals.css, .cp-full .cp-stagewrap). */
  function fitLevels() {
    const b = o.board()!.bounds(), padX = 28, padY = 48, sw = stage.clientWidth, sh = stage.clientHeight;
    const s = Math.max(Math.min(sw / W, sh / H), Math.min((sw - 2 * padX) / (b[2] - b[0]), (sh - 2 * padY) / (b[3] - b[1])));
    cfx = (b[0] + b[2]) / 2 / W; cfy = (b[1] + b[3]) / 2 / H;
    levels = [s, s * 2];
  }
  /** Skale bez przybliżonego miejsca. W nakładce na wąskim ekranie (telefon): całe miasto na szerokość okna, 1:1 i 2×,
   *  a okno planszy ma wysokość płótna w skali miasta, więc na starcie nic się nie przewija. Na szerokim: cała plansza i 2×. */
  let narrow = false, lastW = 0, baseH = 0;
  function baseLevels() {
    if (full) return fitLevels();
    const board = o.board()!;
    // telefon z kartami: miasto 1:1 w oknie o stałej wysokości, przybliżenie do miejsca najwyżej 2×
    // środek okna na kafelku głównym, nie na środku całej planszy (działki bywają rozłożone nierówno, więc tamten się rozjeżdżał)
    if (cards) {
      const b = board.mainBounds(); narrow = true; cfx = (b[0] + b[2]) / 2 / W; cfy = (b[1] + b[3]) / 2 / H; baseH = WIN_H;
      // duża plansza: na starcie pomniejszona tak, żeby było widać okolicę, nie wycinek 1:1
      levels = pan ? [Math.min(1, Math.max(0.45, stage.clientWidth / Math.max(1, b[2] - b[0]))), 2] : [1, 2];
      return;
    }
    const sw = stage.clientWidth;
    narrow = sw < 700;
    if (!narrow) { levels = [0, 2]; return; }
    const b = board.bounds(), city = Math.max(sw / W, Math.min(1, (sw - 16) / (b[2] - b[0])));
    cfx = (b[0] + b[2]) / 2 / W; cfy = (b[1] + b[3]) / 2 / H;
    levels = city < 0.8 ? [city, 1, 2] : [city, 2];
    baseH = Math.ceil(H * city);
  }
  // obrót telefonu albo zmiana okna: przelicz skale (w nakładce tylko po zmianie szerokości, bo wysokość okna ustawiamy sami)
  const ro = new ResizeObserver(() => {
    const board = o.board();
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

  /* ---------- swobodne przybliżanie: dwa palce, kółko myszy i gładzik, klawisze + i −, dwa stuknięcia ----------
     Plansza w miejscu mapy (także pasek kart na telefonie) i duża plansza okolicy na telefonie (pan) zmieniają skalę
     płynnie; szeroka nakładka tylko szczypaniem na gładziku albo Ctrl + kółkiem (zwykłe kółko przewija stronę z opisem). */
  /** Ręcznie ustawiona skala (0 = skala z poziomów albo przybliżenia do miejsca) i środek widoku jako ułamek płótna. */
  let freeZ = 0, cfrac: [number, number] = [0.5, 0.5];
  stage.addEventListener('scroll', () => { if (cv.clientWidth) cfrac = [(stage.scrollLeft + stage.clientWidth / 2) / cv.clientWidth, (stage.scrollTop + stage.clientHeight / 2) / cv.clientHeight]; }, { passive: true });
  /** Granice skali: od całej planszy do ok. 4 pikseli ekranu na piksel planszy (w miejscu mapy), 3 gdzie indziej. */
  function zoomRange(): [number, number] {
    if (full) return [levels[0], Math.max(4, levels[levels.length - 1])];
    if (pan) return [Math.min(1, Math.max(stage.clientWidth / W, stage.clientHeight / H)), 3];
    return [Math.min(stage.clientWidth, 912) / W, 3];
  }
  const canFree = () => !!o.board() && (full || pan || (!cards && !narrow));
  /** Skala z i środek widoku w ułamkach płótna (fx, fy), bez animacji. */
  function setFree(z: number, fx: number, fy: number) {
    cv.style.width = `${W * z}px`; cv.style.maxWidth = 'none';
    stage.scrollLeft = cv.clientWidth * fx - stage.clientWidth / 2; stage.scrollTop = cv.clientHeight * fy - stage.clientHeight / 2;
    // ściśnięte do całej planszy: to już nie skala ręczna, więc po zmianie okna widok wraca na środek planszy
    freeZ = z > zoomRange()[0] * 1.001 ? z : 0;
    // przycisk ZOOM IN / OUT: po ręcznym przybliżeniu wraca do całej planszy (plansze z kartami go nie mają)
    if (!cards) {
      const [a] = zoomRange();
      zi = z > a * 1.03 ? levels.length - 1 : 0;
      const last = zi === levels.length - 1 && levels.length > 1;
      btnZoom.textContent = last ? 'ZOOM OUT' : 'ZOOM IN'; btnZoom.setAttribute('aria-pressed', String(zi > 0));
    }
  }
  /** Skala dowolna w granicach zoomRange; punkt pod palcami albo kursorem (cx, cy w pikselach ekranu) zostaje na miejscu. */
  function freeZoom(z: number, cx: number, cy: number) {
    const r = cv.getBoundingClientRect(), sr = stage.getBoundingClientRect();
    const fx = (cx - r.left) / r.width, fy = (cy - r.top) / r.height;
    const [a, b] = zoomRange(), zz = Math.max(a, Math.min(b, z));
    cancelAnimationFrame(zanim);
    cv.style.width = `${W * zz}px`; cv.style.maxWidth = 'none';
    stage.scrollLeft = cv.clientWidth * fx - (cx - sr.left); stage.scrollTop = cv.clientHeight * fy - (cy - sr.top);
    setFree(zz, (stage.scrollLeft + stage.clientWidth / 2) / cv.clientWidth, (stage.scrollTop + stage.clientHeight / 2) / cv.clientHeight);
  }
  /** Płynne przejście do skali z (ok. 0,25 s), punkt (cx, cy) zostaje na miejscu. */
  function glideFree(z: number, cx: number, cy: number) {
    const z0 = cv.getBoundingClientRect().width / W, [a, b] = zoomRange(), z1 = Math.max(a, Math.min(b, z));
    cancelAnimationFrame(zanim);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { freeZoom(z1, cx, cy); return; }
    const t0 = performance.now();
    const step = (now: number) => {
      const u = Math.min(1, (now - t0) / 250), e = 1 - (1 - u) ** 3;
      freeZoom(z0 * Math.pow(z1 / z0, e), cx, cy);
      if (u < 1) zanim = requestAnimationFrame(step);
    };
    zanim = requestAnimationFrame(step);
  }
  const curZ = () => cv.getBoundingClientRect().width / W;
  let wheelK = 1, wheelAt = [0, 0], wheelRaf = 0;
  // kółko: w miejscu mapy każde przybliża i oddala jak na mapie; szczypanie na gładziku przychodzi jako kółko z ctrlKey
  stage.addEventListener('wheel', (e) => {
    if (!canFree() || cards || !(full || e.ctrlKey)) return;
    e.preventDefault();
    let dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1);
    if (e.ctrlKey) dy *= 6; // szczypanie daje małe wartości
    // Zdarzenia zbierane do jednej zmiany na klatkę: Firefox na Macu wysyła przy szczypaniu kilka na klatkę, a każde
    // freeZoom to dwa przeliczenia układu całej strony (zmiana szerokości płótna i odczyt jego wymiarów).
    wheelK *= Math.exp(-Math.max(-300, Math.min(300, dy)) * 0.0015);
    wheelAt = [e.clientX, e.clientY];
    if (!wheelRaf) wheelRaf = requestAnimationFrame(() => {
      wheelRaf = 0;
      const k = wheelK; wheelK = 1;
      freeZoom(curZ() * k, wheelAt[0], wheelAt[1]);
    });
  }, { passive: false });
  // klawisze + i − (bez Ctrl/Cmd, te zostają przeglądarce), nie w polach tekstowych: przybliżenie wokół środka widoku
  const onKey = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey || !canFree() || cards || !cv.isConnected || !cv.offsetParent) return;
    const t = e.target as HTMLElement | null;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    const k = e.key === '+' || e.key === '=' ? 1.5 : e.key === '-' || e.key === '_' ? 1 / 1.5 : 0;
    if (!k) return;
    e.preventDefault();
    const sr = stage.getBoundingClientRect();
    glideFree(curZ() * k, sr.left + stage.clientWidth / 2, sr.top + stage.clientHeight / 2);
  };
  window.addEventListener('keydown', onKey);
  // dwa szybkie stuknięcia w miejscu mapy (telefon): przybliżenie 2× wokół palca, przy największej skali powrót do całej planszy
  let tap: number[] | null = null, lastTap: number[] | null = null;
  stage.addEventListener('touchstart', (e) => { tap = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY, performance.now()] : null; }, { passive: true });
  stage.addEventListener('touchend', (e) => {
    const t = tap; tap = null;
    if (!full || !t || e.touches.length || !o.board()) return;
    const c = e.changedTouches[0], now = performance.now();
    if (Math.hypot(c.clientX - t[0], c.clientY - t[1]) > 10 || now - t[2] > 300) { lastTap = null; return; }
    if (lastTap && now - lastTap[2] < 350 && Math.hypot(c.clientX - lastTap[0], c.clientY - lastTap[1]) < 40) {
      // drugie stuknięcie nie wskazuje miejsca (bez kliknięcia), tylko przybliża
      e.preventDefault(); lastTap = null;
      const [, b] = zoomRange(), z = curZ();
      if (z >= b * 0.98) zoomTo(0); else glideFree(z * 2, c.clientX, c.clientY);
      return;
    }
    lastTap = [c.clientX, c.clientY, now];
  }, { passive: false });
  // dwa palce: skok o poziom powiększenia wokół środka gestu (jeden palec przewija natywnie); w miejscu mapy i na dużej planszy skala płynna
  let pinch: { d: number; z: number } | null = null;
  const tdist = (t: TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  stage.addEventListener('touchstart', (e) => { if (cards && !pan) return; if (e.touches.length === 2) { pinch = { d: tdist(e.touches), z: cv.getBoundingClientRect().width / W }; moved = true; drag = null; cancelAnimationFrame(coast); } }, { passive: true });
  stage.addEventListener('touchmove', (e) => {
    if (!pinch || e.touches.length !== 2) return;
    e.preventDefault();
    const d = tdist(e.touches), k = d / pinch.d, r = cv.getBoundingClientRect();
    if (pan || full) { freeZoom(pinch.z * k, (e.touches[0].clientX + e.touches[1].clientX) / 2, (e.touches[0].clientY + e.touches[1].clientY) / 2); return; }
    const fx = ((e.touches[0].clientX + e.touches[1].clientX) / 2 - r.left) / r.width, fy = ((e.touches[0].clientY + e.touches[1].clientY) / 2 - r.top) / r.height;
    if (k > 1.3 && zi < levels.length - 1) { setZoom(zi + 1, fx, fy); pinch.d = d; }
    else if (k < 0.75 && zi > 0) { if (zoomed) zoomTo(0); else setZoom(zi - 1, fx, fy); pinch.d = d; }
  }, { passive: false });
  stage.addEventListener('touchend', (e) => { if (e.touches.length < 2) pinch = null; });

  // przeciąganie: myszą po powiększeniu (dotyk przewija natywnie), a na dużej planszy na telefonie także palcem, z bezwładnością
  let drag: number[] | null = null, moved = false, coast = 0, vel = [0, 0], last = [0, 0, 0];
  stage.onpointerdown = (e) => {
    if (!pinch) moved = false;
    cancelAnimationFrame(coast);
    const touch = pan && e.pointerType === 'touch' && !pinch;
    if (touch) cancelAnimationFrame(zanim);
    if (touch || (e.pointerType === 'mouse' && (stage.scrollWidth > stage.clientWidth || stage.scrollHeight > stage.clientHeight))) { drag = [e.clientX + stage.scrollLeft, e.clientY + stage.scrollTop, e.clientX, e.clientY, touch ? 1 : 0]; vel = [0, 0]; last = [e.clientX, e.clientY, performance.now()]; }
  };
  const onMove = (e: PointerEvent) => {
    if (!drag || pinch) return;
    if (Math.abs(e.clientX - drag[2]) + Math.abs(e.clientY - drag[3]) > (drag[4] ? 8 : 4)) moved = true;
    if (drag[4] && !moved) return;
    stage.scrollLeft = drag[0] - e.clientX; stage.scrollTop = drag[1] - e.clientY;
    const now = performance.now(), dt = Math.max(1, now - last[2]);
    vel = [0.6 * vel[0] + 0.4 * ((e.clientX - last[0]) / dt), 0.6 * vel[1] + 0.4 * ((e.clientY - last[1]) / dt)]; last = [e.clientX, e.clientY, now];
  };
  const onUp = () => {
    const d = drag; drag = null;
    if (!d || !d[4] || !moved || performance.now() - last[2] > 80 || Math.hypot(vel[0], vel[1]) < 0.15 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // bezwładność: prędkość w pikselach na milisekundę gaśnie w ok. pół sekundy
    let t = performance.now();
    const step = (now: number) => {
      const dt = Math.min(40, now - t); t = now;
      stage.scrollLeft -= vel[0] * dt; stage.scrollTop -= vel[1] * dt;
      vel = [vel[0] * Math.pow(0.994, dt), vel[1] * Math.pow(0.994, dt)];
      if (Math.hypot(vel[0], vel[1]) > 0.02) coast = requestAnimationFrame(step);
    };
    coast = requestAnimationFrame(step);
  };
  window.addEventListener('pointermove', onMove); window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp);

  // obrót wokół zaznaczonego miejsca: po obrocie jego działka zostaje na środku kadru (bez zaznaczenia: środek miasta)
  $<HTMLButtonElement>('[data-rot]').onclick = () => {
    o.onRotate();
    const board = o.board();
    if (!board) return;
    if (full || narrow) refit();
    // jak w zoomTo: najpierw prostokąt zbliżenia (miejsce schowane na makiecie przez Board.hide nie ma własnego)
    const pinned = o.pinned(), b = pinned ? o.bounds?.(pinned) ?? board.tagBounds(pinned) : null;
    if (b && !((full || narrow) && zoomed && zi)) setZoom(zi, (b[0] + b[2]) / 2 / W, (b[1] + b[3]) / 2 / H);
  };
  let night = false;
  btnNight.onclick = () => { night = !night; cp.classList.toggle('cp-is-night', night); btnNight.setAttribute('aria-pressed', String(night)); btnNight.textContent = night ? 'DAY' : 'NIGHT'; o.board()?.setNight(night); o.onNight(night); };

  /* ---------- telefon: karty pod oknem z planszą ---------- */
  const cardSel = o.cardSel ?? '.cp-pc:not([hidden])';
  /** Przewija kartę miejsca tuż pod okno i od razu kieruje na nie widok (po drodze inne karty nie przejmują okna). */
  let lockTag = 0, lockUntil = 0;
  function scrollToCard(tag: number, smooth = true) {
    const el = info.querySelector<HTMLElement>(`.cp-pc[data-tag="${tag}"]:not([hidden])`);
    if (!el) return;
    lockTag = tag; lockUntil = performance.now() + 1500;
    const top = cp.scrollTop + el.getBoundingClientRect().top - cp.getBoundingClientRect().top - parseFloat(getComputedStyle(cp).paddingTop) - wrap.offsetHeight - 10;
    cp.scrollTo({ top: Math.max(0, top), behavior: smooth ? 'smooth' : 'auto' });
    if (o.pinned() !== tag) { o.pin(tag); zoomTo(tag); }
  }
  /** Przewijanie: okno pokazuje miejsce z pierwszej karty pod nim; zanim okno się przyklei (i za ostatnią kartą), całe miasto. */
  function onCardsScroll() {
    if (!o.board()) return;
    // okno przykleja się pod górnym odstępem .cp (obszar przyklejania nie obejmuje paddingu)
    const wr = wrap.getBoundingClientRect(), stuck = wr.top <= cp.getBoundingClientRect().top + parseFloat(getComputedStyle(cp).paddingTop) + 1;
    const el = stuck ? [...info.querySelectorAll<HTMLElement>(cardSel)].find((c) => c.getBoundingClientRect().bottom > wr.bottom + 48) : undefined;
    const tag = el ? +(el.dataset.tag ?? 0) : 0;
    if ((performance.now() < lockUntil && tag !== lockTag) || tag === o.pinned()) return;
    o.pin(tag); zoomTo(tag);
  }
  const onScrollEnd = () => { lockUntil = 0; };
  if (cards) {
    cp.addEventListener('scroll', onCardsScroll, { passive: true });
    // koniec płynnego przewijania zdejmuje blokadę wcześniej (przeglądarki bez scrollend czekają do jej końca)
    cp.addEventListener('scrollend', onScrollEnd);
  }

  return {
    setZoom, zoomTo, fitLevels, refit, setSize,
    /** Po zbudowaniu planszy: skale i widok startowy. */
    start() { if (full) { fitLevels(); setZoom(0); } else { baseLevels(); lastW = stage.clientWidth; setZoom(0); } },
    /** Nowa plansza (inne miasto): bez przybliżonego miejsca. */
    reset() { zoomed = 0; },
    get narrow() { return narrow; },
    get night() { return night; },
    /** Czy ostatni gest był przeciąganiem albo dwoma palcami (wtedy kliknięcie nie wskazuje miejsca). */
    get moved() { return moved; },
    scrollToCard,
    destroy() { ro.disconnect(); window.removeEventListener('keydown', onKey); cancelAnimationFrame(zanim); cancelAnimationFrame(coast); cancelAnimationFrame(wheelRaf); window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp); },
  };
}
export type BoardView = ReturnType<typeof createBoardView>;
