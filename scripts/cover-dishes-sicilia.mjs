// Dania Sycylii w stylu okładek (styl G, docs/STYL.md) → src/illustrations/cover/<id>.svg:  node scripts/cover-dishes-sicilia.mjs
// Pole 100 × 100, kontur 4, biały brzeg.
import { mkdirSync, writeFileSync } from 'node:fs';

const INK='#241a22', EDGE='#fffaf0', CREAM='#fff6e0', YEL='#f7c51e', RED='#d3261c', ORANGE='#e8842a', VIOLET='#74305a', LEAF='#4f8f34', LIME='#a9c83c', CRUST='#c8803c', f=n=>+n.toFixed(1);
const s=(d,c,w=4)=>`<path d="${d}" fill="${c}" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"/>`;
const p=(d,c)=>`<path d="${d}" fill="${c}"/>`, l=(d,w=2.6,c=INK)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const oval=(x,y,a,b=a)=>`M${f(x-a)} ${f(y)}a${a} ${b} 0 1 0 ${2*a} 0a${a} ${b} 0 1 0 ${-2*a} 0z`;
const at=(x,y,r,g,k=1)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${k})">${g}</g>`;
const basil=(x,y,r,k=1)=>at(x,y,r,s('M0 0C2-12 14-16 26-9C20 4 8 7 0 0Z',LEAF,3.4)+l('M4-1L18-7',2),k);
const olive=(x,y,r=7)=>s(oval(x,y,r),LIME,3.4)+p(oval(x+.6,y-.4,r*.32),INK);

