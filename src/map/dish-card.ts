// Danie z regionu jako kartka na środku mapy (B-261, komputer): ta sama treść co w panelu, a pod oznaczeniami mapka regionu
// z punktem dania i winiety miejsc, w których się je je. Historia, adres (#dish/…) i stan panelu zostają w main.ts:
// kartka to tylko inne miejsce na danie, więc zdejmuje ją setPanel, gdy danie znika.
import { fold } from '../explainers/capitals/regions/flat/card';
import type { DishPlaceRow } from './focus-card';

export interface DishCardOps {
  title: string; region: string;
  /** rysuje danie w kartce (renderPanel) */
  render(body: HTMLElement): void;
  places: Promise<DishPlaceRow[]>;
  /** mapka regionu (SVG) z punktami [długość, szerokość] */
  map(points: [number, number][]): string;
  openRegion(): void;
  openPlace(id: string, trigger: HTMLElement): void;
  close(): void;
  /** nad kartką leży coś innego (kartka miejsca, objaśnienie, planer) i to ono dostaje klawisze */
  covered(): boolean;
}
let root: HTMLElement | null = null, ops: DishCardOps;
export const dishBody = () => root?.querySelector<HTMLElement>('.fm-unfold > .panel') ?? null;

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
function onKey(e: KeyboardEvent) {
  if (!root || ops.covered()) return;
  if (e.key === 'Escape') { e.stopImmediatePropagation(); e.preventDefault(); if (!e.repeat) ops.close(); return; }
  if (e.key !== 'Tab') return;
  // okno modalne: Tab krąży po kartce
  const f = [...root.querySelectorAll<HTMLElement>('button, a[href], summary, input, select')].filter((x) => x.offsetParent), at = document.activeElement;
  const first = f[0], last = f[f.length - 1], out = !root.contains(at) || at === dishBody();
  if (e.shiftKey && (at === first || out)) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && (at === last || !root.contains(at))) { e.preventDefault(); first.focus(); }
}

export function showDishCard(o: DishCardOps) {
  ops = o;
  const fresh = !root;
  if (!root) {
    root = document.createElement('div');
    root.className = 'dc';
    root.innerHTML = '<div class="dc-card" role="dialog" aria-modal="true"><button class="dc-x">✕ Close</button><div class="fm-unfold"><div class="panel" tabindex="-1"></div></div></div>';
    root.onclick = (e) => { if (e.target === root) ops.close(); };
    root.querySelector<HTMLButtonElement>('.dc-x')!.onclick = () => ops.close();
    document.body.append(root);
    window.addEventListener('keydown', onKey, true);
  }
  root.firstElementChild!.setAttribute('aria-label', o.title);
  const body = dishBody()!;
  o.render(body);
  const nav = document.createElement('nav');
  nav.className = 'dc-where'; nav.setAttribute('aria-label', 'Where it is from');
  nav.innerHTML = `<button data-dc-region>${o.map([])}<span><small>Region</small><b>${esc(o.region)}</b></span></button>`;
  body.querySelector('.mark-row')!.after(nav);
  const region = nav.querySelector<HTMLButtonElement>('[data-dc-region]')!;
  region.onclick = () => o.openRegion();
  void o.places.then((ps) => {
    if (!nav.isConnected || !ps.length) return;
    region.querySelector('svg')!.outerHTML = o.map(ps.flatMap((p) => (p.at ? [p.at] : [])));
    nav.insertAdjacentHTML('beforeend', ps.map((p) => `<button data-dc-place="${esc(p.id)}"><svg class="fm pg-vig" viewBox="-4 -4 108 88" aria-hidden="true"><g class="vig still">${p.vig}</g></svg><span><small>${esc(p.town ?? 'Place')}</small><b>${esc(p.name)}</b></span></button>`).join(''));
    nav.querySelectorAll<HTMLButtonElement>('[data-dc-place]').forEach((b) => (b.onclick = () => o.openPlace(b.dataset.dcPlace!, b)));
  }, () => {});
  body.focus({ preventScroll: true });
  if (fresh) void fold(body.parentElement!, true);
}
export function dropDishCard() {
  root?.remove(); root = null;
  window.removeEventListener('keydown', onKey, true);
}
