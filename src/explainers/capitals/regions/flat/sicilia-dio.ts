// Winiety Sycylii w stylu dioramy (docs/NAKLEJKI.md, zasada 6): bez konturów, szczegół z plam koloru, cień po wschodniej
// stronie; kolory d-* z flat.css. Treść ta sama co VIG w sicilia.ts: jeden znak miejsca i duży produkt z przodu.
// Trzy miejsca przy Etnie mają różne zarysy: pełny stożek stoi tylko w Katanii (niski i z dymem w lewo, bo
// szczyt zasłania karteczka Acireale), Acireale ma kiosk, a Bronte sam stok lawy.
// Spoza tekstów miejsc: katedra, San Cataldo i cokół z majoliki w Palermo, śnieg na Etnie, kościół ze schodami w Modice,
// tuńczyk narysowany w całości, brązowa krowa pod Ragusą. Świątynia w Belice to Selinunt z ciekawostki tego miejsca.
import { flakes, glint, smoke } from './kit';

/** łuk szerokości `w` od `x`, podstawa na `y` */
const arch = (x: number, y: number, w: number, h: number) => `M${x} ${y}v${w / 2 - h}a${w / 2} ${w / 2} 0 01${w} 0v${h - w / 2}z`;
/** wieża katedry w Palermo: korpus od `y` do 66, ostrosłup nad nim, dwa piętra okien */
const spire = (x: number, y: number, w: number) => `<path class="d-bread" d="M${x} 66V${y}h${w}v${66 - y}z"/><path class="d-bread2" d="M${x + w * 0.66} 66V${y}h${w * 0.34}v${66 - y}zM${x + w / 2} ${y - 11}l${w / 2} 11h${-w * 0.34}z"/><path class="d-bread" d="M${x + w / 2} ${y - 11}l${w * 0.16} 11H${x}z"/>
  <path class="d-pasta" d="M${x - 0.8} ${y - 0.6}h${w + 1.6}v1.8h${-w - 1.6}zM${x - 0.4} ${y + 11.4}h${w + 0.8}v1.4h${-w - 0.8}z"/><path class="d-dark" d="${arch(x + w * 0.24, y + 10, w * 0.42, 7)}${arch(x + w * 0.24, y + 21, w * 0.42, 7)}"/>`;
