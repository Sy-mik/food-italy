// Winiety Trydentu-Górnej Adygi w stylu dioramy (docs/NAKLEJKI.md, zasada 6). Treść ta sama co VIG w trentino.ts: jeden znak
// miejsca i duży produkt z przodu. Spoza tekstów miejsc, jak tam: zamek w Trydencie.
import { arch, camp, casa, fir, flag, peak, plate, sail, top, wedge, wheel } from './dio-kit';
import { smoke } from './kit';

/** turnie Dolomitów: postrzępiona ściana z podstawą na `y`, `c` w słońcu, `c2` w cieniu */
const crags = (y: number, c: string, c2: string, k = 1) => `<path class="${c}" d="M0 ${y}V${y - 18 * k}l4-${8 * k} 5 6 7-${20 * k} 6 12 6-${18 * k} 7 16 5-6 8-${24 * k} 6 14 5-8 7-${10 * k} 7 18 6-8 7-${12 * k} 6 14 3-2L100 ${y}z"/><path class="${c2}" d="${[[16, 40], [28, 46], [48, 48], [66, 44], [86, 42]].map(([x, h]) => `M${x} ${y - h * k}l5 13 1 ${h * k * 0.45}-4 6-3-14z`).join('')}"/>`;
/** knedel canederlo: środek w (x, y) */
const gnocco = (x: number, y: number, r: number) => `<circle class="d-bread" cx="${x}" cy="${y}" r="${r}"/><path class="d-bread2" d="M${x + r * 0.3} ${y - r * 0.95}A${r} ${r} 0 01${x - r * 0.2} ${y + r * 0.98}C${x + r * 0.7} ${y + r * 0.5} ${x + r * 0.7} ${y - r * 0.4} ${x + r * 0.3} ${y - r * 0.95}z"/><path class="d-shirt" d="M${x - r * 0.5} ${y - r * 0.3}h2.600v2h-2.600zM${x + r * 0.1} ${y + r * 0.2}h2.200v2h-2.200z"/><path class="d-leaf" d="M${x - r * 0.1} ${y - r * 0.6}h2.400v1.500h-2.400zM${x - r * 0.5} ${y + r * 0.35}h2v1.500h-2z"/>`;

