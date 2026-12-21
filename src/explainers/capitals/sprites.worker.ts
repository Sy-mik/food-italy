// Obrazki wiosek na mapie (src/map-plots.ts) liczone poza głównym wątkiem. Silnik plansz buduje całe miasto (setki ms na
// miasto), co na głównym wątku zamrażało stronę przy każdym otwarciu, bo mapa liczy wioski wszystkich miast w tle.
// Wiadomość do workera: { city, urgent? }. Miasta liczą się po jednym, z przerwą na nowe wiadomości, więc miasto, którego
// mapa potrzebuje teraz (urgent), wskakuje na początek kolejki. Odpowiedź: { city, plots } albo { city, error }.
// Każda działka to id, nazwa, dania, wymiary i obrazek: PNG (Blob) z OffscreenCanvas albo, bez niego, surowe piksele
// (przekazane bez kopiowania), z których PNG robi główny wątek.
import { engineFor } from './engine';
import { CITIES } from './cities';
import { BOARDLESS, type CapitalId } from './members';

export interface SpriteMsg { city: string; urgent?: boolean }
export interface SpritePlot { id: string; name: string; dishes: string[]; w: number; h: number; png?: Blob; px?: Uint32Array }
export type SpriteReply = { city: string; plots: SpritePlot[] } | { city: string; error: string };

const queue: string[] = [];
let busy = false;

self.onmessage = (e: MessageEvent<SpriteMsg>) => {
  const { city, urgent } = e.data;
  const i = queue.indexOf(city);
  if (i >= 0) queue.splice(i, 1);
  if (urgent) queue.unshift(city); else queue.push(city);
  if (!busy) { busy = true; setTimeout(next, 0); }
};

async function next() {
  const id = queue.shift();
  if (!id) { busy = false; return; }
  try {
    const city = CITIES[id as keyof typeof CITIES];
    const plots: SpritePlot[] = [], transfer: Transferable[] = [];
    if (city && !BOARDLESS.includes(id as CapitalId)) { // stolice bez planszy 3×3 nie mają działek
      const info = new Map(city.tags.map((t) => [t.id, t]));
      for (const s of engineFor(city).renderPlotPixels(city)) {
        const t = info.get(s.id)!, p: SpritePlot = { id: s.id, name: t.name, dishes: t.dishes ?? [], w: s.w, h: s.h };
        const cv = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(s.w, s.h) : null, g = cv?.getContext('2d');
        if (cv && g && 'convertToBlob' in cv) {
          g.putImageData(new ImageData(new Uint8ClampedArray(s.px.buffer as ArrayBuffer, s.px.byteOffset, s.px.byteLength), s.w, s.h), 0, 0);
          p.png = await cv.convertToBlob();
        } else { p.px = s.px; transfer.push(s.px.buffer); }
        plots.push(p);
      }
    }
    self.postMessage({ city: id, plots } satisfies SpriteReply, { transfer });
  } catch (err) {
    self.postMessage({ city: id, error: String(err) } satisfies SpriteReply);
  }
  setTimeout(next, 0);
}
