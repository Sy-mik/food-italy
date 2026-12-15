// Stopka marki na slajdach story i karuzeli (dev/story-kit.ts, dev/carousel-kit.ts): nazwa konta, handle i krótki tekst.
// Wartości przychodzą z adresu strony (?brand=…&handle=…&tagline=…), który ustawiają scripts/export-story.mjs
// i scripts/export-carousel.mjs z flag --brand, --handle i --tagline. Bez nich stopki nie ma: nazwy konta nie wpisujemy w kod.
// Położenie stopki ustala CSS formatu (story.css, carousel.css); skrypty eksportu przerywają się, gdy zachodzi na treść.
import './brand-footer.css';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Parametry stopki z adresu strony; puste pola pomijamy, a handle dostaje „@”, gdy go brakuje. */
export function brandParams(search = location.search) {
  const q = new URLSearchParams(search), get = (k: string) => q.get(k)?.trim() ?? '';
  const handle = get('handle').replace(/^@*/, '');
  return { brand: get('brand'), handle: handle && `@${handle}`, tagline: get('tagline') };
}

/** HTML stopki albo pusty napis, gdy nie podano żadnej wartości. */
export function brandFooter(p = brandParams()): string {
  const parts = [
    p.brand && `<span class="bf-name">${esc(p.brand)}</span>`,
    p.handle && `<span class="bf-handle">${esc(p.handle)}</span>`,
    p.tagline && `<span class="bf-tag">${esc(p.tagline)}</span>`,
  ].filter(Boolean);
  return parts.length ? `<p class="brand-foot">${parts.join('<span class="bf-sep" aria-hidden="true">·</span>')}</p>` : '';
}
