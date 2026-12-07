// Plansza „Grappa” (PLAN-NAPOJE, plansze): droga wytłoczyn do butelki w sześciu stanowiskach, trzy rodzaje wytłoczyn,
// suwak miesięcy w drewnie (słowo, które wolno wtedy dać na etykietę), dopiski na etykiecie i mapa chronionych nazw z rejestru UE.
// Forma jak „Inside a cantina”: scena powstaje raz, suwak zmienia tylko kolor destylatu i podpisy (karta kroku zostaje).
import './grappa.css';
import { geoPath } from 'd3-geo';
import type { MountBoard } from '../types';
import { createProjection, loadProvinces, loadRegions, type Geo, type ProvProps, type RegionProps } from '../../../map/geo';
import { regionName } from '../../../strings';
import { AGEING, IGS, LABEL_WORDS, MAX_MONTHS, PATHS, SERVING, REGISTER_DATE, SPIRITS_COMPARED, SRC, type Pomace, type Station } from './data';
import { STATIONS, sceneSvg } from './draw';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const POMACE: Record<Pomace, string> = { red: '#4a1436', rose: '#b0506a', white: '#a9a857' };
/** Kolor destylatu: bezbarwny bez drewna, potem coraz bardziej bursztynowy. */
const spirit = (months: number) => (months ? `color-mix(in srgb, #b46a1c ${Math.round(22 + (months / MAX_MONTHS) * 78)}%, #f3ecd2)` : '#eef3ee');
const bandOf = (m: number) => AGEING.findIndex((a) => m >= a.from && m <= a.to);
const monthsText = (m: number) => (m ? `${m} month${m > 1 ? 's' : ''} in wood` : 'no wood');
const REGIONAL = IGS.filter((g) => g.region);
const NATIONAL = IGS.find((g) => !g.region);

