/** Sceny 8-bit w karcie dania. Danie wskazuje scenę polem "scene"; bez niego gra scena zapasowa REVEAL. */
export const SCENE_IDS = ['roll', 'toss', 'pound', 'twirl', 'fry', 'stack'] as const;
export type SceneId = (typeof SCENE_IDS)[number];
