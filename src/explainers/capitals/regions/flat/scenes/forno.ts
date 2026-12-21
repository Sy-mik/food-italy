// Scena dużej karty dla miejsca Forno (regions/flat, tag forno w cities/catanzaro.ts): piekarnia na placu w Catanzaro
// w zimowy wieczór przed Bożym Narodzeniem, z widokiem na północ, na Silę, B-036 (14 grudnia 2026). Ten sam papierowy
// styl co sceny Sardynii (../art.ts, ./cabras.ts, ./gavoi.ts), ./osteria.ts i ./salumeria.ts: pole 320 × 200, warstwy
// papieru z cieniem (fm-lay), przedmioty z cieniem (fm-obj), kolory klasami c-* z flat.css tam, gdzie paleta je ma.
// Wprost wpisane są kolory, których w palecie nie ma: pasy wieczornego nieba, księżyc, góry Sili i sosny w zmroku,
// fasady i dachy w zmroku, światło w oknach i drzwiach (LIT), poświata na bruku, rodzynki, oliwa, a także drobne kreski
// (spirale ciasta, pasy markizy, ramki) i cienie.
// Ruch wyłącznie klasami a-* (bez animacji budowania, scena stoi gotowa): migają gwiazdy i żarówki na sznurze
// (a-twinkle), gwiazda z lampek i ogień w piecu pulsują (a-glow), żar się tli (a-ember), z komina idzie dym (a-smoke),
// piekarz wsuwa łopatę do pieca i dziecko pokazuje gwiazdę (a-graze). Ruchome elementy stoją poza filtrami cienia;
// a-* nigdy na elemencie z własnym transform, zawsze w grupie z przesunięciem.
// Treść z tagu forno i opisu dania: piekarnia z pittą ’mpigliatą na ladzie, płaskim okrągłym ciastem z ciasta z pszenicy
// durum, oliwy, orzechów włoskich i rodzynek (składniki z tekstu tagu: miski orzechów i rodzynek, butelka oliwy, worek
// mąki obok pitty); na wierzchu różyczki z cienkich pasków ciasta zwiniętych wokół orzechów i rodzynek (opis
// dania w data/regions/18-calabria.json: „rose-shaped”; tekst tagu mówi tylko „płaskie, okrągłe”, więc rysunek łączy
// oba: płaski krąg z różyczkami na wierzchu); ciasto znane w całej Sili, na północ od miasta (tło: góry Sili z sosnami
// na północy); robiona na wesela i typowe ciasto bożonarodzeniowe (fakt „When”: wieczór przed świętami, sznur lampek
// i gwiazda nad placem); wspomina o niej akt notarialny z San Giovanni in Fiore z 1728 r. (fakt „On paper”: oprawiony
// stary dokument z pieczęcią w drzwiach piekarni, umowny; znacznik stoi obok na ścianie, żeby go nie zasłaniał). Tło z opisu planszy Catanzaro:
// miasto na grzbiecie, katedra
// z szarą kopułą i dzwonnica. Umowne: widok z placu na północ, wygląd piekarni (markiza w pasy jak na planszy
// Catanzaro), piec opalany drewnem, piekarz, kobieta z dzieckiem, księżyc, dekoracje świąteczne, oprawiony dokument,
// stół przed piekarnią zamiast lady z tekstu tagu (pitta ma być duża i z przodu) i ułożenie składników na nim.

/** Ciepłe światło w oknach i drzwiach; w palecie c-* nie ma takiego koloru (c-flame jest mocniejszy, do ognia). */
const LIT = '#f3c77a';

/** Różyczka z paska ciasta widziana z góry pod kątem: spirala na krążku, środek w (0, 0), promień r. */
function rose(x: number, y: number, r: number) {
  const pts: string[] = [];
  for (let i = 0; i <= 28; i++) { const a = (i / 28) * 4 * Math.PI, k = (r * 0.9 * i) / 28; pts.push(`${(x + k * Math.cos(a)).toFixed(1)} ${(y + k * 0.5 * Math.sin(a)).toFixed(1)}`); }
  return `<ellipse fill="#e2a85a" cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.55}"/><path d="M${pts.join('L')}" stroke="#a8622a" stroke-width=".55" fill="none"/>`;
}
/** Pitta ’mpigliata: płaski okrągły placek widziany z góry pod kątem, środek wierzchu w (x, y), promień r;
 *  różyczki w dwóch kręgach, między nimi orzechy i rodzynki. */
