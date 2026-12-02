// Dane osi dojrzewania. Prototyp i lista źródeł: prototypes/aging-timeline.html.
// src: 'spec' = disciplinare DOP, 'cons' = strona konsorcjum lub regionu, 'est' = nasz szacunek (bez źródła).
// Wszystkie kolory, liczby kryształków itp. w kf oraz wartości smaku 0–5 to szacunki.
export type Src = 'spec' | 'cons' | 'est';
export type Taste = { sweet: number; sour: number; bitter: number; salty: number; umami: number; rich: number };
/** Klatka kluczowa wyglądu: liczby i kolory #rrggbb interpolowane między klatkami. */
export type Vis = { at: number; taste: Taste; [k: string]: number | string | Taste };
export interface Product {
  id: string; dish: string; name: string; tag: string; cat: string; region: string;
  unit: 'mo' | 'yr'; max: number; step: number; start: number; min: number; minNote: string;
  draw: 'cheese' | 'ham' | 'balsamic'; compare: number[]; stepsSrc?: Src; dots?: string;
  classes: { from: number; to: number; name: string; src: Src; note: string }[];
  pins: { at: number; label: string; step: string; up?: boolean }[];
  looks: { from: number; text: string }[];
  tastes: { from: number; src: Src; text: string }[];
  kf: Vis[];
}

