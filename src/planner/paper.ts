// Mapa regionu w planerze: płaski papier (arkusze jak na planszy bez dioramy) i naklejki miejsc, które są przyciskami:
// stuknięcie dodaje dzień w tym miejscu albo go zabiera. Rysunki, punkty i położenie naklejek z planszy (board.ts).
import { isPhone } from '../bottom-sheet';
import { cityName } from '../strings';
import type { Board } from './board';
import type { RegionPlan, Town } from './plan';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const f = (v: number) => v.toFixed(1);

/** Numery dni w miejscowości: „1”, „1–3”. */
export const dayNos = (r: RegionPlan, t: Town) => {
  const n = r.days.filter((d) => d.at === t).map((d) => d.n);
  return n.length > 1 ? `${n[0]}–${n[n.length - 1]}` : `${n[0] ?? ''}`;
};

export function regionMap(b: Board, r: RegionPlan, full: boolean): string {
  const { R } = b, G = R.geo, id = `pp${r.leg.code}`, w0 = R.vigW ?? 26;
  // kadr planszy, poszerzony do proporcji: telefon najwyżej prawie kwadrat, komputer 3:2
  const [x0, y0, x1, y1] = R.frame, fw = x1 - x0, fh = y1 - y0, want = isPhone() ? Math.max(fw / fh, 0.95) : Math.max(fw / fh, 1.5);
  const W = fh * want, X = (x0 + x1) / 2 - W / 2, H = fh, Y = y0;
  const sheet = (cls: string, d: string) => `<path d="${d}" transform="translate(.5 .8)" fill="#1d1208" opacity=".28"/><path class="${cls}" d="${d}"/>`;
  const land = [sheet('p0', G.coast), ...R.bands.map((k, i) => sheet(`p${i + 1}`, G.bands[k]))].join('');
  const base = `<svg class="fm-map" viewBox="${f(X)} ${f(Y)} ${f(W)} ${f(H)}" aria-hidden="true">
    ${G.region ? `<defs><mask id="${id}" maskUnits="userSpaceOnUse" x="${f(X)}" y="${f(Y)}" width="${f(W)}" height="${f(H)}"><path d="${G.region}" fill="#fff" stroke="#fff" stroke-width="4" stroke-linejoin="round"/></mask></defs>` : ''}
    <rect class="sea" x="${f(X)}" y="${f(Y)}" width="${f(W)}" height="${f(H)}"/><path class="shallow" d="${G.coast}" stroke-width="7"/>
    ${G.region ? `<path class="nb" d="${G.coast}"/><g mask="url(#${id})">${land}</g>` : land}`;
  const pos = (p: readonly number[]) => `left:${f(((p[0] - X) / W) * 100)}%;top:${f(((p[1] - Y) / H) * 100)}%`;
  const on = new Set(r.days.map((d) => d.at));
  let lines = '', items = '';
  for (const t of [...r.other, ...on]) {
    const s = t.capital ? b.capital : b.spots.find((x) => x.id === t.id);
    const pt = s ? s.pt : b.point(t), at = s?.at ?? pt;
    if (!at) continue;
    if (pt) {
      if (s) lines += `<path class="lead" d="M${f(pt[0])} ${f(pt[1])}L${f(at[0])} ${f(at[1] + w0 * 0.4)}"/>`;
      lines += `<circle cx="${f(pt[0])}" cy="${f(pt[1])}" r="${f(W / 160)}" fill="#b8372a" stroke="#fbf4e4" stroke-width="${f(W / 500)}"/>`;
    }
    const name = cityName(t.town), here = on.has(t), no = here ? dayNos(r, t) : '';
    items += `<button type="button" class="pm-spot${here ? ' on' : ''}${s ? '' : ' plain'}" data-act="stop" data-code="${r.leg.code}" data-stop="${esc(t.id)}" aria-pressed="${here}"${!here && full ? ' disabled' : ''}
      aria-label="${esc(name)}${here ? `, day ${no}. Remove` : '. Add a day'}" style="${pos(at)};--w:${f((w0 / W) * 100)}%">
      ${s ? `<svg class="vig" viewBox="0 0 100 80" aria-hidden="true">${R.vig[s.vig] ?? ''}</svg>` : ''}${here ? `<b>${no}</b>` : ''}<span>${esc(name)}</span></button>`;
  }
  return `<div class="plan-paper"><div class="fm">${base}${lines}</svg>${items}</div></div>`;
}

/** Podpisy naklejek: pod, nad albo z boku, tam gdzie nie wchodzą na inny podpis ani naklejkę. Podpis bez wolnego miejsca
 *  znika, a nazwa zostaje w „Add a day” pod mapą; miejsca z planu idą pierwsze i zawsze mają podpis. */
export function placeLabels(root: HTMLElement) {
  for (const map of root.querySelectorAll<HTMLElement>('.plan-paper')) {
    const box = map.getBoundingClientRect(), spots = [...map.querySelectorAll<HTMLElement>('.pm-spot')];
    const taken = spots.map((s) => ({ s, r: s.getBoundingClientRect() }));
    const labels: DOMRect[] = [];
    const hit = (a: DOMRect, b: DOMRect, k = 0) => a.left < b.right - k && b.left < a.right - k && a.top < b.bottom - k && b.top < a.bottom - k;
    for (const s of spots.sort((a, b) => Number(b.classList.contains('on')) - Number(a.classList.contains('on')))) {
      const label = s.querySelector('span')!, sides = ['', 'up', 'right', 'left'];
      const ok = sides.find((side) => {
        s.dataset.side = side;
        const r = label.getBoundingClientRect();
        return r.left >= box.left && r.right <= box.right && r.top >= box.top && r.bottom <= box.bottom
          && !labels.some((l) => hit(l, r)) && !taken.some((t) => t.s !== s && hit(t.r, r, 6));
      });
      s.dataset.side = ok ?? (s.classList.contains('on') ? '' : 'none');
      if (s.dataset.side !== 'none') labels.push(label.getBoundingClientRect());
    }
  }
}