function pitta(x: number, y: number, r: number) {
  const ring = (n: number, k: number, s: number, ph: number) => Array.from({ length: n }, (_, i) => { const a = ph + (i / n) * 2 * Math.PI; return rose(x + k * r * Math.cos(a), y + k * r * 0.36 * Math.sin(a), r * s); }).join('');
  const nuts = Array.from({ length: 7 }, (_, i) => { const a = 0.4 + (i / 7) * 2 * Math.PI; return `<ellipse class="c-wood" cx="${(x + 0.5 * r * Math.cos(a)).toFixed(1)}" cy="${(y + 0.18 * r * Math.sin(a)).toFixed(1)}" rx="${(r * 0.07).toFixed(2)}" ry="${(r * 0.05).toFixed(2)}"/>`; }).join('');
  const raisins = Array.from({ length: 9 }, (_, i) => { const a = 0.9 + (i / 9) * 2 * Math.PI; return `<circle fill="#4a2234" cx="${(x + 0.84 * r * Math.cos(a)).toFixed(1)}" cy="${(y + 0.3 * r * Math.sin(a)).toFixed(1)}" r="${(r * 0.04).toFixed(2)}"/>`; }).join('');
  return `<ellipse fill="#b8743a" cx="${x}" cy="${y + r * 0.1}" rx="${r}" ry="${r * 0.38}"/><ellipse class="c-bread" cx="${x}" cy="${y}" rx="${r * 0.98}" ry="${r * 0.36}"/>
    ${ring(10, 0.7, 0.17, 0.2)}${ring(5, 0.32, 0.18, 0.9)}${rose(x, y, r * 0.17)}${nuts}${raisins}
    <path d="M${x - r * 0.6} ${y - r * 0.2}c${r * 0.3}-${r * 0.08} ${r * 0.6}-${r * 0.1} ${r * 0.9}-${r * 0.08}" stroke="#fff3cf" stroke-width=".7" fill="none" opacity=".5"/>`;
}

