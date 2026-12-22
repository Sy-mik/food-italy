// Winiety Lombardii w stylu dioramy (docs/NAKLEJKI.md, zasada 6): bez konturów, szczegół z plam koloru, cień po wschodniej
// stronie; kolory d-* z flat.css. Treść ta sama co VIG w lombardia.ts; miejsca bez rysunku tutaj zostają przy VIG.

/** sterczyna Duomo: słupek szerokości `w` od `y` do `y1` z iglicą wysokości `h` */
const pinnacle = (x: number, y: number, y1: number, h: number, w = 4) => `<path class="d-marble" d="M${x - w / 2} ${y1}V${y}L${x} ${y - h}l${w / 2} ${h}V${y1}z"/><path class="d-marble2" d="M${x} ${y - h}l${w / 2} ${h}V${y1}h${-w / 2}z"/>`;
/** ostrołuk szerokości `w` od `x`, podstawa na `y` */
const lancet = (x: number, y: number, w: number, h: number) => `M${x} ${y}v${w * 0.7 - h}q.2${-w * 0.5} ${w / 2}${-w * 0.7}q${w / 2 - 0.2} ${w * 0.2} ${w / 2} ${w * 0.7}v${h - w * 0.7}z`;
/** topola: podstawa na `y` */
const poplar = (x: number, y: number, h: number) => `<path class="d-wood" d="M${x - 0.9} ${y}v-6h1.8v6z"/><path class="d-leaf" d="M${x} ${y - h}c4 6 5 ${h * 0.5} 3 ${h - 4}h-6c-2-${(h * 0.3).toFixed(1)}-1-${(h * 0.7).toFixed(1)} 3-${h - 4}z"/><path class="d-leaf2" d="M${x} ${y - h}c4 6 5 ${h * 0.5} 3 ${h - 4}h-2.400c1.400-${(h * 0.4).toFixed(1)} 1-${(h * 0.7).toFixed(1)}-.6-${h - 4}z"/>`;
/** wiecha ryżu: źdźbło od (x, y) przewieszone w bok (`f`: -1 w lewo), z dużymi ziarnami */
const rice = (x: number, y: number, s: number, f: number) => `<g transform="translate(${x} ${y}) scale(${s * f} ${s})"><path class="d-reed2" d="M-1.400 0C-2-16-1-28 5-36c4-5 10-5 14-1l-1.200 1.600c-4-3-8-2.600-11 1C1.600-27 .8-15 1.400 0z"/><path class="d-leaf" d="M-1 0C-3-12-8-20-14-24c9 2 14 9 15.600 24zM0 0c0-9 4-15 11-18C6-12 3-7 2 0z"/>
  ${[[6, -37, 40], [11, -40.6, 70], [16, -40, 105], [20, -36, 140], [21.6, -30.600, 165], [8, -31.600, 150], [12.600, -34, 160], [16, -29, 172], [20.400, -25, 176], [11.400, -27, 170], [15.400, -23, 176], [19, -19.400, 180]].map(([a, b, r], i) => `<ellipse class="${i % 3 === 2 ? 'd-reed' : 'd-fire3'}" cx="${a}" cy="${b}" rx="1.900" ry="3.400" transform="rotate(${r} ${a} ${b})"/>`).join('')}</g>`;
/** dynia: środek, promienie, kolory ciemny i jasny */
const pumpkin = (x: number, y: number, rx: number, ry: number, dark: string, mid: string, light: string) => `<ellipse class="${dark}" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/><ellipse class="${mid}" cx="${x - rx * 0.14}" cy="${y}" rx="${rx * 0.8}" ry="${ry}"/><ellipse class="${dark}" cx="${x}" cy="${y}" rx="${rx * 0.54}" ry="${ry}"/><ellipse class="${light}" cx="${x - rx * 0.06}" cy="${y}" rx="${rx * 0.4}" ry="${ry}"/>
  <path class="d-reed2" d="M${x - 2} ${y - ry + 2}c0-4-1-6-3.600-7l3-2.400c4 2 5 5 5 9.400z"/>`;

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
    <path class="d-reed" d="M42 68.600h16v6c0 3.400-3.600 5-8 6-4.400-1-8-2.600-8-6z"/><path class="d-wool" d="M43.400 70h13.200v4.600c0 2.600-3 3.900-6.600 4.700-3.600-.8-6.600-2.100-6.600-4.700z"/><path class="d-shirt" d="M48.700 70h2.600v9l-1.300.3-1.300-.3zM43.400 72.600h13.200V75H43.400z"/>`,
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
    <path class="d-rock2" d="M40 50c10-5 34-5 44 1 6 4 8 8 7 13s-6 9-13 9H40z"/><path class="d-shirt2" d="M40 66c18 2 38 1 50-1-1.600 5-6 8-12 8H40z"/><path class="d-wool" d="M53 48.500h2v24.500h-2zM66 47.800h2V73h-2zM79 49.500h2V72.600h-2z"/>
    <ellipse class="d-dark" cx="40" cy="61.500" rx="9.600" ry="12"/><ellipse class="d-shirt" cx="39.600" cy="61.500" rx="8" ry="10.400"/><path class="d-pink" d="M35 56c3-1 5 0 6 2-3 1-5 0-6-2zM39 65c2-2 4-2 6-1-1 2-4 3-6 1z"/>
    <ellipse class="d-shirt" cx="26" cy="72" rx="8" ry="2.800"/><path class="d-pink" d="M22 71.400h6v1.200h-6z"/>`,
  // pod Mantuą: dwór (corte) z portykiem, topole i Pad, z przodu stos dużych dyń
  mantova: `
    ${[7, 17, 27].map((x, i) => poplar(x, 46, 32 - (i % 2) * 4)).join('')}${poplar(93, 46, 30)}
    <path class="d-wall" d="M34 46V24h52v22z"/><path class="d-wall2" d="M77 24h9v22h-9z"/><path class="d-roof" d="M31 24l7-9h44l7 9z"/><path class="d-dark" d="M38 46V36a4.500 4.500 0 019 0v10zM51 46V36a4.500 4.500 0 019 0v10zM64 46V36a4.500 4.500 0 019 0v10z"/>
    <path class="d-leaf" d="M0 45c30-3 70-3 100 0v35H0z"/><path class="d-water" d="M0 48.500c30-3 70 4 100 0v7c-30 4-70-3-100 0z"/><path class="d-water2" d="M8 50.500h14v1.800H8zM76 52h14v1.800H76z"/>
    <path class="d-ground" d="M0 66c30-5 70-5 100 0v14H0z"/>
    ${pumpkin(50, 52, 17, 11, 'd-pumpkin2', 'd-pumpkin', 'd-fire2')}${pumpkin(24, 66, 21, 14, 'd-leaf2', 'd-leaf', 'd-reed2')}${pumpkin(73, 66, 22, 14, 'd-pumpkin2', 'd-pumpkin', 'd-fire2')}`,
};
