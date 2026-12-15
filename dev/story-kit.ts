// Wspólne części story na Instagram (dev/*-story.ts).
// Zasada: każde story o daniu ma slajd z profilem smaku. renderStory() go dokleja, jeśli go brakuje,
// a scripts/export-story.mjs przerywa eksport, gdy na stronie nie ma .slide-taste.
// Wyjątek: story o temacie bez dania (np. o module objaśnień) deklaruje to sama, renderStory(null, slides, { noTaste: true });
// wtedy body ma data-taste="none" i eksport nie wymaga slajdu smaku. Story o daniu (dishId) tej opcji użyć nie może.
// Proporcje z adresu strony: ?ratio=9:16 (1080×1920, domyślnie) albo ?ratio=4:5 (1080×1350, karuzela w kanale, ramka
// i stopka jak w karuzelach, dev/story.css); adres składa scripts/export-story.mjs z flagi --ratio.
// Stopka marki (dev/brand-footer.ts) pojawia się na każdym slajdzie, gdy adres strony ma ?brand=…, ?handle=… albo ?tagline=…
// Po wstawieniu slajdów body dostaje data-ready (albo data-error z opisem błędu), na co czeka skrypt eksportu.
import { dishes } from '../src/data';
import { similarDishes } from '../src/taste';
import { hexSvg, type HexAxis } from '../src/hex';
import { KINDS, PRODUCE } from '../src/explainers/seasons/data';
import { GLYPH } from '../src/explainers/seasons/glyphs';
import { nutritionOf, shownBadges } from '../src/seasons/nutrition-html';
import { brandFooter } from './brand-footer';

const LABEL = { sweet: 'Sweet', sour: 'Sour', bitter: 'Bitter', salty: 'Salty', umami: 'Umami', rich: 'Richness', heat: 'Heat' };
type Axis = keyof typeof LABEL;
const AXES = Object.keys(LABEL) as Axis[];
const HEX: HexAxis[] = AXES.filter((k) => k !== 'heat').map((key) => ({ key, label: LABEL[key] }));
const MORE: Record<Axis, string> = { sweet: 'sweeter', sour: 'more sour', bitter: 'more bitter', salty: 'saltier', umami: 'more savoury', rich: 'richer', heat: 'hotter' };
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const heatRow = (heat: number, cls = '', name = '') =>
  `<div class="heat ${cls}"><span>${name ? `${esc(name)} · ` : ''}Heat · ${heat}</span><span class="dots">${[1, 2, 3, 4, 5].map((k) => `<i class="${k <= heat ? 'on' : ''}"></i>`).join('')}</span></div>`;
const dots = (n: number, cls = '') => `<span class="dots ${cls}">${[1, 2, 3, 4, 5].map((k) => `<i class="${k <= n ? 'on' : ''}"></i>`).join('')}</span>`;
const host = (u: string) => u.replace(/^https?:\/\/(www\.)?/, '').split('/')[0];

/** Slajd z profilem smaku dania (ten sam sześciokąt co w karcie dania) i z najbliższymi smakowo daniami z mapy. */
export function tasteSlide(dishId: string): string {
  const d = dishes.find((x) => x.id === dishId);
  if (!d) throw new Error(`Nie ma dania ${dishId}`);
  if (!d.taste) throw new Error(`Danie ${dishId} nie ma profilu smaku (pole "taste"), a story go wymaga`);
  const t = d.taste;
  const sim = similarDishes(d);
  const label = `${d.name.it}: ` + (Object.keys(LABEL) as (keyof typeof LABEL)[]).map((k) => `${LABEL[k]} ${t[k]} of 5`).join(', ');
  return `<p class="kicker">Taste profile · estimated, 0 to 5</p>
    <h1 class="h-taste">How it <em>tastes</em></h1>
    ${hexSvg(t, HEX, undefined, label)}
    ${heatRow(t.heat)}
    <div class="similar"><p>Closest in taste on the map</p><ul>${sim.map((x) => `<li>${x.name.it}</li>`).join('')}</ul></div>`;
}

/** Slajd produktu sezonowego (moduł Seasons, krok S8): pasek 12 miesięcy, odznaki i profil smaku z karty produktu.
 *  Produkt z wariantem sezonowym dostaje dwa nałożone profile, zdanie `why` i źródła; reguła różnic jak na stronie (2+ punkty). */
