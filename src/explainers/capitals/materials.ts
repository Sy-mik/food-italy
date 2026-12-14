// Materiały voxeli dla „stolic jedzenia” (silnik: engine.ts). Jeden wspólny rejestr dla wszystkich miast:
// Voxele trzymają id materiału w Uint16Array (engine.ts), więc limit to 65535, a nie 255 jak przy bajcie (do 5 grudnia 2026).
// Plik nie dotyka DOM, żeby dało się go importować także w skryptach (npm run check).

export interface Material { c: number[]; noise: number; em: number[] | null; unlit: boolean }
export const M: Record<string, number> = {};
export const MATS: (Material | null)[] = [null];
const hex = (s: string) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];

/** Rejestruje materiały. `em`: kolor świecenia nocą, `unlit`: bez słońca i nocy (podziemia), `noise`: ziarno koloru. */
export function mat(names: string, color: string, o: { noise?: number; em?: string; unlit?: boolean | number } = {}) {
  for (const n of names.split(' ')) {
    if (M[n]) throw new Error('capitals: duplicate material ' + n);
    if (MATS.length > 65535) throw new Error('capitals: more than 65535 materials');
    M[n] = MATS.length;
    MATS.push({ c: hex(color), noise: o.noise ?? 0.05, em: o.em ? hex(o.em) : null, unlit: !!o.unlit });
  }
}
/** Deterministyczny szum 0..1 z trzech liczb. */
export function h3(x: number, y: number, z: number) { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); }

