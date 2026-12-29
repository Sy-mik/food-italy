// Winiety Emilii-Romanii w stylu dioramy (docs/NAKLEJKI.md, zasada 6): bez konturów, szczegół z plam koloru, cień po
// wschodniej stronie; kolory d-* z flat.css. Treść ta sama co VIG w emilia.ts: jeden znak miejsca i duży produkt z przodu.
import { glint, smoke } from './kit';

/** łuk szerokości `w` od `x`, podstawa na `y` */
const arch = (x: number, y: number, w: number, h: number) => `M${x} ${y}v${w / 2 - h}a${w / 2} ${w / 2} 0 01${w} 0v${h - w / 2}z`;
/** topola: podstawa na `y` */
const poplar = (x: number, y: number, h: number) => `<g class="a-sway" style="animation-delay:${(-x / 25).toFixed(1)}s"><path class="d-wood" d="M${x - 0.900} ${y}v-6h1.800v6z"/><path class="d-leaf" d="M${x} ${y - h}c4 6 5 ${h * 0.5} 3 ${h - 4}h-6c-2-${(h * 0.3).toFixed(1)}-1-${(h * 0.7).toFixed(1)} 3-${h - 4}z"/><path class="d-leaf2" d="M${x} ${y - h}c4 6 5 ${h * 0.5} 3 ${h - 4}h-2.400c1.400-${(h * 0.3).toFixed(1)} 1.400-${(h * 0.7).toFixed(1)}-.6-${h - 4}z"/></g>`;
/** kręgi sera na półce: `n` sztuk od `x`, półka na `y` */
const wheels = (x: number, y: number, n: number) => `<path class="d-wood" d="M${x - 1} ${y}h${n * 9 + 2}v1.800h${-n * 9 - 2}z"/>${Array.from({ length: n }, (_, i) => `<path class="d-reed" d="M${x + i * 9 + 0.500} ${y}v-6.400q4-1.600 8 0V${y}z"/><path class="d-reed3" d="M${x + i * 9 + 6} ${y}v-7l2.500.6V${y}z"/>`).join('')}`;
/** beczka na boku: środek w (x, y), promień `r` */
const cask = (x: number, y: number, r: number) => `<path class="d-boat" d="M${x} ${y - r}h${r * 1.1}c${r * 0.5} ${r * 0.6} ${r * 0.5} ${r * 1.4} 0 ${r * 2}h${-r * 1.1}z"/><path class="d-wood" d="M${x} ${y + r * 0.300}h${r * 1.4}c0 ${r * 0.300}-.2 ${r * 0.500}-${r * 0.3} ${r * 0.7}h${-r * 1.1}z"/><circle class="d-lava" cx="${x}" cy="${y}" r="${r}"/><circle class="d-boat" cx="${x}" cy="${y}" r="${r * 0.84}"/><path class="d-wood" d="M${x - r * 0.300} ${y - r * 0.780}h1v${r * 1.560}h-1zM${x + r * 0.260} ${y - r * 0.780}h1v${r * 1.560}h-1z"/><circle class="d-dark" cx="${x}" cy="${y + r * 0.420}" r="${Math.max(1, r * 0.130)}"/>`;
/** szynka parmeńska zawieszona w (x, y), ok. 18 × 34 */
const ham = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})"><path class="d-wool" d="M-.7-6h1.400v7H-.7z"/><path class="d-pasta" d="M-2 0h4l.8 6h-5.600z"/><path class="d-rock" d="M-2.800 5h5.600c1 6 6.400 9 6.400 17 0 7-4 11-9.200 11S-9.200 29-9.200 22c0-8 5.400-11 6.400-17z"/><path class="d-rock2" d="M1 5h1.800c1 6 6.400 9 6.400 17 0 7-4 11-9.200 11 6-5 7-18 1-28z"/><path class="d-pasta" d="M-8.600 25c4 3 13 3 17.200 0C7.400 30 4 33 0 33s-7.400-3-8.600-8z"/></g>`;
/** cappellaccio: kapelusik z ciasta, środek podstawy w (x, y), ok. 26 × 22 */
const cappellaccio = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})"><path class="d-reed" d="M-13-3C-12 3 12 3 13-3 10-8 6-9 4-13L0-21l-4 8c-2 4-6 5-9 10z"/><path class="d-reed3" d="M0-21l4 8c2 4 6 5 9 10C12 1 5 2 0 2 7-3 5-12 0-21z"/><path class="d-fire3" d="M-10-3C-8-6-5-8-3-12l2-4c0 6-2 11-6 14z"/><path class="d-roe2" d="M-5-2.600C-5-6-3-8 0-8s5 2 5 5.400C2-1-2-1-5-2.600z"/></g>`;

