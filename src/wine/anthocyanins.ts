// „Skin pigments”: grupa antocyjanów szczepu z data/grape-anthocyanins.json (Mattivi i in. 1990, Vitis 29, CC BY 4.0).
// Pokazujemy wyłącznie to, co jest w artykule: przynależność do grupy (tab. 1) i średni profil grupy (tab. 5).
// Bez łącznej zawartości (SD prawie równe średniej) i bez opisu barwy wina, którego autorzy nie podają.
import './anthocyanins.css';
import file from '../../data/grape-anthocyanins.json';
import type { GrapeAnthocyanins } from './schema';
import { grapes } from './data';

const data = file as GrapeAnthocyanins;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const byGrape = new Map(data.members.map((m) => [m.grape, m]));
const groups = new Map(data.groups.map((g) => [g.id, g]));

const PIGMENTS = [
  ['mv', 'malvidin'], ['pn', 'peonidin'], ['dp', 'delphinidin'], ['pt', 'petunidin'], ['cy', 'cyanidin'],
] as const;

export const hasAnthocyanins = (id: string) => byGrape.has(id);

/** Sekcja karty szczepu; pusty napis, gdy szczepu nie ma w artykule. `h` to klasa nagłówka w miejscu użycia. */
export function anthocyaninsHtml(id: string, h = '') {
  const m = byGrape.get(id);
  if (!m) return '';
  const g = groups.get(m.group)!;
  const s = data.source;
  const pig = PIGMENTS.map(([k, name]) => ({ k, name, v: g[k] })).sort((a, b) => b.v - a.v);
  const esters = g.acetyl + g.coumaroyl;
  const parts = [...pig.map((p) => ({ k: p.k, label: p.name, v: p.v })), { k: 'ac', label: 'acetylated', v: g.acetyl }, { k: 'co', label: 'coumaroylated', v: g.coumaroyl }].filter((p) => p.v > 0);
  const mates = data.members.filter((x) => x.group === m.group && x.grape !== id).map((x) => grapes.get(x.grape)?.name ?? x.grape);
  const pct = (v: number) => `${Math.round(v)}%`;
  const lead = esters === 0
    ? `Its skin pigments carry no acylated (esterified) forms, which set the Pinot group apart in the study.`
    : `In its group, ${pig[0].name} leads with ${pct(pig[0].v)} of the skin pigments; esterified (acylated) forms make up ${pct(esters)}.`;
  return `<section class="anth">
    <h3${h ? ` class="${h}"` : ''}>Skin pigments</h3>
    <p class="anth-lead">${lead}</p>
    <div class="anth-bar" role="img" aria-label="Group average: ${parts.map((p) => `${p.label} ${pct(p.v)}`).join(', ')}">${parts.map((p) => `<span class="anth-${p.k}" style="flex:${p.v}" title="${p.label} ${p.v.toFixed(1)}%"></span>`).join('')}</div>
    <ul class="anth-key">${parts.map((p) => `<li><i class="anth-${p.k}"></i>${p.label} ${pct(p.v)}</li>`).join('')}</ul>
    <p class="anth-note">Average of group ${esc(g.id)} (${g.n} grapes studied)${mates.length ? `, which on our map also holds ${mates.map(esc).join(', ')}` : ''}. The study groups grapes by the share of each anthocyanin in the skin, not by the amount, which changes with ripeness and year. Listed in the study as “${esc(m.printed)}”.</p>
    <p class="anth-src">${esc(s.authors)} (${s.year}). <a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a>. ${esc(s.journal)}: ${esc(s.pages)}. <a href="${esc(s.licenceUrl)}" target="_blank" rel="noopener">${esc(s.licence)}</a>.</p>
  </section>`;
}
