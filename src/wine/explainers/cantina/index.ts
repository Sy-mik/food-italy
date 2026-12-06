// Plansza „Inside a cantina” (PLAN-WINA krok 10): przekrój ogólnej winiarni (bez producentów) z sześcioma stanowiskami,
// trzy ścieżki (czerwone, białe, rosé), suwak długości maceracji, naczynia i wykres minimalnego dojrzewania win z mapy.
import './cantina.css';
import type { MountBoard } from '../types';
import { regionName } from '../../../strings';
import { wines } from '../../data';
import { AGEING, MACERATION, PATHS, SRC, VESSELS, type Path, type Station } from './data';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const byId = (id: string) => wines.find((w) => w.id === id);

/** Kolor płynu w kadzi: od jasnego soku do czerwieni, zależnie od ścieżki i dni maceracji. */
function liquid(path: Path, days: number) {
  if (path === 'white') return '#e8d77a';
  const t = path === 'rose' ? 0.18 : Math.min(1, 0.25 + days / 14);
  return `color-mix(in srgb, #5e0f24 ${Math.round(t * 100)}%, #f1b8a8)`;
}

// Stanowiska w przekroju: x środka i rysunek.
const ST: { id: Station; x: number; label: string; draw: (c: string) => string }[] = [
  { id: 'grapes', x: 70, label: 'Grapes', draw: () => `<rect x="30" y="220" width="80" height="44" class="ct-wood"/>${[0, 1, 2, 3, 4].map((i) => `<circle cx="${44 + i * 13}" cy="214" r="8" class="ct-grape"/>`).join('')}${[0, 1, 2, 3].map((i) => `<circle cx="${50 + i * 13}" cy="202" r="8" class="ct-grape"/>`).join('')}` },
  { id: 'crusher', x: 200, label: 'Crusher', draw: () => `<path d="M160,150 h80 l-22,40 h-36 z" class="ct-metal"/><rect x="172" y="190" width="56" height="50" class="ct-metal"/><circle cx="200" cy="215" r="12" class="ct-line"/><rect x="178" y="240" width="44" height="24" class="ct-metal"/>` },
  { id: 'tank', x: 345, label: 'Tank', draw: (c) => `<rect x="300" y="90" width="90" height="174" rx="10" class="ct-metal"/><rect x="306" y="140" width="78" height="118" rx="6" style="fill:${c}" class="ct-liquid"/><g class="ct-cap"><rect x="306" y="132" width="78" height="16" rx="4"/></g>${[0, 1, 2].map((i) => `<circle cx="${325 + i * 18}" cy="${190 + (i % 2) * 22}" r="3" class="ct-bubble"/>`).join('')}` },
  { id: 'press', x: 490, label: 'Press', draw: () => `<rect x="455" y="170" width="70" height="78" class="ct-wood"/>${[0, 1, 2, 3, 4].map((i) => `<line x1="${463 + i * 14}" y1="170" x2="${463 + i * 14}" y2="248" class="ct-line"/>`).join('')}<path d="M490,110 v52 M462,162 h56" class="ct-line ct-thick"/><rect x="448" y="248" width="84" height="16" class="ct-wood"/>` },
  { id: 'cellar', x: 640, label: 'Cellar', draw: () => `${[[600, 228], [680, 228], [640, 168]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="38" ry="32" class="ct-wood"/><ellipse cx="${x}" cy="${y}" rx="14" ry="12" class="ct-line"/>`).join('')}` },
  { id: 'bottle', x: 780, label: 'Bottle', draw: (c) => `<path d="M770,120 h20 v40 q18,12 18,34 v66 h-56 v-66 q0,-22 18,-34 z" class="ct-glass"/><rect x="756" y="210" width="48" height="46" style="fill:${c}" class="ct-liquid"/><rect x="768" y="110" width="24" height="12" class="ct-wood"/>` },
];

function sceneSvg(path: Path, days: number, active: Station) {
  const c = liquid(path, days);
  const order = PATHS[path].steps.map((s) => s.station);
  // stanowiska stoją w kolejności ścieżki (u białego prasa przed kadzią), więc strzałki zawsze idą w prawo
  const SLOT = ST.map((s) => s.x);
  const arrows = SLOT.slice(1).map((x, i) => `<path d="M${SLOT[i] + 22},304 H${x - 22}" class="ct-arrow" marker-end="url(#ct-head)"/>`).join('');
  return `<svg class="ct-svg" viewBox="0 0 860 330" role="group" aria-label="Cross-section of a winery">
    <defs><marker id="ct-head" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" class="ct-headm"/></marker></defs>
    <path d="M10,264 H850" class="ct-floor"/><path d="M10,60 Q430,10 850,60" class="ct-vault"/>
    ${ST.map((s) => { const k = order.indexOf(s.id); return `<g class="ct-st${s.id === active ? ' is-on' : ''}${path !== 'red' && s.id === 'tank' ? ' no-cap' : ''}" data-st="${s.id}" tabindex="0" role="button" aria-label="${k + 1}. ${esc(s.label)}" transform="translate(${SLOT[k] - s.x},0)">
      <rect x="${s.x - 62}" y="80" width="124" height="190" class="ct-hit"/>${s.draw(c)}
      <text x="${s.x}" y="290" text-anchor="middle" class="ct-lbl">${k + 1}. ${esc(s.label)}</text></g>`; }).join('')}
    ${arrows}</svg>`;
}

export const mount: MountBoard = (root, close, ctx) => {
  const from = ctx.drinkId ? byId(ctx.drinkId) : undefined;
  let path: Path = from?.style === 'white' ? 'white' : from?.style === 'rosato' ? 'rose' : 'red';
  let days = path === 'rose' ? 0 : 8;
  let active: Station = from && AGEING.some((a) => a.id === from.id) ? 'cellar' : 'tank';
  const maxT = Math.max(...AGEING.map((a) => a.total));

  root.innerHTML = `<div class="ct">
    <header class="xp-bar ct-head"><div><p class="xp-kicker">Drinks</p><h1 class="xp-h1">Inside a cantina</h1>
      <p class="ct-lead">How grapes become wine in a typical winery. Pick red, white or rosé, then tap a station.${from ? ` Showing the path for <b>${esc(from.name.it)}</b>.` : ''}</p></div>
      <button type="button" class="xp-x" aria-label="Close">✕<span> Close</span></button></header>
    <div class="ct-main">
      <section class="ct-stage">
        <div class="ct-paths" role="group" aria-label="Kind of wine">${(Object.keys(PATHS) as Path[]).map((p) => `<button type="button" data-path="${p}" class="ct-p-${p}">${PATHS[p].label}</button>`).join('')}</div>
        <p class="ct-plead"></p>
        <div class="ct-scene"></div>
        <div class="ct-mac">
          <label for="ct-days">Skins in the juice: <b class="ct-dval"></b></label>
          <input id="ct-days" type="range" min="0" max="40" step="1">
          <p class="ct-mnote" aria-live="polite"></p>
        </div>
      </section>
      <aside class="ct-card" aria-live="polite"></aside>
    </div>
    <section class="ct-more">
      <div><h2 class="ct-h2">What the wine sits in</h2><ul class="ct-vessels">${VESSELS.map((v) => `<li><b>${esc(v.name)}</b> ${esc(v.text)}</li>`).join('')}</ul></div>
      <div><h2 class="ct-h2">Minimum ageing before sale</h2>
        <ol class="ct-age">${AGEING.filter((a) => byId(a.id)).map((a) => { const w = byId(a.id)!; return `<li class="${a.id === from?.id ? 'is-focus' : ''}"><button type="button" data-drink="${a.id}">${esc(w.name.it)}<small>${esc(regionName(w.region))}</small></button>
          <span class="ct-bar" style="--t:${(a.total / maxT) * 100}%;--w:${(a.wood / a.total) * 100}%" title="${a.total} months, ${a.wood} in wood"><i></i></span><em>${a.total} mo · ${a.wood} in wood</em></li>`; }).join('')}</ol>
        <p class="ct-note"><span class="ct-key wood"></span> in wood <span class="ct-key rest"></span> elsewhere (other vessels, bottle). Minimums from each wine’s production rules, as quoted on its card.</p></div>
      <p class="ct-src">Sources: <a href="${SRC.vinif}" target="_blank" rel="noopener">it.wikipedia: Vinificazione</a> · <a href="${SRC.vino}" target="_blank" rel="noopener">it.wikipedia: Vino</a> (rosé) · each wine’s own sources for ageing.</p>
    </section></div>`;

  const scene = root.querySelector<HTMLElement>('.ct-scene')!;
  const card = root.querySelector<HTMLElement>('.ct-card')!;
  const range = root.querySelector<HTMLInputElement>('#ct-days')!;
  const mac = root.querySelector<HTMLElement>('.ct-mac')!;

  function render() {
    const P = PATHS[path];
    if (!P.steps.some((s) => s.station === active)) active = 'tank';
    root.querySelectorAll<HTMLButtonElement>('[data-path]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.path === path)));
    root.querySelector('.ct-plead')!.textContent = P.lead;
    scene.innerHTML = sceneSvg(path, days, active);
    scene.querySelectorAll<SVGGElement>('[data-st]').forEach((g) => {
      const pick = () => { active = g.dataset.st as Station; render(); };
      g.addEventListener('click', pick);
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
    });
    mac.hidden = path === 'white';
    range.max = path === 'rose' ? '1' : '40';
    range.value = String(days);
    root.querySelector('.ct-dval')!.textContent = days < 1 ? 'less than a day' : `${days} day${days > 1 ? 's' : ''}`;
    const m = MACERATION.find((x) => days >= x.from && days <= x.to);
    root.querySelector('.ct-mnote')!.textContent = m ? m.label : 'Between the usual ranges';
    const i = P.steps.findIndex((s) => s.station === active), s = P.steps[i];
    card.innerHTML = `<p class="ct-kick">${esc(P.label)} wine · step ${i + 1} of ${P.steps.length}</p><h2 class="ct-title">${esc(s.title)}</h2>
      ${s.text.length ? s.text.map((t) => `<p>${esc(t)}</p>`).join('') : `<p class="ct-muted">Nothing special for ${esc(P.label.toLowerCase())} wine here.</p>`}
      <div class="ct-nav"><button type="button" data-step="-1" ${i ? '' : 'disabled'}>← Back</button><button type="button" data-step="1" ${i < P.steps.length - 1 ? '' : 'disabled'}>Next →</button></div>`;
    card.querySelectorAll<HTMLButtonElement>('[data-step]').forEach((b) => (b.onclick = () => { active = P.steps[i + Number(b.dataset.step)].station; render(); }));
  }
  root.querySelectorAll<HTMLButtonElement>('[data-path]').forEach((b) => (b.onclick = () => { path = b.dataset.path as Path; days = path === 'rose' ? 0 : Math.max(days, 6); render(); }));
  range.addEventListener('input', () => { days = +range.value; render(); });
  root.querySelectorAll<HTMLButtonElement>('.ct-age [data-drink]').forEach((b) => (b.onclick = () => ctx.openDrink?.(b.dataset.drink!)));
  root.querySelector<HTMLButtonElement>('.xp-x')!.onclick = close;
  render();
  return () => {};
};
