// Winiety Lacjum w stylu dioramy (docs/NAKLEJKI.md, zasada 6): bez konturów, szczegół z plam koloru, cień po wschodniej
// stronie; kolory d-* z flat.css. Treść ta sama co VIG w lazio.ts; miejsca bez rysunku tutaj zostają przy VIG.
/** łuk: pole szerokości 5,4 od `x`, podstawa na `y` */
const arch = (x: number, y: number, h = 8) => `M${x} ${y}v${2.7 - h}a2.7 2.7 0 015.4 0v${h - 2.7}z`;

export const VIG_DIO: Record<string, string> = {
  // Rzym: Koloseum z trzema rzędami łuków i wyrwą schodzącą w prawo, za nim kopuła św. Piotra, z przodu pinia
  roma: `
    <path class="d-ground" d="M0 80v-6c24-5 76-5 100 0v6z"/>
    <path class="d-wall" d="M63 74V45h30v29z"/><path class="d-wall2" d="M85 45h8v29h-8z"/><path class="d-wall" d="M61 47v-3.4h34V47z"/>
    <path class="d-water" d="M65 43.6C65 28 71 21 78 21s13 7 13 22.6z"/><path class="d-stone2" d="M82 21.8c5.6 2.2 9 9 9 21.8h-6.4c0-10-.6-16-2.6-21.8z"/>
    <path class="d-water2" d="M71 43.6c0-10 1.4-16 4.4-20.4l1.4.4c-2 5-2.8 11-2.8 20z"/>
    <path class="d-wall" d="M75.4 22v-6h5.2v6z"/><path class="d-water" d="M74.8 16.4a3.2 3.6 0 016.4 0z"/><path class="d-reed" d="M77.3 13V6h1.4v7zM75.6 8.2h4.8v1.4h-4.8z"/>
    <path class="d-bread2" d="M38 30c12-2 22 1 27 7v36H38z"/>
    <path class="d-bread" d="M3 73V24c12-5 28-6 39-4v8l5 1.4V37l6 1.6v8l12 2.4v24c-20 5-44 5-62 0z"/>
    <path class="d-bread2" d="M58 47.6l7 1.4v24l-7 1.4zM48 37.2l5 1.4v8l-5-1zM38 19.6l4 .4v8h-4z"/>
    <path class="d-pasta" d="M3 24c12-5 28-6 39-4v2.6c-11-2-27-1-39 4zM3 41.4c14-4 32-4.6 50-1.6v2.2c-18-3-36-2.4-50 1.6zM3 57.4c18-4 42-4.2 62-1v2.2c-20-3.2-44-3-62 1z"/>
    <path class="d-dark" d="${[7, 16.4, 25.8].map((x, i) => arch(x, 38.4 - i * 0.6)).join('')}${[7, 16.4, 25.8, 35.2, 44.6].map((x, i) => arch(x, 54.4 - [0, 0.6, 0.8, 0.8, 0.4][i])).join('')}${[7, 16.4, 25.8, 35.2, 44.6, 54].map((x, i) => arch(x, 72.6 + [0, 0.8, 1.2, 1.2, 0.8, 0][i], 10)).join('')}"/>
    <path class="d-wood" d="M86.6 78l1-19h2.4l1 19z"/><path class="d-leaf" d="M76 60c0-5 5-6 7-6 2-4 9-4 11 0 3 0 6 2 6 6-6 3-18 3-24 0z"/><path class="d-leaf2" d="M90 51.4c2 .4 3.4 1.4 4 2.6 3 0 6 2 6 6-3 1.5-7 2.2-11 2.3 3-3 3-7 1-10.9z"/>`,
};
