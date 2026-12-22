// „What's in it: Roman pastas”: rozłożony diagram czterech past z jednej rodziny.
// Przełącznik dań jest drzewem rodziny, a klik w warstwę albo jej podpis otwiera szczegóły w panelu.
import './anatomy.css';
import type { MountExplainer } from '../index';
import { whereToEatHtml } from '../../panel';
import { HEAT } from '../../demo-flags';
import { DISHES, DISH_BY_ID, HEAT_BANDS, HEAT_SOURCES, ORDER, PART, PARTS, ROWS, SOURCES, pick, varies, type DishKey, type PartId } from './content';
import { buildDiagram, VIEW } from './diagram';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const node = (d: DishKey) =>
  `<button type="button" class="rp-node rp-n-${d}" data-dish="${d}"><b>${esc(DISHES[d].name)}</b><small>${esc(DISHES[d].formula)}</small></button>`;

const LAYOUT = `
<div class="rp">
  <header class="rp-head xp-bar">
    <div class="rp-title"><p class="rp-kicker xp-kicker">What's in it · Lazio</p><h1 class="xp-h1">Anatomy of the Roman pastas</h1></div>
    <button type="button" class="rp-close xp-x" data-close aria-label="Close">✕<span> Close</span></button>
    <nav class="rp-family" aria-label="Choose a pasta">
      ${node('cacio')}
      <div class="rp-edge rp-e1" aria-hidden="true"><span>→</span>+ guanciale</div>
      ${node('gricia')}
      <div class="rp-edge rp-e2" aria-hidden="true"><span>→</span>+ egg</div>
      ${node('carbonara')}
      <div class="rp-edge rp-down" aria-hidden="true">+ tomato &amp; white wine ↘</div>
      ${node('amatriciana')}
    </nav>
  </header>
  <div class="rp-main">
    <div class="rp-plate">
      <div class="rp-plate-head">
        <h2></h2>
        <span class="rp-tab"></span>
        <button type="button" class="rp-toggle" aria-pressed="false">Plate it</button>
      </div>
      <p class="rp-diff" aria-live="polite"></p>
      <div class="rp-stage"></div>
      <ol class="rp-legend"></ol>
    </div>
    <aside class="rp-panel" aria-live="polite"></aside>
  </div>
  <div class="rp-eat"></div>
  <section class="rp-compare">
    <h2>One family, four dishes</h2>
    <p>Click a row to find that part in the diagram, or a dot to jump to another dish.</p>
    <div class="rp-table-wrap"><table></table></div>
    <p class="rp-src">Simplified, original drawing. Quantities are typical home amounts, not official rules. Further reading:
      ${SOURCES.map((s) => `<a href="${s.url}" target="_blank" rel="noopener">${esc(s.label)}</a>`).join(', ')}.</p>
  </section>
  <div class="rp-tip"></div>
</div>`;

