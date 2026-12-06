// Strona Seasons (/seasons/, plan: docs/"Flavours of Italy — Seasons module plan.md", krok S2).
// Adresy: #month/<m>[/<kod regionu>] widok miesiąca, #calendar pełny kalendarz (objaśnienie „seasons” zamontowane
// w stronie), #product/<id>[/<id dania>] karta produktu (dojście z „Cook this month”), #dish/<id> przenosi na mapę dań. Bez adresu: bieżący miesiąc (do testów ?today=2027-08-01).
import '../tokens.css';
import '../style.css';
import '../explainers/explainer.css';
import './seasons-page.css';
import { dishes, regionsMeta } from '../data';
import { KINDS, PRODUCE, SAGRE, type Produce } from '../explainers/seasons/data';
import { regionName } from '../strings';
import { hexSvg } from '../hex';
import { GLYPH } from '../explainers/seasons/glyphs';
import { isoDate, today, type SagraPick } from '../explainers/seasons/now';
import { monthView, type ProduceRow } from './month';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MSHORT = MONTHS.map((m) => m.slice(0, 3));
const SAGRA_RED = '#b8321f', FEAST_RED = '#6e2a22';
const BASE = import.meta.env.BASE_URL;

const main = document.getElementById('sp-main')!;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const byDish = new Map(dishes.map((d) => [d.id, d]));
const dishName = (id: string) => { const d = byDish.get(id)!; return d.name.en ?? d.name.it; };
const codeOfName = new Map([...regionsMeta].map(([code, m]) => [m.name.it, code]));
const REGION_CODES = [...regionsMeta.keys()].sort();
const opts = { dishRegion: (id: string) => byDish.get(id)?.region, regionOfName: (n: string) => codeOfName.get(n) };
const nextM = (m: number) => (m % 12) + 1;
const prevM = (m: number) => (m === 1 ? 12 : m - 1);
const dishHref = (id: string) => `${BASE}#dish/${encodeURIComponent(id)}`;
const productHref = (id: string, dish?: string) => `#product/${encodeURIComponent(id)}${dish ? `/${encodeURIComponent(dish)}` : ''}`;
/** Ostatni widok miesiąca: dokąd wraca „←” z karty produktu. */
let lastMonth = '';

const disc = (glyph: string, hex: string) =>
  `<svg class="sp-disc" viewBox="-10 -10 20 20" aria-hidden="true"><circle r="9.5" fill="${hex}"/>${GLYPH[glyph] ?? ''}</svg>`;
const yearbar = (p: Produce, m: number) =>
  `<span class="sp-year" style="--c:${KINDS[p.kind].hex}" aria-label="In season ${p.months.map((x) => MSHORT[x - 1]).join(', ')}">${MSHORT.map((n, i) =>
    `<i class="${p.months.includes(i + 1) ? 'in' : ''}${p.peak.includes(i + 1) ? ' pk' : ''}${i + 1 === m ? ' cur' : ''}">${n[0]}</i>`).join('')}</span>`;
const dishLinks = (ids: string[], max = 4) => {
  const on = [...new Set(ids)].filter((id) => byDish.has(id));
  if (!on.length) return '';
  return `<span class="sp-dishes">${on.slice(0, max).map((id) => `<a href="${dishHref(id)}">${esc(dishName(id))}</a>`).join('')}${on.length > max ? `<span class="sp-more">+${on.length - max}</span>` : ''}</span>`;
};

function produceRow({ p, peak, starts, ends }: ProduceRow, m: number) {
  const badges = [peak ? '<span class="sp-badge pk">peak</span>' : '', starts ? '<span class="sp-badge">new this month</span>' : '',
    ends ? '<span class="sp-badge last">last month</span>' : '', ...(p.tags ?? []).map((t) => `<span class="sp-badge tag">${esc(t)}</span>`)].join('');
  return `<li class="sp-row">${disc(p.glyph, KINDS[p.kind].hex)}<span class="sp-text">
    <b><a class="sp-plink" href="${productHref(p.id)}">${esc(p.name)}</a></b> <i class="sp-it">${esc(p.it)}</i>${badges ? `<span class="sp-badges">${badges}</span>` : ''}
    <small>${esc(p.place)}</small>${yearbar(p, m)}${dishLinks(p.dishes, 3)}</span></li>`;
}
const shortDay = (iso: string) => `${+iso.slice(8, 10)} ${MSHORT[+iso.slice(5, 7) - 1]}`;
function sagraWhen({ s, status }: SagraPick) {
  if (status === 'on') return `<span class="sp-badge on">On now</span> until ${shortDay(s.end!)}`;
  if (status === 'dated') return `<span class="sp-badge pk">confirmed</span> ${esc(s.d2026!)}`;
  return `<span class="sp-badge">usually</span> ${esc(s.usual.replace(/^Usually /, '').replace(/^\w/, (c) => c.toLowerCase()))}`;
}
const sagraRow = (x: SagraPick) => `<li class="sp-row">${disc('flag', SAGRA_RED)}<span class="sp-text"><b>${esc(x.s.name)}</b>
  <small>${esc(x.s.town)}, ${esc(regionName(codeOfName.get(x.s.region) ?? x.s.region))} · ${sagraWhen(x)}</small>${dishLinks(x.s.dish ? [x.s.dish] : [], 1)}</span></li>`;

