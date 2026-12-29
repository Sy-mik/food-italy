// Winiety Doliny Aosty w stylu dioramy (docs/NAKLEJKI.md, zasada 6). Treść ta sama co VIG w aosta.ts: jeden znak miejsca
// i duży produkt z przodu. Spoza tekstów miejsc, jak tam: Arco di Augusto w Aoście (także jego łupkowy dach).
import { arch, camp, casa, cow, fir, flag, peak, top, wedge, wheel } from './dio-kit';
import { smoke } from './kit';

export const VIG_DIO: Record<string, string> = {
  // Aosta, stolica: Arco di Augusto pod ośnieżonymi szczytami
  aosta: `
    ${peak(-8, 60, 66, 56)}${peak(38, 60, 70, 66)}
    <path class="d-leaf" d="M0 80V56c30-7 70-7 100 0v24z"/><path class="d-reed2" d="M0 80V68c30-5 70-5 100 0v12z"/>
    ${fir(10, 74, 0.95)}${fir(91, 74, 1.05)}
    <path class="d-stone" d="M24 78V24h52v54z"/><path class="d-stone2" d="M66 24h10v54H66z"/>
    <path class="d-stone2" d="${arch(37, 78, 26, 42)}"/><path class="d-dark" d="${arch(40, 78, 20, 38)}"/><path class="d-leaf2" d="M40 78v-8c7-3 13-3 20 0v8z"/>
    <path class="d-wall" d="M27 76V32h4v44zM33 76V32h3v44zM64 76V32h3v44zM69 76V32h4v44zM25 32h13v-3H25zM62 32h13v-3H62z"/>
    <path class="d-wall" d="M21 25h58v-4H21z"/><path class="d-stone" d="M27 21v-6h46v6z"/><path class="d-stone2" d="M64 15h9v6h-9z"/><path class="d-ash" d="M23 15.400L35 6h30l12 9.400z"/><path class="d-ash2" d="M58 6h7l12 9.400H64z"/>
    <path class="d-stone2" d="M21 80v-4h18v4zM61 80v-4h18v4z"/>`,
  // Arnad: wieś pod zielonym zboczem, z przodu płat słoniny z rozmarynem na desce i drewniana kadź
  arnad: `
    ${peak(48, 44, 60, 40)}<path class="d-leaf2" d="M0 70V22c16-8 34-4 50 14 14 12 32 14 50 12v22z"/><path class="d-leaf" d="M0 73V44c26-8 66-8 100 4v25z"/>
    ${camp(28, 48, 7, 24, 'd-stone', 'd-stone2', 'd-ash')}${casa(8, 48, 14, 13, 'd-stone', 'd-stone2', 'd-ash')}${casa(37, 49, 13, 11, 'd-wall', 'd-wall2', 'd-ash')}
    ${fir(3, 52, 0.7)}${fir(58, 50, 0.7)}
    <path class="d-boat" d="M66 74l-3-34h32l-3 34z"/><path class="d-wood" d="M84 40h11l-3 34h-9z"/><ellipse class="d-wood" cx="79" cy="40" rx="16" ry="4"/><ellipse class="d-wool" cx="79" cy="40.600" rx="13" ry="2.800"/><path class="d-tin" d="M64 48h30.200l-.3 3H64.300zM65 63h28l-.3 3H65.300z"/><path class="d-leaf2" d="M70 40c-1-5 1-8 4-10 1 4 0 8-2 10zM80 40c0-5 3-7 6-8 0 4-1 7-4 8.600z"/>
    ${top(71)}
    <path class="d-wool" d="M8 50l9-9h47l-7 9z"/><path class="d-marble" d="M8 50h49v19H8z"/><path class="d-marble2" d="M57 50l7-9v18l-7 10z"/><path class="d-pink" d="M8 57c16-4 32 3 49-1v4c-17 4-33-3-49 1z"/><path class="d-pink2" d="M57 56l7-8v3.600L57 60z"/><path class="d-bread2" d="M8 66h49l7-9v3l-7 10H8z"/>
    <g class="a-sway"><path class="d-leaf2" d="M18 47c8-1 18-2 30-1l-.2 1.400c-11-1-21-.4-29.800 1z"/><path class="d-leaf" d="M22 47l-3-5 5 4zM28 46.600l-2-5.600 4.600 5zM34 46l-1-5.600 4 5zM40 46l0-5.400 3 5zM46 46.200l2-5 1 5zM26 47.600l1 4 2-4.400zM34 47l1.400 4 1.600-4zM42 47l2 3.600 1-3.600z"/></g>
    <path class="d-wool" d="M58 74c6-4 16-5 26-3l-3 4c-8-1.400-15-1-20 2z"/><path class="d-pink" d="M63 73.600c5-2 11-2.600 17-1.800l-1 1.400c-6-.6-10 0-14 1.600z"/>`,
  // Valpelline: hala pod szczytem, dawna kopalnia z regałami fontiny i krowa, z przodu przekrojony krąg
  valpelline: `
    ${peak(24, 46, 80, 54)}<path class="d-leaf" d="M0 74V44c30-6 70-4 100 0v30z"/><path class="d-reed2" d="M46 74V54c18-6 38-5 54-2v22z"/>
    <path class="d-stone2" d="M0 72V30C6 16 34 10 46 26c6 8 8 26 8 46z"/><path class="d-ash" d="M34 18c14 6 20 26 20 54H42c2-22 0-42-8-54z"/><path class="d-dark" d="${arch(8, 72, 30, 42)}"/><path class="d-wood" d="M6 72V40h3v32zM37 72V40h3v32zM6 38h34v3.400H6z"/>
    ${[52, 62].map((y) => `<path class="d-wood" d="M9 ${y}h28v1.600H9z"/>${[11, 20, 29].map((x) => `<path class="d-reed" d="M${x} ${y}v-4.600h7v4.600z"/><path class="d-reed3" d="M${x + 5} ${y}v-4.600h2v4.600z"/>`).join('')}`).join('')}
    ${cow(78, 58, 1.05, 1)}
    ${top(72)}${wheel(38, 68, 25, 13, 'd-bread2', 'd-boat', 'd-reed')}<ellipse class="d-bread2" cx="38" cy="55" rx="17" ry="4.600"/><ellipse class="d-reed" cx="38" cy="55" rx="15.600" ry="4"/>
    ${wedge(60, 75, 1.05, 'd-fire3', 'd-bread', 'd-boat')}`,
  // Saint-Rhémy-en-Bosses: wieś pod śnieżnymi szczytami, z przodu szynka na sianie i plastry mocetty
  bosses: `
    ${peak(-10, 50, 64, 50)}${peak(36, 50, 72, 58)}<path class="d-leaf" d="M0 74V44c30-7 70-7 100 0v30z"/>
    ${camp(64, 48, 8, 26, 'd-stone', 'd-stone2', 'd-ash', 1.7)}${casa(74, 50, 16, 14, 'd-wall', 'd-wall2', 'd-ash')}${casa(46, 49, 14, 12, 'd-stone', 'd-stone2', 'd-ash')}${fir(95, 54, 0.8)}${fir(39, 50, 0.6)}${fir(6, 50, 0.7)}
    ${top(73)}
    <path class="d-reed" d="M2 74c2-10 16-14 32-14s32 4 36 14z"/><path class="d-reed3" d="M44 61c14 2 24 6 26 13H48c2-5 0-9-4-13z"/><path class="d-bread" d="M6 70l12-6 .6 1.200L7 71.400zM20 73l14-3 .3 1.200L21 74zM12 66l10-1-.2 1.300-9.600.9zM52 71l12 1-.2 1.300-11.800-1z"/>
    <path class="d-boat" d="M6 54c0-9 9-15 21-15 11 0 18 4 25 8l11 3c3 1 3 5 0 6l-12 2c-7 6-14 9-24 9-12 0-21-5-21-13z"/><path class="d-rock2" d="M52 47l11 3c3 1 3 5 0 6l-12 2c-7 6-14 9-24 9-6 0-11-1-15-3.600 16 2 32-2 37-12z"/><path class="d-pig" d="M10 47c4-5 10-7.400 17-7.400 8 0 14 2 19 5-12-2-24-2-36 2.400z"/><path class="d-dark" d="M63 50l6 .6c2 .6 2 4 0 4.600l-6 .8c2-1 2-5 0-6z"/>
    <ellipse class="d-pig" cx="14" cy="54" rx="7" ry="9"/><ellipse class="d-shirt2" cx="14" cy="54.400" rx="5" ry="6.800"/><ellipse class="d-wool" cx="15" cy="56" rx="1.700" ry="2"/>
    <path class="d-boat" d="M70 77v-4h28v4z"/>${[74, 80.500, 87].map((x) => `<ellipse class="d-shirt2" cx="${x + 2}" cy="71" rx="5" ry="3.600"/><ellipse class="d-shirt" cx="${x + 1.600}" cy="70.600" rx="3.800" ry="2.500"/>`).join('')}${smoke(84, 32, 3)}`,
};