/** palma: podstawa pnia w (x, y) */
const palm = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})"><g class="a-sway" style="animation-delay:${(-x / 25).toFixed(1)}s"><path class="d-wood" d="M-1.6 0C-1-8-.6-14-.4-21h2C1.6-14 1.8-8 2.2 0z"/><path class="d-leaf" d="M.6-21C-4-28-11-27-14-18c4-4 9-4 14.6-3zM.6-21C-6-23-10-18-10-10c3-6 6-8 10.6-11zM.6-21C-3-27-2-32 1-34c2 4 2 8-.4 13z"/><path class="d-leaf2" d="M.6-21C5-28 12-27 15-18c-4-4-9-4-14.4-3zM.6-21C7-23 11-18 11-10c-3-6-6-8-10.4-11z"/></g></g>`;
/** bakłażan: środek w (x, y), ok. 20 × 36, obrót `r` */
const aubergine = (x: number, y: number, s: number, r: number) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path class="d-aub" d="M0-13C7-13 8-6 9.6 0 12 9 7 16 0 16S-12 9-9.6 0C-8-6-7-13 0-13z"/><path class="d-plum" d="M-3-10c-3 4-5 9-5 14 0 3 1 6 3 8 1-8 1-15 4-22z"/><path class="d-leaf" d="M-6.6-9c-.4-5 3-7 6.6-7s7 2 6.6 7l-3.6-2-3 5-3-5z"/><path class="d-leaf2" d="M-1.4-15l-1.6-7h4l-.2 7z"/></g>`;
/** srebrna ryba: środek w (x, y), głowa z lewej */
const fish = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})"><path class="d-fish" d="M-17 0C-11-8 3-8 10-1l7-6v14l-7-6C3 8-11 8-17 0z"/><path class="d-tin" d="M-17 0C-11-8 3-8 10-1l7-6-3 7C4-3-8-3-17 0z"/><circle class="d-dark" cx="-11.4" cy="-.8" r="1.3"/></g>`;
/** orzech pistacji: pęknięta jasna łupina z zielonym środkiem, ok. 20 × 26 */
const pistachio = (x: number, y: number, s: number, r: number) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path class="d-pasta" d="M0-14C9-12 12-3 10 5 8 13-8 13-10 5-12-3-9-12 0-14z"/><path class="d-wall2" d="M0-14C9-12 12-3 10 5 8.4 11 1 12.6-4 11 6 6 7-5 0-14z"/><path class="d-leaf2" d="M0-14C6-6 6 4 1 10-6 4-6-6 0-14z"/><path class="d-cabbage" d="M-.4-9.4C3-4 3 3 .6 7-4 3-4-4-.4-9.4z"/></g>`;
/** kopa soli pod dachówką: podstawa od `x`, szerokość `w`, na `y` */
const salt = (x: number, y: number, w: number, h: number) => { const at = (u: number, v: number) => `${(x + w * u).toFixed(1)} ${(y - h * v).toFixed(1)}`;
  return `<path class="d-wool" d="M${at(0, 0)}L${at(0.32, 1)}H${(x + w * 0.68).toFixed(1)}L${at(1, 0)}z"/><path class="d-water2" d="M${at(0.6, 1)}L${at(0.68, 1)}L${at(1, 0)}L${at(0.72, 0)}z"/><path class="d-roof" d="M${at(0.14, 0.5)}L${at(0.31, 1.06)}L${at(0.69, 1.06)}L${at(0.86, 0.5)}${[0, 1, 2, 3, 4, 5].map((i) => `L${at(0.8 - i * 0.12, 0.4)}L${at(0.74 - i * 0.12, 0.5)}`).join('')}z"/><path class="d-rock2" d="M${at(0.6, 1.06)}L${at(0.69, 1.06)}L${at(0.86, 0.5)}L${at(0.72, 0.5)}z"/>`; };
/** drzewo oliwne: pień rozdwojony, srebrzysta korona; podstawa w (x, y) */
const olive = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})"><g class="a-sway" style="animation-delay:${(-x / 25).toFixed(1)}s"><path class="d-wood" d="M-4 0c2-5 1-9-3-14l2-1.4C-2-13-1-11 0-9c1-3 3-5 6-7l1.4 1.6C4-11 3-6 5 0z"/><path class="d-reed2" d="M-15-15c-3-6 1-11 6-11 2-6 12-7 15-2 6-1 11 4 9 10-1 4-6 6-10 4-5 4-14 4-20-1z"/><path class="d-cabbage" d="M-11-19c0-4 3-5 6-5 1-3 5-4 8-3-3 2-4 4-4 6-4-1-7 0-10 2z"/></g></g>`;
/** kapary: gałązka z okrągłymi liśćmi, pąkami i kwiatem z fioletowymi pręcikami, środek kwiatu w (x, y) */
const caper = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})"><path class="d-leaf2" d="M-42 4C-20 17 20 17 42 4l1 2C22 20-22 20-43 6z"/>${[[-36, 0, 8], [-22, 9, 8.6], [22, 9, 8.6], [36, 0, 8]].map(([a, b, r]) => `<ellipse class="d-leaf" cx="${a}" cy="${b}" rx="${r}" ry="${r * 0.9}"/><path class="d-leaf2" d="M${a} ${b - r * 0.9}a${r} ${r * 0.9} 0 010 ${r * 1.8}z"/>`).join('')}
  ${[[-29, -9, -20], [29, -9, 20], [-10, 9.4, -165], [10, 9.4, 165]].map(([a, b, r]) => `<g transform="translate(${a} ${b}) rotate(${r})"><path class="d-leaf2" d="M-1 4h2v9h-2z"/><path class="d-reed2" d="M0-9C7-5 7 4 0 7-7 4-7-5 0-9z"/><path class="d-cabbage" d="M0-9C2-4 1 2-2 6-7 3-6-5 0-9z"/></g>`).join('')}
  ${[[-7, -7], [7, -7], [-7, 5], [7, 5]].map(([a, b]) => `<circle class="d-wool" cx="${a}" cy="${b}" r="9.4"/>`).join('')}<path class="d-pink" d="M0-1l-7 11q7 4 14 0z"/><path class="d-plum" d="${[-60, -30, 0, 30, 60].map((a) => { const t = (a * Math.PI) / 180, p = (r: number, d: number) => `${(Math.sin(t + d) * r).toFixed(1)} ${(4 - Math.cos(t + d) * r).toFixed(1)}`; return `M${p(3, -0.5)}L${p(18, -0.06)}L${p(18, 0.06)}L${p(3, 0.5)}z`; }).join('')}"/>${[-60, -30, 0, 30, 60].map((a) => `<circle class="d-aub" cx="${(Math.sin((a * Math.PI) / 180) * 18.6).toFixed(1)}" cy="${(4 - Math.cos((a * Math.PI) / 180) * 18.6).toFixed(1)}" r="2"/>`).join('')}</g>`;
/** kotwica: środek trzonu w (x, y) */
const anchor = (x: number, y: number, s: number) => `<g class="d-dark" transform="translate(${x} ${y}) scale(${s})"><circle cx="0" cy="-10" r="2.4"/><path d="M-1.2-9h2.4V6c3-.6 5-2.2 5.6-5l-1.8.4L8-3.4l3 4.8-1.8-.2C8.4 6 4.6 9 0 10-4.6 9-8.4 6-9.2 1.2l-1.8.2 3-4.8 3 4.8-1.8-.4C-6.2 3.8-4.2 5.4-1.2 6zM-5-6.4H5v2.2H-5z"/></g>`;
/** dwa bloki Ragusano na sznurze przez belkę (belka na y = 5–11), od `x` */
const cheeses = (x: number) => `<path class="d-wall" d="M${x + 4.4} 3h2v18h-2zM${x + 15.6} 3h2v18h-2zM${x + 4.4} 2.6h13.2v2.4H${x + 4.4}z"/>${[x, x + 11.2].map((a) => `<path class="d-fire3" d="M${a} 22.6q0-2 2-2h6.6q2 0 2 2v39q0 2-2 2H${a + 2}q-2 0-2-2z"/><path class="d-reed" d="M${a + 7} 20.6h1.6q2 0 2 2v39q0 2-2 2h-1.6z"/><path class="d-rind" d="M${a} 30h10.6v2.4H${a}z"/>`).join('')}`;

export const VIG_DIO: Record<string, string> = {
  // Palermo, stolica: katedra z czterema wieżami, trzy czerwone kopuły San Cataldo, palmy; cokół z płytek majoliki z cytryną
  palermo: `
    ${spire(14, 22, 7)}${spire(49, 22, 7)}
    <path class="d-copper" d="M24 35C24 22 29 16 35 16s11 6 11 19z"/><path class="d-copper2" d="M35 16c6 0 11 6 11 19h-6c0-9-1-15-5-19z"/><path class="d-pasta" d="M33.6 17v-5h2.8v5zM22 34h26v2.4H22z"/>
    <path class="d-bread" d="M20 46V36h30v10z"/><path class="d-dark" d="${[23, 29, 35, 41].map((x) => arch(x, 44, 3.4, 6)).join('')}"/>
    <path class="d-bread" d="M4 66V46h62v20z"/><path class="d-pasta" d="${[9, 14, 19, 24, 29, 34, 39, 44, 49, 54].map((x) => `M${x} 46v-3h3v3z`).join('')}M4 45.4h62v1.8H4z"/><path class="d-dark" d="${[13, 19, 48, 54].map((x) => arch(x, 58, 3.6, 8)).join('')}"/>
    <path class="d-pasta" d="M23 66V52l12-7 12 7v14z"/><path class="d-dark" d="${arch(25, 66, 5.4, 11)}${arch(32, 66, 6, 13)}${arch(39.6, 66, 5.4, 11)}"/>
    ${spire(1, 16, 8)}${spire(61, 16, 8)}
    ${[76, 85, 94].map((x) => `<path class="d-shirt" d="M${x - 4.6} 48c0-7 2-9.6 4.6-9.6s4.6 2.6 4.6 9.6z"/><path class="d-rock2" d="M${x} 38.4c2.6 0 4.6 2.6 4.6 9.6h-2.8c0-5-.4-7.6-1.8-9.6z"/>`).join('')}
    <path class="d-wall" d="M70 66V48h30v18z"/><path class="d-wall2" d="M94 48h6v18h-6z"/><path class="d-pasta" d="M70 47h30v2H70z"/><path class="d-dark" d="${[73, 82, 91].map((x) => arch(x, 63, 5.4, 10)).join('')}"/>
    ${palm(71, 67, 0.8)}
    <path class="d-wool" d="M-1 65.4h102v3.6H-1z"/><path class="d-cobalt" d="M-1 69h102v12H-1z"/><path class="d-lemon" d="M-1 69h102v1.3H-1zM-1 79.7h102V81H-1z"/>
    ${[6, 18, 30, 70, 82, 94].map((x) => `<path class="d-wool" d="M${x - 5} 75l5-3.9 5 3.9-5 3.9z"/><path class="d-lemon" d="M${x - 2.4} 75l2.4-2 2.4 2-2.4 2z"/>`).join('')}
    <path class="d-leaf" d="M44 73C39 68 34 69 32 73c4 2 8 2 12 0zM56 73c5-5 10-4 12 0-4 2-8 2-12 0z"/><path class="d-lemon" d="M37.6 74.6C41 67 46 65.6 50 65.6s9 1.4 12.4 9C59 81 54 82.8 50 82.8s-9-1.8-12.4-8.2z"/><path class="d-fire2" d="M57 68c2 1.6 4 3.8 5.4 6.6C59 81 54 82.8 50 82.8c5-3 8-8 7-14.8z"/><path class="d-wool" d="M43 72c1.4-2 3-3 5-3.4l.4 1.4c-1.8.6-3 1.6-4 3z"/>`,
  // Katania: domy z czarnej lawy pod dymiącą Etną, z przodu skrzynka bakłażanów i stół z rybą
  catania: `
    <path class="d-smoke" d="M40 20c-4 2-9 0-10-3-5 3-11 0-11-4-5 1-9-3-7-7 1-4 7-5 10-2 3-4 10-3 12 1 5-1 9 2 9 6 2 3 1 7-3 9z"/>
    <path class="d-ash" d="M-2 56C12 48 26 36 36 19c3 2 5-1 8 0 3 2 6 1 9 0C66 36 84 48 102 56z"/><path class="d-ash2" d="M53 19c13 17 31 29 49 37H72C67 42 61 28 50 19.8z"/><path class="d-wool" d="M36 19c3 2 5-1 8 0 3 2 6 1 9 0l9 10.4-5 4-4-4-5 6-5-5-6 5-3-4-5 2z"/>
    <path class="d-lava" d="M2 64V51h15v13zM19 64V47h15v17zM36 64V50h14v14zM52 64V46h16v18zM70 64V49h14v15zM86 64V52h13v12z"/><path class="d-lava2" d="M12 51h5v13h-5zM29 47h5v17h-5zM45 50h5v14h-5zM63 46h5v18h-5zM79 49h5v15h-5zM94 52h5v12h-5z"/><path class="d-roof" d="M0.4 51l3.6-4h11l3.6 4zM17.4 47l3.6-4h11l3.6 4zM34.4 50l3.6-4h10l3.6 4zM50.4 46l3.6-4h12l3.6 4zM68.4 49l3.6-4h10l3.6 4zM84.4 52l3.6-4h9l3.6 4z"/><path class="d-wool" d="M5 54h4v5h-4zM22 50h4v5h-4zM39 53h4v5h-4zM55 49h4v5h-4zM73 52h4v5h-4zM89 55h4v5h-4z"/>
    <path class="d-ground" d="M0 60c30-3 70-3 100 0v20H0z"/>
    ${aubergine(13, 63, 0.84, -34)}${aubergine(30, 61, 0.88, 4)}${aubergine(47, 63, 0.84, 36)}<path class="d-boat" d="M2 69h56v11H2z"/><path class="d-wood" d="M2 73.4h56v2H2zM50 69h8v11h-8z"/>
    <path class="d-wool" d="M61 69h39v11H61z"/><path class="d-water2" d="M61 74h39v6H61z"/><g class="a-bob">${fish(80, 63, 1.06)}</g>${fish(81, 71, 1)}${[0, -1.2, -2.4].map((d) => `<g transform="translate(44 16) scale(-1.4 1.4)"><circle class="d-smoke a-smoke" style="animation-delay:${d}s" r="4"/></g>`).join('')}`,
  // Acireale: kiosk z żółtą markizą nad morzem, z przodu szklanka cytrynowej granity i brioche
  granita: `
    <path class="d-water" d="M0 26c30-3 70-3 100 0v26H0z"/><path class="d-water2 a-ripple" d="M2 32h9v1.6H2zM88 36h10v1.6H88zM3 41h7v1.6H3z"/>
    <path class="d-wool" d="M14 60V22h72v38z"/><path class="d-wall2" d="M78 22h8v38h-8z"/><path class="d-dark" d="M20 52V24h56v28z"/><path class="d-wood" d="M10 52h80v5H10z"/>
    <path class="d-lemon" d="M8 24L16 6h68l8 18v3H8z"/><path class="d-wool" d="${[0, 1, 2].map((i) => `M${20 + i * 24} 24L${25.7 + i * 19.4} 6h9.7L${32 + i * 24} 24v3H${20 + i * 24}z`).join('')}"/>${[0, 1, 2, 3, 4, 5, 6].map((i) => `<path class="${i % 2 ? 'd-wool' : 'd-lemon'}" d="M${8 + i * 12} 26h12a6 5 0 01-12 0z"/>`).join('')}
    <path class="d-pasta" d="M0 58c30-3 70-3 100 0v22H0z"/>
    <path class="d-water2" d="M17 42h32l-4 34c0 4-24 4-24 0z"/><path class="d-fire3" d="M18.6 46h28.8l-3.4 29c0 3-22 3-22 0z"/><path class="d-lemon" d="M39 46h8.4L44 75c0 1.6-5 2.4-10 2.3 3-8 5-19 5-31.3z"/><path class="d-fire3" d="M16 44c0-12 8-17 17-17s17 5 17 17c-8 3-26 3-34 0z"/><path class="d-wool" d="M21 38c2-5 6-7 10-8l2 2.6c-4 1-7 4-8 8zM35 34l5 1-1 3-5-1zM29 40l4-1 .6 3-4 .6zM41 41l4 .4-.6 2.6-4-.4z"/>
    <circle class="d-lemon" cx="50" cy="40" r="8.6"/><circle class="d-wool" cx="50" cy="40" r="6.8"/><path class="d-fire3" d="${[0, 60, 120, 180, 240, 300].map((a) => { const p = (r: number, d: number) => `${(50 + Math.cos(((a + d) * Math.PI) / 180) * r).toFixed(1)} ${(40 + Math.sin(((a + d) * Math.PI) / 180) * r).toFixed(1)}`; return `M${p(1.2, 30)}L${p(5.8, 6)}L${p(6.2, 30)}L${p(5.8, 54)}z`; }).join('')}"/>
    <path class="d-roe2" d="M56 74c-2-11 7-19 21-19s23 8 21 19c-1 5-41 5-42 0z"/><path class="d-meat" d="M86 56.6c9 3 13 10 12 17.400-.4 2.400-8 3.600-17 3.800 7-5 9-13 5-21.200z"/><path class="d-boat" d="M60 74.6c10 2 24 2 34 0l-1 1.8c-9 1.600-23 1.600-32 0z"/><circle class="d-boat" cx="77" cy="55.4" r="8"/><circle class="d-roe2" cx="77" cy="53.6" r="8"/><path class="d-meat" d="M81 46.8c5 2 6 10 0 13.600 1.400-4.600 1.400-9 0-13.600z"/><path class="d-bread" d="M72 52c.4-2.600 2-4.400 4.600-4.800l.4 2.2c-1.600.4-2.600 1.400-3 3zM61 69c0-4 2-7 6-9l1.400 2.2c-3 1.600-4.400 4-4.600 7z"/>${glint(26, 36, 7)}`,
  // Trapani: wiatrak solny przy płytkich basenach, z przodu wielka kopa soli pod dachówką
  trapani: `
    <path class="d-water" d="M0 34h100v46H0z"/><path class="d-pink" d="M0 40h36v11H0zM40 34h34l3 8H40zM0 55h40v12H0z"/><path class="d-water2" d="M80 36h20v8H80zM44 46h12v8H44z"/><path class="d-wall2" d="M0 51h100v3H0zM36 34h4v46h-4zM0 67h100v3H0z"/>
    <path class="d-wall" d="M13 60l3-32h18l3 32z"/><path class="d-wall2" d="M28 28h6l3 32h-7z"/><path class="d-roof" d="M13 29L25 14l12 15z"/><path class="d-rock2" d="M25 14l12 15h-7z"/><path class="d-dark" d="${arch(22, 60, 6, 11)}M23 36h4v5h-4z"/>
    <g transform="translate(25 25)"><g class="a-turn">${[0, 60, 120, 180, 240, 300].map((a) => `<g transform="rotate(${a + 15})"><path class="d-wood" d="M-.9 0h1.8v-27h-1.8z"/><path class="d-wool" d="M.9-7l8-2 1.6-16-9.6-2z"/><path class="d-water2" d="M6-8.3l2.9-.7L10.5-25l-3-.6z"/></g>`).join('')}<circle class="d-wood" r="3"/></g></g>
    ${salt(62, 56, 38, 22)}${salt(34, 80, 62, 34)}<path class="d-wool" d="M2 80c2-9 7-13 13-13s12 4 15 13z"/><path class="d-water2" d="M17 67.2c6 .8 10 5 13 12.8h-8c0-6-2-10-5-12.8z"/>`,
  // Bronte: drzewa pistacji na czarnym stoku lawy, z przodu trzy pęknięte orzechy z zielonym środkiem
  bronte: `
    <path class="d-ash" d="M0 50L100 10v50H0z"/><path class="d-ash2" d="M60 26l40-16v50H74z"/>
    <path class="d-lava" d="M0 46c16-3 26 0 40-4 16-5 40-6 60-2v40H0z"/><path class="d-lava2" d="M0 60l14-5 12 6 16-7 18 6 14-6 26 6v20H0z"/>
    ${[[19, 50, 1], [80, 45, 1.08], [50, 43, 0.86]].map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})"><g class="a-sway" style="animation-delay:${(-x / 25).toFixed(1)}s"><path class="d-wood" d="M-3 2c2-5 0-8-4-12l2-1.4L-.6-7 4-12l2 1.6C2-6 2-3 3 2z"/><path class="d-leaf" d="M-17-14c-2-7 4-12 9-11 2-7 14-8 17-1 7 0 10 7 6 12-4 5-9 4-12 2-6 4-16 4-20-2z"/><path class="d-leaf2" d="M9-26c7 0 10 7 6 12-4 5-9 4-12 2 6-3 8-8 6-14z"/>${[[-9, -17], [-1, -14], [5, -20], [-2, -22]].map(([a, b]) => `<ellipse class="d-pink" cx="${a}" cy="${b}" rx="2.4" ry="3"/>`).join('')}</g></g>`).join('')}
    <path class="d-leaf" d="M2 74c4-9 12-12 20-9-3 8-11 12-20 9zM98 74c-4-9-12-12-20-9 3 8 11 12 20 9z"/>
    ${pistachio(23, 64, 1.12, -24)}${pistachio(77, 64, 1.12, 24)}${pistachio(50, 60, 1.45, 0)}`,
  // Marsala: baglio z wysoką bramą i niska winnica, z przodu wielka beczka i kieliszek bursztynowego wina
  marsala: `
    <path class="d-wall" d="M2 50V24h96v26z"/><path class="d-wall2" d="M88 24h10v26H88z"/><path class="d-roof" d="M0 24l5-7h26l5 7zM64 24l5-7h26l5 7z"/><path class="d-wall" d="M34 50V12h32v38z"/><path class="d-wall2" d="M59 12h7v38h-7z"/><path class="d-roof" d="M31 13l6-7h26l6 7z"/><path class="d-dark" d="${arch(41, 50, 18, 28)}M10 30h5v6h-5zM22 30h5v6h-5zM74 30h5v6h-5zM86 30h5v6h-5z"/>
    <path class="d-ground" d="M0 48c30-3 70-3 100 0v32H0z"/>${[2, 13, 24, 76, 87].map((x) => `<path class="d-wood" d="M${x + 4} 60v-7h1.8v7z"/><path class="d-leaf" d="M${x} 55c-2-4 1-7 4-6 2-3 6-2 7 1 2 2 1 5-1 6-3 1.6-8 1.6-10-1z"/>`).join('')}
    <path class="d-boat" d="M30 40h24c8 0 12 8 12 18s-4 18-12 18H30z"/><path class="d-wood" d="M42 40h5v36h-5zM56 40.2c7 1.4 10 9 10 17.8s-3 16.4-10 17.8c4-5 5-11 5-17.8s-1-13-5-17.8z"/>
    <circle class="d-wood" cx="29" cy="58" r="20"/><circle class="d-boat" cx="29" cy="58" r="16.6"/><path class="d-meat" d="M24 42.2h5v31.6h-5zM15.6 48.5h4.4v19h-4.4z"/><path class="d-wood" d="M14 55.6h30v4.8H14z"/><circle class="d-pasta" cx="29" cy="67" r="2.4"/>
    <path class="d-wood" d="M4 80l6-7h54l6 7z"/>
    <path class="d-water2" d="M71 38h24c1 12-3 20-9.6 22v13l6.6 3.4V79H74v-2.6L80.6 73V60C74 58 70 50 71 38z"/><path class="d-roe" d="M72.6 46h20.8C92.6 53 89 58 83 58s-9.6-5-10.4-12z"/><path class="d-roe2" d="M72.6 46h9c-.6 5 0 9 1.4 12-6 0-9.6-5-10.4-12z"/><path class="d-wool" d="M74 40h2.4v5H74z"/><circle class="d-roe a-drip" cx="29" cy="71" r="2"/>${glint(76, 43, 7)}`,
  // dolina Belice: drzewo oliwne i kolumny Selinuntu, z przodu gałązka z wielkimi oliwkami Nocellara
  belice: `
    <path class="d-bread" d="${[50, 61, 72, 83].map((x) => `M${x} 48V18h7v30z`).join('')}"/><path class="d-bread2" d="${[50, 61, 72, 83].map((x) => `M${x + 4.6} 48V18H${x + 7}v30z`).join('')}"/><path class="d-pasta" d="M47 18v-4h35l4 4zM${48} 14V7h26l5 7zM47 48h46v4H47zM82 18h9v-2.6h-9z"/><path class="d-bread2" d="M48 12.6h30l1 1.4H48z"/>
    ${olive(22, 56, 1.5)}
    <path class="d-ground" d="M0 52c30-4 70-4 100 0v28H0z"/><path class="d-ground2" d="M0 66c30-4 70-4 100 0v14H0z"/>
    <path class="d-wood" d="M4 60C26 48 74 48 96 60l-1 2.6C72 52 28 52 5 62.6z"/>
    ${[[18, 53, -62], [38, 49, -30], [62, 50, 32], [84, 54, 62], [36, 58, 200], [64, 58, 160]].map(([x, y, r], i) => `<g transform="translate(${x} ${y}) rotate(${r})"><path class="${i % 2 ? 'd-leaf' : 'd-leaf2'}" d="M0 2C-4-4-4-12 0-18 4-12 4-4 0 2z"/><path class="d-cabbage" d="M0 0c-2-5-2-11 0-16z"/></g>`).join('')}
    ${[[22, 66], [50, 64], [78, 66]].map(([x, y], i) => `<g class="a-swing" style="animation-delay:${-i * 0.8}s"><path class="d-wood" d="M${x - 0.9} ${y - 16}h1.8v7h-1.8z"/><ellipse class="d-reed2" cx="${x}" cy="${y + 1}" rx="${i === 1 ? 12 : 10.6}" ry="${i === 1 ? 14 : 12.4}"/><path class="d-leaf" d="M${x + 4} ${y - 10}c10 4 9 20-4 23.4 5-7 6-16 4-23.4z"/><ellipse class="d-cabbage" cx="${x - 4}" cy="${y - 3}" rx="3.6" ry="5"/></g>`).join('')}`,
  // Scopello: dawna tonnara, skalne iglice w zatoczce, czarna łódź i kotwice, z przodu duży tuńczyk
  tonnara: `
    <path class="d-stone" d="M56 46l5-26 5 4 6-22 8 18 5-6 5 14 8 18z"/><path class="d-stone2" d="M72 2l8 18 5-6 5 14 8 18H80c0-16-3-30-8-44zM61 20l5 4 1 22h-4c0-10-.4-18-2-26z"/><path class="d-leaf" d="M59 31l5-2 2 4-7 3zM84 27l5-1 2 4-6 2z"/>
    <path class="d-water" d="M0 44c30-3 70-3 100 0v36H0z"/><path class="d-water2 a-ripple" d="M42 50h10v1.6H42zM86 62h12v1.6H86zM4 76h11v1.6H4zM70 77h14v1.6H70z"/>
    <path class="d-rock" d="M31 26V6h8v20z"/><path class="d-rock2" d="M36 6h3v20h-3z"/><path class="d-roof" d="M29.6 6.6h10.8V3.6H29.6z"/><path class="d-wall" d="M2 50V24h40v26z"/><path class="d-wall2" d="M34 24h8v26h-8z"/><path class="d-roof" d="M-1 25l7-9h32l7 9z"/><path class="d-dark" d="${arch(18, 50, 10, 15)}M8 30h5v6H8zM20 28h5v5h-5z"/><path class="d-pasta" d="M0 49h46l4 7H0z"/>
    ${anchor(8, 47, 0.8)}${anchor(38, 47, 0.8)}
    <g class="a-bob"><path class="d-lava" d="M50 48c2 3 4 4 6 4h30c5 0 8-4 10-9l3 .6c-1 9-5 15-12 15H58c-5 0-8-4-8-10.6z"/><path class="d-shirt" d="M53 51.6c1 .3 2 .4 3 .4h30c3 0 5-1.4 7-3.6l-.4 3.2c-2 2.2-4 3-6.6 3H56c-1.6 0-2.6-1-3-3z"/></g>
    <path class="d-cobalt" d="M6 68C18 54 48 52 74 65l14-12c-1 8-1 17 2 26L74 71C50 82 20 82 6 68z"/><path class="d-fish" d="M6 68c18 2 44 4 68 3C50 82 20 82 6 68z"/><path class="d-water" d="M14 61.6c14-6 36-6 54 1.6-18-3-38-4-54-1.6z"/><path class="d-cobalt" d="M36 57l5-9c3 3 5 6 6 9.6zM30 70l-4 9c6 0 10-3 12-8.6z"/><path class="d-lemon" d="M55 58l5-5 .6 6.6zM62 61l5-4 .4 5.6zM56 77.6l5 4 .4-6zM63 75l5 3.6.2-5.4z"/><circle class="d-wool" cx="15" cy="66" r="2.2"/><circle class="d-dark" cx="15" cy="66" r="1.2"/>`,
  // Salina: dymiący Stromboli za wodą, tarasy z kamienia na sucho, z przodu gałązka kaparów z kwiatem
  eolie: `
    <path class="d-smoke" d="M70 9c-4-3-2-9 3-9 1-6 9-7 12-3 5-2 11 1 10 6-1 4-7 6-10 3-3 4-8 4-10 2z"/><path class="d-ash" d="M44 42C56 32 64 20 70 8h7c5 12 13 24 25 34z"/><path class="d-ash2" d="M77 8c5 12 13 24 25 34H84c-1-14-4-25-9-34z"/>
    <path class="d-water" d="M0 38h100v42H0z"/><path class="d-water2" d="M60 44h12v1.6H60zM84 48h11v1.6H84z"/>
    <path class="d-leaf" d="M0 80V20c12-5 24-3 32 4 10 8 18 18 34 24 12 4 24 8 34 10v22z"/>
    <path class="d-stone" d="M0 29h38l4 4.6H0zM0 42h50l7 4.6H0z"/><path class="d-stone2" d="M0 31.8h40.6l1.4 1.8H0zM0 44.8h54.4l2.6 1.8H0z"/><path class="d-leaf2" d="M4 29c-1-5 8-5 8 0zM18 29c-1-5 8-5 8 0zM8 42c-1-5 9-5 9 0zM24 42c-1-5 9-5 9 0zM38 42c-1-4 7-4 7 0z"/>
    <path class="d-granite" d="M-1 57h102v23H-1z"/><path class="d-stone" d="M2 59h15v5H2zM30 58.6h17v4.4H30zM62 59h13v5H62zM86 59h14v5H86zM10 67h16v5H10zM44 74h15v5H44zM72 67h16v5H72zM0 75h13v4H0zM86 75h14v4H86z"/><g class="a-sway">${caper(50, 60, 1.06)}</g>${smoke(74, 6, 5)}`,
  // Mondello: Monte Pellegrino nad zatoką, stragan z niebieską markizą, z przodu ośmiornica z cytryną na talerzu
  mondello: `
    <path class="d-stone" d="M0 42V24L8 10l16-6 14 3 12 8 6 13 14 14z"/><path class="d-stone2" d="M38 7l12 8 6 13 14 14H46c0-14-2-26-8-35zM16 8l5 1-3 14-5 3z"/><path class="d-leaf" d="M0 42V32c10-3 20 2 30 1s16 2 24 1l16 8z"/>
    <path class="d-water" d="M0 40h100v16H0z"/><path class="d-water2" d="M4 44h12v1.6H4zM28 47h10v1.6H28z"/><path class="d-pasta" d="M0 54c30-5 70-5 100-1v27H0z"/>
    <path class="d-wood" d="M62 30h2.4v28H62zM93.6 30H96v28h-2.4z"/><path class="d-wool" d="M60 46h38v12H60z"/><path class="d-water2" d="M90 46h8v12h-8z"/><path class="d-cobalt" d="M57 32l5-12h34l5 12v2H57z"/><path class="d-wool" d="M65.8 34v-2l3-12h6.8l-1 12v2zM83.4 34v-2l-1-12h6.8l3 12v2z"/>${[0, 1, 2, 3, 4].map((i) => `<path class="${i % 2 ? 'd-wool' : 'd-cobalt'}" d="M${57 + i * 8.8} 33.4h8.8a4.4 4 0 01-8.8 0z"/>`).join('')}
    <ellipse class="d-stone2" cx="46" cy="72.6" rx="45" ry="8.4"/><ellipse class="d-wool" cx="46" cy="70.8" rx="45" ry="8.4"/>
    <path class="d-pink2" d="M30 60c-2-14-2-30 13-30s15 16 13 30z"/><path class="d-rock2" d="M50 32c8 4 8 16 6 28h-3.6c1.8-10 1.6-20-2.4-28z"/>
    ${[-1, 1].map((f) => `<g transform="translate(43 62) scale(${f} 1)"><g class="a-sway"><path class="d-pink2" d="M4-7c12-2 17 4 22 5 4 0 5-4 2-5-2-.4-3 .4-3 2l-3-.6c0-5 6-7 9-4 4 4 1 11-6 11C17 2 14-1 6 2zM2 0c10-2 14 6 20 7 4 .4 5-3 2.6-4l1.4-2.4c5 2 4 10-3 10C14 10.6 10 6 2 7zM0 0h8c2 6 3 10 1 14-3 3-7 0-6-3l2.4.4C6 8 3 6 0 7z"/><path class="d-pink" d="M10-5.6h2.4v2.4H10zM15-4.6h2.4v2.4H15zM20-2h2.4V.4H20zM9 1.6h2.4V4H9zM14 4.4h2.4v2.4H14z"/></g></g>`).join('')}
    <path class="d-wool" d="M36 48h5v5h-5zM46 48h5v5h-5z"/><path class="d-dark" d="M37.6 49.4h3v3h-3zM47.6 49.4h3v3h-3z"/>
    <path class="d-lemon" d="M74 70c0-9 5-14 12-14s12 5 12 14c-6 2-18 2-24 0z"/><path class="d-wool" d="M76 69c0-7 4-11 10-11s10 4 10 11z"/><path class="d-fire3" d="M85 67.6l-6.6-1.2c.6-3 1.6-4.6 3.2-5.6zM86 66l-2.4-6.4c1.6-.6 3.2-.6 4.8 0zM87 67.6l3.4-6.8c1.6 1 2.6 2.6 3.2 5.6z"/>`,
  // Modica: domy barokowego miasta pną się po zboczu pod kościół ze schodami, z przodu tabliczka czekolady z ziarnem cukru
  modica: `
    <path class="d-leaf" d="M0 80V34C14 18 32 12 50 12s36 6 50 22v46z"/>
    <path class="d-wall" d="M2 44V32h15v12zM19 34V22h15v12zM66 34V22h15v12zM83 44V32h15v12z"/><path class="d-wall2" d="M12 32h5v12h-5zM29 22h5v12h-5zM76 22h5v12h-5zM93 32h5v12h-5z"/><path class="d-bread" d="M0 58V45h17v13zM19 50V36h16v14zM65 50V36h16v14zM83 58V45h17v13z"/><path class="d-bread2" d="M12 45h5v13h-5zM30 36h5v14h-5zM76 36h5v14h-5zM95 45h5v13h-5z"/>
    <path class="d-roof" d="M0 32l4-4h11l4 4zM17 22l4-4h11l4 4zM64 22l4-4h11l4 4zM81 32l4-4h11l4 4zM-1 45l3-4h13l4 4zM17 36l4-4h12l4 4zM63 36l4-4h12l4 4zM81 45l4-4h12l4 4z"/><path class="d-dark" d="M6 36h3v4H6zM23 26h3v4h-3zM70 26h3v4h-3zM87 36h3v4h-3zM5 50h3v5H5zM23 41h3v5h-3zM70 41h3v5h-3zM88 50h3v5h-3z"/>
    <g transform="translate(9 8.3) scale(.82)"><path class="d-pasta" d="M37 46V26h26v20zM41 26V12h18v14zM45 12V0h10v12z"/><path class="d-bread" d="M56 26h7v20h-7zM54 12h5v14h-5zM52 0h3v12h-3z"/><path class="d-tin" d="M44 1c0-9 4-11 6-13 2 2 6 4 6 13z"/><path class="d-bread2" d="M36 25h28v2.2H36zM40 11h20v2.2H40z"/><path class="d-dark" d="${arch(47, 46, 6, 13)}${arch(40, 46, 3.6, 9)}${arch(56.4, 46, 3.6, 9)}${arch(47.6, 23, 4.8, 8)}${arch(48, 10, 4, 7)}"/></g>
    <path class="d-wool" d="M36 46h28l6 16H30z"/><path class="d-stone" d="M35 49h30l.8 2H34.2zM33.6 53h32.8l.8 2H32.8zM32 57h36l.8 2H31.2z"/>
    <path class="d-ground2" d="M0 58c30-3 70-3 100 0v22H0z"/>
    <path class="d-reed" d="M2 62l9-7h30L30 80H4z"/><path class="d-wall" d="M11 55h30l-3 7H6z"/>
    <g class="a-bob"><path class="d-lava2" d="M12 74.6h84V80H12z"/><path class="d-dark" d="M22 52h70l4 23H12z"/><path class="d-wood" d="${[0, 1, 2, 3].map((i) => [0, 1].map((r) => { const t = r ? 64.6 : 54, b = r ? 73 : 62.4, at = (u: number, y: number) => (22 - ((y - 52) / 23) * 10 + u * (70 + ((y - 52) / 23) * 14)).toFixed(1); return `M${at(0.03 + i * 0.245, t)} ${t}H${at(0.225 + i * 0.245, t)}L${at(0.225 + i * 0.245, b)} ${b}H${at(0.03 + i * 0.245, b)}z`; }).join('')).join('')}"/>
    <path class="d-wool" d="${[[28, 57], [37, 60], [47, 56], [55, 60], [65, 57], [73, 60], [83, 56], [88, 60], [22, 68], [30, 71], [41, 67], [48, 71], [60, 68], [69, 71], [80, 67], [89, 71]].map(([x, y]) => `M${x} ${y}h2v2h-2z`).join('')}"/></g>${flakes([[34, 34], [50, 28], [66, 36], [80, 32]])}`,
  // Ragusa: krowa między murkami z kamienia na sucho, z przodu bloki Ragusano wiszące parami na belce
  ragusano: `
    <path class="d-ground" d="M0 38c30-6 70-6 100 0v42H0z"/><path class="d-reed2" d="M0 52c30-3 70-3 100 0v28H0z"/>
    <path class="d-stone" d="M0 42h100v8H0z"/><path class="d-stone2" d="${[3, 13, 24, 33, 88].map((x, i) => `M${x} ${43 + (i % 2) * 3}h7v2.6h-7z`).join('')}M0 48.6h100V50H0z"/>
    <path class="d-rock2" d="M12 58h4.6v18H12zM30 58h4.6v18H30z"/><path class="d-rock" d="M7 57h5v20H7zM35 57h5v20h-5z"/><path class="d-rock" d="M8 41c10-3 22-3 32 0 4 2 5 6 4 12-1 6-3 9-8 10-8 2-18 2-26 0-5-2-6-8-6-13s1-8 4-9z"/><path class="d-rock2" d="M38 40.4c6 1.6 7 6 6 12.6-1 6-3 9-8 10-7 1.8-15 2-22 1 14-1 25-9 24-23.6z"/><path class="d-pink" d="M27 62h8c0 4-2 5.4-4 5.4S27 66 27 62z"/>
    <path class="d-bread" d="M4 34c-4-1-6-4-5-8 2 3 4 4 7 5zM16 34c4-1 6-4 5-8-2 3-4 4-7 5z"/><path class="d-rock2" d="M2 38c-4-1-6 0-8 3 3 2 6 2 8 0zM18 38c4-1 6 0 8 3-3 2-6 2-8 0z"/><path class="d-rock" d="M2 36c3-4 13-4 16 0 1 7-1 12-3 17H5C3 48 1 43 2 36z"/><path class="d-pink" d="M4 51c2-3 10-3 12 0 1 4-2 6-6 6s-7-2-6-6z"/><path class="d-dark" d="M5 41h2.4v2.6H5zM12.6 41H15v2.6h-2.4zM7 52.4h2v2H7zM11 52.4h2v2h-2z"/>
    <path class="d-stone" d="M0 74h100v6H0z"/><path class="d-stone2" d="M4 75h9v2H4zM19 77h9v2h-9zM34 75h9v2h-9z"/>
    <path class="d-wood" d="M43 10h3.6v70H43zM96.4 10h3.6v70h-3.6z"/><path class="d-boat" d="M39 5h64v5H39z"/><path class="d-wood" d="M39 8.6h64V11H39z"/><g class="a-swing">${cheeses(47.6)}</g><g class="a-swing" style="animation-delay:-1s">${cheeses(73.6)}</g>`,
};
