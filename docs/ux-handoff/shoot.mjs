// Zrzuty ekranu wersji produkcyjnej do przeglądu UX: node docs/ux-handoff/shoot.mjs (wymaga Chrome).
import { chromium } from 'playwright-core';
import { fileURLToPath } from 'node:url';
const OUT=fileURLToPath(new globalThis.URL('./screens', import.meta.url));
const URL='https://sy-mik.github.io/food-italy/';
const b = await chromium.launch({ channel: 'chrome' });
const log=[];
async function ctx(mobile){
  const c = await b.newContext(mobile ? { viewport:{width:390,height:844}, deviceScaleFactor:2, isMobile:true, hasTouch:true } : { viewport:{width:1440,height:900} });
  const p = await c.newPage(); p.on('pageerror', e=>log.push('ERR '+e.message)); return p;
}
async function go(p, hash=''){ await p.goto('about:blank'); await p.goto(URL+hash, { waitUntil:'networkidle' }); await p.waitForTimeout(1800); }
async function shot(p, name){ await p.screenshot({ path:`${OUT}/${name}.png` }); log.push('ok '+name); }
async function step(name, fn){ try{ await fn(); } catch(e){ log.push('FAIL '+name+': '+e.message.split('\n')[0]); } }
async function scrollPanel(p, px){ await p.evaluate(px=>{ const el=document.getElementById('panel'); el.scrollTop=px; }, px); await p.waitForTimeout(500); }

// ---------- DESKTOP ----------
let p = await ctx(false);
await step('d01', async()=>{ await go(p); await shot(p,'d01-start-list-view'); });
await step('d02', async()=>{ await go(p); await p.locator('[data-view=map]:visible').first().click(); await p.waitForTimeout(1500); await shot(p,'d02-start-map-view'); });
await step('d03', async()=>{ const box=await p.locator('#map').boundingBox(); await p.mouse.move(box.x+box.width*0.45, box.y+box.height*0.3); await p.waitForTimeout(600); await shot(p,'d03-map-hover-tooltip'); });
await step('d04', async()=>{ await p.locator('#panel :text-is("Emilia-Romagna"):visible').first().click(); await p.waitForTimeout(2200); await shot(p,'d04-region-emilia-romagna'); await scrollPanel(p,700); await shot(p,'d04b-region-panel-scrolled'); });
await step('d05', async()=>{ await go(p,'#dish/tagliatelle-al-ragu'); await shot(p,'d05-dish-card-top'); for (const [i,y] of [[1,800],[2,1600],[3,2400],[4,3200]]) { await scrollPanel(p,y); await shot(p,`d05-dish-card-scroll${i}`); } });
await step('d06', async()=>{ await go(p,'#dish/carbonara/vs/amatriciana'); await shot(p,'d06-dish-card-carbonara'); });
await step('d07', async()=>{ await go(p); await p.fill('#search-input','pesto'); await p.waitForTimeout(800); await shot(p,'d07-search-dropdown'); });
await step('d08', async()=>{ await go(p); await p.click('#filters-toggle'); await p.waitForTimeout(600); await shot(p,'d08-filters-open'); });
await step('d10', async()=>{ await go(p); await p.locator('#quicklinks summary:visible').filter({hasText:'Diagrams'}).first().click(); await p.waitForTimeout(600); await shot(p,'d10-diagrams-menu'); });
await step('d11', async()=>{ await go(p); await p.locator('#quicklinks summary:visible').filter({hasText:'200'}).first().click(); await p.waitForTimeout(600); await shot(p,'d11-8bit-menu'); });
await step('d12', async()=>{ await go(p); await p.locator('#quicklinks summary.coin-link').first().click(); await p.waitForTimeout(800); await shot(p,'d12-coins-button'); });
// napoli bez mapy z papieru na mapie kraju (?seamless=off): sam adres miasta otwiera od B-131 fokus regionu, a od B-137
// adres z miejscem fokus z dużą kartą miejsca, więc planszę daje tylko ten tryb
for (const [n,h] of [['passport','#explainer/passport'],['seasons','#explainer/seasons'],['roman-pasta','#explainer/roman-pasta'],['families','#explainer/families'],['pasta-shapes','#explainer/pasta-shapes'],['aging','#explainer/aging'],['borders','#explainer/borders'],['capitals-milano','#explainer/capitals/milano'],['capitals-napoli','?seamless=off#explainer/capitals/napoli/vesuvio'],['strange-pizzas','#explainer/strange-pizzas']]) {
  await step('x-'+n, async()=>{ await go(p,h); await p.waitForTimeout(1500); await shot(p,'d20-explainer-'+n); });
}
await p.context().close();

// ---------- MOBILE ----------
p = await ctx(true);
await step('m01', async()=>{ await go(p); await shot(p,'m01-start'); });
await step('m02', async()=>{ await go(p); await p.locator('[data-view=map]:visible').first().click(); await p.waitForTimeout(1500); await shot(p,'m02-map-sheet-collapsed'); });
await step('m03', async()=>{ await p.locator('#sheet-handle').click({force:true}); await p.waitForTimeout(800); await shot(p,'m03-sheet-half'); await p.locator('#sheet-handle').click({force:true}); await p.waitForTimeout(800); await shot(p,'m04-sheet-full'); });
await step('m04b', async()=>{ await go(p); await p.locator('[data-view=map]:visible').first().click(); await p.waitForTimeout(1200); await p.locator('#sheet-handle').click({force:true}); await p.waitForTimeout(700); await p.locator('#panel :text-is("Sicily"):visible').first().click(); await p.waitForTimeout(2000); await shot(p,'m04b-region-sicily'); });
await step('m05', async()=>{ await go(p,'#dish/pesto-genovese'); await shot(p,'m05-dish-card'); await p.locator('#sheet-handle').click({force:true}); await p.waitForTimeout(800); await shot(p,'m05b-dish-card-next'); });
await step('m06', async()=>{ await go(p); await p.click('#filters-toggle'); await p.waitForTimeout(600); await shot(p,'m06-filters'); });
await step('m07', async()=>{ await go(p); await p.fill('#search-input','cacio'); await p.waitForTimeout(800); await shot(p,'m07-search'); });
await step('m08', async()=>{ await go(p,'#explainer/capitals/milano'); await p.waitForTimeout(1500); await shot(p,'m08-capitals-milano'); });
await step('m09', async()=>{ await go(p,'#explainer/seasons'); await shot(p,'m09-seasons'); });
await step('m10', async()=>{ await go(p,'#explainer/passport'); await shot(p,'m10-passport'); });
await p.context().close();
await b.close();
console.log(log.join('\n'));
