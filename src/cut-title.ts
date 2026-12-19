import './cut-title.css';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
/** Tytuł z wyciętych liter (docs/KARTA-PAPIER.md, zasada 5): każda litera na własnym skrawku, słowa nie łamią się
 *  w środku. Nagłówek musi mieć aria-label z całą nazwą. Wspólny dla karty miejsca i panelu regionu. */
export const cutTitle = (name: string) => name.split(' ').map((w) => `<span class="fm-w">${[...w].map((c) => `<i aria-hidden="true">${esc(c)}</i>`).join('')}</span>`).join(' ');
