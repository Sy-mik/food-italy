// Winiety Ligurii w stylu dioramy (docs/NAKLEJKI.md, zasada 6): bez konturów, szczegół z plam koloru, cień po wschodniej
// stronie; kolory d-* z flat.css. Treść ta sama co VIG w liguria.ts: jeden znak miejsca i duży produkt z przodu.
// Spoza tekstów miejsc: krzyż św. Jerzego (herb Genui) na latarni.
import { glint } from './kit';

/** łuk szerokości `w` od `x`, podstawa na `y` */
const arch = (x: number, y: number, w: number, h: number) => `M${x} ${y}v${w / 2 - h}a${w / 2} ${w / 2} 0 01${w} 0v${h - w / 2}z`;
/** wąska kamienica liguryjska: podstawa na `y`, zielone okiennice, cień z prawej */
const casa = (x: number, y: number, w: number, h: number, c: string, c2: string) => {
  const rows = Math.floor((h - 5) / 8), cols = w > 13 ? [0.16, 0.6] : [0.32];
  return `<path class="${c}" d="M${x} ${y}v${-h}h${w}v${h}z"/><path class="${c2}" d="M${x + w * 0.74} ${y}v${-h}h${w * 0.26}v${h}z"/><path class="d-roof" d="M${x - 1} ${y - h + 0.4}l2-3.400h${w - 2}l2 3.400z"/>`
    + Array.from({ length: rows }, (_, r) => cols.map((u) => { const a = x + w * u, b = y - h + 3 + r * 8; return `<path class="d-prato" d="M${a - 1.300} ${b}h5.600v4.600h-5.600z"/><path class="d-dark" d="M${a + 0.300} ${b}h2.400v4.600h-2.400z"/>`; }).join('')).join('');
};
/** gałązka bazylii: para za parą wypukłych liści, podstawa łodygi w (x, y), wysokość ok. 44 */
const basil = (x: number, y: number, s: number, r: number) => {
  const leaf = (a: number, b: number, k: number, t: number, c: string, hi: string) => `<g transform="translate(${a} ${b}) rotate(${t}) scale(${k})"><path class="${c}" d="M0 0C-10-3-12-13-7-19-5-22-2-24 0-26 2-24 5-22 7-19 12-13 10-3 0 0z"/><path class="${hi}" d="M0-2C-7-5-9-12-5.500-17.500-4-19.500-2-21.500-.5-22.500z"/></g>`;
  return `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><g class="a-sway"><path class="d-reed2" d="M-1.200 0L-.8-34H.8L1.200 0z"/>${leaf(-1, -8, 0.800, -74, 'd-leaf2', 'd-leaf')}${leaf(1, -8, 0.800, 74, 'd-leaf2', 'd-leaf')}${leaf(-1, -18, 0.860, -52, 'd-leaf', 'd-reed2')}${leaf(1, -18, 0.860, 52, 'd-leaf2', 'd-leaf')}${leaf(-0.500, -27, 0.720, -26, 'd-leaf', 'd-cabbage')}${leaf(1, -27, 0.720, 30, 'd-leaf', 'd-reed2')}${leaf(0, -31, 0.560, 2, 'd-reed2', 'd-cabbage')}</g></g>`;
};

