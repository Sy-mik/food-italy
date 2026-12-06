// Cellar book (docs/PLAN-WINA.md krok 8): książka postępu w napojach, strona na region z pieczątkami kanonu.
// Własne, krótkie reguły zamiast parametryzacji paszportu dań (src/passport/ jest związany z daniami): bez odznak i rang.
// Rama jak plansze objaśnień (.xp-overlay, .xp-bar, .xp-x z src/explainers/explainer.css), bez ich ładowarki.
import '../explainers/explainer.css';
import { regionName } from '../strings';
import { drinks, drinkLook, type DrinkEntry } from './data';
import { lookName } from './stamp';
import { stampOf } from './panel';
import { canonAll, canonOf, markOf, regionCodes, tally, triedAt } from './progress';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const date = (t?: number) => (t ? new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '');

export interface CellarCtx { onDrink: (d: DrinkEntry) => void; onRegion: (code: string) => void; onClose: () => void }

function slot(d: DrinkEntry) {
  const m = markOf(d.id);
  const sub = m === 'tried' ? (date(triedAt(d.id)) || 'Tried') : m === 'want' ? '☆ On your list' : 'Not yet';
  return `<li><button type="button" class="cb-slot ${m ?? 'none'}" data-drink="${esc(d.id)}" aria-label="${esc(d.name.it)}: ${m === 'tried' ? 'tried' : m === 'want' ? 'on your list' : 'not tried yet'}">
    ${stampOf(d, 64)}<span class="cb-name">${esc(d.name.it)}</span><small>${esc(lookName(drinkLook(d)))}</small><span class="cb-sub">${esc(sub)}</span></button></li>`;
}

function pageHtml(code: string) {
  const canon = canonOf(code), t = tally(canon);
  // oznaczone spoza kanonu też mają miejsce na stronie regionu, ale nie liczą się do licznika
  const extra = drinks.filter((d) => !d.canon && d.region === code && markOf(d.id));
  return `<h2 class="cb-h2">${esc(regionName(code))} <small>${t.tried} of ${t.total} tried</small></h2>
    <ul class="cb-slots">${canon.map(slot).join('')}</ul>
    ${extra.length ? `<h3 class="cb-h3">Also marked here, outside the canon</h3><ul class="cb-slots">${extra.map(slot).join('')}</ul>` : ''}
    <p class="cb-actions"><button type="button" class="wine-link cb-map" data-region="${code}">Show ${esc(regionName(code))} on the map</button></p>`;
}

let active: { close: () => void; render: () => void } | null = null;
export const cellarOpen = () => !!active;
/** Przerysowanie po zmianie znaczników (np. w innej karcie przeglądarki). */
export const refreshCellar = () => active?.render();
export const closeCellar = () => active?.close();

/** Otwiera Cellar book na stronie regionu `code` (domyślnie pierwszy region z czymś spróbowanym albo Piemont). */
export function openCellar(code: string | undefined, ctx: CellarCtx) {
  const codes = regionCodes();
  let page = code && codes.includes(code) ? code : codes.find((c) => tally(canonOf(c)).tried) ?? codes[0];
  if (active) { active.close(); }
  const root = document.createElement('div');
  root.className = 'xp-overlay cellar';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-label', 'Cellar book');
  const siblings = [...document.body.children].filter((c): c is HTMLElement => c instanceof HTMLElement && !c.inert);
  siblings.forEach((c) => (c.inert = true));
  document.body.append(root);
  document.documentElement.classList.add('xp-open');

  const render = () => {
    const all = tally(canonAll());
    root.innerHTML = `<header class="xp-bar cb-top"><div><p class="xp-kicker">Drinks</p><h1 class="xp-h1">Cellar book</h1></div>
        <p class="cb-sum"><b>${all.tried}</b> of ${all.total} tried${all.want ? ` · ${all.want} on your list` : ''}. Mark a drink “Tried it” on its card to fill the page.</p>
        <button type="button" class="xp-x" aria-label="Close">✕<span> Close</span></button></header>
      <div class="cb-body">
        <nav class="cb-tabs" aria-label="Regions">${codes.map((c) => { const t = tally(canonOf(c)); return `<button type="button" data-page="${c}" aria-pressed="${c === page}" class="${t.tried === t.total ? 'full' : t.tried ? 'some' : ''}"><span>${esc(regionName(c))}</span><b>${t.tried}/${t.total}</b></button>`; }).join('')}</nav>
        <section class="cb-page" aria-live="polite">${pageHtml(page)}</section>
      </div>
      <p class="cb-note">The canon is five drinks per region (all of them where there are fewer): up to three wines, DOCG first, then up to two other drinks, geographical indications before brands. ${responsiblyText}</p>`;
    root.querySelector<HTMLButtonElement>('.xp-x')!.onclick = () => close();
    root.querySelectorAll<HTMLButtonElement>('[data-page]').forEach((b) => (b.onclick = () => { page = b.dataset.page!; history.replaceState(null, '', `#cellar/${page}`); render(); root.querySelector<HTMLElement>(`[data-page="${page}"]`)?.focus(); }));
    root.querySelectorAll<HTMLButtonElement>('[data-drink]').forEach((b) => (b.onclick = () => { const d = drinks.find((x) => x.id === b.dataset.drink)!; close(false); ctx.onDrink(d); }));
    root.querySelectorAll<HTMLButtonElement>('[data-region]').forEach((b) => (b.onclick = () => { close(false); ctx.onRegion(b.dataset.region!); }));
  };
  const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopImmediatePropagation(); e.preventDefault(); close(); } };
  /** `notify`: false, gdy zamykamy, bo otwieramy coś innego (karta, region) i to ono ustawi adres. */
  function close(notify = true) {
    window.removeEventListener('keydown', onKey, true);
    root.remove();
    siblings.forEach((c) => (c.inert = false));
    document.documentElement.classList.remove('xp-open');
    active = null;
    if (notify) ctx.onClose();
  }
  window.addEventListener('keydown', onKey, true);
  active = { close: () => close(), render };
  render();
  history.replaceState(null, '', `#cellar/${page}`);
  root.querySelector<HTMLElement>('.xp-x')?.focus();
}

const responsiblyText = 'Enjoy responsibly.';
