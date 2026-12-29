// Winiety Kampanii w stylu dioramy (docs/NAKLEJKI.md, zasada 6): bez konturów, szczegół z plam koloru, cień po wschodniej
// stronie; kolory d-* z flat.css. Treść ta sama co VIG w campania.ts: jeden znak miejsca i duży produkt z przodu.
// Spoza tekstów miejsc: Castel Nuovo z marmurowym łukiem między wieżami, kopuła i kamienice w Neapolu, tarcza miasta
// (złoto nad czerwienią) i cokół z majoliki w duchu krużganka Santa Chiara (1739–1742, Domenico Antonio Vaccaro; wzór
// umowny); w Gragnano kształt rurek z przodu. Wezuwiusz bez dymu, bo od 1944 roku nie wybuchał.
// Dodane dla ruchu, też spoza tekstów: chorągiewki na wieżach Castel Nuovo w Neapolu.
import { flag } from './dio-kit';

/** łuk szerokości `w` od `x`, podstawa na `y` */
const arch = (x: number, y: number, w: number, h: number) => `M${x} ${y}v${w / 2 - h}a${w / 2} ${w / 2} 0 01${w} 0v${h - w / 2}z`;
/** okrągła wieża Castel Nuovo: korpus szerokości `w` od `x`, szczyt na `y`, podstawa na 70 */
const tower = (x: number, y: number, w: number) => `<path class="d-ash" d="M${x} 70V${y + 9}h${w}V70z"/><path class="d-ash2" d="M${x + w * 0.68} 70V${y + 9}h${w * 0.32}V70z"/><path class="d-ash" d="M${x - 2} 70l2-12h${w}l2 12z"/><path class="d-ash2" d="M${x + w * 0.68} 58h${w * 0.32}l2 12h${-w * 0.3 - 2}z"/><path class="d-granite2" d="M${x} 56.600h${w}v1.800h${-w}zM${x} 40h${w}v1.400h${-w}z"/>
  <path class="d-lava" d="M${x - 2} ${y + 6}h${w + 4}l-2 4.600H${x}z"/><path class="d-ash" d="M${x - 2} ${y + 7}V${y}h4v3h${(w - 8) / 3}v-3h4v3h${(w - 8) / 3}v-3h4v3h${(w - 8) / 3 - 4 + 0.01}v-3h4v7z"/><path class="d-ash2" d="M${x + w * 0.7} ${y + 7}v-4h${w * 0.3 - 2}v-3h4v7z"/><path class="d-dark" d="M${x + w * 0.36} ${y + 18}h2.800v5h-2.800zM${x + w * 0.36} 46h2.800v5h-2.800z"/>`;