export function seasonSlide(productId: string, month: number): string {
  const p = PRODUCE.find((x) => x.id === productId);
  if (!p) throw new Error(`Nie ma produktu ${productId}`);
  if (!p.taste) throw new Error(`Produkt ${productId} nie ma profilu smaku, a slajd go wymaga`);
  const t = p.taste, v = p.variant, kind = KINDS[p.kind];
  const span = (ms: number[]) => ms.map((m) => MONTHS[m - 1].slice(0, 3)).join(', ');
  const status = p.peak.includes(month) ? 'At its best' : p.months.includes(month) ? 'In season' : 'Out of season';
  const a = { name: v ? v.baseLabel : `${p.name} at its peak`, taste: t };
  const b = v ? { name: v.label, taste: v.taste } : undefined;
  const describe = (s: { name: string; taste: typeof t }) => `${s.name}: ` + AXES.map((k) => `${LABEL[k]} ${s.taste[k]} of 5`).join(', ');
  let diff = '';
  if (b) {
    const big = AXES.map((k) => ({ k, d: a.taste[k] - b.taste[k] })).filter((x) => Math.abs(x.d) >= 2);
    const side = (n: string, sign: number) => { const ks = big.filter((x) => Math.sign(x.d) === sign).map((x) => MORE[x.k]); return ks.length ? `<b>${esc(n)}</b> is ${ks.join(', ')}.` : ''; };
    diff = big.length ? [side(a.name, 1), side(b.name, -1)].filter(Boolean).join(' ') : 'Close profiles: the estimates differ by one point per axis, within the margin of the estimate.';
  }
  const year = MONTHS.map((n, i) => `<i class="${p.months.includes(i + 1) ? 'in' : ''}${p.peak.includes(i + 1) ? ' pk' : ''}${i + 1 === month ? ' cur' : ''}">${n[0]}</i>`).join('');
  const srcs = [...new Set([...(v?.sources ?? []), ...p.sources].map(host))];
  // odznaki żywieniowe jak w karcie produktu (bez białka przy produktach), na 100 g; przy nich obowiązkowy cytat CREA
  const nut = nutritionOf('produce:' + p.id);
  // „High unsaturated fat” obejmuje „monounsaturated”: na slajdzie zostaje jedna odznaka tłuszczu, żeby wiersz się zmieścił
  const all = nut ? shownBadges(nut) : [];
  const nb = all.some((x) => x.key === 'ufa') ? all.filter((x) => x.key !== 'mufa') : all;
  const nutLine = nb.length ? `<p class="s-nut"><span class="s-nut-h">Per 100 g</span>${nb.map((x) => `<span class="nut-badge${x.level === 'high' ? ' hi' : ''}">${esc(x.label)}</span>`).join('')}</p>` : '';
  return `<p class="kicker">${status} · ${MONTHS[month - 1]}</p>
    <div class="s-head"><svg class="s-disc" viewBox="-10 -10 20 20" aria-hidden="true"><circle r="9.5" fill="${kind.hex}"/>${GLYPH[p.glyph] ?? ''}</svg>
      <div><h1 class="h-season">${esc(p.name)}</h1><p class="s-it">${esc(p.it)} · ${esc(p.place)}</p></div></div>
    <div class="s-year" style="--c:${kind.hex}">${year}</div>
    <p class="s-badges">${(p.tags ?? []).map((x) => `<span class="badge badge-doc">${esc(x)}</span>`).join('')}<span class="s-when"><b>Best:</b> ${span(p.peak)}</span><span class="s-est">Taste estimated, 0 to 5</span></p>
    ${b ? `<p class="s-legend"><span><i class="sw"></i>${esc(a.name)}</span><span><i class="sw sw-b"></i>${esc(b.name)}</span></p>` : ''}
    ${hexSvg(t, HEX, b?.taste, 'Estimated taste profile. ' + describe(a) + (b ? `. Compared with ${describe(b)}` : ''))}
    ${t.heat || b?.taste.heat ? `<div class="heat"><span>Heat</span>${dots(t.heat)}${b ? `<span>·</span>${dots(b.taste.heat, 'heat-b')}` : ''}</div>` : ''}
    ${b ? `<p class="s-why">${esc(v!.why)}</p><p class="s-diff">${diff}</p>` : p.aroma ? `<p class="s-why"><b>Aroma.</b> ${esc(p.aroma)}</p>` : `<p class="s-why">${esc(p.text)}</p>`}
    ${nutLine}
    <p class="s-src">Sources: ${srcs.join(', ')}${nb.length ? `. Nutrition: CREA 2019${nut!.match === 'generic' ? ` (${esc(nut!.source.name.toLowerCase())})` : ''}, EU Reg. 1924/2006` : ''}</p>`;
}

/** Proporcje slajdu: wysokość przy szerokości 1080. */
const RATIOS = { '9:16': 1920, '4:5': 1350 } as const;

/** Wstawia slajdy na stronę. Bez slajdu smaku dokleja slajd dania `dishId` na koniec (story bez dania: null, wtedy slajd
 *  smaku musi już być). `noTaste`: story o temacie bez dania, bez wymogu slajdu smaku (tylko przy dishId = null). */
export function renderStory(dishId: string | null, slides: string[], opts: { noTaste?: boolean } = {}) {
  try {
    const ratio = new URLSearchParams(location.search).get('ratio') ?? '9:16';
    if (!(ratio in RATIOS)) throw new Error(`Nieznane proporcje ${ratio}: dostępne ${Object.keys(RATIOS).join(', ')}`);
    document.body.dataset.ratio = ratio.replace(':', 'x');
    const isTaste = (s: string) => s.includes('class="taste-hex"');
    if (opts.noTaste && dishId) throw new Error(`Story o daniu ${dishId} ma slajd smaku: noTaste tylko dla story bez dania (dishId = null)`);
    if (!opts.noTaste && !slides.some(isTaste) && !dishId) throw new Error('Story bez slajdu smaku i bez dania (story o temacie bez dania: { noTaste: true })');
    const all = opts.noTaste || slides.some(isTaste) ? slides : [...slides, tasteSlide(dishId!)];
    if (opts.noTaste) document.body.dataset.taste = 'none';
    const foot = brandFooter();
    document.getElementById('slides')!.innerHTML = all
      .map((s, i) => `<section class="slide${isTaste(s) ? ' slide-taste' : ''}${foot ? ' has-foot' : ''}"><div class="frame">${s}</div>${foot}<p class="count">${i + 1} / ${all.length}</p></section>`)
      .join('');
    document.body.dataset.ready = '1';
  } catch (e) {
    document.body.dataset.error = e instanceof Error ? e.message : String(e);
    throw e;
  }
}
