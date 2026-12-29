// Winiety Lacjum w stylu dioramy (docs/NAKLEJKI.md, zasada 6): bez konturów, szczegół z plam koloru, cień po wschodniej
// stronie; kolory d-* z flat.css. Treść ta sama co VIG w lazio.ts; miejsca bez rysunku tutaj zostają przy VIG.
import { smoke } from './kit';
/** łuk: pole szerokości 5,4 od `x`, podstawa na `y` */
const arch = (x: number, y: number, h = 8) => `M${x} ${y}v${2.7 - h}a2.7 2.7 0 015.4 0v${h - 2.7}z`;

/** pinia: podstawa pnia na `y` */
const pine = (x: number, y: number, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><g class="a-sway" style="animation-delay:${(-x / 25).toFixed(1)}s"><path class="d-wood" d="M-1.7 0l.8-19h1.8l.8 19z"/><path class="d-leaf" d="M-12-17c0-5 5-6 7-6 2-4 9-4 11 0 3 0 6 2 6 6-6 3-18 3-24 0z"/><path class="d-leaf2" d="M2-25.6c2 .4 3.4 1.4 4 2.6 3 0 6 2 6 6-3 1.5-7 2.2-11 2.3 3-3 3-7 1-10.9z"/></g></g>`;
/** gałązka lauru od środka cokołu w bok (`f`: -1 w lewo) */
const laurel = (f: number) => `<g transform="translate(50 73.6) scale(${f} 1)">${[6, 13, 20, 27, 34].map((x) => `<path class="d-fire2" d="M${x} -.2c1-3 4-4 7-3.6-1 3-4 4.2-7 3.6z"/><path class="d-reed" d="M${x} .4c1 3 4 4 7 3.6-1-3-4-4.2-7-3.6z"/>`).join('')}</g>`;
/** owca: biała wełna, ciemna głowa i nogi */
const sheep = (x: number, y: number, s: number, f = 1) => `<g transform="translate(${x} ${y}) scale(${s * f} ${s})"><g class="a-graze" style="animation-delay:${(-x / 12).toFixed(1)}s"><path class="d-dark" d="M-4-2h2v5.4h-2zM2.4-2h2v5.4h-2z"/><path class="d-wool" d="M-6-3c-1-4 3-6 5-5 2-3 6-2 7 1 3 0 4 4 2 6-1 2-3 2-4 1-2 2-5 2-7 0-2 1-4 0-3-3z"/><path class="d-dark" d="M5-5.4c2.4-1.2 4.6 0 4.6 2.2S7.2.2 6-1z"/></g></g>`;
/** karczoch romanesco na łodydze: okrągła główka z zachodzących łusek, środek w (x, y) */
const artichoke = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})"><path class="d-leaf2" d="M-1.6 8h3.2v14h-3.2z"/><path class="d-leaf" d="M-1 20c-7-1-10-5-11-9 6 0 10 3 11 9zM1 23c7-1 10-5 11-9-6 0-10 3-11 9z"/>
  <path class="d-leaf2" d="M0-13C9-10 12-3 11 3 10 8 5 11 0 11S-10 8-11 3C-12-3-9-10 0-13z"/>
  <path class="d-reed2" d="M0-13c4 3 5 8 0 12-5-4-4-9 0-12zM-6-7c3 3 4 7 1 11-5-2-5-7-1-11zM6-7c4 4 4 9-1 11-3-4-2-8 1-11z"/><path class="d-ground" d="M0-1c4 3 4 8 0 11-4-3-4-8 0-11zM-8 0c3 2 5 5 4 9-4-1-6-5-4-9zM8 0c2 4 0 8-4 9-1-4 1-7 4-9z"/></g>`;
/** guanciale: trójkątny płat na sznurku, tłuszcz z pasem mięsa i pieprzem */
const guanciale = (x: number, y: number) => `<g class="a-swing" style="animation-delay:${(-x / 20).toFixed(1)}s"><path class="d-wall" d="M${x - .7} ${y}h1.4v5h-1.4z"/><path class="d-bread2" d="M${x - 3} ${y + 4}h6c2 6 5 11 5 16 0 4-4 6-8 6s-8-2-8-6c0-5 3-10 5-16z"/><path class="d-pasta" d="M${x - 2} ${y + 8}h3c1 5 3 8 3 12 0 2-2 3-4 3s-5-1-5-3c0-4 2-8 3-12z"/><path class="d-rock" d="M${x - 2.6} ${y + 14}c2 2 4 2 5.6 1l1 3.6c-3 1.4-5 1.2-7.6-.6z"/></g>`;

export const VIG_DIO: Record<string, string> = {
  // Rzym, stolica: Koloseum z wyrwą i kopuła św. Piotra na trawertynowym cokole ze złotym laurem, po bokach pinie
  roma: `
    ${pine(9, 67, 0.9)}<g transform="translate(9 3.4) scale(.86)">
    <path class="d-wall" d="M63 74V45h30v29z"/><path class="d-wall2" d="M85 45h8v29h-8z"/><path class="d-wall" d="M61 47v-3.4h34V47z"/>
    <path class="d-water" d="M65 43.6C65 28 71 21 78 21s13 7 13 22.6z"/><path class="d-stone2" d="M82 21.8c5.6 2.2 9 9 9 21.8h-6.4c0-10-.6-16-2.6-21.8z"/>
    <path class="d-water2" d="M71 43.6c0-10 1.4-16 4.4-20.4l1.4.4c-2 5-2.8 11-2.8 20z"/>
    <path class="d-wall" d="M75.4 22v-6h5.2v6z"/><path class="d-water" d="M74.8 16.4a3.2 3.6 0 016.4 0z"/><path class="d-reed" d="M77.3 13V6h1.4v7zM75.6 8.2h4.8v1.4h-4.8z"/>
    <path class="d-bread2" d="M38 30c12-2 22 1 27 7v36H38z"/>
    <path class="d-bread" d="M3 73V24c12-5 28-6 39-4v8l5 1.4V37l6 1.6v8l12 2.4v24c-20 5-44 5-62 0z"/>
    <path class="d-bread2" d="M58 47.6l7 1.4v24l-7 1.4zM48 37.2l5 1.4v8l-5-1zM38 19.6l4 .4v8h-4z"/>
    <path class="d-pasta" d="M3 24c12-5 28-6 39-4v2.6c-11-2-27-1-39 4zM3 41.4c14-4 32-4.6 50-1.6v2.2c-18-3-36-2.4-50 1.6zM3 57.4c18-4 42-4.2 62-1v2.2c-20-3.2-44-3-62 1z"/>
    <path class="d-dark" d="${[7, 16.4, 25.8].map((x, i) => arch(x, 38.4 - i * 0.6)).join('')}${[7, 16.4, 25.8, 35.2, 44.6].map((x, i) => arch(x, 54.4 - [0, 0.6, 0.8, 0.8, 0.4][i])).join('')}${[7, 16.4, 25.8, 35.2, 44.6, 54].map((x, i) => arch(x, 72.6 + [0, 0.8, 1.2, 1.2, 0.8, 0][i], 10)).join('')}"/>
    ${pine(88, 74, 1)}
    </g>
    <path class="d-wall" d="M3 66h94v5H3z"/><path class="d-pasta" d="M3 66h94v1.6H3z"/><path class="d-shirt2" d="M0 70h100v10H0z"/><path class="d-reed" d="M0 70h100v1.3H0zM0 78.7h100V80H0z"/>
    ${laurel(-1)}${laurel(1)}<circle class="d-reed" cx="50" cy="74.8" r="4.6"/><circle class="d-pasta" cx="50" cy="74.8" r="2.6"/>`,
  // Ariccia: miasteczko i kopuła przy wysokim moście nad zalesioną doliną, z przodu cała porchetta na stole
  ariccia: `
    <path class="d-leaf2" d="M0 48c16-10 84-10 100 0v28H0z"/>
    <path class="d-wall" d="M4 44V28h13v16zM80 44V31h14v13z"/><path class="d-wall2" d="M13 28h4v16h-4zM90 31h4v13h-4z"/><path class="d-roof" d="M2 28l8.5-7 8.5 7z"/><path class="d-water" d="M80 31c0-12 14-12 14 0z"/><path class="d-dark" d="M7 33h3v4.4H7zM85.4 37h3v7h-3z"/>
    <path class="d-wall" d="M0 43h100v5H0zM16 48h68v24H16z"/><path class="d-wall2" d="M0 46.6h100V48H0z"/><path class="d-leaf" d="M20 72V57a5.5 5.5 0 0111 0v15zM36.5 72V57a5.5 5.5 0 0111 0v15zM53 72V57a5.5 5.5 0 0111 0v15zM69.5 72V57a5.5 5.5 0 0111 0v15z"/>
    <path class="d-wood" d="M4 73h92v7H4z"/><path class="d-boat" d="M4 77.6h92V80H4z"/>
    <g class="a-bob"><path class="d-boat" d="M14 65c0-8 7-11 15-11h32c7 0 11 4 11 10s-4 10-11 10H27c-8 0-13-3-13-9z"/><path class="d-meat" d="M19 60c3-4 8-4.6 13-4.6h28l-2 3.6H31c-5 0-8 .4-12 3z"/>
    <path class="d-bread" d="M29 54h2.2v20H29zM39 54h2.2v20H39zM49 54h2.2v20H49z"/><ellipse class="d-pasta" cx="62" cy="64" rx="9" ry="10"/><ellipse class="d-meat" cx="62" cy="64" rx="6.6" ry="7.6"/><ellipse class="d-leaf2" cx="62" cy="64" rx="3.4" ry="4.2"/><ellipse class="d-pasta" cx="62" cy="64" rx="1.8" ry="2.4"/></g>
    <path class="d-bread" d="M76 73c0-6 4-8 9-8s9 2 9 8z"/><path class="d-bread2" d="M80 68.4l3-2 1.4 1.2-3 2zM86 68.4l3-2 1.4 1.2-3 2z"/>${smoke(45, 50, 4)}`,
  // Campagna Romana: owce pod łukami starego akweduktu, z przodu krąg pecorino romano z wyciętym klinem
  campagna: `
    <path class="d-ground" d="M0 60c30-7 70-7 100 0v20H0z"/>
    <path class="d-rock" d="M2 64V26h70l3 5 5-1 3 8 5 1v25z"/><path class="d-rock2" d="M2 32h73l3 3H2zM83 38l5 1v25h-5z"/>
    <path class="d-wall" d="${[8, 28, 48].map((x) => `M${x} 64V47a7 7 0 0114 0v17z`).join('')}M68 64V47a6 6 0 0112 0v17z"/>
    <path class="d-leaf" d="M0 66c30-6 70-6 100 0v14H0z"/>
    ${sheep(15, 69, 1.4)}${sheep(42, 73, 1.5)}
    <path class="d-dark" d="M62 66c0-7 34-7 34 0v9c0 6-34 6-34 0z"/><ellipse class="d-stone2" cx="79" cy="66" rx="17" ry="5.2"/><path class="d-pasta" d="M79 66l-13 3.4v9c4 1.6 9 2.4 14 2.2z"/><path class="d-bread" d="M79 66l1 14.6c3 0 6-.4 8-1V69.6z"/>`,
  // Ladispoli: morze z żaglem, rzędy pola i trzy duże karczochy romanesco
  ladispoli: `
    <path class="d-water" d="M2 26c30-4 66-4 96 0v24H2z"/><path class="d-water2 a-ripple" d="M10 33h12v1.8H10zM40 30h10v1.8H40zM80 36h12v1.8H80z"/>
    <g class="a-bob"><path class="d-wool" d="M66 22v14h-9z"/><path class="d-shirt" d="M67.4 25l7 11h-7z"/><path class="d-wood" d="M55 37h22l-3 4H58z"/></g>
    <path class="d-pasta" d="M2 46c30-4 66-4 96 0v6H2z"/><path class="d-leaf" d="M0 52c30-5 70-5 100 0v28H0z"/><path class="d-ground2" d="M0 60c30-4 70-4 100 0v3c-30-4-70-4-100 0zM0 70c30-4 70-4 100 0v3c-30-4-70-4-100 0z"/>
    ${artichoke(20, 56, 0.95)}${artichoke(80, 56, 0.95)}${artichoke(50, 51, 1.25)}`,
  // Amatrice: ośnieżone Monti della Laga, miasteczko z wieżą, z przodu guanciale na żerdzi
  amatrice: `
    <path class="d-granite" d="M0 58L24 20l14 18L58 8l42 50z"/><path class="d-granite2" d="M24 20l14 18-6 20h-4zM58 8l42 50H70z"/><path class="d-wool" d="M24 20l8.5 11-5 4-4-3-5 4-3-2zM58 8l14 17-6 5-5-5-7 6-6-6z"/>
    <path class="d-leaf" d="M0 56c30-10 70-10 100 0v24H0z"/>
    <path class="d-wall" d="M6 66V52h14v14zM22 66V36h8v30zM32 66V54h12v12z"/><path class="d-wall2" d="M16 52h4v14h-4zM27 36h3v30h-3zM40 54h4v12h-4z"/><path class="d-roof" d="M4 52l9-6 9 6zM20.6 36l5.4-6 5.4 6zM30 54l8-5.6 8 5.6z"/><path class="d-dark" d="M24.6 41h2.4v4.4h-2.4zM9 57h3v4H9z"/>
    <path class="d-wood" d="M50 80V44h3.2v36zM92 80V44h3.2v36z"/><path class="d-wood" d="M46 43h53v3.6H46z"/><path class="d-boat" d="M46 45.4h53v1.4H46z"/>
    ${guanciale(63.4, 46.6)}${guanciale(81.6, 46.6)}`,
};