export const mount: MountBoard = (root, close, ctx) => {
  const from = IGS.find((g) => g.drink && g.drink.id === ctx.drinkId);
  let pomace: Pomace = 'red';
  let months = 0;
  let active: Station = 'still';

  const igRow = (g: (typeof IGS)[number]) => {
    const alt = g.names.slice(1).join(', ');
    const body = `<strong>${esc(g.names[0])}</strong><small>${alt ? `also ${esc(alt)} · ` : ''}${esc(regionName(g.region!))}${g.drink ? '' : ' · not on our map yet'}</small>`;
    return `<li class="${g.id === from?.id ? 'is-focus' : ''}" data-ig="${g.id}">${g.drink ? `<button type="button" data-drink="${esc(g.drink.id)}">${body}<span aria-hidden="true">→</span></button>` : `<div>${body}</div>`}</li>`;
  };

  root.innerHTML = `<div class="gr">
    <header class="xp-bar gr-head"><p class="xp-kicker">Drinks</p><h1 class="xp-h1">Grappa</h1>
      <p class="gr-lead">Grappa is distilled from pomace: the skins and seeds a winery has left over. Pick where the pomace came from, then tap a station.${from ? ` You came from <b>${esc(from.names[0])}</b>: it is on the map below.` : ''}</p>
      <button type="button" class="xp-x" aria-label="Close">✕<span> Close</span></button></header>
    <div class="gr-pathbar"><div class="gr-wrap">
      <div class="gr-paths" role="group" aria-label="Where the pomace came from">${(Object.keys(PATHS) as Pomace[]).map((p) => `<button type="button" data-pomace="${p}" style="--c:${POMACE[p]}"><i></i>${PATHS[p].label}</button>`).join('')}</div>
      <p class="gr-plead" aria-live="polite"></p></div></div>
    <div class="gr-main">
      <section class="gr-fig" aria-label="From pomace to bottle, station by station">
        <div class="gr-scene">${sceneSvg()}</div>
        <ol class="gr-steps">${STATIONS.map((s, k) => `<li><button type="button" data-st="${s.id}"><b>${k + 1}</b><span>${s.label}</span></button></li>`).join('')}</ol>
        <div class="gr-age">
          <label for="gr-months">Time in wood: <b class="gr-mval"></b></label>
          <div class="gr-slider">
            <div class="gr-track"><div class="gr-bands">${AGEING.map((a, i) => { const lo = Math.max(0, a.from - 0.5), hi = Math.min(MAX_MONTHS, a.to + 0.5); return `<i data-band="${i}" style="left:${(lo / MAX_MONTHS) * 100}%;width:${((hi - lo) / MAX_MONTHS) * 100}%;background:${spirit(a.from)}"></i>`; }).join('')}</div>
              <input id="gr-months" type="range" min="0" max="${MAX_MONTHS}" step="1"></div>
            <div class="gr-ticks" aria-hidden="true">${[0, 12, 18, 24, 36].map((m) => `<span style="left:${(m / MAX_MONTHS) * 100}%">${m}${m === MAX_MONTHS ? ' months' : ''}</span>`).join('')}</div>
          </div>
          <ul class="gr-ranges">${AGEING.map((a, i) => `<li data-band="${i}" style="--c:${spirit(a.from)}"><b>${esc(a.word)}${a.wiki ? '<sup>*</sup>' : ''}</b><span>${esc(a.label)}</span></li>`).join('')}</ul>
          <p class="gr-anote" aria-live="polite"></p>
          <p class="gr-note gr-foot">Months from the official technical sheet. <sup>*</sup> As described by it.wikipedia.</p>
        </div>
      </section>
      <aside class="gr-card" aria-live="polite"></aside>
    </div>
    <section class="gr-more">
      <div class="gr-panel"><h2 class="gr-h2">Not brandy, not grape spirit</h2>
        <p class="gr-note">Three spirits come from the same grapes. What goes into the still decides the name.</p>
        <ul class="gr-three">${SPIRITS_COMPARED.map((s) => `<li class="${s.on ? 'is-on' : ''}"><span><b>${esc(s.from)}</b> <i lang="it">${esc(s.it)}</i><small>${esc(s.what)}</small></span><span class="gr-to" aria-hidden="true">→</span><strong>${esc(s.name)}</strong></li>`).join('')}</ul>
        <h2 class="gr-h2 gr-gap">The word and the glass</h2>
        <p class="gr-p">The word comes from Lombard <i lang="lmo">grapa</i>, the stalk of a bunch of grapes. It has nothing to do with Monte Grappa or with Bassano del Grappa. Local names are <i>branda</i> in Piedmont and the Aosta Valley, <i>sgnapa</i> and <i>graspa</i> in the north-east.</p>
        <p class="gr-p">It is usually tasted from a tulip-shaped glass; very old grappa from a wider balloon glass.</p>
        <ul class="gr-serve">${SERVING.map((s) => `<li><b>${esc(s.kind)}</b><span>${esc(s.temp)}</span></li>`).join('')}</ul></div>
      <div class="gr-panel"><h2 class="gr-h2">What the label may add</h2>
        <dl class="gr-words">${LABEL_WORDS.map((w) => `<div><dt>${esc(w.word)}${w.wiki ? '<sup>*</sup>' : ''}</dt><dd>${esc(w.text)}</dd></div>`).join('')}</dl>
        <p class="gr-note">Rules from the official technical sheet of the name “Grappa”. <sup>*</sup> As described by it.wikipedia.</p></div>
      <div class="gr-panel gr-wide"><h2 class="gr-h2">${IGS.length} protected names</h2>
        <p class="gr-note">${NATIONAL ? `“${esc(NATIONAL.names[0])}” alone is protected for the whole of Italy: grapes grown and made into wine in Italy, pomace distilled in Italy. ` : ''}${REGIONAL.length} more names in the EU register (as of ${REGISTER_DATE}) belong to one area each. Grappa di Barolo covers only part of Piedmont, so it has no shape on the map.</p>
        <div class="gr-geo"><svg class="gr-map" role="img" aria-label="Areas with their own protected grappa name: ${esc(REGIONAL.map((g) => g.names[0]).join(', '))}"></svg>
          <ul class="gr-igs">${REGIONAL.map(igRow).join('')}</ul></div></div>
      <p class="gr-src">Sources: <a href="${SRC.decree}" target="_blank" rel="noopener">Technical sheet of the geographical indication “Grappa”</a> (ministerial decree of 28 January 2016, Gazzetta Ufficiale) · <a href="${SRC.wiki}" target="_blank" rel="noopener">it.wikipedia: Grappa</a> · <a href="${SRC.register}" target="_blank" rel="noopener">EU register eAmbrosia</a> (names).</p>
    </section></div>`;

  const box = root.querySelector<HTMLElement>('.gr')!;
  const svg = root.querySelector<SVGSVGElement>('.gr-svg')!;
  const stepsEl = root.querySelector<HTMLElement>('.gr-steps')!;
  const card = root.querySelector<HTMLElement>('.gr-card')!;
  const range = root.querySelector<HTMLInputElement>('#gr-months')!;
  const map = root.querySelector<SVGSVGElement>('.gr-map')!;
  const stationEl = new Map([...svg.querySelectorAll<SVGGElement>('[data-st]')].map((g) => [g.dataset.st as Station, g]));

  /** Suwak: kolor destylatu, beczka albo szkło, podświetlony zakres. Karta kroku zostaje nietknięta. */
  function renderAge() {
    const band = bandOf(months), a = AGEING[band];
    box.style.setProperty('--gr-spirit', spirit(months));
    box.dataset.wood = months ? 'yes' : 'no';
    range.value = String(months);
    range.setAttribute('aria-valuetext', `${monthsText(months)}. ${a.word}`);
    root.querySelector('.gr-mval')!.textContent = monthsText(months);
    root.querySelectorAll<HTMLElement>('[data-band]').forEach((el) => el.classList.toggle('is-on', Number(el.dataset.band) === band));
    root.querySelector('.gr-anote')!.textContent = a.note;
  }

  function renderStep() {
    const P = PATHS[pomace];
    const i = P.steps.findIndex((s) => s.station === active), s = P.steps[i];
    stationEl.forEach((g, id) => g.classList.toggle('is-on', id === active));
    stepsEl.querySelectorAll<HTMLButtonElement>('[data-st]').forEach((b) => (b.dataset.st === active ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')));
    card.innerHTML = `<p class="gr-kick">${esc(P.label)} · step ${i + 1} of ${P.steps.length}</p><h2 class="gr-title">${esc(s.title)}</h2>
      <div class="gr-text">${s.text.map((t) => `<p${s.skip ? ' class="gr-muted"' : ''}>${esc(t)}</p>`).join('')}</div>
      <div class="gr-nav"><button type="button" class="gr-btn" data-step="-1" ${i ? '' : 'disabled'}>← Back</button><button type="button" class="gr-btn gr-primary" data-step="1" ${i < P.steps.length - 1 ? '' : 'disabled'}>Next →</button></div>`;
  }

  function renderPath() {
    const P = PATHS[pomace];
    box.dataset.pomace = pomace;
    box.style.setProperty('--gr-pomace', POMACE[pomace]);
    root.querySelectorAll<HTMLButtonElement>('[data-pomace]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pomace === pomace)));
    root.querySelector('.gr-plead')!.textContent = P.lead;
    stationEl.get('vat')!.classList.toggle('is-skip', !!P.steps.find((s) => s.station === 'vat')?.skip);
    renderStep();
  }

  const pick = (st: Station) => { active = st; renderStep(); };
  stationEl.forEach((g, id) => g.addEventListener('click', () => pick(id)));
  stepsEl.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-st]'); if (b) pick(b.dataset.st as Station); });
  card.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-step]');
    if (!b) return;
    const P = PATHS[pomace], dir = Number(b.dataset.step), next = P.steps[P.steps.findIndex((s) => s.station === active) + dir];
    if (!next) return;
    pick(next.station);
    // karta jest przerysowana: fokus wraca na ten sam przycisk, a gdy już nieczynny, na sąsiedni
    const again = card.querySelector<HTMLButtonElement>(`[data-step="${dir}"]`);
    (again?.disabled ? card.querySelector<HTMLButtonElement>(`[data-step="${-dir}"]`) : again)?.focus();
  });
  root.querySelectorAll<HTMLButtonElement>('[data-pomace]').forEach((b) => (b.onclick = () => { pomace = b.dataset.pomace as Pomace; renderPath(); }));
  range.addEventListener('input', () => { months = +range.value; renderAge(); });
  root.querySelectorAll<HTMLButtonElement>('.gr-igs [data-drink]').forEach((b) => (b.onclick = () => ctx.openDrink?.(b.dataset.drink!)));
  root.querySelector<HTMLButtonElement>('.xp-x')!.onclick = close;

  // lista i mapa podświetlają się nawzajem
  const hot = (id: string | null) => root.querySelectorAll<HTMLElement | SVGElement>('[data-ig]').forEach((el) => el.classList.toggle('is-hot', !!id && el.dataset.ig === id));
  const igOf = (e: Event) => (e.target as Element).closest<HTMLElement>('[data-ig]')?.dataset.ig ?? null;
  const geo = root.querySelector<HTMLElement>('.gr-geo')!;
  geo.addEventListener('pointerover', (e) => hot(igOf(e)));
  geo.addEventListener('pointerleave', () => hot(null));
  geo.addEventListener('focusin', (e) => hot(igOf(e)));
  geo.addEventListener('focusout', () => hot(null));
  map.addEventListener('click', (e) => { const g = REGIONAL.find((x) => x.id === igOf(e)); if (g?.drink) ctx.openDrink?.(g.drink.id); });

  let alive = true;
  void Promise.all([loadRegions(), loadProvinces()]).then(([r, p]) => {
    if (!alive) return;
    const regions = r.regions as Geo<RegionProps>[], provinces = p.provinces as Geo<ProvProps>[];
    const W = 300, H = 350;
    map.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const path = geoPath(createProjection().fitExtent([[6, 6], [W - 6, H - 6]], { type: 'FeatureCollection', features: regions }));
    // Trentino i Alto Adige to ten sam region (04): kształt bierzemy z prowincji napoju, gdy je ma
    // kształt tylko dla nazw całego regionu albo prowincji: Grappa di Barolo to część Piemontu, której granic nie mamy
    const shapes = REGIONAL.filter((g) => g.drink).map((g) => {
      const fs: Geo<RegionProps>[] = g.provinces?.length ? provinces.filter((f) => g.provinces!.includes(f.properties.prov_acr)) : regions.filter((f) => f.properties.reg_istat_code === g.region);
      return fs.map((f) => `<path d="${path(f)}" class="gr-area${g.drink ? ' has-card' : ''}${g.id === from?.id ? ' is-focus' : ''}" data-ig="${g.id}"><title>${esc(g.names[0])}</title></path>`).join('');
    });
    map.innerHTML = regions.map((f) => `<path d="${path(f)}" class="gr-reg"/>`).join('') + shapes.join('');
  });

  renderAge();
  renderPath();
  return () => { alive = false; };
};
