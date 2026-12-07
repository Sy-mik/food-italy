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
import { monthView, CHEESE_SEASONS, type ProduceRow, type MonthView } from './month';
import { drinkThisMonth, drinkCount } from './drink-month';
import type { CheeseSeason } from './schema';
import { MICRO_LABEL, MICRO_UNIT } from './claims';
import { MICRO_KEYS, type Nutrition } from './schema';
import { nutritionOf, nutritionHtml, badgeRow, shownBadges, energyBar, fatBar, fatSplit, ENERGY_NOTE, FAT_NOTE, fmt, saltG, MACROS, CREA_CITE } from './nutrition-html';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MSHORT = MONTHS.map((m) => m.slice(0, 3));
const SAGRA_RED = '#b8321f', FEAST_RED = '#6e2a22', CHEESE_GOLD = '#a8742a';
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
// Plansze na stronie napojów powiązane z produktem (link zwrotny; zwykły adres, bez importu modułów napojów).
const DRINK_BOARDS: Record<string, { id: string; title: string; why: string }> = {
  'grape-harvest': { id: 'vineyard-year', title: 'A year in the vineyard', why: 'when each grape is picked, and what happens in the vineyard before' },
};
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

// sery (data/seasons/cheese.json): kiedy się je robi albo otwiera; to nie są miesiące jedzenia, bo ser najpierw dojrzewa
const CHEESE_EVENT_BADGE: Record<CheeseSeason['event'], string> = { made: 'being made', filled: 'into the pits', opened: 'opened' };
const cheeseBar = (c: CheeseSeason, m: number) =>
  `<span class="sp-year" style="--c:${CHEESE_GOLD}" aria-label="${esc(CHEESE_EVENT_BADGE[c.event])}: ${c.months.map((x) => MSHORT[x - 1]).join(', ')}">${MSHORT.map((n, i) =>
    `<i class="${c.months.includes(i + 1) ? 'in' : ''}${i + 1 === m ? ' cur' : ''}">${n[0]}</i>`).join('')}</span>`;
/** Najwcześniejszy miesiąc sprzedaży: 1. dzień pierwszego miesiąca produkcji + minimalne dojrzewanie z disciplinare. */
const readyFrom = (c: CheeseSeason) => {
  const d = new Date(2026, c.months[0] - 1, 1 + c.minAgeDays!);
  return MONTHS[d.getMonth()];
};
function cheeseRow(c: CheeseSeason, m: number) {
  const badges = [`<span class="sp-badge pk">${esc(CHEESE_EVENT_BADGE[c.event])}</span>`, c.traditional ? '<span class="sp-badge">traditionally</span>' : ''].join('');
  const contrast = c.contrast ? `<details class="sp-contrast"><summary>Compare: ${esc(c.contrast[0].label.split(' (')[0])} and ${esc(c.contrast[1].label.toLowerCase())}</summary>
    <dl>${c.contrast.map((x) => `<dt>${esc(x.label)}</dt><dd>${esc(x.text)}</dd>`).join('')}</dl></details>` : '';
  return `<li class="sp-row" data-cheese="${esc(c.dish)}">${disc('cheese', CHEESE_GOLD)}<span class="sp-text">
    <b><a class="sp-plink" href="${dishHref(c.dish)}">${esc(dishName(c.dish))}</a></b><span class="sp-badges">${badges}</span>
    <small>${esc(c.label)} · ${esc(regionName(byDish.get(c.dish)!.region))}</small>${cheeseBar(c, m)}
    <span class="sp-ctext">${esc(c.text)}${c.minAgeDays ? ` Aged at least ${c.minAgeDays} days, so the first of these wheels can be sold from ${readyFrom(c)}.` : ''}</span>
    ${contrast}<small class="sp-src">Source: ${c.sources.map((u) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(hostOf(u))}</a>`).join(', ')}</small></span></li>`;
}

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
  const cheese = v.cheese.length ? `<ul class="sp-list">${v.cheese.map((c) => cheeseRow(c, m)).join('')}</ul>`
    : `<p class="sp-empty">No cheese on our list is made or opened in ${esc(where)} this month.</p>`;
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
        <section class="sp-card sp-drinkcard" id="sp-drink" hidden></section>
        <section class="sp-card sp-cheese"><h3>Cheese <small>${v.cheese.length}</small></h3>${cheese}
          <p class="sp-src">When a cheese is made or opened, not when to eat it: most cheeses age for months first.</p></section>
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
  void fillDrinks(v, where);
}

/** „Drink this month” (S6): wina wczytywane leniwie; sekcja zostaje ukryta, gdy nie ma żadnego wina. */
async function fillDrinks(v: MonthView, where: string) {
  const { WINES, drinkHtml } = await import('./wine-index');
  const el = document.getElementById('sp-drink');
  if (!el || !el.isConnected) return; // widok zmienił się w trakcie wczytywania
  const d = drinkThisMonth(v, WINES);
  const n = drinkCount(d);
  if (!n) return;
  const productName = (id: string) => PRODUCE.find((p) => p.id === id)?.name ?? id;
  el.innerHTML = `<h3>Drink this month <small>${n}</small></h3>
    ${drinkHtml(d, { dishName, dishHref, productName, productHref: (id) => productHref(id) })}
    <p class="sp-src">Pairings come from each wine's own sources, linked on its card on the drinks map.${d.groups.length ? ' "Goes with" lists the food groups those sources name; matching them to what is in season is ours.' : ''}${where === 'Italy' ? '' : ` Wines from ${esc(where)} only.`}</p>`;
  el.hidden = false;
}

