// Winiety Apulii w stylu dioramy (docs/NAKLEJKI.md, zasada 6): bez konturów, szczegół z plam koloru, cień po wschodniej
// stronie; kolory d-* z flat.css. Treść ta sama co VIG w puglia.ts: jeden znak miejsca i duży produkt z przodu.
// Spoza tekstów miejsc: rozeta na kościele w Lecce i białe płótno pod burratą.
import { smoke } from './kit';

/** łuk szerokości `w` od `x`, podstawa na `y` */
const arch = (x: number, y: number, w: number, h: number) => `M${x} ${y}v${w / 2 - h}a${w / 2} ${w / 2} 0 01${w} 0v${h - w / 2}z`;
/** drzewo oliwne: podstawa w (x, y) */
const olive = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})"><g class="a-sway" style="animation-delay:${(-x / 25).toFixed(1)}s"><path class="d-wood" d="M-4 0c2-5 1-9-3-14l2-1.4C-2-13-1-11 0-9c1-3 3-5 6-7l1.4 1.6C4-11 3-6 5 0z"/><path class="d-reed2" d="M-15-15c-3-6 1-11 6-11 2-6 12-7 15-2 6-1 11 4 9 10-1 4-6 6-10 4-5 4-14 4-20-1z"/><path class="d-cabbage" d="M-11-19c0-4 3-5 6-5 1-3 5-4 8-3-3 2-4 4-4 6-4-1-7 0-10 2z"/></g></g>`;
/** uszko (orecchiette): miseczka z ciasta, środek w (x, y), ok. 18 × 13 */
const ear = (x: number, y: number, s: number, r: number) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><ellipse class="d-bread2" cx=".6" cy="1.400" rx="9.400" ry="6.400"/><ellipse class="d-pasta" rx="9.200" ry="6"/><path class="d-bread" d="M-6-.6C-5-4 5-4.400 6.600-.6 6 3-5 3.400-6-.6z"/><path class="d-bread2" d="M-3-2.400C1-4 6-3 6.600-.6 6.200 1.400 3 2.400 0 2.300 3 1 2-2-3-2.400z"/></g>`;
/** trullo: podstawa w (x, y), ok. 34 × 46 */
const trullo = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})"><path class="d-wool" d="M-15 0v-18h30V0z"/><path class="d-wall2" d="M7-18h8V0H7z"/><path class="d-stone" d="M-18-17C-11-24-5-34-1.600-43h3.200C5-34 11-24 18-17z"/><path class="d-stone2" d="M1-43h.6C5-34 11-24 18-17H7C6-26 4-35 1-43zM-14.600-20.600h22v1.200H-15.800zM-10.600-26h17v1.200h-18zM-6.600-32h11.800v1.200H-7.400z"/><path class="d-wool" d="M-2-43h4v-3h-4z"/><circle class="d-wool" cy="-48" r="2.600"/><path class="d-dark" d="${arch(-9, 0, 9, 14)}M3.600-13h3v4h-3z"/></g>`;
/** burrata zawiązana u góry: podstawa w (x, y), ok. 38 × 38 */
const burrata = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})"><path class="d-wool" d="M0 0C-14 0-20-7-19-15-18-23-10-26-5-29c-3-3-6-5-8-9 5 0 9 1 13 4 4-3 8-4 13-4-2 4-5 6-8 9 5 3 13 6 14 14C20-7 14 0 0 0z"/><path class="d-wall2" d="M5-29c5 3 13 6 14 14C20-7 14 0 0 0c10-6 14-17 5-29zM4-32c3-3 6-5 9-6-2 4-5 6-8 9l-3 .4z"/><path class="d-leaf" d="M-6-31.600h12v3.400H-6z"/><path class="d-leaf2" d="M2-31.600h4v3.400H2z"/></g>`;

