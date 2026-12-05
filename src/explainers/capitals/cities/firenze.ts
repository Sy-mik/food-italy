// Florencja: Piazza del Duomo widziana z południowego zachodu. Osie: x rośnie na południe, y na zachód.
// Katedra stoi wzdłuż osi y (kopuła na wschodzie, fasada na zachodzie), przed fasadą baptysterium, przy fasadzie
// od południa dzwonnica. Kamienice od północy i w południowo-wschodnim rogu; przód kafla zostaje otwarty.
// Opisy mają tylko miejsca związane z jedzeniem (wózek z lampredotto, trattoria, buchetta del vino, piekarnia);
// katedra, dzwonnica i baptysterium to scenografia bez tagów. W rzeczywistości te miejsca są rozsiane po centrum,
// plansza zbiera je przy jednym placu. Działki: (2, 0) Val di Chiana z bydłem chianina (na południowy wschód od miasta),
// (0, 2) Colonnata z kamieniołomem i piwnicą lardo (na północny zachód), (1, 2) Livorno z portem i cacciucco (na zachód),
// (2, 1) Val d'Orcia z pici i Siena z panforte (na południe), (2, 2) Maremma z bydłem, owcami i pecorino (na południowy zachód).
import { COATS, M, h3 } from '../materials';
import { N, SAT, SLOT, type City, type CityActors, type Mat, type World } from '../engine';

/** ośmiokąt o „promieniu” mierzonym do ściany */
const oct = (dx: number, dy: number) => Math.max(Math.abs(dx), Math.abs(dy), (Math.abs(dx) + Math.abs(dy)) * 0.7071);
/** pozycja na obwodzie ośmiokąta: 0 = środek ściany, 0.5 = narożnik */
const fr = (dx: number, dy: number) => { const q = Math.atan2(dy, dx) / (Math.PI / 4); return Math.abs(q - Math.round(q)); };
const WH = (a: number, z: number) => (h3(a, z, 2) < 0.6 ? 'napW' : 'statW');
/** okładzina z białego, zielonego i różowego marmuru: zielone pasy i ramy, różowe wstawki */
const marble = (a: number, z: number): string => (z % 6 === 0 || a % 5 === 0 ? 'marG' : (a % 5 === 2 || a % 5 === 3) && z % 6 === 3 ? 'marP' : WH(a, z));
const cup = (z: number) => (z % 2 ? 'cup1' : 'cup2');