// Candoglia marble and friends
mat('mar1', '#f1e8e1'); mat('mar2', '#ead8d2'); mat('mar3', '#d8d0cc'); mat('butt', '#e7d9d0'); mat('butt2', '#d3c2b8');
mat('pin', '#f7f0ea', { noise: 0.03 }); mat('pin2', '#e2d6ce', { noise: 0.03 }); mat('tip', '#ffffff', { noise: 0 }); mat('trac', '#f4ece5', { noise: 0.02 });
mat('relief', '#c7b6a9'); mat('roofM', '#cfc6c0'); mat('roofM2', '#c0b6b0'); mat('sagr', '#e8e1d5', { noise: 0.03 });
mat('sg1', '#3c4f8c', { em: '#ffd27a', noise: 0.08 }); mat('sg2', '#6d3f72', { em: '#ff9a6a', noise: 0.08 }); mat('sg3', '#2f6f80', { em: '#a6e4ff', noise: 0.08 });
mat('slit', '#3a3f52', { noise: 0 }); mat('door', '#5a4630', { noise: 0.12 }); mat('gold', '#f0c040', { em: '#fff0a0', noise: 0 });
// ground and base
mat('gran1', '#b9b2a6', { noise: 0.04 }); mat('gran2', '#aca598', { noise: 0.04 }); mat('paveL', '#ded6c5', { noise: 0.03 });
mat('side1', '#c2bbb0', { noise: 0.03 }); mat('side2', '#b6afa4', { noise: 0.03 }); mat('kerb', '#e2dccf', { noise: 0.02 });
mat('cobble', '#7d7770', { noise: 0.08 }); mat('rail', '#b0b0ae', { noise: 0 });
mat('bed', '#8a8580'); mat('soil', '#8a5a33', { noise: 0.09 }); mat('soil2', '#6e4526', { noise: 0.09 }); mat('stoneS', '#a39a8c'); mat('rock', '#55504e', { noise: 0.08 }); mat('rock2', '#47423f', { noise: 0.08 });
mat('brickR', '#a55a3c', { noise: 0.08 });
// metro (underground, not touched by sun or night)
mat('tunD', '#1c1a22', { unlit: 1, noise: 0 }); mat('tunC', '#77736e', { unlit: 1 }); mat('tile', '#e9e4d6', { unlit: 1, noise: 0.03 }); mat('tile2', '#cfc9b8', { unlit: 1, noise: 0.03 });
mat('m1band', '#d6281e', { unlit: 1, noise: 0 }); mat('plat', '#a9a59c', { unlit: 1 }); mat('platY', '#f2c230', { unlit: 1, noise: 0 }); mat('ballast', '#3a3836', { unlit: 1 });
mat('tunLight', '#ffe9a0', { unlit: 1, noise: 0 }); mat('m1red', '#d6281e', { unlit: 1, noise: 0 }); mat('trainD', '#3a3a40', { unlit: 1, noise: 0 });
mat('trainWin', '#fff3c0', { unlit: 1, noise: 0 }); mat('trainW', '#f4f1ea', { unlit: 1, noise: 0 });
// Galleria
mat('gWall', '#e2c79a'); mat('gStone', '#cdb086'); mat('gTrim', '#f3e5c4', { noise: 0.03 }); mat('arcade', '#3a2c26', { em: '#f0b060', noise: 0 });
mat('glassR', '#b9dde8', { em: '#e6c47c', noise: 0.03 }); mat('rib', '#7f9aa3', { em: '#96783e', noise: 0 }); mat('inscr', '#b99a6c'); mat('col', '#f6ecd4', { noise: 0.02 });
mat('slate', '#8c8a8e', { noise: 0.06 }); mat('slate2', '#7f7d82', { noise: 0.06 });
// palazzi
mat('stY', '#e8c873'); mat('stP', '#e3a98f'); mat('stO', '#dba463'); mat('stC', '#ecdcb0'); mat('trimW', '#f6eeda', { noise: 0.02 }); mat('trimG', '#d8d0c0');
mat('shutG', '#4f6b4a', { noise: 0.04 }); mat('shutB', '#7a4a32', { noise: 0.04 });
mat('winD', '#3d4654', { noise: 0.04 }); mat('winL', '#485468', { em: '#ffd77a', noise: 0.04 }); mat('shop', '#2e3440', { em: '#ffe2a0', noise: 0 });
mat('terra', '#b8573a', { noise: 0.08 }); mat('terra2', '#a64a31', { noise: 0.08 }); mat('chim', '#b0907a'); mat('chimT', '#3a302c', { noise: 0 });
mat('awnR', '#c93a2a', { noise: 0 }); mat('awnG', '#2f6b4a', { noise: 0 }); mat('awnW', '#f5efe0', { noise: 0 }); mat('awnB', '#2f5f8f', { noise: 0 });
mat('iron', '#2b2a2e', { noise: 0 }); mat('realW', '#ead7a4'); mat('realT', '#f7efd6', { noise: 0.02 });
mat('arW', '#e9e5dc'); mat('arT', '#f6f3ec', { noise: 0.02 }); mat('arD', '#2f3a4e', { em: '#ffe0a0', noise: 0 });
// props
mat('stoneL', '#d8d3c8'); mat('granR', '#a8605a'); mat('bronze', '#3f5d4c', { noise: 0.08 }); mat('bronzeR', '#6a5a3c', { noise: 0.1 });
mat('globe', '#fff6d8', { em: '#fff0b0', noise: 0 });
mat('tree1', '#2c6a3c', { noise: 0.1 }); mat('tree2', '#225530', { noise: 0.1 }); mat('tree3', '#3a7d48', { noise: 0.1 }); mat('trunk', '#5e3a17');
mat('baubR', '#d6362c', { noise: 0 }); mat('baubG', '#f0c040', { noise: 0 }); mat('baubB', '#3a7fc0', { noise: 0 }); mat('star', '#ffd84a', { em: '#fff6a0', noise: 0 });
mat('bulbR', '#ff5a3a', { em: '#ff7a5a', noise: 0 }); mat('bulbY', '#ffe066', { em: '#fff08a', noise: 0 }); mat('bulbB', '#6ac8ff', { em: '#8ad8ff', noise: 0 });
mat('wood', '#9a6a3a', { noise: 0.07 }); mat('wood2', '#7e5228', { noise: 0.07 }); mat('hutIn', '#4a3020', { em: '#ffcf80', noise: 0 });
mat('pit', '#2a2830', { noise: 0 }); mat('pitStep', '#6a6660', { noise: 0 }); mat('metroR', '#d6281e', { em: '#ff4a3a', noise: 0 }); mat('metroW', '#ffffff', { em: '#ffffff', noise: 0 });
mat('kioskG', '#2f5a44'); mat('kioskT', '#244836');
mat('skin', '#f0b98a', { noise: 0 }); mat('skin2', '#c98d62', { noise: 0 }); mat('pInk', '#2a2630', { noise: 0 }); mat('jeans', '#3c4f78', { noise: 0 });
mat('cRed', '#cf3b22', { noise: 0 }); mat('cBlue', '#2f7ca3', { noise: 0 }); mat('cGreen', '#5b9a2e', { noise: 0 }); mat('cYel', '#e8b64a', { noise: 0 }); mat('cPink', '#c05a8a', { noise: 0 });
mat('cWhite', '#efe9df', { noise: 0 }); mat('cOrange', '#e0782a', { noise: 0 }); mat('cPurple', '#6a4a8a', { noise: 0 }); mat('cGrey', '#8a8a90', { noise: 0 }); mat('cTeal', '#2f8a80', { noise: 0 });
mat('pig1', '#8a8f99', { noise: 0 }); mat('pig2', '#c3c7cf', { noise: 0 });
mat('tramY', '#f2c230', { noise: 0 }); mat('tramY2', '#dcab22', { noise: 0 }); mat('tramC', '#f6ecc8', { noise: 0 }); mat('tramWin', '#2a3340', { em: '#ffe9a0', noise: 0 });
mat('tramRoof', '#77757a', { noise: 0 }); mat('tramD', '#3a3836', { noise: 0 });
mat('fG', '#2f8a4a', { noise: 0 }); mat('fW', '#f6f3ec', { noise: 0 }); mat('fR', '#cf3b22', { noise: 0 });
mat('smoke1', '#eeeced', { noise: 0 }); mat('smoke2', '#d4d2d4', { noise: 0 });
// countryside plots
mat('grass1', '#6fa34a', { noise: 0.07 }); mat('grass2', '#5f9440', { noise: 0.07 }); mat('grass3', '#7db356', { noise: 0.07 }); mat('flowW', '#f4f0e4', { noise: 0 }); mat('flowY', '#f2c230', { noise: 0 });
mat('water', '#6fb3d6', { noise: 0.03 }); mat('water2', '#4f8fa8', { noise: 0.03 }); mat('seedW', '#9bcb86', { noise: 0.05 }); mat('glint', '#eaf7ff', { em: '#b8c8f0', noise: 0 });
mat('riceG1', '#5aa03c', { noise: 0.08 }); mat('riceG2', '#4a8c32', { noise: 0.08 }); mat('riceY1', '#dcb848', { noise: 0.08 }); mat('riceY2', '#c9a232', { noise: 0.08 });
mat('stubble', '#b89a5a', { noise: 0.08 }); mat('stubble2', '#a4874a', { noise: 0.08 }); mat('levee', '#a08052', { noise: 0.07 }); mat('aia', '#d8cfb8', { noise: 0.04 });
mat('cBrick', '#c07a52', { noise: 0.07 }); mat('cBrick2', '#a8623f', { noise: 0.07 }); mat('silo', '#b9bcc0', { noise: 0.03 }); mat('siloT', '#8a8f96', { noise: 0.03 });
mat('pop1', '#4f8f3a', { noise: 0.1 }); mat('pop2', '#3f7a30', { noise: 0.1 }); mat('heron', '#f8f8f4', { noise: 0 }); mat('hvR', '#c8281e', { noise: 0 }); mat('trG', '#2f7a3a', { noise: 0 });
mat('rope', '#f4f0e4', { noise: 0 }); mat('dust', '#e6d6a8', { noise: 0 });
// Valtellina: śnieg i granit szczytów, murki z kamienia, winorośl na tarasach, gryka (kwitnąca i dojrzała), kamienny dom
mat('snow', '#f4f6f8', { noise: 0.02 }); mat('snow2', '#e1e7ee', { noise: 0.02 }); mat('alp1', '#9a9690', { noise: 0.08 }); mat('alp2', '#85817c', { noise: 0.08 });
mat('wallS', '#a29b90', { noise: 0.12 }); mat('vine1', '#5a9436', { noise: 0.1 }); mat('vine2', '#467c2a', { noise: 0.1 });
mat('gsW', '#f2ecef', { noise: 0.03 }); mat('gsP', '#e4bccb', { noise: 0.04 }); mat('gsS', '#7d8a46', { noise: 0.08 }); mat('gsR', '#9a4230', { noise: 0.1 }); mat('stoneG', '#b5ac9e', { noise: 0.09 });
// Bassa milanese: soczysta zieleń marcite, która rośnie także zimą (wokół szron: snow/snow2)
mat('marc1', '#86c95a', { noise: 0.06 }); mat('marc2', '#74b84b', { noise: 0.06 });
// Brianza: kapusta włoska (boki i oszronione wierzchy), świnie
mat('verza1', '#5f8f62', { noise: 0.08 }); mat('verza2', '#a9c7a4', { noise: 0.06 }); mat('pigP', '#e8a59a', { noise: 0.04 });
// Novara: piwnica gorgonzoli w przekroju (podziemie, bez słońca): ceglane łuki, skórka i miąższ sera; żyłki to cistW
mat('celB', '#9a5a3e', { unlit: 1, noise: 0.08 }); mat('gzR', '#d6bf86', { unlit: 1, noise: 0.06 }); mat('gzP', '#f1e9cf', { unlit: 1, noise: 0.03 });
// Napoli: tuf, bazalt, ołów kopuły, morze, Wezuwiusz
mat('tuff1', '#e2c56c'); mat('tuff2', '#d4b45c'); mat('napR', '#b9503e'); mat('napO', '#dc9c50'); mat('napP', '#e8bca4'); mat('napG', '#8f8d90'); mat('napW', '#f0e8d6', { noise: 0.03 });
mat('bas1', '#716e70', { noise: 0.05 }); mat('bas2', '#666366', { noise: 0.05 }); mat('trav', '#d9d2c2', { noise: 0.03 }); mat('terrF', '#d8cdb8', { noise: 0.04 }); mat('terrF2', '#cdc1aa', { noise: 0.04 });
mat('domeL', '#8f969c', { noise: 0.04 }); mat('domeL2', '#7f868c', { noise: 0.04 }); mat('domeRib', '#a9aeb2', { noise: 0.02 });
mat('colS', '#ebe4d4', { noise: 0.02 }); mat('colS2', '#d6cdba', { noise: 0.03 }); mat('statW', '#f8f4ec', { noise: 0 });
mat('sea1', '#2f80a8', { noise: 0.04 }); mat('sea2', '#2a7399', { noise: 0.04 }); mat('sea3', '#3a8fb6', { noise: 0.04 }); mat('sand', '#d8c690', { noise: 0.06 }); mat('sand2', '#c6b27a', { noise: 0.06 });
mat('boatB', '#2f6fb0', { noise: 0 }); mat('boatW', '#f4f1ea', { noise: 0 }); mat('boatR', '#c8392c', { noise: 0 }); mat('boatG', '#2f8a5a', { noise: 0 });
mat('ovenG', '#5a2a12', { em: '#ff9a3a', noise: 0 }); mat('pizzSign', '#c8281e', { em: '#ff5a3a', noise: 0 });
mat('lava1', '#4c4644', { noise: 0.08 }); mat('lava2', '#3a3533', { noise: 0.08 }); mat('lava3', '#5e5651', { noise: 0.08 }); mat('scrub1', '#6b7a3a', { noise: 0.09 }); mat('scrub2', '#7d8a40', { noise: 0.09 }); mat('broom', '#e8c838', { noise: 0 });
mat('tomG', '#3f8a3a', { noise: 0.08 }); mat('tomG2', '#357a32', { noise: 0.08 }); mat('tomR', '#d8281e', { noise: 0 }); mat('stake', '#b89a6a', { noise: 0 });
mat('palmT', '#8a6a44', { noise: 0.06 }); mat('palmL', '#3f8f4a', { noise: 0.08 }); mat('palmL2', '#357f42', { noise: 0.08 }); mat('busR', '#d8502a', { noise: 0 });
// Napoli: mural z tyłu działki (1, 0)
mat('murSky', '#86c2ea', { noise: 0.02 }); mat('murSky2', '#a9d6f2', { noise: 0.02 }); mat('murJ', '#2b8fd6', { noise: 0.03 }); mat('murN', '#16508e', { noise: 0.02 });
mat('murW', '#f7f5ee', { noise: 0.01 }); mat('murH', '#231812', { noise: 0.05 }); mat('murK', '#4a3424', { noise: 0.04 }); mat('murS', '#c98e64', { noise: 0.03 });
mat('tufU1', '#d8b860', { unlit: 1, noise: 0.05 }); mat('tufU2', '#c6a650', { unlit: 1, noise: 0.05 }); mat('cistW', '#3a8296', { unlit: 1, noise: 0.03 });
// Napoli od strony morza: fioletowoszary stożek wulkanu, majolika kopuł, płycizna przy brzegu
mat('vesA', '#746c7e', { noise: 0.07 }); mat('vesB', '#857c8c', { noise: 0.07 }); mat('vesC', '#625b6c', { noise: 0.07 }); mat('majY', '#e0b93a', { noise: 0.03 }); mat('majG', '#3f8f6a', { noise: 0.03 }); mat('seaS', '#4a9fc0', { noise: 0.04 });
// Lazurowe morze tylko planszy okolicy mondello-monti (docs/PLAN-MODEL-OSM.md, krok 11): turkus nad piaskiem, jasny lazur
// przy skałach i dalej, ciemniejszy błękit przy krawędzi planszy, woda pod powierzchnią i piana pod klifami. Plansze stolic
// i makiety regionów zostają przy sea1–sea3 i seaS.
// Nocą (`em`, stały kolor bez słońca i bez lamp) płycizna zostaje jaśniejszym morskim turkusem, a głębia ciemnieje ku krawędzi,
// żeby przejście kolorów było widać także w trybie nocnym (zwykła noc silnika daje prawie jednolity granat).
mat('lzT1', '#5ed6c8', { noise: 0.03, em: '#2b7d84' }); mat('lzT2', '#4ccbc2', { noise: 0.03, em: '#27727c' }); mat('lzS', '#48c0d4', { noise: 0.03, em: '#246a80' });
mat('lzA1', '#36aedb', { noise: 0.03, em: '#1b5579' }); mat('lzA2', '#2ea4d4', { noise: 0.03, em: '#1a5076' }); mat('lzM', '#2690c8', { noise: 0.03, em: '#15406b' });
mat('lzB1', '#1f78bb', { noise: 0.03, em: '#0f2d5c' }); mat('lzB2', '#1b6bae', { noise: 0.03, em: '#0d2855' }); mat('lzD', '#1d6aa6', { noise: 0.03, em: '#0c2650' }); mat('lzF', '#e6f7f4', { noise: 0.02, em: '#8fb4b8' });
// Firenze: marmur zielony i różowy, dachówka kopuły, pietraforte, oliwki, wino
mat('marG', '#4e6b59', { noise: 0.05 }); mat('marP', '#d9a696', { noise: 0.04 }); mat('cup1', '#c9623e', { noise: 0.06 }); mat('cup2', '#b85433', { noise: 0.06 });
mat('pietraF', '#b79d76', { noise: 0.07 }); mat('olive1', '#8c9c70', { noise: 0.08 }); mat('olive2', '#7a8b60', { noise: 0.08 }); mat('wineR', '#7c1f30', { noise: 0 });
// Torino: czekolada (cioccolateria) i jesienne liście Nebbiolo w Langhe
mat('choc', '#5b3220', { noise: 0.04 }); mat('choc2', '#8a5a34', { noise: 0.03 }); mat('vinA1', '#c0602a', { noise: 0.1 }); mat('vinA2', '#9a3f22', { noise: 0.1 });
// Bologna: cegła i tynki (czerwień, ochra, żółć), mortadela, szynka, sfoglia, parmigiano, miedź kotłów, beczki, piadina
mat('bolB', '#a4523a', { noise: 0.09 }); mat('bolB2', '#8f4430', { noise: 0.09 }); mat('bolR', '#b85a3c'); mat('bolO', '#cf7f45'); mat('bolY', '#dcaa5c');
mat('morta', '#e9a3a0', { noise: 0.04 }); mat('prosc', '#b9473f', { noise: 0.06 }); mat('sfog', '#f2cf6a', { noise: 0.03 }); mat('parmR', '#d39a3e', { noise: 0.05 }); mat('parmI', '#f0d996', { noise: 0.04 });
// Bolonia, działki Zibello, Langhirano i Ferrara: culatello, mgła nad Padem, dynia violina i jej liście, cappellacci
mat('boCul', '#8f3f3a', { noise: 0.07 }); mat('boCulU', '#b25a4c', { unlit: 1, noise: 0.06 }); mat('boFog', '#eef0ee', { noise: 0 }); mat('boZuc', '#dfa55c', { noise: 0.05 }); mat('boZuc2', '#c98a45', { noise: 0.05 }); mat('boLeaf', '#4f7f3a', { noise: 0.1 }); mat('boCap', '#f3c552', { noise: 0.03 });
mat('copper', '#c4683a', { noise: 0.04 }); mat('whey', '#e9e6c9', { noise: 0.02 }); mat('barr1', '#6b3a20', { noise: 0.06 }); mat('barr2', '#94562e', { noise: 0.06 }); mat('piadW', '#efd49a', { noise: 0.05 });
// Genova: pasy San Lorenzo, tynki Genui, Lanterna, port, focaccia, farinata, pesto, szklarnie z bazylią w Pra'
mat('genBk', '#2e2d33', { noise: 0.04 }); mat('genWh', '#ece6d8', { noise: 0.03 }); mat('genY', '#e3b25a'); mat('genO', '#d6904f'); mat('genP', '#dc9a8c');
mat('genR', '#b14a36', { noise: 0.06 }); mat('genC', '#efdcb4', { noise: 0.04 }); mat('genS', '#d7c39a'); mat('genFr', '#7e9bb5', { noise: 0.04 });
mat('lantS', '#d9d2c4', { noise: 0.05 }); mat('lantL', '#fff4c2', { em: '#fff2a0', noise: 0 }); mat('genGl', '#a9d6e3', { em: '#d4f2ff', noise: 0.02 });
mat('genAq', '#5f7f99', { noise: 0.05 }); mat('foc', '#e3b24f', { noise: 0.06 }); mat('focH', '#c48a2f', { noise: 0.05 }); mat('fari', '#e39a34', { noise: 0.05 });
mat('recc', '#f4ead0', { noise: 0.05 }); mat('reccB', '#c9893b', { noise: 0.06 }); mat('pesto', '#5c8c2c', { noise: 0.05 }); mat('basil', '#3f8f2e', { noise: 0.1 });
mat('basil2', '#5fae3c', { noise: 0.1 }); mat('serra', '#cfe6e2', { noise: 0.03 }); mat('pand', '#c98a44', { noise: 0.06 }); mat('pebl', '#beb6a8', { noise: 0.1 }); mat('pebl2', '#a19a8d', { noise: 0.1 });
mat('fire', '#ff8a2a', { em: '#ffb050', noise: 0.1 });
// Roma: zielonkawy Tyber, pinie, skorupy amfor z Monte dei Cocci, karczochy (surowe i smażone), skórka porchetty
mat('tev1', '#6c9c7c', { noise: 0.04 }); mat('tev2', '#5c8c70', { noise: 0.04 }); mat('pine1', '#2f5f38', { noise: 0.1 }); mat('pine2', '#3d7242', { noise: 0.1 });
mat('cocci1', '#c88a5c', { noise: 0.1 }); mat('cocci2', '#ad6f48', { noise: 0.1 }); mat('carc', '#6f7f4c', { noise: 0.08 }); mat('carcF', '#b98a34', { noise: 0.08 }); mat('porch', '#b9773a', { noise: 0.06 });
// Napoli, działka z bawołami: sierść, rogi, błoto w sadzawce, mozzarella i solanka w caseificio
mat('bufK', '#2b2728', { noise: 0.05 }); mat('bufK2', '#3d3637', { noise: 0.06 }); mat('bufH', '#77705f', { noise: 0.04 });
mat('mud', '#6b5236', { noise: 0.08 }); mat('mud2', '#584329', { noise: 0.08 }); mat('mozz', '#fbfaf2', { noise: 0.01 }); mat('brine', '#cfe3dd', { noise: 0.02 });
// Napoli, Sorrento: liście i owoce cytryn, maty ze słomy na pergolach (pagliarelle), limoncello
mat('lemL', '#2f6e34', { noise: 0.08 }); mat('lemL2', '#3f8640', { noise: 0.08 }); mat('lemY', '#f4d83a', { noise: 0.04 }); mat('pagl', '#c8a65a', { noise: 0.1 }); mat('limc', '#f1e76a', { noise: 0.02 });
// Napoli, Gragnano: makaron schnący na trzcinach, worki z semoliną, złota brązowa trafila
mat('pastaY', '#eed58e', { noise: 0.05 }); mat('pastaY2', '#dcbd6c', { noise: 0.05 }); mat('semola', '#efe7cf', { noise: 0.04 }); mat('trafila', '#b07a3a', { noise: 0.06 });
// Napoli, Pozzuoli: ryby na targu, czarne małże, marmur cipollino kolumn Macellum z pasem dziur po małżach, siarka Solfatary
mat('fishS', '#b9c6cf', { noise: 0.06 }); mat('fishR', '#d4705c', { noise: 0.06 }); mat('cozza', '#23262f', { noise: 0.05 }); mat('cipol', '#d6dccd', { noise: 0.05 }); mat('lithoB', '#8d9184', { noise: 0.14 });
mat('sulf', '#e3cf5c', { noise: 0.08 }); mat('solfW', '#dcd8c8', { noise: 0.06 });
// Rzym, Ladispoli: srebrzyste liście karczocha i fioletowo-zielone główki romanesco
mat('carcL', '#8fa08a', { noise: 0.1 }); mat('carcL2', '#76896f', { noise: 0.1 }); mat('carcV', '#6f5a7e', { noise: 0.08 });
// Wenecja: jadeitowa woda laguny (lagS: jaśniejsza przy nabrzeżu)
mat('lag1', '#4a9d96', { noise: 0.04 }); mat('lag2', '#3f8d88', { noise: 0.04 }); mat('lag3', '#5aaba2', { noise: 0.04 }); mat('lagS', '#72bcae', { noise: 0.03 });
// Wenecja, Treviso: radicchio tardivo (liście na polu, czerwono-fioletowe pędy z białym nerwem po bieleniu), tiramisù
mat('radG', '#5f7a45', { noise: 0.1 }); mat('radG2', '#7a5048', { noise: 0.1 }); mat('radR', '#8a1d3c', { noise: 0.06 }); mat('radR2', '#a8304e', { noise: 0.06 });
mat('radW', '#f2ede2', { noise: 0.02 });
// Wenecja, Werona: różowawy kamień Areny, piasek areny, skórka i miąższ pandoro
mat('arenaS', '#d9b39a', { noise: 0.08 }); mat('arenaS2', '#c79d84', { noise: 0.08 }); mat('arenaF', '#d8c39a', { noise: 0.06 });
mat('pdoro', '#d99a3e', { noise: 0.05 }); mat('pdoroI', '#f3d27a', { noise: 0.03 });
// Wenecja, Vicenza: zielona miedź dachu Bazyliki Palladiana, sztokfisz, gliniane tegami, polenta, baccalà z mlekiem
mat('verdR', '#5f9b84', { noise: 0.05 }); mat('verdR2', '#4e8873', { noise: 0.05 }); mat('stock', '#b8a68a', { noise: 0.08 }); mat('stock2', '#9c8a70', { noise: 0.08 });
mat('cocc', '#a85a32', { noise: 0.05 }); mat('polY', '#f0c64a', { noise: 0.04 }); mat('bacc', '#efe3c4', { noise: 0.04 });
// Wenecja, laguna: jaskrawe domy Burano, bussolai (żółte kółka z kruchego ciasta), zielone kraby
mat('burB', '#3f7fc4', { noise: 0.04 }); mat('burG', '#4caf6a', { noise: 0.04 }); mat('burV', '#9a6ac0', { noise: 0.04 }); mat('burO', '#e8823a', { noise: 0.04 });
mat('buss', '#e9c46a', { noise: 0.04 }); mat('crab', '#5e7a3a', { noise: 0.06 });
// Wenecja, Asiago: krowy na hali, świerki, gont na dachu malgi, skórka i miąższ sera
mat('cowB', '#7a4e2e', { noise: 0.06 }); mat('cowW', '#ece4d4', { noise: 0.04 }); mat('cowK', '#2a2420', { noise: 0.04 });
mat('spr1', '#1f4a32', { noise: 0.1 }); mat('spr2', '#2b5c3c', { noise: 0.1 }); mat('shing', '#7a6a58', { noise: 0.08 }); mat('shing2', '#665848', { noise: 0.08 });
mat('asR', '#d6b56a', { noise: 0.05 }); mat('asI', '#f1e2a8', { noise: 0.03 }); mat('sav', '#d9a35a', { noise: 0.05 }); mat('cacao', '#6a3f26', { noise: 0.05 }); mat('fresco', '#c98f6e', { noise: 0.05 });
// Palermo: złoty wapień (calcarenite), tynki, czerwone kopuły, bakłażany, arancine, bułka z sezamem i śledziona,
// cassata (zielony marcepan, lukier, kandyzowana wiśnia), cannolo i ricotta; saliny Trapani (baseny, sól, wiatrak), granita, brioszka, cuscus
mat('palT1', '#e3c88e', { noise: 0.06 }); mat('palT2', '#d4b676', { noise: 0.06 }); mat('palO', '#dba86a', { noise: 0.05 }); mat('palP', '#e6bfa2', { noise: 0.05 });
mat('domeR', '#c4473a', { noise: 0.04 }); mat('domeR2', '#a93a30', { noise: 0.04 });
mat('melan', '#4a2a5e', { noise: 0.06 }); mat('melan2', '#5e3a72', { noise: 0.06 }); mat('aranc', '#d98a2e', { noise: 0.06 }); mat('sesam', '#d9b877', { noise: 0.05 }); mat('meusa', '#6e4a44', { noise: 0.08 });
mat('cassG', '#b7dba4', { noise: 0.03 }); mat('cassW', '#fbf6ea', { noise: 0.02 }); mat('cand', '#d6304a', { noise: 0.03 }); mat('cann', '#a8662e', { noise: 0.06 }); mat('ricot', '#fbf7ee', { noise: 0.02 });
mat('saltW', '#fbfbf8', { noise: 0.03 }); mat('saltP', '#dcb4b0', { noise: 0.04 }); mat('saltP2', '#ead6cf', { noise: 0.04 }); mat('saltB', '#8fc0cf', { noise: 0.04 }); mat('millW', '#f2ece0', { noise: 0.03 }); mat('millS', '#b5442e', { noise: 0.04 });
mat('granI', '#f3ecd8', { noise: 0.03 }); mat('granL', '#f2e58a', { noise: 0.03 }); mat('brio', '#c98a3c', { noise: 0.05 }); mat('cusc', '#e8cf8a', { noise: 0.06 });
// Sycylia, kolejne działki (przedrostek si): pistacje z Bronte, turkus zatoki Mondello, wapień Monte Pellegrino, pawilon, ośmiornica, ragusano
mat('siPist', '#8fb04a', { noise: 0.08 }); mat('siPistR', '#c9788a', { noise: 0.06 }); mat('siTurq', '#58c6c8', { noise: 0.04 }); mat('siTurq2', '#3fa9bb', { noise: 0.04 });
mat('siRock', '#d2c4b0', { noise: 0.07 }); mat('siRock2', '#bba990', { noise: 0.07 }); mat('siLib', '#ecd27a', { noise: 0.03 }); mat('siPolp', '#b0566e', { noise: 0.06 }); mat('siOliv', '#7c9a3a', { noise: 0.05 }); mat('siCap', '#5f8a4a', { noise: 0.08 }); mat('siCapF', '#f1dfe6', { noise: 0.04 }); mat('siRag', '#e3c36a', { noise: 0.04 });
// Catanzaro (przedrostek cz): beton wiaduktu, skała wąwozu i klifów, biały tynk, caciocavallo, lukrecja (liście, korzenie, ekstrakt),
// cebula z Tropei, 'nduja, papryczki, bergamotka (liście i owoce), morzello, pitta, biały piasek
mat('czConc', '#d2cdc2', { noise: 0.03 }); mat('czConc2', '#b8b3a8', { noise: 0.03 }); mat('czCliff', '#c9b48c', { noise: 0.09 }); mat('czCliff2', '#b39c74', { noise: 0.09 });
mat('czWh', '#f1ead8', { noise: 0.03 }); mat('czCacio', '#ecd894', { noise: 0.04 }); mat('czLiqL', '#5c8a3c', { noise: 0.1 }); mat('czRoot', '#a8783c', { noise: 0.08 }); mat('czLiq', '#1d1a1c', { noise: 0.03 });
mat('czCip', '#a3336a', { noise: 0.06 }); mat('czCip2', '#c45a90', { noise: 0.06 }); mat('czNduja', '#b3321c', { noise: 0.06 }); mat('czPep', '#e02418', { noise: 0.03 });
mat('czBerg', '#d2d83c', { noise: 0.04 }); mat('czBergL', '#2f6a3a', { noise: 0.1 }); mat('czBergL2', '#3d7f44', { noise: 0.1 }); mat('czMorz', '#a8402a', { noise: 0.07 }); mat('czPitta', '#d9b676', { noise: 0.06 });
mat('czSand', '#efe6cc', { noise: 0.04 });
// Bari: wapień starego miasta i chianche, focaccia, taralli, panzerotti, tiella, Teatro Margherita; działki: pszenica i bochny
// Altamury, czerwona ziemia i stożki trulli, bombette, pietra leccese i pasticciotti
mat('baSt', '#e2d8c0', { noise: 0.06 }); mat('baSt2', '#d0c4a6', { noise: 0.06 }); mat('baWh', '#f4f0e6', { noise: 0.03 }); mat('baCh1', '#dcd5c5', { noise: 0.03 }); mat('baCh2', '#cdc5b3', { noise: 0.03 });
mat('baFoc', '#e2b45c', { noise: 0.05 }); mat('baOlv', '#2c2a32', { noise: 0.02 }); mat('baTar', '#d9b77a', { noise: 0.06 }); mat('baOil', '#dba832', { noise: 0.03 }); mat('baPanz', '#e0a040', { noise: 0.06 });
mat('baCime', '#4c8a3a', { noise: 0.1 }); mat('baRiso', '#f1e6b8', { noise: 0.05 }); mat('baCozza', '#23232e', { noise: 0.05 }); mat('baFave', '#d9cf8e', { noise: 0.04 }); mat('baLeaf', '#3f8a44', { noise: 0.08 });
mat('baTeat', '#c4553f', { noise: 0.05 }); mat('baTeat2', '#f0e2c4', { noise: 0.03 });
mat('baWheat', '#dcb85a', { noise: 0.09 }); mat('baWheat2', '#c9a244', { noise: 0.09 }); mat('baLoaf', '#b9793a', { noise: 0.07 }); mat('baLoaf2', '#d79a4e', { noise: 0.07 });
mat('baRed', '#a5512e', { noise: 0.08 }); mat('baRed2', '#8f4426', { noise: 0.08 }); mat('baTrul', '#8f8a80', { noise: 0.07 }); mat('baTrul2', '#a39d92', { noise: 0.07 });
mat('baBomb', '#8a4a2a', { noise: 0.07 }); mat('baBomb2', '#a8623a', { noise: 0.07 }); mat('baLec', '#ecd49a', { noise: 0.05 }); mat('baLec2', '#d9bd7c', { noise: 0.05 }); mat('baPast', '#d99a3c', { noise: 0.05 });

