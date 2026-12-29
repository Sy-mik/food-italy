// Winiety Lombardii w stylu dioramy (docs/NAKLEJKI.md, zasada 6): bez konturów, szczegół z plam koloru, cień po wschodniej
// stronie; kolory d-* z flat.css. Treść ta sama co VIG w lombardia.ts.
// Dodane dla ruchu, też spoza tekstów: chorągiewki na wieży w Bergamo.
import { flakes, glint, smoke } from './kit';
import { flag } from './dio-kit';

/** sterczyna Duomo: słupek szerokości `w` od `y` do `y1` z iglicą wysokości `h` */
const pinnacle = (x: number, y: number, y1: number, h: number, w = 4) => `<path class="d-marble" d="M${x - w / 2} ${y1}V${y}L${x} ${y - h}l${w / 2} ${h}V${y1}z"/><path class="d-marble2" d="M${x} ${y - h}l${w / 2} ${h}V${y1}h${-w / 2}z"/>`;
/** ostrołuk szerokości `w` od `x`, podstawa na `y` */
const lancet = (x: number, y: number, w: number, h: number) => `M${x} ${y}v${w * 0.7 - h}q.2${-w * 0.5} ${w / 2}${-w * 0.7}q${w / 2 - 0.2} ${w * 0.2} ${w / 2} ${w * 0.7}v${h - w * 0.7}z`;
/** topola: podstawa na `y` */
const poplar = (x: number, y: number, h: number) => `<g class="a-sway" style="animation-delay:${(-x / 25).toFixed(1)}s"><path class="d-wood" d="M${x - 0.9} ${y}v-6h1.8v6z"/><path class="d-leaf" d="M${x} ${y - h}c4 6 5 ${h * 0.5} 3 ${h - 4}h-6c-2-${(h * 0.3).toFixed(1)}-1-${(h * 0.7).toFixed(1)} 3-${h - 4}z"/><path class="d-leaf2" d="M${x} ${y - h}c4 6 5 ${h * 0.5} 3 ${h - 4}h-2.400c1.400-${(h * 0.4).toFixed(1)} 1-${(h * 0.7).toFixed(1)}-.6-${h - 4}z"/></g>`;
/** wiecha ryżu: źdźbło od (x, y) przewieszone w bok (`f`: -1 w lewo), z dużymi ziarnami */
const rice = (x: number, y: number, s: number, f: number) => `<g transform="translate(${x} ${y}) scale(${s * f} ${s})"><g class="a-sway" style="animation-delay:${(-x / 25).toFixed(1)}s"><path class="d-reed2" d="M-1.400 0C-2-16-1-28 5-36c4-5 10-5 14-1l-1.200 1.600c-4-3-8-2.600-11 1C1.600-27 .8-15 1.400 0z"/><path class="d-leaf" d="M-1 0C-3-12-8-20-14-24c9 2 14 9 15.600 24zM0 0c0-9 4-15 11-18C6-12 3-7 2 0z"/>
  ${[[6, -37, 40], [11, -40.6, 70], [16, -40, 105], [20, -36, 140], [21.6, -30.600, 165], [8, -31.600, 150], [12.600, -34, 160], [16, -29, 172], [20.400, -25, 176], [11.400, -27, 170], [15.400, -23, 176], [19, -19.400, 180]].map(([a, b, r], i) => `<ellipse class="${i % 3 === 2 ? 'd-reed' : 'd-fire3'}" cx="${a}" cy="${b}" rx="1.900" ry="3.400" transform="rotate(${r} ${a} ${b})"/>`).join('')}</g></g>`;
/** dynia: środek, promienie, kolory ciemny i jasny */
const pumpkin = (x: number, y: number, rx: number, ry: number, dark: string, mid: string, light: string) => `<ellipse class="${dark}" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/><ellipse class="${mid}" cx="${x - rx * 0.14}" cy="${y}" rx="${rx * 0.8}" ry="${ry}"/><ellipse class="${dark}" cx="${x}" cy="${y}" rx="${rx * 0.54}" ry="${ry}"/><ellipse class="${light}" cx="${x - rx * 0.06}" cy="${y}" rx="${rx * 0.4}" ry="${ry}"/>
  <path class="d-reed2" d="M${x - 2} ${y - ry + 2}c0-4-1-6-3.600-7l3-2.400c4 2 5 5 5 9.400z"/>`;
