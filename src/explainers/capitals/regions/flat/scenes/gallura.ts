// Scena dużej karty dla miejsca Gallura (regions/flat, tag gallura w cities/cagliari.ts): weselny obiad przed stazzo wśród
// granitowych głazów i dębów korkowych. Ten sam papierowy styl co pozostałe sceny (../art.ts, ./cabras.ts, ./gavoi.ts,
// ./barbagia.ts, ./ogliastra.ts): pole 320 × 200, warstwy papieru z cieniem (fm-lay), przedmioty z cieniem (fm-obj), kolory
// klasami c-* z flat.css tam, gdzie paleta je ma. Wprost wpisane są kolory, których w palecie nie ma: pasy nieba, góry
// i wzgórza w mgle, dalekie głazy, kora dębu nad zdartym korkiem, blacha formy, wino, a także drobne kreski (spoiny, dachówki) i cienie.
// Ruch wyłącznie klasami a-* (bez animacji budowania, scena stoi gotowa): chorągiewki na sznurku łopoczą (a-flag), korony
// dębów chwieją się (a-sway), z komina i z gorących form idzie para (a-smoke), chmury dryfują (a-ripple), krążą ptaki
// (a-bob), gość wznosi toast (a-graze). Ruchome elementy stoją poza filtrami cienia; a-* nigdy na elemencie z własnym
// transform.
// Treść jak w tagu gallura: gospodarstwo wśród granitowych głazów i dębów korkowych (pnie ze zdartym korkiem, jak na
// winiecie mapy) i weselny stół (fakt „Wedding dish”: a li coi); zuppa gallurese pieczona w blasze (fakt „Not a soup”):
// warstwy czerstwego chleba nasączonego rosołem z baraniny i ser między nimi, z wierzchu zapieczona; kobieta niesie gorącą
// blachę, na stole druga z wykrojonym kawałkiem, w którym widać warstwy.

/** Popiersie gościa za stołem, twarzą do widza, środek talii w (0, 0): tułów (klasa), głowa, nakrycie głowy (ścieżka);
 *  `back` rysuje się za głową (welon). */
const guest = (body: string, head: string, back = '') => `${back}<path class="${body} o" d="M-6.6 10l.6-24c.8-3 11.2-3 12 0l.6 24z"/><circle class="c-pork o" cy="-19" r="4.6"/>${head}`;
const SCARF = '<path class="c-dark o" d="M-5.4-19c-.4-4.8 2.2-7.6 5.4-7.6s5.8 2.8 5.4 7.6l-1 7-1.4-.4.2-6.4c-.4-2-1.6-3-3.2-3s-2.8 1-3.2 3l.2 6.4-1.4.4z"/>';
const BERRITTA = '<path class="c-dark o" d="M-4.8-21.4c0-4 9.6-4 9.6 0 2.2-1.6 5-2.6 6.6.6l-3 1.6c-1-1.2-2.2-1.6-3.6-1.2z"/>';
const HAIR = '<path class="c-dark o" d="M-4.6-20.6c0-4 2-5.8 4.6-5.8s4.6 1.8 4.6 5.8c-1.2-1.6-2.6-2.4-4.6-2.4s-3.4.8-4.6 2.4z"/>';
/** welon panny młodej: za głową i ramionami, a na włosach wianek */
const VEIL = '<path class="c-white o" d="M-6-20c0-5.4 2.6-8 6-8s6 2.6 6 8l3.4 22H-9.4z"/>';
const WREATH = '<path class="c-dark o" d="M-4.6-20.6c0-4 2-5.8 4.6-5.8s4.6 1.8 4.6 5.8c-1.2-1.6-2.6-2.4-4.6-2.4s-3.4.8-4.6 2.4z"/><circle class="c-red" cx="-3.4" cy="-24" r="1.1"/><circle class="c-straw" cx="0" cy="-25.6" r="1.1"/><circle class="c-red" cx="3.4" cy="-24" r="1.1"/>';

