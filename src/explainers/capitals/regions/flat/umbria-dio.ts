// Winiety Umbrii w stylu dioramy (docs/NAKLEJKI.md, zasada 6). Treść ta sama co VIG w umbria.ts: jeden znak miejsca
// i duży produkt z przodu.
import { arch, camp, casa, cypress, flag, flame, ham, oak, peak, plate, sail, top } from './dio-kit';
import { smoke } from './kit';

export const VIG_DIO: Record<string, string> = {
  // Perugia, stolica: Fontana Maggiore przed Palazzo dei Priori
  perugia: `
    <path class="d-ground" d="M0 80V62h100v18z"/><path class="d-pink" d="M14 66V18h80v48z"/><path class="d-pink2" d="M78 18h16v48H78z"/><path class="d-wool" d="M12 19h84v-3H12zM14 42h80v1.600H14z"/><path class="d-wall" d="${[14, 22, 30, 38, 46, 54, 62, 70].map((x) => `M${x} 16.400v-5h5v5z`).join('')}"/><path class="d-wall2" d="M78 16.400v-5h5v5zM86 16.400v-5h5v5z"/>
    <path class="d-dark" d="${[20, 32, 44, 56, 68, 81].map((x) => arch(x, 37, 6, 12)).join('')}${[20, 81].map((x) => arch(x, 60, 7, 12)).join('')}"/><path class="d-wall" d="M58 66l6-12h14l6 12z"/><path class="d-wall2" d="M57.600 66.600l1.200-2.400h24.400l1.200 2.400zM60.600 60.600l1-2h18.800l1 2z"/><path class="d-dark" d="${arch(66, 54, 9, 13)}"/>${flag(86, -4, 16)}
    <path class="d-stone2" d="M4 78h78v2H4z"/><path class="d-pink" d="M8 78l-3-15h76l-3 15z"/><path class="d-pink2" d="M62 63h19l-3 15H61z"/><path class="d-wool" d="M4 63.600v-3h78v3zM16 64h2l1 14h-2zM29 64h2l.6 14h-2zM42 64h2v14h-2zM55 64h2l-.6 14h-2zM68 64h2l-1 14h-2z"/><path class="d-water" d="M9 60.600h68v-1.600H9z"/>
    <path class="d-wool" d="M18 60l-2-15h54l-2 15z"/><path class="d-wall2" d="M56 45h14l-2 15H55z"/><path class="d-pink" d="M14 45.500v-3h58v3zM27 46h2l.6 14h-2zM42 46h2v14h-2z"/><path class="d-water" d="M19 42.600h48V41H19z"/>
    <path class="d-copper2" d="M39 42V31h8v11z"/><path class="d-copper" d="M29 31c0-3 6-4 14-4s14 1 14 4c-3 4-8 5-14 5s-11-1-14-5z"/><path class="d-copper2" d="M46 27c7 .4 11 1.400 11 4-3 4-8 5-14 5 5-2 6-6 3-9z"/><path class="d-copper" d="M40 28c-1-5-1-9 1-13h4c2 4 2 8 1 13z"/>
    <g class="a-bob"><path class="d-water2" d="M30 33h1.300v8H30zM54 33h1.300v8H54zM22 47h1.300v12H22zM62 47h1.300v12H62z"/></g>`,
  // Trasimeno: jezioro i Rocca del Leone na cyplu, z przodu miska fagioliny
  trasimeno: `
    <path class="d-leaf2" d="M0 42V28c20-8 40-8 60-2l40 6v10z"/><path class="d-water" d="M0 74V38h100v36z"/><path class="d-water2" d="M4 46h9v1.300H4zM40 43h10v1.300H40zM30 54h9v1.300h-9zM4 60h8v1.300H4z"/><path class="d-leaf" d="M28 40c3-5 14-5 18 0z"/>
    <path class="d-leaf" d="M54 66c2-12 8-20 18-24l28-2v26z"/><path class="d-stone" d="M60 46V28h36v18z"/><path class="d-stone2" d="M84 28h12v18H84z"/><path class="d-stone" d="${[60, 66, 78].map((x) => `M${x} 28.400v-3.400h3.600v3.400z`).join('')}"/>${[[57, 20], [90, 22]].map(([x, y]) => `<path class="d-wall" d="M${x} 48V${y}h9v${48 - y}z"/><path class="d-wall2" d="M${x + 6} ${y}h3v${48 - y}h-3z"/><path class="d-wall" d="M${x - 1} ${y + 0.4}v-4h3v2h2.500v-2h3v2h.5v-2h2v4z"/>`).join('')}<path class="d-wall" d="M70 46V8h12v38z"/><path class="d-wall2" d="M78 8h4v38h-4z"/><path class="d-wall" d="M69 8.400v-4h3v2h2.500v-2h3v2H80v-2h3v4z"/><path class="d-dark" d="M75 16h2.600v5H75zM75 29h2.600v5H75zM60 27h2.400v4H60z"/>
    ${cypress(54, 60, 0.6)}${sail(20, 50, 0.95)}
    ${top(74)}<path class="d-boat" d="M16 60h56c0 9-8 17-18 17H34c-10 0-18-8-18-17z"/><path class="d-rock2" d="M58 60h14c0 9-8 17-18 17h-7c8-4 11-10 11-17z"/><path class="d-bread2" d="M16 60h56v2.600H16.300z"/><ellipse class="d-wood" cx="44" cy="60" rx="28" ry="5"/>
    ${Array.from({ length: 30 }, (_, i) => { const r = i < 11 ? 0 : i < 21 ? 1 : 2, k = r === 0 ? i : r === 1 ? i - 11 : i - 21, x = [20, 23, 26][r] + k * [4.800, 4.500, 4.300][r], y = [60.600, 56.600, 53][r] - Math.sin(((k + 0.5) / [11, 10, 9][r]) * Math.PI) * [1, 2.400, 3.600][r]; return `<ellipse class="${['d-wall', 'd-bread2', 'd-wool', 'd-dark', 'd-wall', 'd-rosa'][(i * 5) % 6]}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="3" ry="2.200"/>`; }).join('')}
    ${[[78, 76, 'd-wall'], [84, 74, 'd-dark'], [88, 77, 'd-bread2'], [10, 77, 'd-wool']].map(([x, y, c]) => `<ellipse class="${c}" cx="${x}" cy="${y}" rx="3" ry="2"/>`).join('')}`,
  // Asyż: bazylika św. Franciszka nad arkadami, z przodu rocciata zwinięta w spiralę
  assisi: `
    <path class="d-leaf2" d="M0 60V26c24-16 70-22 100-6v40z"/><path class="d-leaf" d="M0 74V52c30-7 70-7 100 0v22z"/>
    <path class="d-marble" d="M34 56V38h66v18z"/><path class="d-marble2" d="M34 38h66v2H34z"/><path class="d-dark" d="${[39, 49, 59, 69, 79, 89].map((x) => arch(x, 56, 7, 14)).join('')}"/>
    <path class="d-marble" d="M10 56V22l18-9 18 9v34z"/><path class="d-marble2" d="M28 13l18 9v34h-8V22z"/><path class="d-roof" d="M7 23l21-12 21 12-1.600 2L28 14.400 8.600 25z"/><path class="d-wall" d="M10 38h36v1.600H10z"/><circle class="d-wall2" cx="26" cy="29" r="5.600"/><circle class="d-dark" cx="26" cy="29" r="4.200"/><path class="d-wool" d="M25.500 25h1v8h-1zM22 28.500h8v1h-8z"/><path class="d-dark" d="${arch(21, 56, 10, 14)}"/>
    <path class="d-marble" d="M49 44V6h12v38z"/><path class="d-marble2" d="M57 6h4v38h-4z"/><path class="d-roof" d="M48 6.400L55 1l7 5.400z"/><path class="d-dark" d="${arch(51, 16, 2.600, 6)}${arch(54.600, 16, 2.600, 6)}M53 24h3v5h-3z"/>
    ${cypress(4, 62, 0.95)}${cypress(96, 42, 0.8)}${cypress(88, 40, 0.65)}
    ${top(73)}${plate(50, 74, 42)}
    <path class="d-bread2" d="M14 66c0-11 15-18 36-18s36 7 36 18c0 6-15 9-36 9s-36-3-36-9z"/><path class="d-boat" d="M62 49c14 3 24 9 24 17 0 6-15 9-36 9 22-5 27-16 12-26z"/>
    <path class="d-rock2" d="M20 65c0-8 13-13 30-13 16 0 29 5 29 12 0 6-12 9-27 9-12 0-22-2-22-8 0-5 9-8 20-8 10 0 17 2 17 6 0 3-7 5-14 5-5 0-9-1-9-3h5c1 .6 3 .8 5 .8 4 0 8-1 8-2.800 0-2-6-3-12-3-8 0-15 2-15 5 0 4 8 5 18 5 12 0 21-2 21-6 0-5-11-9-25-9-15 0-24 4-24 10z"/><path class="d-fire3" d="M20 58c6-4 14-6 23-7l.3 1.500c-8 1-15 3-21 6.500zM36 60h2.600v1.500H36zM60 57h2.600v1.500H60zM70 62h2.600v1.500H70z"/>`,
  // Spoleto: Ponte delle Torri i Rocca nad wąwozem, z przodu gołąb na rożnie nad ogniem
  spoleto: `
    <path class="d-leaf2" d="M0 74V18c14-6 28-4 36 8v48zM100 74V26c-10-6-22-6-32 0v48z"/><path class="d-leaf" d="M0 74V56c30-8 70-8 100 0v18z"/>
    <path class="d-wall" d="M2 24V8h30v16z"/><path class="d-wall2" d="M24 8h8v16h-8z"/>${[0, 26].map((x) => `<path class="d-wall" d="M${x} 26V2h9v24z"/><path class="d-wall2" d="M${x + 6} 2h3v24h-3z"/><path class="d-wall" d="M${x - 1} 2.400v-4h3v2h2.500v-2h3v2H8v-2h2v4z"/>`.replace('H8v', `H${x + 8}v`)).join('')}<path class="d-dark" d="${arch(14, 24, 6, 10)}"/>
    <path class="d-stone" d="M30 28h46v7H30zM30 35h6v31h-6zM42 35h6v33h-6zM54 35h6v33h-6zM66 35h6v31h-6z"/><path class="d-stone2" d="M34 35h2v31h-2zM46 35h2v33h-2zM58 35h2v33h-2zM70 35h2v31h-2zM30 33.400h46V35H30z"/><path class="d-stone" d="M35 35h8v5a4 4 0 00-8 0zM47 35h8v5a4 4 0 00-8 0zM59 35h8v5a4 4 0 00-8 0z"/>${oak(88, 42, 0.8)}
    <path class="d-ground" d="M0 80V70c30-4 70-4 100 0v10z"/>
    <path class="d-tin" d="M12 74V52h2.600v22zM85 74V52h2.600v22zM6 55.600h90v2H6z"/><path class="d-wood" d="M94 54h6v5h-6z"/>
    <g class="a-bob"><path class="d-roe" d="M24 57c0-9 10-14 24-14 13 0 22 5 23 12 1 8-9 14-24 14-13 0-23-4-23-12z"/><path class="d-cork" d="M56 43.800c9 2 14.500 6 15 11.200 1 8-9 14-24 14 14-5 18-15 9-25.200z"/><path class="d-roe2" d="M30 52c3-4 9-6 16-6l-.4 2c-6 0-10 2-13.600 5.600z"/><path class="d-roe" d="M66 60c4 1 9 4 13 8l-3 2.600c-4-1-10-3-13-6z"/><path class="d-wool" d="M78 67l4 1-1 3-4-.4z"/><path class="d-cork" d="M38 55c6-3 14-2 18 3-5 5-14 5-18-3z"/><path class="d-leaf" d="M40 45c3-3 7-3 9 0-3 2-6 2-9 0zM50 45c3-2 7-1 8 2-4 1-7 0-8-2z"/></g>
    <path class="d-copper2" d="M20 76c0-3 12-5 28-5s28 2 28 5l-3 4H23z"/><ellipse class="d-rock2" cx="48" cy="75.500" rx="25" ry="3"/>${flame(10, 80, 0.75)}${flame(88, 80, 0.85)}${smoke(48, 36, 3.400)}`,
  // Norcia: miasto w murach pod górami i szynki u norcino, z przodu czarna trufla, jedna przekrojona
  norcia: `
    ${peak(-16, 42, 66, 44, false)}${peak(46, 42, 66, 42, false)}<path class="d-leaf" d="M0 74V40h100v34z"/><path class="d-stone" d="M0 52h34v8H0z"/><path class="d-stone2" d="M0 58h34v3H0z"/>${camp(16, 52, 9, 28, 'd-wall', 'd-wall2', 'd-roof', 1.400)}${casa(2, 52, 13, 13, 'd-stone', 'd-stone2')}${casa(26, 52, 10, 11, 'd-wall', 'd-wall2')}
    <path class="d-bread" d="M38 74V18h58v56z"/><path class="d-bread2" d="M88 18h8v56h-8z"/><path class="d-dark" d="M44 74V32h44v42z"/><path class="d-roof" d="M35 18.400l4-6h56l4 6z"/><path class="d-wood" d="M44 33h44v2.600H44z"/>
    <g class="a-swing">${ham(55, 37, 0.62)}</g><g class="a-swing" style="animation-delay:-.8s">${ham(77, 37, 0.62)}</g>
    <path class="d-shirt2" d="M36 22h62l3 9H33z"/><path class="d-wool" d="${[42, 58, 74, 90].map((x) => `M${x} 22h7l1 9h-9z`).join('')}"/>
    ${top(72)}<path class="d-lava2" d="M6 62c-1-9 6-15 14-14 5-4 14-2 17 4 6 3 7 12 2 17-3 5-9 7-15 6-7 2-15-2-15-8-2-1-3-3-3-5z"/><path class="d-lava" d="M12 58c1-5 6-7 9-5-1 4-6 7-9 5zM24 53c4-2 8 0 9 3-3 2-8 1-9-3zM14 66c3-2 7 0 8 3-3 2-7 0-8-3zM27 63c4-2 8 0 8 4-4 2-8 0-8-4z"/>
    <circle class="d-lava2" cx="60" cy="63" r="14"/><path class="d-dark" d="M49 63c0-7 5-11 11-11s11 4 11 11-5 11-11 11-11-4-11-11z"/><path class="d-wall2" d="M52 60c4 2 5-4 9-3s3 5 8 3l-.6 1.500c-5 2-6-2-8.400-2.600S56 63 51.600 61.600zM52 67c4-3 6 1 9-1s5-1 8 0l-1 1.500c-3-1.500-5 .6-7 1.300s-5-2-8 0zM58 53.500c1 2 4 2 5 .2l1 .8c-2 3-6 2.600-7-.4z"/>
    ${[78, 87].map((x, i) => `<ellipse class="d-lava2" cx="${x + 1}" cy="${74 + i}" rx="7.500" ry="3.600"/><ellipse class="d-dark" cx="${x}" cy="${73.500 + i}" rx="6.400" ry="2.800"/><path class="d-wall2" d="M${x - 4} ${73 + i}c3 1 5-1 8 0l-.4 1c-3-.8-5 1-8 0z"/>`).join('')}`,
  // Castelluccio: wieś na wzgórzu pod Vettore, kwitnące pasy pól, z przodu miska soczewicy
  castelluccio: `
    ${peak(34, 44, 76, 50)}<path class="d-leaf2" d="M0 50V34c14-6 30-4 44 4l10 12z"/><path class="d-leaf" d="M0 58c6-14 18-24 32-24s26 10 34 24z"/>
    ${casa(17, 40, 11, 9, 'd-stone', 'd-stone2')}${casa(38, 40, 11, 9, 'd-wall', 'd-wall2')}${casa(27, 36, 11, 10, 'd-wall', 'd-wall2')}${camp(33, 30, 6, 12, 'd-stone', 'd-stone2')}
    <path class="d-reed2" d="M0 80V52c30-9 70-12 100-9v37z"/><path class="d-shirt" d="M0 58c30-7 70-7 100 0v4c-30-7-70-7-100 0z"/><path class="d-cobalt" d="M0 65c30-7 70-7 100 0v4c-30-7-70-7-100 0z"/><path class="d-lemon" d="M0 71c30-7 70-7 100 0v3.600c-30-7-70-7-100 0z"/>
    ${[[6, 74], [15, 78], [88, 72], [95, 78], [80, 79]].map(([x, y], i) => `<g class="a-sway" style="animation-delay:${-i * 0.5}s"><path class="d-leaf2" d="M${x - 0.500} 80V${y - 12}h1V80z"/><path class="d-shirt" d="M${x} ${y - 10}c-5 0-6-3-5.500-7 2 1 3 1 3.500 0 1 1 3 1 4 0 .6 1 2 1 3.500 0 .5 4-.5 7-5.500 7z"/><path class="d-dark" d="M${x - 1} ${y - 13}h2v2h-2z"/></g>`).join('')}
    <path class="d-boat" d="M22 58h54c0 11-8 21-18 21H40c-10 0-18-10-18-21z"/><path class="d-rock2" d="M62 58h14c0 11-8 21-18 21h-7c8-5 11-12 11-21z"/><path class="d-bread2" d="M22 58h54l-.3 3H22.300z"/><ellipse class="d-wood" cx="49" cy="58" rx="27" ry="5"/><path class="d-bread2" d="M25 58c4-8 14-12 24-12s20 4 24 12c-8 4-40 4-48 0z"/>
    ${Array.from({ length: 27 }, (_, i) => { const r = i < 11 ? 0 : i < 20 ? 1 : 2, k = i - [0, 11, 20][r], x = [27, 31, 36][r] + k * [4.400, 4.400, 4.200][r], y = [58.600, 54.600, 50.600][r]; return `<ellipse class="${['d-reed3', 'd-ground2', 'd-boat', 'd-reed', 'd-leaf'][(i * 7) % 5]}" cx="${x.toFixed(1)}" cy="${y}" rx="2.300" ry="1.700"/>`; }).join('')}`,
};