/** kapusta włoska: luźne liście z jasnymi nerwami wokół zwartej główki, środek w (x, y) */
const cabbage = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})"><path class="d-leaf2" d="M0 14C-9 17-19 13-20 4c-4-6-1-13 5-14 2-6 9-8 15-5 6-3 13-1 15 5 6 1 9 8 5 14-1 9-11 13-20 10z"/>
  <path class="d-leaf" d="M-2 13c-9 1-15-4-15-11-3-5 0-9 4-9 1 8 5 15 11 20zM2 13c9 1 15-4 15-11 3-5 0-9-4-9-1 8-5 15-11 20z"/><path class="d-reed2" d="M0 12C-8 11-12 4-10-3c1-6 6-9 10-9s9 3 10 9c2 7-2 14-10 15z"/><path class="d-cabbage" d="M0 12C-6 9-9 3-7-3c1-4 4-6 7-7 3 3 5 7 5 12 0 4-2 8-5 10z"/>
  <path class="d-pasta" d="M-.8 11C-2 4-1.600-3 0-9.600 1.400-3 1.600 4 .8 11zM-1 3l-5-4 .4-1.400L-.8 1zM.6-1l3-3.600.8 1.200L.8 1.400zM-15.600 3.600l1.600-.6c1 4 4 7 8 8.600l-.6 1.400c-5-1.600-8-5-9-9.400zM15.600 3.600L14 3c-1 4-4 7-8 8.600l.6 1.400c5-1.600 8-5 9-9.400z"/></g>`;
/** casoncello: półksiężyc wgnieciony pośrodku, z zagniecionym brzegiem na dole; (x, y) to środek brzegu */
const casoncello = (x: number, y: number, s: number, r: number) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path class="d-bread2" d="M-14 1c1 4 5 5 7 3 2 2 5 2 7 0 2 2 5 2 7 0 2 2 6 1 7-3z"/><path class="d-bread" d="M-14 2c-1-9 5-15 14-14S15-7 14 2c-5 2-23 2-28 0z"/><path class="d-pasta" d="M-11-1c0-6 4-10 9-10-3 3-4 7-3 11zM3-10c5 0 8 4 8 9l-4 1c0-4-1-7-4-10z"/><path class="d-bread2" d="M-3-11.800c2 3 4 3 6 0 1 4 0 8-3 10-3-2-4-6-3-10z"/></g>`;

