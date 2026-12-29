// Winiety Wenecji Euganejskiej w stylu dioramy (docs/NAKLEJKI.md, zasada 6): bez konturów, szczegół z plam koloru, cień po
// wschodniej stronie; kolory d-* z flat.css. Treść ta sama co VIG w veneto.ts: jeden znak miejsca i duży produkt z przodu.
import { flakes, smoke } from './kit';
import { radicchio } from '../../../../region-plant';

/** łuk szerokości `w` od `x`, podstawa na `y` */
const arch = (x: number, y: number, w: number, h: number) => `M${x} ${y}v${w / 2 - h}a${w / 2} ${w / 2} 0 01${w} 0v${h - w / 2}z`;
/** ostrołuk (gotyk wenecki) */
const ogive = (x: number, y: number, w: number, h: number) => `M${x} ${y}v${w * 0.7 - h}q0-${w * 0.35} ${w / 2}-${w * 0.7}q${w / 2} ${w * 0.35} ${w / 2} ${w * 0.7}v${h - w * 0.7}z`;
/** kopuła bazyliki: podstawa w (x, y), promień r, złota latarnia */
const dome = (x: number, y: number, r: number) => `<path class="d-tin" d="M${x - r} ${y}c-1-${r * 1.1} ${r * 0.4}-${r * 1.5} ${r}-${r * 1.8}c${r * 0.6} ${r * 0.3} ${r + 1} ${r * 0.7} ${r} ${r * 1.8}z"/><path class="d-stone2" d="M${x + r * 0.3} ${y}c.6-${r * 0.8} .4-${r * 1.2}-${r * 0.3}-${r * 1.8}c${r * 0.6} ${r * 0.3} ${r + 1} ${r * 0.7} ${r} ${r * 1.8}z"/><path class="d-reed" d="M${x - 0.6} ${y - r * 1.7}v-4h1.2v4z"/><circle class="d-reed" cx="${x}" cy="${y - r * 1.7 - 4}" r="1.3"/>`;
/** kolorowy dom Burano */
const burano = (x: number, h: number, c: string) => `<path class="${c}" d="M${x} 50v-${h}h13v${h}z"/><path class="d-roof" d="M${x - 0.6} ${50 - h}h14.2v-2.600h-14.200z"/><path class="d-wool" d="M${x + 2} ${53 - h}h3.600v5H${x + 2}zM${x + 7.6} ${53 - h}h3.600v5h-3.600zM${x + 4.6} 50v-7.600h4V50z"/><path class="d-dark" d="M${x + 2.7} ${53.7 - h}h2.200v3.600h-2.200zM${x + 8.3} ${53.7 - h}h2.200v3.600h-2.200zM${x + 5.4} 50v-6.800h2.400V50z"/>`;
const claw = (f: number) => `<g transform="translate(50 62) scale(${f} 1)"><g class="a-sway"><path class="d-leaf2" d="M17-3c6-1 8-5 8-10l4 1c0 7-4 12-11 14z"/><path class="d-reed2" d="M22-11c-3-6 0-12 6-13-1 3-1 5 1 7 1-2 3-4 6-4 1 7-4 12-13 10z"/>${[3, 8, 13].map((d, i) => `<path class="d-leaf2" d="M16 ${d - 1}l${11 - i * 2} ${3 + i}-1.600 ${5 - i} -1.400-.4.400-3.600-8.600-2z"/>`).join('')}</g></g>`;

/** żebro pandoro `i` (0–4, od zachodu): jasna i ciemna ścianka, zaokrąglony dół, na górze cukier puder */
const rib = (i: number) => {
  const t = 42 + i * 6.4, b = 31 + i * 10.8, at = (k: number, f: number) => (t + (b - t) * k + f * (6.4 + 4.4 * k)).toFixed(1);
  const side = (f0: number, f1: number, y1: number, k1: number) => `M${at(0, f0)} 21L${at(k1, f0)} ${y1}L${at(k1, f1)} ${y1}L${at(0, f1)} 21z`;
  return `<path class="${i < 3 ? 'd-bread' : 'd-roe2'}" d="${side(0, 0.56, 72, 1)}"/><path class="${i < 3 ? 'd-bread2' : 'd-meat'}" d="${side(0.55, 1, 72, 1)}"/><ellipse class="${i < 3 ? 'd-bread2' : 'd-meat'}" cx="${at(1, 0.5)}" cy="72" rx="5.4" ry="2.4"/>
    <path class="d-wool" d="M${at(0, 0)} 21L${at(0.32, 0)} 36L${at(0.46, 0.3)} ${41 + (i % 2) * 5}L${at(0.34, 0.56)} 37L${at(0, 0.56)} 21z"/><path class="d-smoke" d="M${at(0, 0.55)} 21L${at(0.34, 0.55)} 37L${at(0.4, 0.8)} ${39 + (i % 2) * 3}L${at(0.28, 1)} 33L${at(0, 1)} 21z"/>`;
};