// ---------- karta produktu (profil smaku z kroku S3; porównanie sezonów w S4) ----------
const TASTE_AXES = (['sweet', 'sour', 'bitter', 'salty', 'umami', 'rich'] as const).map((key) => ({ key, label: key === 'rich' ? 'Richness' : key[0].toUpperCase() + key.slice(1) }));
type Taste = NonNullable<Produce['taste']>;
type Side = { name: string; taste: Taste };
const AXIS_KEYS = ['sweet', 'sour', 'bitter', 'salty', 'umami', 'rich', 'heat'] as const;
const MORE: Record<string, string> = { sweet: 'sweeter', sour: 'more sour', bitter: 'more bitter', salty: 'saltier', umami: 'more savoury', rich: 'richer', heat: 'hotter' };
const heatRow = (heat: number, cls = '', name = '') =>
  `<div class="taste-heat ${cls}" aria-hidden="true"><span>${name ? `${esc(name)} · ` : ''}Heat · ${heat}</span><span class="dots">${[1, 2, 3, 4, 5].map((k) => `<i class="${k <= heat ? 'on' : ''}"></i>`).join('')}</span></div>`;
/** Jak diffText w src/taste.ts: różnica o 1 punkt to szum szacunku, liczą się 2 i więcej. */
function diffText(a: Side, b: Side) {
  const big = AXIS_KEYS.map((k) => ({ k, d: a.taste[k] - b.taste[k] })).filter((x) => Math.abs(x.d) >= 2).sort((x, y) => Math.abs(y.d) - Math.abs(x.d));
  if (!big.length) return 'Close profiles: differences of one point are within the estimate.';
  const side = (s: Side, sign: number) => {
    const ks = big.filter((x) => Math.sign(x.d) === sign).slice(0, 3).map((x) => MORE[x.k]);
    return ks.length ? `<b>${esc(s.name)}</b> is ${ks.join(', ')}.` : '';
  };
  return [side(a, 1), side(b, -1)].filter(Boolean).join(' ');
}
const describe = (s: Side) => `${s.name}: ` + AXIS_KEYS.map((k) => `${k} ${s.taste[k]} of 5`).join(', ');

/** Sześciokąt jednego profilu albo dwóch nałożonych (`b`: wariant sezonowy albo inny produkt). */
function tasteBlock(a: Side, b?: Side) {
  const label = 'Estimated taste profile. ' + describe(a) + (b ? `. Compared with ${describe(b)}` : '');
  return `<div class="taste${b ? ' comparing' : ''}">
    ${b ? `<p class="taste-legend"><span class="lg"><span class="sw sw-a"></span><span class="lg-n">${esc(a.name)}</span></span><span class="lg"><span class="sw sw-b"></span><span class="lg-n">${esc(b.name)}</span></span></p>` : ''}
    ${hexSvg(a.taste, TASTE_AXES, b?.taste, label)}
    ${heatRow(a.taste.heat, '', b ? a.name : '')}${b ? heatRow(b.taste.heat, 'heat-b', b.name) : ''}
    ${b ? `<p class="taste-diff">${diffText(a, b)}</p>` : ''}</div>`;
}

