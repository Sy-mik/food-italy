// Wspólne części winiet dioramy (docs/NAKLEJKI.md, zasada 6): bez konturów, kolory d-* z flat.css, cień po wschodniej stronie.
// Klasa a-* stoi zawsze na elemencie bez atrybutu transform (animacja by go nadpisała).
const T = (x: number, y: number, s = 1, f = 1) => `transform="translate(${x} ${y}) scale(${s * f} ${s})"`;
const dl = (x: number) => ` style="animation-delay:${(-x / 25).toFixed(1)}s"`;

/** łuk szerokości `w` od `x`, podstawa na `y` */
export const arch = (x: number, y: number, w: number, h: number) => `M${x} ${y}v${w / 2 - h}a${w / 2} ${w / 2} 0 01${w} 0v${h - w / 2}z`;
/** dom z dachem: podstawa na `y` */
export const casa = (x: number, y: number, w: number, h: number, c = 'd-wall', c2 = 'd-wall2', roof = 'd-roof') => `<path class="${c}" d="M${x} ${y}v${-h}h${w}v${h}z"/><path class="${c2}" d="M${x + w * 0.72} ${y}v${-h}h${w * 0.28}v${h}z"/><path class="${roof}" d="M${x - 1} ${y - h + 0.4}l2-4h${w - 2}l2 4z"/><path class="d-dark" d="M${x + w * 0.3} ${y - h + 3.4}h2.6v3.6h-2.6z${h > 16 ? `M${x + w * 0.3} ${y - h + 10.4}h2.6v3.6h-2.6z` : ''}"/>`;
/** dzwonnica z hełmem: podstawa na `y` */
export const camp = (x: number, y: number, w: number, h: number, c = 'd-wall', c2 = 'd-wall2', roof = 'd-roof', k = 1.3) => `<path class="${c}" d="M${x} ${y}v${-h}h${w}v${h}z"/><path class="${c2}" d="M${x + w * 0.66} ${y}v${-h}h${w * 0.34}v${h}z"/><path class="${roof}" d="M${x - 1} ${y - h + 0.4}L${x + w / 2} ${y - h - w * k}L${x + w + 1} ${y - h + 0.4}z"/><path class="d-dark" d="${arch(x + w * 0.28, y - h + w * 1.1, w * 0.4, w * 0.8)}"/>`;
/** szczyt: podstawa od `x` na `y`, ze śniegiem albo bez; zbocza ucięte na brzegach pola (0 i 100) */
export const peak = (x: number, y: number, w: number, h: number, snow = true, c = 'd-ash', c2 = 'd-ash2') => {
  const px = x + w / 2, k = (2 * h) / w, l = Math.max(0, x), r = Math.min(100, x + w), n = (a: number) => +a.toFixed(1), at = (a: number) => n(y - h + Math.abs(a - px) * k);
  return `<path class="${c}" d="M${l} ${y}V${at(l)}L${px} ${y - h}L${r} ${at(r)}V${y}z"/><path class="${c2}" d="M${px} ${y - h}L${r} ${at(r)}V${y}H${n(px + w * 0.08)}l${n(w * 0.08)} ${n(-h * 0.4)}-${n(w * 0.1)}-${n(h * 0.2)}z"/>${snow ? `<path class="d-wool" d="M${px} ${y - h}l${n(w * 0.16)} ${n(h * 0.32)}-${n(w * 0.07)}-${n(h * 0.05)}-${n(w * 0.07)} ${n(h * 0.1)}-${n(w * 0.08)}-${n(h * 0.1)}-${n(w * 0.1)} ${n(h * 0.05)}z"/>` : ''}`;
};
/** świerk: podstawa w (x, y), ok. 36 wysokości */
export const fir = (x: number, y: number, s = 1) => `<g ${T(x, y, s)}><g class="a-sway"${dl(x)}><path class="d-wood" d="M-1.5 0v-7h3v7z"/><path class="d-leaf" d="M0-36l6 10H3l6.500 10H5L11-5H-11L-5-16h-4.500L-3-26H-6z"/><path class="d-leaf2" d="M0-36l6 10H3l6.500 10H5L11-5H1C4-16 3-26 0-36z"/></g></g>`;
/** cyprys: podstawa w (x, y), ok. 34 wysokości */
export const cypress = (x: number, y: number, s = 1) => `<g ${T(x, y, s)}><g class="a-sway"${dl(x)}><path class="d-wood" d="M-1 0v-4h2v4z"/><path class="d-leaf" d="M0-34c4 6 5.500 15 5 24-.3 5-2 7-5 7s-4.700-2-5-7c-.5-9 1-18 5-24z"/><path class="d-leaf2" d="M0-34c4 6 5.500 15 5 24-.3 5-2 7-5 7 3-9 3-22 0-31z"/></g></g>`;
/** drzewo liściaste: podstawa w (x, y), ok. 32 wysokości */
export const oak = (x: number, y: number, s = 1) => `<g ${T(x, y, s)}><g class="a-sway"${dl(x)}><path class="d-wood" d="M-2 0c.8-5 .6-9 0-14h4c-.6 5-.6 9 .4 14z"/><path class="d-leaf" d="M-12-14c-4-4-2-9 2-10 0-6 7-10 12-7 6-1 9 4 8 8 4 2 4 8 0 10-7 3-16 3-22-1z"/><path class="d-leaf2" d="M4-31c5-.4 7 4 6 8 4 2 4 8 0 10-4 2-9 2.400-13 2 9-4 11-12 7-20z"/></g></g>`;
/** krowa: racice na `y`, ok. 24 × 15; f = -1 patrzy w prawo; `horn`: długie rogi */
export const cow = (x: number, y: number, s = 1, f = 1, spot = 'd-boat', c = 'd-wool', horn = false) => `<g ${T(x, y, s, f)}><path class="d-wall2" d="M-9-6h3v6h-3zM3-6h3v6H3z"/><path class="${c}" d="M-11-15H5c3 0 4 2 4 4v4c0 1-1 2-2 2H-9c-2 0-3-1-3-3v-4c0-2 0-3 1-3zM8-13l2 1v8H8.800z"/><path class="${spot}" d="M-6-15h7c1 4-1 6-4 6s-4-3-3-6zM5-9c2-1 3 0 4 1v2c-2 1-4-1-4-3z"/><g class="a-graze"${dl(x)}>${horn ? '<path class="d-dark" d="M-12-13c-2-5-6-6-8-9 0 5 2 9 6 11zM-11-13c0-5 1-7 4-10 0 5-1 8-2 11z"/>' : ''}<path class="${c}" d="M-10-14c-4-1-8 0-9 3l-1 4c0 2 2 3 4 2l6-3z"/><path class="d-pink2" d="M-20-8l4 1c0 2-1 3-2.600 2.400S-20.600-6-20-8z"/><path class="d-dark" d="M-16.400-10.600h1.400v1.400h-1.400z"/></g></g>`;
/** owca: racice na `y`, ok. 20 × 14 */
export const sheep = (x: number, y: number, s = 1, f = 1) => `<g ${T(x, y, s, f)}><path class="d-dark" d="M-5-4h1.600v4H-5zM3-4h1.600v4H3z"/><path class="d-wool" d="M-8-8c-1-4 3-7 6-5 2-2 6-2 7 0 4-1 5 3 3 5 1 3-2 5-4 4H-5c-3 1-5-2-3-4z"/><path class="d-wall2" d="M-8.400-6c5 2 12 1.600 16.700-1 .3 2.600-2 4-4.300 3H-5c-1.700.6-3.200-.4-3.400-2z"/><g class="a-graze"${dl(x)}><path class="d-dark" d="M-6-11c-3-1.400-6 0-7 3-.4 2 1 3 3 2.400L-5-7.600z"/></g></g>`;
/** krąg sera: środek dolnej elipsy w (x, y), promień `rx`, wysokość `h` */
export const wheel = (x: number, y: number, rx: number, h: number, rind = 'd-reed', rind2 = 'd-reed3', top = 'd-bread') => { const ry = rx * 0.28;
  return `<path class="${rind}" d="M${x - rx} ${y - h}v${h}a${rx} ${ry} 0 00${2 * rx} 0v${-h}z"/><path class="${rind2}" d="M${x + rx * 0.4} ${y + ry * 0.917}A${rx} ${ry} 0 00${x + rx} ${y}v${-h}h${-rx * 0.6}z"/><ellipse class="${top}" cx="${x}" cy="${y - h}" rx="${rx}" ry="${ry}"/>`; };