export const VIG_DIO: Record<string, string> = {
  // Wenecja, stolica: kampanila, kopuły bazyliki i Pałac Dożów nad wodą z gondolą; cokół z otwartą księgą lwa św. Marka
  venezia: `
    <path class="d-rock" d="M5 62V22h14v40z"/><path class="d-rock2" d="M14.500 22H19v40h-4.500z"/><path class="d-roof" d="M7.400 24h1.600v36H7.400zM11 24h1.600v36H11z"/>
    <path class="d-wool" d="M4 22v-9h16v9z"/><path class="d-dark" d="${[5.6, 9.2, 12.8, 16.2].map((x) => arch(x, 21, 2.4, 6)).join('')}"/><path class="d-rock" d="M5 13V9h14v4z"/><path class="d-copper" d="M4.600 9L12-3l7.400 12z"/><path class="d-copper2" d="M12-3l7.400 12H14z"/><path class="d-reed" d="M11.200-3v-4h1.600v4z"/>
    ${dome(29, 37, 5)}${dome(49, 37, 5)}${dome(39, 36, 7.4)}
    <path class="d-wall" d="M22 62V40c2-4 4.400-4 6 0 1.600-5 4-5 5.400 0 1.800-7 9.400-7 11.200 0 1.400-5 3.800-5 5.400 0 1.600-4 4-4 6 0v22z"/><path class="d-wall2" d="M52 38.400c1.600-1.600 2.800-.6 4 1.600v22h-4z"/>
    <path class="d-reed" d="${arch(23.4, 49, 5, 6)}${arch(29.2, 49, 5, 6)}${arch(43.800, 49, 5, 6)}${arch(49.600, 49, 5, 6)}${arch(34.600, 50, 8.800, 10)}"/><path class="d-dark" d="${arch(24, 62, 4, 10)}${arch(29.800, 62, 4, 10)}${arch(44.400, 62, 4, 10)}${arch(50.200, 62, 4, 10)}${arch(35.600, 62, 6.800, 12)}"/>
    <path class="d-skin" d="M57 48V27h41v21z"/><path class="d-meat" d="M92 27h6v21h-6zM60 30l1.600 1.600L60 33.200l-1.600-1.600zM70.500 30l1.600 1.600-1.600 1.600-1.600-1.600zM81 30l1.600 1.600-1.600 1.600-1.600-1.600zM89 30l1.600 1.600-1.600 1.600-1.600-1.600z"/>
    <path class="d-wool" d="M57 27l1.700-3.600L60.400 27l1.700-3.600L63.800 27l1.700-3.600L67.200 27l1.700-3.600L70.600 27l1.700-3.600L74 27l1.700-3.600L77.400 27l1.700-3.600L80.800 27l1.700-3.600L84.200 27l1.700-3.600L87.600 27l1.700-3.600L91 27l1.700-3.600L94.400 27l1.700-3.600L98 27zM57 47h41v15H57z"/>
    <path class="d-dark" d="${[61, 69, 85].map((x) => ogive(x, 45, 4.6, 9)).join('')}${[58, 62, 66, 70, 74, 78, 82, 86, 90, 94].map((x) => ogive(x, 53.400, 3, 5.4)).join('')}${[58.200, 64.800, 71.400, 78, 84.600, 91.200].map((x) => arch(x, 62, 5, 7.400)).join('')}"/><path class="d-wool" d="M76 45V33.600l3-2.600 3 2.600V45z"/><path class="d-dark" d="${ogive(76.800, 45, 4.4, 9)}"/>
    <path class="d-granite" d="M1 62h98v2.600H1z"/><path class="d-water" d="M0 64.600h100V72H0z"/><path class="d-water2 a-ripple" d="M5 67h9v1.100H5zM20 69h7v1.100h-7zM82 67h10v1.100H82zM74 69.300h6v1.100h-6z"/>
    <g class="a-bob"><path class="d-dark" d="M30 62.600c1 4 5 5 10 5h20c6 0 10-1.600 12-6l1.800.6C72 68 67 70.600 60 70.600H40c-7 0-11-2.600-11.600-7.600z"/><path class="d-reed" d="M27.400 61.400h2.800v2.200h-2.800z"/><path class="d-shirt" d="M45 65.800h10v1.900H45z"/><path class="d-wool" d="M62.400 58.600h3v6h-3z"/><path class="d-dark" d="M62.400 63h3v4.600h-3zM68 52.600l1 .3-4 17-1-.3z"/><circle class="d-skin" cx="63.900" cy="57" r="1.700"/><path class="d-reed" d="M61.400 56.200h5v-1h-1.200l-.4-1h-1.800l-.4 1h-1.200z"/></g>
    <path class="d-shirt2" d="M0 71.600h100V82H0z"/><path class="d-reed" d="M0 71.600h100v1.200H0zM0 80.700h100V82H0z"/>
    ${[-1, 1].map((f) => `<g transform="translate(50 76.800) scale(${f} 1)">${[11, 19, 27, 35].map((x) => `<path class="d-reed" d="M${x} 0c1.500-3 5-3 6 0-1 3-4.500 3-6 0z"/><path class="d-shirt2" d="M${x + 1.800} 0c.7-1.200 1.900-1.200 2.400 0-.5 1.200-1.700 1.200-2.400 0z"/>`).join('')}</g>`).join('')}
    <path class="d-reed" d="M42.500 73.700q4-1.300 7.500 0 3.500-1.300 7.500 0v6.400q-4-1.300-7.500 0-3.500-1.300-7.500 0z"/><path class="d-wool" d="M43.600 74.400q3.200-.8 5.900.2v4.400q-2.700-1-5.900-.2zM56.400 74.400q-3.200-.8-5.900.2v4.400q2.700-1 5.900-.2z"/>`,
  // Treviso: szopa nad zbiornikiem z wodą, z przodu trzy duże głowy tardivo
  radicchio: `
    <path class="d-wood" d="M10 56V26h80v30z"/><path class="d-boat" d="M78 26h12v30H78z"/><path class="d-roof" d="M4 28L50 8l46 20z"/><path class="d-rock2" d="M50 8l46 20H76z"/><path class="d-dark" d="M17 58V32h66v26z"/>
    <path class="d-ground" d="M0 66c30-4 70-4 100 0v14H0z"/><path class="d-granite" d="M6 62h88v14H6z"/><path class="d-granite2" d="M84 62h10v14H84z"/><path class="d-water" d="M9 62h82v3.600H9z"/><path class="d-water2 a-ripple" d="M14 63.200h10v1.100H14zM66 63.200h9v1.100h-9z"/>
    ${radicchio(24, 62, 1.12)}${radicchio(76, 62, 1.12)}<g class="a-bob">${radicchio(50, 64, 1.42)}</g>`,
  // Treviso: portyk osterii w tle, z przodu duży kawałek tiramisù
  tiramisu: `
    <path class="d-wall" d="M4 60V20h92v40z"/><path class="d-wall2" d="M84 20h12v40H84z"/><path class="d-roof" d="M1 20l5-7h88l5 7z"/><path class="d-dark" d="${[9, 30, 51, 72].map((x) => arch(x, 60, 17, 30)).join('')}"/><path class="d-bread2" d="${[13, 34, 55, 76].map((x) => arch(x, 60, 9, 20)).join('')}"/>
    <path class="d-wood" d="M0 68h100v12H0z"/><path class="d-boat" d="M0 76h100v4H0z"/><ellipse class="d-wool" cx="50" cy="71" rx="40" ry="6"/><ellipse class="d-fish" cx="50" cy="71.600" rx="32" ry="3.800"/>
    <g class="a-bob"><path class="d-pasta" d="M22 71V41h48v30z"/><path class="d-bread" d="M70 71V41l10-6v29z"/><path class="d-wood" d="M22 41l10-6h48l-10 6z"/><path class="d-dark" d="M36 37h4v1.200h-4zM48 38.600h5v1.200h-5zM62 36.400h5v1.200h-5zM30 39h3v1h-3z"/>
    <path class="d-bread2" d="M22 47h48v7H22zM22 60h48v7H22z"/><path class="d-meat" d="M22 51.600h48V54H22zM22 64.600h48V67H22z"/><path class="d-boat" d="M70 47l10-6v7l-10 6zM70 60l10-6v6.600L70 67z"/></g>${flakes([[34, 18], [48, 12], [62, 20], [74, 14]], 'd-cork')}`,
  // Werona: łuki Areny w tle, z przodu wysokie pandoro w cukrze pudrze
  pandoro: `
    <path class="d-skin" d="M2 70V24c20-8 50-9 70-3v6l8 2v7l10 2v32z"/><path class="d-meat" d="M80 29v7l10 2v32H78V29z"/><path class="d-wall" d="M2 24c20-8 50-9 70-3v2.600c-20-6-50-5-70 3zM2 46c24-5 60-5 88 0v2.400c-28-5-64-5-88 0z"/>
    <path class="d-dark" d="${[6, 18, 30, 42, 54, 66].map((x, i) => arch(x, 43 - [0, 1, 1.4, 1.4, 1, 0][i], 7.400, 12)).join('')}${[6, 18, 30, 42, 54, 66, 78].map((x) => arch(x, 70, 7.400, 16)).join('')}"/>
    <path class="d-wood" d="M0 70h100v10H0z"/><path class="d-boat" d="M0 76.600h100V80H0z"/><ellipse class="d-wool" cx="56" cy="73" rx="33" ry="4.600"/>
    <g class="a-bob">${[0, 1, 2, 3, 4].map(rib).join('')}<path class="d-wool" d="M42 22l5-5 5 2.400 6-3.400 6 3.400 5-2.400 5 5-4 3H46z"/></g>${flakes([[44, 0], [56, -6], [68, 2], [50, 6], [74, -4]])}`,
  // Asiago: góry i malga na łące, z przodu duży krąg sera z wyciętym klinem i krowa
  asiago: `
    <path class="d-granite" d="M0 50L20 18l12 14L54 8l46 42z"/><path class="d-granite2" d="M20 18l12 14-4 18h-4zM54 8l46 42H66z"/><path class="d-wool" d="M20 18l7 8.200-4 4-3-3-5 4-2-2zM54 8l12 11-5 5-5-5-7 6-5-5z"/>
    <path class="d-leaf" d="M0 48c30-8 70-8 100 0v32H0z"/><path class="d-leaf2" d="M60 44c16 .4 30 1.600 40 4v32H76c4-14 0-28-16-36z"/>
    <path class="d-wood" d="M62 52V38h24v14z"/><path class="d-boat" d="M80 38h6v14h-6z"/><path class="d-stone2" d="M58 39l8-10h16l8 10z"/><path class="d-dark" d="M70 52v-9h5v9z"/>
    <g transform="translate(17 56) scale(1.150)"><path class="d-dark" d="M-7 4h2.400v7H-7zM4 4h2.400v7H4z"/><path class="d-wool" d="M-9-4C-4-6 4-6 8-4v9c-5 2-12 2-17 0z"/><path class="d-boat" d="M-6-5c4-1 6 1 5 4s-6 2-6-1zM3-5c3-.4 5 1 5 3s-5 3-6 0z"/><g class="a-graze"><path class="d-boat" d="M8-6c3-2 6-1 6 1l1 4-3 2-4-3z"/><path class="d-skin" d="M12.600-.6l2.400-.6.4 1.600-2.800 1.200z"/></g></g>
    <path class="d-bread2" d="M30 60c0-9 60-9 60 0v12c0 9-60 9-60 0z"/><path class="d-rind" d="M30 60v12c0 3 6 5.400 15 6.200V66z"/><ellipse class="d-bread" cx="60" cy="60" rx="30" ry="7"/><path class="d-pasta" d="M60 60L48 66.400v12.200c5 .4 11 .5 16 .2z"/><path class="d-wall" d="M60 60l4 18.800c6-.2 12-.9 17-2.300V65z"/><path class="d-rind" d="M53 69h2v1.600h-2zM57 73h1.600v1.600H57zM68 68h2.200v1.600H68zM74 71.600h2v1.600h-2zM67 74h1.600v1.400H67z"/>`,
  // Vicenza: Bazylika Palladia z zielonym dachem, z przodu gliniany garnek baccalà i plastry polenty
  baccala: `
    <path class="d-copper" d="M8 28C14 12 32 6 50 6s36 6 42 22z"/><path class="d-copper2" d="M62 7c16 2.600 26 9 30 21H76C75 18 70 11 62 7z"/><path class="d-wool" d="M5 28h90v4H5zM7 32h86v32H7z"/><path class="d-wall2" d="M83 32h10v32H83zM7 46h86v2.400H7z"/>
    <path class="d-dark" d="${[10, 26.400, 42.800, 59.200, 75.600].map((x) => arch(x + 2.600, 45.600, 9, 11) + arch(x + 2.600, 64, 9, 13)).join('')}"/><path class="d-dark" d="${[10, 26.400, 42.800, 59.200, 75.600].map((x) => `M${x} 38h1.400v7.600H${x}zM${x + 12.800} 38h1.400v7.600h-1.400z`).join('')}"/>
    <path class="d-wood" d="M0 68h100v12H0z"/><path class="d-boat" d="M0 76.600h100V80H0z"/>
    <path class="d-rock" d="M10 54h58c0 14-6 22-14 23H24c-8-1-14-9-14-23z"/><path class="d-rock2" d="M56 54h12c0 14-6 22-14 23h-7c6-4 9-12 9-23z"/><path class="d-rock" d="M4 55h8v5H8c-3 0-4-2-4-5zM66 55h8c0 3-1 5-4 5h-4z"/><ellipse class="d-cork" cx="39" cy="54" rx="30" ry="6.600"/><ellipse class="d-pasta" cx="39" cy="54" rx="26" ry="4.900"/>
    <g class="a-bob"><path class="d-wool" d="M20 53c3-5 12-6 17-2-3 4-12 5-17 2zM38 55c4-4 13-5 18-1-4 3.600-13 4-18 1z"/><path class="d-fish" d="M26 53.600c4 .8 8 0 11-2.600-3 4-9 5-13 3.600zM46 57c4 0 8-1 10-3-2 3-7 4.400-12 4z"/><path class="d-leaf" d="M33 55.600h2.400v1.200H33zM44 51h2.400v1.200H44zM17.500 54.800h2v1h-2z"/></g>
    <path class="d-fire2" d="M70 74V63l22-3v14z"/><path class="d-fire3" d="M70 63l5-4 21-2-4 3z"/><path class="d-roe2" d="M92 60l4-3v13l-4 4z"/>${smoke(39, 48, 4)}`,
  // laguna: kolorowe domy Burano nad kanałem, z przodu zielony krab (moeca) i fioletowe karczochy Sant’Erasmo
  laguna: `
    <path class="d-wall" d="M81 50l3-38h8l-2 38z"/><path class="d-wall2" d="M88.500 12H92l-2 38h-3.500z"/><path class="d-roof" d="M83 12l5.400-9L93 12z"/><path class="d-dark" d="M86 16h3.400v5H85.600z"/>
    ${burano(3, 26, 'd-shirt')}${burano(16, 22, 'd-reed')}${burano(29, 28, 'd-water')}${burano(42, 23, 'd-reed2')}${burano(55, 27, 'd-fire2')}${burano(68, 21, 'd-plum')}
    <path class="d-granite" d="M0 49.600h100v3H0z"/><path class="d-water" d="M0 52.600h100V80H0z"/><path class="d-water2 a-ripple" d="M4 58h11v1.300H4zM84 57h10v1.300H84zM6 74h9v1.300H6zM88 75h8v1.300h-8z"/>
    ${claw(-1)}${claw(1)}<path class="d-reed2" d="M27 62c0-8 9-13 23-13s23 5 23 13-9 14-23 14-23-6-23-14z"/><path class="d-leaf2" d="M64 52c6 2 9 6 9 10 0 8-9 14-23 14 12-3 18-12 14-24z"/><path class="d-ground" d="M33 59c2-4 8-6.600 15-7-4 2.600-9 5-11 9zM42 66h4v2h-4zM52 63h4v2h-4z"/>
    <path class="d-leaf2" d="M43 50v-4h2v4zM55 50v-4h2v4z"/><circle class="d-dark" cx="44" cy="45.600" r="2"/><circle class="d-dark" cx="56" cy="45.600" r="2"/>
    ${[[11, 72], [89, 72]].map(([x, y]) => `<g transform="translate(${x} ${y}) scale(.8)"><path class="d-leaf2" d="M-1.400 6h2.800v6h-2.800z"/><path class="d-plum" d="M0-13C8-8 9-1 7 4 4 8-4 8-7 4-9-1-8-8 0-13z"/><path class="d-leaf" d="M-7.600-1C-4 1-1 4 0 7.400-4 8-8 5-7.600-1zM7.600-1C4 1 1 4 0 7.400 4 8 8 5 7.600-1z"/></g>`).join('')}`,
};