function build(w: World): CityActors {
  const { T, tag, set, get, B, topZ, strata, light, chimney, seed, rnd, person, palazzo, grass, plot, origin } = w;
  // AX: oś katedry, DY: środek kopuły, NY0..YF: nawa, BY: środek baptysterium
  const AX = 49.5, DY = 29.5, NY0 = 46, YF = 86, BY = 102.5;
  const WARM = [1, 0.8, 0.45], WHITE = [1, 0.96, 0.88];

  /* ---------- bruk i piwnica z beczkami w przekroju ---------- */
  function buildGround() {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const row = Math.floor(y / 3), off = row % 2 ? 3 : 0, joint = y % 3 === 0 || (x + off) % 6 === 0;
      set(x, y, 0, joint ? 'side2' : h3(Math.floor((x + off) / 6), row, 1) < 0.5 ? 'gran1' : 'gran2');
      strata(x, y);
    }
    // piwnica trattorii w przekroju od strony +x: ceglane sklepienia i beczki
    tag(T.trattoria);
    const x = N - 1;
    for (let y = 2; y <= 31; y++) for (let z = -10; z <= -2; z++) {
      let m = 'brickR';
      for (const c of [9, 24]) {
        const dy = Math.abs(y - c);
        if (dy > 5 || z < -9 || z > -3 - Math.floor((dy * dy) / 7)) continue;
        m = dy === 0 && z === -4 ? 'tunLight' : dy >= 1 && dy <= 4 && z <= -8 ? (dy % 2 ? 'wood' : 'wood2') : (dy === 2 || dy === 3) && z === -7 ? 'wood' : 'tunD';
      }
      set(x, y, z, m);
    }
    tag(0);
  }

  /* ---------- Santa Maria del Fiore: nawa, fasada, trzy trybuny, bęben i kopuła ---------- */
  function tribune(cx: number, cy: number) {
    for (let y = Math.floor(cy - 10); y <= cy + 10; y++) for (let x = Math.floor(cx - 10); x <= cx + 10; x++) {
      const dx = x - cx, dy = y - cy, d = oct(dx, dy); if (d > 9.5) continue;
      const edge = d > 8.4, f = fr(dx, dy), dd = Math.hypot(dx, dy);
      for (let z = 1; z <= 18; z++) set(x, y, z, !edge ? 'napW' : z === 18 || f > 0.42 ? 'statW' : z % 6 === 0 ? 'marG' : f < 0.15 && z >= 6 && z <= 13 ? 'sg2' : f < 0.25 && z >= 5 && z <= 14 ? 'marG' : WH(x + y, z));
      for (let z = 19; z <= 24; z++) { const r = 9.5 * Math.sqrt(Math.max(0, 1 - ((z - 18) / 7) ** 2)); if (d <= r) set(x, y, z, (0.5 - f) * 0.785 * dd < 0.7 && dd > 1.5 ? 'statW' : cup(z)); }
    }
  }
  function facade(x: number, z: number): Mat {
    const c = Math.abs(x - AX);
    if (c < 6) {   // część środkowa
      if (c < 2 && z <= 7) return 'door';
      if (c < 3 && z <= 8) return 'marP';
      if (c < 2 && z <= 10) return z === 10 && c > 1 ? 'marG' : 'gold';
      if (c < 2 && z <= 12) return z === 12 && c > 1 ? WH(x, z) : 'marP';
      if (z === 13 || z === 17 || z === 27) return 'marG';
      if (z >= 14 && z <= 16) return x % 2 ? 'slit' : 'statW';
      const r = Math.hypot(x - AX, z - 22.5);
      if (r <= 2.6) return h3(x, z, 4) < 0.5 ? 'sg1' : 'sg2';
      if (r <= 3.5) return 'marG';
      return x % 3 === 0 ? 'marG' : z % 5 === 0 ? 'marP' : WH(x, z);
    }
    const s = Math.abs(c - 9);   // nawy boczne: oś portalu 9 pól od osi katedry
    if (s < 1 && z <= 5) return 'door';
    if (s < 1 && z <= 7) return 'gold';
    if (s < 2 && z <= 8) return 'marP';
    if (z === 10 || z === 13) return 'marG';
    if (z === 11 || z === 12) return x % 2 ? 'slit' : 'statW';
    const r = Math.hypot(s, z - 16.5);
    if (r <= 1.2) return 'sg2';
    if (r <= 2.3) return 'marG';
    if (z >= 20) return 'statW';
    return x % 3 === 0 ? 'marG' : z % 5 === 0 ? 'marP' : WH(x, z);
  }
  function buildDuomo() {
    tribune(AX, DY - 19); tribune(AX - 19, DY); tribune(AX + 19, DY);
    // nawa główna i dwie boczne
    for (let y = NY0; y <= YF; y++) for (let x = 38; x <= 61; x++) {
      const aisle = x < 44 || x > 55, h = aisle ? 20 : 30, a = y - NY0, b = a % 10;
      for (let z = 1; z <= h; z++) {
        let m: Mat = 'napW';
        if (y === YF) m = facade(x, z);
        else if (x === 38 || x === 61) {
          m = z === 20 ? 'statW' : z === 19 || z === 2 ? 'marG' : z === 1 || b === 0 ? 'colS2'
            : b >= 4 && b <= 6 && ((z >= 6 && z <= 14) || (z === 15 && b === 5)) ? 'sg1'
            : (b === 3 || b === 7) && z >= 5 && z <= 15 ? 'marG' : z === 16 && b >= 4 && b <= 6 ? 'marG'
            : z % 6 === 0 ? 'marG' : (b === 2 || b === 8) && z % 6 === 3 ? 'marP' : WH(a, z);
        } else if ((x === 44 || x === 55) && z > 20) {
          m = z === 30 ? 'statW' : z === 29 ? 'marG' : b === 0 ? 'colS2' : (b === 5 && z >= 24 && z <= 26) || ((b === 4 || b === 6) && z === 25) ? 'slit' : WH(a, z);
        }
        set(x, y, z, m);
      }
      if (aisle) { const k = x < 44 ? x - 38 : 61 - x; for (let z = 21; z <= 21 + (k >= 3 ? 1 : 0); z++) set(x, y, z, (x + y) & 1 ? 'terra' : 'terra2'); }
      else { const k = Math.min(x - 44, 55 - x); for (let z = 31; z <= 31 + Math.floor(k / 2); z++) set(x, y, z, (x + y) & 1 ? 'terra' : 'terra2'); }
      // przypory między przęsłami
      if (b === 0 && y < YF) for (const bx of [37, 62]) for (let z = 1; z <= 17; z++) set(bx, y, z, z === 17 ? 'statW' : 'colS2');
    }
    // szczyt fasady, attyki naw bocznych, cztery filary z pinaklami, stopnie
    for (let x = 44; x <= 55; x++) {
      const gh = Math.floor(6 - Math.abs(x - AX));
      for (let z = 31; z <= 31 + gh; z++) set(x, YF, z, z === 31 + gh ? 'statW' : Math.abs(x - AX) < 2 && z <= 33 ? 'gold' : z === 31 ? 'marG' : 'marP');
    }
    for (const x of [38, 39, 40, 41, 42, 43, 56, 57, 58, 59, 60, 61]) set(x, YF, 21, x % 2 ? 'statW' : 'marG');
    B(37, 62, YF + 1, YF + 2, 1, 1, 'kerb');
    for (const [x, h] of [[38, 22], [44, 33], [55, 33], [61, 22]]) { for (let z = 2; z <= h; z++) set(x, YF + 1, z, z % 4 === 0 ? 'marG' : 'statW'); set(x, YF + 1, h + 1, 'pin'); set(x, YF + 1, h + 2, 'tip'); }

    // ośmiokątny korpus, bęben z okulusami i kopuła o ostrym łuku z ośmioma białymi żebrami
    for (let y = 14; y <= 45; y++) for (let x = 34; x <= 65; x++) {
      const dx = x - AX, dy = y - DY, d = oct(dx, dy); if (d > 15.5) continue;
      const edge = d > 14.3, f = fr(dx, dy), dd = Math.hypot(dx, dy);
      for (let z = 1; z <= 36; z++) {
        let m: Mat = 'napW';
        if (edge) {
          m = z === 36 ? 'statW' : z === 26 || z === 35 ? 'marG' : f > 0.43 ? 'colS2'
            : z > 26 ? (((z === 30 || z === 31) && f < 0.13) || ((z === 29 || z === 32) && f < 0.07) ? 'slit' : z >= 28 && z <= 33 && f < 0.2 ? 'marG' : f > 0.3 && f < 0.36 ? 'marG' : WH(x + y, z))
            : z % 6 === 0 ? 'marG' : WH(x + y, z);
        }
        set(x, y, z, m);
      }
      for (let z = 37; z <= 57; z++) {
        const r = -8.7 + Math.sqrt(538.24 - (z - 37) ** 2);
        if (d <= r) set(x, y, z, (0.5 - f) * 0.785 * dd < 0.75 && dd > 1.5 ? 'statW' : cup(z));
      }
    }
    // latarnia: taras, ośmioboczny korpus z oknami, przypory, stożek, złota kula z krzyżem
    for (let y = 26; y <= 33; y++) for (let x = 46; x <= 53; x++) if (oct(x - AX, y - DY) <= 3.6) set(x, y, 58, 'statW');
    B(48, 51, 28, 31, 59, 64, (x, y, z) => ((x === 48 || x === 51) && (y === 28 || y === 31) ? 'statW' : z >= 60 && z <= 63 && (x === 48 || x === 51 || y === 28 || y === 31) ? 'slit' : 'statW'));
    for (const [x, y] of [[47, 29], [47, 30], [52, 29], [52, 30], [49, 27], [50, 27], [49, 32], [50, 32]]) for (let z = 59; z <= 61; z++) set(x, y, z, 'colS2');
    B(48, 51, 28, 31, 65, 65, 'statW'); B(49, 50, 29, 30, 66, 67, 'statW');
    for (let z = 68; z <= 71; z++) set(50, 30, z, 'gold');
    set(49, 30, 70, 'gold'); set(51, 30, 70, 'gold');
    // noc: reflektory na fasadzie i kopule
    for (const x of [41, 49, 58]) light({ x, y: YF + 6, z: 2, r: 30, c: WHITE, p: 0.5 });
    for (const [x, y] of [[70, 44], [70, 16], [30, 44], [AX, 50], [84, 30]]) light({ x, y, z: 38, r: 30, c: [0.95, 0.95, 1], p: 0.5 });
    for (const y of [50, 62, 74]) light({ x: 66, y, z: 3, r: 18, c: WHITE, p: 0.45 });
  }

  /* ---------- dzwonnica: pięć pięter marmuru, coraz większe okna ku górze ---------- */
  function buildCampanile() {
    const X0 = 65, X1 = 72, Y0 = 76, Y1 = 83;
    const skin = (a: number, z: number): Mat => {
      if (z === 8 || z === 16 || z === 25 || z === 34 || z === 46) return 'marG';
      if (z === 9 || z === 17 || z === 26 || z === 35 || z === 47) return 'statW';
      const win = a === 2 || a === 5, mid = a === 3 || a === 4;
      if (z <= 7) return a >= 2 && a <= 5 && z >= 3 && z <= 6 ? 'marP' : WH(a, z);
      if (z <= 15) return win && z >= 11 && z <= 14 ? 'slit' : mid && (z === 12 || z === 13) ? 'marP' : WH(a, z);
      if (z <= 24) return win && z >= 19 && z <= 23 ? 'slit' : mid && z === 21 ? 'marP' : WH(a, z);
      if (z <= 33) return win && z >= 28 && z <= 32 ? 'slit' : mid && z === 30 ? 'marP' : WH(a, z);
      return (a >= 2 && a <= 5 && z >= 37 && z <= 43) || (mid && z === 44) ? 'slit' : (a === 1 || a === 6) && z >= 38 && z <= 42 ? 'marP' : WH(a, z);
    };
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
      const ex = x === X0 || x === X1, ey = y === Y0 || y === Y1;
      for (let z = 1; z <= 47; z++) set(x, y, z, ex && ey ? (z % 8 === 0 ? 'marG' : 'statW') : ex ? skin(y - Y0, z) : ey ? skin(x - X0, z) : 'napW');
    }
    B(X0 - 1, X1 + 1, Y0 - 1, Y1 + 1, 48, 49, (x, y, z) => (z === 48 ? ((x + y) % 2 ? 'marG' : 'statW') : 'statW'));
    B(X0 - 1, X1 + 1, Y0 - 1, Y1 + 1, 50, 50, (x, y) => (x === X0 - 1 || x === X1 + 1 || y === Y0 - 1 || y === Y1 + 1 ? 'statW' : 0));
    B(X0 + 1, X1 - 1, Y0 + 1, Y1 - 1, 50, 50, 'terra');
    light({ x: 76, y: 88, z: 3, r: 26, c: WHITE, p: 0.6 }); light({ x: 78, y: 90, z: 30, r: 26, c: [0.95, 0.95, 1], p: 0.45 });
  }

  /* ---------- baptysterium: ośmiobok w biało-zielone pasy, biały dach w kształcie ostrosłupa ---------- */
  function buildBaptistery() {
    for (let y = 93; y <= 112; y++) for (let x = 40; x <= 59; x++) {
      const dx = x - AX, dy = y - BY, d = oct(dx, dy); if (d > 8.5) continue;
      const edge = d > 7.4, f = fr(dx, dy), dd = Math.hypot(dx, dy);
      for (let z = 1; z <= 15; z++) {
        let m: Mat = 'napW';
        if (edge) {
          m = z === 15 ? 'statW' : f > 0.4 ? (z % 2 ? 'marG' : 'statW') : z === 7 || z === 12 ? 'marG'
            : z >= 13 ? (z === 14 && Math.floor(f * 16) % 2 === 0 ? 'marG' : 'statW')
            : f > 0.14 && f < 0.21 ? 'marG' : z >= 9 && z <= 10 && f < 0.07 ? 'slit' : z === 11 && f < 0.12 ? 'marG' : z >= 2 && z <= 5 && f < 0.07 ? 'marG' : WH(x + y, z);
        }
        set(x, y, z, m);
      }
      for (let z = 16; z <= 22; z++) { const r = 8.5 - (z - 15) * 1.15; if (d <= r) set(x, y, z, (0.5 - f) * 0.785 * dd < 0.6 && dd > 1.5 ? 'colS2' : 'statW'); }
    }
    B(49, 50, 102, 103, 23, 24, 'colS'); set(50, 103, 25, 'gold');
    for (const y of [102, 103]) for (let z = 1; z <= 4; z++) set(58, y, z, 'bronze');   // drzwi południowe
    // scarsella: prostokątna absyda od zachodu
    B(46, 53, 111, 113, 1, 10, (x, y, z) => (z === 10 ? 'statW' : y < 113 && x > 46 && x < 53 ? 'napW' : (x === 46 || x === 53) && z % 2 ? 'marG' : z % 4 === 0 ? 'marG' : WH(x + y, z)));
    for (const [x, y] of [[62, 96], [62, 110], [36, 110]]) light({ x, y, z: 3, r: 18, c: WHITE, p: 0.55 });
  }

  /* ---------- kamienice: rząd od północy i dwie w południowo-wschodnim rogu ---------- */
  function buildCity() {
    seed(1436);
    const roof = ['terra', 'terra2'];
    palazzo({ x0: 3, x1: 16, y0: 3, y1: 39, h: 26, wall: 'stO', trim: 'trimW', shut: 'shutG', R: 3, roof, chim: 3 });
    palazzo({ x0: 3, x1: 16, y0: 42, y1: 64, h: 21, wall: 'stC', trim: 'pietraF', shut: 'shutG', shops: true, R: 3, roof, chim: 2 });
    palazzo({ x0: 3, x1: 16, y0: 67, y1: 90, h: 24, wall: 'pietraF', trim: 'trimG', shut: 'shutB', shops: true, R: 3, roof, chim: 2 });
    palazzo({ x0: 3, x1: 16, y0: 93, y1: 116, h: 19, wall: 'stY', trim: 'trimW', shut: 'shutG', shops: true, R: 3, roof, chim: 2 });
    // palazzo z boniowanym parterem (w nim buchetta) i niższa kamienica z trattorią
    palazzo({ x0: 82, x1: 96, y0: 3, y1: 22, h: 21, wall: 'stC', trim: 'pietraF', shut: 'shutB', R: 3, roof, chim: 2 });
    for (let x = 82; x <= 96; x++) for (let z = 1; z <= 5; z++) if (x !== 82 && x !== 96) set(x, 22, z, z === 5 ? 'trimG' : (x + z) % 3 ? 'pietraF' : 'stoneS');
    for (let y = 3; y <= 22; y++) for (let z = 1; z <= 5; z++) if (y !== 3 && y !== 22) set(96, y, z, z === 5 ? 'trimG' : (y + z) % 3 ? 'pietraF' : 'stoneS');
    for (const x of [84, 85, 93, 94]) for (let z = 2; z <= 3; z++) set(x, 22, z, 'winD');
    palazzo({ x0: 100, x1: 115, y0: 3, y1: 30, h: 16, wall: 'stY', trim: 'trimW', shut: 'shutG', R: 3, roof, chim: 1 });
    // latarnie
    for (const [x, y] of [[70, 92], [70, 114], [80, 44], [98, 50], [98, 78], [98, 106], [116, 64], [116, 96], [26, 92], [26, 114], [20, 60], [80, 8]]) {
      B(x, x, y, y, 1, 5, 'kioskT'); set(x, y, 6, 'globe');
      light({ x: x + 0.5, y: y + 0.5, z: 6, r: 16, c: WARM, p: 0.9 });
    }
  }

  /* ---------- jedzenie: buchetta del vino, trattoria z grillem, piekarnia, wózek z lampredotto ---------- */
  function buildFood() {
    // buchetta: kamienna rama, drewniane drzwiczki na wysokości ręki, szyld, dwie osoby z kieliszkami
    tag(T.buchetta);
    for (let z = 1; z <= 4; z++) { set(88, 22, z, 'napG'); set(90, 22, z, 'napG'); }
    set(89, 22, 1, 'napG'); set(89, 22, 2, 'hutIn'); set(89, 22, 3, 'door'); set(89, 22, 4, 'napG'); set(89, 22, 5, 'napG');
    set(89, 23, 7, 'wineR'); set(89, 23, 8, 'iron');
    for (let y = 23; y <= 26; y++) for (let x = 87; x <= 91; x++) set(x, y, 0, (x + y) & 1 ? 'paveL' : 'side1');
    seed(21); person(88, 24, 1, 'cPurple'); person(90, 24, 1, 'cTeal'); person(89, 26, 1, 'cYel');
    set(88, 23, 2, 'wineR'); set(90, 23, 2, 'wineR');
    light({ x: 89, y: 25, z: 3, r: 9, c: WARM, p: 0.9 });

    // trattoria: grill z żarem w otwartej kuchni, szyld, markiza, stoły w kratę, parasole, kelner
    tag(T.trattoria);
    for (let x = 101; x <= 114; x++) {
      for (let z = 1; z <= 4; z++) set(x, 30, z, x >= 110 && x <= 112 ? (z <= 2 ? 'ovenG' : z === 3 ? 'iron' : 'stY') : x >= 103 && x <= 107 && z <= 3 ? 'hutIn' : z === 4 ? 'trimW' : 'stY');
      set(x, 30, 5, x % 2 ? 'wineR' : 'gold'); set(x, 31, 6, x % 2 ? 'awnR' : 'awnW');
    }
    const cz = topZ(111, 26); set(111, 26, cz + 1, 'chim'); set(111, 26, cz + 2, 'chim'); set(111, 26, cz + 3, 'chimT'); chimney(111, 26, cz + 4, true);
    seed(5);
    for (const [x, y] of [[103, 35], [108, 35], [113, 35], [103, 40], [108, 40], [113, 40]]) {
      set(x, y, 1, 'wood'); set(x, y, 2, (x + y) % 2 ? 'awnR' : 'awnW');
      person(x - 1, y, 1); if (h3(x, y, 5) < 0.75) person(x + 1, y, 1);
    }
    for (const [x, y] of [[105, 37], [111, 38]]) { B(x, x, y, y, 1, 4, 'iron'); B(x - 1, x + 1, y - 1, y + 1, 5, 5, (a, b) => ((a + b) % 2 ? 'awnW' : 'awnR')); set(x, y, 6, 'awnW'); }
    for (let y = 33; y <= 42; y++) for (let x = 101; x <= 115; x++) if (!get(x, y, 1)) set(x, y, 0, (x + y) & 1 ? 'terrF' : 'terrF2');
    light({ x: 108, y: 34, z: 3, r: 13, c: WARM, p: 0.95 }); light({ x: 111, y: 32, z: 2, r: 8, c: [1, 0.6, 0.25], p: 1 });

    // piekarnia w północno-zachodniej kamienicy: piec, kosze z bochenkami, piekarz
    tag(T.forno);
    for (let y = 99; y <= 109; y++) {
      set(17, y, 4, 0);
      for (let z = 1; z <= 4; z++) set(16, y, z, y >= 105 && y <= 107 && z <= 2 ? 'ovenG' : y >= 101 && y <= 103 && z <= 3 ? 'hutIn' : z === 4 ? 'gold' : 'stY');
      set(17, y, 5, y % 2 ? 'awnW' : 'awnG');
    }
    for (const y of [100, 101, 104, 105, 108]) { set(19, y, 1, 'wood2'); set(19, y, 2, y % 2 ? 'stubble' : 'dust'); }
    seed(8); person(19, 103, 1, 'cWhite'); person(21, 106, 1); person(21, 101, 1);
    for (let y = 99; y <= 109; y++) for (let x = 17; x <= 21; x++) if (!get(x, y, 1)) set(x, y, 0, (x + y) & 1 ? 'paveL' : 'side1');
    light({ x: 19, y: 104, z: 3, r: 10, c: WARM, p: 0.9 });

    // wózek z lampredotto: zielona lada, parujący gar, daszek w pasy, kolejka
    tag(T.lampredotto);
    B(88, 92, 61, 62, 1, 2, 'kioskG'); B(88, 92, 61, 62, 3, 3, 'stoneL');
    set(89, 61, 4, 'silo'); set(90, 61, 4, 'silo'); chimney(89, 61, 5, true);
    for (const [x, y] of [[87, 59], [93, 59], [87, 64], [93, 64]]) B(x, x, y, y, 1, 6, 'iron');
    B(87, 93, 59, 64, 7, 7, (x) => (x % 2 ? 'awnW' : 'awnG')); B(88, 92, 60, 63, 8, 8, (x) => (x % 2 ? 'awnW' : 'awnG'));
    set(90, 64, 6, 'gold');
    for (let y = 58; y <= 68; y++) for (let x = 86; x <= 94; x++) if (!get(x, y, 1)) set(x, y, 0, (x + y) & 1 ? 'paveL' : 'side1');
    seed(17); person(90, 60, 1, 'cWhite'); person(89, 65, 1); person(91, 65, 1); person(90, 67, 1); person(92, 68, 1);
    light({ x: 90, y: 63, z: 5, r: 11, c: WARM, p: 1 });
    tag(0);
  }

  function buildPeople() {
    // dorożka z koniem czeka przy dzwonnicy
    B(76, 77, 98, 100, 1, 1, 'iron'); B(76, 77, 98, 100, 2, 2, 'wineR'); B(76, 77, 98, 98, 3, 4, 'pInk'); B(76, 77, 99, 99, 3, 3, 'awnR');
    seed(2); person(76, 100, 3, 'pInk');
    for (const y of [102, 104]) set(76, y, 1, 'wood2');
    B(76, 76, 102, 104, 2, 3, 'wood2'); set(76, 105, 3, 'wood2'); set(76, 105, 4, 'wood2'); set(76, 106, 4, 'wood2'); set(76, 101, 3, 'pInk');
    seed(1296);
    for (let i = 0; i < 90; i++) {
      const x = 20 + ((rnd() * 98) | 0), y = 34 + ((rnd() * 84) | 0);
      const free = !get(x, y, 1) && !get(x, y, 2) && !get(x + 1, y, 1) && !get(x, y + 1, 1) && !get(x - 1, y, 1) && !get(x, y - 1, 1);
      if (free && !(x >= 85 && x <= 95 && y >= 57 && y <= 69) && !(x >= 100 && y <= 44)) person(x, y, 1);
    }
  }

  /* ---------- Val di Chiana: pastwisko z bydłem chianina, dom z gołębnikiem, cyprysy, oliwki ---------- */
  function buildChiana() {
    const road = (y: number) => y >= 29 && y <= 31;
    const yard = (x: number, y: number) => x >= 26 && x <= 38 && y >= 3 && y <= 22;
    plot(2, 0, T.chianina, (x, y) => (road(y) ? 'aia' : yard(x, y) ? ((x + y) % 2 ? 'levee' : 'stubble') : grass(x, y)), () => {
      // ogrodzenie pastwiska
      for (let x = 1; x <= 24; x++) for (const y of [2, 26]) { set(x, y, 1, 'wood'); if (x % 3 === 1) set(x, y, 2, 'wood2'); }
      for (let y = 2; y <= 26; y++) for (const x of [1, 24]) { if (x === 24 && y >= 12 && y <= 15) continue; set(x, y, 1, 'wood'); if (y % 3 === 2) set(x, y, 2, 'wood2'); }
      // krowy chianina: białe, wysokie, z ciemnym pyskiem; część się pasie
      const cow = (x: number, y: number, dir: number, graze: boolean, calf = false) => {
        const L = calf ? 2 : 4, Wd = calf ? 1 : 2, p = (i: number, j: number): [number, number] => (dir ? [x + j, y + i] : [x + i, y + j]);
        for (let i = 0; i < L; i++) for (let j = 0; j < Wd; j++) {
          const [cx, cy] = p(i, j);
          if (i === 0 || i === L - 1) set(cx, cy, 1, 'pig2');
          set(cx, cy, 2, 'heron'); if (!calf) set(cx, cy, 3, 'heron');
        }
        const [hx, hy] = p(L, 0), [nx, ny] = p(L + 1, 0), top = calf ? 2 : 3;
        if (graze) { set(hx, hy, top - 1, 'heron'); set(hx, hy, top - 2, 'pInk'); } else { set(hx, hy, top, 'heron'); set(nx, ny, top, 'pInk'); if (!calf) set(hx, hy, top + 1, 'stoneS'); }
        const [tx, ty] = p(-1, Wd - 1); set(tx, ty, top - 1, 'pInk');
      };
      cow(4, 5, 0, false); cow(13, 9, 0, true); cow(18, 16, 1, false); cow(4, 19, 0, true); cow(12, 21, 0, false); cow(6, 12, 1, true); cow(18, 6, 0, true, true);
      B(11, 14, 24, 24, 1, 1, 'stoneL'); set(12, 24, 1, 'water'); set(13, 24, 1, 'water');
      // dom (leopoldina): portyk w parterze, wieżyczka gołębnika na środku dachu
      B(28, 37, 6, 18, 1, 8, (x, y, z) => (y === 18 && z <= 3 && x >= 29 && x <= 36 && x % 3 !== 1 ? 'arcade' : (y === 18 && z === 6 && x % 3 === 0) || (x === 37 && z === 6 && y % 3 === 0) || (x === 37 && z === 3 && y % 4 === 1) ? 'winL' : z === 4 ? 'trimW' : h3(x, y, z) < 0.5 ? 'stC' : 'realW'));
      for (let y = 5; y <= 19; y++) for (let x = 27; x <= 38; x++) { const k = Math.min(x - 27, 38 - x, y - 5, 19 - y); for (let z = 9; z <= 9 + Math.min(k, 2); z++) set(x, y, z, (x + y + z) & 1 ? 'terra' : 'terra2'); }
      B(31, 34, 10, 13, 9, 14, (x, y, z) => (z === 13 && (x + y) % 2 === 0 ? 'slit' : 'stC'));
      B(30, 35, 9, 14, 15, 15, 'terra'); B(31, 34, 10, 13, 16, 16, 'terra2');
      chimney(36, 8, 12);
      // bele słomy, wóz, cyprysy przy białej drodze, oliwki
      for (const [x, y] of [[27, 21], [30, 21], [33, 22]]) B(x, x + 1, y, y + 1, 1, 2, (a, b, z) => ((a + z) % 2 ? 'riceY1' : 'riceY2'));
      for (const [x, y] of [[2, 27], [32, 27], [38, 27], [27, 1], [30, 0], [33, 1], [36, 0], [39, 2]]) { set(x, y, 1, 'trunk'); for (let z = 2; z <= 8 + (x % 3); z++) set(x, y, z, z % 2 ? 'tree2' : 'tree1'); }
      for (const [x, y] of [[4, 35], [11, 36], [18, 35], [25, 36], [32, 35], [37, 37]]) {
        set(x, y, 1, 'trunk'); set(x, y, 2, 'trunk');
        B(x - 1, x + 1, y - 1, y + 1, 3, 4, (a, b, z) => (z === 4 && a !== x && b !== y ? 0 : h3(a, b, z) < 0.5 ? 'olive1' : 'olive2'));
      }
      seed(4); person(26, 12, 1, 'cBlue');
      light({ x: 33, y: 20, z: 3, r: 10, c: WARM, p: 0.9 });
    });
  }

  /* ---------- Colonnata: kamieniołom, wioska i piwnica z lardo, na północny zachód od miasta ---------- */
  // Działka (0, 2). Lokalnie: x rośnie na południe, y na zachód. W widoku podstawowym to lewy róg planszy i nic jej nie
  // zasłania. Od północnego wschodu (małe x i y) zbocze Alp Apuańskich z kamieniołomem: białe stopnie cięcia, bloki, dźwig
  // i usypisko odłamków (ravaneto). Niżej wioska: kościół z dzwonnicą, kamienne domy z dachami z łupka, placyk i larderia.
  // Piwnica larderii jest w przekroju podstawy (ściany y = 39 i x = 39): marmurowe koryta (conche) ze słoniną pod solą
  // i ziołami. Po obrocie działka trafia do górnego rogu, gdzie płótno ucina wszystko powyżej z ≈ 20 + (39 - y + x) / 2.
  function buildColonnata() {
    // grzbiet wzdłuż północnej krawędzi: wyższy od wschodu (małe y), niższy w stronę morza; dwa szczyty
    const ridge = (y: number) => 21 - 0.22 * y + 5 * Math.exp(-(((y - 7) / 5) ** 2)) + 3 * Math.exp(-(((y - 26) / 4) ** 2));
    const MH = (x: number, y: number) => Math.max(0, Math.min(20 + ((39 - y + x) >> 1), Math.round(ridge(y) - 1.7 * x + (h3(x >> 1, y >> 1, 7) - 0.5) * 3)));
    const quarry = (x: number, y: number) => y >= 3 && y <= 17 && x >= 2;
    const piazza = (x: number, y: number) => x >= 24 && x <= 30 && y >= 22 && y <= 30;
    const track = (x: number, y: number) => (y === 23 || y === 24) && x >= 8 && x <= 23;
    const lane = (x: number, y: number) => (x === 22 || x === 23) && y >= 25;
    plot(0, 2, T.colonnata, (x, y) => {
      if (piazza(x, y)) return (x + y) % 2 ? 'stoneL' : 'mar3';
      if (track(x, y) || lane(x, y)) return h3(x, y, 4) < 0.25 ? 'mar3' : 'dust';
      return h3(x, y, 9) < 0.3 ? 'scrub1' : grass(x, y);
    }, () => {
      // piwnica w przekroju: kamienne sklepienie, marmurowa posadzka, koryta ze słoniną, sól i rozmaryn, lardaiolo
      const cellar = (u: number, z: number): Mat => {
        const b = u % 10, bay = (u / 10) | 0, e = bay === 2 ? 5 : 7;
        if (u === 0 || u === 39 || b === 0 || z === -1 || (z === -2 && (b === 1 || b === 9))) return h3(u, z, 5) < 0.5 ? 'stoneS' : 'wallS';
        if (z === -6) return h3(u, z, 3) < 0.5 ? 'mar1' : 'mar3';
        if (z === -2 && b === 5) return 'tunLight';
        if (bay === 2 && b === 7) return z === -5 ? 'pInk' : z === -4 ? 'cWhite' : z === -3 ? 'skin' : 'tunD';
        if (b >= 2 && b <= e) {
          if (b === 2 || b === e || z === -5) return 'statW';
          if (z === -4) return h3(u, bay, 2) < 0.65 ? 'napP' : 'gzP';
          if (z === -3) return h3(u, z, bay) < 0.5 ? 'vine1' : h3(u, z, bay + 4) < 0.2 ? 'rock' : 'snow';
          return bay === 1 ? 'wood' : 'tunD';
        }
        return 'tunD';
      };
      for (let u = 0; u < SAT; u++) for (let z = -6; z <= -1; z++) { set(u, SAT - 1, z, cellar(u, z)); set(SAT - 1, u, z, cellar(u, z)); }
      // zbocze: skała i makia, w środku kamieniołom ze stopniami po 4 voxele, obok usypisko odłamków
      for (let y = 0; y < SAT; y++) for (let x = 0; x < SAT; x++) {
        const h = MH(x, y); if (!h) continue;
        const q = quarry(x, y), top = q ? Math.max(1, h - (h % 4)) : h, rav = !q && y >= 18 && y <= 21;
        for (let z = 1; z <= top; z++) {
          const n = h3(x, y, z);
          let m: Mat;
          if (q) m = z === top ? (n < 0.7 ? 'mar1' : 'tip') : n < 0.1 ? 'pig2' : 'statW';
          else if (rav) m = n < 0.4 ? 'mar3' : n < 0.7 ? 'colS2' : 'mar2';
          else if (z >= top - 1) m = z < 9 ? (n < 0.5 ? 'scrub1' : 'scrub2') : n < 0.5 ? 'alp1' : 'alp2';
          else m = n < 0.5 ? 'rock' : 'rock2';
          set(x, y, z, m);
        }
      }
      // wycięte bloki na stopniach, dźwig z liną i robotnicy
      for (const [x, y] of [[8, 5], [13, 12], [17, 6], [10, 15]]) { const z = topZ(x, y) + 1; B(x, x + 1, y, y + 2, z, z + 1, (a, b, zz) => (zz === z + 1 ? 'tip' : 'statW')); }
      const dz = topZ(7, 10);
      B(7, 7, 10, 10, dz + 1, dz + 6, 'iron');
      for (let k = 1; k <= 4; k++) set(7 + k, 10, dz + 6, 'iron');
      for (let z = topZ(11, 10) + 1; z < dz + 6; z++) set(11, 10, z, 'rope');
      seed(11); person(12, 8, topZ(12, 8) + 1, 'cOrange'); person(16, 14, topZ(16, 14) + 1, 'cYel');
      // kościół z dzwonnicą
      B(15, 21, 27, 33, 1, 6, (x, y, z) => (y === 33 && x >= 17 && x <= 19 && z <= 3 ? 'door' : y === 33 && x === 18 && z === 5 ? 'winL' : 'stoneG'));
      for (let k = 0; k <= 3; k++) B(15, 21, 27 + k, 33 - k, 7 + k, 7 + k, (x, y) => ((x + y + k) & 1 ? 'terra' : 'terra2'));
      B(15, 16, 25, 26, 1, 13, (x, y, z) => (z >= 11 && z <= 12 && (x === 16 || y === 26) ? 'slit' : 'stoneG'));
      B(15, 16, 25, 26, 14, 14, 'terra');
      // kamienne domy z dachami z łupka
      const slate = ['slate', 'slate2'];
      palazzo({ x0: 18, x1: 23, y0: 13, y1: 20, h: 9, wall: 'stC', trim: 'stoneL', shut: 'shutG', per: 3, R: 3, roof: slate, chim: 1 });
      palazzo({ x0: 25, x1: 30, y0: 12, y1: 20, h: 8, wall: 'stoneG', trim: 'stoneL', shut: 'shutB', per: 3, R: 3, roof: slate, chim: 1 });
      palazzo({ x0: 32, x1: 37, y0: 14, y1: 21, h: 7, wall: 'wallS', trim: 'stoneL', shut: 'shutG', per: 3, R: 3, roof: slate, chim: 1 });
      // larderia: szyld, drzwi na placyk, schody do piwnicy przy przednim rogu
      palazzo({ x0: 31, x1: 37, y0: 26, y1: 34, h: 6, wall: 'stC', trim: 'stoneL', shut: 'shutB', per: 3, R: 3, chim: 1 });
      for (let x = 32; x <= 36; x++) set(x, 34, 5, x % 2 ? 'gold' : 'wineR');
      for (let y = 28; y <= 29; y++) for (let z = 1; z <= 3; z++) set(31, y, z, 'door');
      for (let y = 35; y <= 38; y++) for (let x = 33; x <= 35; x++) set(x, y, 0, y >= 37 ? 'pit' : 'pitStep');
      for (let y = 35; y <= 38; y++) { set(32, y, 1, 'iron'); set(36, y, 1, 'iron'); }
      // na placyku stół z chlebem i plastrami lardo
      B(26, 27, 25, 26, 1, 1, 'wood'); set(26, 25, 2, 'gzP'); set(27, 26, 2, 'dust'); set(26, 26, 2, 'napP');
      seed(29); person(25, 27, 1, 'cBlue'); person(28, 25, 1, 'cRed'); person(29, 29, 1, 'cWhite');
      // kasztanowce
      for (const [x, y] of [[9, 30], [12, 35], [7, 37], [15, 37], [11, 25], [36, 4], [35, 10], [29, 5], [38, 24], [27, 36], [13, 3], [19, 8]]) {
        const z0 = topZ(x, y);
        set(x, y, z0 + 1, 'trunk'); set(x, y, z0 + 2, 'trunk');
        B(x - 1, x + 1, y - 1, y + 1, z0 + 3, z0 + 5, (a, b, z) => (z === z0 + 5 && a !== x && b !== y ? 0 : h3(a, b, z) < 0.5 ? 'tree1' : 'tree3'));
      }
      light({ x: 34, y: 35, z: 3, r: 9, c: WARM, p: 0.9 }); light({ x: 27, y: 26, z: 3, r: 10, c: WARM, p: 0.8 });
    });
  }

  /* ---------- Livorno: kanał, nabrzeże z targiem rybnym i osterią, Fortezza Vecchia, na zachód od miasta ---------- */
  // Działka (1, 2). Lokalnie: x rośnie na południe, y na zachód. Od wschodu (małe y) kamienice nad kanałem (fosso) z mostem,
  // potem nabrzeże z targiem rybnym i osterią, gdzie gotuje się cacciucco, a od y = 23 morze: łodzie przy nabrzeżu,
  // ceglana Fortezza Vecchia z okrągłą wieżą od północy. Morze i kanał widać w przekroju podstawy (y = 39 i x = 39).
  const livSea: number[][] = [];
  function buildLivorno() {
    const sea = (x: number, y: number) => y >= 23 && !(x >= 2 && x <= 13 && y >= 25 && y <= 36);
    const canal = (y: number) => y === 9 || y === 10;
    plot(1, 2, T.livorno, (x, y) => {
      if (y === 8 || y === 11) return 'stoneS';
      if (y >= 19 && y <= 22) return y === 22 ? 'stoneS' : (x + y) % 2 ? 'stoneL' : 'trav';
      if (x >= 2 && x <= 13 && y >= 23 && y <= 36) return 'aia';
      return (x + y) % 3 ? 'paveL' : 'side1';
    }, () => {
      const [ox0, oy0] = origin();
      for (let y = 0; y < SAT; y++) for (let x = 0; x < SAT; x++) {
        const k = h3(x, y, 1);
        if (sea(x, y)) {
          set(x, y, 0, 0);
          for (let z = -1; z >= -6; z--) set(x, y, z, z === -1 ? (k < 0.3 ? 'sea3' : k < 0.75 ? 'sea1' : 'seaS') : z >= -4 ? 'sea2' : z === -5 ? 'sand' : 'sand2');
          livSea.push([x + ox0, y + oy0]);
        } else if (canal(y)) {
          set(x, y, 0, 0); set(x, y, -1, k < 0.5 ? 'water' : 'water2'); set(x, y, -2, 'water2');
        } else if (y === 22 || y === 8 || y === 11) { set(x, y, -1, 'stoneS'); set(x, y, -2, 'stoneS'); }
      }
      // Fortezza Vecchia: ceglane mury na skale, krenelaż, w środku okrągła wieża (Mastio di Matilde)
      B(2, 13, 25, 36, -6, 0, (x, y, z) => (z === 0 ? 'aia' : h3(x, y, z) < 0.5 ? 'rock' : 'rock2'));
      B(2, 13, 25, 36, 1, 7, (x, y, z) => {
        const edge = x === 2 || x === 13 || y === 25 || y === 36;
        if (!edge) return 0;
        if (z === 7) return (x + y) % 2 ? 'cBrick' : 0;
        return z === 6 ? 'cBrick2' : z === 4 && (x + y) % 5 === 0 ? 'slit' : h3(x, y, z) < 0.5 ? 'cBrick' : 'brickR';
      });
      for (let y = 26; y <= 35; y++) for (let x = 3; x <= 12; x++) {
        const d = Math.hypot(x - 7.5, y - 30.5);
        if (d <= 2.6) for (let z = 1; z <= 14; z++) set(x, y, z, z === 14 ? ((x + y) % 2 ? 'cBrick2' : 0) : z === 11 && d > 1.8 && (x + y) % 3 === 0 ? 'slit' : h3(x, y, z) < 0.5 ? 'brickR' : 'cBrick');
      }
      B(7, 8, 23, 24, 0, 0, 'stoneS'); for (const y of [23, 24]) { set(6, y, 1, 'iron'); set(9, y, 1, 'iron'); }
      for (let z = 1; z <= 3; z++) for (const x of [7, 8]) set(x, 25, z, z === 3 ? 'cBrick2' : 'door');
      set(7, 30, 15, 'iron'); set(7, 30, 16, 'iron'); set(7, 31, 16, 'fR'); set(7, 32, 16, 'fW'); set(7, 33, 16, 'fG');
      // kamienice nad kanałem: niższe od wschodu, żeby nie zasłaniać kafla głównego
      seed(1606);
      const roof = ['terra', 'terra2'];
      palazzo({ x0: 2, x1: 12, y0: 1, y1: 7, h: 9, wall: 'stO', trim: 'trimW', shut: 'shutG', per: 3, R: 3, roof, chim: 1 });
      palazzo({ x0: 14, x1: 25, y0: 1, y1: 7, h: 10, wall: 'stP', trim: 'trimW', shut: 'shutB', per: 3, R: 3, roof, chim: 1 });
      palazzo({ x0: 27, x1: 37, y0: 1, y1: 7, h: 9, wall: 'stY', trim: 'trimW', shut: 'shutG', per: 3, R: 3, roof, chim: 1 });
      palazzo({ x0: 2, x1: 11, y0: 12, y1: 18, h: 12, wall: 'stY', trim: 'trimW', shut: 'shutG', per: 3, R: 3, roof, chim: 1, shops: true });
      palazzo({ x0: 13, x1: 23, y0: 12, y1: 18, h: 11, wall: 'stO', trim: 'trimG', shut: 'shutG', per: 3, R: 3, roof, chim: 1, shops: true });
      palazzo({ x0: 25, x1: 37, y0: 12, y1: 18, h: 8, wall: 'stP', trim: 'trimW', shut: 'shutB', per: 3, R: 3, roof, chim: 0 });
      // most nad kanałem i łódki przycumowane w kanale
      B(19, 21, 8, 11, 1, 1, 'stoneS'); for (const x of [19, 21]) for (const y of [8, 11]) set(x, y, 2, 'stoneS');
      for (const x of [5, 30]) { B(x, x + 3, 9, 9, -1, 0, (a, b, z) => (z === -1 ? 'boatG' : a === x || a === x + 3 ? 'boatW' : 0)); }
      // osteria: szyld, kuchnia z parującym garnkiem, stoły na nabrzeżu
      for (let x = 26; x <= 36; x++) set(x, 18, 6, x % 2 ? 'wineR' : 'gold');
      for (let x = 26; x <= 36; x++) set(x, 19, 4, x % 2 ? 'awnB' : 'awnW');
      set(33, 15, topZ(33, 15) + 1, 'chim'); set(33, 15, topZ(33, 15) + 1, 'chimT'); chimney(33, 15, topZ(33, 15) + 1, true);
      B(28, 29, 20, 20, 1, 1, 'iron'); set(28, 20, 2, 'tomR'); set(29, 20, 2, 'napR');
      seed(52);
      for (const x of [31, 34, 37]) { set(x, 21, 1, 'wood'); set(x, 21, 2, (x % 2) ? 'awnB' : 'awnW'); person(x - 1, 21, 1); person(x + 1, 21, 1); }
      person(28, 21, 1, 'cWhite');
      // targ rybny: skrzynki z rybami, waga, rybacy
      for (let x = 13; x <= 23; x += 2) { set(x, 20, 1, 'wood'); set(x, 20, 2, ['pig2', 'napR', 'silo', 'pig1'][(x >> 1) % 4]); set(x, 21, 1, 'wood'); set(x, 21, 2, ['silo', 'pig2', 'napR'][(x >> 1) % 3]); }
      person(14, 19, 1, 'cYel'); person(18, 19, 1, 'cBlue'); person(22, 19, 1, 'cOrange');
      // łodzie rybackie przy nabrzeżu, dziobem w morze
      const hulls: Mat[] = ['boatB', 'boatR', 'boatG', 'boatB', 'boatW', 'boatR'];
      hulls.forEach((hm, i) => {
        const x = 16 + i * 4;
        B(x, x + 1, 23, 27, 0, 0, (a, b) => (b === 27 && a === x + 1 ? 0 : hm));
        set(x, 24, 1, 'boatW'); set(x + 1, 24, 1, 'boatW');
        if (i % 2 === 0) { set(x, 25, 1, 'wood2'); set(x, 25, 2, 'wood2'); set(x, 25, 3, 'boatW'); } else set(x + 1, 26, 1, 'rope');
      });
      // bitwy na nabrzeżu i latarnie
      for (const x of [15, 27, 38]) set(x, 22, 1, 'iron');
      for (const x of [12, 25]) { B(x, x, 19, 19, 1, 4, 'kioskT'); set(x, 19, 5, 'globe'); light({ x: x + 0.5, y: 19.5, z: 5, r: 12, c: WARM, p: 0.9 }); }
      light({ x: 31, y: 20, z: 3, r: 10, c: WARM, p: 0.9 });
    });
  }

  /* ---------- Val d'Orcia i Siena: pici i panforte, na południe od miasta ---------- */
  // Działka (2, 1). Lokalnie: x rośnie na południe, y na zachód. Działka stoi przed ścianą +x kafla głównego, gdzie jest
  // przekrój piwnicy trattorii: kolumna przy (x, y) zasłania go, gdy jest wyższa niż x + 3, ale tylko dla y ≤ x + 4.
  // Dlatego z tyłu (małe x) są niskie wzgórza Val d'Orcia z polami, białą drogą, cyprysami i podere, gdzie lepi się pici,
  // a z przodu Siena: mur z bramą, Palazzo Pubblico, Torre del Mangia od zachodu, Campo w kształcie muszli i sklep z panforte.
  // W rzeczywistości Val d'Orcia leży na południe od Sieny; działka odwraca tę kolejność, żeby nie zasłonić piwnicy.
  function buildSiena() {
    const cap = (x: number, y: number, h: number) => (y <= x + 4 ? Math.min(h, x + 3) : h);
    const roadY = (x: number) => 20 + 5 * Math.sin(x / 4) * (1 - x / 23);
    const road = (x: number, y: number) => x <= 23 && Math.abs(y - roadY(x)) < 1.1;
    const HH = (x: number, y: number) => (x > 21 ? 0 : Math.max(0, cap(x, y, Math.round(1.8 + 1.6 * Math.sin(y / 4.5 + x / 9) + 1.3 * Math.cos(x / 3.5 - y / 8)))));
    const FIELD: Mat[] = ['riceY1', 'riceY2', 'stubble', 'grass2', 'stubble2', 'grass3'];
    const field = (x: number, y: number) => FIELD[(h3((x + ((y * 0.3) | 0)) / 6 | 0, y >> 3, 12) * FIELD.length) | 0];
    const PX = 8, PY = 27;
    // podstawa działki należy do Sieny (od niej etykieta działki), wzgórza i pola do Val d'Orcia
    plot(2, 1, T.siena, (x, y) => {
      if (x >= 24) return x === 24 ? 'cBrick2' : 'stoneL';
      return road(x, y) ? 'aia' : field(x, y);
    }, () => {
      // wzgórza z polami pszenicy, ściernisk i łąk; biała droga wije się do bramy
      tag(T.orcia);
      const hb = HH(PX, PY) + 1;
      for (let y = 0; y < SAT; y++) for (let x = 0; x <= 23; x++) {
        set(x, y, 0, road(x, y) ? 'aia' : field(x, y));
        let h = HH(x, y);
        if (x >= PX - 3 && x <= PX + 6 && y >= PY - 4 && y <= PY + 4) h = hb;   // płaski szczyt pod podere
        const top: Mat = road(x, y) ? 'aia' : field(x, y);
        for (let z = 1; z <= h; z++) set(x, y, z, z === h ? top : 'soil');
      }
      // cyprysy wzdłuż drogi i pojedyncze na grzbietach
      const cypress = (x: number, y: number, hgt: number) => {
        const z0 = topZ(x, y), zt = Math.min(z0 + hgt, cap(x, y, 99));
        if (zt <= z0 + 2) return;
        set(x, y, z0 + 1, 'trunk'); for (let z = z0 + 2; z <= zt; z++) set(x, y, z, z % 2 ? 'tree2' : 'tree1');
      };
      for (let x = 1; x <= 22; x += 3) cypress(x, Math.round(roadY(x)) + (x % 2 ? 2 : -2), 7);
      for (const [x, y] of [[4, 34], [15, 33], [18, 6], [12, 2], [2, 28]]) cypress(x, y, 6);
      // podere: kamienny dom z czerwonym dachem, przed nim stół, przy którym sfoglina wałkuje pici
      palazzo({ x0: PX - 2, x1: PX + 3, y0: PY - 3, y1: PY + 3, h: hb + 5, wall: 'stC', trim: 'stoneL', shut: 'shutB', per: 3, R: 3, chim: 1 });
      B(PX - 2, PX + 3, PY - 3, PY + 3, 1, hb, 'soil');
      B(PX + 5, PX + 6, PY - 1, PY + 1, hb + 1, hb + 1, 'wood');
      for (const y of [PY - 1, PY, PY + 1]) set(PX + 5, y, hb + 2, 'dust');
      set(PX + 6, PY, hb + 2, 'gzR'); seed(41); person(PX + 7, PY, hb + 1, 'cWhite'); person(PX + 4, PY + 2, hb + 1, 'cBlue');
      // bele słomy na ściernisku
      for (const [x, y] of [[14, 30], [17, 27], [11, 36]]) { const z = topZ(x, y) + 1; B(x, x + 1, y, y, z, z + 1, (a, b, zz) => ((a + zz) % 2 ? 'riceY1' : 'riceY2')); }

      // Siena: mur z krenelażem i bramą, na którą wychodzi biała droga
      tag(T.siena);
      for (let y = 0; y < SAT; y++) {
        const gate = y >= 19 && y <= 21;
        for (let z = 1; z <= 6; z++) {
          if (gate && z <= 3) continue;
          if (z === 6 && y % 2) continue;
          set(24, y, z, gate && z === 4 ? 'trav' : h3(y, z, 3) < 0.5 ? 'cBrick' : 'cBrick2');
        }
      }
      // Palazzo Pubblico: parter z kamienia, wyżej cegła z oknami, krenelaż
      B(25, 29, 10, 31, 1, 10, (x, y, z) => {
        const face = x === 29 || y === 10 || y === 31;
        if (z === 10) return face && (x + y) % 2 ? 'cBrick' : face ? 0 : 'cBrick2';
        if (!face) return 'cBrick2';
        const a = x === 29 ? y : x;
        if (z <= 3) return z <= 2 && a % 4 === 0 ? 'arcade' : 'trav';
        return (z === 5 || z === 8) && a % 3 === 1 ? 'winD' : z === 4 ? 'trav' : 'cBrick';
      });
      // Torre del Mangia: smukła ceglana wieża, na szczycie biała korona z dzwonem
      // (niższa niż w rzeczywistości: wyżej zasłaniałyby ją szyldy dań z kafla głównego)
      for (let z = 1; z <= 22; z++) B(25, 27, 32, 34, z, z, (x, y) => (z >= 18 && z <= 20 && (x === 26 || y === 33) ? 'slit' : h3(x, y, z) < 0.5 ? 'cBrick' : 'brickR'));
      B(24, 28, 31, 35, 23, 23, 'trav'); B(25, 27, 32, 34, 24, 25, (x, y) => (x === 26 && y === 33 ? 'bronze' : (x + y) % 2 ? 'trav' : 0));
      B(26, 26, 33, 33, 26, 27, 'trav');
      // Campo: muszla z cegły w jodełkę, dziewięć klinów z trawertynowymi liniami, Fonte Gaia
      for (let y = 6; y <= 36; y++) for (let x = 30; x <= 39; x++) {
        const d = Math.hypot(x - 29, y - 21), a = Math.atan2(y - 21, x - 29) / (Math.PI / 9);
        if (d > 15) continue;
        const line = (d > 4 && Math.abs(a - Math.round(a)) * d * (Math.PI / 9) < 0.28) || Math.abs(d - 14.5) < 0.5;
        set(x, y, 0, line ? 'trav' : (x + y) % 2 ? 'cBrick' : 'brickR');
      }
      B(36, 37, 20, 23, 1, 1, (x, y) => (x === 36 && y >= 21 && y <= 22 ? 'water' : 'trav')); B(37, 37, 20, 23, 2, 2, 'trav');
      // kamienice od wschodu i od zachodu, w zachodniej sklep z panforte
      seed(1260);
      palazzo({ x0: 31, x1: 38, y0: 0, y1: 5, h: 9, wall: 'cBrick2', trim: 'trav', shut: 'shutG', per: 3, R: 3, chim: 1, shops: true });
      palazzo({ x0: 31, x1: 38, y0: 35, y1: 39, h: 8, wall: 'stO', trim: 'trav', shut: 'shutG', per: 3, R: 3, chim: 1 });
      for (let x = 32; x <= 37; x++) { set(x, 35, 4, x % 2 ? 'gold' : 'wineR'); if (x >= 33 && x <= 35) for (let z = 1; z <= 2; z++) set(x, 35, z, 'shop'); }
      // stragan z krążkami panforte: ciemne (panpepato) i białe od cukru pudru (Margherita)
      B(33, 35, 31, 32, 1, 1, 'wood');
      for (const [x, y, w2] of [[33, 31, 1], [34, 31, 0], [35, 31, 1], [33, 32, 0], [35, 32, 0]]) set(x, y, 2, w2 ? 'tip' : 'choc2');
      seed(64);
      for (let i = 0; i < 14; i++) {
        const x = 30 + ((rnd() * 9) | 0), y = 8 + ((rnd() * 26) | 0);
        if (!get(x, y, 1) && !get(x + 1, y, 1) && !get(x, y + 1, 1)) person(x, y, 1);
      }
      person(34, 33, 1, 'cWhite');
      for (const [x, y] of [[30, 8], [30, 34], [39, 14], [39, 28]]) { B(x, x, y, y, 1, 4, 'kioskT'); set(x, y, 5, 'globe'); light({ x: x + 0.5, y: y + 0.5, z: 5, r: 12, c: WARM, p: 0.9 }); }
      light({ x: 34, y: 34, z: 3, r: 9, c: WARM, p: 0.9 }); light({ x: PX + 5, y: PY, z: hb + 3, r: 9, c: WARM, p: 0.9 });
    });
  }

  /* ---------- Maremma: pastwisko z bydłem maremmana, butteri, owce i dojrzewalnia pecorino, na południowy zachód ---------- */
  // Działka (2, 2), przedni róg planszy: nic jej nie zasłania, ale wysokie rzeczy przy tylnym rogu (małe x i y) zakryłyby
  // przedni róg kafla głównego, więc tam są tylko niskie wzgórza z makią. Od zachodu (duże y) wybrzeże: piniowy las na
  // wydmach i morze, widoczne w przekroju ściany y = 39. Pośrodku pastwisko z szarym bydłem i butteri na koniach, z przodu od
  // wschodu casale z serowarnią, owce z pasterzem i psem; dojrzewalnia pecorino w przekroju ściany x = 39. Po obrocie o 180°
  // działka trafia do górnego rogu, gdzie płótno ucina powyżej z ≈ 21 przy przednim rogu, więc nic nie jest wyższe niż 14.
  function buildMaremma() {
    const SEA = 32;
    const dune = (y: number) => y >= 27 && y < SEA;
    const pasture = (x: number, y: number) => x >= 12 && x <= 25 && y >= 2 && y <= 22;
    const track = (x: number, y: number) => (x === 26 || x === 27) && y <= 26;
    // wzgórza z makią przy tylnym rogu: niskie, opadają w stronę pastwiska
    const HM = (x: number, y: number) => (x > 10 || y > 21 ? 0 : Math.max(0, Math.round((1.8 + 1.4 * Math.sin(y / 3.4 + x / 6) + Math.cos(x / 2.6)) * (1 - x / 11))));
    plot(2, 2, T.maremma, (x, y) => {
      if (dune(y)) return h3(x, y, 3) < 0.2 ? 'scrub2' : (x + y) % 3 ? 'sand' : 'sand2';
      if (track(x, y)) return 'aia';
      if (y >= 22) return h3(x, y, 5) < 0.4 ? 'scrub1' : 'grass3';
      return pasture(x, y) ? (h3(x, y, 6) < 0.15 ? 'flowY' : grass(x, y)) : h3(x, y, 9) < 0.35 ? 'scrub1' : grass(x, y);
    }, () => {
      const [ox0, oy0] = origin();
      // morze: przekrój na ścianie y = 39 i od frontu x = 39
      for (let y = SEA; y < SAT; y++) for (let x = 0; x < SAT; x++) {
        const k = h3(x, y, 1);
        set(x, y, 0, 0);
        for (let z = -1; z >= -6; z--) set(x, y, z, z === -1 ? (k < 0.3 ? 'sea3' : k < 0.75 ? 'sea1' : 'seaS') : z >= -3 ? 'sea2' : z === -4 ? 'sand' : 'sand2');
        livSea.push([x + ox0, y + oy0]);
      }
      // wydmy
      for (let y = 27; y < SEA; y++) for (let x = 0; x < SAT; x++) {
        const h = Math.round(1.2 * Math.sin(x / 3 + y) + (y === 29 || y === 30 ? 1 : 0));
        for (let z = 1; z <= h; z++) set(x, y, z, z === h && h3(x, y, 4) < 0.25 ? 'scrub2' : 'sand');
      }
      // dojrzewalnia w przekroju ściany x = 39: kamienne sklepienia, drewniane półki z krążkami pecorino, serowar
      const cellar = (u: number, z: number): Mat => {
        const b = u % 8;
        if (u === 0 || u === SEA - 1 || b === 0 || z === -1 || (z === -2 && (b === 1 || b === 7))) return h3(u, z, 5) < 0.5 ? 'stoneS' : 'wallS';
        if (z === -6) return (u + z) % 2 ? 'stoneL' : 'colS2';
        if (z === -2 && b === 4) return 'tunLight';
        if (u >= 17 && u <= 18) return z === -5 ? 'pInk' : z === -4 ? 'cWhite' : z === -3 ? 'skin' : 'tunD';
        if (z === -5 || z === -3) return b >= 2 && b <= 6 ? 'wood' : 'tunD';
        if (z === -4 || z === -2) return b >= 2 && b <= 6 ? (h3(u, z, 8) < 0.15 ? 'parmI' : z === -2 || u > 20 ? 'parmR' : 'realW') : 'tunD';
        return 'tunD';
      };
      for (let u = 0; u < SEA; u++) for (let z = -6; z <= -1; z++) set(SAT - 1, u, z, cellar(u, z));
      // wzgórza z makią, dęby korkowe na zboczach
      for (let y = 0; y < SAT; y++) for (let x = 0; x < SAT; x++) {
        const h = HM(x, y);
        for (let z = 1; z <= h; z++) set(x, y, z, z === h ? (h3(x, y, z) < 0.5 ? 'scrub1' : 'scrub2') : h3(x, y, z) < 0.5 ? 'rock' : 'soil');
      }
      for (const [x, y] of [[2, 4], [5, 12], [3, 19], [8, 7], [1, 23], [9, 16]]) {
        const z0 = topZ(x, y);
        set(x, y, z0 + 1, 'wood2'); set(x, y, z0 + 2, 'wood2');
        B(x - 1, x + 1, y - 1, y + 1, z0 + 3, z0 + 4, (a, b, z) => (z === z0 + 4 && a !== x && b !== y ? 0 : h3(a, b, z) < 0.5 ? 'olive1' : 'tree3'));
      }
      // pinie na wydmach: wysoki pień i płaska korona jak parasol
      for (const [x, y] of [[4, 29], [12, 30], [20, 29], [28, 30], [35, 29]]) {
        const z0 = topZ(x, y), zc = z0 + 6 + (x % 2);
        for (let z = z0 + 1; z < zc; z++) set(x, y, z, 'trunk');
        B(x - 2, x + 2, y - 2, y + 2, zc, zc + 1, (a, b, z) => {
          const d = Math.abs(a - x) + Math.abs(b - y);
          return d > 3 || (z === zc + 1 && d > 2) ? 0 : h3(a, b, z) < 0.5 ? 'tree2' : 'tree1';
        });
      }
      // ogrodzenie pastwiska z bramą od strony drogi
      for (let x = 12; x <= 25; x++) for (const y of [2, 22]) { set(x, y, 1, 'wood'); if (x % 3 === 0) set(x, y, 2, 'wood2'); }
      for (let y = 2; y <= 22; y++) for (const x of [12, 25]) { if (x === 25 && y >= 10 && y <= 12) continue; set(x, y, 1, 'wood'); if (y % 3 === 2) set(x, y, 2, 'wood2'); }
      // bydło maremmana: szare, ciemniejszy przód, duże jasne rogi z ciemnymi końcami
      const cow = (x: number, y: number, dir: number, graze: boolean) => {
        const p = (i: number, j: number): [number, number] => (dir ? [x + j, y + i] : [x + i, y + j]);
        for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
          const [cx, cy] = p(i, j);
          if (i === 0 || i === 3) set(cx, cy, 1, 'pig1');
          set(cx, cy, 2, 'silo'); set(cx, cy, 3, i === 3 ? 'silo' : 'pig2');
        }
        const [hx, hy] = p(4, 0), [nx, ny] = p(5, 0), [lx, ly] = p(4, -1), [rx, ry] = p(4, 1), [lt, lu] = p(4, -2), [rt, ru] = p(4, 2);
        const hz = graze ? 2 : 3;
        set(hx, hy, hz, 'silo'); set(nx, ny, hz, 'pig1');
        set(lx, ly, hz + 1, 'colS'); set(rx, ry, hz + 1, 'colS'); set(lt, lu, hz + 2, 'colS2'); set(rt, ru, hz + 2, 'colS2');
        const [tx, ty] = p(-1, 1); set(tx, ty, 2, 'pig1');
      };
      cow(14, 5, 0, true); cow(19, 9, 1, false); cow(14, 14, 0, false); cow(20, 17, 0, true); cow(15, 19, 1, true);
      B(16, 18, 11, 11, 1, 1, 'stoneL'); set(17, 11, 1, 'water');
      // buttero na koniu pod pastwiskiem: brązowy koń, ciemna kurtka, czarny kapelusz, długi kij (uncino)
      const horse = (x: number, y: number) => {
        for (let i = 0; i < 4; i++) { if (i === 0 || i === 3) set(x + i, y, 1, 'choc'); set(x + i, y, 2, 'barr1'); }
        set(x + 4, y, 3, 'barr1'); set(x + 4, y, 2, 'choc'); set(x - 1, y, 2, 'pInk');
        person(x + 1, y, 3, 'cGreen'); set(x + 1, y, 6, 'pInk');
        for (let k = 0; k <= 3; k++) set(x + 2 + (k >> 1), y + 1, 4 + k, 'wood2');
      };
      horse(20, 4);
      // casale z serowarnią: kamienny dom, szyld, przed drzwiami stół z krążkami sera
      seed(1996);
      palazzo({ x0: 29, x1: 37, y0: 2, y1: 11, h: 8, wall: 'stC', trim: 'stoneL', shut: 'shutG', per: 3, R: 3, chim: 1 });
      for (let x = 30; x <= 36; x++) set(x, 11, 6, x % 2 ? 'gold' : 'wineR');
      for (let x = 32; x <= 33; x++) for (let z = 1; z <= 3; z++) set(x, 11, z, 'door');
      B(34, 36, 13, 13, 1, 1, 'wood'); for (const x of [34, 35, 36]) set(x, 13, 2, x === 35 ? 'parmI' : 'parmR');
      person(35, 14, 1, 'cWhite');
      // owce z pasterzem i białym psem (pastore maremmano)
      seed(77);
      for (let i = 0; i < 16; i++) {
        const x = 29 + ((rnd() * 10) | 0), y = 14 + ((rnd() * 11) | 0);
        if (get(x, y, 1) || get(x + 1, y, 1)) continue;
        set(x, y, 1, 'butt2'); set(x + 1, y, 1, 'butt2'); set(x, y, 2, 'butt'); set(x + 1, y, 2, 'butt'); set(x + 2, y, 2, i % 4 ? 'butt2' : 'pInk');
      }
      person(31, 24, 1, 'cOrange'); set(30, 24, 1, 'wood2'); set(30, 24, 2, 'wood2'); set(30, 24, 3, 'wood2');
      set(33, 26, 1, 'heron'); set(34, 26, 1, 'heron'); set(35, 26, 2, 'heron');
      light({ x: 33, y: 12, z: 4, r: 10, c: WARM, p: 0.9 });
    });
  }

  /* ---------- ruch (współrzędne kafla głównego) ---------- */
  const WALK = [
    [80, 46, 80, 116, 3.6], [84, 116, 84, 70, 3], [64, 72, 118, 72, 4], [118, 76, 64, 76, 3.2], [64, 112, 118, 112, 4.4], [100, 48, 100, 116, 3.4],
    [19, 44, 19, 97, 3], [22, 116, 22, 44, 3.8], [28, 92, 28, 116, 2.6], [30, 116, 62, 116, 3.2], [38, 90, 62, 90, 2.8], [62, 91, 38, 91, 3.6],
    [80, 6, 80, 40, 2.6], [105, 32, 105, 43, 2.2], [110, 46, 86, 46, 3],
  ];
  const PIGEONS = Array.from({ length: 16 }, (_, i) => [70 + ((h3(i, 5, 1) * 12) | 0), 98 + ((h3(i, 9, 2) * 10) | 0)]);
  function actors(t: number) {
    const o: number[] = [];
    WALK.forEach((p, i) => {
      const len = Math.abs(p[2] - p[0]) + Math.abs(p[3] - p[1]), s = (t * p[4] + i * 13.7) % (len * 2), u = (s < len ? s : len * 2 - s) / len;
      const x = Math.round(p[0] + (p[2] - p[0]) * u), y = Math.round(p[1] + (p[3] - p[1]) * u);
      o.push(x, y, 1, i % 3 ? M.pInk : M.jeans, x, y, 2, i === 13 ? M.cWhite : M[COATS[(i * 3) % COATS.length]], x, y, 3, i % 4 === 3 ? M.skin2 : M.skin);
    });
    // dwa rowery
    for (let i = 0; i < 2; i++) {
      const u = (t * (7 + i * 2) + i * 50) % 130, x = Math.round(i ? 124 - u : u - 6), y = i ? 118 : 108;
      if (x >= 18 && x < N - 1) o.push(x, y, 1, M.iron, x + 1, y, 1, M.iron, x + (i ? 1 : 0), y, 2, M[COATS[i * 4 + 2]], x + (i ? 1 : 0), y, 3, M.skin);
    }
    // gołębie na placu
    const cp = t % 15, fly = cp < 3.4 ? cp / 3.4 : -1;
    PIGEONS.forEach(([x, y], i) => {
      if (fly >= 0) {
        const a = i * 0.9 + fly * 5, rr = (3 + (i % 4) * 1.6) * Math.sin(fly * Math.PI);
        o.push(Math.round(x + Math.cos(a) * rr), Math.round(y + Math.sin(a) * rr * 0.6), 1 + Math.round(Math.sin(fly * Math.PI) * (5 + (i % 5) * 1.5)), ((t * 8 + i) | 0) % 2 ? M.pig2 : M.pig1);
      } else o.push(x, y, 1, ((t * 2 + i * 0.37) | 0) % 9 === 0 ? M.pig2 : M.pig1);
    });
    // jaskółki wokół kopuły i dzwonnicy
    for (let i = 0; i < 7; i++) {
      const a = t * (0.5 + i * 0.06) + i * 1.3, dome = i < 5, rr = dome ? 19 + (i % 4) * 2 : 8 + i;
      const x = Math.round((dome ? AX : 68.5) + Math.cos(a) * rr), y = Math.round((dome ? DY : 79.5) + Math.sin(a) * rr);
      if (x >= 0 && y >= 0 && x < N && y < N) o.push(x, y, (dome ? 46 : 52) + (i % 4) * 4 + Math.round(Math.sin(t * 1.3 + i) * 2), M.pig1);
    }
    return o;
  }

  // ruch na działce (współrzędne świata)
  function plotActors(t: number, o: number[]) {
    const rx = SLOT[2], ry = SLOT[0];
    // trójkołowiec ze słomą na białej drodze
    const u = (t * 3) % 66, fwd = u < 33, px = Math.round(fwd ? 2 + u : 68 - u), cab = fwd ? px + 2 : px;
    for (let i = 0; i < 3; i++) { const x = rx + px + i; o.push(x, ry + 30, 1, M.cGreen, x, ry + 30, 2, px + i === cab ? M.shop : M.riceY1); }
    o.push(rx + cab, ry + 30, 3, M.cGreen);
    // hodowca przy ogrodzeniu
    const v = (t * 1.1) % 30, fy = Math.round(v < 15 ? 5 + v : 35 - v);
    o.push(rx + 25, ry + fy, 1, M.jeans, rx + 25, ry + fy, 2, M.cBlue, rx + 25, ry + fy, 3, M.cYel);
    // jaskółki nad pastwiskiem
    for (let i = 0; i < 4; i++) { const a = t * (0.6 + i * 0.1) + i * 1.6; o.push(Math.round(rx + 13 + Math.cos(a) * (6 + i * 2)), Math.round(ry + 14 + Math.sin(a) * (6 + i * 2)), 9 + i * 2, M.pig1); }
    // Livorno: odblaski na morzu i kuter wracający do portu
    for (const [x, y] of livSea) if ((((x - t * 3) % 13) + 13) % 13 < 1 && h3(x, y, 2) < 0.5) o.push(x, y, -1, M.glint);
    const lx0 = SLOT[1], ly0 = SLOT[2], bu = (t * 1.6) % 48, bx = Math.round(bu < 24 ? 15 + bu : 63 - bu);
    for (let j = 0; j < 5; j++) for (const dx of [0, 1]) { const x = lx0 + bx + dx, y = ly0 + 31 + j; if (j === 0 && dx === 1) continue; o.push(x, y, 0, j === 0 ? M.boatW : M.boatR); if (j === 2) o.push(x, y, 1, M.boatW, x, y, 2, M.boatW); }
    o.push(lx0 + bx, ly0 + 34, 1, M.cYel);
    // Siena: jaskółki wokół Torre del Mangia
    for (let i = 0; i < 5; i++) { const a = t * (0.7 + i * 0.08) + i * 1.25, r = 4 + i * 1.5; o.push(Math.round(SLOT[2] + 26 + Math.cos(a) * r), Math.round(SLOT[1] + 33 + Math.sin(a) * r), 20 + (i % 3) * 3 + Math.round(Math.sin(t + i) * 2), M.pig1); }
    // Colonnata: ciężarówka zwozi blok marmuru z kamieniołomu na placyk i wraca pusta
    const cx0 = SLOT[0], cy0 = SLOT[2], cu = (t * 2.5) % 24, down = cu < 12, tx = Math.round(down ? 9 + cu : 33 - cu);
    for (let i = 0; i < 4; i++) for (const y of [23, 24]) {
      const x = cx0 + tx + i, cab = down ? i === 3 : i === 0;
      o.push(x, cy0 + y, 1, M.iron);
      if (cab) o.push(x, cy0 + y, 2, M.cOrange, x, cy0 + y, 3, M.cOrange);
      else if (down && i !== (down ? 0 : 3)) o.push(x, cy0 + y, 2, M.statW);
    }
    // Maremma: buttero na koniu jedzie wzdłuż pastwiska i z powrotem
    const mx0 = SLOT[2], my0 = SLOT[2], mu = (t * 2.2) % 56, mf = mu < 28, hx = Math.round(mf ? 1 + mu : 57 - mu), y = my0 + 24;
    for (let i = 0; i < 4; i++) { const x = mx0 + hx + i; if (i === 0 || i === 3) o.push(x, y, 1, M.choc); o.push(x, y, 2, M.barr1); }
    const head = mx0 + hx + (mf ? 4 : -1), tail = mx0 + hx + (mf ? -1 : 4), rd = mx0 + hx + (mf ? 2 : 1);
    o.push(head, y, 2, M.choc, head, y, 3, M.barr1, tail, y, 2, M.pInk, rd, y, 3, M.jeans, rd, y, 4, M.cRed, rd, y, 5, M.skin, rd, y, 6, M.pInk);
  }

  buildGround(); buildDuomo(); buildCampanile(); buildBaptistery(); buildCity(); buildFood(); buildPeople();
  buildChiana(); buildColonnata(); buildLivorno(); buildSiena(); buildMaremma();
  return { actors, plotActors };
}