/* spec = official DOP specification; cons = consortium / regional sheet; est = our estimate */
export const PRODUCTS: Product[] = [
  {
    id: 'parmigiano', dish: 'parmigiano-reggiano', name: 'Parmigiano Reggiano', tag: 'DOP', cat: 'formaggio', region: 'Emilia-Romagna · cow’s milk',
    unit: 'mo', max: 48, step: 1, start: 24, min: 12, minNote: 'Not sold before 12 months', draw: 'cheese',
    compare: [12, 24, 36],
    classes: [
      { from: 12, to: 20, name: 'Delicato', src: 'spec', note: 'specification descriptor, 12–19 months' },
      { from: 20, to: 27, name: 'Armonico', src: 'spec', note: 'specification descriptor, about 20–26 months' },
      { from: 27, to: 35, name: 'Aromatico', src: 'spec', note: 'specification descriptor, about 27–34 months' },
      { from: 35, to: 46, name: 'Intenso', src: 'spec', note: 'specification descriptor, about 35–45 months' },
      { from: 46, to: 48, name: 'Beyond Intenso', src: 'est', note: 'no descriptor in the specification' },
    ],
    pins: [
      { at: 12, label: '12 · DOP minimum', step: 'Minimum aging of 12 months, then inspection by hammer test' },
      { at: 18, label: '18 · Export', step: 'Optional “Export” mark allowed from 18 months', up: true },
      { at: 24, label: '24 · Premium', step: 'Optional “Premium” mark allowed from 24 months (with sensory test)' },
    ],
    looks: [
      { from: 0, text: 'Still in the aging room. The paste is pale and springy, the rind thin and light. It cannot be sold as Parmigiano Reggiano yet.' },
      { from: 12, text: 'Pale straw paste, still a little elastic and moist. Few or no crystals.' },
      { from: 20, text: 'Golden paste that breaks into flakes. The first white, crunchy specks of tyrosine appear.' },
      { from: 27, text: 'Deeper gold, drier and crumbly along the grain. Crystals are common.' },
      { from: 35, text: 'Amber and very dry, breaks into hard grains. Crystals all through the paste, rind dark and thick.' },
    ],
    tastes: [
      { from: 0, src: 'est', text: 'Not tasted at this age.' },
      { from: 12, src: 'est', text: 'Milky and buttery with a light, yogurt-like tang.' },
      { from: 20, src: 'est', text: 'Nutty and broth-like, the balance most people know.' },
      { from: 24, src: 'cons', text: '<q>It is around 24 months that Parmigiano Reggiano reaches its most suitable maturity</q> says the consortium. Our note: nutty, savoury, broth-like.' },
      { from: 27, src: 'est', text: 'Toasted nuts and spice, saltier and more savoury.' },
      { from: 35, src: 'est', text: 'Strong, savoury and slightly sharp. Small pieces, not shavings.' },
    ],
    kf: [
      { at: 0, paste: '#f6ebc4', rind: '#ead6a0', rindW: 7, crystals: 0, flakes: 0.05, eyes: 0, gloss: 0.7, taste: { sweet: 2, sour: 2, bitter: 0, salty: 2, umami: 1, rich: 3 } },
      { at: 12, paste: '#f1dc9c', rind: '#dcb265', rindW: 10, crystals: 0.08, flakes: 0.25, eyes: 0, gloss: 0.4, taste: { sweet: 2, sour: 1, bitter: 0, salty: 3, umami: 3, rich: 3 } },
      { at: 24, paste: '#e9cb7a', rind: '#c69246', rindW: 13, crystals: 0.45, flakes: 0.55, eyes: 0, gloss: 0.2, taste: { sweet: 1, sour: 1, bitter: 0, salty: 4, umami: 5, rich: 3 } },
      { at: 36, paste: '#e1bb5f', rind: '#ae7735', rindW: 15, crystals: 0.75, flakes: 0.8, eyes: 0, gloss: 0.1, taste: { sweet: 1, sour: 1, bitter: 1, salty: 4, umami: 5, rich: 4 } },
      { at: 48, paste: '#d8ac4f', rind: '#9a6529', rindW: 17, crystals: 1, flakes: 1, eyes: 0, gloss: 0, taste: { sweet: 1, sour: 1, bitter: 1, salty: 5, umami: 5, rich: 4 } },
    ],
    dots: 'PARMIGIANO REGGIANO',
  },
  {
    id: 'montasio', dish: 'montasio', name: 'Montasio', tag: 'DOP', cat: 'formaggio', region: 'Friuli-Venezia Giulia & Veneto · cow’s milk',
    unit: 'mo', max: 24, step: 0.5, start: 10, min: 2, minNote: 'Not sold before 60 days', draw: 'cheese',
    compare: [2, 10, 18],
    classes: [
      { from: 2, to: 4, name: 'Fresco', src: 'spec', note: 'at least 60 days' },
      { from: 4, to: 10, name: 'Mezzano', src: 'spec', note: 'at least 120 days' },
      { from: 10, to: 18, name: 'Stagionato', src: 'spec', note: 'at least 10 months' },
      { from: 18, to: 24, name: 'Stravecchio', src: 'spec', note: 'at least 18 months' },
    ],
    pins: [
      { at: 2, label: '60 days · Fresco', step: 'Minimum 60 days: may be sold as “fresco”' },
      { at: 4, label: '120 days · Mezzano', step: 'From 120 days: “mezzano”', up: true },
      { at: 10, label: '10 · Stagionato', step: 'From 10 months: “stagionato”' },
      { at: 18, label: '18 · Stravecchio', step: 'From 18 months: “stravecchio”', up: true },
    ],
    looks: [
      { from: 0, text: 'Freshly salted wheel, soft and white. Not yet Montasio for sale.' },
      { from: 2, text: 'Ivory paste with small, even eyes and a smooth, elastic rind (the specification describes it at 60 days as compact with light eyes, straw-tinted).' },
      { from: 4, text: 'Firmer and more straw-coloured, eyes still visible, rind darkening.' },
      { from: 10, text: 'Hard and slightly crumbly at the edge. Golden paste, eyes smaller and drier.' },
      { from: 18, text: 'Hard, grainy and golden, good for grating. A few crystals, a dark brown rind.' },
    ],
    tastes: [
      { from: 0, src: 'est', text: 'Not tasted at this age.' },
      { from: 2, src: 'est', text: 'Mild, milky and a little sweet. The young cheese for frico.' },
      { from: 4, src: 'est', text: 'Fuller and lightly nutty, still gentle.' },
      { from: 10, src: 'spec', text: 'The specification: <q>pleasant, tending to sharp in long-aged Montasio</q>. Our note: savoury and nutty with the first bite.' },
      { from: 18, src: 'est', text: 'Intense, salty and sharp, close to a grating cheese.' },
    ],
    kf: [
      { at: 0, paste: '#fbf3da', rind: '#f1e3b8', rindW: 5, crystals: 0, flakes: 0, eyes: 1, eyeSize: 1, gloss: 0.8, taste: { sweet: 2, sour: 2, bitter: 0, salty: 1, umami: 1, rich: 3 } },
      { at: 2, paste: '#f7ebc6', rind: '#e8d39b', rindW: 6, crystals: 0, flakes: 0, eyes: 1, eyeSize: 1, gloss: 0.6, taste: { sweet: 2, sour: 2, bitter: 0, salty: 2, umami: 1, rich: 3 } },
      { at: 4, paste: '#f2e0a8', rind: '#dcbd78', rindW: 7, crystals: 0, flakes: 0.1, eyes: 0.9, eyeSize: 0.9, gloss: 0.4, taste: { sweet: 2, sour: 1, bitter: 0, salty: 2, umami: 2, rich: 3 } },
      { at: 10, paste: '#ead08a', rind: '#c79a52', rindW: 9, crystals: 0.05, flakes: 0.35, eyes: 0.75, eyeSize: 0.7, gloss: 0.2, taste: { sweet: 1, sour: 1, bitter: 0, salty: 3, umami: 3, rich: 3 } },
      { at: 18, paste: '#e2c06c', rind: '#a87638', rindW: 11, crystals: 0.25, flakes: 0.6, eyes: 0.6, eyeSize: 0.55, gloss: 0.05, taste: { sweet: 1, sour: 1, bitter: 1, salty: 4, umami: 4, rich: 3 } },
      { at: 24, paste: '#dbb75e', rind: '#9a6a30', rindW: 12, crystals: 0.35, flakes: 0.7, eyes: 0.55, eyeSize: 0.5, gloss: 0, taste: { sweet: 1, sour: 1, bitter: 1, salty: 4, umami: 4, rich: 3 } },
    ],
    dots: 'MONTASIO',
  },
  {
    id: 'pecorino', dish: 'pecorino-romano', name: 'Pecorino Romano', tag: 'DOP', cat: 'formaggio', region: 'Sardinia, Lazio & Grosseto · sheep’s milk',
    unit: 'mo', max: 14, step: 0.5, start: 8, stepsSrc: 'cons', min: 5, minNote: 'Not sold before 5 months', draw: 'cheese',
    compare: [5, 8, 12],
    classes: [
      { from: 5, to: 8, name: 'Table cheese', src: 'cons', note: 'at least 5 months' },
      { from: 8, to: 14, name: 'Grating cheese', src: 'cons', note: 'at least 8 months' },
    ],
    pins: [
      { at: 5, label: '5 · table', step: 'At least 5 months for table cheese' },
      { at: 8, label: '8 · grating', step: 'At least 8 months for grating cheese' },
    ],
    looks: [
      { from: 0, text: 'Salted and drying. The paste is white and moist. Not yet for sale.' },
      { from: 5, text: 'Compact white paste, sometimes with a few small eyes, under a thin ivory rind (often coated black or neutral for export).' },
      { from: 8, text: 'Harder, drier and faintly straw-coloured. Breaks into sharp-edged chips.' },
    ],
    tastes: [
      { from: 0, src: 'est', text: 'Not tasted at this age.' },
      { from: 5, src: 'cons', text: 'Regional sheet: <q>aromatic and lightly sharp</q>. Our note: salty and tangy, the sheep’s milk is clear.' },
      { from: 8, src: 'cons', text: 'Regional sheet: <q>sharp, intense and pleasant when well aged</q>. Our note: very salty, the cheese of cacio e pepe and carbonara.' },
    ],
    kf: [
      { at: 0, paste: '#fdfaf0', rind: '#f4ead0', rindW: 5, crystals: 0, flakes: 0, eyes: 0.35, eyeSize: 0.6, gloss: 0.7, taste: { sweet: 1, sour: 2, bitter: 0, salty: 3, umami: 1, rich: 3 } },
      { at: 5, paste: '#fbf5e3', rind: '#eee0b8', rindW: 6, crystals: 0, flakes: 0.15, eyes: 0.3, eyeSize: 0.55, gloss: 0.35, taste: { sweet: 0, sour: 2, bitter: 0, salty: 4, umami: 3, rich: 3 } },
      { at: 8, paste: '#f6ecca', rind: '#e2cf98', rindW: 7, crystals: 0.05, flakes: 0.4, eyes: 0.25, eyeSize: 0.5, gloss: 0.15, taste: { sweet: 0, sour: 1, bitter: 0, salty: 5, umami: 4, rich: 3 } },
      { at: 14, paste: '#efe0b0', rind: '#d4bb7c', rindW: 8, crystals: 0.15, flakes: 0.6, eyes: 0.2, eyeSize: 0.45, gloss: 0, taste: { sweet: 0, sour: 1, bitter: 1, salty: 5, umami: 4, rich: 3 } },
    ],
    dots: 'PECORINO ROMANO',
  },
  {
    id: 'parma', dish: 'prosciutto-di-parma', name: 'Prosciutto di Parma', tag: 'DOP', cat: 'salume', region: 'Emilia-Romagna · hills south of Parma',
    unit: 'mo', max: 36, step: 0.5, start: 14, min: 14, minNote: 'Not sold before 14 months', draw: 'ham',
    compare: [14, 24, 36],
    classes: [
      { from: 0, to: 1, name: 'Salting', src: 'spec', note: 'sea salt, about 2–4 weeks in the cold room' },
      { from: 1, to: 3, name: 'Resting', src: 'spec', note: 'cold phase, salting + resting at least 90 days' },
      { from: 3, to: 14, name: 'Curing', src: 'spec', note: 'ventilated rooms, then cellars' },
      { from: 14, to: 36, name: 'Prosciutto di Parma', src: 'spec', note: 'crown brand after 14 months' },
    ],
    pins: [
      { at: 0, label: 'Salt', step: 'Salting starts curing: first salt 4–7 days, second salt 10–21 days by weight' },
      { at: 3, label: '90 days', step: 'Cold phase (salting + resting) of at least 90 days', up: true },
      { at: 5, label: '5 · lard seal', step: 'From month 5 the lean face is sealed with lard paste (sugnatura)' },
      { at: 14, label: '14 · crown', step: 'After 14 months and an inspection, the ducal crown is branded on the ham', up: true },
    ],
    looks: [
      { from: 0, text: 'A fresh leg under sea salt: pale pink lean, white fat, the skin trimmed to a rounded “chicken drumstick” shape.' },
      { from: 1, text: 'Salt washed off; the ham rests in the cold while the salt spreads to the centre. The meat darkens and firms.' },
      { from: 3, text: 'Hanging in ventilated rooms. From month 5 the exposed lean is sealed with a paste of lard, salt and pepper.' },
      { from: 14, text: 'Rosy red slices with pure white fat. Soft and moist.' },
      { from: 24, text: 'Deeper red, firmer slice, fat turning creamy. Small white specks (tyrosine) may show in the lean.' },
    ],
    tastes: [
      { from: 0, src: 'est', text: 'Raw meat in curing: not tasted at this stage.' },
      { from: 14, src: 'est', text: 'Sweet, delicate and gently salty. The fat melts on the tongue.' },
      { from: 24, src: 'est', text: 'More savoury and nutty, a longer finish.' },
      { from: 30, src: 'est', text: 'Deep, savoury and slightly gamey. The sweetness steps back.' },
    ],
    kf: [
      { at: 0, lean: '#e57f86', fat: '#fdfbf6', skin: '#f0d2b6', salt: 1, sugna: 0, crown: 0, specks: 0, taste: { sweet: 3, sour: 0, bitter: 0, salty: 3, umami: 2, rich: 3 } },
      { at: 1, lean: '#d86a73', fat: '#fcf8f0', skin: '#ebc8a8', salt: 0, sugna: 0, crown: 0, specks: 0, taste: { sweet: 3, sour: 0, bitter: 0, salty: 3, umami: 2, rich: 3 } },
      { at: 5, lean: '#cc5660', fat: '#fbf6ec', skin: '#e2bb92', salt: 0, sugna: 0, crown: 0, specks: 0, taste: { sweet: 3, sour: 0, bitter: 0, salty: 3, umami: 2, rich: 3 } },
      { at: 6, lean: '#c9525c', fat: '#fbf5ea', skin: '#dfb78c', salt: 0, sugna: 1, crown: 0, specks: 0, taste: { sweet: 3, sour: 0, bitter: 0, salty: 3, umami: 3, rich: 3 } },
      { at: 14, lean: '#c0444f', fat: '#faf2e2', skin: '#d6a876', salt: 0, sugna: 1, crown: 1, specks: 0, taste: { sweet: 3, sour: 0, bitter: 0, salty: 3, umami: 3, rich: 3 } },
      { at: 24, lean: '#ab3843', fat: '#f6e8cc', skin: '#c99a63', salt: 0, sugna: 1, crown: 1, specks: 0.4, taste: { sweet: 3, sour: 0, bitter: 0, salty: 3, umami: 4, rich: 4 } },
      { at: 36, lean: '#953040', fat: '#f1ddb6', skin: '#b88653', salt: 0, sugna: 1, crown: 1, specks: 1, taste: { sweet: 2, sour: 0, bitter: 1, salty: 3, umami: 5, rich: 4 } },
    ],
  },
  {
    id: 'balsamico', dish: 'aceto-balsamico-tradizionale', name: 'Aceto Balsamico Tradizionale di Modena', tag: 'DOP', cat: 'prodotto', region: 'Emilia-Romagna · cooked grape must',
    unit: 'yr', max: 30, step: 0.5, start: 12, stepsSrc: 'cons', min: 12, minNote: 'Not sold before 12 years', draw: 'balsamic',
    compare: [6, 12, 25],
    classes: [
      { from: 0, to: 12, name: 'In the battery', src: 'est', note: 'not yet Tradizionale' },
      { from: 12, to: 25, name: 'Affinato', src: 'cons', note: 'at least 12 years' },
      { from: 25, to: 30, name: 'Extravecchio', src: 'cons', note: 'at least 25 years' },
    ],
    pins: [
      { at: 12, label: '12 yr · Affinato', step: 'At least 12 years: Affinato' },
      { at: 25, label: '25 yr · Extravecchio', step: 'At least 25 years: Extravecchio (gold cap)' },
    ],
    looks: [
      { from: 0, text: 'Cooked must turning to vinegar, moved down the battery from bigger to smaller barrels every year as it evaporates. Brown-red and runny.' },
      { from: 12, text: 'Very dark brown and glossy. Coats a spoon and falls in a slow, thick stream.' },
      { from: 25, text: 'Almost black with a ruby edge, syrupy. A drop holds its shape on the plate.' },
    ],
    tastes: [
      { from: 0, src: 'est', text: 'Sharp and fruity, more vinegar than syrup.' },
      { from: 12, src: 'cons', text: 'Consortium: <q>an even balance of acidity and sweetness, with slight hints of wood and ripe fruit</q>.' },
      { from: 25, src: 'cons', text: 'Consortium: <q>the apex of intensity and complexity</q>, with <q>deep notes of fine wood, dried fruit and spicy nuances</q>.' },
    ],
    kf: [
      { at: 0, liquid: '#7a3a17', visc: 0.05, level: 0.95, bottle: 0, gold: 0, taste: { sweet: 2, sour: 5, bitter: 0, salty: 0, umami: 0, rich: 0 } },
      { at: 6, liquid: '#5a2a12', visc: 0.3, level: 0.8, bottle: 0, gold: 0, taste: { sweet: 3, sour: 5, bitter: 0, salty: 0, umami: 1, rich: 0 } },
      { at: 12, liquid: '#3d1c0d', visc: 0.6, level: 0.7, bottle: 1, gold: 0, taste: { sweet: 4, sour: 4, bitter: 1, salty: 0, umami: 1, rich: 0 } },
      { at: 25, liquid: '#22100a', visc: 0.9, level: 0.6, bottle: 1, gold: 1, taste: { sweet: 5, sour: 3, bitter: 1, salty: 0, umami: 1, rich: 1 } },
      { at: 30, liquid: '#1c0d08', visc: 1, level: 0.58, bottle: 1, gold: 1, taste: { sweet: 5, sour: 3, bitter: 1, salty: 0, umami: 1, rich: 1 } },
    ],
  },
];