export const VIG_DIO: Record<string, string> = {
  // Mediolan, stolica: fasada Duomo ze sterczynami i złotą figurką na najwyższej iglicy; cokół w kobalcie witraży ze złotymi
  // ostrołukami i tarczą miasta
  milano: `
    <path class="d-marble2" d="M41 28l2-13h14l2 13z"/><path class="d-marble" d="M41 28l2-13h7v13z"/>${pinnacle(43.500, 15, 26, 6, 3)}${pinnacle(56.500, 15, 26, 6, 3)}${pinnacle(50, 14, 26, 10, 4)}<path class="d-fire2" d="M48.400 5.400L50 .4l1.600 5zM48.600 1.200h2.800v1.200h-2.800z"/>
    <path class="d-marble" d="M8 67V44l14-7 14-8 14-8 14 8 14 8 14 7v23z"/>
    <path class="d-marble2" d="M50 21l14 8 14 8 14 7v3.400l-14-7-14-8-14-8-14 8-14 8-14 7V44l14-7 14-8zM17 46h3v21h-3zM31 38h3v29h-3zM59 34h3v33h-3zM74 40h3v27h-3zM88 47h3v20h-3z"/>
    <path class="d-cobalt" d="${lancet(43.500, 47, 13, 18)}${lancet(25, 52, 6, 10)}${lancet(69, 52, 6, 10)}"/><path class="d-shirt" d="${lancet(46.800, 47, 6.400, 13)}"/><circle class="d-fire2" cx="50" cy="35.600" r="2.200"/><path class="d-marble" d="M45.800 47v-12h1.200v12zM53 47v-12h1.200v12zM43.500 41.400h13v1.300h-13z"/>
    <path class="d-dark" d="${lancet(43.500, 67, 13, 16)}${lancet(24.500, 67, 7, 11)}${lancet(68.500, 67, 7, 11)}${lancet(11, 67, 6, 9)}${lancet(83, 67, 6, 9)}"/><path class="d-boat" d="${lancet(45.700, 67, 8.600, 12.600)}"/><path class="d-dark" d="M49.500 55h1v12h-1z"/>
    ${pinnacle(8, 40, 67, 9)}${pinnacle(22, 34, 67, 10)}${pinnacle(36, 27, 67, 11)}${pinnacle(64, 27, 67, 11)}${pinnacle(78, 34, 67, 10)}${pinnacle(92, 40, 67, 9)}
    <path class="d-marble" d="M2 66h96v4.400H2z"/><path class="d-marble2" d="M2 68.800h96v1.600H2z"/><path class="d-cobalt" d="M0 70h100v10H0z"/><path class="d-reed" d="M0 70h100v1.300H0zM0 78.700h100V80H0z"/>
    <path class="d-reed" d="${[4, 12, 20, 28, 65, 73, 81, 89].map((x) => lancet(x, 78, 7, 6)).join('')}"/><path class="d-cobalt" d="${[4, 12, 20, 28, 65, 73, 81, 89].map((x) => lancet(x + 1.600, 78, 3.800, 4)).join('')}"/>
    <g class="a-bob"><path class="d-reed" d="M42 68.600h16v6c0 3.400-3.600 5-8 6-4.400-1-8-2.600-8-6z"/><path class="d-wool" d="M43.400 70h13.200v4.600c0 2.600-3 3.900-6.600 4.700-3.600-.8-6.600-2.100-6.600-4.700z"/><path class="d-shirt" d="M48.700 70h2.600v9l-1.300.3-1.300-.3zM43.400 72.600h13.200V75H43.400z"/></g>${glint(50, 1, 8)}`,
  // Lomellina: mały folwark z wieżą na horyzoncie, zalane pola z groblami i młodym ryżem, z przodu dwie duże wiechy
  risaia: `
    <path class="d-rock" d="M34 27V17h22v10zM58 27V8h8v19z"/><path class="d-rock2" d="M50 17h6v10h-6zM63 8h3v19h-3z"/><path class="d-roof" d="M31 17l5-6h18l5 6zM56 8l6-6 6 6z"/><path class="d-dark" d="M38 27v-5a2.500 2.500 0 015 0v5zM60.500 12h3v4h-3z"/>
    <path class="d-reed2" d="M0 27c30-3 70-3 100 0v53H0z"/><path class="d-water" d="M0 31h46l-3 12H0zM51 31h49v12H50zM0 47h42l-5 33H0zM49 47h51v33H45z"/><path class="d-water2" d="M42 52h-14v2h13.700zM52 36h14v1.800H52zM30 37h12v1.800H30zM51 66h14v2H51zM22 73h14v2H22z"/>
    <path class="d-leaf" d="${[[8, 42], [18, 42], [82, 42], [92, 42], [57, 60], [70, 77], [31, 68], [57, 77]].map(([x, y]) => `M${x} ${y}l-3-6 3 2.400.8-5 1 5 2.800-2.400-2.600 6z`).join('')}"/>
    ${rice(10, 80, 1.400, 1)}${rice(90, 80, 1.400, -1)}`,
  // Valtellina: ośnieżone Alpy, tarasy winnic na murkach, pas kwitnącej gryki, z przodu bresaola ukrojona na desce
  valtellina: `
    <path class="d-granite" d="M0 52L22 14l14 18L62 4l38 48z"/><path class="d-granite2" d="M22 14l14 18-5 20h-5zM62 4l38 48H72z"/><path class="d-wool" d="M22 14l9 11.600-5 4-4-3.600-5 4-3-2.600zM62 4l15 19-6 5-6-5-7 6-7-7z"/>
    <path class="d-leaf" d="M0 80V36c22-2 40 4 56 12l44 6v26z"/>
    <path class="d-stone" d="M0 43h40l8 3.600H0zM0 52h56l8 3.600H0zM0 61h100v3H0z"/><path class="d-stone2" d="M0 45.200h45l3 1.400H0zM0 54.200h61l3 1.400H0z"/>
    <path class="d-leaf2" d="${[4, 13, 22, 31].map((x) => `M${x} 43v-3c-2-1-2-4.500 2.600-4.500s4.600 3.500 2.600 4.500v3z`).join('')}${[3, 12, 21, 30, 39, 48].map((x) => `M${x} 52v-3c-2-1-2-4.500 2.600-4.500s4.600 3.500 2.600 4.500v3z`).join('')}"/>
    <path class="d-shirt2" d="${[7, 25, 15, 33, 42].map((x, i) => `M${x - 1.500} ${i % 3 ? 48 : 39}h3l-1.500 3.400z`).join('')}"/>
    <path class="d-pink" d="M0 56.600c20-2.600 48-2.600 100 1.400v5H0z"/><path class="d-wool" d="${[4, 13, 22, 31, 40, 49, 58, 67, 76, 85, 94].map((x, i) => `M${x} ${58 + (i % 2) * 1.600}h4v2h-4z`).join('')}"/>
    <path class="d-ground" d="M0 63h100v17H0z"/>
    <path class="d-bread2" d="M20 73h76v5H20z"/><path class="d-wood" d="M20 76.400h76V80H20z"/>
    <g class="a-bob"><path class="d-rock2" d="M40 50c10-5 34-5 44 1 6 4 8 8 7 13s-6 9-13 9H40z"/><path class="d-shirt2" d="M40 66c18 2 38 1 50-1-1.600 5-6 8-12 8H40z"/><path class="d-wool" d="M53 48.500h2v24.500h-2zM66 47.800h2V73h-2zM79 49.500h2V72.600h-2z"/>
    <ellipse class="d-dark" cx="40" cy="61.500" rx="9.600" ry="12"/><ellipse class="d-shirt" cx="39.600" cy="61.500" rx="8" ry="10.400"/><path class="d-pink" d="M35 56c3-1 5 0 6 2-3 1-5 0-6-2zM39 65c2-2 4-2 6-1-1 2-4 3-6 1z"/></g>
    <ellipse class="d-shirt" cx="26" cy="72" rx="8" ry="2.800"/><path class="d-pink" d="M22 71.400h6v1.200h-6z"/>
    ${flakes([[12, 6], [42, 2], [60, 12], [82, 8], [28, 14]])}`,
  // pod Mantuą: dwór (corte) z portykiem, topole i Pad, z przodu stos dużych dyń
  mantova: `
    ${[7, 17, 27].map((x, i) => poplar(x, 46, 32 - (i % 2) * 4)).join('')}${poplar(93, 46, 30)}
    <path class="d-wall" d="M34 46V24h52v22z"/><path class="d-wall2" d="M77 24h9v22h-9z"/><path class="d-roof" d="M31 24l7-9h44l7 9z"/><path class="d-dark" d="M38 46V36a4.500 4.500 0 019 0v10zM51 46V36a4.500 4.500 0 019 0v10zM64 46V36a4.500 4.500 0 019 0v10z"/>
    <path class="d-leaf" d="M0 45c30-3 70-3 100 0v35H0z"/><path class="d-water" d="M0 48.500c30-3 70 4 100 0v7c-30 4-70-3-100 0z"/><path class="d-water2" d="M8 50.500h14v1.800H8zM76 52h14v1.800H76z"/>
    <path class="d-ground" d="M0 66c30-5 70-5 100 0v14H0z"/>
    ${pumpkin(50, 52, 17, 11, 'd-pumpkin2', 'd-pumpkin', 'd-fire2')}${pumpkin(24, 66, 21, 14, 'd-leaf2', 'd-leaf', 'd-reed2')}${pumpkin(73, 66, 22, 14, 'd-pumpkin2', 'd-pumpkin', 'd-fire2')}`,
  // Bassa: wieża opactwa Chiaravalle, zagony marcite z wodą na grzbietach, z przodu duża krowa
  marcite: `
    <path class="d-rock" d="M62 44V31h26v13z"/><path class="d-roof" d="M59 31l5-6h22l5 6z"/><path class="d-dark" d="M80 44v-6a2.500 2.500 0 015 0v6z"/>
    <path class="d-rock" d="M66 31V20h14v11zM68 20v-8h10v8z"/><path class="d-rock2" d="M75 20h5v11h-5zM74.500 12h3.500v8h-3.500z"/><path class="d-wall" d="M65 19.400h16v1.800H65zM67 11.400h12V13H67z"/><path class="d-roof" d="M68 11.400L73 0l5 11.400z"/><path class="d-dark" d="M69.600 29v-4a1.500 1.500 0 013 0v4zM74 29v-4a1.500 1.500 0 013 0v4zM71.600 18v-2.400a1.400 1.400 0 012.800 0V18z"/>
    <path class="d-leaf" d="M0 44c30-4 70-4 100 0v36H0z"/><path class="d-water" d="M47 42h4l-22 38H16zM68 42h3l6 38H64zM22 43h4L4 68H0v-4zM90 43h4l6 8v7z"/><path class="d-water2" d="M43 52h2.600l-6 10h-3zM69.600 50h1.600l1.600 12h-2z"/><path class="d-reed2" d="M52 43h14l-3 37H32zM27 44h16L16 74 6 70z"/>
    <path class="d-dark" d="M31 62h4.600v17H31zM42 63h4.600v17H42zM65 63h4.600v17H65zM75 62h4.600v17H75zM81 48c4 4 4 12 2.600 19h-2c.6-7 0-13-3-17z"/>
    <path class="d-wool" d="M27 47c14-4 40-4 52 0 4 3 4 14 1 20-14 4-38 4-50 0-5-5-6-14-3-20z"/><path class="d-dark" d="M39 45c8-1.400 13-1 16 0 1 7-3 12-9 12s-9-6-7-12zM64 45.200c6 .2 11 .8 15 1.800 3 4 3 9 1.600 14-7 1-14-4-16.600-15.800z"/><path class="d-pink" d="M58 68h9c0 4-2 5.600-4.500 5.600S58 72 58 68z"/>
    <g class="a-graze"><path class="d-bread" d="M12 40l-3-6 6 3zM29 40l3-6-6 3z"/><path class="d-dark" d="M12 41l-7-1c1 4 4 6 8 5.600zM29 41l7-1c-1 4-4 6-8 5.600z"/><path class="d-wool" d="M12 40c4-3 13-3 17 0 1 8-1 14-3 18H15c-2-4-4-10-3-18z"/><path class="d-dark" d="M12 40c2-1.600 4-2 6-2 0 6-1 10-4.600 13-1.400-4-1.800-8-1.400-11zM23.600 45h2.600v3h-2.600z"/><path class="d-pink" d="M14 55c3-3 10-3 13 0 1 4-2 7-6.500 7S13 59 14 55z"/><path class="d-rock2" d="M17 57h2v2h-2zM22 57h2v2h-2z"/></g>`,
  // Brianza: zimowe wzgórza i dom w śniegu, z przodu duża kapusta włoska i świnia
  brianza: `
    <path class="d-granite" d="M0 46c10-14 20-18 30-10 12-16 26-18 38-4 12-8 24-2 32 10v10H0z"/><path class="d-wool" d="M14 33c6-5 11-3 16 3l-6 3-5-3-6 3zM41 25c8-6 16-5 22 2l-7 5-6-4-7 5-6-3z"/>
    <path class="d-wall" d="M60 48V33h24v15z"/><path class="d-wall2" d="M77 33h7v15h-7z"/><path class="d-wool" d="M56 34l7-10h18l7 10z"/><path class="d-roof" d="M56 34l1.400-2h29.200l1.400 2z"/><path class="d-dark" d="M65 48v-8h5v8zM74 37h4v4h-4z"/>
    <path class="d-wool" d="M0 50c30-6 70-6 100 0v30H0z"/><path class="d-water2" d="M0 62c26 4 70 4 100-2v3c-30 6-74 6-100 2z"/>
    <path class="d-pig2" d="M54 66h5v13h-5zM63 67h5v12h-5zM79 67h5v12h-5zM87 66h5v13h-5z"/><path class="d-pig" d="M52 56c8-7 32-8 40 0 5 5 4 12-1 16-10 3-28 3-37 0-6-4-7-11-2-16z"/><path class="d-pig2" d="M88 53c8 4 9 14 3 19-3 1-8 2-12 2 8-5 11-13 9-21zM95 58c4-1 4-6 1-6v-2c6 0 6 9 0 10z"/>
    <g class="a-graze"><path class="d-pig" d="M44 57c3-6 14-7 18-1 3 6 1 13-5 15s-13-1-14-6z"/><path class="d-pig2" d="M50 55l-3-8c5 0 8 3 9 7zM61 55l3-8c-5 0-8 3-8 7z"/><ellipse class="d-pink2" cx="47" cy="64.500" rx="5" ry="4.600"/><path class="d-dark" d="M44.600 63h1.800v3h-1.800zM48 63h1.800v3H48zM49 57.400h2.400v2.400H49zM56 57.400h2.400v2.400H56z"/></g>
    ${cabbage(19.500, 62.500, 1.080)}${flakes([[10, 10], [34, 4], [54, 14], [74, 6], [92, 16]])}`,
  // Novara: ceglana piwnica z kręgami na półkach, z przodu przekrojona gorgonzola z niebieskozielonymi żyłkami i igła
  novara: `
    <path class="d-rock" d="M0 80V38C0 16 22 4 50 4s50 12 50 34v42z"/><path class="d-rock2" d="M50 4c28 0 50 12 50 34v42h-7V40C93 20 74 10 50 10z"/><path class="d-dark" d="M7 80V40c0-18 19-29 43-29s43 11 43 29v40z"/>
    <path class="d-wood" d="M12 37h76v3H12zM9 55h82v3H9z"/><path class="d-bread" d="M18 28h17v9H18zM41 28h17v9H41zM64 28h17v9H64zM12 46h14v9H12zM74 46h14v9H74z"/><path class="d-rind" d="M29 28h6v9h-6zM52 28h6v9h-6zM75 28h6v9h-6zM21 46h5v9h-5zM83 46h5v9h-5z"/>
    <path class="d-wood" d="M3 75h94v5H3z"/><path class="d-rind" d="M20 54c0-9 60-9 60 0v18c0 6-60 6-60 0z"/><ellipse class="d-bread" cx="50" cy="54" rx="30" ry="8"/><path class="d-dark" d="M50 54l-20 6v17.500c7 1.300 14 2 22 1.900L72 76V59.800z"/><path class="d-pasta" d="M50 54l-20 6v16.500l20-5zM50 54l22 5.800V76l-22-4.500z"/><path class="d-wall2" d="M50 54l22 5.800V76l-22-4.500z"/>
    <path class="d-mould" d="M33 62l4 1 1-3 2.400 1-.8 3 3 1.400-1.600 2-3-1.400-2 2.600-2.200-1.200 1.400-2.800-2.600-.4zM44 59l3-1 .6 4-3 2.400-1.600-2zM43 68l4-1.600.6 2.800-4 1.600zM33 71l3-1 .6 2.600-3 1zM54 58l3 .8-.6 3 3 1.400-1.600 2-3.400-1.600zM62 60.600l3 .8.4 3 3 .8-.8 2.200-4-1zM56 67l4 1.400 2-1 1.200 2-3 2-4.800-1.800zM66 71l3 .6-.4 2.400-3-.8z"/>
    <g class="a-bob"><path class="d-tin" d="M83 22l2 1.200L63 55l-1.400-.8z"/><path class="d-boat" d="M81 21l5-8 4 2.600-5 8z"/></g>`,
  // Bergamo: Città Alta z wieżami i kopułą na wzgórzu w murach weneckich, z przodu talerz casoncelli z szałwią
  bergamo: `
    <path class="d-leaf" d="M0 80V52c10-14 26-20 50-20s40 6 50 20v28z"/>
    <path class="d-wall" d="M20 38V24h13v14zM66 38V25h14v13z"/><path class="d-wall2" d="M28 24h5v14h-5zM75 25h5v13h-5z"/><path class="d-roof" d="M18 24l8.500-6 8.500 6zM64 25l9-6 9 6z"/>${flag(38.600, -9, 16)}<path class="d-stone" d="M35 38V6h8v32z"/><path class="d-stone2" d="M40 6h3v32h-3z"/><path class="d-stone" d="M34 4h2.400v3H34zM38 4h2.400v3H38zM42 4h2.400v3H42zM34 6.400h10.400V9H34z"/>
    <path class="d-wall" d="M46 38V25h16v13z"/><path class="d-water" d="M46 25c0-13 16-13 16 0z"/><path class="d-wall" d="M52.600 15v-5h2.800v5z"/><path class="d-dark" d="M37.600 13h2.400v4h-2.400zM52 38v-6a2 2 0 014 0v6zM23 29h3v4h-3zM69 30h3v4h-3z"/><path class="d-rock" d="M83 38V20h6v18z"/><path class="d-roof" d="M81.600 20L86 12l4.400 8z"/>
    <path class="d-stone" d="M6 52l6-15h76l6 15z"/><path class="d-stone2" d="M12 37h76l1 2.600H11zM30 39.600l4 12.400h-7zM68 39.600L73 52h-7z"/><path class="d-dark" d="M47 52v-6a3 3 0 016 0v6z"/>
    <ellipse class="d-stone2" cx="50" cy="70" rx="47" ry="10"/><ellipse class="d-wool" cx="50" cy="68.400" rx="47" ry="10"/><ellipse class="d-water2" cx="50" cy="68.400" rx="37" ry="7"/>
    ${casoncello(33, 66, 1, -8)}${casoncello(68, 66, 1, 8)}<g class="a-bob">${casoncello(50, 73, 1.150, 0)}</g>
    <path class="d-leaf2" d="M38 56c2-6 8-8 14-6-2 6-8 8-14 6z"/><path class="d-reed2" d="M38 56c4-3 8-5 14-6-4 3-8 5-14 6zM66 76c4-5 10-5 14-2-4 4-10 5-14 2z"/>${smoke(50, 58, 4)}`,
};
