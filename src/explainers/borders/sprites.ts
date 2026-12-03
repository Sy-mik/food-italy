// Pikselowe ikonki 8-bit (12×12, Vespa 16×14). Litera = kolor z PAL, kropka = przezroczyste.
export const PAL: Record<string, string> = { k: '#2a1c12', w: '#fbf4e4', y: '#f6d769', Y: '#d9a514', b: '#2f6f86', g: '#7d8f2a', G: '#5b7a1e', O: '#d9822b', o: '#f2b25c',
  m: '#8f5d28', p: '#f1e2d2', r: '#c97b84', B: '#3d8fb0', R: '#b8321f', s: '#c58a4a', S: '#9c5a2c', P: '#b3437a', c: '#2f7ca3', t: '#2f6b58' };
export const SPR: Record<string, string[]> = {
  butter: ['............','............','....kkkkkkk.','...kyyyyyyk.','..kyyyyyyykk','.kkkkkkkkkYk','.kwwwwwwwkYk','.kwbbwbbwkYk','.kwwwwwwwkk.','.kkkkkkkkk..','............','............'],
  oil:    ['.....kk.....','.....kk.....','....kGGk....','....kggk....','...kggggk...','..kggggggk..','..kgwwwwgk..','..kgwOOwgk..','..kgwwwwgk..','..kggggggk..','..kggggggk..','...kkkkkk...'],
  lard:   ['............','...kkkkkk...','..kmmmmmmk..','..kkkkkkkk..','..kppppppk..','..kpwwwwpk..','..kpwrrwpk..','..kpwwwwpk..','..kppppppk..','..kppppppk..','...kkkkkk...','............'],
  rice:   ['............','............','....w.w.w...','...wwwwwww..','..wwwwwwwww.','.kkkkkkkkkkk','.kBBBBBBBBBk','..kBBBBBBBk.','...kBBBBBk..','....kkkkk...','............','............'],
  polenta:['............','............','...kkkkkk...','..kYYYYYYk..','.kYyyyyyyYk.','.kYyyyyyyYk.','.kkYYYYYYkk.','kmmkkkkkkmmk','kmmmmmmmmmmk','.kkkkkkkkkk.','............','............'],
  pasta:  ['............','............','..kkkkkkkk..','.kyYyYyYyYk.','kyYyYyYyYyYk','kYyYyYyYyYyk','kyYyYyYyYyYk','.kYyYyYyYyk.','..kkkkkkkk..','............','............','............'],
  egg:    ['....kkkk....','...kwwwwk...','..kwwwwwwk..','..kwwwwwwk..','.kwwyyyywwk.','.kwyYYYYywk.','.kwyYYYYywk.','.kwwyyyywwk.','..kwwwwwwk..','...kkkkkk...','............','............'],
  flour:  ['............','.....kk.....','....kwwk....','...kwwwwk...','..kwwwwwwk..','..kwwwwwwk..','.kwwwwwwwwk.','.kkkkkkkkkk.','.kbbbbbbbbk.','.kkkkkkkkkk.','............','............'],
  semola: ['.....k......','....kYk.k...','...kYk.kYk..','...kYkkYk...','....kYYk....','...kYkkYk...','....kYYk....','.....kk.....','.....k......','.....k......','............','............'],
  ball:   ['............','....kkkk....','..kkOOOOkk..','.kOOoOOOOOk.','.kOoOOOOOOk.','kOOOOOOOOOOk','kOOOOOOOOOOk','.kOOOOOOOOk.','.kOOOOOOOOk.','..kkOOOOkk..','....kkkk....','............'],
  cone:   ['.....kk.....','....kOOk....','....kOOk....','...kOoOOk...','...kOOOOk...','..kOoOOOOk..','..kOOOOOOk..','.kOOOOOOOOk.','.kOOOOOOOOk.','.kOOOOOOOOk.','..kkkkkkkk..','............'],
  fried:  ['............','............','...kkkkkk...','..kooooook..','.kOoOOOoOOk.','kOOOOoOOOOOk','.kOOOOOOoOk.','..kOOOOOOk..','...kkkkkk...','............','............','............'],
  q:      ['............','....kkkk....','...kwwwwk...','..kwwkkwwk..','..kkk.kwwk..','.....kwwk...','....kwwk....','....kwwk....','....kkkk....','....kwwk....','....kkkk....','............'],
  vespa:  ['................','...........kk...','............k...','............k...','....kkkk....k...','...kRRRRk..kRk..','...kkkkkkkkRRk..','..kRRRRRRRRRRk..','.kRRRRRRRRRRRk..','.kkkkRRRRRkkkk..','kwwwk.kkk.kwwwk.','kwkwk.....kwkwk.','kwwwk.....kwwwk.','.kkk.......kkk..']
};

const cache: Record<string, string> = {};
/** Ikonka jako data URL (piksel = 4 px), rysowana raz. */
export function spriteHref(name: string): string {
  if (cache[name]) return cache[name];
  const rows = SPR[name], s = 4, c = document.createElement('canvas');
  c.width = rows[0].length * s; c.height = rows.length * s;
  const x = c.getContext('2d')!;
  rows.forEach((row, j) => [...row].forEach((ch, i) => { if (PAL[ch]) { x.fillStyle = PAL[ch]; x.fillRect(i * s, j * s, s, s); } }));
  return (cache[name] = c.toDataURL());
}
/** <img> z ikonką; px = szerokość dla siatki 12 px. */
export function spriteImg(name: string, px = 24): string {
  const r = SPR[name];
  return `<img class="tb-px" alt="" src="${spriteHref(name)}" width="${(px * r[0].length) / 12}" height="${(px * r.length) / 12}">`;
}
