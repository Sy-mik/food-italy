// Wspólna rama scen dużej karty Kampanii (B-202, 21 grudnia 2026): ten sam układ co w scenach Sardynii (gavoi.ts):
// pole 320 × 200, trzy filtry cienia (fm-lay: arkusz papieru, fm-obj: przedmiot, fm-sky: pas nieba) i pięć arkuszy
// `<g data-layer="0…4">` (0 = niebo, 4 = pas z przodu), które karta rozcina na pop-up (card.ts, popUp).

/** Atrybuty filtrów cienia dla sceny o identyfikatorze `u`. */
export const fx = (u: string) => ({ L: `filter="url(#fm-lay-${u})"`, O: `filter="url(#fm-obj-${u})"`, S: `filter="url(#fm-sky-${u})"` });

/** Chmura z cieniem: środek w (x, y), `d` przesuwa fazę dryfu. */
export const cloud = (x: number, y: number, s: number, d: number) => `<g transform="translate(${x} ${y}) scale(${s})"><g class="a-ripple" style="animation-delay:${d}s;animation-duration:9s">
  <path fill="#a9c3cf" transform="translate(.8 1)" d="M-20 0c0-4 4-6 8-5 2-5 9-6 13-2 3-3 9-2 10 2 4-1 9 2 9 5z"/><path class="c-white" d="M-20 0c0-4 4-6 8-5 2-5 9-6 13-2 3-3 9-2 10 2 4-1 9 2 9 5z"/></g></g>`;

/** Scena z pięciu arkuszy (tablica `layers` ma 5 elementów: od nieba do pasa z przodu). */
export const shell = (u: string, label: string, layers: string[]) => `<svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${label}">
  <defs>
    <filter id="fm-lay-${u}" x="-5%" y="-20%" width="110%" height="140%"><feDropShadow dx="0" dy="-.7" stdDeviation="1.3" flood-color="#0e1e28" flood-opacity=".45"/></filter>
    <filter id="fm-obj-${u}" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx=".8" dy=".6" stdDeviation=".8" flood-color="#10140a" flood-opacity=".45"/></filter>
    <filter id="fm-sky-${u}" x="-5%" y="-30%" width="110%" height="160%"><feDropShadow dx="0" dy="-.5" stdDeviation="1.2" flood-color="#2a4050" flood-opacity=".18"/></filter>
    <radialGradient id="fm-sun-${u}"><stop offset="0" stop-color="#fffbe6" stop-opacity=".95"/><stop offset=".35" stop-color="#fff1c0" stop-opacity=".45"/><stop offset="1" stop-color="#fff1c0" stop-opacity="0"/></radialGradient>
  </defs>
  <g class="vig scene">${layers.map((l, i) => `<g data-layer="${i}">${l}</g>`).join('')}</g></svg>`;
