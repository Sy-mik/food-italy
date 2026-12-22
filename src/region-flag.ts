// Flagi regionów przy nazwie regionu (B-247): panel regionu i dania, panel planszy, minimapa, duża karta miejsca. Uproszczony
// rysunek 30 × 20, nie urzędowy wzór. Nowy region: wpis w FLAGS według źródła. Regiony bez wpisu nie pokazują nic.
import './region-flag.css';

const LEG = 'M15 10.4L13.9 5.2 9.9 8.6 8.3 7.6';
const legs = (stroke: string, w: number) => [0, 120, 240].map((a) => `<path d="${LEG}" transform="rotate(${a} 15 10.4)" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
const FLAGS: Record<string, string> = {
  // Lombardia: biała rosa camuna na zieleni #00a040, lekko obrócona. Źródło: legge regionale 1/2019
  // (it.wikipedia.org/wiki/Simboli_della_Lombardia)
  '03': `<path fill="#00a040" d="M0 0h30v20H0z"/><path fill="#fff" transform="translate(15 10) rotate(22.92) scale(.0333)" d="M-45.53-101.23a73.5 73.5 0 1 1 91.06 0 39.45 39.45 0 1 0 55.7 55.7 73.5 73.5 0 1 1 0 91.06 39.45 39.45 0 1 0-55.7 55.7 73.5 73.5 0 1 1-91.06 0 39.45 39.45 0 1 0-55.7-55.7 73.5 73.5 0 1 1 0-91.06 39.45 39.45 0 1 0 55.7-55.7Z"/>`,
  // Wenecja Euganejska: „rosso pompeiano”, w środku lew św. Marka na tle morza, równiny i gór, siedem płomieni na wolnym brzegu.
  // Źródło: legge regionale 20 maggio 1975 n. 56 (edizionieuropee.it/law/html/186/ve1_01_002.html); księga i strona płomieni
  // za en.wikipedia.org/wiki/Flag_of_Veneto, herby prowincji na płomieniach pominięte
  '05': `<path fill="#9c2f24" d="M0 0h23${'l7 1.430-7 1.427'.repeat(7)}H0z"/><path fill="#e0ad4a" d="M3.500 2.500h15v15h-15z"/><path fill="#a9d3df" d="M4.200 3.200h13.600v13.600H4.200z"/><path fill="#8a9a8e" d="M4.200 11l3-4.500 2.300 3 3-5 5.300 6.500z"/><path fill="#6d9a4b" d="M4.200 10.500h13.600v3H4.200z"/><path fill="#2f7f9e" d="M4.200 13.400h13.600v3.400H4.200z"/>
    <path fill="#fbf6ea" stroke="#7a4a12" stroke-width=".3" d="M9 9.500c0-3.500 3-5.300 7.300-5.300-.8 1-1.300 1.300-2 1.500l1.600.4c-1.400 2-3.400 3.400-6.900 3.400z"/><path fill="#d9942c" stroke="#7a4a12" stroke-width=".35" stroke-linejoin="round" d="M8 9h7.200c1.300.3 1.500 1.700 1.300 3l.4 2.500h-1.700l-.6-2.300h-3.800l-.3 2.300H8.800L8.500 12l-2.300.8v-1.300z"/><circle cx="7.700" cy="8" r="2.300" fill="#d9942c" stroke="#7a4a12" stroke-width=".35"/><path fill="#fbf6ea" stroke="#7a4a12" stroke-width=".3" d="M4.700 11.700h2.800v2.300H4.700z"/>`,
  // Sycylia: pole dzielone po przekątnej, czerwień i żółć, triskelion z głową Gorgony i kłosami. Źródło: legge regionale 4 gennaio
  // 2000 n. 1 (it.wikipedia.org/wiki/Bandiera_della_Sicilia)
  '19': `<path fill="#fcdd09" d="M0 0h30v20H0z"/><path fill="#da2a1c" d="M0 0h30v20z"/>${legs('#2a1c12', 2.9)}${legs('#f7c9a4', 1.9)}
    ${[60, 180, 300].map((a) => `<path d="M15 7.6V4.4" transform="rotate(${a} 15 10.4)" stroke="#b07d1c" stroke-width="1.3" stroke-linecap="round"/>`).join('')}<circle cx="15" cy="10.4" r="2.5" fill="#d9a02c" stroke="#2a1c12" stroke-width=".5"/><circle cx="15" cy="10.8" r="1.4" fill="#f7c9a4"/>`,
};
/** Flaga regionu (kod ISTAT) obok jego nazwy, więc ukryta dla czytnika ekranu; '' gdy regionu jeszcze nie ma. */
export const regionFlag = (code: string | undefined) => (code && FLAGS[code] ? `<svg class="region-flag" viewBox="0 0 30 20" aria-hidden="true">${FLAGS[code]}</svg>` : '');