export function sceneForno(u: string): string {
  const L = `filter="url(#fm-lay-${u})"`, O = `filter="url(#fm-obj-${u})"`, S = `filter="url(#fm-sky-${u})"`;
  const star = (x: number, y: number, i: number) => `<path class="a-twinkle" style="animation-delay:${-i * 0.7}s" fill="#f6ead2" d="M${x} ${y - 2.2}l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6z"/>`;
  const pine = (x: number, y: number, s: number) => `<path fill="#23303a" d="M${x} ${y - 14 * s}l${4 * s} ${8 * s}h${-1.6 * s}l${3 * s} ${6 * s}h${-10.8 * s}l${3 * s}-${6 * s}h${-1.6 * s}z"/>`;
  const puff = (d: number) => `<circle class="a-smoke" style="animation-delay:${d}s" cx="31" cy="36" r="3" fill="#a9a3b4"/>`;
  // dom w zmroku: fasada, dach, okna, część z nich świeci
  const house = (x: number, w: number, top: number, fill: string, lit: number[]) => {
    const cols = Math.max(1, Math.floor(w / 11)), step = w / cols;
    const wins = Array.from({ length: cols }, (_, i) => {
      const cx = x + step * (i + 0.5);
      return [top + 7, top + 18].filter((y) => y < 106).map((y, r) => `<path fill="${lit.includes(i * 2 + r) ? LIT : '#3b3a52'}" d="M${cx - 1.8} ${y}h3.6v5h-3.6z"/>`).join('');
    }).join('');
    return `<path fill="${fill}" d="M${x} 114V${top}h${w}V114z"/><path fill="#8e4a36" d="M${x - 1} ${top + 1}l1.4-3h${w - 0.8}l1.4 3z"/>${wins}`;
  };
  // sznur lampek: krzywa Béziera od markizy do prawego brzegu; żarówki wiszą na tej samej krzywej
  const P0 = [164, 82], P1 = [242, 112], P2 = [324, 76];
  const at = (t: number) => [0, 1].map((k) => (1 - t) ** 2 * P0[k] + 2 * t * (1 - t) * P1[k] + t * t * P2[k]);
  const bulbs = Array.from({ length: 13 }, (_, i) => {
    const [x, y] = at((i + 0.5) / 13);
    return `<path d="M${x.toFixed(1)} ${y.toFixed(1)}v1.2" stroke="#1d1a2a" stroke-width=".4"/><circle class="a-twinkle" style="animation-delay:${-i * 0.43}s" fill="${['#f6d27a', '#e8735a', '#f3efe0', '#9fd0c8'][i % 4]}" cx="${x.toFixed(1)}" cy="${(y + 2.2).toFixed(1)}" r="1.3"/>`;
  }).join('');
  const [sx, sy] = at(0.5);
  const starPts = Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, k = i % 2 ? 4.4 : 10; return `${(sx + k * Math.cos(a)).toFixed(1)} ${(sy + 14 + k * Math.sin(a)).toFixed(1)}`; }).join('L');

  return `<svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Paper-cut scene: a winter evening before Christmas outside a bakery on a square in Catanzaro, under a striped awning; on a table in front, a big round pitta 'mpigliata topped with little roses of dough, walnuts and raisins, with bowls of walnuts and raisins, olive oil and a sack of flour; through the glowing window a baker slides a peel into the wood oven, and an old framed deed hangs in the lit doorway; a string of lights and a lit star hang over the square, a woman carries a pitta home and her child points at the star; behind, the cathedral dome and bell tower and the dark pine-covered Sila mountains to the north">
  <defs>
    <filter id="fm-lay-${u}" x="-5%" y="-20%" width="110%" height="140%"><feDropShadow dx="0" dy="-.7" stdDeviation="1.3" flood-color="#0b0c1e" flood-opacity=".5"/></filter>
    <filter id="fm-obj-${u}" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx=".8" dy=".7" stdDeviation=".8" flood-color="#0b0c1e" flood-opacity=".5"/></filter>
    <filter id="fm-sky-${u}" x="-5%" y="-30%" width="110%" height="160%"><feDropShadow dx="0" dy="-.5" stdDeviation="1.2" flood-color="#14142c" flood-opacity=".25"/></filter>
    <radialGradient id="fm-glow-${u}"><stop offset="0" stop-color="#f8cf5a" stop-opacity=".95"/><stop offset=".55" stop-color="#f2a03c" stop-opacity=".35"/><stop offset="1" stop-color="#f2a03c" stop-opacity="0"/></radialGradient>
    <radialGradient id="fm-pool-${u}"><stop offset="0" stop-color="#f6c768" stop-opacity=".45"/><stop offset="1" stop-color="#f6c768" stop-opacity="0"/></radialGradient>
  </defs>
  <g class="vig scene">
  <g data-layer="0">
  <rect width="320" height="200" fill="#28305a"/>
  ${([[190, 14], [214, 30], [252, 10], [282, 26], [306, 12], [170, 34], [120, 12], [96, 28], [236, 44], [300, 44]] as const).map(([x, y], i) => star(x, y, i)).join('')}
  <path ${S} fill="#3b3f6e" d="M0 34c40-3 80 2 120 0s80-4 120-1 60 3 80 0v166H0z"/>
  <path ${S} fill="#5a4f7e" d="M0 52c30-3 70 2 110-1s90-3 130 0 60 3 80 0v148H0z"/>
  <path ${S} fill="#8c6283" d="M0 66c40-2 80 2 120 0s80-3 120 0 60 2 80-1v134H0z"/>
  <path ${S} fill="#c48280" d="M0 78c40-2 80 1 120 0s80-2 120 0 60 1 80 0v122H0z"/>
  <circle cx="268" cy="30" r="12" fill="#f4e6c4" opacity=".12"/><path fill="#f4e6c4" d="M268 22a8 8 0 1 0 6.4 12.8 6.6 6.6 0 1 1-6.4-12.8z"/>
  </g><g data-layer="1">
  <path ${L} fill="#4a4f6c" d="M0 88C20 76 40 70 64 72S100 82 124 78 160 64 186 62 226 72 250 70 290 62 320 66V200H0z"/>
  ${[[150, 72, 0.8], [160, 69, 0.9], [172, 66, 1], [184, 64, 0.9], [196, 66, 0.8], [214, 70, 0.9], [228, 70, 0.8], [262, 68, 0.9], [276, 66, 1], [290, 64, 0.9], [304, 66, 0.8]].map(([x, y, s]) => pine(x, y + 2, s)).join('')}
  </g><g data-layer="2">
  <path ${L} fill="#3b4258" d="M0 96C30 88 60 86 90 90S150 96 180 90 240 82 270 86 310 90 320 90V200H0z"/>
  ${[[176, 92, 1], [190, 90, 1.1], [204, 89, 1], [246, 86, 1.1], [258, 86, 1], [282, 88, 1.1], [296, 89, 1], [312, 90, 1.1]].map(([x, y, s]) => pine(x, y + 2, s)).join('')}
  <g ${O}>${house(150, 28, 84, '#b49a84', [1])}${house(260, 30, 80, '#a98f7c', [0, 3])}${house(290, 32, 88, '#b49a84', [2])}</g>
  <g ${O}>
    <path fill="#d9d2c8" d="M196 114V78h40v36z"/><path class="c-concrete2 o" d="M201 78a15 15 0 0 1 30 0z"/><path class="c-concrete2 o" d="M214.6 63v-4h2.8v4z"/><path class="c-concrete o" d="M213 64h6v-1.4h-6z"/>
    <path fill="${LIT}" d="M213.6 114v-12a2.4 2.4 0 0 1 4.8 0v12z"/><circle fill="${LIT}" cx="216" cy="90" r="3.4"/><path d="M216 86.6v6.8M212.6 90h6.8" stroke="#8a7a5a" stroke-width=".5"/>
    <path fill="#c9bfb0" d="M240 114V52h14v62z"/><path class="c-concrete2 o" d="M239 52l8-10 8 10z"/>
    <path class="c-dark o" d="M244.6 60a2.4 2.4 0 0 1 4.8 0v5h-4.8zM244.6 76a2.4 2.4 0 0 1 4.8 0v5h-4.8z"/><path fill="${LIT}" d="M245 96h4v6h-4z"/>
  </g>
  </g><g data-layer="3">
  <path ${L} fill="#6c6680" d="M150 112h170v88H150z"/>
  <g ${O}>
    <path fill="#c8a67c" d="M0 158V54h164v104z"/><path fill="#8e4a36" d="M-2 56l2-6h164l2 6z"/>
    <path fill="#a8463a" d="M26 50V34h10v16z"/><path fill="#8e3a2e" d="M25 34h12v2.4H25z"/>
    <path fill="#3b3a52" d="M16 62h12v14H16zM68 62h12v14H68zM120 62h12v14h-12z"/><path fill="${LIT}" d="M70 64h8v10h-8z"/>
    <path d="M0 80h164" stroke="#b08f68" stroke-width=".7"/>
  </g>
  ${puff(0)}${puff(-1.2)}${puff(-2.4)}
  <g ${O}>
    <path fill="${LIT}" d="M8 104h94v46H8z"/>
    <path class="c-wood o" d="M58 112h40v2H58z"/>
    ${[62, 70, 78].map((x) => `<ellipse class="c-bread o" cx="${x}" cy="110.4" rx="3.4" ry="1.8"/>`).join('')}
    <path class="c-brick o" d="M12 150v-18c0-10 7-16 17-16s17 6 17 16v18z"/><path class="c-brick2 o" d="M20 150v-10c0-5 4-8 9-8s9 3 9 8v10z"/>
    <path d="M14 136h30M13 143h32" stroke="#8e4029" stroke-width=".6"/>
  </g>
  <ellipse class="a-glow" cx="29" cy="145" rx="9" ry="6" fill="url(#fm-glow-${u})"/>
  ${([[25, 147.4], [29, 148.2], [33, 147.2]] as const).map(([x, y], i) => `<circle class="a-ember" style="animation-delay:${-i * 0.4}s" cx="${x}" cy="${y}" r="1" fill="#f2892c"/>`).join('')}
  <g ${O} transform="translate(64 150)">
    <path class="c-white o" d="M-7 0l1-20c1-3 11-3 12 0l1 20z"/><circle class="c-pork o" cy="-25.6" r="4.4"/>
    <path class="c-white o" d="M-4.6-28c-1-5 1-8 4.6-8s5.6 3 4.6 8z"/><path class="c-white o" d="M-5-28.6h10v1.6H-5z"/>
  </g>
  <g transform="translate(64 150)"><g class="a-graze" style="animation-duration:3s"><path class="c-white o" d="M-4.6-19.6l-2.4-1-6 8 2 1.4z"/><circle class="c-pork o" cx="-11.4" cy="-12" r="1.6"/>
    <path class="c-wood o" d="M2-17l1.2 1.2-26 9-.6-1.4z"/><path class="c-wood o" d="M-27-8.6c0-2 2-3.4 5-3.4l1.2 4.6c-3 .6-6 .6-6.2-1.2z"/></g></g>
  <path class="c-dark o" d="M6 102h98v2.4H6zM6 150h98v2.4H6zM6 102h2.4v50H6zM101.6 102h2.4v50h-2.4zM54 104h2v46h-2z"/>
  <g ${O}>
    <path fill="${LIT}" d="M112 158v-52h28v52z"/><path class="c-dark o" d="M110 158v-54h32v54h-2.4v-51.6h-27.2V158z"/>
    <path class="c-wood o" d="M115 109h22v19h-22z"/><path class="c-cream o" d="M117 111h18v15h-18z"/>
    <path d="M119.4 114h13.2M119.4 116.8h13.2M119.4 119.6h13.2M119.4 122.4h7" stroke="#8a6a3e" stroke-width=".5"/><circle class="c-red o" cx="131" cy="123" r="2"/><path class="c-red o" d="M130 124.6l-1 3 1.6-.8.6 1.6.6-2.2z"/>
  </g>
  <g ${O}>
    <path fill="#e9d6b0" d="M-4 84h172l4 12H-8z"/>
    ${Array.from({ length: 11 }, (_, i) => `<path class="c-red" d="M${-4 + i * 16} 84h8l${0.5 + i * 0.05} 12h-8.4z"/>`).join('')}
    <path fill="#e9d6b0" d="M-8 96h180v3${'c-2.57 2.6-5.14 2.6-7.7 0'.repeat(23)}c-.9 2.6-1.8 2.6-2.9 0z"/>
    ${Array.from({ length: 23 }, (_, i) => (i % 2 ? '' : `<path class="c-red" d="M${-8 + i * 7.7} 96h7.7v3c-2.57 2.6-5.14 2.6-7.7 0z"/>`)).join('')}
  </g>
  <path d="M${P0[0]} ${P0[1]}Q${P1[0]} ${P1[1]} ${P2[0]} ${P2[1]}" stroke="#1d1a2a" stroke-width=".5" fill="none"/>
  ${bulbs}
  <path d="M${sx.toFixed(1)} ${sy.toFixed(1)}v4" stroke="#1d1a2a" stroke-width=".5"/>
  <circle class="a-glow" cx="${sx.toFixed(1)}" cy="${(sy + 14).toFixed(1)}" r="16" fill="url(#fm-glow-${u})"/>
  <path fill="#f6d27a" d="M${starPts}z"/><path fill="#fff3cf" d="M${sx.toFixed(1)} ${(sy + 9).toFixed(1)}l1.4 3.4 3.4.6-2.6 2.2.8 3.4-3-1.8-3 1.8.8-3.4-2.6-2.2 3.4-.6z" opacity=".8"/>
  </g><g data-layer="4">
  <path ${L} fill="#5d5872" d="M0 156h320v44H0z"/>
  <ellipse cx="70" cy="166" rx="86" ry="18" fill="url(#fm-pool-${u})"/>
  <ellipse cx="296" cy="190" rx="34" ry="8" fill="url(#fm-pool-${u})"/>
  <path d="M0 161h320M0 168h320M0 177h320M0 189h320${Array.from({ length: 19 }, (_, i) => { const xb = -120 + i * 31; return `M${(160 + (xb - 160) * 0.5).toFixed(1)} 156L${xb} 200`; }).join('')}" stroke="#4e4a62" stroke-width=".6"/>
  <g ${O}>
    <path class="c-white o" d="M30 158h120l4 6H26z"/><path fill="#d8cbb0" d="M26 164h128v8H26z"/><path class="c-red" opacity=".7" d="M26 167h128v1.6H26z"/>
    <path class="c-wood o" d="M30 172h3v20h-3zM147 172h3v20h-3z"/>
    <path class="c-white o" d="M84 160c0-1.4 2-2.2 8-2.2s8 .8 8 2.2zM90.6 158v-6h2.8v6z"/><ellipse class="c-white o" cx="92" cy="152" rx="27" ry="4.4"/>
    ${pitta(92, 148.6, 25)}
    <ellipse class="c-blue o" cx="44" cy="160" rx="8" ry="2.4"/><path class="c-blue o" d="M36.4 159.6c.6 2.4 3.6 3.8 7.6 3.8s7-1.4 7.6-3.8z"/>
    ${([[40, 158.4], [43.4, 157.6], [47, 158.4], [41.6, 156.6], [45.4, 156.4], [43.6, 155.2]] as const).map(([x, y]) => `<ellipse class="c-wood o" cx="${x}" cy="${y}" rx="1.9" ry="1.4"/><path d="M${x - 1} ${y}h2" stroke="#5a3a1c" stroke-width=".35"/>`).join('')}
    <ellipse class="c-blue o" cx="132" cy="160.4" rx="7" ry="2.2"/><path class="c-blue o" d="M125.4 160c.6 2.2 3 3.4 6.6 3.4s6-1.2 6.6-3.4z"/>
    ${([[129, 159], [131.4, 158.4], [134, 159], [135.6, 158], [130, 157.4], [132.6, 157], [128, 157.8]] as const).map(([x, y]) => `<circle fill="#4a2234" cx="${x}" cy="${y}" r="1"/>`).join('')}
    <path fill="#b9a03c" d="M144 161v-11c0-2 1-3 2-4v-4h3v4c1 1 2 2 2 4v11z"/><path fill="#d7c25a" d="M145 159v-8h5v8z" opacity=".55"/><path class="c-cork o" d="M146 142h3v-2h-3z"/>
  </g>
  <g ${O}>
    <path class="c-wheat o" d="M4 192c-1-8 0-14 3-18l-1-3c4-2 12-2 16 0l-1 3c3 4 4 10 3 18z"/><path d="M7 174c4 1 10 1 14 0M8 186h14" stroke="#b08a3a" stroke-width=".6"/>
    <path d="M8.6 171c1-3 2-5 1.6-8M14 170.6c0-3 .4-5 0-8M19.4 171c-1-3-2-5-1.6-8" stroke="#b08a3a" stroke-width=".9" fill="none"/>
  </g>
  <g ${O}><path class="c-stone2 o" d="M164 150h36v3h-36z"/><path class="c-stone3 o" d="M167 153h4v5h-4zM193 153h4v5h-4z"/>
    <path class="c-dark o" d="M295 192l.8-62h2.4l.8 62zM293 192h8v-3h-8zM297 132h10v1.4h-10z"/><path class="c-dark o" d="M302 133.4h7l-1 1.6h-5z"/></g>
  <circle class="a-glow" cx="305.6" cy="139" r="14" fill="url(#fm-glow-${u})"/><path fill="${LIT}" d="M303 135h5.2l-.6 6h-4z"/><path class="c-dark o" d="M302.6 141h6l-1 1.4h-4z"/>
  <g ${O} transform="translate(238 192)">
    <path class="c-dark o" d="M-4 0l.6-10h2.8L-.4 0zM1 0l.6-10h2.8L3.6 0z"/>
    <path class="c-red o" d="M-10-8l3-22c1-3 11-3 12 0l3 22z"/><path class="c-cream o" d="M-6-31c2-3 10-3 12 0l-1 4c-3-1.6-7-1.6-10 0z"/>
    <circle class="c-pork o" cy="-36" r="4.6"/><path class="c-dark o" d="M-5.4-35c-1-5 1.6-8.6 5.4-8.6s6.4 3.6 5.4 8.6l-1.4-3c-1-2-2.4-2.6-4-2.6s-3 .6-4 2.6z"/>
    <path class="c-red o" d="M5-28l4 10-2.4 1-3.6-9.4zM-5-28l-4 10 2.4 1 3.6-9.4z"/><circle class="c-pork o" cx="7.6" cy="-16.6" r="1.5"/><circle class="c-pork o" cx="-7.6" cy="-16.6" r="1.5"/>
    <path class="c-white o" d="M-10-16h20l-1 1.6h-18z"/>${pitta(0, -17.4, 8)}
  </g>
  <g ${O} transform="translate(210 192)">
    <path class="c-dark o" d="M-3 0l.4-7h2L-.4 0zM.6 0l.4-7h2L2.8 0z"/>
    <path class="c-green o" d="M-6-6l2-14c1-2 7-2 8 0l2 14z"/><circle class="c-pork o" cy="-24" r="3.6"/><path class="c-red o" d="M-3.8-25c0-4 1.6-6 3.8-6s3.8 2 3.8 6c-2.4-.8-5.2-.8-7.6 0z"/><circle class="c-white o" cy="-31.4" r="1.4"/>
  </g>
  <g transform="translate(210 192)"><g class="a-graze" style="animation-duration:3.6s"><path class="c-green o" d="M3-19l2 1.2 6.6-11.2-2-1.2z"/><circle class="c-pork o" cx="10.6" cy="-30.2" r="1.3"/></g></g>
  </g>
  </g></svg>`;
}