/** kawałek sera z ostrym końcem po lewej, dolny lewy róg w (x, y), 34 × 19 */
export const wedge = (x: number, y: number, s = 1, paste = 'd-fire3', paste2 = 'd-bread', rind = 'd-reed3') => `<g ${T(x, y, s)}><path class="${paste}" d="M0-12l25-7 9 7z"/><path class="${paste2}" d="M0-12h34V0H0z"/><path class="${rind}" d="M30.500-12H34V0h-3.500zM25-19l9 7h-3.500l-7.500-6.400z"/><path class="${rind}" d="M8-7h3v1.600H8zM17-4.600h3.400V-3H17zM22-9h2.400v1.500H22z"/></g>`;
/** talerz: środek w (x, y) */
export const plate = (x: number, y: number, rx: number, c = 'd-wool', c2 = 'd-wall2') => `<ellipse class="${c2}" cx="${x}" cy="${y + 1.6}" rx="${rx}" ry="${rx * 0.16}"/><ellipse class="${c}" cx="${x}" cy="${y}" rx="${rx}" ry="${rx * 0.16}"/>`;
/** blat na całą szerokość od `y` w dół */
export const top = (y = 72) => `<path class="d-wood" d="M0 80V${y}h100v${80 - y}z"/><path class="d-boat" d="M0 ${y}h100v2H0z"/>`;
/** szynka z racicą zawieszona w (x, y), ok. 26 × 42 */
export const ham = (x: number, y: number, s = 1) => `<g ${T(x, y, s)}><path class="d-wall" d="M-.7-5h1.400v7h-1.400z"/><path class="d-dark" d="M-2.600 4l.6-5h4l.6 5z"/><path class="d-boat" d="M-2.400 4h4.800l1 7c6 3 10 9 10 16 0 8-6 13-13.400 13S-13.400 35-13.400 27c0-7 4-13 10-16z"/><path class="d-rock2" d="M2.400 4l1 7c6 3 10 9 10 16 0 8-6 13-13.400 13C9 34 9 18 1 10l.4-6z"/><path class="d-pig" d="M-4 11.400c-5.500 3-9.400 8.600-9.400 15.600 0 5.600 3 9.800 7.400 11.700-2-8-2-19 2-27.300z"/></g>`;
/** chorągiewka: czubek drzewca w (x, y) */
export const flag = (x: number, y: number, h = 14, c = 'd-shirt') => `<path class="d-wood" d="M${x} ${y}h1.200v${h}H${x}z"/><g class="a-flag"><path class="${c}" d="M${x + 1.2} ${y}h11l-3 3.600 3 3.600h-11z"/></g>`;
/** ogień: podstawa w (x, y), ok. 20 × 18 */
export const flame = (x: number, y: number, s = 1) => `<g ${T(x, y, s)}><g class="a-flame"><path class="d-fire" d="M-10 0c-2-6 2-9 3-13 3 2 3 4 3 6 2-3 2-7 3-11 5 4 6 8 6 11 1-1 2-3 2-5 4 4 4 8 3 12z"/><path class="d-fire2" d="M-5 0c-1-4 2-6 4-10 3 3 6 6 5 10z"/></g></g>`;
/** żaglówka: linia wody w (x, y), ok. 22 × 26 */
export const sail = (x: number, y: number, s = 1, f = 1) => `<g ${T(x, y, s, f)}><g class="a-bob"${dl(x)}><path class="d-wool" d="M-1-24V-2h-10z"/><path class="d-wall2" d="M1-20c5 5 8 11 9 18H1z"/><path class="d-wood" d="M-1-26h1.500V0H-1z"/><path class="d-shirt" d="M-11-1h23l-4 5H-8z"/></g></g>`;
