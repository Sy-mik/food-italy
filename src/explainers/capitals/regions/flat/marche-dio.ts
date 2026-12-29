// Winiety Marche w stylu dioramy (docs/NAKLEJKI.md, zasada 6). Treść ta sama co VIG w marche.ts: jeden znak miejsca
// i duży produkt z przodu. Spoza tekstów miejsc, jak tam: kościół nad portem i kuter w Ankonie.
import { arch, camp, casa, cypress, flag, oak, peak, plate, sheep, top, wedge, wheel } from './dio-kit';
import { smoke } from './kit';

/** smażona oliwka: środek w (x, y); `cut` pokazuje nadzienie */
const oliva = (x: number, y: number, cut = false) => cut ? `<ellipse class="d-boat" cx="${x}" cy="${y}" rx="6.4" ry="7"/><ellipse class="d-reed2" cx="${x}" cy="${y}" rx="5" ry="5.6"/><ellipse class="d-rosa" cx="${x}" cy="${y}" rx="3.4" ry="4"/><path class="d-rock2" d="M${x - 1.6} ${y - 1.600}h1.400v1.400h-1.400zM${x + 0.4} ${y + 0.600}h1.400v1.400h-1.400z"/>` : `<ellipse class="d-bread2" cx="${x}" cy="${y}" rx="6" ry="7"/><path class="d-boat" d="M${x + 2} ${y - 6.600}c5.500 2.500 5.500 11 0 13.200-1.400.5-3 .5-4 .2 5-3 6-9 4-13.400z"/><path class="d-bread" d="M${x - 3.600} ${y - 3}h2v1.400h-2zM${x - 1} ${y}h2v1.400h-2zM${x - 3.400} ${y + 2}h1.800v1.400h-1.800z"/>`;