/** kiść piennolo: małe pomidorki ze szpicem, zawieszone w (x, y) */
const piennolo = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})"><path class="d-reed3" d="M-.8-7h1.600V4H-.8z"/>${[[-5, 5], [5, 5], [0, 9], [-8, 13], [8, 13], [-3.500, 17], [4, 18], [-7, 23], [7.500, 24], [0, 27], [-3.500, 33], [4, 33.500], [0, 40]].map(([a, b], i) => `<path class="${['d-shirt', 'd-fire', 'd-cork'][i % 3]}" d="M${a - 5} ${b}a5 5 0 0110 0c0 3-2.500 5-5 7-2.500-2-5-4-5-7z"/><path class="d-lardo" d="M${a - 3.200} ${b - 0.500}c0-1.800 1-2.900 2.400-3.100.4.900-1.200 1.500-1 3.300z"/>`).join('')}<path class="d-leaf2" d="M-7 0l5 1 2-4 2 4 5-1-4 4h-6z"/></g>`;
/** pomidor San Marzano: podłużny, środek w (x, y), ok. 14 × 34, ogonek u góry */
const marzano = (x: number, y: number, s: number, r: number) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path class="d-fire" d="M0-15C6-16 8.500-10 8-3 7.600 4 8 11 4.500 15.500 2.500 18-2.500 18-4.500 15.500-8 11-7.600 4-8-3-8.500-10-6-16 0-15z"/><path class="d-cork" d="M3-15C7-14.500 8.400-9 8-3 7.600 4 8 11 4.500 15.500 3.500 16.800 2 17.400.5 17.400 5 9 5-4 3-15z"/><path class="d-lardo" d="M-4.600-9c1-2 2-2.400 3-2.400-1.400 4-1.600 9-1 14-2-3-3-8-2-11.600z"/><path class="d-leaf2" d="M-7-14l5-.6L-1-20h2l1 5.400 5 .6-5 2.400L0-9l-2-2.600z"/></g>`;
/** cytryna owalna (femminello) z liśćmi: środek w (x, y), ok. 34 × 24 */
const lemon = (x: number, y: number, s: number, r: number) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path class="d-leaf2" d="M-13-6C-20-18-10-22 0-20c-1 8-6 13-13 14z"/><path class="d-leaf" d="M-13-6C-14-15-8-20 0-20c-3 6-7 11-13 14z"/><path class="d-lemon" d="M-19 0c1-2 3-2 4-4C-11-11 11-12 15-4c1 2 3 2 4 4-1 2-3 2-4 4C11 12-11 12-15 4c-1-2-3-2-4-4z"/><path class="d-reed3" d="M15-4c1 2 3 2 4 4-1 2-3 2-4 4C11 11-6 12-12 7 0 9 11 6 15-4z"/><path class="d-fire3" d="M-10-3c3-4 9-5 14-4-4 1-9 2-13 5z"/></g>`;
/** otwarty omułek: zawias na dole w (x, y), ok. 26 × 30 */
const mussel = (x: number, y: number, s: number, r: number) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path class="d-lava2" d="M0 0C-13-6-17-20-10-29-3-27 1-14 0 0z"/><path class="d-lava2" d="M0 0C-2-14 3-27 10-30c8 8 4 24-10 30z"/><path class="d-cobalt" d="M-1-3C-11-9-14-20-9-27-12-18-8-9-1-3zM2-3C11-8 15-19 10-28 11-18 8-9 2-3z"/><path class="d-water2" d="M1-3C1-14 4-22 9-26c4 8 1 17-8 23z"/><path class="d-fire2" d="M2-5c0-8 2-14 6-17 3 6 1 13-6 17z"/><path class="d-roe" d="M4-7c3-3 5-8 4-13 2 5 0 10-4 13z"/></g>`;
/** pęk nitek przewieszony przez trzcinę: szerokość `w` od `x`, góra na `y`, długość `h` */
const drying = (x: number, y: number, w: number, h: number) => `<path class="d-bread" d="M${x} ${y}h${w}v${h}l${-w / 6} -2${Array.from({ length: 5 }, (_, i) => `l${-w / 6} ${i % 2 ? -2 : 2}`).join('')}z"/><path class="d-pasta" d="${[0.06, 0.28, 0.5, 0.72].map((d) => `M${x + w * d} ${y}h${w * 0.09}v${h - 2.500}h${-w * 0.09}z`).join('')}"/><path class="d-bread2" d="${[0.19, 0.41, 0.63, 0.88].map((d) => `M${x + w * d} ${y + 1.500}h${w * 0.05}v${h - 3.500}h${-w * 0.05}z`).join('')}"/>`;

export const VIG_DIO: Record<string, string> = {
  // Neapol, stolica: Castel Nuovo z białym łukiem między ciemnymi wieżami, kopuła z majoliki i kamienice, cokół z majoliki
  napoli: `
    <path class="d-leaf" d="M2 70V32c12-10 28-16 44-16 20 0 38 6 52 18v36z"/><path class="d-leaf2" d="M60 17c14 2 28 8 38 17v36H60z"/>
    <path class="d-roe2" d="M22 44V22h12v22z"/><path class="d-rosa" d="M57 40V14h11v26z"/><path class="d-lemon" d="M68 40V20h9v20z"/><path class="d-wall2" d="M65 14h3v26h-3zM74.500 20H77v20h-2.500z"/><path class="d-dark" d="M59 18h2.200v3.400H59zM63 18h2.200v3.400H63zM59 25h2.200v3.400H59zM63 25h2.200v3.400H63zM70 24h2.200v3.400H70zM25 26h2.200v3.400H25z"/>
    <path class="d-wall" d="M27 30V19h16v11z"/><path class="d-copper2" d="M26 19.500C26 8 30 2 35 1c5 1 9 7 9 18.500z"/><path class="d-lemon" d="M32.600 1.800L35 1l2.400.8C40 7 40.600 13 40.600 19.500h-3C37.600 13 37 7 35 4c-2 3-2.600 9-2.600 15.500h-3C29.400 13 30 7 32.600 1.800z"/><path class="d-wall" d="M33 2v-6h4v6z"/><path class="d-copper2" d="M32-4l3-4.600L38-4z"/>
    <path class="d-ash" d="M18 70V30h64v40z"/><path class="d-lava" d="M18 32h64v2.400H18z"/><path class="d-ash" d="${[24, 30, 36, 60, 66, 72].map((x) => `M${x} 30v-3.600h3.600V30z`).join('')}"/><path class="d-ash2" d="M56 34.400h22V70H56z"/><path class="d-dark" d="M29 42h3v5h-3zM29 53h3v5h-3z"/>
    <path class="d-wool" d="M58 70V24h18v46z"/><path class="d-wool" d="M57 24.400a10 7.400 0 0120 0z"/><path class="d-marble2" d="M72.500 24.400H76V70h-3.500zM67 17c6 .3 10 3.400 10 7.400h-3.500c0-3.600-2.500-6.400-6.500-7.400z"/><path class="d-dark" d="${arch(61.500, 70, 11, 18)}${arch(62.500, 47, 9, 11)}"/><path class="d-marble2" d="M57 48.500h20v2.200H57zM57 33h20v1.600H57zM60 38h3v-3h-3zM65.500 38h3v-3h-3zM71 38h3v-3h-3z"/><path class="d-boat" d="${arch(63, 70, 8, 15)}"/>
    ${flag(11, -6, 20, 'd-lemon')}${flag(87, -6, 20)}${tower(2, 14, 19)}${tower(37, 14, 19)}${tower(78, 14, 19)}
    <path class="d-wool" d="M-2 69.600h104V82H-2z"/><path class="d-cobalt" d="M-2 69.600h104v1.900H-2zM-2 80.100h104V82H-2z"/><path class="d-copper2" d="${[4, 16, 28, 66, 78, 90].map((x) => `M${x} 77.500c0-3 2.500-4.800 5-4.800-.4 3-2 4.800-5 4.800zM${x + 9} 77.500c0-3-2-4.800-4-4.800.2 3 1.600 4.800 4 4.800z`).join('')}"/>${[8.600, 20.600, 32.600, 70.600, 82.600, 94.600].map((x) => `<circle class="d-lemon" cx="${x}" cy="76.600" r="2.300"/>`).join('')}
    <path class="d-cobalt" d="M38 58h24v15.500c0 5-6.500 7.500-12 9.500-5.500-2-12-4.500-12-9.500z"/><path class="d-lemon" d="M40 60h20v10.500H40z"/><path class="d-shirt" d="M40 70.500h20v3c0 3.600-5 5.600-10 7.400-5-1.800-10-3.800-10-7.400z"/>`,
  // Wezuwiusz: grzbiet Sommy po lewej i stożek z kraterem po prawej, pod żerdzią kiście piennolo, z przodu San Marzano
  vesuvio: `
    <path class="d-ash2" d="M0 66C2 44 10 25 21 18c6-1 11 5 17 11L52 66z"/><path class="d-ash" d="M0 66C2 44 10 25 21 18c0 14-4 32-6 48z"/>
    <path class="d-lava" d="M20 70C36 50 44 22 54 5l4 2 6-2 5 1c9 20 18 44 31 60v4z"/><path class="d-lava2" d="M64 5l5 1c9 20 18 44 31 60v4H66c4-24 3-45-2-65z"/><path class="d-ash" d="M54 5l4 2 6-2 5 1-4 4-5-1-4 2z"/>
    <path class="d-leaf" d="M0 80V60c30-6 66-6 100 0v20z"/><path class="d-leaf2" d="M0 80v-9c30-5 66-5 100 0v9z"/><path class="d-reed2" d="M46 62c18-2 36-1 54 1.500v2.500c-18-2.500-36-3.500-54-1.600z"/>
    <path class="d-wood" d="M3 80V39h4v41zM43 80V39h4v41z"/><path class="d-boat" d="M-1 39h52v4.400H-1z"/><g class="a-swing">${piennolo(15, 46, 0.720)}</g><g class="a-swing" style="animation-delay:-0.8s">${piennolo(35, 46, 0.720)}</g>
    ${marzano(62, 62, 0.96, 24)}${marzano(91, 63, 0.94, -20)}${marzano(77, 62, 1.120, 4)}`,
  // Castel Volturno: bawolica w błotnistym stawie przed mleczarnią, z przodu duża kula mozzarelli na desce
  bufala: `
    <path class="d-reed2" d="M0 80V46c30-8 68-8 100 0v34z"/><path class="d-wall" d="M58 52V22h36v30z"/><path class="d-wall2" d="M84 22h10v30H84z"/><path class="d-roof" d="M54 24l22-13 22 13z"/><path class="d-rock2" d="M76 11l22 13H84z"/><path class="d-dark" d="M64 30h5v6h-5zM75 30h5v6h-5zM86 30h4v6h-4z"/>
    <path class="d-boat" d="M-2 70c0-10 20-15 42-14 20 0 34 4 34 11 0 8-14 13-38 13H4c-4-2-6-5-6-10z"/><path class="d-bread2" d="M4 72h16v1.600H4zM12 76h20v1.500H12z"/>
    <path class="d-lava2" d="M20 66c-3-14 0-28 10-31 10-2 22-1 29 4 7 6 8 18 6 27z"/><path class="d-lava" d="M20 66c-3-14 0-28 10-31 10-2 18-1 24 1-10 6-18 14-20 30z"/>
    <g class="a-graze"><path class="d-lava" d="M32 35c-6-6-16-7-22-1-3 4-7 9-9 14-1 4 2 7 6 7 5 0 9-3 12-3 6 0 11-2 14-6z"/><path class="d-lava2" d="M12 52c5-1 9-2 12-6 3-3 7-4 10-3-1 5-7 9-15 9-3 0-6 2-9 3z"/>
    <path class="d-granite" d="M12 33C6 22 12 12 24 11c-7 4-9 11-5 19zM22 32c2-9 10-14 20-10-7 0-12 5-13 12z"/><path class="d-granite2" d="M24 11c-7 4-9 11-5 19l-3 1.500C11 22 14 14 24 11zM42 22c-7 0-12 5-13 12l-3-.6c1-7 7-12 16-11.400z"/><path class="d-lava2" d="M24 35c4-2 9-1 12 2-3 3-8 3-11 1z"/><circle class="d-wool" cx="12.600" cy="40" r="1.900"/><circle class="d-dark" cx="12.300" cy="40" r="1.100"/><path class="d-ash" d="M2 48c3-1 5 0 6 2-1 3-3 4.600-5 4-2-1-2-4-1-6z"/></g>
    <path class="d-wood" d="M42 72h58v8H42z"/><path class="d-boat" d="M42 70h58v5H42z"/>
    <path class="d-wool" d="M62 51c1-4 5-5 8-4 3-1 7 0 8 4 8 2 13 7 13 12 0 6-9 9-21 9s-21-3-21-9c0-5 5-10 13-12z"/><path class="d-smoke" d="M78 51c8 2 13 7 13 12 0 6-9 9-21 9-6 0-11-.7-15-2 16 1 28-6 23-19z"/><path class="d-wall2" d="M62 51.500c5 2.600 11 2.600 16 0-2 4-5 5-8 5s-6-1-8-5z"/>
    <circle class="d-wool" cx="95" cy="66" r="6.400"/><path class="d-smoke" d="M97 60c5 2 6 8 2 11-2 2-6 1.600-8 .4 5-1 8-5 6-11.400z"/>`,
  // Sorrento: urwisko nad morzem, cytryny pod żerdziami i matami słomy (pagliarelle), z przodu dwie duże cytryny
  limoni: `
    <path class="d-water" d="M0 80V44h40v36z"/><path class="d-water2" d="M3 50h9v1.400H3zM8 58h8v1.400H8zM2 66h7v1.400H2z"/>
    <path class="d-wall2" d="M20 80c4-10 0-16 6-24-2-6 4-10 4-16h70v40z"/><path class="d-granite2" d="M20 80c4-10 0-16 6-24-2-6 4-10 4-16h9c-2 8-5 10-3 17-6 7-3 13-7 23zM60 46h7l-3 14h-6z"/>
    <path class="d-leaf2" d="M28 42h72v6H28z"/><path class="d-wood" d="${[31, 53, 75, 95].map((x) => `M${x} 44V10h2.600v34z`).join('')}"/>
    ${[42, 64, 86].map((x) => `<path class="d-wood" d="M${x - 1.500} 44V32h3v12z"/><g class="a-sway" style="animation-delay:${-x / 30}s"><path class="d-leaf" d="M${x - 11} 32c-3-6 1-12 7-12 3-4 9-4 12 0 5 0 7 7 3 12-6 3-16 3-22 0z"/><path class="d-leaf2" d="M${x + 4} 18.500c1.500 0 3 .5 4 1.500 5 0 7 7 3 12-4 2-8 2.400-12 2.300 5-4 7-10 5-15.800z"/>${[[-6, 29], [0, 23], [5, 30], [-1, 32]].map(([a, b]) => `<ellipse class="d-lemon" cx="${x + a}" cy="${b}" rx="2.300" ry="2.900"/>`).join('')}</g>`).join('')}
    <path class="d-reed" d="M26 6l74-2v8l-74 2z"/><path class="d-reed3" d="M26 11l74-2v3l-74 2zM36 5.800h2V13h-2zM50 5.400h2v7.200h-2zM64 5h2v7.200h-2zM78 4.600h2v7.200h-2zM91 4.200h2v7.200h-2z"/>
    ${lemon(72, 63, 1.200, 8)}${lemon(35, 66, 1, -10)}`,
  // Gragnano: domy przy ulicy pod górami Lattari, makaron na trzcinach w słońcu, z przodu pęk spaghetti i rurki
  gragnano: `
    <path class="d-leaf2" d="M0 50C12 28 24 16 36 20 48 4 66 6 76 18c10-2 18 8 24 22v24H0z"/><path class="d-leaf" d="M0 50C12 28 24 16 36 20c-4 14-14 26-22 38H0z"/>
    <path class="d-roe2" d="M0 66V26h21v40z"/><path class="d-meat" d="M15 26h6v40h-6z"/><path class="d-roof" d="M-2 27l12-8 13 8z"/><path class="d-dark" d="M4 32h4v6H4zM12 32h3v6h-3zM4 44h4v6H4z"/><path class="d-rosa" d="M79 66V22h21v44z"/><path class="d-pink2" d="M93 22h7v44h-7z"/><path class="d-roof" d="M77 23l12-8 13 8z"/><path class="d-dark" d="M83 28h4v6h-4zM90 28h3v6h-3zM83 40h4v6h-4z"/>
    <path class="d-granite" d="M0 80V62h100v18z"/><path class="d-granite2" d="M0 74h100v6H0z"/>
    <path class="d-wood" d="M23 70V26h3v44zM74 70V26h3v44zM48.500 60V26h3v34z"/><g class="a-swing">${drying(27, 30, 21, 32)}</g><g class="a-swing" style="animation-delay:-0.8s">${drying(52, 30, 21, 32)}</g><path class="d-boat" d="M20 27.500h60v3.400H20z"/>
    <path class="d-bread2" d="M8 72.500l58-12 3 9-59 11.500z"/><path class="d-bread" d="M7 69.500l59-12 2.400 6.600-59.400 12z"/><path class="d-pasta" d="M8 71l59-12 .5 1.500-59 12zM9.400 75l58.600-12 .4 1.300-58.600 12z"/><path class="d-shirt" d="M34 62.500l8-1.700 3.400 13-8 1.700z"/><path class="d-shirt2" d="M36 73l9-1.800.4 2.600-8 1.700z"/>
    ${[[76, 68, 0], [90, 70, 12], [83, 76, -6]].map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})"><path class="d-bread" d="M-7-5H7V5H-7z"/><path class="d-bread2" d="M-7 1.500H7V5H-7zM-3-5h1.200V5H-3zM1-5h1.200V5H1z"/><ellipse class="d-pasta" cx="-7" rx="2.700" ry="5"/><ellipse class="d-dark" cx="-7" rx="1.500" ry="3.300"/><ellipse class="d-bread2" cx="7" rx="1.800" ry="5"/></g>`).join('')}`,
  // Pozzuoli: trzy marmurowe kolumny Macellum z pasem dziur po małżach, łódź i boje z linami, z przodu otwarte omułki
  pozzuoli: `
    <path class="d-water" d="M0 80V40h100v40z"/><path class="d-water2" d="M30 48h9v1.400h-9zM4 60h8v1.400H4zM88 58h9v1.400h-9z"/>
    <path class="d-granite" d="M48 56v-6h48v6z"/><path class="d-granite2" d="M44 60v-5h56v5z"/>${[52, 67, 82].map((x) => `<path class="d-marble" d="M${x} 50V4h9v46z"/><path class="d-marble2" d="M${x + 6} 4h3v46h-3z"/><path class="d-granite" d="M${x - 1.500} 4V0h12v4z"/><path class="d-granite2" d="M${x} 24h9v9h-9z"/><path class="d-dark" d="M${x + 1.500} 25.500h1.800v1.800h-1.800zM${x + 5} 26.500h1.800v1.800H${x + 5}zM${x + 2.500} 29.500h1.800v1.800h-1.800zM${x + 6} 30h1.800v1.800H${x + 6}z"/>`).join('')}
    <g class="a-bob"><path class="d-wood" d="M22 44V12h2.200v32z"/><path class="d-wool" d="M25 14c9 5 13 14 14 24H25z"/><path class="d-wall2" d="M32 20c4 5 6.500 11 7 18h-5c0-6 0-12-2-18z"/><path class="d-cobalt" d="M4 42c14 3 28 3 41-1-1 7-4 11-8 12H13c-5-1-8-5-9-11z"/><path class="d-wool" d="M4 42c14 3 28 3 41-1l-.7 3c-13 3.600-26 3.600-39.600.8z"/></g>
    <circle class="d-pumpkin" cx="6" cy="63" r="3.400"/><circle class="d-pumpkin" cx="95" cy="66" r="3.400"/>
    ${mussel(20, 79, 0.96, -14)}${mussel(80, 79, 0.96, 12)}${mussel(50, 80, 1.120, 0)}`,
};
