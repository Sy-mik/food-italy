// Scena dużej karty miejsca jako obraz w stylu okładek książeczek (docs/STYL.md, „Styl okładek”).
// Obrazy: src/illustrations/cover-places/<id-miejsca>-<wariant>.webp, 1600 × 1000, z docs/druk/ksiazeczka-sycylia/plansze-<id-miejsca>
// (cukiernia Santa Caterina, pasticceria: z plansze-palermo; Salina, eolie: z plansze-salina).
// Czyta to card.ts, nie *-board.ts: pliki plansz wczytuje też Node (scripts/build-pages.ts), a on nie zna .webp ani adresu strony.
import { SCENES_COVER } from '../../../../demo-flags';

const files = import.meta.glob<string>('../../../../illustrations/cover-places/*.webp', { eager: true, query: '?url', import: 'default' });
const ALT: Record<string, string> = {
  'bronte-b': 'Poster-style drawing: Etna as a giant pistachio splitting open, a picker on a ladder against the shell, pistachio trees and pickers on black lava',
  'bronte-c': 'Poster-style drawing: a branch heavy with pink and cream pistachios in front of snow-capped Etna, with pickers among the trees on black lava',
  'catania-a': 'Poster-style drawing: the elephant of Catania as a giant aubergine on a lava-stone plinth, its green stalk for a trunk, with a fork of pasta alla Norma upright on its back and black houses with pale window frames behind',
  'catania-b': 'Poster-style drawing: a swordfish cut into steaks on crushed ice under a red and cream market awning, with lemon halves beside it',
  'catania-c': 'Poster-style drawing: the market of Catania from above, with fried aubergine slices as parasols over stalls of fish, tomatoes and aubergines on a tomato-red square',
  'modica-a': 'A broken bar of Modica chocolate under polarised light: the cocoa stays dark and the unmelted sugar crystals glow as the houses of Modica on both sides of the valley, with a tall white church and its long stairs',
  'modica-b': 'Poster-style drawing seen from inside a mouth: a bitten bar of chocolate full of sugar crystals comes in between two rows of teeth, with the houses and church of Modica outside under a yellow sky',
  'modica-c': 'Poster-style drawing: a bar of chocolate whose blocks rise into the town of Modica, with lit windows, long cream stairs with two people carrying sacks, and a chocolate church at the top',
  'modica-d': 'Poster-style drawing: a row of giant chocolate bars falling like dominoes, with sugar crystals for pips, a man who has pushed the first one, and the white town of Modica on its hill behind',
  'modica-e': 'Poster-style drawing: a giant curved grinding stone covered in chocolate, two people behind a big stone roller and a third on a ladder pouring sugar from a sack',
  'marsala-a': 'Poster-style drawing: a giant glass of amber wine by the sea, with a storm inside it: a breaking wave, a rain cloud and a sailing ship loaded with casks; a merchant in a tricorn looks up from among low vines, with a white wine farm behind',
  'marsala-b': 'Poster-style drawing: the sun setting into a dark sea as the head of a giant cask, wine running from its tap and spreading over the water as the reflection, a man in a rowing boat raising a cup, and a white wine farm with a palm on the headland',
  'trapani-c': 'Poster-style drawing: a windmill of the Trapani salt pans as a giant wooden salt grinder with six canvas sails, salt pouring out of the stone arch below it, two workers at the heap, and flamingos in pink pans in front of salt heaps under roof tiles',
  'tonnara-b': 'Poster-style drawing: the twin sea rocks of Scopello as two giant lobes of bottarga; two people on top have sliced the bigger one and lower a slice by rope to a black boat, with the red house, boat sheds, anchors and two towers of the old tuna fishery behind',
  'granita-b': 'Poster-style drawing: Etna as a giant warm brioche with steam rising from its open top; three people pull off the round top with a rope, next to a bowl of almond granita sunk in black lava, with the two pointed towers of Acireale and lemon trees at the foot',
  'eolie-a': 'Poster-style drawing: at night, the volcano of Stromboli across the water erupts as a giant white caper flower with a fountain of violet stamens; a picker with a basket of capers watches from a dry-stone terrace on Salina, and two people from a red boat',
  'belice-a': 'Poster-style drawing: a ruined Greek temple of Selinunte by the sea whose columns are stacks of green olives; one column is broken off, and a whole olive and a halved one with its stone lie on the dark ground next to two people',
  'belice-b': 'Poster-style drawing: a giant green olive falls from its branch towards a net held by four pickers, with olive trees behind on ochre ground under a red sky',
  'belice-c': 'Poster-style drawing: the black bread of Castelvetrano as a hill, cut open at one end with a slice lying beside it; the sesame seeds on the crust turn into a flock of sheep near the top, watched by a shepherd',
  'ragusano-a': 'Poster-style drawing: the old stone bridge of Ragusa seen along its arches, with giant blocks of Ragusano cheese roped in pairs and hung over the parapet, darker the further away they are; people wave from the bridge, and two red-brown cows and a herdsman stand below',
  'ragusano-b': 'Poster-style drawing: a dark Ragusano donkey seen from the front with two giant blocks of Ragusano cheese roped over its back, led by a man in a straw hat, with a hill town under a blue dome and a dry-stone wall behind',
  'trattoria-milanese-b': 'Poster-style drawing: a green Milan tram drives out of the marrow hole of a giant ossobuco topped with gremolata, on rails laid across a field of yellow risotto, with people waiting at the stop and the Duomo behind',
  'pasticceria-b': 'Poster-style drawing: the round Pretoria fountain of Palermo as a giant cassata with green marzipan panels, candied fruit on the icing, white statues and cherries around the water, and nuns carrying a cherry and a tray of small cakes',
};
/** Warianty na zmianę: każde otwarcie karty pokazuje następny. */
const ROTATE: Record<string, string[]> = { bronte: ['b', 'c'], modica: ['c', 'd'], marsala: ['a', 'b'], belice: ['a', 'b', 'c'], ragusano: ['a', 'b'], catania: ['c'], pasticceria: ['b'], tonnara: ['b'], trapani: ['c'], eolie: ['a'], granita: ['b'], 'trattoria-milanese': ['b'] };
// osobny licznik na miejsce: przy wspólnym dwa miejsca otwierane na przemian pokazywałyby ciągle ten sam wariant;
// losowy początek, żeby po przeładowaniu strony nie wracał zawsze pierwszy
const turn: Record<string, number> = {};
const file = (key: string) => files[`../../../../illustrations/cover-places/${key}.webp`];

/** Obraz miejsca: wariant z adresu (?scenes=), a bez niego kolejny z ROTATE; undefined, gdy miejsce go nie ma. */
export function coverScene(id: string): string | undefined {
  const own = ROTATE[id];
  let key = `${id}-${SCENES_COVER}`;
  if (!file(key) && own) {
    turn[id] = (turn[id] ?? Math.floor(Math.random() * own.length)) + 1;
    key = `${id}-${own[turn[id] % own.length]}`;
  }
  const url = file(key);
  return url && `<svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${ALT[key] ?? ''}"><image href="${url}" width="320" height="200"/></svg>`;
}
