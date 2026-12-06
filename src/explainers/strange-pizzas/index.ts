// „Strange pizzas”: plansza dodatkowa, darmowa jak każda inna.
// Prototyp: prototypes/strange-pizza-menu.html. Wszystko pod .sp, żeby nie mieszać się ze stylami mapy.
// Link do pizzy: #explainer/strange-pizzas/<id pizzy> (ctx.dishId niesie id pizzy).
import './pizzas.css';
import type { MountExplainer } from '../index';
import { BADGE, PIZZAS, SRC, TAGNAMES, type Pizza, type Tag } from './data';
import { CHEF, TOURIST, drawPizza, sprite } from './draw';

const LAYOUT = `
<div class="sp">
  <header class="sp-head xp-bar">
    <div><p class="sp-kicker xp-kicker">Strange pizzas · bonus board</p>
      <h1 class="xp-h1">The Strange Pizza Menu <em>(strange to you, normal to Italy)</em></h1>
      <p class="sp-lede">Eleven pizzas that make visitors stop and stare, and that Italians order without a second thought. No pineapple. The joke is on the tourist's expectations, never on the pizza: every one of these is on real menus, and each claim below says whether it has a source.</p></div>
    <button type="button" class="sp-close xp-x" data-close aria-label="Close">✕<span> Close</span></button>
  </header>
  <div class="sp-wrap">
    <nav class="sp-menu" aria-label="Pizza menu"><div class="sp-menu-inner">
      <div class="sp-menu-head"><div class="sp-est">Pizzeria</div><h2>del Turista Confuso</h2><div class="sp-rule">✦ menù ✦</div></div>
      <div class="sp-chips" role="group" aria-label="Filter">
        <button type="button" data-f="all" aria-pressed="true">All</button>
        ${(Object.keys(TAGNAMES) as Tag[]).map((t) => `<button type="button" data-f="${t}" aria-pressed="false">${TAGNAMES[t]}</button>`).join('')}
      </div>
      <ul class="sp-items"></ul>
      <div class="sp-shock-lbl">▪▪▪ = tourist shock (our joke, not data)</div>
      <div class="sp-menu-foot"><span>↑ ↓ to browse</span><button type="button" class="sp-btn sp-primary" data-surprise>Waiter, surprise me</button></div>
    </div></nav>
    <section class="sp-detail" aria-live="polite">
      <div class="sp-top">
        <div class="sp-plate"><svg class="sp-pizza" viewBox="0 0 360 360" role="img"></svg><button type="button" class="sp-btn sp-flip" hidden></button></div>
        <div>
          <h2 class="sp-name"></h2><div class="sp-it"></div><div class="sp-tags"></div>
          <p class="sp-blurb"></p>
          <div class="sp-meters">
            <div class="sp-meter sp-m-shock"><b>TOURIST SHOCK</b><div class="sp-bar"></div></div>
            <div class="sp-meter sp-m-shrug"><b>ITALIAN SHRUG</b><div class="sp-bar"></div></div>
            <p class="sp-meter-note">Both meters are editorial jokes, not measurements. "Italian shrug" is how little anyone in Italy would blink.</p>
          </div>
        </div>
      </div>
      <div class="sp-stage" aria-hidden="true">
        <div class="sp-sun"></div>
        <svg class="sp-tower" viewBox="0 0 10 24" preserveAspectRatio="none"><rect x="1" y="0" width="8" height="24" fill="#fff"/><rect x="0" y="4" width="10" height="1" fill="#fff"/><rect x="0" y="10" width="10" height="1" fill="#fff"/><rect x="0" y="16" width="10" height="1" fill="#fff"/></svg>
        <div class="sp-floor"></div>
        <div class="sp-bubble sp-t"></div><div class="sp-bubble sp-c"></div>
        <div class="sp-actor sp-tourist"></div><div class="sp-actor sp-chef"></div>
      </div>
      <div class="sp-where"><h3>Where you'll find it</h3><div class="sp-row"><span class="sp-badge"></span><p></p></div></div>
      <div class="sp-facts"><h3>What we can actually say</h3><ul></ul></div>
    </section>
  </div>
  <section class="sp-method">
    <h2>How this was checked</h2>
    <div class="sp-legend">
      <span><span class="sp-badge src">Sourced</span> linked article says it</span>
      <span><span class="sp-badge gen">General knowledge</span> widely known, no source checked here</span>
      <span><span class="sp-badge told">Told</span> popular story, unverified</span>
      <span><span class="sp-badge unk">Not established</span> we couldn't find out</span>
    </div>
    <ul>
      <li>The only hard popularity data found is Deliveroo's 2023 Italian delivery ranking, as reported by Sky TG24: Margherita, Diavola, Capricciosa, Marinara, Margherita with buffalo mozzarella, Napoli, <strong>würstel e patatine</strong>, Quattro formaggi, salsiccia, ortolana. Tonno e cipolla and kebab aren't in that top ten.</li>
      <li>Regional spread is the weakest part. Where a pizza is tied to a city (friarielli and pizza fritta in Naples, potatoes in Roman pizza al taglio) that's general knowledge, not a checked source. For kebab, Bismarck and pear-and-gorgonzola we couldn't establish where they're most common.</li>
      <li>Shock and shrug meters, speech bubbles and the pizzeria name are jokes, and are labelled as such.</li>
    </ul>
  </section>
</div>`;

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const meter = (v: number) => '<i class="on"></i>'.repeat(v) + '<i></i>'.repeat(5 - v);

