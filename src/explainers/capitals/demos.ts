// DEMA prezentacji działek na planszy stolicy (src/demo-flags.ts):
// - thumbs: miniatury działek (wyrenderowane osobno przez silnik) przy nazwach miejsc w panelu, w legendzie i w karcie opisu;
// - minimap: w rogu planszy zarys regionu z kropkami tam, gdzie naprawdę leżą miejsca działek; wskazana działka świeci.
import { regionFlag } from '../../region-flag';
import { geoConicConformal, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Feature, FeatureCollection, Geometry } from 'geojson';
import type { Board } from './engine';
import { PLOT_WHERE } from './plot-geo';
import { REGION_CAPITALS } from '../../region-capitals';
import { regionName } from '../../strings';

/* ---------- miniatury ---------- */
const urls = new WeakMap<Board, Map<string, string>>();
/** Adres obrazka działki o danym id (albo pusty, gdy działka nie ma pikseli). */
export function thumbSrc(board: Board, tagId: string) {
  let m = urls.get(board);
  if (!m) urls.set(board, (m = new Map()));
  if (!m.has(tagId)) {
    // miejsce w samym mieście (np. jarmark między domami) to rozsypane kawałki, nie zwarty klocek: bez miniatury
    const cv = board.plotSprites()[tagId];
    let src = '';
    if (cv) {
      const a = cv.getContext('2d')!.getImageData(0, 0, cv.width, cv.height).data;
      let n = 0; for (let i = 3; i < a.length; i += 4) if (a[i]) n++;
      if (n / (cv.width * cv.height) > 0.3) src = cv.toDataURL();
    }
    m.set(tagId, src);
  }
  return m.get(tagId)!;
}
export const thumbImg = (board: Board, tagId: string, cls = 'cp-thumb') => {
  const src = thumbSrc(board, tagId);
  return src ? `<img class="${cls}" src="${src}" alt="" aria-hidden="true">` : '';
};
/** Miniatury przy miejscach w panelu obok (zamiast kwadracika) i w przyciskach legendy. */
export function applyThumbs(root: ParentNode, board: Board) {
  root.querySelectorAll<HTMLElement>('.cp-place[data-tag]:not(.cp-secret)').forEach((s) => {
    const t = board.tags[+s.dataset.tag!], pin = s.querySelector('.cp-place-pin');
    if (t && pin) { const img = thumbImg(board, t.id); if (img) pin.outerHTML = img; }
  });
  root.querySelectorAll<HTMLButtonElement>('.cp-legend button[data-tag]').forEach((b) => {
    const t = board.tags[+b.dataset.tag!];
    if (t && !b.querySelector('img')) b.insertAdjacentHTML('afterbegin', thumbImg(board, t.id));
  });
}

/* ---------- mini-mapka regionu ---------- */
let regionsGeo: Promise<Feature<Geometry, { reg_istat_code: string }>[]> | null = null;
const loadRegions = () => (regionsGeo ??= fetch(`${import.meta.env.BASE_URL}data/regions.topo.json`).then((r) => r.json())
  .then((topo) => (feature(topo, topo.objects.regions) as unknown as FeatureCollection<Geometry, { reg_istat_code: string }>).features));

const NS = 'http://www.w3.org/2000/svg';
/** Mini-mapka w rogu planszy; `pick` dostaje numer działki po kliknięciu kropki. */
export function createMinimap(host: HTMLElement, cityId: string, regionCode: string | undefined, board: Board, pick: (tag: number) => void) {
  const where = PLOT_WHERE[cityId], cap = regionCode ? REGION_CAPITALS[regionCode] : undefined;
  // jedno miejsce (Neapol: Wezuwiusz tuż za miastem) to kropka na kwadracie miasta: mapka nic nie mówi
  if (!where || Object.keys(where).length < 2 || !cap || !regionCode) return null;
  const box = document.createElement('div');
  box.className = 'cp-mini';
  box.innerHTML = `<svg viewBox="0 0 100 100" role="group" aria-label="Where the places are in ${regionName(regionCode)}"></svg><p class="cp-mini-cap"></p>${regionFlag(regionCode)}`;
  host.append(box);
  const svg = box.querySelector('svg')!, cap2 = box.querySelector('p')!;
  const dots: { tag: number; el: SVGGElement; short: string }[] = [];
  let current = 0, dead = false;
  void loadRegions().then((all) => {
    if (dead) return;
    const reg = all.find((f) => f.properties.reg_istat_code === regionCode);
    if (!reg) return;
    const pts = Object.values(where);
    // zarys regionu i wszystkie miejsca (też te za granicą regionu, np. Novara) mieszczą się w kadrze
    const proj = geoConicConformal().parallels([38, 44]).rotate([-12.5, 0])
      .fitExtent([[10, 8], [90, 90]], { type: 'FeatureCollection', features: [reg, ...pts.map((c) => ({ type: 'Feature' as const, properties: {}, geometry: { type: 'Point' as const, coordinates: c } }))] });
    const path = geoPath(proj);
    const [cx, cy] = proj(cap.coords)!;
    let html = `<path class="cp-mini-land" d="${path(reg)}"/>`;
    for (const c of pts) { const [x, y] = proj(c)!; html += `<path class="cp-mini-line" d="M${cx},${cy}L${x},${y}"/>`; }
    html += `<rect class="cp-mini-city" x="${cx - 3.5}" y="${cy - 3.5}" width="7" height="7"/>`;
    svg.innerHTML = html;
    board.tags.forEach((t, tag) => {
      const c = t && where[t.id];
      if (!t || !c) return;
      const [x, y] = proj(c)!, g = document.createElementNS(NS, 'g');
      g.setAttribute('class', 'cp-mini-dot'); g.setAttribute('role', 'button'); g.setAttribute('tabindex', '0');
      g.setAttribute('aria-label', t.name);
      g.innerHTML = `<circle class="hit" cx="${x}" cy="${y}" r="9"/><circle class="dot" cx="${x}" cy="${y}" r="3.6"/><title>${t.name}</title>`;
      g.addEventListener('click', (e) => { e.stopPropagation(); pick(tag); });
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(tag); } });
      svg.append(g);
      dots.push({ tag, el: g, short: t.name.split(' · ')[0] });
    });
    update(current);
  });
  /** Wskazana działka: jej kropka świeci, podpis pod mapką. */
  function update(tag: number) {
    current = tag;
    const d = dots.find((x) => x.tag === tag);
    dots.forEach((x) => x.el.classList.toggle('on', x === d));
    // aktywna kropka na wierzchu
    if (d) svg.append(d.el);
    cap2.textContent = d ? d.short : regionName(regionCode!);
  }
  return { update, destroy() { dead = true; box.remove(); } };
}
