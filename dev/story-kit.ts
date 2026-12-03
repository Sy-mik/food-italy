// Wspólne części story na Instagram (dev/*-story.ts).
// Zasada: każde story o daniu ma slajd z profilem smaku. renderStory() go dokleja, jeśli go brakuje,
// a scripts/export-story.mjs przerywa eksport, gdy na stronie nie ma .slide-taste.
import { dishes } from '../src/data';
import { hexSvg, similarDishes } from '../src/taste';

const LABEL = { sweet: 'Sweet', sour: 'Sour', bitter: 'Bitter', salty: 'Salty', umami: 'Umami', rich: 'Richness', heat: 'Heat' };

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
    ${hexSvg(t, undefined, label)}
    <div class="heat"><span>Heat · ${t.heat}</span><span class="dots">${[1, 2, 3, 4, 5].map((k) => `<i class="${k <= t.heat ? 'on' : ''}"></i>`).join('')}</span></div>
    <div class="similar"><p>Closest in taste on the map</p><ul>${sim.map((x) => `<li>${x.name.it}</li>`).join('')}</ul></div>`;
}

/** Wstawia slajdy na stronę. Bez slajdu smaku dokleja go na koniec. */
export function renderStory(dishId: string, slides: string[]) {
  const isTaste = (s: string) => s.includes('class="taste-hex"');
  const all = slides.some(isTaste) ? slides : [...slides, tasteSlide(dishId)];
  document.getElementById('slides')!.innerHTML = all
    .map((s, i) => `<section class="slide${isTaste(s) ? ' slide-taste' : ''}"><div class="frame">${s}</div><p class="count">${i + 1} / ${all.length}</p></section>`)
    .join('');
}