export const VIG_DIO: Record<string, string> = {
  // Ankona, stolica: kościół na wzgórzu nad portem, kuter przy nabrzeżu
  ancona: `
    <path class="d-water" d="M0 80V46h100v34z"/><path class="d-leaf" d="M16 60c4-20 20-34 42-36 20 0 34 12 42 24v12z"/><path class="d-leaf2" d="M66 24.500c16 2 27 12 34 23.500v12H76c4-14 0-26-10-35.500z"/>
    <path class="d-marble" d="M38 30V12h34v18z"/><path class="d-marble2" d="M62 12h10v18H62z"/><path class="d-roof" d="M36 12.400l5-5h28l5 5z"/><path class="d-marble" d="M47 8V0h16v8z"/><path class="d-marble2" d="M58 0h5v8h-5z"/><path class="d-copper" d="M46 .4c0-7 3.500-10.400 9-10.400S64-6.600 64 .4z"/><path class="d-copper2" d="M57-9.800c4.500 1 7 4.500 7 10.200h-6c.8-4 .6-7-1-10.200z"/><path class="d-dark" d="${arch(50, 30, 8, 11)}${arch(41, 22, 3, 6)}${arch(65, 22, 3, 6)}"/><path class="d-marble" d="M78 32V10h7v22z"/><path class="d-marble2" d="M82 10h3v22h-3z"/><path class="d-roof" d="M77 10.400L81.500 5l4.500 5.400z"/>
    ${casa(22, 56, 11, 13, 'd-bread', 'd-bread2')}${casa(33, 54, 12, 17, 'd-pink', 'd-pink2')}${casa(46, 55, 11, 13, 'd-wall', 'd-wall2')}${casa(58, 54, 12, 17, 'd-reed', 'd-reed3')}${casa(71, 55, 11, 13, 'd-rosa', 'd-rock')}${casa(83, 55, 13, 16, 'd-wall', 'd-wall2')}
    <path class="d-stone" d="M12 60v-5h88v5z"/><path class="d-stone2" d="M12 59h88v2.600H12z"/><path class="d-water2" d="M4 54h7v1.300H4zM6 70h9v1.300H6zM80 74h10v1.300H80zM70 66h8v1.300h-8zM18 77h8v1.300h-8z"/>
    <g class="a-bob"><path class="d-wood" d="M52 66V46h1.500v20zM36 66l16-18 .8 1L38 66z"/><path class="d-wool" d="M34 67v-9h11v9z"/><path class="d-wall2" d="M42 58h3v9h-3z"/><path class="d-dark" d="M36 60h5v3h-5z"/><path class="d-cobalt" d="M20 65l50-2c-1 6-4 10-8 12H30c-5-2-8-5-10-10z"/><path class="d-lava" d="M58 63.500l12-.5c-1 6-4 10-8 12H50c5-3 8-7 8-11.500z"/><path class="d-shirt" d="M22.600 69.500h45l-1 2H24z"/></g>`,
  // Urbino: pałac książęcy z dwiema smukłymi wieżami i owca, z przodu krąg casciotty z kawałkiem
  urbino: `
    <path class="d-leaf2" d="M0 72V34c30-10 70-10 100 0v38z"/>
    <path class="d-bread2" d="M14 46V16h72v30z"/><path class="d-boat" d="M74 16h12v30H74z"/><path class="d-roof" d="M12 16.400l4-5h68l4 5z"/><path class="d-dark" d="M20 24h3v5h-3zM27 24h3v5h-3zM69 24h3v5h-3zM78 24h3v5h-3zM20 35h3v5h-3zM27 35h3v5h-3zM69 35h3v5h-3zM78 35h3v5h-3z"/>
    <path class="d-wool" d="M43 46V10h14v36z"/><path class="d-dark" d="${arch(46.500, 20, 7, 8)}${arch(46.500, 31, 7, 8)}${arch(46.500, 42, 7, 8)}"/>
    ${[34, 57].map((x) => `<path class="d-bread2" d="M${x} 48V-2h9v50z"/><path class="d-boat" d="M${x + 6} -2h3v50h-3z"/><path class="d-wall" d="M${x - 1} -1.600v-2.400h11v2.400z"/><path class="d-roof" d="M${x} -3.800l4.500-13 4.500 13z"/><path class="d-dark" d="M${x + 3} 6h2.400v4h-2.400zM${x + 3} 20h2.400v4h-2.400z"/>`).join('')}
    <path class="d-leaf" d="M0 74V52c30-8 70-8 100 0v22z"/>${sheep(80, 60, 1)}${sheep(58, 57, 0.75, -1)}${cypress(5, 58, 0.9)}${cypress(95, 56, 0.8)}
    ${top(72)}${wheel(32, 68, 25, 15, 'd-reed', 'd-reed3', 'd-fire3')}<ellipse class="d-bread" cx="32" cy="53" rx="20" ry="5.200"/>${wedge(59, 76, 1.050, 'd-wool', 'd-pasta', 'd-reed')}`,
  // Macerata: łuki Sferisterio, z przodu brytfanna vincisgrassi z odkrojonym kawałkiem
  macerata: `
    <path class="d-leaf" d="M0 74V40h100v34z"/><path class="d-bread2" d="M2 56V14h96v42z"/><path class="d-boat" d="M84 14h14v42H84z"/><path class="d-wall" d="M0 14.400v-4h100v4zM2 38h96v2H2z"/><path class="d-wall" d="M34 56V6h32v50z"/><path class="d-wall2" d="M56 6h10v50H56z"/><path class="d-wall" d="M31 7l19-10L69 7z"/><path class="d-wall2" d="M50-3L69 7H50z"/><path class="d-dark" d="${arch(42, 56, 16, 28)}${[7, 20, 71, 85].map((x) => arch(x, 36, 8, 16)).join('')}${[8, 21, 72, 86].map((x) => arch(x, 56, 6, 11)).join('')}M46 12h8v7h-8z"/>${flag(49.400, -18, 15)}
    ${top(73)}
    <path class="d-cobalt" d="M6 54h62l-4 21H10z"/><path class="d-lava" d="M56 54h12l-4 21H53z"/><path class="d-wool" d="M4 53h66v3.600H4z"/><path class="d-wall2" d="M0 53h5v3H0zM69 53h5v3h-5z"/><path class="d-roe" d="M8 53c2-5 10-8 29-8s27 3 29 8z"/><path class="d-pasta" d="M14 50c4-3 9-2 12 0-3 2-9 2-12 0zM30 48c4-2 9-1 11 1-4 2-8 1-11-1zM46 50c4-3 9-2 12 1-4 1-9 1-12-1zM24 52c3-1.500 6-1 8 .6h-9z"/><path class="d-shirt" d="M20 47.500h3v1.600h-3zM40 51h3v1.600h-3zM54 47.600h3v1.600h-3zM34 51h2.600v1.500H34z"/>
    ${plate(82, 76, 17)}${[0, 1, 2, 3, 4].map((i) => `<path class="${i % 2 ? 'd-shirt' : 'd-pasta'}" d="M69 ${75 - i * 3.200}v-3.200h20v3.200z"/><path class="${i % 2 ? 'd-shirt2' : 'd-bread'}" d="M89 ${75 - i * 3.200}v-3.200l6-4v3.200z"/>`).join('')}<path class="d-roe" d="M69 59l6-4h20l-6 4z"/><path class="d-pasta" d="M76 58c2-2 6-2 9-1.500-2 1.600-6 2-9 1.500z"/>${smoke(37, 40, 3.200)}`,
  // Campofilone: miasteczko na wzgórzu nad morzem, z przodu cienkie maccheroncini z sosem i makaron na ramie
  campofilone: `
    <path class="d-water" d="M0 56V30h100v26z"/><path class="d-water2" d="M66 36h9v1.300h-9zM84 42h9v1.300h-9zM70 47h8v1.300h-8z"/><path class="d-leaf" d="M0 74V30c16-8 36-6 50 6 14 10 30 16 50 16v22z"/><path class="d-leaf2" d="M34 28c6 1 11 4 16 8 14 10 30 16 50 16v22H56c0-18-6-36-22-46z"/>
    ${casa(4, 32, 11, 12, 'd-bread2', 'd-boat')}${casa(16, 30, 11, 14, 'd-wall', 'd-wall2')}${camp(27, 30, 8, 28, 'd-bread2', 'd-boat', 'd-roof', 1.600)}${casa(36, 34, 12, 12, 'd-pink', 'd-pink2')}
    <path class="d-wood" d="M60 24h38v3H60zM62 24h3v50h-3zM93 24h3v50h-3z"/><g class="a-swing"><path class="d-lemon" d="${[67, 73, 79, 85].map((x) => `M${x} 26h4.600v30c-1.500 1.500-3 1.500-4.600 0z`).join('')}"/><path class="d-reed3" d="${[67, 73, 79, 85].map((x) => `M${x + 1.400} 28h.7v28h-.7zM${x + 3} 28h.7v28H${x + 3}z`).join('')}"/></g>
    ${top(74)}${plate(42, 73.500, 41)}
    <path class="d-lemon" d="M12 71c-2-10 6-17 14-19 6-5 24-6 32 0 9 2 16 9 14 19-12 5-48 5-60 0z"/><path class="d-reed3" d="M58 52c9 2 16 9 14 19-6 2.500-17 3.700-29 3.700 16-3 22-13 15-22.700z"/><path class="d-fire3" d="M15 67c4-7 12-11 20-11l-.3 1.200c-7 .3-14 4-18.700 10.300zM18 71c5-6 11-9 18-9l-.2 1.200C30 63.500 24 66 19.500 71.600zM48 62c7 1 13 4 17 9l-1.200.5C60 67 54 64 48 63.200zM50 57c7 1 14 5 18 11l-1 .5c-4-5.500-10-9.400-17.200-10.300z"/>
    <path class="d-shirt" d="M24 54c4-7 11-9 18-9s14 2 17 8c-2 5-8 6-12 5-4 3-9 2-11-.5-5 1.500-10-.5-12-3.500z"/><path class="d-shirt2" d="M50 46c4 1 7 3 9 7-2 5-8 6-12 5 5-3 6-8 3-12z"/><path class="d-rosa" d="M32 50h3v2h-3zM40 48h3v2h-3zM38 53h3v2h-3zM48 52h2.600v2H48z"/><path class="d-leaf" d="M41 45c-2-4 0-7 3-8 2 3 0 7-3 8zM43 45.500c1-4 4-5 7-4-1 3-4 5-7 4z"/>`,
  // Ascoli Piceno: plac z arkadami i wieżą, z przodu rożek smażonych oliwek i frustingo
  ascoli: `
    <path class="d-ground" d="M0 74V50h100v24z"/><path class="d-wall" d="M2 56V26h60v30z"/><path class="d-wall2" d="M52 26h10v30H52z"/><path class="d-stone" d="${[2, 9, 16, 23, 30, 37, 44].map((x) => `M${x} 26.400v-4h4v4z`).join('')}"/><path class="d-dark" d="${[6, 18, 30, 42].map((x) => arch(x, 56, 9, 16) + `M${x + 3} 36v-5h3v5z`).join('')}"/>
    <path class="d-wall" d="M60 58V20h38v38z"/><path class="d-wall2" d="M86 20h12v38H86z"/><path class="d-wall" d="M58 20.400v-3h42v3z"/><path class="d-wall" d="M70 18V-2h16v20z"/><path class="d-wall2" d="M80-2h6v20h-6z"/><path class="d-stone" d="M69-1.600v-4h3.600v2h3v-2H80v2h3v-2h4v4z"/><path class="d-wool" d="M74 4h7v7h-7z"/><path class="d-dark" d="M77 5.400h1v4h-1zM66 28h4v7h-4zM88 28h4v7h-4z${arch(74, 58, 11, 20)}"/>${flag(77, -18, 13)}
    ${top(72)}
    ${oliva(33, 44)}${oliva(45, 41)}${oliva(27, 53)}${oliva(39, 52)}${oliva(51, 51)}
    <path class="d-reed" d="M16 56l46-4-14 25H32z"/><path class="d-reed3" d="M50 53l12-1-14 25h-7z"/><path class="d-wool" d="M18 59.500l42-3.700-1.500 2.800-38.600 3.600zM24 66l30.500-3-1.600 2.900-27.300 2.700z"/>
    ${oliva(8, 72)}${oliva(65, 72, true)}
    <path class="d-boat" d="M76 76V62l16-4 6 5v13z"/><path class="d-wood" d="M92 58l6 5v13h-6z"/><path class="d-rock2" d="M76 62l16-4 6 5-17 2z"/><path class="d-bread" d="M79 67h2.400v2H79zM85 65.500h2.400v2H85zM82 71h2.400v2H82zM88 70.500h2.400v2H88z"/><path class="d-wool" d="M84 60.600h3v1.300h-3zM90 61.600h3v1.300h-3z"/>`,
  // Visso: kamienne miasteczko pod górami, z przodu ciauscolo i kromka z pastą
  visso: `
    ${peak(-20, 48, 76, 48, false)}${peak(40, 48, 76, 54, true)}<path class="d-leaf2" d="M0 74V44c30-8 70-8 100 0v30z"/>
    ${casa(8, 52, 13, 14, 'd-stone', 'd-stone2')}${casa(22, 50, 13, 18, 'd-wall', 'd-wall2')}${camp(36, 50, 10, 30, 'd-stone', 'd-stone2', 'd-roof', 1.200)}${casa(48, 51, 14, 15, 'd-stone', 'd-stone2')}${casa(64, 52, 13, 13, 'd-bread', 'd-bread2')}${oak(88, 54, 0.8)}
    <path class="d-stone2" d="M0 56v-4h100v4z"/><path class="d-reed2" d="M0 74V56h100v18z"/>
    ${top(71)}
    <g class="a-bob"><path class="d-rosa" d="M6 62c0-7 4-10 10-10h32c7 0 11 4 11 10s-4 10-11 10H16C10 72 6 69 6 62z"/><path class="d-rock" d="M42 52h6c7 0 11 4 11 10s-4 10-11 10H30c12-2 18-10 12-20z"/><path class="d-wall" d="M16 51.600h1.600v20.800H16zM27 51.600h1.600v20.800H27zM38 51.600h1.600v20.800H38z"/><path class="d-wall" d="M6 61l-5-3 .8 4L1 66l5-3z"/><path class="d-pink" d="M12 57c1-2 3-3 5-3h18v1.600H18c-2 0-3.500 1-4.600 2.400z"/></g>
    <ellipse class="d-rock2" cx="58" cy="62" rx="6.500" ry="10"/><ellipse class="d-pink2" cx="58.600" cy="62" rx="5.200" ry="8.600"/><path class="d-wool" d="M56.500 57h2v1.500h-2zM60 61h2v1.500h-2zM57 65h2v1.500h-2z"/>
    <path class="d-boat" d="M66 72c-2-8 4-14 15-14s18 6 16 14c-1 5-30 5-31 0z"/><path class="d-bread" d="M69 71c-2-7 3-11 12-11s15 4 13 11c-1 3.500-24 3.500-25 0z"/><path class="d-pink2" d="M71 69c0-5 4-7.500 10-7.500s12 3 11 8c-4 1-6-1-9 1s-9 2-12-1.500z"/><path class="d-pig" d="M75 66c2-2 5-2.600 8-2.400l-.4 1.600c-2.600 0-5 .4-6.600 2z"/>
    <path class="d-tin" d="M62 78l20-3.600c3-.4 4 1 2 2.600L63 80z"/>`,
};