export const FIRENZE: City = {
  id: 'firenze', name: 'Firenze', label: 'FIRENZE',
  lede: 'The board puts Piazza del Duomo in the middle, with a tripe cart, a trattoria, a wine window and a bakery around it. Five plots are built: the Val di Chiana to the south-east, with the white cattle behind bistecca alla fiorentina, Colonnata to the north-west, where lard cures in marble tubs, the port of Livorno to the west, home of cacciucco, to the south Siena with its panforte and the Val d’Orcia, where pici are rolled by hand, and to the south-west the Maremma, with cattle herders on horseback and a farm where pecorino ages.',
  alt: 'Isometric pixel-art model of Florence: the cathedral with its red-tiled dome, the bell tower and the octagonal baptistery in white, green and pink marble, houses with terracotta roofs, a lampredotto cart, trattoria tables, a wine window and a bakery. Next to it, a plot with white Chianina cattle in a pasture, a farmhouse, cypresses and olive trees, a plot with a white marble quarry, a stone village and a cellar of marble tubs filled with cured lard, a port with fishing boats, a fish market, an osteria and a red-brick fortress by the sea, and a plot with rolling wheat hills, cypresses and a farmhouse in front of a walled brick town with a tall tower and a shell-shaped square, and a coastal plot with grey long-horned cattle, a herder on horseback, sheep, umbrella pines on the dunes and a cellar of cheese wheels on wooden shelves.',
  dishes: ['bistecca-fiorentina', 'lampredotto', 'ribollita', 'pappa-al-pomodoro', 'lardo-di-colonnata', 'cacciucco', 'pici', 'panforte', 'pecorino-toscano'],
  sparkle: [50, 30, 71],
  // Tylko miejsca związane z jedzeniem. Katedra, dzwonnica, baptysterium i kamienice są scenografią: bez tagów, bez opisów.
  tags: [
    { id: 'lampredotto', name: 'Lampredotto cart', text: 'A tripe seller’s kiosk with the pot on the boil. Lampredotto is the fourth stomach of the cow, served in a roll.', dishes: ['lampredotto'], more: [
      ['The cut', 'The abomasum, the fourth stomach of the cow, boiled in broth with vegetables and herbs.'],
      ['The roll', 'The top half of the bun is dipped in the cooking broth: that is “bagnato”. A parsley green sauce and chili oil go on top.'],
      ['Where', 'Trippai and lampredottai sell it from carts and kiosks all over town.']],
      src: [['Atlas Obscura', 'https://atlasobscura.com/foods/lampredotto-sandwich-made-with-cows-fourth-stomach'], ['MICHELIN Guide', 'https://guide.michelin.com/en/article/travel/florence-street-food-guide-4-must-try-local-bites'], ['Juls’ Kitchen', 'https://en.julskitchen.com/tuscany/lampredotto-the-florentine-street-food']] },
    { id: 'trattoria', name: 'Trattoria', text: 'A trattoria with the grill lit and wine in the cellar. The steak is the fiorentina: a cut of Chianina beef, on the bone.', dishes: ['bistecca-fiorentina', 'ribollita', 'pappa-al-pomodoro'], more: [
      ['Also here', 'Ribollita and pappa al pomodoro, two dishes built on stale Tuscan bread.']],
      src: [['Visit Tuscany: Chianina', 'https://www.visittuscany.com/en/flavors/chianina/'], ['Visit Tuscany: Tuscan bread', 'https://www.visittuscany.com/en/flavors/tuscan-bread-dop/']] },
    { id: 'buchetta', name: 'Buchetta del vino', text: 'A wine window: a small opening in a palace wall, sized for a flask in its straw basket. Families with vineyards sold their own wine through it, straight to the street.', more: [
      ['Since', 'Wine windows go back to 1559, when Cosimo I de’ Medici allowed people to sell wine directly from their homes.'],
      ['How many', 'Counts for Florence run from more than 150 to about 170. There is no official list.'],
      ['Today', 'An association, Buchette del Vino, has looked after them since 2015. Some are in use again, for wine, coffee or gelato.']],
      src: [['Smithsonian Magazine', 'https://www.smithsonianmag.com/smart-news/wine-windows-florence-medieval-disease-180975517/'], ['Buchette del Vino', 'https://buchettedelvino.org/home%2520eng/who-%2526-what.html'], ['Visit Tuscany', 'https://www.visittuscany.com/en/ideas/the-wine-windows-of-florence/']] },
    { id: 'forno', name: 'Forno · bakery', text: 'A bakery with Tuscan bread in the baskets: bread made without salt.', dishes: ['ribollita', 'pappa-al-pomodoro'], more: [
      ['The bread', 'Pane Toscano has been a PDO since March 2016. It is raised with sourdough, and the wheat and flour come from Tuscany.'],
      ['In the pot', 'It goes hard quickly, and the stale bread is the base of ribollita, pappa al pomodoro and panzanella.'],
      ['Why no salt', 'The stories differ: Pisa cutting off or taxing the salt trade, or a salt tax in medieval Florence.']],
      src: [['Visit Tuscany: Tuscan bread', 'https://www.visittuscany.com/en/flavors/tuscan-bread-dop/'], ['Regulation (EU) 2016/303', 'https://www.legislation.gov.uk/eur/2016/303'], ['Great Italian Chefs', 'https://www.greatitalianchefs.com/features/pane-sciocco-tuscan-bread']] },
    { id: 'chianina', name: 'Val di Chiana · Chianina cattle', text: 'The white cattle of the Valdichiana, the valley the breed is named after. This is where bistecca alla fiorentina starts.', dishes: ['bistecca-fiorentina'], more: [
      ['The breed', 'Chianina cattle are white, tall and among the largest. Their home provinces are Arezzo, Siena and Pisa.'],
      ['The label', 'Vitellone Bianco dell’Appennino Centrale, a PGI since 1998, covers three breeds: Chianina, Marchigiana and Romagnola. The cattle are 12 to 24 months old.'],
      ['On the plate', 'The fiorentina is cut from Chianina and comes on the bone.']],
      src: [['Visit Tuscany: Chianina', 'https://www.visittuscany.com/en/flavors/chianina/'], ['Visit Tuscany: Vitellone Bianco', 'https://www.visittuscany.com/en/flavors/white-central-apennine-steer/'], ['GOV.UK: protected names', 'https://www.gov.uk/protected-food-drink-names/vitellone-bianco-dellappennino-centrale'], ['Google Arts & Culture', 'https://artsandculture.google.com/story/2QXhga2-FhkA8A']] },
    { id: 'orcia', name: 'Val d’Orcia · pici', text: 'Wheat hills, cypresses along a white road, and a farmhouse table where pici are rolled by hand.', dishes: ['pici'], more: [
      ['The dough', 'Flour and water, no egg. The dough is cut into strips and each strip is rolled by hand into a thick, uneven string.'],
      ['Where', 'The province of Siena, above all the Val d’Orcia and the Val di Chiana.'],
      ['The sauce', 'Classic with aglione, the big local garlic, cooked in tomato. Another old way is with fried breadcrumbs: pici con le briciole.']],
      src: [['Visit Tuscany: pici all’aglione', 'https://www.visittuscany.com/en/recipes/pici-allaglione'], ['Wikipedia: Pici', 'https://en.wikipedia.org/wiki/Pici'], ['Juls’ Kitchen', 'https://en.julskitchen.com/first-course/fresh-pasta/fresh-pasta-pici-aglione-valdorcia']] },
    { id: 'siena', name: 'Siena · panforte', text: 'The Campo under the Torre del Mangia, and a stall with rounds of panforte: a dense cake of honey, almonds, candied fruit and spices.', dishes: ['panforte'], more: [
      ['Inside', 'Almonds, honey, sugar, candied orange, a little flour and spices, baked on a sheet of wafer paper.'],
      ['Dark and white', 'The older, spicier dark version was called panpepato. The white Margherita, under powdered sugar, is dated to 1879 and Queen Margherita’s visit to Siena.'],
      ['The label', 'Panforte di Siena is a PGI, made in the province of Siena.']],
      src: [['Visit Tuscany: Panforte di Siena', 'https://www.visittuscany.com/en/flavors/panforte-di-siena-pgi/'], ['Italybite', 'https://italybite.it/en/blog/post/Panforte-from-Siena-history-and-varieties.html']] },
    { id: 'livorno', name: 'Livorno · cacciucco', text: 'The port of Livorno: fishing boats, a fish market on the quay and an osteria with cacciucco on the stove, a stew of many kinds of fish and shellfish.', dishes: ['cacciucco'], more: [
      ['Five fish', 'A local saying wants at least five kinds of fish in the pot, one for each c in cacciucco. Older recipes list many more.'],
      ['The base', 'Tomato, garlic, chili and wine. The cheap, bony fish from the day’s catch cook down first, then the rest goes in.'],
      ['On the plate', 'Served over toasted bread rubbed with garlic.']],
      src: [['Wikipedia: Cacciucco', 'https://en.wikipedia.org/wiki/Cacciucco'], ['Italy Magazine', 'https://italymagazine.com/featured-story/italian-fish-soup-cacciucco-alla-livornese'], ['Great Italian Chefs', 'https://greatitalianchefs.com/recipes/cacciucco-recipe-tuscan-seafood-stew']] },
    { id: 'maremma', name: 'Maremma · pecorino', text: 'Tuscany’s south-west: grey Maremmana cattle and the butteri who herd them on horseback, sheep on the pasture, and a farm where pecorino ages on wooden shelves.', dishes: ['pecorino-toscano'], more: [
      ['The cheese', 'Pecorino Toscano is a PDO cheese made only from whole sheep’s milk, raw or heat-treated.'],
      ['Soft or aged', 'The soft tenero ages at least 20 days, the semi-hard stagionato at least four months.'],
      ['Where', 'All of Tuscany, plus a few neighbouring municipalities in Umbria and Lazio.'],
      ['The herd', 'Maremmana cattle are greyish white with large horns: lyre-shaped on the cows, crescent-shaped on the bulls. The butteri are the mounted herders who work them.']],
      src: [['Visit Tuscany: Pecorino Toscano', 'https://www.visittuscany.com/en/flavors/pdo-tuscan-pecorino/'], ['Wikipedia: Pecorino toscano', 'https://en.wikipedia.org/wiki/Pecorino_toscano'], ['Visit Tuscany: Maremmana', 'https://www.visittuscany.com/en/flavors/maremmana/'], ['Parco della Maremma', 'https://parco-maremma.it/en/?p=23458']] },
    { id: 'colonnata', name: 'Colonnata · lardo', text: 'A marble village in the Apuan Alps above Carrara. In its cellars, pork back fat cures in marble tubs called conche.', dishes: ['lardo-di-colonnata'], more: [
      ['The tubs', 'The conche are cut from local marble and rubbed with garlic. The fat goes in in layers with salt, black pepper, rosemary and garlic. Each maker adds their own spices.'],
      ['How long', 'At least six months in the tub before it can be sold.'],
      ['The label', 'A PGI since 2004. Only lard cured in Colonnata, a hamlet of Carrara, can carry the name.'],
      ['Who ate it', 'The quarrymen: a few slices on bread, carried up to the quarries.']],
      src: [['Slow Food: Ark of Taste', 'https://www.fondazioneslowfood.com/en/ark-of-taste-slow-food/colonnata-lard/'], ['Regulation (EC) 1856/2004', 'https://eur-lex.europa.eu/eli/reg/2004/1856/oj/eng'], ['Great Italian Chefs', 'https://greatitalianchefs.com/features/lardo-di-colonnata-hidden-treasure-in-the-apuan-alps']] },
  ],
  build,
};