export const VIG_DIO: Record<string, string> = {
  // Genua, stolica: Lanterna na skale z lewej, tarasy kolorowych kamienic i pasiasta fasada San Lorenzo, z przodu port
  genova: `
    <path class="d-reed2" d="M22 62V30c14-12 30-17 46-16 14 1 24 6 32 14v34z"/><path class="d-leaf" d="M66 14c14 1 26 6 34 14v20C92 34 80 22 66 14z"/>
    ${casa(30, 34, 11, 15, 'd-reed', 'd-reed3')}${casa(42, 29, 10, 15, 'd-rosa', 'd-rock')}${casa(76, 28, 10, 14, 'd-bread', 'd-bread2')}${casa(87, 36, 11, 18, 'd-pink', 'd-pink2')}
    ${casa(26, 60, 13, 28, 'd-rosa', 'd-rock')}${casa(86, 60, 14, 26, 'd-reed', 'd-reed3')}
    <path class="d-wool" d="M41 60V30h9V20h11v10h13V9h10v51z"/><path class="d-wall2" d="M80 9h4v51h-4z"/>
    <path class="d-lava" d="M41 34h43v2.400H41zM41 39.200h43v2.400H41zM41 44.400h43v2.400H41zM41 49.600h43V52H41zM41 54.800h43v2.400H41zM50 23.600h11V26H50zM74 13h10v2.400H74zM74 18.200h10v2.400H74zM74 23.400h10v2.400H74zM74 28.600h10V31H74z"/>
    <path class="d-roof" d="M49 20.600l6.500-5 6.500 5zM40 30.600h10v-2H40zM61 30.600h13v-2H61z"/><path class="d-roof" d="M73 9.400c.4-5 3-7.400 6-7.400s5.600 2.400 6 7.400z"/>
    <circle class="d-wool" cx="57.500" cy="39" r="5.400"/><circle class="d-cobalt" cx="57.500" cy="39" r="3.600"/><circle class="d-fire3" cx="57.500" cy="39" r="1.300"/>
    <path class="d-wool" d="${arch(42.500, 60, 9, 14)}${arch(52, 60, 11, 17)}${arch(63.500, 60, 9, 14)}"/><path class="d-dark" d="${arch(44.300, 60, 5.400, 11)}${arch(54, 60, 7, 14)}${arch(65.300, 60, 5.400, 11)}${arch(77, 26, 3.600, 8)}"/>
    <path class="d-water" d="M0 80V60h100v20z"/><path class="d-stone" d="M24 60h76v4.600H24z"/><path class="d-stone2" d="M24 63h76v1.600H24z"/><path class="d-water2" d="M52 74h12v1.400H52zM84 68.600h9V70h-9zM30 77h9v1.400h-9z"/>
    <path class="d-stone" d="M0 80V64c3-6 8-8 13-8s11 3 13 9l2 15z"/><path class="d-stone2" d="M17 57c5 1 8 4 9 8l2 15H18c2-8 2-16-1-23z"/>
    <path class="d-wool" d="M7 58l1.600-26h9L19.200 58z"/><path class="d-wall2" d="M14.400 32h3.200L19.200 58h-4z"/><path class="d-wool" d="M5.400 32v-3.600h15.400V32zM8.600 28.400l1-22h7l1 22z"/><path class="d-wall2" d="M13.800 6.400h2.800l1 22h-3z"/><path class="d-wool" d="M7 6.400V3.200h12.200v3.200z"/>
    <path class="d-tin" d="M9.400 3.200v-8h7.400v8z"/><path class="d-fire3" d="M10.800 2.400v-6.200h4.600v6.200z"/><path class="d-tin" d="M8.400-4.800c.6-3.400 2.600-5 4.700-5s4.100 1.600 4.700 5z"/><path class="d-dark" d="M12.300-9.600h1.600v-4h-1.600z"/>
    <path class="d-wool" d="M8.600 40h9.200v8c0 3-2.400 4.600-4.600 5.600C11 52.600 8.600 51 8.600 48z"/><path class="d-shirt" d="M12.200 40h2v13.200l-1 .4-1-.4zM8.600 44.400h9.200v2H8.600z"/>
    <g transform="translate(66 71)"><g class="a-bob"><path class="d-shirt" d="M-14 0h29l-4 6H-10z"/><path class="d-wool" d="M-14 0h29l-.8 1.600h-27.400z"/><path class="d-shirt2" d="M7 1.600h7.200L11 6H5z"/><path class="d-wool" d="M-6 0v-5h9v5z"/><path class="d-cobalt" d="M-4.600-3.800h2.600v2h-2.600zM-.8-3.800h2.600v2H-.8z"/><path class="d-wood" d="M5 0v-9h1.400v9z"/></g></g>
    ${glint(13, -1, 8)}`,
  // Pra’: szklarnie na tarasach nad morzem, domy obok, z przodu dwie duże gałązki bazylii w skrzynce
  basilico: `
    <path class="d-water" d="M56 80V32h44v48z"/><path class="d-water2" d="M84 41h9v1.400h-9zM74 37h7v1.400h-7zM88 50h8v1.400h-8z"/>
    <path class="d-reed2" d="M0 80V20c12-8 26-10 38-4 12 7 22 14 34 40l6 24z"/><path class="d-leaf" d="M38 16c12 7 22 14 34 40l6 24H60C58 52 52 30 38 16z"/>
    ${casa(3, 28, 12, 21, 'd-rosa', 'd-rock')}${casa(16, 24, 11, 17, 'd-reed', 'd-reed3')}
    ${[[4, 43, 40], [2, 62, 50]].map(([x, y, w]) => `<path class="d-stone" d="M${x - 4} ${y}h${w + 8}v4H${x - 4}z"/><path class="d-stone2" d="M${x - 4} ${y + 2.600}h${w + 8}V${y + 4}H${x - 4}z"/><path class="d-water2" d="M${x} ${y}v-9${Array.from({ length: w / 10 | 0 }, () => 'l5-5 5 5').join('')}v9z"/><path class="d-leaf" d="M${x} ${y}v-4h${(w / 10 | 0) * 10}v4z"/><path class="d-wool" d="${Array.from({ length: (w / 10 | 0) + 1 }, (_, i) => `M${x + i * 10 - 0.600} ${y}v-8h1.200v8z`).join('')}M${x} ${y - 8.600}h${(w / 10 | 0) * 10}v1.200H${x}z"/>`).join('')}
    <path class="d-ground" d="M0 80V66c30-4 66-4 100 2v12z"/>
    ${basil(56, 72, 0.800, -14)}${basil(90, 72, 0.780, 14)}${basil(73, 73, 1.080, 0)}
    <path class="d-boat" d="M44 68h56v12H44z"/><path class="d-wood" d="M44 73.200h56v1.600H44zM90 68h10v12H90z"/><path class="d-dark" d="M47 70h2v1.600h-2zM47 77h2v1.600h-2zM95 70h2v1.600h-2zM95 77h2v1.600h-2z"/>`,
  // Recco: pastelowe domy nad kamykami i łódź, z przodu duża okrągła focaccia z serem wypływającym spod cienkiego ciasta
  recco: `
    <path class="d-leaf" d="M0 60V22c14-10 28-10 40-4 16-12 36-12 60 2v40z"/><path class="d-leaf2" d="M62 11c14-2 26 2 38 9v40H84C84 36 78 20 62 11z"/>
    ${casa(4, 52, 14, 30, 'd-rosa', 'd-rock')}${casa(19, 52, 13, 36, 'd-reed', 'd-reed3')}${casa(33, 52, 15, 28, 'd-wall', 'd-wall2')}${casa(49, 52, 13, 34, 'd-pink', 'd-pink2')}${casa(63, 52, 15, 27, 'd-bread', 'd-bread2')}
    <path class="d-water" d="M76 58V40h24v18z"/><path class="d-water2" d="M86 44h9v1.300h-9z"/>
    <path class="d-granite" d="M0 80V52h78c8 1 16 3 22 6v22z"/><path class="d-granite2" d="M6 55h4v2H6zM24 54.600h5v2h-5zM46 55h4v2h-4zM66 55.600h5v2h-5zM3 62h4v2H3zM92 64h5v2h-5z"/>
    <g transform="translate(87 51)"><g class="a-bob"><path class="d-cobalt" d="M-14-3C-8 0 8 0 13-4L9 5H-9z"/><path class="d-wool" d="M-14-3C-8 0 8 0 13-4l-.8 2C7 1.600-8 1.600-13.200-1z"/><path class="d-wood" d="M-4-2h9v1.400h-9z"/></g></g>
    <ellipse class="d-lava2" cx="50" cy="69" rx="45" ry="13.600"/><ellipse class="d-lava" cx="50" cy="66.600" rx="45" ry="13"/>
    <ellipse class="d-bread2" cx="50" cy="65.600" rx="41" ry="11.400"/><ellipse class="d-bread" cx="49" cy="64.600" rx="38.500" ry="10"/>
    <path class="d-pasta" d="M22 61c3-3 9-4 13-2 2 2-2 4-6 4s-9 1-7-2zM45 57.600c4-2 10-1.600 12 .4 1 2-4 3-8 2.600s-6-1.600-4-3zM66 60c4-2 11-1 13 1.600 1 2.400-5 3-9 2s-6-2.400-4-3.600zM30 68.600c4-2 11-1.600 13 .6 1 2-5 3-9 2.400s-6-1.800-4-3z"/>
    <path class="d-bread2" d="M38 60.600h4v1.800h-4zM60 63h4v1.800h-4zM18 66h4v1.600h-4zM76 66.600h4v1.600h-4zM48 70h4v1.600h-4zM26 57.600h3V59h-3z"/>
    <path class="d-lava" d="M50 65l12 14 18-5z"/><path class="d-wool" d="M50 65l12 14 1-3.600-11-11.400zM50 65l30 9-1.600 1.600L58 69.600z"/>
    <path class="d-wool" d="M61 78.600c0-3 2-3 2.400-1 .6-3 3-3 3.400-.6.6-3 3.400-3 4-.6.8-2 3.600-2.400 4 0 1-2 4-1.600 4.200.6L78 80H62z"/>`,
};
