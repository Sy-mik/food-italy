// Lekka część paszportu, ładowana razem z mapą: powiadomienie „nowa pieczątka / nowa odznaka”
// i liczniki pieczątek przy linkach do paszportu. Sam paszport ładuje się dopiero po otwarciu.
import './toast.css';
import { onProgressChange } from '../progress';
import { regionName } from '../strings';
import { BADGES, regionCodes, stampedRegions, unlocked } from './rules';
import { doneTrails } from './trails';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Tekst licznika przy linkach do paszportu, np. „4/20”. */
export const stampCount = () => `${stampedRegions().length}/${regionCodes().length}`;
export const passportHref = (from?: string) => `#explainer/passport${from ? `/${encodeURIComponent(from)}` : ''}`;

let snapStamps = new Set(stampedRegions());
let snapBadges = new Set(BADGES.filter(unlocked).map((b) => b.id));
let snapTrails = new Set(doneTrails().map((t) => t.id));
let el: HTMLElement | null = null;
let timer = 0;

/** `open`: otwiera paszport (na stronie regionu, gdy podany). */
export function initPassportToast(open: (href: string) => void) {
  onProgressChange(() => {
    document.querySelectorAll<HTMLElement>('[data-pp-count]').forEach((n) => (n.textContent = stampCount()));
    const stamps = new Set(stampedRegions()), badges = new Set(BADGES.filter(unlocked).map((b) => b.id));
    const newStamps = [...stamps].filter((c) => !snapStamps.has(c));
    const newBadges = BADGES.filter((b) => badges.has(b.id) && !snapBadges.has(b.id));
    const trails = doneTrails(), newTrails = trails.filter((t) => !snapTrails.has(t.id));
    snapStamps = stamps; snapBadges = badges; snapTrails = new Set(trails.map((t) => t.id));
    // w otwartym paszporcie pieczątka „uderza” na stronie, więc powiadomienie byłoby zbędne
    if (document.documentElement.classList.contains('xp-open')) return;
    if (!newStamps.length && !newBadges.length && !newTrails.length) return;
    const region = newStamps[0];
    show(`${newStamps.map((c) => `<p><b>NEW STAMP</b><span>${esc(regionName(c))} is in your passport.</span></p>`).join('')}
      ${newBadges.map((b) => `<p><b>BADGE</b><span>${esc(b.it)} <small>${esc(b.en)}</small></span></p>`).join('')}
      ${newTrails.map((t) => `<p><b>TRAIL DONE</b><span>${esc(t.it)} <small>${esc(t.en)}</small></span></p>`).join('')}`,
      passportHref(region ?? (newTrails[0] ? `trail-${newTrails[0].id}` : undefined)), open);
  });
}

function show(html: string, href: string, open: (href: string) => void) {
  el?.remove();
  clearTimeout(timer);
  el = document.createElement('div');
  el.className = 'pp-toast';
  el.setAttribute('role', 'status');
  el.innerHTML = `<span class="pp-toast-ink" aria-hidden="true">✦</span><div>${html}</div>
    <a class="pp-toast-open" href="${href}">Open passport</a><button type="button" class="pp-toast-x" aria-label="Dismiss">×</button>`;
  document.body.append(el);
  const node = el;
  const hide = () => { node.classList.add('out'); setTimeout(() => node.remove(), 250); if (el === node) el = null; };
  node.querySelector<HTMLButtonElement>('.pp-toast-x')!.onclick = hide;
  node.querySelector<HTMLAnchorElement>('.pp-toast-open')!.onclick = (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault(); hide(); open(href);
  };
  timer = window.setTimeout(hide, 6500);
}
