// Karuzele modułów objaśnień na kanał (B-112, Q-003 E6): dev/<moduł>-carousel.ts składa slajdy z danych i komponentów
// modułu (src/explainers/<moduł>), bez nowej grafiki i bez kopiowania danych, a ten plik wstawia je w slajdy 4:5
// (1080×1350) z ramką i stopką marki jak karuzele okolic (dev/carousel.css, dev/brand-footer.ts).
// Ustawienia z adresu strony, który składa scripts/export-carousel.mjs: ?ratio=4:5|3:4 (domyślnie 4:5), stopka z
// ?brand=…&handle=…&tagline=…. Moduły mają teksty tylko po angielsku, więc ?lang inne niż en przerywa eksport.
// Na końcu, gdy obrazy na slajdach są gotowe, body dostaje data-ready (albo data-error z opisem błędu), na co czeka
// skrypt eksportu.
// Eksport: npm run export:carousel -- <moduł> (np. roman-pasta); skrypt przerywa się, gdy treść wychodzi poza .frame.
import { brandFooter } from './brand-footer';

const RATIOS = ['4:5', '3:4'] as const;

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Miejsce na węzeł DOM (np. SVG modułu), który `mount` wstawia po zbudowaniu slajdów. */
export const slot = (id: string, cls = '') => `<span data-slot="${id}"${cls ? ` class="${cls}"` : ''}></span>`;

export interface ModuleSlides {
  /** Zawartość .frame każdego slajdu (HTML). */
  slides: string[];
  /** Klasa głównego elementu modułu (np. "ag"), dodawana do każdego .frame: daje zmienne kolorów odznak modułu. */
  root?: string;
  /** Węzły DOM do wstawienia w miejsca slot(id). */
  nodes?: Record<string, Node>;
  /** Wołane po wstawieniu slajdów, przed body[data-ready]: rysunek, który potrzebuje miejsca na stronie (mapa z papieru,
   *  dev/region-carousel.ts); `box` to #slides. */
  after?: (box: HTMLElement) => void | Promise<void>;
}

/** Buduje slajdy w #slides i ustawia body[data-ready] albo body[data-error]. */
export async function renderModuleCarousel(build: () => ModuleSlides | Promise<ModuleSlides>) {
  try {
    const q = new URLSearchParams(location.search), ratio = q.get('ratio') ?? '4:5', lang = q.get('lang') ?? 'en';
    if (!(RATIOS as readonly string[]).includes(ratio)) throw new Error(`Nieznane proporcje ${ratio}: dostępne ${RATIOS.join(', ')}`);
    if (lang !== 'en') throw new Error(`Karuzele modułów mają tylko teksty angielskie (pola en), a nie ${lang}`);
    document.documentElement.lang = 'en';
    document.body.dataset.ratio = ratio.replace(':', 'x');
    const { slides, root = '', nodes = {}, after } = await build();
    const foot = brandFooter();
    const box = document.getElementById('slides')!;
    box.innerHTML = slides.map((s, i) => `<section class="slide" data-n="${i + 1}"><div class="frame ${root}">${s}</div>${foot}</section>`).join('');
    for (const [id, node] of Object.entries(nodes)) {
      const at = box.querySelector(`[data-slot="${id}"]`);
      if (!at) throw new Error(`Brak miejsca slot("${id}") na slajdach`);
      if (at.className && node instanceof Element) node.classList.add(...at.className.split(' '));
      at.replaceWith(node);
    }
    const left = box.querySelector('[data-slot]');
    if (left) throw new Error(`Puste miejsce slot("${(left as HTMLElement).dataset.slot}") na slajdach`);
    await after?.(box);
    // obrazy (np. ilustracje dań) muszą być gotowe przed zrzutem
    await Promise.all([...box.querySelectorAll('img')].map((im) => im.decode().catch(() => { throw new Error(`Obraz ${im.src} się nie wczytał`); })));
    document.body.dataset.ready = '1';
  } catch (e) {
    document.body.dataset.error = e instanceof Error ? e.message : String(e);
    throw e;
  }
}
