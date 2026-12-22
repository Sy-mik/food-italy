// Herby stolic: gładkie tarcze SVG w płaskim stylu mapy (docs/STYL.md), kontur atramentem.
// To uproszczone tarcze z samymi barwami i godłem, nie urzędowe herby z koroną i ozdobami: ilustracja, nie znak gminy.
// Lekki plik: korzysta z niego plansza (karta z nazwą miasta) i mapa (znak stolicy). Nowe miasto: wpis w SHIELDS.
// Rysunek ma pole 24×28; na mapie ma ok. 18×21 px, więc liczy się sylwetka, a nie szczegół.
import type { CapitalId } from './members';

const INK = '#2a1c12', RED = '#b8321f', WHITE = '#f4efe4', GOLD = '#e0a21a', BLUE = '#2f5aa8';
const OUTLINE = 'M2 2H22V16C22 21.5 17 24.5 12 26.5C7 24.5 2 21.5 2 16Z';

const rect = (x: number, y: number, w: number, h: number, c: string) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
const path = (d: string, c: string) => `<path d="${d}" fill="${c}"/>`;
const line = (d: string, c: string, w: number) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const dot = (x: number, y: number, r: number, c: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const field = (c: string) => rect(0, 0, 24, 28, c);
const halves = (left: string, right: string) => field(right) + rect(0, 0, 12, 28, left);
/** korona o szerokości w */
const crown = (x: number, y: number, w: number) => path(`M${x} ${y}l${w / 4} 2 ${w / 4}-2.5 ${w / 4} 2.5 ${w / 4}-2v4h${-w}z`, GOLD);
/** lilia w głowicy: romb z poprzeczką */
const lily = (x: number, y: number) => path(`M${x} ${y - 1.6}l.8 1.2h.8l-.8.9-.8 1.3-.8-1.3-.8-.9h.8z`, GOLD);

/** Orzeł z rozpostartymi skrzydłami, dziób w lewo. */
const eagle = (c: string) => path('M12 5.8c1.3 0 2.1.9 2.1 2.1l-.5 1.7c1.9.2 3.3-1.5 4.3-4.1 1 1.3 1.5 2.9 1.5 4.6l-1.3-.2c.5 1.3.5 2.7.1 4.1l-1.2-.7c0 1.2-.3 2.3-.9 3.3-1-.5-1.7-.4-2.5.1l.7 2 1.6.7-1.5 1.2-1.1-.6L12 22.8l-1.3-2.8-1.1.6-1.5-1.2 1.6-.7.7-2c-.8-.5-1.5-.6-2.5-.1-.6-1-.9-2.1-.9-3.3l-1.2.7c-.4-1.4-.4-2.8.1-4.1l-1.3.2c0-1.7.5-3.3 1.5-4.6 1 2.6 2.4 4.3 4.3 4.1l-.4-1.1-1.6-.3 1.2-1C10 6.4 10.9 5.8 12 5.8z', c);
/** Zwierzę wspięte w lewo (tułów, łapy i ogon), bez głowy. */
const rampant = (c: string) => path('M9.5 7.5C13 7.5 15.7 10.8 16.2 15l1.5 3.4-.9 4-2.6.4.7-3.2-2.5-2-1.4 1.4.3 2.9-2.5.3-.2-4.2 2-2.9-1.4-2.5-2.5 1.2-.4 2-1.8-.6.6-2.8 3-1.8-2.5-.4-1.2.8-.6-1.6 2-1.2z', c)
  + line('M16 14.5c2.3.3 3.3-1.2 2.6-3.2-.4-1.2.1-2 .9-2.3', c, 1.2);
const lionHead = (c: string) => path('M6 6.2 7.3 4l1.5.6 1.6-.7 1.2 1.7.9 2.4-1 2.6-2.7.6-1.3-2-1.7-.6z', c);

/** Krzyż na polu 10×h od (x, y): kwatery Bolonii i Cagliari. */
const quarterCross = (x: number, y: number, h: number, bg: string, c: string) => rect(x, y, 10, h, bg) + rect(x + 4, y, 2, h, c) + rect(x, y + h / 2 - 1, 10, 2, c);
const castle = (x: number, y: number) => rect(x, y, 10, 14, WHITE) + path(`M${x + 1.5} ${y + 7}v-5H${x + 3}v1.5h1.2v-2h1.6v2H${x + 7}v-1.5h1.5v5z`, '#b79d76') + rect(x, y + 7, 10, 7, BLUE);
const tower = (x: number, y: number) => path(`M${x} ${y}h1v1h.8v-1h1v1h.8v-1h1v6.2h-4.6z`, WHITE);

const SHIELDS: Record<CapitalId, { alt: string; art: string }> = {
  // srebrne pole, czerwony krzyż (krzyż św. Ambrożego)
  milano: { alt: 'Coat of arms of Milano: a red cross on white', art: field(WHITE) + rect(10, 0, 4, 28, RED) + rect(0, 10, 24, 4, RED) },
  napoli: { alt: 'Coat of arms of Napoli: gold and red halves', art: halves(GOLD, RED) },
  firenze: { alt: 'Coat of arms of Firenze: a red lily on white', art: field(WHITE)
    + path('M12 4c2.5 3 2.8 6 1.2 10h-2.4C9.2 10 9.5 7 12 4zM14 14c.5-4 2.5-6.5 5-5.5 1.8 1 1.5 4-.8 4 .3-1.5-1.5-1.5-2 1.5zM10 14c-.5-4-2.5-6.5-5-5.5-1.8 1-1.5 4 .8 4-.3-1.5 1.5-1.5 2 1.5zM7.5 14h9v2h-9zM11 16h2l1.5 4L12 23l-2.5-3z', RED) },
  // byk wspięty (toro rampante) ze srebrnymi rogami
  torino: { alt: 'Coat of arms of Torino: a gold bull on blue', art: field(BLUE) + `<g transform="translate(1 2) scale(.92)">${rampant(GOLD)}` + path('M4.7 8 7.5 5.2l3-.4 2 2.7-1.3 2.5-3 .3-2.5-.5z', GOLD) + line('M7.7 5.3C6.7 5 6.5 4.2 6.8 3.5M10.3 5c1-.2 1.4-.9 1.3-1.7', WHITE, 1) + '</g>' },
  // tarcza czwarta: czerwone krzyże na srebrze i złote LIBERTAS na błękicie (tu ukośna kreska), głowica z liliami i czerwonym lambelem
  bologna: { alt: 'Coat of arms of Bologna: red crosses on white and gold on blue, quartered', art: field(BLUE)
    + quarterCross(2, 7, 8, WHITE, RED) + quarterCross(12, 15, 12, WHITE, RED) + line('M14 13.3l6-4.6M5 21.5l5-4', GOLD, 1.3)
    + rect(4, 3.4, 16, 1.1, RED) + lily(7, 5.4) + lily(12, 5.4) + lily(17, 5.4) },
  // krzyż św. Jerzego; złota korona w głowicy odróżnia herb od Mediolanu
  genova: { alt: 'Coat of arms of Genova: a red cross on white under a gold crown', art: field(WHITE) + rect(10, 7, 4, 21, RED) + rect(0, 13, 24, 4, RED) + crown(7, 4.5, 10) },
  // złoty lew św. Marka z księgą (barwy sztandaru; czerwień odróżnia tarczę od błękitnego Turynu)
  venezia: { alt: 'Emblem of Venezia: the gold lion of Saint Mark on red', art: field('#a3282a')
    + path('M8 11.5l3-1h6.5c1.6 0 2 1.3 1.7 3l.5 6.5h-2.3l-.8-3.8h-4.8L11.3 20H9l-.5-4-2.5.5-.5-1.5 2-1z', GOLD)
    + path('M10.5 10.5C10 6.5 13.5 4 20 4c-.3 1.4-1.2 2-2.2 2.3.2.9-.8 1.7-1.9 1.8 0 1.2-1.2 2.2-2.4 2.7z', GOLD)
    + dot(7.4, 9.4, 2.9, GOLD) + path('M5.5 8.6 3.6 10.6l.9 1.4 2.6.2zM5.8 7.5l.3-2.2 1.9 1.3z', GOLD) + line('M19 12c1.8-.3 1.8 1.5 1.4 3', GOLD, 1) + rect(3.6, 15.5, 3.8, 4, WHITE) },
  // trzy zielone wzgórza pod złotą koroną (godło z tarczy na piersi orła; samego orła i wstęgi z dewizą nie rysujemy)
  catanzaro: { alt: 'Emblem of Catanzaro: three hills under a gold crown on red', art: field(RED) + path('M2 28V19c2-5 5-5 6.5-1C10 12 14 12 15.5 18 17 14 20 14 22 19v9z', '#4d7a35') + crown(7, 5.5, 10) },
  bari: { alt: 'Coat of arms of Bari: white and red halves', art: halves(WHITE, RED) },
  // srebrny wół z kłosami w pysku, w głowicy złota litera M (herb z 1939 r.; korony na rogach i dewizy nie rysujemy)
  matera: { alt: 'Coat of arms of Matera: a silver ox under a gold letter M on blue', art: field(BLUE)
    + path('M5 13.5h10l1.5-1.8 1.3.8 2 .5.4 1.7-2.2.8-1.3 2.3V22h-1.8v-3.7H8.5V22H6.7v-4.5L5 16z', WHITE) + path('M8.5 10V4.2h1.7l1.8 2.7 1.8-2.7h1.7V10H14V7.2l-2 2.7-2-2.7V10z', GOLD) },
  // krzyże i zamek na skale nad morzem (bez palm, trytonów i korony markiza)
  cagliari: { alt: 'Coat of arms of Cagliari: white crosses on red and a castle on a rock in the sea, quartered', art: field(RED)
    + quarterCross(2, 2, 12, RED, WHITE) + castle(12, 2) + castle(2, 14) + quarterCross(12, 14, 11, RED, WHITE) },
  campobasso: { alt: 'Coat of arms of Campobasso: six silver towers on red under a gold crown', art: field(RED) + crown(7, 4.5, 10)
    + [4, 9.7, 15.4].map((x) => tower(x, 9.5)).join('') + [4, 9.7, 15.4].map((x) => tower(x, 16.5)).join('') },
  // srebrny gryf wspięty w złotej koronie (blazon z it.wikipedia: „Di rosso, al grifone d'argento, coronato d'oro”)
  perugia: { alt: 'Coat of arms of Perugia: a silver crowned griffin on red', art: field(RED) + rampant(WHITE)
    + path('M4.8 8.5l1.7-2.3L9 5l2.3 1.3.8 2.7-2 2.3-2.3-1.8-1.3-.8z', WHITE) + path('M11.5 11.5C11.5 7.5 13.5 5 18.5 3.8c.3 1.5-.1 2.5-.9 3.2.6.9.3 1.9-.5 2.5.3 1-.2 1.9-1.1 2.3l-1.5 2z', WHITE) + crown(7, 3.5, 4) },
  // czarny orzeł w złotej koronie (bez liter P.H.S. i dewizy IMMOTA MANET)
  laquila: { alt: "Coat of arms of L'Aquila: a black crowned eagle on silver", art: field(WHITE) + eagle('#2a2420') + crown(9.5, 3.5, 5) },
  palermo: { alt: 'Coat of arms of Palermo: a gold eagle on red', art: field(RED) + eagle(GOLD) },
  // krzyż grecki i ukośny rząd złotych znaków (S.P.Q.R.)
  roma: { alt: 'Coat of arms of Roma: a gold cross and the letters SPQR on dark red', art: field('#7d1f2b') + rect(6.5, 4.5, 2.2, 8, GOLD) + rect(3.6, 7.4, 8, 2.2, GOLD)
    + [[11, 13], [13.5, 15.5], [16, 18]].map(([x, y]) => dot(x, y, 1.1, GOLD)).join('') },
  // srebrny lew na czerni pod głową sabaudzką: srebrny krzyż na czerwieni (blazon z it.wikipedia, dekret z 1939 r.)
  aosta: { alt: 'Coat of arms of Aosta: a silver lion on black under a white cross on red', art: field('#2a2420') + rect(0, 0, 24, 10, RED) + rect(10.9, 0, 2.2, 10, WHITE) + rect(0, 5, 24, 2.2, WHITE)
    + `<g transform="translate(4 8.3) scale(.66)">${rampant(WHITE)}${lionHead(WHITE)}</g>` },
  // orzeł św. Wacława: czarny, na skrzydłach złote gałązki (dekret z 1930 r.; płomyków nie rysujemy)
  trento: { alt: 'Coat of arms of Trento: the black eagle of Saint Wenceslas on white', art: field(WHITE) + eagle('#2a2420') + line('M6.8 9.5c.5 2.3 2.2 3.3 4 3.5M17.2 9.5c-.5 2.3-2.2 3.3-4 3.5', GOLD, 1.2) },
  // srebrna halabarda św. Sergiusza (blazon z it.wikipedia: „Di rosso, all'alabarda di San Sergio d'argento”)
  trieste: { alt: 'Coat of arms of Trieste: the silver spear of Saint Sergius on red', art: field(RED) + path('M12 4l1.3 4.5-.6 5V23h-1.4v-9.5l-.6-5z', WHITE) + line('M5.8 17c1.5-3.3 5-3.3 6.2 0 1.2-3.3 4.7-3.3 6.2 0', WHITE, 1.5) },
  // złoty jeździec z mieczem, w głowicy lilie andegaweńskie pod czerwonym lambelem (blazon ze statutu gminy, it.wikipedia)
  ancona: { alt: 'Coat of arms of Ancona: a gold knight on horseback on red under three gold lilies on blue', art: field(RED) + rect(0, 0, 24, 8.5, BLUE) + rect(4, 3.4, 16, 1.1, RED) + lily(7, 5.9) + lily(12, 5.9) + lily(17, 5.9)
    + path('M4 15.3l2.5-2.5 2.5 1.7h6.5l4-1-1.8 2.3 2 4-1.5.6-3-2.9h-4.7l-2.8 2.3-2.7-.5.2-1.3 1.8-.1 1-1.6-.8-1.2-2 .9z', GOLD)
    + dot(12, 10.6, 1.2, GOLD) + path('M10.8 11.7h2.5l.6 3.5h-3.5z', GOLD) + line('M13.3 12.5l3.2-2.2', GOLD, 0.9) },
};

/** Herb w jednostkach tarczy (12×14), do wstawienia we własne SVG (mapa). */
export const shieldArt = (id: CapitalId) => `<g transform="scale(.5)"><clipPath id="shield-${id}"><path d="${OUTLINE}"/></clipPath><g clip-path="url(#shield-${id})">${SHIELDS[id].art}</g><path d="${OUTLINE}" fill="none" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/></g>`;

/** Herb jako SVG o szerokości `px` (wysokość z proporcji 12:14). */
export function shieldSvg(id: CapitalId, px = 36, cls = 'shield') {
  return `<svg class="${cls}" viewBox="0 0 12 14" width="${px}" height="${(px * 14) / 12}" role="img" aria-label="${SHIELDS[id].alt}">${shieldArt(id)}</svg>`;
}
