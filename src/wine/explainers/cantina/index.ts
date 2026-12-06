// Plansza „Inside a cantina” (PLAN-WINA krok 10): przekrój ogólnej winiarni (bez producentów) z sześcioma stanowiskami,
// trzy ścieżki (czerwone, białe, rosé), suwak długości maceracji, naczynia i wykres minimalnego dojrzewania win z mapy.
// Scena powstaje raz: zmiana ścieżki przesuwa stanowiska, suwak zmienia tylko kolor płynu i podpisy (karta kroku zostaje).
import './cantina.css';
import type { MountBoard } from '../types';
import { regionName } from '../../../strings';
import { wines } from '../../data';
import { AGEING, MACERATION, PATHS, SRC, VESSELS, type Path, type Station } from './data';
import { SLOT, STATIONS, VESSEL_ICONS, sceneSvg } from './draw';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const byId = (id: string) => wines.find((w) => w.id === id);
const MAX_DAYS = 40; // pasek zakresów: każdy zakres sięga pół dnia w obie strony, więc 21 i 22 dni się stykają, a luki 2 i 6 dni zostają
/** Co ile miesięcy stoi kreska na osi wykresu dojrzewania. */
const AXIS_STEP = 12;

/** Kolor płynu w kadzi: od jasnego soku do czerwieni, zależnie od ścieżki i dni maceracji. */
function liquid(path: Path, days: number) {
  if (path === 'white') return '#e8d77a';
  const t = path === 'rose' ? 0.18 : Math.min(1, 0.25 + days / 14);
  return `color-mix(in srgb, #5e0f24 ${Math.round(t * 100)}%, #f1b8a8)`;
}
const bandOf = (days: number) => MACERATION.findIndex((x) => days >= x.from && days <= x.to);
const daysText = (days: number) => (days < 1 ? 'less than a day' : `${days} day${days > 1 ? 's' : ''}`);