/** `season`: profil odniesienia i wariant sezonowy na jednym wykresie (#product/<id>/vs/season). */
function tasteCard(p: Produce, season = false) {
  if (!p.taste && !p.aroma) return '';
  const t = p.taste, v = p.variant;
  const showV = season && t && v;
  const others = PRODUCE.filter((x) => x.id !== p.id && x.taste);
  return `<section class="sp-card sp-taste"><h3>Taste <small>${t ? 'Estimated · 0 to 5' : 'Aroma'}</small></h3>
    ${t ? tasteBlock({ name: showV ? v!.baseLabel : `${p.name} at its peak`, taste: t }, showV ? { name: v!.label, taste: v!.taste } : undefined) : ''}
    ${showV ? `<p class="sp-ptext">${esc(v!.why)}</p><p class="sp-src">Estimate based on: ${v!.sources.map((u) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(hostOf(u))}</a>`).join(', ')}</p>` : ''}
    ${p.aroma ? `<p class="sp-ptext"><b>Aroma.</b> ${esc(p.aroma)}</p>` : ''}
    ${t ? `<div class="sp-compare">
      ${v ? (showV ? `<a class="sp-chip" href="${productHref(p.id)}" aria-pressed="true">✕ ${esc(v.label)}</a>`
        : `<a class="sp-chip" href="#product/${encodeURIComponent(p.id)}/vs/season">Out of season: ${esc(v.label)}</a>`) : ''}
      <label class="sp-pick"><span>Compare with</span><select data-compare="${esc(p.id)}"><option value="">another product…</option>${others.map((x) => `<option value="${esc(x.id)}">${esc(x.name)}</option>`).join('')}</select></label>
    </div>` : ''}</section>`;
}
const hostOf = (u: string) => u.replace(/^https?:\/\/(www\.)?/, '').split('/')[0];

// ---------- wartości odżywcze (krok S5): tabele CREA 2019, odznaki z claims.ts; tabela wspólna z mapą dań ----------
const nutOf = (p: Produce) => nutritionOf('produce:' + p.id);

function nutritionCard(p: Produce) {
  const n = nutOf(p);
  if (!n) return `<section class="sp-card"><h3>Nutrition</h3><p class="sp-empty">The CREA food tables have no entry for ${esc(p.it)}, so we show no values rather than borrow another food's.</p></section>`;
  return `<section class="sp-card sp-nut"><h3>Nutrition <small>per 100 g, edible part</small></h3>${nutritionHtml(n, p.it)}</section>`;
}

/** Tabela dwóch produktów obok siebie (#compare). Składnik bez wartości u jednego z nich: kreska. */
function nutritionCompare(a: Produce, b: Produce) {
  const na = nutOf(a), nb = nutOf(b);
  if (!na && !nb) return '';
  const cell = (n: Nutrition | undefined, v: number | undefined, u: string) => (n && v !== undefined ? `${fmt(v)} ${u}` : '–');
  const rows = MACROS.map(([k, label, u]) => [label, cell(na, na?.[k] as number | undefined, u), cell(nb, nb?.[k] as number | undefined, u)])
    .concat([['Salt', cell(na, na && saltG(na), 'g'), cell(nb, nb && saltG(nb), 'g')]])
    .concat(MICRO_KEYS.map((k) => [MICRO_LABEL[k][0].toUpperCase() + MICRO_LABEL[k].slice(1), cell(na, na?.micro?.[k], MICRO_UNIT[k]), cell(nb, nb?.micro?.[k], MICRO_UNIT[k])]))
    .filter(([, x, y]) => x !== '–' || y !== '–');
  const miss = [a, b].filter((p) => !nutOf(p)).map((p) => esc(p.name));
  return `<section class="sp-card sp-nut"><h3>Nutrition <small>per 100 g, edible part</small></h3>
    ${[[a, na], [b, nb]].filter(([, n]) => n).map(([p, n]) => energyBar(n as Nutrition, `Calories in ${(p as Produce).name}`)).join('')}
    ${[[a, na], [b, nb]].filter(([, n]) => n).map(([p, n]) => fatBar(n as Nutrition, `Fat in ${(p as Produce).name}`)).join('')}
    <table class="nut-table"><thead><tr><th></th><th>${esc(a.name)}</th><th>${esc(b.name)}</th></tr></thead><tbody>${rows.map(([l, x, y]) => `<tr><th>${l}</th><td>${x}</td><td>${y}</td></tr>`).join('')}</tbody>
</table>
    ${[[a, na], [b, nb]].filter(([, n]) => n && shownBadges(n as Nutrition).length).map(([p, n]) => `<p class="sp-nline"><b>${esc((p as Produce).name)}:</b> ${badgeRow(n as Nutrition)}</p>`).join('')}
    <p class="sp-src">${miss.length ? `No CREA entry for ${miss.join(' or ')}. ` : ''}${ENERGY_NOTE}${[na, nb].some((n) => n && fatSplit(n)) ? ' ' + FAT_NOTE : ''} ${CREA_CITE} A dash means the tables give no value.</p></section>`;
}

