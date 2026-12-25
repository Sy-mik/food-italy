// Sardynia na planszy: mapa z sardegna.ts razem ze scenami i znacznikami dużej karty i ozdobami mapy na Canvas. Osobny
// plik od B-091 (15 grudnia 2026): pilot ?seamless (src/map/seamless.ts) czyta tylko mapę (SARDEGNA_MAP), więc sceny
// (ok. 16 kB gzip) i winiety dioramy trafiają do kawałka planszy i nie wczytują się przy przybliżaniu mapy kraju.
import GEO from '../data/sardegna.flat.json';
import { SARDEGNA_MAP, SEA_PROPS } from './sardegna';
import { nuraghe } from './art';
import { scenePastori } from './scenes/pastori';
import { sceneCabras } from './scenes/cabras';
import { sceneGavoi } from './scenes/gavoi';
import { sceneBarbagia } from './scenes/barbagia';
import { sceneOgliastra } from './scenes/ogliastra';
import { sceneGallura } from './scenes/gallura';
import { sceneMercato } from './scenes/mercato';
import { sceneTrattoria } from './scenes/trattoria';
import { scenePasticceria } from './scenes/pasticceria';
import type { FlatRegion } from './region';
import { cagliari } from './scenes/stolice-4';

const M = GEO.marks as Record<string, number[]>;

export const SARDEGNA_FLAT: FlatRegion = {
  ...SARDEGNA_MAP,
  cityScene: cagliari,
  // własne sceny: ognisko pasterzy (art.ts), laguna Cabras i Gavoi (scenes/, sesja food-italy-35, 12 grudnia 2026);
  // Barbagia, Ogliastra, Gallura i trzy pieczątki w Cagliari (scenes/ z 90ca666, podpięte w B-067, 15 grudnia 2026),
  // które dotąd pokazywały winietę z mapy, a pieczątki winietę samego miasta
  scenes: {
    pastori: scenePastori, cabras: sceneCabras, gavoi: sceneGavoi,
    barbagia: sceneBarbagia, ogliastra: sceneOgliastra, gallura: sceneGallura,
    mercato: sceneMercato, trattoria: sceneTrattoria, pasticceria: scenePasticceria,
  },
  /** Znaczniki na scenach karty (punkt 7 listy ulepszeń, 12 grudnia 2026): tylko tam, gdzie na rysunku jest coś, na co
   *  da się wskazać; ognisko odczytane z siatki nałożonej na scenę, Cabras i Gavoi z kodu scen od food-italy-35
   *  (przesunięty element = nowy punkt). */
  hotspots: {
    pastori: { 'The pig': [110, 136], 'The salt': [225, 134], Flavours: [24, 178], 'Other ways': [206, 178] },
    cabras: { 'What it is': [252, 160], 'The lagoon': [62, 125], 'At the table': [299, 177] },
    gavoi: { 'The villages': [250, 95], 'The name': [154, 165], 'The cheese': [214, 177], History: [203, 143] },
  },
  /** mapa na Canvas (?render=canvas, canvas.ts): te same ozdoby co w `decor` (nuraghe w Barumini, kompas, podziałka, łódź, ozdoby morza SEA_PROPS z B-183) */
  dio: {
    compass: [-79, 112], bar: [48, 136], boats: [[-90, 70]],
    props: [{ svg: nuraghe(M.barumini[0], M.barumini[1], 0.32), box: [M.barumini[0] - 6, M.barumini[1] - 6.5, 12, 7.5] },
      ...SEA_PROPS.map((p) => ({ ...p, alpha: 0.5 }))],
    // winiety w stylu dioramy (B-013) dokłada dio-vigs.ts; duża karta ma własne sceny wszystkich miejsc (B-067)
  },
};