export const mount: MountBoard = (root, close, ctx) => {
  const from = ctx.drinkId ? byId(ctx.drinkId) : undefined;
  let path: Path = from?.style === 'white' ? 'white' : from?.style === 'rosato' ? 'rose' : 'red';
  let days = path === 'rose' ? 0 : 8;
  let active: Station = from && AGEING.some((a) => a.id === from.id) ? 'cellar' : 'tank';
  const rows = AGEING.filter((a) => byId(a.id));
  const maxT = Math.ceil(Math.max(...rows.map((a) => a.total)) / AXIS_STEP) * AXIS_STEP;
  const ticks = Array.from({ length: maxT / AXIS_STEP + 1 }, (_, i) => i * AXIS_STEP);

  root.innerHTML = `<div class="ct">
    <header class="xp-bar ct-head"><p class="xp-kicker">Drinks</p><h1 class="xp-h1">Inside a cantina</h1>
      <p class="ct-lead">How grapes become wine in a typical winery. Pick red, white or rosé, then tap a station.${from ? ` Showing the path for <b>${esc(from.name.it)}</b>.` : ''}</p>
      <button type="button" class="xp-x" aria-label="Close">✕<span> Close</span></button></header>
    <div class="ct-pathbar"><div class="ct-wrap">
      <div class="ct-paths" role="group" aria-label="Kind of wine">${(Object.keys(PATHS) as Path[]).map((p) => `<button type="button" data-path="${p}" class="ct-p-${p}"><i></i>${PATHS[p].label}</button>`).join('')}</div>
      <p class="ct-plead" aria-live="polite"></p></div></div>
    <div class="ct-main">
      <section class="ct-fig" aria-label="The winery, station by station">
        <div class="ct-scene">${sceneSvg()}</div>
        <ol class="ct-steps"></ol>
        <div class="ct-mac">
          <label for="ct-days">Skins in the juice: <b class="ct-dval"></b></label>
          <div class="ct-slider">
            <div class="ct-track"><div class="ct-bands">${MACERATION.map((m, i) => { const lo = Math.max(0, m.from - 0.5), hi = Math.min(MAX_DAYS, m.to + 0.5); return `<i data-band="${i}" style="left:${(lo / MAX_DAYS) * 100}%;width:${((hi - lo) / MAX_DAYS) * 100}%;background:${liquid('red', (m.from + m.to) / 2)}"></i>`; }).join('')}</div>
              <input id="ct-days" type="range" min="0" max="${MAX_DAYS}" step="1"></div>
            <div class="ct-ticks" aria-hidden="true">${[0, 10, 20, 30, 40].map((d) => `<span style="left:${(d / MAX_DAYS) * 100}%">${d}${d === MAX_DAYS ? ' days' : ''}</span>`).join('')}</div>
          </div>
          <ul class="ct-ranges">${MACERATION.map((m, i) => { const [range, ...rest] = m.label.split(': '); return `<li data-band="${i}" style="--c:${liquid('red', (m.from + m.to) / 2)}"><b>${esc(range)}</b>${rest.length ? `<span>${esc(rest.join(': '))}</span>` : ''}</li>`; }).join('')}</ul>
        </div>
      </section>
      <aside class="ct-card" aria-live="polite"></aside>
    </div>
    <section class="ct-more">
      <div class="ct-panel"><h2 class="ct-h2">What the wine sits in</h2>
        <ul class="ct-vessels">${VESSELS.map((v) => `<li>${VESSEL_ICONS[v.name] ?? ''}<div><b>${esc(v.name)}</b><p>${esc(v.text)}</p></div></li>`).join('')}</ul></div>
      <div class="ct-panel"><h2 class="ct-h2">Minimum ageing before sale</h2>
        <p class="ct-note">Months: <span class="ct-key wood"></span> in wood <span class="ct-key rest"></span> the rest (other vessels, bottle). Minimums from each wine’s production rules, as quoted on its card.</p>
        <div class="ct-chart" style="--step:${(AXIS_STEP / maxT) * 100}%">
          <div class="ct-axis" aria-hidden="true"><span></span><span class="ct-axis-t">${ticks.map((t) => `<i style="left:${(t / maxT) * 100}%">${t}</i>`).join('')}</span><span></span></div>
          <ol class="ct-age">${rows.map((a) => { const w = byId(a.id)!; return `<li class="${a.id === from?.id ? 'is-focus' : ''}"><button type="button" data-drink="${a.id}"><strong>${esc(w.name.it)}</strong> <small>${esc(regionName(w.region))}</small></button>
            <span class="ct-grid"><span class="ct-bar" style="--t:${(a.total / maxT) * 100}%;--w:${(a.wood / a.total) * 100}%"><i></i></span></span><em>${a.total} mo · ${a.wood} in wood</em></li>`; }).join('')}</ol>
        </div></div>
      <p class="ct-src">Sources: <a href="${SRC.vinif}" target="_blank" rel="noopener">it.wikipedia: Vinificazione</a> · <a href="${SRC.vino}" target="_blank" rel="noopener">it.wikipedia: Vino</a> (rosé) · each wine’s own sources for ageing.</p>
    </section></div>`;

  const box = root.querySelector<HTMLElement>('.ct')!;
  const svg = root.querySelector<SVGSVGElement>('.ct-svg')!;
  const stepsEl = root.querySelector<HTMLElement>('.ct-steps')!;
  const card = root.querySelector<HTMLElement>('.ct-card')!;
  const range = root.querySelector<HTMLInputElement>('#ct-days')!;
  const stationEl = new Map([...svg.querySelectorAll<SVGGElement>('[data-st]')].map((g) => [g.dataset.st as Station, g]));

  function pick(st: Station) { active = st; renderStep(); }

  /** Suwak: tylko kolor płynu, liczba dni i podświetlony zakres. Karta kroku (aria-live) zostaje nietknięta. */
  function renderLiquid() {
    svg.style.setProperty('--ct-liquid', liquid(path, days));
    const band = path === 'white' ? -1 : bandOf(days);
    range.value = String(days);
    range.setAttribute('aria-valuetext', `${daysText(days)}. ${band >= 0 ? MACERATION[band].label : 'Between the usual ranges'}`);
    root.querySelector('.ct-dval')!.textContent = daysText(days);
    root.querySelectorAll<HTMLElement>('[data-band]').forEach((el) => el.classList.toggle('is-on', Number(el.dataset.band) === band));
  }

  function renderStep() {
    const P = PATHS[path];
    const i = P.steps.findIndex((s) => s.station === active), s = P.steps[i];
    stationEl.forEach((g, id) => g.classList.toggle('is-on', id === active));
    stepsEl.querySelectorAll<HTMLButtonElement>('[data-st]').forEach((b) => (b.dataset.st === active ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')));
    card.innerHTML = `<p class="ct-kick">${esc(P.label)} wine · step ${i + 1} of ${P.steps.length}</p><h2 class="ct-title">${esc(s.title)}</h2>
      <div class="ct-text">${s.text.length ? s.text.map((t) => `<p>${esc(t)}</p>`).join('') : `<p class="ct-muted">Nothing special for ${esc(P.label.toLowerCase())} wine here.</p>`}</div>
      <div class="ct-nav"><button type="button" class="ct-btn" data-step="-1" ${i ? '' : 'disabled'}>← Back</button><button type="button" class="ct-btn ct-primary" data-step="1" ${i < P.steps.length - 1 ? '' : 'disabled'}>Next →</button></div>`;
  }

  /** Zmiana ścieżki: kolejność stanowisk (u białego prasa stoi przed kadzią), podpisy pod rysunkiem, suwak. */
  function renderPath() {
    const P = PATHS[path];
    if (!P.steps.some((s) => s.station === active)) active = 'tank';
    box.dataset.path = path;
    // moszcz pod zgniatarką jest jeszcze jasny: kolor przychodzi dopiero ze skórek w kadzi
    svg.style.setProperty('--ct-must', liquid(path === 'white' ? 'white' : 'red', 0));
    root.querySelectorAll<HTMLButtonElement>('[data-path]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.path === path)));
    root.querySelector('.ct-plead')!.textContent = P.lead;
    P.steps.forEach((s, k) => { stationEl.get(s.station)!.style.transform = `translate(${k * SLOT}px, 0)`; });
    stepsEl.innerHTML = P.steps.map((s, k) => `<li><button type="button" data-st="${s.station}"><b>${k + 1}</b><span>${esc(STATIONS.find((x) => x.id === s.station)!.label)}</span></button></li>`).join('');
    renderLiquid();
    renderStep();
  }

  stationEl.forEach((g, id) => g.addEventListener('click', () => pick(id)));
  stepsEl.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-st]'); if (b) pick(b.dataset.st as Station); });
  card.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-step]');
    if (!b) return;
    const P = PATHS[path], dir = Number(b.dataset.step), next = P.steps[P.steps.findIndex((s) => s.station === active) + dir];
    if (!next) return;
    pick(next.station);
    // karta jest przerysowana: fokus wraca na ten sam przycisk, a gdy już nieczynny, na sąsiedni
    const again = card.querySelector<HTMLButtonElement>(`[data-step="${dir}"]`);
    (again?.disabled ? card.querySelector<HTMLButtonElement>(`[data-step="${-dir}"]`) : again)?.focus();
  });
  root.querySelectorAll<HTMLButtonElement>('[data-path]').forEach((b) => (b.onclick = () => {
    path = b.dataset.path as Path;
    // rosé: mniej niż doba; czerwone po rosé wraca do typowych 8 dni (nazwany zakres, nie luka między zakresami)
    if (path === 'rose') days = 0; else if (path === 'red' && bandOf(days) < 1) days = 8;
    renderPath();
  }));
  range.addEventListener('input', () => { days = +range.value; renderLiquid(); });
  root.querySelectorAll<HTMLButtonElement>('.ct-age [data-drink]').forEach((b) => (b.onclick = () => ctx.openDrink?.(b.dataset.drink!)));
  root.querySelector<HTMLButtonElement>('.xp-x')!.onclick = close;
  renderPath();
  return () => {};
};
