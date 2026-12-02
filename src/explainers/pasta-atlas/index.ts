// „Pasta shapes”: atlas 20 kształtów makaronu. Plansza okazów albo mapa pochodzenia, filtr sosów
// i karta kształtu: skąd pochodzi, z jakim sosem się go je i dlaczego, co jest udokumentowane, a co jest legendą.
// Treść: shapes.ts, rysunki: draw.ts. Prototyp: prototypes/pasta-shape-atlas.html.
import './atlas.css';
import { geoMercator, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import type { MountExplainer } from '../index';
import { dishes } from '../../data';
import { atlasDefs } from './draw';
import { SHAPES, SHAPE_IDS, SAUCES, FAMS, TAGS, type SauceKey, type Shape } from './shapes';
import { SHAPE_OF } from './members';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const byDish = new Map(dishes.map((d) => [d.id, d]));
const byId = new Map(SHAPES.map((s) => [s.id, s]));
const MAP_W = 520, MAP_H = 600;
const useSym = (id: string, cls = '') => `<svg viewBox="0 0 200 150" ${cls ? `class="${cls}"` : ''} aria-hidden="true"><use href="#pa-sym-${id}"/></svg>`;
const short = (s: Shape) => s.region.replace(/^Not documented\. /, '').split(',')[0];

const LAYOUT = `
<div class="pa">
  <svg width="0" height="0" class="pa-defs" aria-hidden="true"><defs></defs></svg>
  <header class="pa-head">
    <div><p class="pa-kicker"></p><h1>Why this shape, with this sauce?</h1>
      <p class="pa-lead">Twenty shapes from twenty kitchens. Hover a shape to see where it comes from; click it for the sauce it belongs with, why, and what is documented versus told.</p></div>
    <button type="button" class="pa-close" data-close>✕<span> Back</span></button>
  </header>
  <div class="pa-controls">
    <div class="pa-sauces" role="group" aria-label="Filter by sauce"><span>Pick a sauce:</span></div>
    <div class="pa-views" role="group" aria-label="View">
      <button type="button" data-view="plate" aria-pressed="true">Specimen plate</button>
      <button type="button" data-view="map" aria-pressed="false">Map of origins</button>
    </div>
  </div>
  <p class="pa-note" aria-live="polite"></p>
  <div class="pa-main">
    <section class="pa-stage">
      <div class="pa-frame pa-plate"></div>
      <div class="pa-frame pa-mapbox" hidden>
        <svg class="pa-map" viewBox="0 0 ${MAP_W} ${MAP_H}" role="group" aria-label="Map of Italy with the origin of each pasta shape"></svg>
        <p class="pa-mapnote">Pins mark the town or area the sources give. A dashed line means the origin is only a claim.</p>
      </div>
    </section>
    <aside class="pa-frame pa-panel" aria-live="polite"></aside>
  </div>
  <div class="pa-legend" aria-label="How facts are labelled">
    <span><span class="pa-tag doc">Documented</span>a dated document, register or patent</span>
    <span><span class="pa-tag rep">Reported</span>stated by a reference work, no primary source cited</span>
    <span><span class="pa-tag trad">Tradition</span>how it is done and told locally</span>
    <span><span class="pa-tag theory">Theory</span>an explanation still debated</span>
    <span><span class="pa-tag legend">Legend</span>a story, not history</span>
  </div>
  <div class="pa-tip" role="tooltip"></div>
</div>`;

export const mount: MountExplainer = (root, close, ctx) => {
  root.innerHTML = LAYOUT;
  const $ = <T extends Element>(s: string) => root.querySelector<T>(s)!;
  const home = ctx.dishId ? byDish.get(ctx.dishId) : undefined;
  const go = (hash: string) => { close(); location.hash = hash; };

  $<SVGDefsElement>('.pa-defs defs').innerHTML = atlasDefs(SHAPE_IDS);
  $<HTMLElement>('.pa-kicker').textContent = home ? `Pasta shape · ${home.name.it}` : 'Pasta shapes';
  $<HTMLElement>('.pa-close span').textContent = home ? ' Back to the dish' : ' Back to the map';
  $<HTMLElement>('.pa-close').setAttribute('aria-label', home ? 'Back to the dish' : 'Back to the map');
  $<HTMLButtonElement>('.pa-close').onclick = close;

  // ---------- plansza okazów ----------
  const no = new Map<string, number>();
  let n = 0, plate = '';
  for (const f of Object.keys(FAMS) as (keyof typeof FAMS)[]) {
    plate += `<section class="pa-family"><h2>${FAMS[f][0]}<small>${FAMS[f][1]}</small></h2><div class="pa-grid">`;
    for (const s of SHAPES.filter((x) => x.fam === f)) {
      no.set(s.id, ++n);
      plate += `<button type="button" class="pa-spec" data-shape="${s.id}" aria-pressed="false">${useSym(s.id)}<span class="pa-no">No. ${n}</span><span class="pa-nm">${esc(s.name)}</span><span class="pa-rg">${esc(short(s))}</span><span class="pa-match" aria-hidden="true">✓</span></button>`;
    }
    plate += `</div></section>`;
  }
  $<HTMLElement>('.pa-plate').innerHTML = plate;

  // ---------- mapa pochodzenia (granice z tych samych geodanych co mapa główna) ----------
  const mapSvg = $<SVGSVGElement>('.pa-map');
  let alive = true;
  let selected = (ctx.dishId && SHAPE_OF[ctx.dishId]) || 'tagliatelle';
  fetch(`${import.meta.env.BASE_URL}data/regions.topo.json`)
    .then((r) => r.json())
    .then((topo: Topology<{ regions: GeometryCollection<{ reg_istat_code: string }> }>) => {
      if (!alive) return;
      const fc = feature(topo, topo.objects.regions) as FeatureCollection<Geometry, { reg_istat_code: string }>;
      const proj = geoMercator().fitExtent([[10, 10], [MAP_W - 10, MAP_H - 10]], fc);
      const path = geoPath(proj);
      let m = `<rect width="${MAP_W}" height="${MAP_H}" class="pa-sea"/><rect width="${MAP_W}" height="${MAP_H}" fill="url(#pa-waves)"/>`;
      m += `<g transform="translate(5,6)" class="pa-landshadow">${fc.features.map((f) => `<path d="${path(f)}"/>`).join('')}</g>`;
      m += fc.features.map((f, i) => `<path class="pa-rgn pa-land-${(i % 4) + 1}" data-code="${f.properties.reg_istat_code}" d="${path(f)}"/>`).join('');
      for (const s of SHAPES) {
        const [px, py] = proj(s.pin)!.map(Math.round);
        const [sx, sy] = s.stamp;
        const dx = sx - px, dy = sy - py, dl = Math.hypot(dx, dy) || 1;
        m += `<g class="pa-stamp${s.claim ? ' claim' : ''}" data-shape="${s.id}" tabindex="0" role="button" aria-label="${esc(`${s.name}, ${s.region}`)}">
          <path class="pa-lead" d="M${px},${py}L${Math.round(sx - (dx / dl) * 22)},${Math.round(sy - (dy / dl) * 22)}"/><circle class="pa-pin" cx="${px}" cy="${py}" r="2.8"/>
          <g class="pa-face"><circle class="pa-disc" cx="${sx}" cy="${sy}" r="21"/><circle class="pa-disc2" cx="${sx}" cy="${sy}" r="18"/>
          <use href="#pa-sym-${s.id}" x="${sx - 19}" y="${sy - 14}" width="38" height="28.5" style="--pa-hatch:0"/></g>
          <text class="pa-lbl" x="${sx}" y="${sy + 33}">${esc(s.name)}</text></g>`;
      }
      mapSvg.innerHTML = m;
      applySauce();
      select(selected, false);
    })
    .catch((err) => { console.error(err); mapSvg.outerHTML = `<p class="pa-mapnote">The map could not load.</p>`; });

  // ---------- filtr sosów ----------
  const sauceBox = $<HTMLElement>('.pa-sauces');
  sauceBox.insertAdjacentHTML('beforeend', `<button type="button" class="pa-chip" data-sauce="" aria-pressed="true">All</button>` +
    (Object.keys(SAUCES) as SauceKey[]).map((k) => `<button type="button" class="pa-chip" data-sauce="${k}" aria-pressed="false">${esc(SAUCES[k].label)}</button>`).join(''));
  let sauce: SauceKey | '' = '';
  function applySauce() {
    sauceBox.querySelectorAll<HTMLButtonElement>('.pa-chip').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.sauce === sauce)));
    root.querySelectorAll('.pa-frame').forEach((f) => f.classList.toggle('pa-dimmed', !!sauce));
    root.querySelectorAll<HTMLElement | SVGElement>('[data-shape]').forEach((el) => {
      const s = byId.get(el.dataset.shape as Shape['id'])!;
      el.classList.toggle('off', !!sauce && !s.sauces.includes(sauce as SauceKey));
    });
    $<HTMLElement>('.pa-note').innerHTML = sauce ? `<b>${esc(SAUCES[sauce].label)}:</b> ${esc(SAUCES[sauce].note)} <span class="pa-logic">Kitchen logic</span>` : '';
  }
  sauceBox.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>('.pa-chip');
    if (!b) return;
    sauce = b.dataset.sauce as SauceKey | '';
    applySauce();
    select(selected, false);
  });

  // ---------- widoki ----------
  root.querySelectorAll<HTMLButtonElement>('[data-view]').forEach((b) => (b.onclick = () => {
    const map = b.dataset.view === 'map';
    $<HTMLElement>('.pa-plate').hidden = map;
    $<HTMLElement>('.pa-mapbox').hidden = !map;
    root.querySelectorAll('[data-view]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  }));

  // ---------- karta kształtu ----------
  const panel = $<HTMLElement>('.pa-panel');
  function select(id: string, scroll: boolean) {
    const s = byId.get(id as Shape['id']);
    if (!s) return;
    selected = s.id;
    root.querySelectorAll('.pa-spec').forEach((b) => b.setAttribute('aria-pressed', String((b as HTMLElement).dataset.shape === s.id)));
    root.querySelectorAll('.pa-stamp').forEach((b) => b.classList.toggle('sel', (b as SVGElement).dataset.shape === s.id));
    root.querySelectorAll('.pa-rgn').forEach((p) => p.classList.toggle('hl', s.reg.includes((p as SVGElement).dataset.code!)));
    const facts = s.facts.map(([t, yr, txt, src]) => `<li><span class="pa-tag ${t}">${TAGS[t]}</span><span>${yr ? `<b>${esc(yr)}.</b> ` : ''}${txt}${src ? ` <a href="${esc(src)}" target="_blank" rel="noopener">Source</a>` : ''}</span></li>`).join('');
    const onMap = s.canon.filter((d) => byDish.has(d));
    const canon = onMap.length
      ? `<div class="pa-canon">${onMap.map((d) => d === home?.id
        ? `<button type="button" data-close>${esc(byDish.get(d)!.name.it)} <small>(back)</small></button>`
        : `<button type="button" data-dish="${esc(d)}">${esc(byDish.get(d)!.name.it)}</button>`).join('')}</div>`
      : `<p class="pa-none">No dish with this shape on the map yet.</p>`;
    panel.innerHTML = `
      ${useSym(s.id, 'pa-big')}
      <p class="pa-fam">No. ${no.get(s.id)} · ${FAMS[s.fam][0]}</p>
      <h2>${esc(s.name)}</h2>
      <p class="pa-means">${esc(s.means)}</p>
      <dl class="pa-meta"><dt>From</dt><dd>${esc(s.region)}</dd><dt>Dough</dt><dd>${esc(s.dough)}</dd><dt>Shape</dt><dd>${esc(s.size)}</dd></dl>
      <h3>Why this sauce <span class="pa-logic">Kitchen logic</span></h3>
      <p class="pa-why">${esc(s.why)}</p>
      <h3>Classic pairings</h3>
      <ul class="pa-pairs">${s.pairs.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>
      <h3>Good with</h3>
      <ul class="pa-pairs">${s.sauces.map((k) => `<li${k === sauce ? ' class="on"' : ''}>${esc(SAUCES[k].label)}</li>`).join('')}</ul>
      <h3>What we know</h3>
      <ul class="pa-facts">${facts}</ul>
      <h3>On the map</h3>
      ${canon}`;
    panel.querySelectorAll<HTMLButtonElement>('[data-dish]').forEach((b) => (b.onclick = () => go(`#dish/${encodeURIComponent(b.dataset.dish!)}`)));
    panel.querySelectorAll<HTMLButtonElement>('[data-close]').forEach((b) => (b.onclick = close));
    if (scroll && window.innerWidth <= 1020) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  const shapeOf = (t: EventTarget | null) => (t instanceof Element ? t.closest<HTMLElement | SVGElement>('.pa-spec, .pa-stamp') : null);
  const onClick = (e: MouseEvent) => { const el = shapeOf(e.target); if (el) select(el.dataset.shape!, true); };
  const onKey = (e: KeyboardEvent) => {
    const el = shapeOf(e.target);
    if (el?.classList.contains('pa-stamp') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); select(el.dataset.shape!, true); }
  };
  root.addEventListener('click', onClick);
  root.addEventListener('keydown', onKey);

  // ---------- podpowiedź po najechaniu ----------
  const tip = $<HTMLElement>('.pa-tip');
  root.addEventListener('pointerover', (e) => {
    const el = shapeOf(e.target);
    if (!el) return;
    const s = byId.get(el.dataset.shape as Shape['id'])!;
    tip.innerHTML = `<b>${esc(s.name)}</b><span>${esc(s.region)}</span><br>Best with: ${esc(s.pairs[0])}`;
    tip.classList.add('on');
  });
  root.addEventListener('pointerout', (e) => { if (shapeOf(e.target) && !shapeOf(e.relatedTarget)) tip.classList.remove('on'); });
  root.addEventListener('pointermove', (e) => {
    if (!tip.classList.contains('on')) return;
    const x = Math.min(window.innerWidth - tip.offsetWidth - 8, e.clientX + 16);
    const y = e.clientY + 18 + tip.offsetHeight > window.innerHeight ? e.clientY - tip.offsetHeight - 12 : e.clientY + 18;
    tip.style.left = `${x}px`;
    tip.style.top = `${y}px`;
  });

  select(selected, false);
  root.querySelector<HTMLElement>(`.pa-spec[data-shape="${selected}"]`)?.focus({ preventScroll: true });
  return () => { alive = false; root.replaceChildren(); };
};
