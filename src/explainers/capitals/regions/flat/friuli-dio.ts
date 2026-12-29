// Winiety Friuli-Wenecji Julijskiej w stylu dioramy (docs/NAKLEJKI.md, zasada 6). Treść ta sama co VIG w friuli.ts: jeden znak
// miejsca i duży produkt z przodu. Spoza tekstów miejsc, jak tam: ratusz nad nabrzeżem w Trieście.
import { arch, camp, casa, cow, fir, flag, flame, ham, peak, plate, sail, top, wedge, wheel } from './dio-kit';
import { smoke } from './kit';

/** pieróg cjarsons: półksiężyc z karbowanym brzegiem, środek w (x, y) */
const cjarson = (x: number, y: number, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path class="d-bread" d="M-13 5c-1-9 5-14 13-14S14-4 13 5l-3 1.500-3-1-3.500 1.500L0 6l-3.500 1L-7 5.500l-3 1z"/><path class="d-pasta" d="M-10 2c0-6 4-9 10-9s10 3 10 9c-6 2-14 2-20 0z"/><path class="d-roe2" d="M3-8.700C9.500-7.500 13.800-3 13 5l-3 1.500-3-1C9 1 8-5 3-8.700z"/></g>`;

export const VIG_DIO: Record<string, string> = {
  // Triest, stolica: ratusz z wieżą zegarową nad nabrzeżem, żaglówka na zatoce
  trieste: `
    <path class="d-leaf2" d="M0 50V30c24-12 70-14 100-4v24z"/>
    <path class="d-wall" d="M4 58V26h92v32z"/><path class="d-wall2" d="M80 26h16v32H80z"/><path class="d-wool" d="M2 27h96v-3.400H2zM4 41h92v1.600H4z"/><path class="d-roof" d="M8 24l4-6h22l4 6zM62 24l4-6h22l4 6z"/>
    <path class="d-dark" d="${[8, 17, 26, 66, 75, 84].map((x) => arch(x, 57, 6, 11) + `M${x + 1} 38v-7h4v7z`).join('')}"/>
    <path class="d-wool" d="M37 58V8h26v50z"/><path class="d-wall2" d="M54 8h9v50h-9z"/><path class="d-wall" d="M35 24h30v2.400H35zM35 9h30V6H35z"/><path class="d-wool" d="M42 6v-9h16v9z"/><path class="d-wall2" d="M53-3h5v9h-5z"/><path class="d-copper2" d="M40.500-2.600L50-15l9.500 12.400z"/><path class="d-dark" d="${arch(45, 58, 10, 16)}${arch(46.500, 5, 3, 6)}${arch(51, 5, 3, 6)}"/><circle class="d-cobalt" cx="49" cy="16" r="5.400"/><circle class="d-wool" cx="49" cy="16" r="4.200"/><path class="d-dark" d="M48.500 12.600h1V16l2.500 1.400-.5.900-3-1.700z"/>
    ${flag(49.400, -27, 13, 'd-shirt')}
    <path class="d-stone" d="M0 64v-6h100v6z"/><path class="d-stone2" d="M0 62h100v2.600H0z"/><path class="d-water" d="M0 80V64h100v16z"/><path class="d-water2" d="M8 69h10v1.300H8zM34 74h9v1.300h-9zM86 76h9v1.300h-9zM48 68h8v1.300h-8z"/>
    ${sail(72, 72, 1)}`,
  // San Daniele: miasteczko na wzgórzu, z przodu trzy szynki z racicą na belce
  sandaniele: `
    <path class="d-leaf" d="M0 80V42c24-18 66-20 100-2v40z"/><path class="d-leaf2" d="M60 26c16 2 30 8 40 14v40H78c4-20-2-42-18-54z"/>
    ${casa(18, 34, 14, 14, 'd-wall', 'd-wall2')}${casa(33, 31, 13, 16, 'd-pink', 'd-pink2')}${camp(48, 30, 9, 30, 'd-wool', 'd-wall2', 'd-roof', 1.600)}${casa(59, 31, 14, 13, 'd-bread', 'd-bread2')}${casa(74, 35, 13, 13, 'd-wall', 'd-wall2')}
    <path class="d-wood" d="M4 32h92v4H4zM6 32h4v48H6zM90 32h4v48h-4z"/><path class="d-boat" d="M4 32h92v1.500H4z"/>
    <g class="a-swing">${ham(26, 39, 0.95)}</g><g class="a-swing" style="animation-delay:-.7s">${ham(50, 39, 0.95)}</g><g class="a-swing" style="animation-delay:-1.400s">${ham(74, 39, 0.95)}</g>`,
  // Sauris: drewniane domy nad górskim jeziorem, z przodu talerz cjarsons z masłem
  sauris: `
    ${peak(-12, 42, 66, 46)}${peak(40, 42, 72, 40, false)}<path class="d-leaf2" d="M0 72V38c30-7 70-7 100 0v34z"/>
    <path class="d-water" d="M0 60V50c18-4 40-3 50 1 6 4 0 9-10 9z"/><path class="d-water2" d="M6 53h9v1.300H6zM26 55h9v1.300h-9z"/>
    ${fir(8, 48, 0.75)}${fir(21, 47, 0.6)}${fir(97, 56, 0.9)}
    ${[[50, 52, 19, 10], [72, 54, 21, 12]].map(([x, y, w, h]) => `<path class="d-wall" d="M${x} ${y}v-6h${w}v6z"/><path class="d-boat" d="M${x} ${y - 6}v${-h}h${w}v${h}z"/><path class="d-wood" d="M${x + w * 0.7} ${y - 6}v${-h}h${w * 0.3}v${h}zM${x - 1} ${y - 8}h${w + 2}v1.600h${-w - 2}z"/><path class="d-ash" d="M${x - 3} ${y - 6 - h + 1}l${w / 2 + 3}-9 ${w / 2 + 3} 9z"/><path class="d-dark" d="M${x + 4} ${y - 9.500}v-4h3v4zM${x + 10} ${y - 9.500}v-4h3v4z"/>`).join('')}
    ${top(72)}${plate(50, 74, 45)}<ellipse class="d-fire2" cx="50" cy="73" rx="36" ry="4.200"/>
    ${cjarson(24, 66, 0.95)}${cjarson(76, 66, 0.95)}${cjarson(50, 60, 1)}${cjarson(37, 70, 1)}${cjarson(64, 70, 1)}
    <path class="d-smoke" d="M44 56l4-2 3 1.500 4-1.500-2 3-5 .8zM30 65l4-2 3 1.600 4-1.400-3 3-5 .6zM60 65l3-1.600 4 1.300 3-1.300-2 3-5 .6z"/><path class="d-leaf" d="M50 52c-1-5 2-7 5-8 1 4-1 7-5 8z"/>${smoke(84, 24, 3)}`,
  // płaskowyż Montasio: malga i krowa pod skalną ścianą, z przodu krąg sera i patelnia z frico
  montasio: `
    <path class="d-granite" d="M-2 52l8-26 8 8 10-30 8 14 10-24 12 26 8-12 10 20 9-14 9 18 8-6 6 26z"/><path class="d-granite2" d="M24 4l6 16-1 20-6 6-2-18zM42-6l9 20-1 24-7 8-3-24zM62 8l7 16-2 20-6 2zM81 14l7 14-1 16-6 2z"/><path class="d-wool" d="M42-6l5 11-3-1.500-2 3-3-1.500-2.600 1zM24 4l3.400 6-2.400-.6-2 2-1.600-1z"/>
    <path class="d-leaf" d="M0 74V46c30-7 70-7 100 0v28z"/>${casa(4, 54, 22, 11, 'd-boat', 'd-wood', 'd-ash')}${fir(31, 53, 0.6)}${cow(80, 58, 1.050, 1, 'd-boat')}${cow(50, 53, 0.7, -1, 'd-boat')}
    ${top(72)}${wheel(26, 69, 23, 14, 'd-reed', 'd-reed3', 'd-bread')}<ellipse class="d-reed" cx="26" cy="55" rx="16" ry="4.200"/><ellipse class="d-bread" cx="26" cy="55" rx="14.600" ry="3.600"/>
    <path class="d-lava" d="M92 68l12-3v4l-12 3.600z"/><ellipse class="d-lava2" cx="74" cy="72" rx="23" ry="6.600"/><ellipse class="d-lava" cx="74" cy="69.600" rx="23" ry="6.600"/><g class="a-bob"><path class="d-bread2" d="M55 69c0-4 8-7 19-7s19 3 19 7-8 5.600-19 5.600S55 73 55 69z"/><path class="d-reed" d="M57 67.600c1-3 8-5 17-5s16 2 17 5-7 4.600-17 4.600-18-1.600-17-4.600z"/><path class="d-roe" d="M62 66h5v1.600h-5zM71 64.400h6V66h-6zM80 67h6v1.600h-6zM70 69h6v1.600h-6z"/></g>${smoke(74, 58, 3)}`,
  // doliny Natisone: wieś nad rzeką w zielonej dolinie, z przodu gubana zwinięta w ślimaka i odkrojony kawałek
  natisone: `
    <path class="d-reed2" d="M34 72V36h34v36z"/><path class="d-leaf2" d="M0 72V20c16-6 34 2 44 24l6 28zM100 72V24c-16-8-32 0-42 20l-8 28z"/><path class="d-leaf" d="M0 72V44c20-4 36 2 46 14l6 14zM100 72V46c-18-6-34 0-44 12l-6 14z"/><path class="d-water" d="M40 72c2-12 12-18 9-32h6c4 14-2 20 5 32z"/><path class="d-water2" d="M50 48h3v1.300h-3zM48 56h4v1.300h-4zM46 65h6v1.300h-6z"/>
    ${camp(20, 48, 7, 24, 'd-wool', 'd-wall2', 'd-roof', 1.600)}${casa(4, 50, 14, 12, 'd-wall', 'd-wall2')}${casa(28, 52, 12, 10, 'd-pink', 'd-pink2')}${casa(70, 50, 15, 13, 'd-bread', 'd-bread2')}${fir(94, 54, 0.9)}${fir(63, 54, 0.55)}
    ${top(71)}${plate(42, 74, 40)}
    <path class="d-bread2" d="M10 66c0-14 14-22 32-22s32 8 32 22c0 6-13 9-32 9S10 72 10 66z"/><path class="d-boat" d="M52 45c13 3 22 10 22 21 0 6-13 9-32 9 18-5 22-18 10-30z"/>
    <path class="d-boat" d="M16 65c0-10 12-16 26-16 13 0 23 6 23 14 0 7-9 10-21 10-10 0-18-3-18-9 0-5 7-9 16-9 8 0 14 3 14 7 0 3-5 5-11 5-5 0-8-1-8-3h4c1 .8 2 1 4 1 4 0 7-1 7-3 0-3-5-5-10-5-7 0-12 3-12 7 0 4 6 6 14 6 10 0 17-2 17-7 0-6-9-11-19-11-12 0-22 5-22 13z"/><path class="d-fire3" d="M18 56c5-5 12-8 20-9l.4 1.600c-7 1-13 3-18 8zM30 58h2.400v1.500H30zM50 55h2.400v1.500H50zM41 52h2.400v1.500H41z"/>
    <path class="d-bread" d="M72 77l4-17c8-3 16-1 20 4l1 13z"/><path class="d-bread2" d="M76 60c8-3 16-1 20 4l1 13h-3c0-9-6-15-18-15z"/><path class="d-wood" d="M79 74c-1-6 4-9 8-7 4 1 4 6 0 7-3 .6-4-2-2-3.400l1 1.400c1.600-.4 1.400-3-.4-3.200-2-.4-4 2-3.600 5z"/><path class="d-shirt2" d="M81 65h1.800v1.600H81zM90 72h1.800v1.600H90z"/>`,
  // Val Tramontina: palenisko w kamiennym domu pod górami, z przodu pitina w mące kukurydzianej, jedna przekrojona
  tramontina: `
    ${peak(-14, 46, 60, 42, false)}${peak(52, 46, 62, 44, false)}<path class="d-leaf" d="M0 72V42c30-6 70-6 100 0v30z"/>${fir(6, 56, 0.9)}${fir(95, 56, 0.9)}
    <path class="d-stone" d="M18 72V30h64v42z"/><path class="d-stone2" d="M68 30h14v42H68z"/><path class="d-ash" d="M12 31l12-14h52l12 14z"/><path class="d-ash2" d="M64 17h12l12 14H72z"/><path class="d-stone" d="M60 17V5h10v12z"/><path class="d-stone2" d="M66 5h4v12h-4z"/><path class="d-ash" d="M58 5.400V2h14v3.400z"/>
    <path class="d-granite2" d="M22 38h7v2h-7zM72 44h7v2h-7zM22 50h6v2h-6zM73 34h6v2h-6z"/><path class="d-dark" d="${arch(32, 72, 34, 34)}"/><path class="d-wood" d="M30 49h38v2.600H30z"/>${[37, 45, 53, 61].map((x) => `<circle class="d-shirt2" cx="${x}" cy="46.200" r="3"/>`).join('')}
    ${flame(49, 70, 0.95)}
    ${top(72)}${[[16, 67, 10], [38, 68, 10]].map(([x, y, r]) => `<circle class="d-reed" cx="${x}" cy="${y}" r="${r}"/><path class="d-reed3" d="M${x + 3} ${y - r * 0.950}A${r} ${r} 0 01${x - 2} ${y + r * 0.980}c8-4 10-13 5-${r * 1.930}z"/><path class="d-fire3" d="M${x - 5} ${y - 4}h2v1.500h-2zM${x - 1} ${y - 7}h2v1.500h-2zM${x - 6} ${y + 1}h2v1.500h-2zM${x} ${y}h2v1.500h-2zM${x - 2} ${y + 5}h2v1.500h-2z"/>`).join('')}
    <circle class="d-reed3" cx="66" cy="66" r="12"/><circle class="d-shirt2" cx="65" cy="66" r="10.400"/><path class="d-shirt" d="M58 62c3-5 10-6 14-2-2 4-10 6-14 2zM60 71c3-2 8-2 11 0-3 3-8 3-11 0z"/><path class="d-pig" d="M60 66h2.600v2H60zM67 64h2.600v2H67zM65 69h2.400v1.800H65zM63 60h2.200v1.800H63z"/>
    <ellipse class="d-shirt2" cx="88" cy="74" rx="8.500" ry="4"/><ellipse class="d-shirt" cx="87.500" cy="73.400" rx="6.800" ry="2.900"/><path class="d-pig" d="M84 72h2v1.500h-2zM89 73.500h2V75h-2z"/>${smoke(65, -2, 3)}`,
};