/** nadzienie piadiny: `n` kółek na półelipsie (rx, ry) nad stołem na y = 79 */
const fill = (rx: number, ry: number, c: string, r: number, n: number) => Array.from({ length: n }, (_, i) => { const a = Math.PI * (0.040 + (0.920 * i) / (n - 1)); return `<circle class="${c}" cx="${(50 - Math.cos(a) * rx).toFixed(1)}" cy="${(79 - Math.sin(a) * ry).toFixed(1)}" r="${r}"/>`; }).join('');

export const VIG_DIO: Record<string, string> = {
  // Bolonia, stolica: dwie wieże (Asinelli i krzywa Garisenda), niedokończona fasada San Petronio, z przodu portyk i mortadela
  bologna: `
    <path class="d-bread" d="M2 58V32h18v26z"/><path class="d-bread2" d="M15 32h5v26h-5z"/><path class="d-roof" d="M0 32.400l4-5h15l3 5z"/>
    <path class="d-roof" d="M20 60V24h9v-6h11v-7h15v7h11v6h9v36z"/><path class="d-rock2" d="M55 18h11v6h9v36h-9V26h-11z"/><path class="d-rock2" d="M28.400 24h1.200v18h-1.200zM39.400 18h1.200v24h-1.200z"/>
    <path class="d-marble" d="M20 60V41h55v19z"/><path class="d-marble2" d="M66 41h9v19h-9z"/><path class="d-rosa" d="M20 41h55v2H20zM20 50h55v1.600H20zM36.600 43h1.600v17h-1.600zM57 43h1.600v17H57z"/><path class="d-dark" d="${arch(42, 60, 11, 16)}${arch(26, 60, 6, 10)}${arch(62, 60, 6, 10)}"/><circle class="d-dark" cx="47.500" cy="28" r="3.600"/>
    <path class="d-rock" d="M83 60l-1-66h9l1 66z"/><path class="d-rock2" d="M88-6h3l1 66h-3.600z"/><path class="d-wall" d="M80.400-6v-3h2.400v1.200h2.400V-9h2.800v1.200h2.400V-9h2.400v3z"/><path class="d-rock" d="M84-8.600v-5h5v5z"/><path class="d-dark" d="M85.400-1h2v4h-2zM85.600 8h2v4h-2zM85.800 26h2v4h-2z"/><path class="d-rock2" d="M81 44h12v16H81z"/>
    <path class="d-rock" d="M94 60l5-37 7 1-4 36z"/><path class="d-rock2" d="M103 23.600l3 .4-4 36h-3z"/>
    <path class="d-stone" d="M0 60h104v20H0z"/><path class="d-stone2" d="M0 76h104v4H0z"/>
    <path class="d-roe2" d="M0 77V46h30v31z"/><path class="d-roe" d="M25 46h5v31h-5z"/><path class="d-roof" d="M-1.600 46.400l2-4h29l2.600 4z"/><path class="d-dark" d="M4 49h4v5H4zM13 49h4v5h-4zM21 49h4v5h-4z"/><path class="d-lava2" d="${arch(2, 77, 11, 18)}${arch(16, 77, 11, 18)}"/><path class="d-wall" d="M0 57h30v1.600H0zM12.600 64h2.800v13h-2.800zM0 66h2.200v11H0zM27 66h3v11h-3z"/>
    <path class="d-wood" d="M36 74h66v6H36z"/><g class="a-bob"><path class="d-pink2" d="M48 54h38c8 0 12 5 12 11s-4 11-12 11H48z"/><path class="d-shirt2" d="M48 70h48c-2 4-5 6-10 6H48z"/><path class="d-wall" d="M60 54h1.600v22H60zM74 54h1.600v22H74zM87 54.200h1.600v21.600H87z"/><circle class="d-pig2" cx="48" cy="65" r="11"/><circle class="d-pig" cx="48" cy="65" r="9.600"/>
    <path class="d-wool" d="M43 59h3v2.600h-3zM50 58h2.600v2.600H50zM53 64h3v2.600h-3zM46 65h2.600v2.600H46zM41 66h2.400v2.400H41zM49 70h3v2.400h-3zM44 71h2v2h-2z"/><path class="d-leaf" d="M48.400 62h1.800v1.800h-1.800zM42 63h1.600v1.600H42zM52.600 68.600h1.600v1.600h-1.600z"/></g>`,
  // Między Modeną i Reggio: magazyn z kręgami po dach, miedziana kadź w kształcie dzwonu, z przodu przecięty krąg Parmigiano
  parmigiano: `
    <path class="d-reed2" d="M0 80V46c26-6 72-6 100 0v34z"/>${poplar(4, 52, 34)}${poplar(97, 52, 36)}
    <path class="d-bread" d="M10 62V20h80v42z"/><path class="d-roof" d="M5 21L50 0l45 21z"/><path class="d-rock2" d="M50 0l45 21H76z"/><path class="d-dark" d="M15 60V24h70v36z"/>
    ${wheels(17, 32.600, 7)}${wheels(17, 43, 7)}${wheels(17, 53.400, 7)}
    <path class="d-ground" d="M0 80V60h100v20z"/>
    <path class="d-pumpkin" d="M6 44h28c0 12-4 22-9 30h-10C10 66 6 56 6 44z"/><path class="d-pumpkin2" d="M26 44h8c0 12-4 22-9 30h-6c5-9 7-19 7-30z"/><ellipse class="d-roe2" cx="20" cy="44" rx="14.600" ry="3.600"/><ellipse class="d-wool" cx="20" cy="44.400" rx="12" ry="2.400"/><path class="d-roe2" d="M9 50c1 7 3 13 6 19h2c-3-6-5-12-5.600-19z"/><path class="d-lava" d="M12 74h16v3H12z"/>
    <path class="d-reed3" d="M38 54v17c0 5 14 8 29 8s29-3 29-8V54z"/><path class="d-rind" d="M38 54v17c0 5 14 8 29 8V54z"/><ellipse class="d-reed" cx="67" cy="54" rx="29" ry="8"/><ellipse class="d-fire3" cx="66" cy="53.600" rx="25" ry="6"/>
    <path class="d-dark" d="M41 66h1.600v5H41zM45 68h1.600v5H45zM49 69.600h1.600v5H49zM87 68.600h1.600v5H87zM91 66.600h1.600v5H91z"/>
    <path class="d-pasta" d="M67 54L54 61v17c4 .7 8 1 13 1z"/><path class="d-fire3" d="M67 54l15 6.800v17c-5 .8-10 1.200-15 1.200z"/><path class="d-pasta" d="M71 60h2.400v2H71zM76 65h2.400v2H76zM70 69h2.400v2H70zM76 73h2.400v2H76z"/><path class="d-reed" d="M57 66h2.400v2H57zM62 61h2.400v2H62zM60 72h2.400v2H60zM64 68h1.600v1.600H64z"/>${smoke(20, 38, 3)}`,
  // Acetaia: strych gospodarstwa z baterią beczek coraz mniejszych, z przodu kropla i buteleczka octu
  acetaia: `
    <path class="d-reed2" d="M0 80V52c30-4 70-4 100 0v28z"/>${poplar(4, 54, 30)}
    <path class="d-bread" d="M10 64V24h80v40z"/><path class="d-bread2" d="M82 24h8v40h-8z"/><path class="d-roof" d="M3 27L50-3l47 30z"/><path class="d-rock2" d="M50-3l47 30H80z"/><path class="d-lava2" d="M20 25L50 6l30 19v39H20z"/><path class="d-wood" d="M20 25L50 6l30 19v3L50 9 20 28zM48.600 8h2.800v18h-2.800z"/><path class="d-wood" d="M20 26h60v2H20z"/>
    <path class="d-bread" d="M0 80V64h100v16z"/><path class="d-wood" d="M6 68h70v4H6zM12 72h4v8h-4zM62 72h4v8h-4z"/>
    ${cask(19, 54.500, 13.500)}${cask(41, 57, 11)}${cask(59, 59, 9)}${cask(73.400, 60.800, 7.200)}
    <path class="d-water2" d="M82 78c-2-1-3-3-3-6 0-9 5-10 6-17v-9h6v9c1 7 6 8 6 17 0 3-1 5-3 6z"/><path class="d-lava2" d="M81 77c-1-1-1.600-3-1.600-5 0-5 2-8 4-11h9.200c2 3 4 6 4 11 0 2-.6 4-1.600 5z"/><path class="d-plum" d="M82 74c-1-4 1-8 3-11h1.600c-2 4-3 7-2.600 11z"/><path class="d-cork" d="M84.600 47v-6h6.800v6z"/><path class="d-reed" d="M84 52h8v2.400h-8z"/><path class="d-wall" d="M83 66h10v7H83z"/><path class="d-shirt2" d="M85 68.600h6v1.600h-6z"/>${glint(29, 47, 5)}
    <g class="a-bob"><path class="d-plum" d="M50 26c4 6 6 9 6 12.600a6 6 0 01-12 0C44 35 46 32 50 26z"/><path class="d-pink" d="M48 33c-1.600 2.400-2 4-2 5.600 0 1.600.8 2.800 2 3.400-.6-3-.6-6 0-9z"/></g>`,
  // Rimini: pasiasty kiosk nad morzem, z przodu złożona piadina z szynką, squacquerone i rukolą
  piadina: `
    <path class="d-water" d="M0 62V34h100v28z"/><path class="d-water2" d="M4 40h10v1.400H4zM86 38h9v1.400h-9zM90 47h8v1.400h-8zM3 50h8v1.400H3z"/><path class="d-pasta" d="M0 80V54c30-4 70-4 100 0v26z"/>
    <path class="d-wool" d="M24 60V26h52v34z"/><path class="d-cobalt" d="M24 60V26h6v34zM37 60V26h6v34zM50 60V26h6v34zM63 60V26h6v34z"/><path class="d-wall" d="M28 48V30h44v18z"/><path class="d-dark" d="M30 47V31h40v16z"/><path class="d-wood" d="M22 47h56v3H22z"/>
    <path class="d-shirt" d="M18 24l5-14h54l5 14z"/><path class="d-wool" d="M28.700 24l3-14h6.800l-1 14zM45.500 24l.6-14h7.800l.6 14zM62.500 24l-1-14h6.800l3 14z"/><path class="d-shirt" d="M18 24h9.400c0 6-9.400 6-9.400 0zM36.800 24h9.400c0 6-9.400 6-9.400 0zM54.600 24H64c0 6-9.400 6-9.400 0zM73 24h9c0 6-9 6-9 0z"/><path class="d-wool" d="M27.400 24h9.400c0 6-9.400 6-9.400 0zM46.200 24h8.400c0 6-8.400 6-8.400 0zM64 24h9c0 6-9 6-9 0z"/>
    <path class="d-wood" d="M49.200 10V-2h1.600v12z"/><g class="a-flag"><path class="d-leaf" d="M50.800-2h4v8h-4z"/><path class="d-wool" d="M54.800-2h4v8h-4z"/><path class="d-shirt" d="M58.800-2h4v8h-4z"/></g>
    <path class="d-wood" d="M89.200 58V28h1.600v30z"/><path class="d-fire2" d="M76 32c2-9 8-12 14-12s12 3 14 12z"/><path class="d-wool" d="M85 32c0-6 2-10 5-12 3 2 5 6 5 12z"/><path class="d-wood" d="M9.200 58V32h1.600v26z"/><path class="d-leaf" d="M-3 35c2-8 7-11 13-11s11 3 13 11z"/><path class="d-wool" d="M5 35c0-5 2-9 5-11 3 2 5 6 5 11z"/>
    <path class="d-bread2" d="M5 79a45 36 0 0190 0z"/><path class="d-pasta" d="M9 79a41 32 0 0182 0z"/>
    ${fill(41.500, 29, 'd-leaf', 4.400, 15)}${fill(40, 25.500, 'd-pink2', 4, 14)}${fill(39, 22.500, 'd-wool', 3.600, 13)}
    <path class="d-bread" d="M9 79a41 20.500 0 0182 0z"/><path class="d-pasta" d="M12 78c2-10 16-16.500 36-16.500C32 64 22 69 19 78z"/><path class="d-bread2" d="M66 60.400C82 63.500 91 70 91 79H78c0-8-4-14.600-12-18.600z"/><path class="d-boat" d="M28 68h5v2.400h-5zM42 64h6v2.400h-6zM55 70h6v2.400h-6zM40 74h5v2.400h-5zM68 74h5v2.400h-5zM64 65h4v2h-4z"/>`,
  // Zibello: ceglany dom za wałem Padu, z przodu trzy culatello w siatce ze sznurka na belce, środkowy przekrojony
  culatello: `
    <path class="d-water" d="M0 80V48h100v32z"/><path class="d-water2" d="M4 54h9v1.300H4zM86 53h10v1.300H86z"/><path class="d-smoke" d="M8 32h84v26H8z"/><path class="d-smoke" d="M0 44c10-5 20-5 28-2 12-5 30-5 42 0 10-3 22-3 30 2v6H0z"/><path class="d-reed2" d="M0 80V60c28-6 70-6 100 0v20z"/>
    <path class="d-rock" d="M20 58V24h60v34z"/><path class="d-rock2" d="M70 24h10v34H70z"/><path class="d-roof" d="M14 26l9-16h54l9 16z"/><path class="d-rock2" d="M68 10h9l9 16H74z"/><path class="d-wall" d="M20 40h60v1.600H20z"/>
    ${poplar(7, 58, 42)}${poplar(94, 58, 46)}
    <path class="d-wood" d="M8 28h84v4.400H8zM8 28h4.400v52H8zM87.600 28H92v52h-4.400z"/><path class="d-boat" d="M8 28h84v1.600H8z"/>
    <g class="a-swing"><path class="d-wall" d="M49.300 32h1.400v8h-1.400z"/><path class="d-pig2" d="M50 38c9 0 15 9 15 20 0 10-6 17-15 17s-15-7-15-17c0-11 6-20 15-20z"/><path class="d-shirt" d="M50 43c6 0 11 7 11 15.600S56.600 72 50 72s-11-5-11-13.400S44 43 50 43z"/><path class="d-shirt2" d="M56 46c3 3 5 7.600 5 12.600C61 67 56.600 72 50 72c7-5 9-16 6-26z"/><path class="d-pig" d="M46 50c2 3 1 7-1 10l-1.600-.8c1.600-3 2-6 1-8.600zM52 56c3 2 4 6 2 10l-1.600-.8c1.600-3 1-6-1.400-7.800zM47 64c2 1 3 3 3 5h-1.600c0-1.600-1-3-2.400-3.800z"/></g>
    ${[25, 75].map((x) => `<g class="a-swing"><path class="d-wall" d="M${x - 0.700} 32h1.400v9h-1.400z"/><path class="d-lardo" d="M${x} 39c7 0 12 8 12 18s-5 16-12 16-12-6-12-16 5-18 12-18z"/><path class="d-pig2" d="M${x + 4} 40.200c5 2.600 8 9 8 16.800 0 10-5 16-12 16 7-6 8-22 4-32.800z"/><path class="d-wool" d="M${x - 0.700} 39h1.400v34h-1.400zM${x - 6.400} 41.400c-3 9-3 20 1 29.600l1.200-.6c-3.600-9-3.600-19-1-28.400zM${x + 6.400} 41.400c3 9 3 20-1 29.600l-1.200-.6c3.600-9 3.600-19 1-28.400zM${x - 10.600} 48c6 2.400 15 2.400 21.200 0v1.400c-6 2.400-15 2.400-21.200 0zM${x - 12} 56c7 2.600 17 2.600 24 0v1.400c-7 2.600-17 2.600-24 0zM${x - 11} 64c6 2.400 16 2.400 22 0v1.400c-6 2.400-16 2.400-22 0z"/></g>`).join('')}`,
  // Langhirano: suszarnia z rzędami wąskich wysokich okien w zielonych wzgórzach, z przodu szynki na stojaku
  prosciutto: `
    <path class="d-leaf2" d="M0 60V26C14 10 30 8 44 20 58 4 82 6 100 24v36z"/><path class="d-leaf" d="M0 80V44c30-12 70-12 100 0v36z"/>
    <path class="d-wall" d="M16 62V18h68v44z"/><path class="d-wall2" d="M74 18h10v44H74z"/><path class="d-roof" d="M10 20l9-13h62l9 13z"/><path class="d-rock2" d="M71 7h10l9 13H77z"/>
    <path class="d-prato" d="${[21, 31, 41, 51, 61, 71].map((x) => `M${x} 23h7v14h-7z`).join('')}"/><path class="d-dark" d="${[21, 31, 41, 51, 61, 71].map((x) => `M${x + 2} 23h3v14h-3z`).join('')}"/><path class="d-wall2" d="M16 39.400h68V41H16z"/>
    <path class="d-ground" d="M0 80V68c30-4 70-4 100 0v12z"/>
    <path class="d-wood" d="M6 36h88v4H6zM6 36h4v44H6zM90 36h4v44h-4z"/><path class="d-boat" d="M6 36h88v1.500H6z"/>
    ${[22, 41, 60, 79].map((x, i) => `<g class="a-swing" style="animation-delay:${-i * 0.600}s">${ham(x, 45, 0.960)}</g>`).join('')}`,
  // Ferrara: zamek Estów z czterema wieżami i fosą, z przodu dynia i cappellacci
  cappellacci: `
    <path class="d-rock" d="M8 54V24h84v30z"/><path class="d-rock2" d="M80 24h12v30H80z"/><path class="d-wall" d="M8 24h84v2.400H8zM8 36h84v1.600H8z"/><path class="d-dark" d="${[31, 42, 55, 66].map((x) => arch(x, 34, 3.600, 6)).join('')}"/>
    ${[[4, 6], [44, 2], [78, 6]].map(([x, y]) => `<path class="d-rock" d="M${x} 56V${y}h18v${56 - y}z"/><path class="d-rock2" d="M${x + 12} ${y}h6v${56 - y}h-6z"/><path class="d-wall" d="M${x - 1.600} ${y + 2}v-4h21.200v4z"/><path class="d-roof" d="M${x + 3} ${y - 2}v-7h12v7z"/><path class="d-rock2" d="M${x + 11} ${y - 9}h4v7h-4z"/><path class="d-wall" d="M${x + 1.600} ${y - 9}v-1.800h14.800V${y - 9}z"/><path class="d-dark" d="${arch(x + 7, y - 2, 4, 5)}${arch(x + 4, y + 14, 3.600, 7)}${arch(x + 10, y + 14, 3.600, 7)}"/>`).join('')}
    <path class="d-dark" d="${arch(48.500, 56, 9, 13)}"/>
    <path class="d-water" d="M0 80V52h100v28z"/><path class="d-water2" d="M4 57h9v1.300H4zM88 56h9v1.300h-9zM66 58h8v1.300h-8z"/><path class="d-stone" d="M46 54h14l2 10H44z"/>
    <path class="d-wood" d="M0 68h100v12H0z"/><path class="d-boat" d="M0 65h100v5H0z"/>
    <g class="a-bob"><ellipse class="d-pumpkin2" cx="24" cy="61" rx="22" ry="16"/><ellipse class="d-pumpkin" cx="19" cy="61" rx="16" ry="16"/><ellipse class="d-pumpkin2" cx="24" cy="61" rx="11.500" ry="16"/><ellipse class="d-fire2" cx="22.500" cy="61" rx="9" ry="15.600"/><path class="d-leaf2" d="M20 47c1-4 0-7-3-9l4-2c4 2 6 6 6 11z"/><path class="d-leaf" d="M27 45c4-6 12-6 15-1-4 4-11 5-15 1z"/></g>
    <ellipse class="d-wall2" cx="72" cy="74.600" rx="28" ry="5.400"/><ellipse class="d-wool" cx="72" cy="73.200" rx="28" ry="5"/>${cappellaccio(63, 68, 0.900)}${cappellaccio(84, 69, 0.900)}${cappellaccio(73, 75, 1.040)}`,
};