export function sceneGallura(u: string): string {
  const L = `filter="url(#fm-lay-${u})"`, O = `filter="url(#fm-obj-${u})"`, S = `filter="url(#fm-sky-${u})"`;
  const puff = (x: number, y: number, d: number, r = 2.4) => `<circle class="c-white a-smoke" style="animation-delay:${d}s" cx="${x}" cy="${y}" r="${r}" opacity=".85"/>`;
  const bird = (x: number, y: number, s: number, d: number) => `<g transform="translate(${x} ${y}) scale(${s})"><g class="a-bob" style="animation-delay:${d}s"><path class="l" d="M-5 0q2.5-3 5 0 2.5-3 5 0"/></g></g>`;
  const cloud = (x: number, y: number, s: number, d: number) => `<g transform="translate(${x} ${y}) scale(${s})"><g class="a-ripple" style="animation-delay:${d}s;animation-duration:10s">
    <path fill="#a9c3cf" transform="translate(.8 1)" d="M-20 0c0-4 4-6 8-5 2-5 9-6 13-2 3-3 9-2 10 2 4-1 9 2 9 5z"/><path class="c-white" d="M-20 0c0-4 4-6 8-5 2-5 9-6 13-2 3-3 9-2 10 2 4-1 9 2 9 5z"/></g></g>`;
  // granitowy głaz z tafoni (wydrążeniami); podstawa w (0, 0)
  const boulder = (x: number, y: number, s: number) => `<g ${O} transform="translate(${x} ${y}) scale(${s})"><path class="c-granite o" d="M-20 0c-3-12 2-22 12-24 6-6 18-5 22 2 8 2 11 12 8 22z"/>
    <path class="c-granite2 o" d="M-8-16c2-3 6-3 7 0s-2 5-4 5-4-2-3-5zM8-19c2-2 5-1 5 1s-3 4-5 3zM14-8c1-1.4 3-1.2 3 .6s-2 2-3 1z"/><path d="M-16-6c6 2 14 2 24 0" stroke="#c4b6a2" stroke-width=".8" fill="none"/></g>`;
  // chorągiewki na sznurku między dębem a dachem: każda wisi z łopoczącą flagą (a-flag kołysze od brzegu przy sznurku)
  const flags = Array.from({ length: 13 }, (_, i) => {
    const t = (i + 0.5) / 13, x = 126 + (268 - 126) * t, y = 104 + (112 - 104) * t + 22 * t * (1 - t) * 1.6;
    const c = ['c-red', 'c-white', 'c-straw', 'c-green'][i % 4];
    return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(90)"><path class="${c} o a-flag" style="animation-delay:${-i * 0.23}s" d="M0-3.4l7 3.4-7 3.4z"/></g>`;
  }).join('');
  // talerz z porcją: warstwy chleba i sera
  const plate = (x: number, y: number, food: boolean) => `<ellipse class="c-white o" cx="${x}" cy="${y}" rx="6.4" ry="1.8"/><ellipse fill="#e6dccb" cx="${x}" cy="${y - 0.2}" rx="4" ry="1"/>${food ? `<path class="c-straw o" d="M${x - 3} ${y - 0.6}v-2.4h6v2.4z"/><path class="c-cheese" d="M${x - 3} ${y - 1.8}h6v.8h-6z"/>` : ''}`;
  const glass = (x: number, y: number) => `<path class="c-white o" opacity=".9" d="M${x - 1.2} ${y}v-4.4h2.4V${y}z"/><path fill="#7a1f2b" d="M${x - 1} ${y - 0.2}v-2h2v2z"/>`;

  return `<svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Paper-cut scene: a wedding lunch in Gallura outside a granite farmhouse among granite boulders and cork oaks with their cork stripped, bunting overhead, guests and the bride and groom at a long table, a woman carrying a hot baking tin of zuppa gallurese and a second tin on the table cut open to show its layers of bread and cheese">
  <defs>
    <filter id="fm-lay-${u}" x="-5%" y="-20%" width="110%" height="140%"><feDropShadow dx="0" dy="-.7" stdDeviation="1.3" flood-color="#0e1e28" flood-opacity=".45"/></filter>
    <filter id="fm-obj-${u}" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx=".8" dy=".7" stdDeviation=".8" flood-color="#10140a" flood-opacity=".45"/></filter>
    <filter id="fm-sky-${u}" x="-5%" y="-30%" width="110%" height="160%"><feDropShadow dx="0" dy="-.5" stdDeviation="1.2" flood-color="#2a4050" flood-opacity=".18"/></filter>
  </defs>
  <g class="vig scene">
  <g data-layer="0">
  <rect width="320" height="200" fill="#6fa3c6"/>
  <path ${S} fill="#88b5d0" d="M0 26c40-3 80 2 120 0s80-4 120-1 60 3 80 0v174H0z"/>
  <path ${S} fill="#a4c6d8" d="M0 46c30-3 70 2 110-1s90-3 130 0 60 3 80 0v154H0z"/>
  <path ${S} fill="#c4d8de" d="M0 64c40-2 80 2 120 0s80-3 120 0 60 2 80-1v136H0z"/>
  ${cloud(70, 28, 1, 0)}${cloud(196, 20, 0.8, -4)}
  ${bird(150, 36, 1, 0)}${bird(164, 30, 0.8, -1.3)}
  </g><g data-layer="1">
  <path ${L} fill="#a3adbd" d="M0 92c14-6 26-14 38-14l8-8 8 6 10-10 10 8c12 0 22 8 34 12 10-4 22-12 34-14l8-10 10 8 10-6 12 10c12 2 22 8 34 10 14-4 26-10 40-10l14 6 22-2v122H0z"/>
  </g><g data-layer="2">
  <path ${L} fill="#8d9a68" d="M0 108C30 102 60 100 90 103S150 110 180 106 240 98 270 100 310 106 320 104V200H0z"/>
  ${([[30, 104], [70, 102], [176, 104], [206, 101], [232, 99]] as const).map(([x, y]) => `<path fill="#c9c0b0" d="M${x - 6} ${y}c0-4 2-6 6-6s6 2 6 6z"/>`).join('')}
  </g><g data-layer="3">
  <path ${L} class="c-straw" d="M0 122C40 118 80 118 120 120S200 116 240 118 300 122 320 120V200H0z"/>
  <g ${O} transform="translate(152 128)"><path fill="#7b6a55" d="M-1.6 0l.4-12h2.4l.4 12z"/><path class="c-cork o" d="M-1.6 0l.2-6h2.8l.2 6z"/></g>
  <path class="c-green2 o a-sway" style="animation-delay:-2s" d="M140 118c-4-6 0-12 6-11 2-6 12-6 14 0 6-1 8 6 5 10-3 3-22 4-25 1z"/>
  <g ${O}>
    <path class="c-granite o" d="M18 140v-28h112v28z"/>
    ${[116, 122, 128, 134].map((y, r) => Array.from({ length: 9 }, (_, i) => `<rect class="${(i + r) % 3 ? 'c-granite2' : 'c-stone'} o" x="${19 + i * 12.3 + (r % 2) * 5}" y="${y - 2}" width="${Math.min(9 + ((i + r) % 3), 129.4 - (19 + i * 12.3 + (r % 2) * 5)).toFixed(1)}" height="4.6" rx="1.4"/>`).join('')).join('')}
    <path class="c-roof o" d="M14 113l8-13h104l8 13z"/><path d="M28 113l4-13M44 113l2-13M60 113l1-13M76 113v-13M92 113l1-13M108 113l2-13M122 113l4-13" stroke="#9c4f2e" stroke-width=".8"/>
    <path class="c-granite2 o" d="M104 101v-11h8v11z"/>
    <path class="c-dark o" d="M58 140v-16h11v16z"/><path class="c-wood o" d="M58 140v-16h3v16z"/><path class="c-dark o" d="M32 128h8v-6h-8z"/>
    <path class="c-granite o" d="M56 123h15v2H56zM30 121h12v2H30z"/>
  </g>
  ${puff(108, 88, 0)}${puff(108, 88, -1.2)}${puff(108, 88, -2.4)}
  ${boulder(212, 146, 1)}${boulder(4, 158, 1.1)}
  <path d="M126 104Q197 ${104 + 22 * 0.5 * 1.6 + 4} 268 112" stroke="#6e4a1e" stroke-width=".7" fill="none"/>
  ${flags}
  <g ${O}>
    <path fill="#7b6a55" d="M282 178c2-20 2-44-2-64h10c-2 20-2 44 2 64z"/><path fill="#7b6a55" d="M284 132l-14-14 3-3 14 13zM288 124l14-12 3 3-14 12z"/>
    <path class="c-cork o" d="M282 178c1.2-12 1.6-24 1-36h8.4c-.6 12-.2 24 1 36z"/>
    <path d="M286 176c-.4-8-.2-18 0-28M289 170v-14" stroke="#8e3a1c" stroke-width=".7"/>
  </g>
  <g class="a-sway" style="animation-delay:-.6s"><path class="c-green2 o" d="M232 112c-10-6-8-22 6-24 2-16 26-22 38-10 14-6 32 4 30 18 14 4 14 20 0 24-6 8-24 10-34 4-12 6-34 4-40-12z"/>
    <path class="c-green o" opacity=".5" d="M246 90c2-6 10-8 14-4 4-4 12-2 12 4-4 2-10 2-14 1-4 1-9 1-12-1zM284 84c2-5 8-6 11-3 3-3 9-2 9 3-3 2-8 2-11 1-3 1-7 1-9-1z"/></g>
  <g ${O}>
    <g transform="translate(78 146)">${guest('c-red', SCARF)}</g>
    <g transform="translate(100 146)">${guest('c-dark', BERRITTA)}</g>
    <g transform="translate(122 146)">${guest('c-green', SCARF)}</g>
    <g transform="translate(150 146)">${guest('c-dark', HAIR)}<path class="c-white o" d="M-2.4-14l2.4 5 2.4-5z"/></g>
    <g transform="translate(168 146)">${guest('c-white', WREATH, VEIL)}</g>
    <g transform="translate(194 146)">${guest('c-water', HAIR)}</g>
    <g transform="translate(216 146)">${guest('c-dark', SCARF)}</g>
    <g transform="translate(240 146)">${guest('c-stone3', BERRITTA)}</g>
  </g>
  <g transform="translate(100 146)"><g class="a-graze" style="animation-delay:-1s"><path class="c-dark o" d="M4.4-13l2.6.6 3.4-12.4-2.6-.6z"/><circle class="c-pork o" cx="9.4" cy="-26" r="1.5"/>${glass(9.4, -27)}</g></g>
  <g ${O}>
    <path class="c-white o" d="M60 150h208l6 14H54z"/>
    <path class="c-white o" d="M54 164h220v12${'c-4.6 2.4-9.2 2.4-13.75 0'.repeat(16)}z"/>
    <path d="M54 164h220" stroke="#d9cdb4" stroke-width=".8"/>
    ${[78, 100, 122, 150, 194, 216, 240].map((x) => plate(x, 154, x !== 150)).join('')}${plate(168, 154, true)}
    ${[86, 108, 130, 158, 176, 202, 224, 248].map((x) => glass(x, 153)).join('')}
    <path class="c-roof o" d="M112 162c-2-5-1-9 2-10v-3h4v3c3 1 4 5 2 10z"/><path class="c-roof o" d="M206 162c-2-5-1-9 2-10v-3h4v3c3 1 4 5 2 10z"/>
    <ellipse class="c-bread o" cx="70" cy="160" rx="7" ry="2.6"/><ellipse fill="#f6efe0" cx="70" cy="159.6" rx="3" ry="1"/><ellipse class="c-bread o" cx="256" cy="160" rx="7" ry="2.6"/><ellipse fill="#f6efe0" cx="256" cy="159.6" rx="3" ry="1"/>
    <path fill="#8f969a" d="M136 163v-6h52v6z"/><path class="c-straw o" d="M138 157l2.4-4.4h22v4.4zM174 157v-4.4h10l2.4 4.4z"/><path fill="#b3b9bc" d="M162.4 157v-4.4H174V157z"/>
    ${([[146, 154.6], [152, 155.4], [158, 154.4], [180, 155]] as const).map(([x, y]) => `<circle class="c-wood" cx="${x}" cy="${y}" r=".8"/>`).join('')}
    <ellipse class="c-white o" cx="162" cy="171" rx="13" ry="3.2"/><ellipse fill="#e6dccb" cx="162" cy="170.6" rx="9" ry="2"/>
    <g transform="translate(155 170)"><path class="c-bread o" d="M0 0h14v-2.4H0z"/><path class="c-cheese o" d="M0-2.4h14v-1.4H0z"/><path class="c-bread o" d="M0-3.8h14v-2.4H0z"/><path class="c-cheese o" d="M0-6.2h14v-1.4H0z"/>
      <path class="c-bread o" d="M0-7.6h14v-2.4H0z"/><path class="c-straw o" d="M0-10h14v-1.8H0z"/>${[2, 6.6, 11].map((x) => `<circle class="c-wood" cx="${x}" cy="-10.9" r=".7"/>`).join('')}
      <path d="M3 -1.2h3M8 -5h4M2 -8.8h5" stroke="#c99a45" stroke-width=".5"/></g>
  </g>
  <g ${O} transform="translate(36 192)">
    <path class="c-dark o" d="M-12 0c1-12 2-24 3-34h15c2 10 3 22 4 34z"/><path class="c-white o" d="M1-32h6.4c1.6 10 2.6 20 3 30h-8.4z"/>
    <g transform="translate(0 -40)"><path class="c-white o" d="M-8 6l.8-27c1.2-3.4 12.4-3.4 13.6 0l.8 27z"/><path class="c-red o" d="M-7.6 6l.6-14h13.2l.6 14z"/>
      <circle class="c-pork o" cx="0" cy="-27.6" r="5.8"/><path class="c-dark o" d="M-6.8-27.4c-.4-6.2 3-10 7.2-10 4.8 0 7.2 3.4 6.8 8l-.6.8c-.8-2.8-3.2-4.6-6.2-4.6-2.8 0-4.8 2.2-5.2 5l.6 10.2-4.4 2z"/></g>
    <path class="c-white o" d="M2-60l2.6-1 6 13-2.4 1.4zM-3-59l2.6-.8 8.4 12-2.4 1.6z"/>
    <path fill="#8f969a" d="M4-50h30v6H4z"/><path class="c-straw o" d="M4-50l2-3.4h26l2 3.4z"/>${([[12, -51.4], [19, -52], [26, -51.2]] as const).map(([x, y]) => `<circle class="c-wood" cx="${x}" cy="${y}" r=".9"/>`).join('')}
    <path class="c-white o" d="M2-50h3v-1.6H2zM33-50h3v-1.6h-3z"/><circle class="c-pork o" cx="9" cy="-47" r="1.7"/><circle class="c-pork o" cx="5.4" cy="-46" r="1.7"/>
  </g>
  ${puff(50, 138, 0)}${puff(58, 138, -1.1)}${puff(64, 138, -2.2)}
  ${boulder(300, 192, 0.9)}
  </g><g data-layer="4">
  <path ${L} class="c-straw" d="M0 188C60 184 120 186 180 187S280 184 320 186V200H0z"/>
  <path d="M90 193l1-4 1 4M96 192l1-3 1 3M150 195l1-4 1 4M210 193l1-4 1 4M216 192l1-3 1 3M262 194l1-4 1 4" stroke="#a8843a" stroke-width=".9" fill="none"/>
  </g>
  </g></svg>`;
}