const D={
 // okrągła jak w Palermo, przekrojona: ryż, ragù, groszek
 arancine:()=>s(oval(40,40,35),ORANGE)+p('M12 34C16 18 30 9 44 10C30 14 20 22 16 36Z','#f6ad5c')+l('M26 44l3 3M20 54l3-2M34 30l3 2M48 18l3 2M30 60l2 3M58 26l2 3',2.6,'#a8541a')
  +s(oval(65,65,31),ORANGE)+s(oval(65,65,23.5),YEL,3)+l('M48 58l3 2M50 74l3-2M62 84l3-2M79 78l2-3M83 60l-2-3M70 46l3 2M56 48l-3 2',2.4,'#fff3c4')
  +s('M54 64C53 54 64 51 71 54C80 57 80 70 73 75C65 79 54 75 54 64Z',RED,3)+[[61,62],[71,62],[66,70]].map(([x,y])=>p(oval(x,y,3.6),'#9bd05a')).join(''),
 cannolo:()=>at(50,51,-28,s('M-30-13C-42-19-51-8-47 1C-51 12-40 20-29 13Z',CREAM)+s('M30-13C42-19 51-8 47 1C51 12 40 20 29 13Z',CREAM)
  +s('M-32-17C-12-21 12-21 32-17C38-8 38 8 32 17C12 21-12 21-32 17C-26 7-26-7-32-17Z',CRUST)+p('M-26-13C-8-16 10-16 28-13L30-7C10-10-8-10-24-7Z','#e6a862')+l('M-15-19C2-11 11 5 12 19',3)+[[-14,6,3.4],[2,12,2.4],[21,2,3.2]].map(([x,y,r])=>p(oval(x,y,r,r*.7),'#8a4a1e')).join('')
  +s(oval(41,-4,7),RED,3.2)+p(oval(39,-6,1.9),'#ff9a86')+[[-41,-7],[-43,0],[-40,7],[-36,-1],[-35,10]].map(([x,y])=>p(oval(x,y,2.7),LEAF)).join('')),
 // rigatoni, plastry bakłażana, ricotta salata, bazylia
 'pasta-alla-norma':()=>{const tube=(x,y,r)=>at(x,y,r,s('M-20-9.500H17C24-9.500 24 9.500 17 9.500H-20Z',YEL)+l('M-10-3.200H15M-10 3.200H15',2.2,'#c98a12')+s(oval(-20,0,5,9.500),'#8a2a1c',3.4));
  return s('M5 74C8 48 28 30 50 30S92 48 95 74C95 97 5 97 5 74Z',RED)+tube(33,45,-30)+tube(69,46,212)+tube(52,63,-6)
  +[[21,73,-14],[79,73,14],[50,83,2]].map(([x,y,r])=>at(x,y,r,s(oval(0,0,16,12),VIOLET,3.8)+p(oval(0,-1,10.5,7),'#f3e3b4')+l('M-4-2l2 1M2 1l2 1M3-4l2 1',1.8,'#b98f4a'))).join('')
  +s('M29 32C27 25 34 24 37 20C41 23 44 14 51 15C57 12 61 18 66 19C70 23 75 27 71 33C65 38 61 33 55 38C49 42 44 35 39 38C34 40 31 36 29 32Z','#fff',3.6)+basil(48,24,-22,1.05)},
 // kuskus z rybą z bulionu, niebieska misa
 'cuscus-trapanese':()=>s('M8 56C12 34 34 8 52 8S88 34 92 56Z',YEL)+[[46,17],[57,15],[38,24],[52,24],[64,23],[31,32],[72,32],[45,31],[79,42],[60,30],[24,41]].map(([x,y])=>p(oval(x,y,2),'#fff0b0')).join('')+[[51,19],[43,25],[60,20],[68,28],[34,29],[76,38]].map(([x,y])=>p(oval(x,y,1.7),'#b9780c')).join('')
  +at(44,47,-8,s('M-37 2C-26-17-2-20 18-6L36-21Q31-3 37 15L18 5C0 18-24 18-37 2Z','#ee6a55')+p('M-33 1C-24-13-4-16 14-6C-2-7-20-6-33 1Z','#ff9c86')+l('M-17-12Q-10 0-18 11',3)+p(oval(-25,-2,4.4),'#fff')+p(oval(-25,-2,2.5),INK)+l('M-4-3q4 3 0 6M6-3q4 3 0 6',2.2),.95)
  +s('M4 55H96C95 79 78 92 50 92S5 79 4 55Z','#2f6f9f')+l('M13 67L23 77L33 68L43 79L53 69L63 79L73 68L82 76L88 67',3.4,'#fff')+s('M80 55C74 47 78 38 86 36C95 39 97 48 92 55Z',YEL,3.2)+l('M86 41V54',2,'#fff6c8'),
 // tort z marcepanowym bokiem i kandyzowanymi owocami
 cassata:()=>s('M6 44V70C18 91 82 91 94 70V44Z',LIME)+[[17,57,33,63,31,83,18,78],[43,64,58,64,57,86,43,86],[68,63,83,57,82,78,69,83]].map(a=>s(`M${a[0]} ${a[1]}L${a[2]} ${a[3]}L${a[4]} ${a[5]}L${a[6]} ${a[7]}Z`,CREAM,3)).join('')
  +s(oval(50,43,44,19),CREAM)+s('M28 42C30 14 70 14 72 42C63 48 37 48 28 42Z',ORANGE)+p('M34 39C36 22 64 22 66 39C58 43 42 43 34 39Z','#ffc04a')+l('M50 26V41M50 41L38 30M50 41L62 30',2.4,'#fff1c0')
  +[[17,43,RED],[83,43,RED],[31,54,LEAF],[69,54,LEAF],[50,56,RED]].map(([x,y,c])=>s(oval(x,y,5.6,4.8),c,3)).join(''),
 // uchylona bułka z sezamem, plastry śledziony, ricotta, cytryna
 'pani-ca-meusa':()=>s('M8 70H80C82 86 73 93 62 93H26C14 93 6 86 8 70Z','#dc8f3e')
  +[[14,64,-24],[74,62,22],[32,68,8],[56,68,-8]].map(([x,y,r])=>at(x,y,r,s('M-15 1C-16-8-4-9 2-8C12-9 18-3 15 4C12 11-12 11-15 1Z','#7a3a2c',3.6)+l('M-8 0Q0-4 8 0',2.4,'#c07a62'))).join('')
  +s('M16 53C24 46 64 40 74 45C80 51 72 57 66 54C62 61 54 60 50 56C44 63 36 62 33 58C26 63 14 62 16 53Z','#fff',3.6)
  +at(42,48,-15,s('M-38 0C-38-28-20-41 0-41S38-28 38 0C24 6-24 6-38 0Z','#e39a45')+p('M-31-10C-29-25-16-34-2-34C-14-29-23-21-26-8Z','#f6c07a')+[[-10,-28,-20],[7,-32,10],[21,-22,30],[-4,-15,0],[13,-11,20],[27,-7,35],[-19,-10,-30]].map(([x,y,r])=>at(x,y,r,s(oval(0,0,3.6,2.3),'#fff6d8',1.6))).join(''))
  +s('M66 92C64 74 78 62 97 66C99 84 86 96 66 92Z',YEL,3.8)+p('M71 87C71 77 80 70 92 71C92 82 84 89 71 87Z','#fff3a8')+l('M72 87L91 72M79 88L80 76M85 84L87 73',2,'#e0a90f'),
 // kłębek bucatini, sardynka, dziki koper, rodzynki
 'pasta-con-le-sarde':()=>{let sp='';for(let i=0;i<=60;i++){const a=i/60*17+.6,r=4+i/60*32;sp+=`${i?'L':'M'}${f(48+r*1.12*Math.cos(a))} ${f(62+r*.84*Math.sin(a))}`}
  return s(oval(48,62,44,33),'#c98a12')+l(sp,9.6)+l(sp,5.6,YEL)
  +l('M76 46C80 32 82 20 80 6M79 32L92 22M80 24L68 14M81 17L91 8M79 38L94 34M78 34L66 26',7.4)+l('M76 46C80 32 82 20 80 6M79 32L92 22M80 24L68 14M81 17L91 8M79 38L94 34M78 34L66 26',3.4,'#6fae3e')
  +at(42,48,-16,s('M-40 2C-28-15-4-18 17-6L36-19Q31-3 38 13L17 5C-4 17-28 16-40 2Z','#eaf3f6')+p('M-37 0C-27-13-4-15 17-5L32-15Q29-7 29-1L16 0C-4-3-22-4-37 0Z','#2f6f9f')+l('M-19-12Q-12 0-20 11',3)+p(oval(-27,-2,4.2),'#fff')+p(oval(-27,-2,2.5),INK)+[-6,4,14].map(x=>p(oval(x,4,2),INK)).join(''))
  +s(oval(26,74,5.5,4.4),VIOLET,3)+s(oval(68,72,5.5,4.4),VIOLET,3)+s(oval(48,82,5.5,3.8),'#f7dc9a',3)},
 // zwinięte sardynki z ogonem do góry, nadzienie z bułki tartej, liść laurowy
 'sarde-a-beccafico':()=>{const roll=(x,y,r,k)=>at(x,y,r,s('M2-14C-2-26-10-32-15-42Q-3-38 3-32Q8-41 20-44Q17-30 14-14Z','#2f6f9f')+l('M4-30L6-18',2.4,'#a9d0e2')+s(oval(0,6,23,21),'#cfe2ea')+p('M-20 0C-17-13 17-15 20 0C10-7-10-7-20 0Z','#2f6f9f')+s(oval(0,9,14.5,12.5),'#d9963f',3.4)+l('M-8 11C-8 2 7 2 7 10C7 17-3 16-2 10',2.8,'#7a4312'),k);
  return at(50,60,-52,s('M0 0C8-17 32-20 52-4C34 13 10 13 0 0Z',LEAF,3.6)+l('M6-1L42-4',2.2,'#b9dc8a'))+at(50,60,232,s('M0 0C8-17 32-20 52-4C34 13 10 13 0 0Z',LEAF,3.6)+l('M6-1L42-4',2.2,'#b9dc8a'))
  +roll(27,64,-10,.98)+roll(74,64,10,.98)+roll(50,70,0,1.04)},
 // kostki bakłażana w glinianej misce, oliwki, pomidor
 caponata:()=>{const cube=(x,y,z,r)=>at(x,y,r,s('M-10-4L1-9L11-4V8L1 13L-10 8Z',CREAM,3.4/z)+s('M-10-4L1-9L11-4L1 2Z',VIOLET,3.2/z)+l('M1 2V12',2.6/z),z);
  return s(oval(50,48,42,15),'#5a1f1a')+cube(27,38,1.25,-8)+s(oval(46,29,9.5,8.5),RED,3.6)+p(oval(43,26,2.4,1.7),'#ff9a86')+cube(66,32,1.25,12)+olive(80,45,7.5)+cube(49,46,1.4,4)+olive(32,53)+s(oval(70,52,8,7),RED,3.6)+basil(43,23,-34,1.05)
  +s('M5 48C20 61 80 61 95 48C94 76 78 92 50 92S6 76 5 48Z','#c9562c')+p('M12 61C16 76 26 84 38 87C26 78 20 70 18 62Z','#e8845a')+l('M14 62C30 70 70 70 86 62',2.6,'#8a2f12')},
 // granita kawowa z bitą śmietaną i brioche col tuppo
 'granita-siciliana':()=>s('M46 74C42 52 58 44 73 44C90 44 98 56 96 73C95 88 48 88 46 74Z',ORANGE)+p('M76 50C86 51 91 58 91 66C87 60 82 55 76 50Z','#ffc07a')+s(oval(74,39,11,9.5),ORANGE)+p(oval(71,36,3.4,2.4),'#ffc07a')
  +s('M5 38H57L50 80H12Z','#6b3a24')+p('M12 44H20L24 74H17Z','#a5683f')+[[30,52],[40,48],[36,62],[44,60],[31,70],[42,72]].map(([x,y])=>p(oval(x,y,1.900),'#e9c9a0')).join('')
  +s('M3 39C1 31 8 26 14 28C13 19 21 15 26 18C28 11 32 9 36 4C36 11 43 14 41 20C48 20 51 25 48 29C56 28 61 34 58 40C46 46 14 46 3 39Z','#fff')+l('M16 30C24 34 38 33 46 29M26 20C30 22 36 22 40 20',2.6)
  +s('M12 80H50L54 92H8Z','#e9e3d6'),
};

const OUT = new URL('../src/illustrations/cover/', import.meta.url);
mkdirSync(OUT, { recursive: true });
for (const id in D) {
  const g = D[id]();
  const edge = g.replace(/fill="#[0-9a-f]+"/gi, `fill="${EDGE}"`).replace(/stroke="#[0-9a-f]+"/gi, `stroke="${EDGE}"`).replace(/stroke-width="([\d.]+)"/g, (_, w) => `stroke-width="${f(+w + 8)}"`);
  writeFileSync(new URL(`${id}.svg`, OUT), `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="-7 -7 114 114">${edge}${g}</svg>\n`);
}
