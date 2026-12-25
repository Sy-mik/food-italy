// Spód dioramy do płynnego przybliżania (dioCutout) malowany poza głównym wątkiem: obraz ma do 12 Mpx, a na głównym wątku
// zatrzymywał pierwsze przybliżenie regionu na 0,7–1,2 s. Odpowiedź: PNG albo tekst błędu, wtedy maluje główny wątek (seamless.ts).
import { canvas, dioCutout, type CutoutRegion } from './dio-paint';

export interface CutoutMsg { R: CutoutRegion; w: number; h: number; box: number[]; k: number }

self.onmessage = async ({ data: { R, w, h, box, k } }: MessageEvent<CutoutMsg>) => {
  try {
    const cv = canvas(w, h);
    await dioCutout(R, cv, box, k);
    self.postMessage(await (cv as unknown as OffscreenCanvas).convertToBlob());
  } catch (e) { self.postMessage(String(e)); }
};