export const mount: MountExplainer = (root, close, ctx) => {
  root.innerHTML = LAYOUT;
  const $ = <T extends Element = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const list = $('.sp-items');
  let current: Pizza | null = null, showAlt = false, filter: Tag | 'all' = 'all';
  const timers = new Set<number>();
  const later = (f: () => void, ms: number) => { const t = window.setTimeout(() => { timers.delete(t); f(); }, ms); timers.add(t); };
  let shrugTimer = 0;

  $('[data-close]').addEventListener('click', close);
  list.innerHTML = PIZZAS.map((p) => `<li><button type="button" class="sp-item" data-id="${p.id}"><span class="sp-nm">${esc(p.name)}</span>
    <span class="sp-shock" title="Tourist shock ${p.shock}/5" aria-label="Tourist shock ${p.shock} of 5">${meter(p.shock)}</span><span class="sp-it2">${esc(p.it)}</span></button></li>`).join('');

  const visible = () => [...list.querySelectorAll<HTMLButtonElement>('.sp-item')].filter((b) => !b.parentElement!.hidden);
  list.addEventListener('click', (e) => { const b = (e.target as Element).closest<HTMLElement>('.sp-item'); if (b) select(b.dataset.id!); });
  list.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const vis = visible(), i = vis.findIndex((b) => b.dataset.id === current?.id);
    const n = vis[(i + (e.key === 'ArrowDown' ? 1 : -1) + vis.length) % vis.length];
    select(n.dataset.id!); n.focus();
  });
  root.querySelectorAll<HTMLButtonElement>('.sp-chips button').forEach((b) => b.addEventListener('click', () => {
    filter = b.dataset.f as Tag | 'all';
    root.querySelectorAll('.sp-chips button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    list.querySelectorAll<HTMLLIElement>('li').forEach((li) => {
      const p = PIZZAS.find((q) => q.id === (li.firstElementChild as HTMLElement).dataset.id)!;
      li.hidden = !(filter === 'all' || p.tags.includes(filter));
    });
    const vis = visible().map((x) => x.dataset.id!);
    if (!vis.includes(current?.id ?? '')) select(vis[0]);
  }));
  $('[data-surprise]').addEventListener('click', () => {
    const vis = visible().map((x) => x.dataset.id!).filter((id) => id !== current?.id);
    select(vis[Math.floor(Math.random() * vis.length)]);
  });
  $('.sp-flip').addEventListener('click', () => { showAlt = !showAlt; renderPizza(); bubbles(true); });

  function renderPizza() {
    const p = current!, svg = $<SVGSVGElement>('.sp-pizza'), f = $<HTMLButtonElement>('.sp-flip');
    svg.innerHTML = drawPizza(p, showAlt);
    svg.setAttribute('aria-label', showAlt && p.expect ? `${p.expect.label.replace('Show ', '')}: illustration` : `${p.name}: illustration`);
    if (p.expect) { f.hidden = false; f.textContent = showAlt ? p.expect.back : p.expect.label; } else f.hidden = true;
  }
  function bubbles(alt: boolean) {
    const p = current!, t = $('.sp-t'), c = $('.sp-c'), tour = $('.sp-tourist'), chef = $('.sp-chef');
    t.textContent = alt && showAlt ? (p.id === 'diavola' ? 'BELL PEPPERS?!' : 'CAPERS = ROMANA?') : p.tourist;
    c.textContent = alt && showAlt ? (p.id === 'diavola' ? 'Peperoni. As ordered.' : 'In Naples, sì.') : p.chef;
    [t, c].forEach((el) => { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); });
    tour.innerHTML = sprite(TOURIST.shock); tour.classList.remove('jump'); void tour.offsetWidth; tour.classList.add('jump');
    clearInterval(shrugTimer);
    let k = 0;
    shrugTimer = window.setInterval(() => {
      chef.innerHTML = sprite(k++ % 2 ? CHEF.a : CHEF.b);
      if (k > 6) { clearInterval(shrugTimer); chef.innerHTML = sprite(CHEF.b); later(() => { tour.innerHTML = sprite(TOURIST.calm); }, 600); }
    }, 260);
  }
  function select(id: string) {
    const p = PIZZAS.find((q) => q.id === id);
    if (!p) return;
    current = p; showAlt = false;
    list.querySelectorAll('.sp-item').forEach((b) => b.setAttribute('aria-current', String((b as HTMLElement).dataset.id === id)));
    renderPizza();
    $('.sp-name').textContent = p.name; $('.sp-it').textContent = p.it;
    $('.sp-tags').innerHTML = p.tags.map((t) => `<span class="sp-tag">${TAGNAMES[t]}</span>`).join('');
    $('.sp-blurb').textContent = p.blurb;
    $('.sp-m-shock .sp-bar').innerHTML = meter(p.shock); $('.sp-m-shrug .sp-bar').innerHTML = meter(p.shrug);
    const [bk, txt] = p.where, wb = $('.sp-where .sp-badge');
    wb.className = 'sp-badge ' + BADGE[bk][0]; wb.textContent = BADGE[bk][1]; $('.sp-where p').textContent = txt;
    $('.sp-facts ul').innerHTML = p.facts.map(([k, t, s]) => `<li><span class="sp-badge ${BADGE[k][0]}">${BADGE[k][1]}</span><span>${esc(t)}${s ? ` <a href="${SRC[s].url}" target="_blank" rel="noopener">${esc(SRC[s].label)} ↗</a>` : ''}</span></li>`).join('');
    bubbles(false);
    // adres do udostępnienia konkretnej pizzy (replaceState nie wywołuje routera mapy)
    history.replaceState(null, '', `#explainer/strange-pizzas/${p.id}`);
  }

  $('.sp-chef').innerHTML = sprite(CHEF.a); $('.sp-tourist').innerHTML = sprite(TOURIST.calm);
  select(PIZZAS.some((p) => p.id === ctx.dishId) ? ctx.dishId! : PIZZAS[0].id);
  return () => { clearInterval(shrugTimer); timers.forEach(clearTimeout); };
};