// ---------- porównanie dwóch produktów (#compare/<a>/<b>) ----------
function renderCompare(a: Produce, b: Produce) {
  const cur = today().getMonth() + 1;
  const back = lastMonth || `#month/${cur}`;
  const col = (p: Produce) => `<section class="sp-card"><h3><a class="sp-plink" href="${productHref(p.id)}">${esc(p.name)}</a></h3>
    <p class="sp-it">${esc(p.it)} · ${esc(p.place)}</p>${yearbar(p, cur)}
    <p class="sp-facts"><b>Season:</b> ${p.months.map((x) => MSHORT[x - 1]).join(', ')}<br><b>Best:</b> ${p.peak.map((x) => MSHORT[x - 1]).join(', ')}</p>
    ${p.aroma ? `<p class="sp-ptext"><b>Aroma.</b> ${esc(p.aroma)}</p>` : ''}</section>`;
  const both = a.taste && b.taste;
  main.innerHTML = `<div class="sp-month sp-product">
    <p><a class="sp-back" href="${back}">← ${MONTHS[(+(back.split('/')[1] ?? cur) || cur) - 1]}</a></p>
    <header class="sp-headtext sp-cmphead"><p class="sp-kicker">Compare</p><h2 class="sp-title">${esc(a.name)} <i>vs</i> ${esc(b.name)}</h2></header>
    <div class="sp-grid">
      <section class="sp-card sp-taste"><h3>Taste <small>Estimated · 0 to 5 · at their peak</small></h3>
        ${both ? tasteBlock({ name: a.name, taste: a.taste! }, { name: b.name, taste: b.taste! }) : '<p class="sp-empty">One of the two has no taste profile, only an aroma note.</p>'}
        <p class="sp-src"><a href="#compare/${encodeURIComponent(b.id)}/${encodeURIComponent(a.id)}">Swap ⇄</a></p></section>
      <div class="sp-col">${col(a)}${col(b)}</div>
    </div>
    ${nutritionCompare(a, b)}</div>`;
  document.title = `${a.name} vs ${b.name} · Seasons · Flavours of Italy`;
}

