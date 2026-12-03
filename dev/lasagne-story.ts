// Story na Instagram o lasagne: 6 slajdów 1080×1920. Treść bierzemy z rodziny ragù
// (src/explainers/families/data.ts), żeby fakty i rozróżnienie „doc / told” zgadzały się ze stroną.
// Strefy bezpieczne story: górne ~250 px i dolne ~300 px zasłania interfejs Instagrama.
import '../src/tokens.css';
import './story.css';
import { FAMILIES, type Evidence, type FamilyNode } from '../src/explainers/families/data';
import lasagneArt from '../src/illustrations/lasagne-alla-bolognese.svg?url';
import vincisArt from '../src/illustrations/vincisgrassi.svg?url';
import { renderStory, tasteSlide } from './story-kit';

const fam = FAMILIES.ragu;
const node = (id: string): FamilyNode => {
  const n = fam.nodes.find((x) => x.id === id);
  if (!n) throw new Error(`Brak węzła ${id} w rodzinie ragù`);
  return n;
};
const edge = (from: string, to: string) => {
  const e = fam.edges.find((x) => x.from === from && x.to === to);
  if (!e) throw new Error(`Brak krawędzi ${from} → ${to}`);
  return e;
};
const fact = (id: string, i: number) => {
  const f = node(id).facts?.[i];
  if (!f) throw new Error(`Brak faktu ${i} dla ${id}`);
  return f;
};

// Te same nazwy co w objaśnieniu „Family” (src/explainers/families/index.ts).
const BADGE: Record<Evidence, string> = { doc: 'Documented', told: 'Told, not proven', kin: 'Kin' };
const badge = (t: Evidence) => `<span class="badge badge-${t}">${BADGE[t]}</span>`;
const item = (t: Evidence, text: string) => `<li>${badge(t)}<p>${text}</p></li>`;

const child = node('lasagne-alla-bolognese');
const old = node('lasagne-old');
const ragu = node('bolognese');
const bech = node('bechamel');
const vincis = node('vincisgrassi');
const [from, to] = child.range!;

// ---------- drzewo gałęzi lasagne (pionowo: czas płynie w dół) ----------
// Układ ręczny, bo oś z objaśnienia jest pozioma. Lata podajemy tylko te, które mają datowany zapis.
const TW = 888, NW = 268, NH = 112;
const COL = [NW / 2, TW / 2, TW - NW / 2];
const ROW = [70, 290, 540, 840];
const TREE: Record<string, { c: number; r: number; sub: string; main?: boolean }> = {
  'lasagne-old': { c: 0, r: 0, sub: 'Middle Ages' },
  ragout: { c: 2, r: 0, sub: 'French stew' },
  bechamel: { c: 1, r: 1, sub: 'white sauce' },
  vincisgrassi: { c: 0, r: 2, sub: 'Marche · 1779' },
  bolognese: { c: 2, r: 2, sub: 'Artusi · 1891' },
  'lasagne-alla-bolognese': { c: 1, r: 3, sub: 'Bologna · date unknown', main: true },
};
// Podpis na linii: przesunięcie względem środka krzywej, żeby nie wchodził na karty.
const LABEL_AT: Record<string, [number, number]> = {
  'lasagne-old>lasagne-alla-bolognese': [-10, 0],
  'vincisgrassi>lasagne-alla-bolognese': [-30, -6],
  'bolognese>lasagne-alla-bolognese': [30, -6],
  'bechamel>lasagne-alla-bolognese': [0, -80],
};

