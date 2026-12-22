// Telefon: przy przybliżaniu ikony miejsc nie przeskakują na drugą stronę punktu (src/map/place-icons.ts). Mapa kraju: kółko
// małymi krokami; plansza: szerokość płótna rośnie o 3,1% (układ liczy się co 3%). Skok to zmiana położenia ikony względem jej punktu o ponad 20 px
// w jednym kroku (mniej: karteczka jedzie wzdłuż krawędzi ekranu); ?noanim wyłącza płynne przejście, więc widać skoki samego układu. Na koniec: z ruchem przejście jest płynne.
// Adres serwera z gotową stroną: node scripts/check-icon-jumps.mjs http://localhost:4173 [map|board]
import { chromium } from 'playwright-core';
const [, , base = 'http://localhost:4173', part] = process.argv;
/** najwięcej skoków w jednym przebiegu; przed zmianą było do 9 na mapie i ponad 20 na planszy */
const MAX = { map: 2, board: 0 };
const browser = await chromium.launch({ channel: 'chrome' });
let bad = 0;
const report = (name, ok, text) => { if (!ok) bad++; console.log(name, ok ? 'ok' : 'FAIL', text); };
const open = async (path, ready) => {
  const p = await (await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })).newPage();
  await p.addInitScript(() => {
    window.offsets = (els) => els.map((e) => { const m = e.querySelector('.pi-icon').getAttribute('transform')?.match(/translate\((\S+) (\S+)\)/); return m && e.style.display !== 'none' ? [+m[1], +m[2]] : null; });
    window.jumps = (els, a, b) => els.flatMap((e, i) => { const d = a[i] && b[i] ? Math.hypot(a[i][0] - b[i][0], a[i][1] - b[i][1]) : 0; return d > 20 ? [`${e.querySelector('text').textContent} ${Math.round(d)}px`] : []; });
    window.frame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r)));
    // rysunek mapy pod ikonami nie ma tu znaczenia, a bez karty graficznej jedna klatka z nim trwa nawet pół sekundy
    window.iconsOnly = (els) => document.querySelectorAll('#map, svg.fm-map, .fm-paper').forEach((e) => { if (!e.contains(els[0])) e.style.display = 'none'; });
    window.boardIcons = () => [...document.querySelectorAll('.place-icons .pi-place')].filter((e) => !e.closest('#map'));
  });
  await p.goto(base + path);
  await p.waitForFunction(ready, null, { timeout: 25000 });
  await p.waitForTimeout(1000);
  return p;
};
const onMap = async (city) => {
  const p = await open('/?noanim', () => document.querySelector('#map .capital'));
  const zoom = (to, dy) => p.evaluate(async ([city, to, dy]) => {
    const svg = document.querySelector('#map'), k = () => +(svg.querySelector('g.viewport').getAttribute('transform')?.match(/scale\(([\d.]+)/)?.[1] ?? 1);
    const cap = [...svg.querySelectorAll('.capital')].find((c) => c.textContent.includes(city)), out = [];
    for (let i = 0; i < 400 && k() < to; i++) {
      const els = [...svg.querySelectorAll('.pi-place')].filter((e) => e.closest('.place-icons').style.display !== 'none'), a = offsets(els), m = cap.getScreenCTM();
      svg.dispatchEvent(new WheelEvent('wheel', { deltaY: dy, clientX: m.e, clientY: m.f, bubbles: true, cancelable: true }));
      await frame();
      out.push(...jumps(els, a, offsets(els)).map((t) => `x${k().toFixed(1)} ${t}`));
    }
    return { k: k(), out };
  }, [city, to, dy]);
  await zoom(2.6, -60); await p.waitForTimeout(2000);
  const { k, out } = await zoom(12, -14);
  report(`map ${city}`, k >= 12 && out.length <= MAX.map, `x${k.toFixed(1)}, jumps ${out.length}: ${out.join(', ')}`);
};
const boardReady = () => boardIcons().some((e) => e.checkVisibility());
const onBoard = async (city) => {
  const p = await open(`/?noanim#explainer/capitals/${city}`, boardReady);
  const out = await p.evaluate(async () => {
    const els = boardIcons(), cv = [...document.querySelectorAll('.cp-stage canvas')].find((c) => c.offsetWidth), w = cv.offsetWidth, out = [];
    iconsOnly(els);
    const stage = document.querySelector('.cp-stage');
    cv.style.maxWidth = 'none';
    for (let z = 1.031; z < 3; z *= 1.031) { const a = offsets(els); cv.style.width = `${w * z}px`; stage.scrollLeft = (cv.clientWidth - stage.clientWidth) / 2; await frame(); out.push(...jumps(els, a, offsets(els)).map((t) => `x${z.toFixed(2)} ${t}`)); }
    return out;
  });
  report(`board ${city}`, out.length <= MAX.board, `jumps ${out.length}: ${out.join(', ')}`);
};
/** na zajętym komputerze część przejść mieści się w jednej klatce, więc wystarczy jedno z klatką pośrednią */
const glides = async () => {
  const p = await open('/#explainer/capitals/napoli', boardReady);
  const r = await p.evaluate(async () => {
    const els = boardIcons(), cv = [...document.querySelectorAll('.cp-stage canvas')].find((c) => c.offsetWidth), a = offsets(els), seen = [];
    iconsOnly(els); await frame(); await frame();
    cv.style.maxWidth = 'none'; cv.style.width = `${cv.offsetWidth * 2}px`;
    for (const t0 = performance.now(); performance.now() - t0 < 1500 || seen.length < 20;) { await frame(); seen.push(offsets(els)); }
    const end = seen.at(-1), far = els.map((_, i) => i).filter((i) => Math.hypot(end[i][0] - a[i][0], end[i][1] - a[i][1]) > 12);
    const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1;
    return { calm: document.documentElement.classList.contains('calm'), frames: seen.length, moved: far.length, smooth: far.filter((i) => seen.some((s) => !near(s[i], a[i]) && !near(s[i], end[i]))).length };
  });
  report('glide', r.smooth > 0, JSON.stringify(r));
};
const run = (name, f) => f().catch((e) => report(name, false, e.message.split('\n')[0]));
if (part !== 'board') await Promise.all(['Napoli', 'Firenze', 'Bologna', 'Palermo'].map((c) => run(`map ${c}`, () => onMap(c))));
if (part !== 'map') {
  await run('glide', glides); // osobno: plansze liczone obok wydłużają klatki albo wyłączają ruch (motion-off.ts)
  await Promise.all(['napoli', 'firenze'].map((c) => run(`board ${c}`, () => onBoard(c))));
}
await browser.close();
console.log(bad ? `FAIL (${bad})` : 'OK'); process.exit(bad ? 1 : 0);