function renderProduct(p: Produce, dish?: string, season = false) {
  const now = today(), cur = now.getMonth() + 1;
  const back = lastMonth || `#month/${cur}`;
  const backM = +(back.split('/')[1] ?? cur) || cur;
  const span = (ms: number[]) => ms.map((x) => MONTHS[x - 1]).join(', ');
  const dishIds = [...new Set(p.dishes.concat(dish ? [dish] : []))].filter((id) => byDish.has(id));
  const fests = SAGRE.filter((s) => s.product === p.id);
  const host = hostOf;
  main.innerHTML = `<div class="sp-month sp-product">
    <p><a class="sp-back" href="${back}">← ${MONTHS[backM - 1]}</a></p>
    <header class="sp-phead">${disc(p.glyph, KINDS[p.kind].hex)}<div>
      <p class="sp-kicker">${esc(KINDS[p.kind].label)}${p.months.includes(cur) ? ' · in season now' : ''}</p>
      <h2 class="sp-title">${esc(p.name)}</h2><p class="sp-it">${esc(p.it)} · ${esc(p.place)}</p>
      ${(p.tags ?? []).length ? `<span class="sp-badges">${p.tags!.map((t) => `<span class="sp-badge tag">${esc(t)}</span>`).join('')}</span>` : ''}</div></header>
    <div class="sp-grid">
      <div class="sp-col"><section class="sp-card">
        <h3>When</h3>${yearbar(p, cur)}
        <p class="sp-facts"><b>Season:</b> ${span(p.months)}<br><b>Best:</b> ${span(p.peak)}</p>
        <p class="sp-ptext">${esc(p.text)}</p>
        <p class="sp-src">Season source${p.sources.length > 1 ? 's' : ''}: ${p.sources.map((u) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(host(u))}</a>`).join(', ')}</p>
        ${DRINK_BOARDS[p.id] ? `<p class="sp-ptext"><a class="sp-board" href="${BASE}drinks/#explainer/${DRINK_BOARDS[p.id].id}">${esc(DRINK_BOARDS[p.id].title)} →</a> on the drinks map: ${esc(DRINK_BOARDS[p.id].why)}.</p>` : ''}
      </section>
      ${nutritionCard(p)}</div>
      <div class="sp-col">
        ${tasteCard(p, season)}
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
async function renderCalendar(dishId?: string) {
  main.innerHTML = `<div class="sp-cal"><div class="xp-loading" role="status">Loading the calendar…</div></div>`;
  const host = main.firstElementChild as HTMLElement;
  const { mount } = await import('../explainers/seasons');
  if (!location.hash.startsWith('#calendar')) return;
  host.replaceChildren();
  // przycisk zamknięcia jest ukryty; close wraca do dania, z którego przyszedł użytkownik (#calendar/<danie>),
  // a bez dania nic nie robi, żeby klik w danie nie dopisywał #month do historii
  disposeCalendar = mount(host, () => { if (dishId) location.assign(dishHref(dishId)); }, { dishId });
  document.title = 'Full-year calendar · Seasons · Flavours of Italy';
}

function route() {
  disposeCalendar?.();
  disposeCalendar = null;
  const [kind, a, b, c] = location.hash.replace(/^#/, '').split('/').map(decodeURIComponent);
  const view = kind === 'calendar' ? 'calendar' : kind === 'product' || kind === 'compare' ? '' : 'month';
  document.querySelectorAll<HTMLAnchorElement>('.sp-views a').forEach((x) => {
    if (x.dataset.view === view) x.setAttribute('aria-current', 'page'); else x.removeAttribute('aria-current');
  });
  if (kind === 'product') {
    const p = PRODUCE.find((x) => x.id === a);
    // #product/<id>/vs/season: profil odniesienia i wariant sezonowy na jednym wykresie
    if (p) { renderProduct(p, b && byDish.has(b) ? b : undefined, b === 'vs' && c === 'season'); main.scrollTop = 0; return; }
  }
  if (kind === 'compare') {
    const pa = PRODUCE.find((x) => x.id === a), pb = PRODUCE.find((x) => x.id === b);
    if (pa && pb && pa !== pb) { renderCompare(pa, pb); main.scrollTop = 0; return; }
  }
  if (kind === 'cheese') {
    // #cheese/<id sera> (przycisk na karcie sera): bieżący miesiąc, jeśli ser jest wtedy robiony lub otwierany, inaczej najbliższy taki miesiąc
    const ms = CHEESE_SEASONS.filter((x) => x.dish === a).flatMap((x) => x.months);
    if (ms.length) {
      const cur = today().getMonth() + 1;
      const m = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((k) => ((cur - 1 + k) % 12) + 1).find((x) => ms.includes(x))!;
      history.replaceState(null, '', `#month/${m}`);
      lastMonth = `#month/${m}`;
      renderMonth(m);
      const row = main.querySelector<HTMLElement>(`.sp-cheese [data-cheese="${CSS.escape(a)}"]`);
      row?.classList.add('on');
      row?.scrollIntoView({ block: 'center' });
      return;
    }
  }
  if (kind === 'dish' && a) { location.replace(dishHref(a)); return; }
  if (kind === 'calendar') { void renderCalendar(a && byDish.has(a) ? a : undefined); return; }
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
// „Compare with…” na karcie produktu
main.addEventListener('change', (e) => {
  const sel = (e.target as Element).closest<HTMLSelectElement>('select[data-compare]');
  if (sel?.value) location.hash = `#compare/${encodeURIComponent(sel.dataset.compare!)}/${encodeURIComponent(sel.value)}`;
});
window.addEventListener('hashchange', route);
route();