function renderMonth(m: number, region?: string) {
  const now = today();
  const v = monthView(m, region, now, opts);
  const isNow = m === now.getMonth() + 1;
  const q = region ? `/${region}` : '';
  const where = region ? regionName(region) : 'Italy';
  const starts = v.produce.filter((r) => r.starts).map((r) => r.p.name), ends = v.produce.filter((r) => r.ends).map((r) => r.p.name);
  const note = (starts.length ? `New this month: ${starts.join(', ')}. ` : '') + (ends.length ? `Last chance: ${ends.join(', ')}.` : '');

  // liczba produktów w sezonie na region, do listy wyboru
  const inMonth = PRODUCE.filter((p) => p.months.includes(m));
  const options = [`<option value="">All of Italy (${inMonth.length})</option>`, ...REGION_CODES.map((c) =>
    `<option value="${c}"${c === region ? ' selected' : ''}>${esc(regionName(c))} (${inMonth.filter((p) => p.regions.includes(c)).length})</option>`)].join('');

  const produceList = v.produce.length ? `<ul class="sp-list">${v.produce.map((r) => produceRow(r, m)).join('')}</ul>`
    : `<p class="sp-empty">Nothing from ${esc(where)} on our list for ${MONTHS[m - 1]} yet.</p>`;
  const elsewhere = v.elsewhere.length ? `<details class="sp-else"${v.produce.length < 3 ? ' open' : ''}><summary>Elsewhere in Italy <small>${v.elsewhere.length}</small></summary>
    <ul class="sp-list">${v.elsewhere.map((r) => produceRow(r, m)).join('')}</ul></details>` : '';
  // klik w danie otwiera produkt, z którego danie wynika, na tej samej stronie; mapa dań pod osobnym linkiem
  const cook = v.cook.length ? `<ul class="sp-cook">${v.cook.map((c) => `<li><a href="${productHref(c.via[0].id, c.dish)}">${esc(dishName(c.dish))}</a>
    <small>${esc(regionName(byDish.get(c.dish)!.region))} · with ${c.via.map((p) => `<a class="sp-plink" href="${productHref(p.id, c.dish)}">${esc(p.name)}</a>`).join(', ')}
    · <a class="sp-map" href="${dishHref(c.dish)}">on the map ↗</a></small></li>`).join('')}</ul>`
    : `<p class="sp-empty">No dishes on the map linked to ${esc(where === 'Italy' ? 'this month' : where + ' this month')} yet.</p>`;
  const feasts = v.feasts.length ? `<ul class="sp-list">${v.feasts.map((f) => `<li class="sp-row">${disc('star', FEAST_RED)}<span class="sp-text"><b>${esc(f.name)}</b>
    <small>${esc(f.when)}</small>${dishLinks(f.dishes, 4)}</span></li>`).join('')}</ul>` : `<p class="sp-empty">No feast days with their own dish this month.</p>`;
  const sagreHead = v.sagreMonth === m ? 'Sagre' : `Sagre: none this month. In ${MONTHS[v.sagreMonth - 1]}`;
  const sagre = (v.sagre.length ? `<ul class="sp-list">${v.sagre.map(sagraRow).join('')}</ul>` : `<p class="sp-empty">No food festivals in ${esc(where)} on our list.</p>`)
    + (v.coming.length ? `<h4>Coming up</h4><ul class="sp-list">${v.coming.map(sagraRow).join('')}</ul>` : '');

  main.innerHTML = `<div class="sp-month">
    <header class="sp-head">
      <a class="sp-step" href="#month/${prevM(m)}${q}" aria-label="Previous month: ${MONTHS[prevM(m) - 1]}">‹ <span>${MSHORT[prevM(m) - 1]}</span></a>
      <div class="sp-headtext"><p class="sp-kicker">${isNow ? 'This month' : 'Month'} · ${esc(where)}</p><h2 class="sp-title">${MONTHS[m - 1]}</h2>
        ${note ? `<p class="sp-note">${esc(note)}</p>` : ''}</div>
      <a class="sp-step" href="#month/${nextM(m)}${q}" aria-label="Next month: ${MONTHS[nextM(m) - 1]}"><span>${MSHORT[nextM(m) - 1]}</span> ›</a>
    </header>
    <div class="sp-filter"><label for="sp-region">Region</label><select id="sp-region">${options}</select>
      ${isNow ? '' : `<a class="sp-today" href="#month/${now.getMonth() + 1}${q}">Back to ${MONTHS[now.getMonth()]}</a>`}</div>
    <div class="sp-grid">
      <section class="sp-card sp-produce"><h3>In season <small>${v.produce.length}</small></h3>${produceList}${elsewhere}</section>
      <div class="sp-col">
        <section class="sp-card"><h3>Cook this month <small>${v.cook.length}</small></h3>${cook}</section>
        <section class="sp-card"><h3>${esc(sagreHead)}</h3>${sagre}</section>
        <section class="sp-card"><h3>Feast days</h3>${feasts}</section>
      </div>
    </div>
    <p class="sp-foot">Seasons are typical ranges and shift with the weather and the altitude. Each product links its sources in the
      <a href="#calendar">full-year calendar</a>. Festival dates change every year: check the link before you travel.</p>
  </div>`;
  main.querySelector<HTMLSelectElement>('#sp-region')!.addEventListener('change', (e) => {
    const c = (e.target as HTMLSelectElement).value;
    location.hash = `#month/${m}${c ? `/${c}` : ''}`;
  });
  document.title = `${MONTHS[m - 1]} in ${where} · Seasons · Flavours of Italy`;
}