export const VIG_DIO: Record<string, string> = {
  // Trydent, stolica: zamek z okrągłą wieżą na tle jasnych turni, winnica pod murem
  trento: `
    ${crags(56, 'd-granite', 'd-granite2', 1)}<path class="d-leaf2" d="M0 80V46c30-8 70-8 100 0v34z"/>
    <path class="d-stone" d="M10 62V34h62v28z"/><path class="d-stone2" d="M56 34h16v28H56z"/><path class="d-stone" d="${[10, 18, 26, 34, 42, 50].map((x) => `M${x} 34.400v-5l2.500 2 2.500-2v5z`).join('')}"/><path class="d-dark" d="${arch(32, 62, 10, 16)}M18 42h4v6h-4zM26 42h4v6h-4zM46 42h4v6h-4z"/>
    <path class="d-wall" d="M4 62V26h13v36z"/><path class="d-wall2" d="M12 26h5v36h-5z"/><path class="d-roof" d="M2 26.400L10.500 14 19 26.400z"/><path class="d-dark" d="M8 34h3v6H8z"/>
    <path class="d-stone" d="M62 64V10h28v54z"/><path class="d-stone2" d="M80 10h10v54H80z"/><path class="d-wall" d="M60 10h32v3.600H60z"/><path class="d-stone" d="${[60, 67.400, 74.800, 82.200].map((x) => `M${x} 10.400v-6l2.800 2.400 2.800-2.400v6z`).join('')}"/><path class="d-stone2" d="M87.600 10.400v-6l2.200 2 2.200-2v6z"/><path class="d-dark" d="${arch(70, 30, 5, 9)}${arch(70, 48, 5, 9)}"/>
    ${flag(75, -10, 15, 'd-shirt')}
    <path class="d-reed2" d="M0 80V62h100v18z"/>${[66, 73].map((y, r) => `<path class="d-wood" d="M0 ${y + 3}h100v1H0z"/>${Array.from({ length: 9 }, (_, i) => { const x = 4 + i * 11.500 + r * 4; return `<path class="d-leaf" d="M${x - 4} ${y + 3}c-1-4 2-6 4-6s5 2 4 6-7 3-8 0z"/><path class="d-plum" d="M${x - 1.600} ${y + 2}h3.200l-1.600 4.400z"/>`; }).join('')}`).join('')}`,
  // Moena: kościół pod różowymi Dolomitami, z przodu krąg sera o ceglastej skórce i strudel
  moena: `
    ${crags(48, 'd-pink', 'd-pink2', 1)}<path class="d-leaf" d="M0 74V42c30-7 70-7 100 0v32z"/>
    ${camp(42, 48, 8, 26, 'd-wool', 'd-wall2', 'd-prato', 2)}${casa(51, 49, 16, 13, 'd-wool', 'd-wall2')}${casa(74, 50, 17, 14, 'd-wall', 'd-wall2', 'd-wood')}${casa(18, 49, 15, 12, 'd-bread', 'd-bread2', 'd-wood')}${fir(9, 54, 0.9)}${fir(95, 54, 0.8)}${fir(37, 50, 0.55)}
    ${top(71)}
    ${wheel(26, 67, 23, 13, 'd-pumpkin2', 'd-rock2', 'd-pumpkin')}<path class="d-bread" d="M26 54L10 58.600c4 1.700 9 2.200 15 2zv0z"/><path class="d-fire3" d="M26 54v13L12.500 71.500 10 58.600z"/><path class="d-bread" d="M26 54v13l-.6 6.400-.4-13z"/><path class="d-reed3" d="M15 62h2.600v1.600H15zM20 59.600h2.400v1.500H20zM19 66h2.600v1.500H19z"/>
    ${plate(74, 74, 25)}<path class="d-bread2" d="M54 73c-1-9 4-13 11-13h21c7 0 11 4 10 13z"/><path class="d-boat" d="M84 60h2c7 0 11 4 10 13H84c4-4 4-9 0-13z"/><path class="d-bread" d="M58 65c2-2.600 4-3.600 7-3.600h18c-3 2-18 1.600-25 3.600z"/><path class="d-wool" d="M62 62l2-1.600 3 1 3-1 3 1 3-1 3 1 4-1 2 2c-8 1.600-16 1.600-23-.4z"/><ellipse class="d-bread" cx="57.600" cy="68.600" rx="4.600" ry="5.400"/><path class="d-reed" d="M55 67c1.600-2.400 4.600-2 5 .6s-2.600 4-4.400 2.800z"/><path class="d-dark" d="M57 70h1.600v1.600H57z"/><path class="d-boat" d="M66 65l3 4-1.400.6-3-4zM73 65l3 4-1.400.6-3-4zM80 65l3 4-1.400.6-3-4z"/>`,
  // Val di Funes: ostre turnie Odle i kościółek na łące, z przodu speck z plastrami i chleb Schüttelbrot
  funes: `
    ${crags(50, 'd-granite', 'd-granite2', 1.15)}<path class="d-leaf2" d="M0 60V46c30-8 70-8 100 0v14z"/><path class="d-reed2" d="M0 74V52c30-7 70-7 100 0v22z"/>
    ${camp(64, 54, 8, 20, 'd-wool', 'd-wall2', 'd-copper2', 1.700)}${casa(73, 55, 14, 11, 'd-wool', 'd-wall2')}${fir(6, 56, 0.9)}${fir(17, 52, 0.7)}${fir(95, 56, 0.9)}${fir(56, 53, 0.55)}
    ${top(72)}
    <circle class="d-bread2" cx="80" cy="58" r="16"/><path class="d-boat" d="M84 42.500A16 16 0 0176 73.500C90 70 92 52 84 42.500z"/><circle class="d-bread" cx="79" cy="57" r="13"/><path class="d-boat" d="M72 50h2.400v2H72zM82 48h2.400v2H82zM77 57h2.600v2H77zM86 58h2.400v2H86zM72 63h2.400v2H72zM81 65h2.600v2H81z"/>
    <path class="d-shirt2" d="M6 50c0-3 2-5 5-5h42c4 0 6 2 6 5v19c0 2-1 3-3 3H9c-2 0-3-1-3-3z"/><path class="d-dark" d="M6 50c0-3 2-5 5-5h42c4 0 6 2 6 5l-1 1H6z"/><path class="d-wool" d="M9 52h47v4c-16 2-32-1-47 1z"/><path class="d-shirt" d="M9 57c15-2 31 1 47-1v6c-16 2-32-2-47 0z"/><path class="d-pig" d="M9 62c15-2 31 2 47 0v2.600c-16 2-32-1.600-47 .4z"/><path class="d-shirt2" d="M53 45c4 0 6 2 6 5v19c0 2-1 3-3 3h-3z"/>
    ${[34, 44, 54].map((x) => `<path class="d-shirt" d="M${x} 77c1-6 6-9 13-9l1 3c-5 .6-9 3-10 7z"/><path class="d-wool" d="M${x + 2.500} 77.400c1.500-4 5-6 10-6.600l.5 1.200c-4 .8-7 3-8 6z"/>`).join('')}`,
  // Castel d’Appiano: zamek na skale nad doliną Adygi i winorośle, z przodu miska canederli w rosole
  appiano: `
    ${peak(-16, 54, 60, 36, false)}<path class="d-leaf" d="M0 74V48c30-6 70-6 100 0v26z"/><path class="d-water" d="M0 58c10-3 20-3 30 1l-2 4C20 60 10 60 0 63z"/>
    <path class="d-rock" d="M34 62c2-14 4-24 8-34h40c6 10 10 20 12 34z"/><path class="d-rock2" d="M70 28h12c6 10 10 20 12 34H76c0-12-2-24-6-34z"/><path class="d-leaf2" d="M36 52c6-3 10 0 12 6H35zM80 40c5-1 8 2 9 6l-8 1z"/>
    <path class="d-stone" d="M42 30V16h38v14z"/><path class="d-stone2" d="M66 16h14v14H66z"/><path class="d-stone" d="${[42, 48, 54, 60].map((x) => `M${x} 16.400v-3.400h3.500v3.400z`).join('')}"/><path class="d-wall" d="M66 30V2h12v28z"/><path class="d-wall2" d="M74 2h4v28h-4z"/><path class="d-stone" d="M65 2.400v-4h3v2h2.400v-2h3v2h2.400v-2H79v4z"/><path class="d-wool" d="M46 30V20h9v10z"/><path class="d-roof" d="M44.500 20.400l6-5 6 5z"/><path class="d-dark" d="${arch(49, 28, 3, 5)}M70 9h3v5h-3zM60 21h3v4h-3z"/>${flag(71, -14, 14, 'd-shirt')}
    <path class="d-reed2" d="M0 74V64h100v10z"/>${top(74)}
    ${plate(50, 75.500, 36)}<path class="d-cobalt" d="M18 54h64c0 13-9 21-20 21H38c-11 0-20-8-20-21z"/><path class="d-lava" d="M66 54h16c0 13-9 21-20 21h-8c8-5 12-12 12-21z"/><path class="d-wool" d="M18.300 57h63.400l-.5 2.400H18.800z"/><ellipse class="d-wool" cx="50" cy="54" rx="32" ry="6.400"/><ellipse class="d-reed" cx="50" cy="54.600" rx="28.500" ry="5"/>
    ${gnocco(33, 49, 8)}${gnocco(67, 49, 8)}${gnocco(50, 48, 9.500)}<path class="d-leaf" d="M41 56h2.400v1.200H41zM59 57h2.400v1.200H59zM46 58h2v1.200h-2zM30 57h2.200v1.200H30z"/>${smoke(50, 36, 3.600)}`,
  // Riva del Garda: jezioro, wieża nad brzegiem i żaglówka, z przodu carne salada z fasolą
  riva: `
    ${peak(-14, 40, 60, 40, false)}${peak(50, 40, 64, 46, false)}<path class="d-leaf2" d="M0 44v-8c10-3 20-2 28 4l4 4zM100 44V30c-12-2-24 2-32 14z"/>
    <path class="d-water" d="M0 74V40h100v34z"/><path class="d-water2" d="M6 48h9v1.300H6zM40 46h10v1.300H40zM20 56h8v1.300h-8zM52 54h8v1.300h-8z"/>
    <path class="d-stone" d="M58 58V52h42v6z"/><path class="d-stone2" d="M58 56h42v2H58z"/>${casa(59, 52, 11, 14, 'd-pink', 'd-pink2')}${casa(82, 52, 10, 17, 'd-bread', 'd-bread2')}${casa(92, 52, 9, 13, 'd-wall', 'd-wall2')}<path class="d-stone" d="M70 52V12h12v40z"/><path class="d-stone2" d="M78 12h4v40h-4z"/><path class="d-wall" d="M69 14v-4h14v4z"/><path class="d-roof" d="M70 10.400l6-7 6 7z"/><path class="d-wool" d="M72.500 18h6v6h-6z"/><path class="d-dark" d="M75 19h1v3h-1zM74 32h3v5h-3z"/>
    ${sail(30, 48, 1)}
    ${top(74)}${plate(47, 73, 46)}
    ${[[15, 69, -18], [26, 65, -10], [38, 64, 0], [50, 66, 10], [32, 71, -4], [45, 72, 6]].map(([x, y, a]) => `<g transform="translate(${x} ${y}) rotate(${a})"><path class="d-shirt2" d="M-12 1c0-5 5-8 12-8s13 3 12 8-6 6-12 6-12-1-12-6z"/><path class="d-shirt" d="M-11 0c0-4 5-6.500 11-6.500S11.500-4 11 0 6 5 0 5s-11-1-11-5z"/><path class="d-pig" d="M-8 0c3-3 7-1.500 9-3.500l.8 1C-.4 0-4-.8-7 1.200z"/></g>`).join('')}
    ${[[70, 70], [76, 67], [82, 70], [75, 73], [81, 74], [87, 72], [68, 74]].map(([x, y]) => `<ellipse class="d-wall" cx="${x}" cy="${y}" rx="4" ry="2.700"/><path class="d-bread2" d="M${x + 1} ${y - 2.600}c3 .3 3.500 4 0 5 1.500-1.600 1.500-3.500 0-5z"/>`).join('')}<path class="d-leaf" d="M60 62c-2-4 0-7 3-8 2 3 1 6-3 8zM62 64c1-4 4-6 8-5-1 4-4 6-8 5z"/>`,
};
