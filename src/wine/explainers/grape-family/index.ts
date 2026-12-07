// Plansza „Grape families” (PLAN-WINA krok 10.5): wybrany szczep w środku, nad nim rodzice, obok rodzeństwo,
// pod nim dzieci, na dole związki „rodzic albo dziecko” bez znanego kierunku. Dane: data/grape-family.json (VIVC).
// Węzły to przyciski HTML (zawijanie nazw, klawiatura), linie rysuje SVG pod nimi; układ liczony z szerokości sceny.
import './grape-family.css';
import type { MountBoard } from '../types';
import { regionName } from '../../../strings';
import { grapes, wines } from '../../data';
import {
  FAMILY, FAMILY_GRAPES, childrenOf, disputedOf, hasFamily, kinOf, mutantsOf, mutationOf, nodeOf, pedigreeOf, sameAs, siblingsOf,
} from './model';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const isMain = (note?: string) => !note || !/^max/i.test(note.trim());
const AS_OF = new Date(`${FAMILY.asOf}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

/** Wina szczepu i regiony, w których jest główny (jak w atlasie szczepów). */
const winesOf = (id: string) => wines.filter((w) => w.grapes.some((g) => g.grape === id));
function regionsOf(id: string) {
  const m = new Map<string, number>();
  for (const w of wines) if (w.grapes.some((g) => g.grape === id && isMain(g.note))) for (const r of [w.region, ...(w.alsoIn ?? [])]) m.set(r, (m.get(r) ?? 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([r]) => regionName(r));
}
function subOf(id: string) {
  if (!grapes.has(id)) return 'not on our map';
  const r = regionsOf(id);
  if (!r.length) return winesOf(id).length ? 'minor grape on our map' : 'no wine on our map yet';
  return r.slice(0, 2).join(', ') + (r.length > 2 ? ` +${r.length - 2}` : '');
}

type EdgeKind = 'parent' | 'mutation' | 'kin' | 'same';
interface Placed { key: string; id?: string; row: number; ghost?: string }
interface Edge { from: string; to: string; kind: EdgeKind; weak?: boolean }
const ROW_LABEL = { top: 'Parents', kids: 'Children' };

/** Rzędy i linie dla szczepu w środku. Klucze duchów („?”) nie są szczepami. */
function layout(focus: string) {
  const ped = pedigreeOf(focus), mut = mutationOf(focus), disp = disputedOf(focus);
  const rows: { label: string; items: Placed[] }[] = [];
  const edges: Edge[] = [];
  const top: Placed[] = [];
  if (ped) {
    for (const p of ped.parents) { top.push({ key: p, id: p, row: 0 }); edges.push({ from: p, to: focus, kind: 'parent' }); }
    if (ped.unknownParent) { top.push({ key: '?', row: 0, ghost: 'Unknown parent' }); edges.push({ from: '?', to: focus, kind: 'parent', weak: true }); }
  } else if (mut) { top.push({ key: mut.of, id: mut.of, row: 0 }); edges.push({ from: mut.of, to: focus, kind: 'mutation' }); }
  else if (disp) top.push({ key: '?', row: 0, ghost: 'Parents disputed' });
  if (top.length) rows.push({ label: mut ? 'Mutated from' : ROW_LABEL.top, items: top });

  const sibs = siblingsOf(focus);
  const p0 = ped?.parents[0];
  let left = sibs.filter((s) => s.shared.includes(p0!) && !s.full), right = sibs.filter((s) => !s.shared.includes(p0!));
  const both = sibs.filter((s) => s.full);
  if (ped?.parents.length === 1) { const half = Math.ceil(left.length / 2); right = left.slice(half); left = left.slice(0, half); }
  for (const s of sibs) for (const p of s.shared) edges.push({ from: p, to: s.id, kind: 'parent', weak: true });
  const coMut = mut ? mutantsOf(mut.of).filter((x) => x !== focus) : [];
  for (const m of coMut) edges.push({ from: mut!.of, to: m, kind: 'mutation', weak: true });
  const same = sameAs(focus);
  for (const s of same) edges.push({ from: focus, to: s.id, kind: 'same' });
  // „rodzic albo dziecko”: w tym samym rzędzie co środek, bo nie wiemy, czy to pokolenie wyżej, czy niżej
  const kin = kinOf(focus);
  for (const k of kin) edges.push({ from: focus, to: k.id, kind: 'kin' });
  const mid = [...left.map((s) => s.id), ...both.map((s) => s.id), ...coMut.slice(0, Math.ceil(coMut.length / 2)), focus,
    ...same.map((s) => s.id), ...kin.map((k) => k.id), ...coMut.slice(Math.ceil(coMut.length / 2)), ...right.map((s) => s.id)];
  const midRow = rows.length;
  rows.push({ label: sibs.length ? 'Siblings' : coMut.length ? 'Other mutations of the same vine' : '', items: mid.map((id) => ({ key: id, id, row: midRow })) });

  const kids = childrenOf(focus), muts = mutantsOf(focus);
  for (const k of kids) edges.push({ from: focus, to: k, kind: 'parent' });
  for (const m of muts) edges.push({ from: focus, to: m, kind: 'mutation' });
  if (kids.length + muts.length) rows.push({ label: kids.length ? ROW_LABEL.kids : 'Mutations', items: [...kids, ...muts].map((id) => ({ key: id, id, row: rows.length })) });
  return { rows, edges };
}

const ROW_H = 118, NODE_H = 62, PAD_TOP = 26, GAP = 12;

export const mount: MountBoard = (root, close, ctx) => {
  const fromWine = ctx.drinkId ? wines.find((w) => w.id === ctx.drinkId) : undefined;
  const wineGrape = fromWine?.grapes.filter((g) => isMain(g.note)).find((g) => hasFamily(g.grape))?.grape;
  let current = (ctx.grapeId && hasFamily(ctx.grapeId) ? ctx.grapeId : wineGrape) ?? 'sangiovese';
  if (!hasFamily(current)) current = FAMILY_GRAPES[0].id;

  root.innerHTML = `<div class="gf">
    <header class="xp-bar gf-head"><div><p class="xp-kicker">Drinks</p><h1 class="xp-h1">Grape families</h1>
      <p class="gf-lead">Which grape is whose parent, as DNA tests have shown. ${FAMILY_GRAPES.length} grapes from our map have a known relative.${fromWine && wineGrape ? ` Showing a grape of <b>${esc(fromWine.name.it)}</b>.` : ''}</p></div>
      <button type="button" class="xp-x" aria-label="Close">✕<span> Close</span></button></header>
    <div class="gf-main">
      <nav class="gf-list" aria-label="Grapes with known relatives"><ul class="gf-items"></ul></nav>
      <section class="gf-stage">
        <div class="gf-scroll"><div class="gf-canvas"><svg class="gf-edges" aria-hidden="true"></svg><div class="gf-nodes"></div></div></div>
        <ul class="gf-legend">
          <li><svg width="34" height="10" aria-hidden="true"><path d="M1 5H33" class="gf-e gf-parent"/></svg>Parent to child, confirmed by DNA markers</li>
          <li><svg width="34" height="10" aria-hidden="true"><path d="M1 5H33" class="gf-e gf-mutation"/></svg>Mutation of the same vine, not a child</li>
          <li><svg width="34" height="10" aria-hidden="true"><path d="M1 5H33" class="gf-e gf-kin"/></svg>Parent or child, direction unknown</li>
          <li><svg width="34" height="10" aria-hidden="true"><path d="M1 3H33M1 7H33" class="gf-e gf-same"/></svg>One variety under two names</li>
          <li><span class="gf-ghostkey" aria-hidden="true"></span>Not on our map</li>
        </ul>
      </section>
      <aside class="gf-card" aria-live="polite"></aside>
    </div></div>`;

  const itemsEl = root.querySelector<HTMLElement>('.gf-items')!;
  const scroll = root.querySelector<HTMLElement>('.gf-scroll')!;
  const canvas = root.querySelector<HTMLElement>('.gf-canvas')!;
  const nodesEl = root.querySelector<HTMLElement>('.gf-nodes')!;
  const svg = root.querySelector<SVGSVGElement>('.gf-edges')!;
  const card = root.querySelector<HTMLElement>('.gf-card')!;

  function renderList() {
    itemsEl.innerHTML = FAMILY_GRAPES.map((g) =>
      `<li><button type="button" data-g="${g.id}" aria-pressed="${g.id === current}" class="gf-item gf-${g.colour}"><span class="gf-dot"></span><span>${esc(g.name)}</span></button></li>`).join('');
  }

  function renderGraph() {
    const { rows, edges } = layout(current);
    const maxN = Math.max(...rows.map((r) => r.items.length));
    const avail = Math.max(280, scroll.clientWidth - 8);
    const nw = Math.max(104, Math.min(168, Math.floor((avail - 16) / maxN) - GAP));
    const W = Math.max(avail, maxN * (nw + GAP) + 16), H = PAD_TOP + rows.length * ROW_H - (ROW_H - NODE_H) + 14;
    canvas.style.width = `${W}px`;
    canvas.style.height = `${H}px`;
    const pos = new Map<string, { x: number; y: number }>();
    let html = '';
    rows.forEach((r, ri) => {
      const y = PAD_TOP + ri * ROW_H, total = r.items.length * nw + (r.items.length - 1) * GAP;
      if (r.label) html += `<p class="gf-rowlabel" style="top:${y - 21}px">${r.label}</p>`;
      r.items.forEach((it, i) => {
        const x = (W - total) / 2 + i * (nw + GAP);
        pos.set(it.key, { x: x + nw / 2, y });
        const style = `left:${x}px;top:${y}px;width:${nw}px;height:${NODE_H}px`;
        if (!it.id) { html += `<div class="gf-node gf-ghost" style="${style}"><strong>?</strong><small>${it.ghost}</small></div>`; return; }
        const n = nodeOf(it.id);
        html += `<button type="button" class="gf-node${n.ours ? '' : ' gf-out'}${it.id === current ? ' is-focus' : ''}" data-g="${esc(it.id)}" style="${style}"${it.id === current ? ' aria-current="true"' : ''}>
          <strong>${n.colour ? `<span class="gf-dot gf-${n.colour}"></span>` : ''}${esc(n.name)}</strong><small>${esc(subOf(it.id))}</small></button>`;
      });
    });
    nodesEl.innerHTML = html;
    svg.setAttribute('width', String(W));
    svg.setAttribute('height', String(H));
    svg.innerHTML = `<defs><marker id="gf-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" class="gf-arrow"/></marker></defs>` +
      edges.map((e) => {
        const a = pos.get(e.from), b = pos.get(e.to);
        if (!a || !b) return '';
        const cls = `gf-e gf-${e.kind}${e.weak ? ' weak' : ''}`;
        if (a.y === b.y && e.kind === 'kin') { // ten sam rząd: łuk nad węzłami
          const x1 = a.x + (b.x > a.x ? nw / 4 : -nw / 4), mx = (x1 + b.x) / 2;
          return `<path d="M${x1} ${a.y}Q${mx} ${a.y - 44} ${b.x} ${b.y}" class="${cls}"/>`;
        }
        if (a.y === b.y) { // ten sam rząd: podwójna kreska między sąsiadami
          const x1 = Math.min(a.x, b.x) + nw / 2, x2 = Math.max(a.x, b.x) - nw / 2, y = a.y + NODE_H / 2;
          return `<path d="M${x1} ${y - 3}H${x2}M${x1} ${y + 3}H${x2}" class="${cls}"/>`;
        }
        const y1 = a.y + NODE_H, y2 = b.y - (e.kind === 'parent' ? 3 : 0), my = (y1 + y2) / 2;
        return `<path d="M${a.x} ${y1}C${a.x} ${my} ${b.x} ${my} ${b.x} ${y2}" class="${cls}"${e.kind === 'parent' ? ' marker-end="url(#gf-arr)"' : ''}/>`;
      }).join('');
    const f = pos.get(current);
    if (f) scroll.scrollLeft = f.x - scroll.clientWidth / 2;
  }

  const link = (id: string) => `<button type="button" class="gf-link" data-g="${esc(id)}">${esc(nodeOf(id).name)}</button>`;
  const list = (ids: string[]) => ids.map(link).join(', ');
  function renderCard() {
    const n = nodeOf(current), ped = pedigreeOf(current), mut = mutationOf(current), disp = disputedOf(current);
    const kids = childrenOf(current), muts = mutantsOf(current), sibs = siblingsOf(current), kin = kinOf(current), same = sameAs(current);
    const parts: string[] = [];
    if (ped) {
      parts.push(ped.parents.length === 2
        ? `<p><b>Parents:</b> ${link(ped.parents[0])} × ${link(ped.parents[1])}. Both confirmed by DNA markers.</p>`
        : `<p><b>Parents:</b> ${link(ped.parents[0])} × an unknown grape. Only this parent is confirmed by DNA markers.</p>`);
      if (ped.note) parts.push(`<p class="gf-note">${esc(ped.note)}</p>`);
    } else if (mut) parts.push(`<p><b>A mutation of</b> ${link(mut.of)}. It arose as a changed shoot of that vine, not from a seed, so it is not its child.</p>`);
    else if (disp) parts.push(`<p><b>Parents:</b> disputed.</p><p class="gf-note">${esc(disp.note)}</p>`);
    else if (n.ours) parts.push(`<p><b>Parents:</b> the catalogue records none as confirmed by DNA markers.</p>`);
    else parts.push(`<p><b>Parents:</b> not traced on this board. Its catalogue entry is linked below.</p>`);
    const coMut = mut ? mutantsOf(mut.of).filter((x) => x !== current) : [];
    if (coMut.length) parts.push(`<p><b>Other mutations of ${esc(nodeOf(mut!.of).name)}:</b> ${list(coMut)}.</p>`);
    if (same.length) parts.push(`<p><b>Same variety as</b> ${list(same.map((s) => s.id))}. The catalogue keeps both names under one entry.</p>`);
    const full = sibs.filter((s) => s.full), half = sibs.filter((s) => !s.full);
    if (full.length) parts.push(`<p><b>Full siblings</b> (same two parents): ${list(full.map((s) => s.id))}.</p>`);
    if (half.length) parts.push(`<p><b>Shares a parent with</b> ${half.map((s) => `${link(s.id)} <span class="gf-via">(${esc(nodeOf(s.shared[0]).name)})</span>`).join(', ')}.</p>`);
    if (kids.length) parts.push(`<p><b>Children:</b> ${list(kids)}.</p>`);
    if (muts.length) parts.push(`<p><b>Mutations of it:</b> ${list(muts)}.</p>`);
    if (kin.length) parts.push(`<p><b>Parent or child of</b> ${list(kin.map((k) => k.id))}. DNA shows a parent-to-child link, but not which of the two is the parent.</p>`);
    const ws = winesOf(current);
    // źródła z nazwą wpisu VIVC, do którego prowadzą (paszport dziecka niesie jego rodowód)
    const sources = new Map<string, string>();
    const src = (url: string | undefined, label: string) => { if (url && !sources.has(url)) sources.set(url, label); };
    src(ped?.source ?? mut?.source ?? disp?.source ?? n.source, `passport of ${n.name}`);
    for (const k of [...kids, ...muts]) src(pedigreeOf(k)?.source ?? mutationOf(k)?.source, `passport of ${nodeOf(k).name}`);
    for (const k of kin) src(k.source, `parent–offspring list, ${/id=(\d+)$/.exec(k.source)?.[1] === /id=(\d+)$/.exec(ped?.source ?? '')?.[1] ? n.name : `${n.name} and ${nodeOf(k.id).name}`}`);
    for (const x of same) src(x.source, `shared passport of ${n.name} and ${nodeOf(x.id).name}`);
    card.innerHTML = `<p class="gf-kick">${n.colour === 'red' ? 'Red grape' : n.colour === 'white' ? 'White grape' : 'Grape'}${n.ours ? '' : ' · not on our map'}</p>
      <h2 class="gf-title">${esc(n.name)}</h2>
      ${parts.join('')}
      ${n.ours && ws.length ? `<h3 class="gf-h3">On our map</h3><p>${ws.length} wine${ws.length > 1 ? 's' : ''} use${ws.length > 1 ? '' : 's'} ${esc(n.name)}${regionsOf(current).length ? `, mainly in ${esc(regionsOf(current).slice(0, 3).join(', '))}` : ''}.</p>
        ${ctx.openBoard ? `<button type="button" class="gf-atlas" data-atlas>See its wines in the grape atlas →</button>` : ''}` : ''}
      <h3 class="gf-h3">Sources</h3>
      <ul class="gf-src">${[...sources].map(([url, label]) => `<li><a href="${esc(url)}" target="_blank" rel="noopener">VIVC: ${esc(label)}</a></li>`).join('')}</ul>
      <p class="gf-note">Vitis International Variety Catalogue, as of ${AS_OF}. Every line here is a link the catalogue gives, but not every link it gives is here: we follow the grapes on our map and their parents, and leave out a few whose catalogue entry we could not match with certainty. A grape with no line may still have relatives.</p>`;
    card.scrollTop = 0;
    card.querySelector<HTMLButtonElement>('[data-atlas]')?.addEventListener('click', () => ctx.openBoard?.('grape-atlas', current));
  }
  function renderAll() {
    renderList(); renderGraph(); renderCard();
    itemsEl.querySelector<HTMLElement>('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  // jeden nasłuch na całą planszę: lista, węzły grafu i nazwy w karcie przełączają środek
  const onClick = (e: Event) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-g]');
    if (!b || b.dataset.g === current) return;
    const fromGraph = !!b.closest('.gf-nodes');
    current = b.dataset.g!;
    renderAll();
    if (fromGraph) nodesEl.querySelector<HTMLElement>('.is-focus')?.focus({ preventScroll: true });
  };
  root.addEventListener('click', onClick);
  root.querySelector<HTMLButtonElement>('.xp-x')!.onclick = close;
  const ro = new ResizeObserver(() => renderGraph());
  ro.observe(scroll);
  renderAll();
  return () => { ro.disconnect(); root.removeEventListener('click', onClick); };
};