// ---------- karta produktu (profil smaku z kroku S3; porównanie sezonów w S4) ----------
const TASTE_AXES = (['sweet', 'sour', 'bitter', 'salty', 'umami', 'rich'] as const).map((key) => ({ key, label: key === 'rich' ? 'Richness' : key[0].toUpperCase() + key.slice(1) }));
function tasteCard(p: Produce) {
  if (!p.taste && !p.aroma) return '';
  const t = p.taste;
  const label = t ? `Estimated taste profile of ${p.name}: ` + Object.entries(t).map(([k, v]) => `${k} ${v} of 5`).join(', ') : '';
  return `<section class="sp-card sp-taste taste"><h3>Taste <small>${t ? 'Estimated · 0 to 5 · at its peak' : 'Aroma'}</small></h3>
    ${t ? hexSvg(t, TASTE_AXES, undefined, label) + `<div class="taste-heat" aria-hidden="true"><span>Heat · ${t.heat}</span><span class="dots">${[1, 2, 3, 4, 5].map((k) => `<i class="${k <= t.heat ? 'on' : ''}"></i>`).join('')}</span></div>` : ''}
    ${p.aroma ? `<p class="sp-ptext"><b>Aroma.</b> ${esc(p.aroma)}</p>` : ''}</section>`;
}
function renderProduct(p: Produce, dish?: string) {
  const now = today(), cur = now.getMonth() + 1;
  const back = lastMonth || `#month/${cur}`;
  const backM = +(back.split('/')[1] ?? cur) || cur;
  const span = (ms: number[]) => ms.map((x) => MONTHS[x - 1]).join(', ');
  const dishIds = [...new Set(p.dishes.concat(dish ? [dish] : []))].filter((id) => byDish.has(id));
  const fests = SAGRE.filter((s) => s.product === p.id);
  const host = (u: string) => u.replace(/^https?:\/\/(www\.)?/, '').split('/')[0];
  main.innerHTML = `<div class="sp-month sp-product">
    <p><a class="sp-back" href="${back}">← ${MONTHS[backM - 1]}</a></p>
    <header class="sp-phead">${disc(p.glyph, KINDS[p.kind].hex)}<div>
      <p class="sp-kicker">${esc(KINDS[p.kind].label)}${p.months.includes(cur) ? ' · in season now' : ''}</p>
      <h2 class="sp-title">${esc(p.name)}</h2><p class="sp-it">${esc(p.it)} · ${esc(p.place)}</p>
      ${(p.tags ?? []).length ? `<span class="sp-badges">${p.tags!.map((t) => `<span class="sp-badge tag">${esc(t)}</span>`).join('')}</span>` : ''}</div></header>
    <div class="sp-grid">
      <section class="sp-card">
        <h3>When</h3>${yearbar(p, cur)}
        <p class="sp-facts"><b>Season:</b> ${span(p.months)}<br><b>Best:</b> ${span(p.peak)}</p>
        <p class="sp-ptext">${esc(p.text)}</p>
        <p class="sp-src">Season source${p.sources.length > 1 ? 's' : ''}: ${p.sources.map((u) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(host(u))}</a>`).join(', ')}</p>
      </section>
      <div class="sp-col">
        ${tasteCard(p)}
        <section class="sp-card"><h3>Dishes on the map <small>${dishIds.length}</small></h3>
          ${dishIds.length ? `<ul class="sp-cook">${dishIds.map((id) => `<li${id === dish ? ' class="on"' : ''}><a href="${dishHref(id)}">${esc(dishName(id))} ↗</a>
            <small>${esc(regionName(byDish.get(id)!.region))}${id === dish ? ' · you came from this dish' : ''}</small></li>`).join('')}</ul>`
            : '<p class="sp-empty">No dish on the map is linked to it yet.</p>'}</section>
        ${fests.length ? `<section class="sp-card"><h3>Festivals for it</h3><ul class="sp-list">${fests.map((s) => `<li class="sp-row">${disc('flag', SAGRA_RED)}<span class="sp-text"><b>${esc(s.name)}</b>
          <small>${esc(s.town)} · ${s.confirmed && s.d2026 && s.end && s.end >= isoDate(now) ? `<span class="sp-badge pk">confirmed</span> ${esc(s.d2026)}` : `<span class="sp-badge">usually</span> ${esc(s.usual)}`}</small></span></li>`).join('')}</ul></section>` : ''}
      </div>
    </div>
  </div>`;
  document.title = `${p.name} · Seasons · Flavours of Italy`;
}

// ---------- pełny kalendarz: objaśnienie „seasons” zamontowane w stronie (ładowane dopiero tu) ----------
let disposeCalendar: (() => void) | null = null;
async function renderCalendar() {
  main.innerHTML = `<div class="sp-cal"><div class="xp-loading" role="status">Loading the calendar…</div></div>`;
  const host = main.firstElementChild as HTMLElement;
  const { mount } = await import('../explainers/seasons');
  if (!location.hash.startsWith('#calendar')) return;
  host.replaceChildren();
  // przycisk zamknięcia jest ukryty; pusty close, żeby klik w danie nie dopisywał #month do historii
  disposeCalendar = mount(host, () => {}, {});
  document.title = 'Full-year calendar · Seasons · Flavours of Italy';
}

function route() {
  disposeCalendar?.();
  disposeCalendar = null;
  const [kind, a, b] = location.hash.replace(/^#/, '').split('/').map(decodeURIComponent);
  const view = kind === 'calendar' ? 'calendar' : kind === 'product' ? '' : 'month';
  document.querySelectorAll<HTMLAnchorElement>('.sp-views a').forEach((x) => {
    if (x.dataset.view === view) x.setAttribute('aria-current', 'page'); else x.removeAttribute('aria-current');
  });
  if (kind === 'product') {
    const p = PRODUCE.find((x) => x.id === a);
    if (p) { renderProduct(p, b && byDish.has(b) ? b : undefined); main.scrollTop = 0; return; }
  }
  if (kind === 'dish' && a) { location.replace(dishHref(a)); return; }
  if (kind === 'calendar') { void renderCalendar(); return; }
  const m = +a;
  if (kind !== 'month' || !(m >= 1 && m <= 12)) {
    history.replaceState(null, '', `#month/${today().getMonth() + 1}`);
    renderMonth(today().getMonth() + 1);
    return;
  }
  const region = b && regionsMeta.has(b) ? b : undefined;
  lastMonth = `#month/${m}${region ? `/${region}` : ''}`;
  renderMonth(m, region);
  main.scrollTop = 0;
}
window.addEventListener('hashchange', route);
route();
