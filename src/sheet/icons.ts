/**
 * Arkusz kontaktowy ikon (dev/icons.html): wszystkie ikony obok siebie w stylu znaczników z docs/STYL.md,
 * z kontrolą palety, wagi i tego, ile dań korzysta z każdej ikony.
 */
import '../tokens.css';
import './icons.css';
import { CATEGORIES, type Category } from '../categories';
import { dishes, ICONS, iconFor } from '../data';
import { ICON_COLORS, ICON_PALETTE, ICON_RULES } from '../icon-palette';

const raw = import.meta.glob<string>('../icons/*.svg', { eager: true, query: '?raw', import: 'default' });
const files = Object.entries(raw)
  .map(([path, svg]) => ({ name: path.split('/').pop()!.replace('.svg', ''), svg }))
  .sort((a, b) => a.name.localeCompare(b.name));

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const $ = (id: string) => document.getElementById(id)!;

/** Kategoria ikony: sama kategoria albo najczęstsza kategoria dań, które jej używają. */
function categoryOf(name: string): Category {
  if (name in CATEGORIES) return name as Category;
  const counts = new Map<Category, number>();
  for (const d of dishes) if (iconFor(d) === name) counts.set(d.category, (counts.get(d.category) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'prodotto';
}

/** Znacznik-pieczątka jak na mapie: krążek kategorii, jasny środek, kontur atramentem, cień. */
function stamp(icon: string, cat: Category, px: number) {
  const inner = ICONS.get(icon) ?? '';
  return `<svg class="stamp" width="${px + 6}" height="${px + 8}" viewBox="-19 -19 38 40" aria-hidden="true">
    <ellipse cx="1.5" cy="15.5" rx="14" ry="5" fill="var(--ink)" opacity=".3"/>
    <circle r="16" fill="var(--cat-${cat})" stroke="var(--ink)" stroke-width="1.6"/>
    <circle r="11.6" fill="var(--paper-light)" stroke="var(--ink)" stroke-width=".7"/>
    <svg x="-9.9" y="-9.9" width="19.8" height="19.8" viewBox="0 0 64 64">${inner}</svg>
  </svg>`;
}

function colorsOf(svg: string) {
  return [...new Set((svg.match(/#[0-9a-fA-F]{3,8}\b/g) ?? []).map((c) => c.toLowerCase()))];
}

const usage = new Map<string, number>();
for (const d of dishes) usage.set(iconFor(d), (usage.get(iconFor(d)) ?? 0) + 1);

let problems = 0;
const cards = files.map(({ name, svg }) => {
  const cat = categoryOf(name);
  const bytes = new Blob([svg]).size;
  const colors = colorsOf(svg);
  const off = colors.filter((c) => !ICON_COLORS.has(c));
  const vb = svg.match(/viewBox="([^"]+)"/)?.[1];
  const issues = [
    ...(off.length ? [`${off.length} kolor(y) spoza palety`] : []),
    ...(bytes > ICON_RULES.maxBytes ? [`${bytes} B > ${ICON_RULES.maxBytes} B`] : []),
    ...(vb !== ICON_RULES.viewBox ? [`viewBox ${vb}`] : []),
  ];
  if (issues.length) problems++;
  return `<article class="card${issues.length ? ' bad' : ''}">
    <div class="big"><svg viewBox="0 0 64 64" aria-hidden="true">${ICONS.get(name)}</svg></div>
    <div class="sizes">${stamp(name, cat, 26)}${stamp(name, cat, 34)}${stamp(name, cat, 46)}</div>
    <h3>${esc(name)}</h3>
    <p class="meta">${name in CATEGORIES ? 'ikona kategorii' : `danie · ${esc(CATEGORIES[cat].split(' (')[0])}`} · ${usage.get(name) ?? 0} dań · ${bytes} B</p>
    <p class="swatches">${colors.map((c) => `<span class="sw${ICON_COLORS.has(c) ? '' : ' off'}" style="background:${c}" title="${c}"></span>`).join('')}</p>
    ${issues.length ? `<p class="issues">${issues.map(esc).join(' · ')}</p>` : ''}
  </article>`;
});

$('grid').innerHTML = cards.join('');
$('strip').innerHTML = files.map(({ name }) => `<span title="${esc(name)}">${stamp(name, categoryOf(name), 26)}</span>`).join('');
$('palette').innerHTML = Object.entries(ICON_PALETTE)
  .map(([k, v]) => `<div class="pal"><span style="background:${v}"></span><b>${esc(k)}</b><code>${v}</code></div>`)
  .join('');

const missing = dishes.filter((d) => !(d.icon && ICONS.has(d.icon)));
const byCat = new Map<Category, typeof missing>();
for (const d of missing) byCat.set(d.category, [...(byCat.get(d.category) ?? []), d]);
$('missing').innerHTML = [...byCat.entries()]
  .sort((a, b) => b[1].length - a[1].length)
  .map(([cat, list]) => {
    const sorted = [...list].sort((a, b) => Number(!!b.canon) - Number(!!a.canon) || Number(!!b.featured) - Number(!!a.featured));
    return `<details><summary>${stamp(cat, cat, 26)}<b>${esc(CATEGORIES[cat])}</b><span>${list.length} dań</span></summary>
      <ul>${sorted.map((d) => `<li>${esc(d.name.it)}${d.canon ? ' <i>kanon</i>' : ''}${d.featured ? ' <i>wyróżnione</i>' : ''}</li>`).join('')}</ul></details>`;
  })
  .join('');

$('summary').textContent =
  `${files.length} ikon, ${dishes.length} dań, ${missing.length} dań bez własnej ikony. ` +
  (problems ? `${problems} ikon wymaga poprawek (zaznaczone na czerwono).` : 'Wszystkie ikony zgodne z paletą i limitami.');
