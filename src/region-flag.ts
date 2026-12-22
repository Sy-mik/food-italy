// Flagi regionów przy nazwie regionu (B-247): panel regionu i dania, panel planszy, minimapa, duża karta miejsca. Uproszczony
// rysunek 30 × 20, nie urzędowy wzór. Nowy region: wpis w FLAGS według źródła. Regiony bez wpisu nie pokazują nic.
import './region-flag.css';

const LEG = 'M15 10.4L13.9 5.2 9.9 8.6 8.3 7.6';
const legs = (stroke: string, w: number) => [0, 120, 240].map((a) => `<path d="${LEG}" transform="rotate(${a} 15 10.4)" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
const FLAGS: Record<string, string> = {
  // Lombardia: biała rosa camuna na zieleni #00a040, lekko obrócona. Źródło: legge regionale 1/2019
  // (it.wikipedia.org/wiki/Simboli_della_Lombardia)
  '03': `<path fill="#00a040" d="M0 0h30v20H0z"/><path fill="#fff" transform="translate(15 10) rotate(22.92) scale(.0333)" d="M-45.53-101.23a73.5 73.5 0 1 1 91.06 0 39.45 39.45 0 1 0 55.7 55.7 73.5 73.5 0 1 1 0 91.06 39.45 39.45 0 1 0-55.7 55.7 73.5 73.5 0 1 1-91.06 0 39.45 39.45 0 1 0-55.7-55.7 73.5 73.5 0 1 1 0-91.06 39.45 39.45 0 1 0 55.7-55.7Z"/>`,
  // Sycylia: pole dzielone po przekątnej, czerwień i żółć, triskelion z głową Gorgony i kłosami. Źródło: legge regionale 4 gennaio
  // 2000 n. 1 (it.wikipedia.org/wiki/Bandiera_della_Sicilia)
  '19': `<path fill="#fcdd09" d="M0 0h30v20H0z"/><path fill="#da2a1c" d="M0 0h30v20z"/>${legs('#2a1c12', 2.9)}${legs('#f7c9a4', 1.9)}
    ${[60, 180, 300].map((a) => `<path d="M15 7.6V4.4" transform="rotate(${a} 15 10.4)" stroke="#b07d1c" stroke-width="1.3" stroke-linecap="round"/>`).join('')}<circle cx="15" cy="10.4" r="2.5" fill="#d9a02c" stroke="#2a1c12" stroke-width=".5"/><circle cx="15" cy="10.8" r="1.4" fill="#f7c9a4"/>`,
};
/** Flaga regionu (kod ISTAT) obok jego nazwy, więc ukryta dla czytnika ekranu; '' gdy regionu jeszcze nie ma. */
export const regionFlag = (code: string | undefined) => (code && FLAGS[code] ? `<svg class="region-flag" viewBox="0 0 30 20" aria-hidden="true">${FLAGS[code]}</svg>` : '');