export const mount: MountExplainer = (root, close, ctx) => {
  root.innerHTML = LAYOUT;
  const $ = <T extends Element = HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const scroller = $('.rp');
  const panel = $('.rp-panel');
  const eat = $('.rp-eat');
  const tip = $('.rp-tip');
  const legend = $('.rp-legend');
  const table = $<HTMLTableElement>('.rp-compare table');
  const toggle = $<HTMLButtonElement>('.rp-toggle');
  const diffEl = $('.rp-diff');
  const nodes = [...root.querySelectorAll<HTMLButtonElement>('.rp-node')];
  const dg = buildDiagram();
  $('.rp-stage').appendChild(dg.svg);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let dish: DishKey = DISH_BY_ID[ctx.dishId ?? ''] ?? 'carbonara';
  let selected: PartId | null = null;
  let hot: PartId | null = null;
  let heat = 50;
  let plated = !calm; // start: złożone danie, które po chwili się rozkłada
  const timers = new Set<number>();
  const later = (fn: () => void, ms: number) => {
    const t = window.setTimeout(() => { timers.delete(t); fn(); }, ms);
    timers.add(t);
  };

  const hasHeat = () => HEAT && dish === 'carbonara' && selected === 'sauce';
  const present = (id: PartId, d: DishKey = dish) => PART[id].in.includes(d);
  function numbering(d: DishKey = dish) {
    const m = {} as Record<PartId, number>;
    let n = 1;
    for (const p of PARTS) if (present(p.id, d)) m[p.id] = n++;
    return m;
  }
  /** Co się zmienia między dwoma daniami: lista do wiersza pod tytułem i części do podświetlenia. */
  function diff(from: DishKey, to: DishKey) {
    const text: string[] = [];
    const parts: PartId[] = [];
    for (const p of PARTS) {
      const a = present(p.id, from);
      const b = present(p.id, to);
      const na = pick(p.name, from);
      const nb = pick(p.name, to);
      if (a && b && na === nb) continue;
      if (!a && !b) continue;
      parts.push(p.id);
      text.push(!a ? `+ ${nb}` : !b ? `− ${na}` : `${na} → ${nb}`);
    }
    return { text, parts };
  }

  function render() {
    const D = DISHES[dish];
    const nums = numbering();
    nodes.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.dish === dish)));
    $('.rp-plate-head h2').textContent = D.it;
    $('.rp-tab').textContent = `${D.tab} · ${D.formula}`;
    dg.showVariant(dish);
    if (!hasHeat()) heat = 50;
    dg.setHeat(heat);
    for (const p of PARTS) {
      const g = dg.layers[p.id];
      const c = dg.callouts[p.id];
      const has = present(p.id);
      const sel = selected === p.id;
      const [x, y, s] = dg.pos(p.id, plated);
      g.classList.toggle('rp-absent', !has);
      g.classList.toggle('rp-sel', sel);
      g.setAttribute('aria-label', `${pick(p.name, dish)}${has ? '' : ' (not in this dish)'}`);
      g.style.transform = `translate(${x}px, ${y + (!plated && sel ? -8 : 0)}px) scale(${s})`;
      c.g.classList.toggle('rp-absent', !has);
      c.g.classList.toggle('rp-sel', sel);
      // Wino występuje tylko w amatricianie. W pozostałych daniach chowamy je całkiem, żeby plansza była spokojna.
      const hidden = p.id === 'wine' && !has;
      c.g.classList.toggle('rp-hidden', hidden);
      g.classList.toggle('rp-hidden', hidden);
      c.num.textContent = has ? String(nums[p.id]) : '×';
      c.name.textContent = pick(p.name, dish);
      c.sub.textContent = has ? pick(p.it, dish) : `not in ${D.name.toLowerCase()}`;
    }
    dg.svg.classList.toggle('rp-plated', plated);
    dg.svg.classList.toggle('rp-dimming', !plated && !!(hot || selected));
    toggle.textContent = plated ? 'Take it apart' : 'Plate it';
    toggle.setAttribute('aria-pressed', String(plated));
    renderLegend(nums);
    renderPanel(nums);
    renderMatrix();
    // lokale z data/places; gricia nie ma jeszcze żadnego, więc sekcji wtedy nie ma
    const id = Object.keys(DISH_BY_ID).find((k) => DISH_BY_ID[k] === dish)!;
    eat.innerHTML = whereToEatHtml({ id, region: '12' });
  }

  function setHot(id: PartId | null) {
    hot = id;
    for (const p of PARTS) {
      dg.layers[p.id].classList.toggle('rp-hot', id === p.id);
      dg.callouts[p.id].g.classList.toggle('rp-hot', id === p.id);
    }
    dg.svg.classList.toggle('rp-dimming', !plated && !!(hot || selected));
  }

  function select(id: PartId | null) {
    selected = id;
    if (id) plated = false;
    render();
    if (id) revealLayer(id);
  }

  /** Wąski ekran: opis części jest kartą od dołu (anatomy.css), więc przewijamy tak, żeby warstwa była nad nią. */
  function revealLayer(id: PartId) {
    if (getComputedStyle(panel).position !== 'fixed') return;
    panel.scrollTop = 0;
    const top = innerHeight - panel.offsetHeight; // karta może się jeszcze wysuwać
    const svg = dg.svg.getBoundingClientRect();
    const [, vy, , vh] = dg.svg.getAttribute('viewBox')!.split(' ').map(Number);
    // z viewBox, nie z położenia warstwy: warstwa może być jeszcze w ruchu
    const y = svg.top + ((dg.pos(id, false)[1] - vy) / vh) * svg.height;
    if (y < 90 || y > top - 60) scroller.scrollBy({ top: y - top / 2, behavior: calm ? 'auto' : 'smooth' });
  }

  function setDish(next: DishKey, keep: PartId | null = selected) {
    if (next === dish) { selected = keep; render(); return; }
    const d = diff(dish, next);
    diffEl.textContent = `Compared with ${DISHES[dish].name.toLowerCase()}: ${d.text.join(' · ')}`;
    dish = next;
    selected = keep === 'wine' && !present('wine') ? null : keep;
    render();
    // krótki błysk na warstwach, które się zmieniły
    for (const id of d.parts) {
      const marks = [dg.layers[id], dg.callouts[id].g];
      marks.forEach((m) => { m.classList.remove('rp-changed'); void m.getBoundingClientRect(); m.classList.add('rp-changed'); });
      later(() => marks.forEach((m) => m.classList.remove('rp-changed')), 1600);
    }
  }

  function renderLegend(nums: Record<PartId, number>) {
    legend.replaceChildren();
    for (const p of PARTS) {
      const has = present(p.id);
      if (p.id === 'wine' && !has) continue;
      const li = document.createElement('li');
      li.innerHTML = `<button type="button" class="${has ? '' : 'rp-absent'} ${selected === p.id ? 'rp-sel' : ''}"><span class="rp-n">${has ? nums[p.id] : '×'}</span><span>${esc(pick(p.name, dish))}</span></button>`;
      li.querySelector('button')!.onclick = () => select(p.id);
      legend.appendChild(li);
    }
  }

  function renderPanel(nums: Record<PartId, number>) {
    const D = DISHES[dish];
    panel.classList.toggle('rp-open', !!selected);
    if (!selected) {
      panel.innerHTML = `
        <p class="rp-eyebrow">${D.tab} · ${esc(D.formula)}</p>
        <h3>${esc(D.name)}</h3>
        <p class="rp-it">${esc(D.it)}</p>
        <p>${esc(D.lead)}</p>
        ${HEAT && dish === 'carbonara' ? '<button type="button" class="rp-toggle" data-heat>Try the heat: cream or scrambled egg?</button>' : ''}
        <h4>Parts</h4>
        <ul class="rp-parts">${PARTS.filter((p) => present(p.id)).map((p) => `<li><button type="button" data-part="${p.id}"><span class="rp-n">${nums[p.id]}</span><span>${esc(pick(p.name, dish))}</span></button></li>`).join('')}</ul>
        <h4>Method</h4>
        <ol>${D.method.map((m) => `<li>${esc(m)}</li>`).join('')}</ol>
        <h4>Never</h4>
        <div class="rp-chips">${D.never.map((n) => `<span class="rp-chip rp-no">${esc(n)}</span>`).join('')}</div>
        <h4>Origin</h4>
        <p>${esc(D.origin)}</p>`;
      panel.querySelector<HTMLButtonElement>('[data-heat]')?.addEventListener('click', () => select('sauce'));
      panel.querySelectorAll<HTMLButtonElement>('[data-part]').forEach((b) => {
        const id = b.dataset.part as PartId;
        b.onclick = () => select(id);
        b.onmouseenter = () => setHot(id);
        b.onmouseleave = () => setHot(null);
      });
      return;
    }
    const p = PART[selected];
    const crumb = `<button type="button" class="rp-crumb">← ${esc(D.name)}</button>`;
    if (!present(selected)) {
      const where = ORDER.filter((d) => present(p.id, d));
      panel.innerHTML = `${crumb}
        <p class="rp-eyebrow">Missing from this dish</p>
        <h3>${esc(pick(p.name, dish))}</h3>
        <p class="rp-it">${esc(pick(p.it, dish))}</p>
        <p>${esc(pick(p.absentNote, dish) || `Not part of ${D.name.toLowerCase()}.`)}</p>
        <h4>Where you find it</h4>
        <div class="rp-chips">${where.map((d) => `<button type="button" class="rp-chip" data-dish="${d}">${esc(DISHES[d].name)} →</button>`).join('')}</div>`;
    } else {
      const across = ORDER.map((d) => {
        const has = present(p.id, d);
        const val = !has ? '—' : varies(p) ? pick(p.name, d) : pick(p.qty, d);
        return `<li><button type="button" data-dish="${d}" class="${d === dish ? 'rp-cur' : ''}"><span class="rp-d">${esc(DISHES[d].name)}</span><span class="${has ? '' : 'rp-x'}">${esc(val)}</span></button></li>`;
      }).join('');
      panel.innerHTML = `${crumb}
        <p class="rp-eyebrow">Part ${nums[p.id]} of ${esc(D.name)}</p>
        <h3>${esc(pick(p.name, dish))}</h3>
        <p class="rp-it">${esc(pick(p.it, dish))}</p>
        <p>${esc(pick(p.role, dish))}</p>
        ${hasHeat() ? heatHtml() : ''}
        <dl class="rp-facts"><dt>Amount</dt><dd>${esc(pick(p.qty, dish))}</dd></dl>
        <h4>Why it matters</h4>
        <p>${esc(pick(p.why, dish))}</p>
        <p class="rp-note">${esc(pick(p.watch, dish))}</p>
        <h4>Across the family</h4>
        <ul class="rp-across">${across}</ul>`;
    }
    if (hasHeat()) wireHeat();
    panel.querySelector<HTMLButtonElement>('.rp-crumb')!.onclick = () => select(null);
    panel.querySelectorAll<HTMLButtonElement>('[data-dish]').forEach((b) => (b.onclick = () => setDish(b.dataset.dish as DishKey)));
  }

  const band = () => HEAT_BANDS.find((b) => heat <= b.to)!;
  const heatHtml = () => `<div class="rp-heat">
      <label for="rp-heat">How hot is the sauce?</label>
      <input id="rp-heat" type="range" min="0" max="100" value="${heat}">
      <p class="rp-heat-ends" aria-hidden="true"><span>Cool</span><span>Hot</span></p>
      <p><b></b> <span></span></p>
      <small>Simplified. Measured in other sauces: ${HEAT_SOURCES.map((s) => `<a href="${s.url}" target="_blank" rel="noopener">${esc(s.text)}</a>`).join('; ')}.</small>
    </div>`;
  function wireHeat() {
    const input = panel.querySelector<HTMLInputElement>('.rp-heat input')!;
    const name = panel.querySelector('.rp-heat b')!;
    const text = panel.querySelector('.rp-heat p:not([aria-hidden]) span')!;
    const show = () => {
      heat = Number(input.value);
      dg.setHeat(heat);
      const b = band();
      if (name.textContent === b.name) return; // panel jest aria-live: czytnik ma mówić tylko o zmianie strefy
      name.textContent = b.name;
      text.textContent = b.text;
      input.setAttribute('aria-valuetext', b.name);
    };
    input.oninput = show;
    show();
  }

  function renderMatrix() {
    table.innerHTML = `<thead><tr><th></th>${ORDER.map((d) => `<th class="${d === dish ? 'rp-cur' : ''}">${esc(DISHES[d].name)}</th>`).join('')}</tr></thead>
      <tbody>${ROWS.map((r, i) => `<tr data-row="${i}"><th scope="row">${esc(r.label)}</th>${ORDER.map((d) => {
        const cell = r.text ? esc(r.text(d)) : r.in!.includes(d) ? '<span class="rp-yes" aria-label="yes">●</span>' : '<span class="rp-nope" aria-label="no">—</span>';
        return `<td class="${d === dish ? 'rp-cur' : ''}" data-dish="${d}">${cell}</td>`;
      }).join('')}</tr>`).join('')}</tbody>`;
    table.querySelectorAll<HTMLTableRowElement>('tbody tr').forEach((tr) => {
      const r = ROWS[Number(tr.dataset.row)];
      const has = (d: DishKey) => !r.in || r.in.includes(d);
      tr.onclick = (e) => {
        const td = (e.target as Element).closest<HTMLElement>('td[data-dish]');
        let d = td && has(td.dataset.dish as DishKey) ? (td.dataset.dish as DishKey) : dish;
        if (!has(d)) d = r.in![0];
        plated = false;
        setDish(d, r.part);
        $('.rp-plate').scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
      };
    });
  }

  // ---------- wskaźnik: warstwy i ich podpisy reagują tak samo
  function bind(target: SVGGElement, id: PartId) {
    target.addEventListener('pointerenter', () => setHot(id));
    target.addEventListener('pointerleave', () => { setHot(null); tip.classList.remove('rp-on'); });
    target.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const p = PART[id];
      const text = present(id) ? pick(p.role, dish) : pick(p.absentNote, dish) || 'Not in this dish.';
      tip.innerHTML = `<b>${esc(pick(p.name, dish))}</b>${esc(text)}`;
      tip.style.transform = `translate(${Math.min(e.clientX + 16, innerWidth - 280)}px, ${e.clientY + 16}px)`;
      tip.classList.add('rp-on');
    });
    target.addEventListener('click', () => { tip.classList.remove('rp-on'); select(selected === id ? null : id); });
    target.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      select(selected === id ? null : id);
    });
  }
  for (const p of PARTS) { bind(dg.layers[p.id], p.id); bind(dg.callouts[p.id].g, p.id); }

  nodes.forEach((b) => (b.onclick = () => setDish(b.dataset.dish as DishKey)));
  toggle.onclick = () => { plated = !plated; if (plated) selected = null; render(); };
  $('[data-close]').addEventListener('click', close);

  // ---------- strzałki w lewo i prawo przełączają dania (Escape obsługuje nakładka)
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    if ((e.target as Element | null)?.closest?.('input, textarea, select')) return;
    const i = ORDER.indexOf(dish) + (e.key === 'ArrowRight' ? 1 : -1);
    if (i >= 0 && i < ORDER.length) setDish(ORDER[i]);
  };
  window.addEventListener('keydown', onKey);

  // Na telefonie podpisy znikają (zostają numery i lista pod spodem), więc kadrujemy rysunek ciaśniej.
  const fit = () => dg.svg.setAttribute('viewBox', innerWidth <= 700 ? VIEW.mobile : VIEW.desktop);
  window.addEventListener('resize', fit);
  fit();

  render();
  if (plated) later(() => { plated = false; render(); }, 700);
  scroller.scrollTop = 0;
  $<HTMLButtonElement>('.rp-close').focus({ preventScroll: true });

  return () => {
    timers.forEach((t) => clearTimeout(t));
    window.removeEventListener('keydown', onKey);
    window.removeEventListener('resize', fit);
  };
};