function treeSvg() {
  const pos = (id: string) => ({ x: COL[TREE[id].c], y: ROW[TREE[id].r] });
  const edges = fam.edges.filter((e) => TREE[e.from] && TREE[e.to]).map((e) => {
    const a = pos(e.from), b = pos(e.to);
    const sy = a.y + NH / 2, ey = b.y - NH / 2 - (e.t === 'kin' ? 0 : 6);
    const ax = a.x + (a.x === b.x ? 0 : Math.sign(b.x - a.x) * 60);
    const my = (sy + ey) / 2;
    const d = a.x === b.x ? `M${ax},${sy} V${ey}` : `M${ax},${sy} C${ax},${my} ${b.x},${my} ${b.x},${ey}`;
    const [ox, oy] = LABEL_AT[`${e.from}>${e.to}`] ?? [0, 0];
    const lx = (ax + b.x) / 2 + ox, ly = my + oy;
    const marker = e.t === 'kin' ? '' : ` marker-end="url(#arr-${e.t})"`;
    return `<g class="e e-${e.t}"><path d="${d}"${marker}/><text x="${lx}" y="${ly + 9}" text-anchor="middle">${e.label}</text></g>`;
  }).join('');
  const nodes = Object.entries(TREE).map(([id, t]) => {
    const n = node(id), { x, y } = pos(id);
    const cls = t.main ? 'n n-main' : `n n-${n.kind}`;
    const name = n.name.replace('Lasagne bolognese', 'Lasagne');
    return `<g class="${cls}"><rect class="sh" x="${x - NW / 2 + 6}" y="${y - NH / 2 + 6}" width="${NW}" height="${NH}" rx="${n.kind === 'idea' ? NH / 2 : 4}"/>
      <rect x="${x - NW / 2}" y="${y - NH / 2}" width="${NW}" height="${NH}" rx="${n.kind === 'idea' ? NH / 2 : 4}"/>
      <text class="nn" x="${x}" y="${y - 2}" text-anchor="middle">${name}</text>
      <text class="ns" x="${x}" y="${y + 34}" text-anchor="middle">${t.sub}</text></g>`;
  }).join('');
  const arrows = (['doc', 'told'] as const).map((t) =>
    `<marker id="arr-${t}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0,1 L9,5 L0,9 z" class="arr-${t}"/></marker>`).join('');
  return `<svg class="ftree" viewBox="-10 0 ${TW + 20} ${ROW[3] + NH / 2 + 12}"><defs>${arrows}</defs>${edges}${nodes}</svg>`;
}

const slides: string[] = [
  // 1. Okładka
  `<p class="kicker">The ragù family</p>
   <h1>Lasagne has<br><em>three parents</em></h1>
   <img class="art" src="${lasagneArt}" alt="">
   <p class="lead">Which is why a simple family tree can’t draw it.</p>`,

  // 2–4. Rodzice
  `<p class="kicker">Parent 1 · the Middle Ages</p>
   <h1>Pasta <em>sheets</em></h1>
   <p class="lead">${old.note}</p>
   <ul class="facts">${item(edge('lasagne-old', child.id).t, edge('lasagne-old', child.id).why)}</ul>`,

  `<p class="kicker">Parent 2 · ${ragu.sub}</p>
   <h1>Ragù <em>bolognese</em></h1>
   <p class="lead">${ragu.note}</p>
   <ul class="facts">${item(fact('bolognese', 0).t, fact('bolognese', 0).text)}${item(fact('bolognese', 1).t, fact('bolognese', 1).text)}</ul>`,

  `<p class="kicker">Parent 3 · ${bech.sub}</p>
   <h1><em>Béchamel</em></h1>
   <p class="lead">${bech.note}</p>
   <ul class="facts">${item(edge('bechamel', child.id).t, edge('bechamel', child.id).why)}</ul>`,

  // 5. Dziecko: schemat trzech rodziców
  `<p class="kicker">The child · Bologna</p>
   <h1>Lasagne <em>alla bolognese</em></h1>
   <div class="tree">
     <div class="parents"><span>${old.name}</span><span>${ragu.name}</span><span>${bech.name}</span></div>
     <svg viewBox="0 0 900 140" aria-hidden="true"><path d="M150 0 C150 90 450 50 450 130 M450 0 V130 M750 0 C750 90 450 50 450 130"/></svg>
     <div class="kid">${child.name}</div>
   </div>
   <p class="lead">${child.note.split('. Three parents')[0]}.</p>
   <ul class="facts"><li><span class="badge badge-told">No date</span><p>No dated recipe yet. Somewhere between ${from} and ${to}.</p></li></ul>`,

  // 6. Kuzyn: Vincisgrassi i legenda, której przeczą daty
  `<p class="kicker">The cousin · Marche</p>
   <h1><em>${vincis.name}</em></h1>
   <img class="art art-small" src="${vincisArt}" alt="">
   <ul class="facts">${item(fact('vincisgrassi', 1).t, fact('vincisgrassi', 1).text)}${item(fact('vincisgrassi', 0).t, fact('vincisgrassi', 0).text)}</ul>`,

  // 7. Profil smaku (wymagany w każdym story, patrz story-kit.ts)
  tasteSlide('lasagne-alla-bolognese'),

  // 8. Całe drzewo gałęzi lasagne
  `<p class="kicker">The family tree</p>
   <h1 class="h-tree">Who begat <em>whom</em></h1>
   ${treeSvg()}
   <div class="legend">
     <span><svg viewBox="0 0 60 10"><path d="M0 5H60" class="l-doc"/></svg>Documented</span>
     <span><svg viewBox="0 0 60 10"><path d="M0 5H60" class="l-told"/></svg>Told, not proven</span>
     <span><svg viewBox="0 0 60 10"><path d="M2 5H60" class="l-kin"/></svg>Kin</span>
   </div>`,
];

renderStory('lasagne-alla-bolognese', slides);