export const VIG_DIO: Record<string, string> = {
  // Bari, stolica: biała bazylika San Nicola z dwiema wieżami za murem nad morzem, z przodu uszka na siatce i cime di rapa
  bari: `
    <path class="d-water" d="M0 80V48h100v32z"/><path class="d-water2" d="M3 53h8v1.300H3zM88 52h9v1.300h-9zM90 58h7v1.300h-7z"/>
    <path class="d-wall" d="M2 52V32h16v20z"/><path class="d-wall2" d="M14 32h4v20h-4z"/><path class="d-dark" d="${arch(5, 42, 3, 6)}${arch(10, 42, 3, 6)}"/><path class="d-bread" d="M84 52V34h15v18z"/><path class="d-bread2" d="M95 34h4v18h-4z"/><path class="d-dark" d="${arch(87, 44, 3, 6)}${arch(91.500, 44, 3, 6)}"/>
    <path class="d-wool" d="M15 54V8h14v46zM71 54V14h14v40z"/><path class="d-wall2" d="M25 8h4v46h-4zM81 14h4v40h-4z"/><path class="d-wall" d="M13.600 8.600V5h16.800v3.600zM69.600 14.600V11h16.800v3.600z"/>
    <path class="d-wool" d="M29 54V22L50-1l21 23v32z"/><path class="d-wall2" d="M50-1l21 23v32h-6V21z"/><path class="d-wall2" d="M28 23.400L50-1.600 72 23.400V26.600L50 2.600 28 26.600z"/>
    <path class="d-wall2" d="M41.600 12h1.800v42h-1.800zM57 12h1.800v42H57z"/><path class="d-dark" d="${arch(46.600, 20, 2.800, 8)}${arch(50.800, 20, 2.800, 8)}${arch(33.500, 36, 4.600, 9)}${arch(62, 36, 4.600, 9)}${arch(47.500, 33, 5, 9)}${arch(18.500, 20, 3, 8)}${arch(18.500, 34, 3, 8)}${arch(74.500, 25, 3, 8)}${arch(74.500, 38, 3, 8)}"/>
    <path class="d-bread" d="M43.600 54V44L50 37.600 56.400 44v10z"/><path class="d-dark" d="${arch(46.600, 54, 6.800, 11)}${arch(33.500, 54, 5, 9)}${arch(61.500, 54, 5, 9)}"/>
    <path class="d-stone" d="M0 64V53h100v11z"/><path class="d-stone2" d="M0 61h100v3H0zM8 55.600h9v1.300H8zM30 57.600h10v1.300H30zM62 55.600h9v1.300h-9zM84 57.600h9v1.300h-9z"/>
    <path class="d-boat" d="M12 62h84l4 18H7z"/><path class="d-wall" d="M16 64h76l3.600 13.600H11.600z"/><path class="d-wall2" d="M15 67.400h78l.4 1.200H14.700zM13.800 72.400h80.600l.4 1.200H13.400zM36 64h1.300l-2 13.600H34zM54 64h1.300v13.600H54zM73 64h1.300l2 13.600H75z"/>
    <g class="a-bob">${ear(28, 66.600, 0.960, -8)}${ear(48, 66, 1, 6)}${ear(68, 67, 0.940, -4)}${ear(24, 75, 1, 8)}${ear(45, 75, 1.080, -6)}${ear(66, 75.600, 1.020, 8)}</g>
    <path class="d-leaf2" d="M76 78c-2-7 0-15 6-19 3-3 8-3 10 0 6 2 9 9 7 15-2 5-7 6-12 6-4 0-9 1-11-2z"/><path class="d-leaf" d="M79 72c-1-6 2-11 7-13 3 6 1 13-3 18zM90 77c-2-6-1-12 4-16 4 5 4 11 1 15z"/><path class="d-lemon" d="M84 60h2.600v2.600H84zM89 58h2.600v2.600H89zM93.400 61h2.600v2.600h-2.600zM87 63.600h2.400V66H87z"/>`,
  // Andria: ośmiokątny zamek na wzgórzu, biała masseria, z przodu burrata: cała i rozcięta ze śmietanką
  andria: `
    <path class="d-reed3" d="M0 80V44c18-10 38-16 56-16 18 1 32 8 44 18v34z"/><path class="d-reed" d="M0 80V54c26-8 68-10 100 0v26z"/>
    <path class="d-bread" d="M32 32V10h44v22z"/><path class="d-bread2" d="M62 10h14v22H62z"/>
    ${[[28, 11], [44, 13], [61, 12]].map(([x, w]) => `<path class="d-bread" d="M${x} 34V6h${w}v28z"/><path class="d-bread2" d="M${x + w * 0.680} 6h${w * 0.320}v28h${-w * 0.320}z"/><path class="d-dark" d="M${x + w * 0.360} 12h2v5h-2zM${x + w * 0.360} 23h2v5h-2z"/>`).join('')}<path class="d-bread" d="M73 34V8h7v26z"/><path class="d-bread2" d="M76 8h4v26h-4z"/><path class="d-wall2" d="M28 18.600h52v1.600H28z"/><path class="d-dark" d="${arch(39.800, 34, 3.600, 9)}${arch(57.200, 18, 3, 6)}"/>
    <path class="d-wool" d="M4 58V40h26v18z"/><path class="d-wall2" d="M24 40h6v18h-6z"/><path class="d-wool" d="M4 40v-3h3.600v3zM11 40v-3h3.600v3zM18 40v-3h3.600v3zM25.600 40v-3H30v3z"/><path class="d-dark" d="${arch(8, 58, 7, 11)}M18 46h4v4h-4z"/>
    ${olive(92, 56, 0.760)}
    <path class="d-wood" d="M0 70h100v10H0z"/><path class="d-boat" d="M0 70h100v3.400H0z"/>
    <ellipse class="d-cobalt" cx="50" cy="72.600" rx="44" ry="6.400"/><ellipse class="d-wool" cx="50" cy="71.200" rx="44" ry="5.800"/><ellipse class="d-wall2" cx="50" cy="71.400" rx="38" ry="4.400"/>
    <g class="a-bob">${burrata(31, 72.600, 0.960)}</g>
    <path class="d-wool" d="M54 71c-3-9 0-20 10-22 11-1 20 7 20 16 0 5-2 7-5 8-8 2-20 2-25-2z"/><path class="d-wall2" d="M66 49c11 0 18 8 18 16 0 5-2 7-5 8-3 .8-6 1.200-9 1.200 9-6 8-18-4-25.200z"/><path class="d-pasta" d="M57 70c-2-7 1-15 8-16 8 0 13 6 13 12 0 4-3 6-8 6s-10 .6-13-2z"/><path class="d-wool" d="M60 66c2-4 6-3 8-6 3 1 1 4 5 5 2 3-2 5-6 5s-8 0-7-4z"/><path class="d-wool" d="M58 71c4-2 12-1 18-.6 4 .8 6 2.400 4 3.600-6 2-20 1.600-24-.4-1-1 0-2 2-2.600z"/>`,
  // Altamura: kamienna piekarnia z ogniem w piecu, drewno i pszenica, z przodu wysoki bochen „u sckuanète” (zagięty w pół)
  altamura: `
    <path class="d-reed" d="M0 80V44c20-8 70-8 100 0v36z"/><path class="d-reed3" d="M0 50c10-4 20-6 30-7v2C20 46 10 48 0 52zM72 42c10 1 20 3 28 6v2c-9-3-18-5-28-6z"/>
    <path class="d-stone" d="M14 66V24h60v42z"/><path class="d-stone2" d="M64 24h10v42H64zM18 30h9v1.400h-9zM32 28h8v1.400h-8zM18 38h6v1.400h-6zM52 29h9v1.400h-9zM20 52h7v1.400h-7z"/><path class="d-roof" d="M10 25l8-13h52l8 13z"/><path class="d-rock2" d="M62 12h8l8 13H67z"/>
    <path class="d-rock" d="M56 14V-3h11v17z"/><path class="d-rock2" d="M63-3h4v17h-4z"/><path class="d-wall" d="M54.600-3v-3h13.800v3z"/>
    <path class="d-rock" d="${arch(17, 62, 28, 33)}"/><path class="d-lava2" d="${arch(21, 62, 20, 27)}"/><g transform="translate(31 60)"><path class="d-fire a-flame" d="M-9 0c-2-7 2-9 3-15 4 3 4 6 6 7 1-4 4-6 4-9 5 5 7 11 5 17z"/><path class="d-fire2 a-flame2" d="M-6 0c-1-5 2-6 3-10 3 2 3 4 4 5 1-2 2-3 3-5 3 4 4 7 2 10z"/><path class="d-fire3 a-flame3" d="M-3 0c0-3 1-4 2-6 2 2 4 3 3 6z"/></g>
    ${[78, 84, 90, 96].map((x, i) => `<g class="a-sway" style="animation-delay:${-i * 0.700}s"><path class="d-reed3" d="M${x} 66V36h1.400v30z"/><path class="d-fire3" d="M${x + 0.700} 22c3 3 4 8 3.400 14-1.600 3-5.200 3-6.800 0C${x - 3.300} 30 ${x - 2} 25 ${x + 0.700} 22z"/><path class="d-reed3" d="M${x + 0.700} 22c3 3 4 8 3.400 14l-2 2c.6-6 .4-11-1.400-16z"/></g>`).join('')}
    ${[[3, 63], [9.500, 63], [6.200, 57.400]].map(([x, y]) => `<circle class="d-wood" cx="${x}" cy="${y}" r="3.500"/><circle class="d-bread" cx="${x}" cy="${y}" r="2.300"/>`).join('')}
    <path class="d-wood" d="M0 70h100v10H0z"/><path class="d-boat" d="M0 66h100v5H0z"/>
    <g transform="translate(23 16) scale(.76)"><path class="d-bread2" d="M12 72C8 58 18 45 36 43c8-7 24-9 36-3 12 3 20 14 18 25-1 6-4 9-9 9H20c-4 0-7 0-8-2z"/><path class="d-meat" d="M62 38c18 1 30 14 28 27-1 6-4 9-9 9H64c14-8 16-24-2-36z"/>
    <path class="d-boat" d="M36 43c8-7 24-9 36-3 6 1.600 11 5 14 10-12-6-34-6-46 3-6 5-9 11-9 17-4-10-2-20 5-27z"/><path class="d-wood" d="M72 40c6 1.600 11 5 14 10-6-3-13-4.600-21-4.600 4-1 6-3 7-5.400z"/>
    <path class="d-pasta" d="M17 62c1-7 6-12 13-14-3 5-4 10-3 16-4 1-8 1-10-2zM44 56c8-5 20-6 30-3l-1 2.400c-9-2-20-1-28 3zM46 65c8-3 18-3 27-1l-.6 2.400c-9-2-18-2-26 1z"/></g>${smoke(61, -8, 3)}`,
  // Valle d’Itria: białe trulle, murek i oliwka na czerwonej ziemi, z przodu trzy bombette na szpadce
  itria: `
    <path class="d-leaf" d="M0 60V34c30-9 70-9 100 0v26z"/>${olive(90, 50, 0.900)}${olive(7, 48, 0.700)}
    ${trullo(66, 56, 0.860)}${trullo(33, 58, 1.120)}
    <path class="d-rock" d="M0 80V56h100v24z"/><path class="d-rock2" d="M0 80v-9c34-4 70-3 100 2v7z"/>
    <path class="d-granite" d="M0 62c5-2 8-2 12 0 4-2 8-2 12 0 4-2 8-2 12 0 4-2 8-2 12 0 4-2 8-2 12 0 4-2 8-2 12 0 4-2 8-2 12 0 5-2 9-2 16 0v6H0z"/><path class="d-granite2" d="M0 66.400h100V68H0zM11.400 62h1.200v5h-1.200zM35.400 62h1.200v5h-1.200zM59.400 62h1.200v5h-1.200zM83.400 62h1.200v5h-1.200zM23.400 64h1.200v3h-1.200zM47.400 64h1.200v3h-1.200zM71.400 64h1.200v3h-1.200z"/>
    <ellipse class="d-wall2" cx="50" cy="74" rx="46" ry="6.400"/><ellipse class="d-wool" cx="50" cy="72.600" rx="46" ry="6"/>
    <g class="a-bob"><path class="d-tin" d="M2 63.200h96v1.800H2z"/><path class="d-tin" d="M98 60a4 4 0 010 8z"/>
    ${[25, 50, 75].map((x) => `<path class="d-meat" d="M${x - 11} 58c0-6 5-8 11-8s11 2 11 8v9c0 5-5 7-11 7s-11-2-11-7z"/><path class="d-boat" d="M${x + 3} 50.300c5 .7 8 3 8 7.700v9c0 4.400-4 6.500-9 6.900 4-6 4-17 1-23.600z"/><path class="d-lardo" d="M${x - 11} 55.600c6-2.600 15-2.600 22 0v3.200c-7-2.600-16-2.600-22 0zM${x - 11} 65c6-2.600 15-2.600 22 0v3.200c-7-2.600-16-2.600-22 0z"/><path class="d-fire3" d="M${x - 6} 71c1-2 3-2 4 0 0 3-3 5-4 3zM${x + 2} 72c1-2 3-1.600 3.600.4 0 2-2.600 3.400-3.600 1.600z"/><path class="d-leaf" d="M${x - 4} 52h2.400v1.600H${x - 4}zM${x + 1} 61.600h2.400v1.600H${x + 1}z"/>`).join('')}</g>`,
  // Lecce: barokowa fasada z miodowego kamienia z rozetą, z przodu talerz z dwoma pasticciotti, jeden nadgryziony
  lecce: `
    <path class="d-bread" d="M4 64V30h92v34z"/><path class="d-bread2" d="M88 30h8v34h-8z"/><path class="d-dark" d="${arch(8, 48, 5, 10)}${arch(87, 48, 5, 10)}"/>
    <path class="d-reed" d="M18 64V26h64v38z"/><path class="d-reed3" d="M74 26h8v38h-8z"/><path class="d-reed" d="M28 26V4h44v22z"/><path class="d-reed3" d="M66 4h6v22h-6z"/><path class="d-reed" d="M18 26c6 0 10-4 10-12v12zM82 26c-6 0-10-4-10-12v12z"/>
    <path class="d-fire3" d="M16 28v-3h68v3zM26 6V3h48v3zM30 3c2-9 10-14 20-14S68-6 70 3z"/><path class="d-reed3" d="M56-10.600C64-8.600 69-4 70 3h-9c0-6-2-10-5-13.600z"/><path class="d-fire3" d="M49-11h2v-7h-2zM46.600-15.800h6.800v1.800h-6.800z"/>
    <path class="d-fire3" d="${[20, 31, 65, 76].map((x) => `M${x} 64V30h3.600v34z`).join('')}M30 24V8h3v16zM67 24V8h3v16z"/><path class="d-wall" d="${[19, 30, 64, 75].map((x) => `M${x} 31.600V28.600h5.600v3z`).join('')}"/>
    <circle class="d-fire3" cx="50" cy="15" r="9"/><circle class="d-dark" cx="50" cy="15" r="6.400"/><path class="d-fire3" d="M49.200 8.600h1.600v12.800h-1.600zM43.600 14.200h12.800v1.600H43.600z"/><circle class="d-reed" cx="50" cy="15" r="2.400"/>
    <path class="d-fire3" d="${arch(40, 64, 20, 31)}"/><path class="d-dark" d="${arch(43.500, 64, 13, 26)}${arch(25.500, 46, 4, 10)}${arch(70, 46, 4, 10)}"/><path class="d-wall" d="M46 32c1-3 7-3 8 0-2 2-6 2-8 0z"/>
    <path class="d-wood" d="M0 68h100v12H0z"/><path class="d-boat" d="M0 66h100v4.400H0z"/>
    <ellipse class="d-wall2" cx="50" cy="73.600" rx="47" ry="6"/><ellipse class="d-wool" cx="50" cy="72" rx="47" ry="5.600"/>
    <g class="a-bob"><path class="d-bread2" d="M6 68c-1-3 0-6 2-7h35c2 1 3 4 2 7-2 4-9 6-20 6S8 72 6 68z"/><path class="d-roe" d="M7 61c1-9 9-14 19-14s17 5 18 14c-4 4-33 4-37 0z"/><path class="d-roe2" d="M10 59c2-7 9-10 17-9.600-6 2-10 6-11 11-3 0-5-.4-6-1.400z"/><path class="d-bread" d="M10 62h2.600v9H10zM18 63h2.600v10.400H18zM26 63.400h2.600V74H26zM34 63h2.600v10H34z"/></g>
    <path class="d-bread2" d="M54 68c-1-3 0-6 2-7h35c2 1 3 4 2 7-2 4-9 6-20 6s-17-2-19-6z"/><path class="d-roe" d="M55 61c1-9 9-14 19-14s17 5 18 14c-4 4-33 4-37 0z"/><path class="d-bread" d="M80 62.600h2.600V73H80zM87 62h2.600v9H87z"/>
    <path class="d-bread" d="M52 60c4 1 6-1 8-5 2 2 5 1 6-2 3 2 5 1 7-1 2 6 3 15 1 22-9 0-17-2-20-6-1-3-2-5-2-8z"/><path class="d-fire3" d="M55 62.600c4 0 6-1.600 7.600-4.600 2 1 4 .4 5.400-1.400 1.600 1 3 .6 4-.4 1 5 1 10 .4 15-7 0-13-1.600-15.600-4.600-1-1.400-1.600-2.600-1.800-4z"/>`,
};
