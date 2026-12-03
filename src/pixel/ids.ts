/** Sceny 8-bit w karcie dania. Danie wskazuje scenę polem "scene"; bez niego gra scena zapasowa REVEAL. */
export const SCENE_IDS = ['roll', 'toss', 'pound', 'twirl', 'fry', 'stack', 'slice', 'fold', 'bake', 'catch', 'pick', 'stretch', 'stir', 'grill', 'shape', 'dig', 'spice', 'drip', 'pipe', 'rise', 'strum', 'cut', 'pan', 'sandwich', 'scoop', 'wrap', 'age', 'dunk'] as const;
export type SceneId = (typeof SCENE_IDS)[number];

/** Danie-wizytówka sceny: do niego prowadzi skrót „8-bit” w nagłówku. */
export const SCENE_SHOWCASE: Record<SceneId, string> = {
  roll: 'parmigiano-reggiano', toss: 'pizza-napoletana', pound: 'pesto-genovese', twirl: 'cacio-e-pepe', fry: 'arancine',
  stack: 'tiramisu', slice: 'prosciutto-di-parma', fold: 'tortellini', bake: 'focaccia-genovese',
  catch: 'sarde-in-saor', pick: 'peperoni-cruschi', stretch: 'mozzarella-di-bufala',
  stir: 'risotto-alla-milanese', grill: 'bistecca-fiorentina',
  shape: 'orecchiette-cime-di-rapa', dig: 'tartufo-bianco-alba', spice: 'nduja', drip: 'aceto-balsamico-tradizionale',
  pipe: 'cannolo', rise: 'panettone', strum: 'spaghetti-alla-chitarra', cut: 'tagliatelle-al-ragu',
  pan: 'cotoletta-alla-milanese', sandwich: 'lampredotto', scoop: 'granita-siciliana',
  wrap: 'strudel-di-mele', age: 'gorgonzola', dunk: 'cantucci',
};
