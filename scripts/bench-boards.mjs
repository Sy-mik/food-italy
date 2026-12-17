// Pomiar kosztu klatki plansz voxelowych: 100 klatek seriami na fałszywym zegarze (niezależnie od tempa rAF), ms na klatkę.
// Porównanie dwóch wersji: uruchom dwa serwery deweloperskie (np. stara wersja w worktree na innym porcie) i podaj ich adresy:
//   node scripts/bench-boards.mjs http://localhost:5173/ [http://localhost:5198/]
// Na zajętej maszynie (inne sesje, kompilacje) liczby skaczą nawet 2×: mierzyć, gdy nic innego nie liczy, i powtarzać.
import { chromium } from 'playwright-core';

const servers = process.argv.slice(2);
if (!servers.length) { console.error('podaj adres serwera, np. http://localhost:5173/'); process.exit(1); }
const cases = [
  ['milano', '#explainer/capitals/milano'],
  // sam adres miasta (#explainer/capitals/napoli) otwiera od B-131 fokus regionu na mapie kraju, a od B-137 adres z miejscem
  // fokus z dużą kartą miejsca; bez mapy z papieru na mapie kraju (?seamless=off) ten adres dalej otwiera planszę
  ['napoli', '?seamless=off#explainer/capitals/napoli/vesuvio'],
  ['sycylia', '?region#explainer/capitals/palermo'],
  ['mondello-monti', '?demo=areas&board=mondello-monti#explainer/areas/mondello-capo-gallo'],
];
const browser = await chromium.launch({ channel: 'chrome' });
for (const [name, path] of cases) for (const rep of [1, 2]) for (const B of servers) {
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  await page.addInitScript(() => {
    const realNow = performance.now.bind(performance); window.__realNow = realNow;
    let clock = realNow(), id = 0; const q = new Map();
    performance.now = () => clock;
    window.requestAnimationFrame = (cb) => { q.set(++id, cb); return id; };
    window.cancelAnimationFrame = (i) => q.delete(i);
    window.__step = (n, dt) => { for (let s = 0; s < n; s++) { clock += dt; const cbs = [...q.values()]; q.clear(); for (const cb of cbs) cb(clock); } };
  });
  await page.goto(B + path, { waitUntil: 'networkidle' });
  // makiety regionu wczytują się asynchronicznie: zegar idzie małymi krokami, aż wszystko stanie
  for (let i = 0; i < 15; i++) { await page.evaluate(() => window.__step(5, 16.7)); await page.waitForTimeout(250); }
  await page.evaluate(() => window.__step(100, 70));
  // krok 70 ms: każda klatka się rysuje (dłużej niż takt 15 fps gotowej planszy)
  const ms = await page.evaluate(() => { const a = window.__realNow(); window.__step(100, 70); return (window.__realNow() - a) / 100; });
  const size = await page.evaluate(() => { const c = [...document.querySelectorAll('canvas')].sort((a, b) => b.width * b.height - a.width * a.height)[0]; return `${c.width}x${c.height}`; });
  console.log(`${name.padEnd(15)} ${String(rep)} ${B.padEnd(24)} ${size.padEnd(10)} ${ms.toFixed(2)} ms/klatkę`);
  await page.close();
}
await browser.close();