export const COATS =['cRed', 'cBlue', 'cGreen', 'cYel', 'cPink', 'cWhite', 'cOrange', 'cPurple', 'cGrey', 'cTeal'];
// Matera (przedrostek mt): tuf (calcarenite) domów i skały Sassi, ciemne otwory grot, zarośla Murgii, chleb w kształcie rogala,
// ciasto i drewniane stemple, crapiata, lagane i cieciorka, lucanica, krowy podolica, caciocavallo, fasola z Sarconi,
// serte papryki z Senise, czerwony bakłażan z Rotondy, canestrato
mat('mtTuf', '#d8c49a', { noise: 0.07 }); mat('mtTuf2', '#cbb486', { noise: 0.07 }); mat('mtTuf3', '#e4d5b0', { noise: 0.05 }); mat('mtRoof', '#e9dcbc', { noise: 0.04 });
mat('mtRock', '#c2a97c', { noise: 0.1 }); mat('mtRock2', '#ab9168', { noise: 0.1 }); mat('mtCave', '#3b2f25', { noise: 0.05 }); mat('mtCave2', '#4d3d2e', { noise: 0.05 });
mat('mtScrub', '#8c8b4c', { noise: 0.1 }); mat('mtScrub2', '#a19a5c', { noise: 0.1 }); mat('mtOak', '#4b6b2f', { noise: 0.1 }); mat('mtOak2', '#5d7f38', { noise: 0.1 });
mat('mtPane', '#b7773a', { noise: 0.06 }); mat('mtPane2', '#d5a05b', { noise: 0.06 }); mat('mtDough', '#efe3c3', { noise: 0.03 }); mat('mtStamp', '#5b3a1f', { noise: 0.05 });
mat('mtCrap', '#a98f52', { noise: 0.08 }); mat('mtCeci', '#e0c489', { noise: 0.05 }); mat('mtLag', '#f0dda2', { noise: 0.04 }); mat('mtBay', '#3f6b34', { noise: 0.06 });
mat('mtLuc', '#8b2f22', { noise: 0.06 }); mat('mtLuc2', '#a6402d', { noise: 0.06 }); mat('mtPodo', '#dcd8cd', { noise: 0.04 }); mat('mtPodo2', '#b8b2a4', { noise: 0.04 }); mat('mtHorn', '#38312a', { noise: 0.03 });
mat('mtCacio', '#e9cf85', { noise: 0.04 }); mat('mtBean', '#efe6cf', { noise: 0.04 }); mat('mtBean2', '#b8452f', { noise: 0.05 }); mat('mtBeanL', '#4f8b3b', { noise: 0.1 }); mat('mtBeanL2', '#63a046', { noise: 0.1 });
mat('mtCrus', '#a81d18', { noise: 0.05 }); mat('mtCrus2', '#cf3a22', { noise: 0.05 }); mat('mtMel', '#d9542b', { noise: 0.05 }); mat('mtMel2', '#e8743a', { noise: 0.05 }); mat('mtMelL', '#3f6f35', { noise: 0.1 });
mat('mtCan', '#e3ca8b', { noise: 0.04 }); mat('mtCan2', '#c8a765', { noise: 0.05 }); mat('mtSheep', '#ece6d6', { noise: 0.04 }); mat('mtGoat', '#5a4232', { noise: 0.05 });
// Cagliari (przedrostek ca): wapień Castello (pietra forte), flamingi, trzcina lagun, granit i dąb korkowy Gallury, mirt, mięta,
// bottarga, pane carasau, fiore sardo, fregola i arselle, malloreddus z szafranem, culurgiones, seadas z miodem, pardulas, zuppa gallurese.
mat('caLime', '#e6dcc0', { noise: 0.06 }); mat('caLime2', '#d6cba9', { noise: 0.06 }); mat('caLime3', '#f1ead6', { noise: 0.04 });
mat('caFlam', '#f2a3b3', { noise: 0.03 }); mat('caFlam2', '#e0708c', { noise: 0.03 }); mat('caReed', '#a8a25a', { noise: 0.1 });
mat('caGran', '#c9b8a8', { noise: 0.08 }); mat('caGran2', '#b3a292', { noise: 0.08 }); mat('caCork', '#8c4a2c', { noise: 0.06 }); mat('caCorkL', '#4f6f3a', { noise: 0.1 });
mat('caMyrt', '#3d5f3a', { noise: 0.1 }); mat('caMint', '#5fae5c', { noise: 0.08 });
mat('caBott', '#d98f2b', { noise: 0.05 }); mat('caBott2', '#b8701f', { noise: 0.05 }); mat('caCar', '#ecd9a0', { noise: 0.04 }); mat('caCar2', '#d9bd78', { noise: 0.04 });
mat('caFiore', '#c9963e', { noise: 0.06 }); mat('caFiore2', '#e6cf8a', { noise: 0.04 }); mat('caFreg', '#d9a94e', { noise: 0.08 }); mat('caArs', '#d8d2c0', { noise: 0.06 });
mat('caMal', '#e9c350', { noise: 0.05 }); mat('caCul', '#f1e6c4', { noise: 0.03 }); mat('caSea', '#e2b04a', { noise: 0.05 }); mat('caHoney', '#c98a1e', { noise: 0.04 });
mat('caPard', '#f0c24a', { noise: 0.05 }); mat('caPard2', '#c98f3a', { noise: 0.05 }); mat('caZup', '#d9a85a', { noise: 0.06 }); mat('caZup2', '#f0dc9a', { noise: 0.05 });
// Campobasso (przedrostek cb): kamień domów i zamku Monforte, trawa tratturo, cavatelli z sosem i żeberkami, casciatelli (fiadone),
// torcinelli, caciocavallo, cyna kotła, pezzata, signora, ventricina, pampanella na liściach winorośli, brodetto i papryka, trufla, buki, pies, dzwon.
mat('cbSt', '#cbbd9c', { noise: 0.08 }); mat('cbSt2', '#b8a988', { noise: 0.08 }); mat('cbSt3', '#ddd1b6', { noise: 0.06 });
mat('cbCa', '#a89c84', { noise: 0.09 }); mat('cbCa2', '#978b74', { noise: 0.09 }); mat('cbTr', '#8db35a', { noise: 0.07 }); mat('cbTr2', '#9ec068', { noise: 0.07 });
mat('cbCav', '#f0e2b4', { noise: 0.04 }); mat('cbRag', '#b0321e', { noise: 0.05 }); mat('cbRib', '#6e3420', { noise: 0.06 });
mat('cbCas', '#dcab50', { noise: 0.05 }); mat('cbCas2', '#f4dc94', { noise: 0.04 }); mat('cbCas3', '#b9803a', { noise: 0.05 });
mat('cbTor', '#8e5230', { noise: 0.07 }); mat('cbTor2', '#dca46a', { noise: 0.06 });
mat('cbCac', '#f0c460', { noise: 0.04 }); mat('cbCac2', '#a8763c', { noise: 0.05 }); mat('cbTin', '#d9d9d2', { noise: 0.03 });
mat('cbPec', '#e6d6bb', { noise: 0.05 }); mat('cbBro', '#cfae6a', { noise: 0.05 });
mat('cbSig', '#eab994', { noise: 0.05 }); mat('cbSig2', '#c98a5e', { noise: 0.05 }); mat('cbVen', '#c4503a', { noise: 0.05 }); mat('cbVen2', '#93352a', { noise: 0.05 });
mat('cbPam', '#e0301a', { noise: 0.05 }); mat('cbPam2', '#b52414', { noise: 0.05 }); mat('cbLeaf', '#5a8a36', { noise: 0.08 });
mat('cbBrd', '#cc5a2c', { noise: 0.05 }); mat('cbPepR', '#d8301e', { noise: 0.04 }); mat('cbPepG', '#4f9a34', { noise: 0.05 });
mat('cbTruf', '#e2d2a4', { noise: 0.05 }); mat('cbTruf2', '#c4ae78', { noise: 0.06 });
mat('cbBeech', '#5d8f3c', { noise: 0.1 }); mat('cbBeech2', '#78a64a', { noise: 0.1 }); mat('cbBeech3', '#4a7632', { noise: 0.1 });
mat('cbDog', '#5e4028', { noise: 0.05 }); mat('cbBell', '#a87c38', { noise: 0.05 });
// L'Aquila (przedrostek aq): biały i różowy kamień (Fontana delle 99 cannelle, fasada Collemaggio), kamień fortu i domów,
// maccheroni alla chitarra z pallottine, pallotte, mortadella z Campotosto, scrippelle w rosole i timballo, arrosticini, trawa płaskowyżu,
// parrozzo w środku, kwiaty i znamiona szafranu, confetti w kolorach okazji.
mat('aqSt', '#ece4d4', { noise: 0.05 }); mat('aqSt2', '#d8ccb6', { noise: 0.07 }); mat('aqSt3', '#c9bba0', { noise: 0.08 }); mat('aqPk', '#dcaaa0', { noise: 0.05 });
mat('aqMask', '#9c8f80', { noise: 0.06 }); mat('aqFor', '#bdb096', { noise: 0.08 }); mat('aqFor2', '#aa9d82', { noise: 0.08 });
mat('aqChi', '#ecc65e', { noise: 0.04 }); mat('aqPall', '#7a3a26', { noise: 0.06 }); mat('aqPal', '#d9a24a', { noise: 0.05 });
mat('aqMor', '#b0695a', { noise: 0.05 }); mat('aqMorI', '#e6a39a', { noise: 0.04 }); mat('aqLard', '#f6efe6', { noise: 0.02 });
mat('aqScr', '#f0dc9a', { noise: 0.04 }); mat('aqScr2', '#d9b25e', { noise: 0.05 }); mat('aqBro', '#e0b04a', { noise: 0.04 }); mat('aqFill', '#b8452e', { noise: 0.05 });
mat('aqArr', '#7e3a2a', { noise: 0.06 }); mat('aqSkw', '#dcc49a', { noise: 0.04 }); mat('aqPas', '#a9b86a', { noise: 0.08 }); mat('aqPas2', '#97a65a', { noise: 0.08 });
mat('aqDome', '#f2f2ee', { noise: 0.02 }); mat('aqParY', '#f0c850', { noise: 0.04 });
mat('aqSaf', '#9a72c4', { noise: 0.06 }); mat('aqSaf2', '#b48fdc', { noise: 0.06 }); mat('aqStig', '#cc2a1e', { noise: 0.05 }); mat('aqLeafS', '#6e8e46', { noise: 0.08 });
mat('aqCW', '#faf6ec', { noise: 0.02 }); mat('aqCP', '#f4b6c8', { noise: 0.03 }); mat('aqCB', '#a8d4ee', { noise: 0.03 }); mat('aqCY', '#f2dc7c', { noise: 0.03 }); mat('aqCR', '#d8423a', { noise: 0.03 });
// Perugia (przedrostek pg): kamień Perugii i Asyżu, marmur Fontana Maggiore, torcolo, testo i torta al testo, porchetta,
// rocciata, fagiolina, prosciutto z Norcii, czarna trufla, strangozzi, pieczony gołąb, kwiaty Piano Grande, soczewica, jodły.
mat('pgSt', '#d9c3a4', { noise: 0.07 }); mat('pgSt2', '#c7ad8c', { noise: 0.08 }); mat('pgSt3', '#e6d6bd', { noise: 0.05 }); mat('pgPink', '#e2b9a8', { noise: 0.05 });
mat('pgTor', '#d39a48', { noise: 0.05 }); mat('pgTor2', '#a8692e', { noise: 0.05 }); mat('pgCand', '#8fb04a', { noise: 0.04 });
mat('pgTesto', '#4a4440', { noise: 0.06 }); mat('pgTorta', '#ecd9a8', { noise: 0.05 }); mat('pgTorta2', '#c9a466', { noise: 0.05 });
mat('pgPork', '#9a5a32', { noise: 0.06 }); mat('pgPork2', '#e8b0a0', { noise: 0.04 });
mat('pgRoc', '#c98a44', { noise: 0.05 }); mat('pgRoc2', '#b9473a', { noise: 0.05 }); mat('pgBean', '#e8dcc0', { noise: 0.05 }); mat('pgBeanL', '#5f8f3a', { noise: 0.08 });
mat('pgProsc', '#c48a5c', { noise: 0.05 }); mat('pgProsc2', '#cf5a50', { noise: 0.04 }); mat('pgTruf', '#2c2622', { noise: 0.05 });
mat('pgStr', '#ecdcae', { noise: 0.04 }); mat('pgPig', '#7a4a2e', { noise: 0.06 }); mat('pgCream', '#f3ead4', { noise: 0.03 }); mat('pgSaus', '#a0503a', { noise: 0.05 });
mat('pgPop', '#d8281e', { noise: 0.06 }); mat('pgCorn', '#4a6fd0', { noise: 0.06 }); mat('pgDaisy', '#f4f0e0', { noise: 0.04 }); mat('pgYel', '#e8c63a', { noise: 0.05 });
mat('pgLent', '#8f9a4a', { noise: 0.08 }); mat('pgLent2', '#a7a85a', { noise: 0.08 }); mat('pgFir', '#2e5236', { noise: 0.08 }); mat('pgFir2', '#3d6644', { noise: 0.08 });
mat('pgMead', '#9db45e', { noise: 0.08 }); mat('pgMead2', '#8aa452', { noise: 0.08 });
