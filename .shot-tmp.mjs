import { chromium } from 'playwright-core';
const [,, url, out, w = '1440', h = '900', full = '1'] = process.argv;
const b = await chromium.launch({ channel: 'chrome' });
const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1 });
p.on('pageerror', (e) => console.log('PAGEERROR', e.message));
p.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE', m.text()); });
await p.goto(url, { waitUntil: 'networkidle' });
await p.evaluate(() => document.fonts.ready);
await p.waitForTimeout(600);
const acts = process.env.ACTS ? JSON.parse(process.env.ACTS) : [];
for (const a of acts) { if (a.click) await p.click(a.click); if (a.fill) await p.locator(a.fill[0]).fill(a.fill[1]); await p.waitForTimeout(350); }
if (full === '1') await p.evaluate(() => { const c = document.querySelector('.ct'); if (c) { c.style.height = 'auto'; c.style.overflow = 'visible'; const o = c.closest('.xp-overlay'); o.style.position = 'absolute'; o.style.height = 'auto'; o.style.overflow = 'visible'; o.style.inset = '0 0 auto 0'; } });
await p.screenshot({ path: out, fullPage: full === '1' });
await b.close();
