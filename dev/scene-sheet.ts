// Arkusz przeglądu scen 8-bit: klatki intra i akcji obok siebie dla każdego dania ze sceną.
// Parametry adresu: ?scene=catch (tylko jedna scena), ?t=0.5,1.2 (czasy intra), ?a=0.3,1 (czasy akcji), ?n=1,3 (numery akcji), ?dish=a,b (wybrane dania), ?z=4 (powiększenie).
import { dishes } from '../src/data';
import { H, W, backdropFor } from '../src/pixel/engine';
import { SCENES } from '../src/pixel/scenes';

const q = new URLSearchParams(location.search);
const only = q.get('scene'), onlyDish = q.get('dish'), zoom = Number(q.get('z') ?? 2);
const list = (k: string, d: number[]) => (q.get(k) ? q.get(k)!.split(',').map(Number) : d);
const times = list('t', [0.5, 1.2, 1.9, 2.6, 4]);
const acts = list('a', [0.3, 0.9, 1.5, 2.5]);
const ns = list('n', [1, 3]);
const sheet = document.getElementById('sheet')!;
await document.fonts.load('8px "Press Start 2P"').catch(() => undefined);
for (const d of dishes) {
  if (!d.scene || (only && d.scene !== only) || (onlyDish && !onlyDish.split(',').includes(d.id))) continue;
  const sc = SCENES[d.scene];
  const env = { bg: backdropFor(d.region), dish: d.id, region: d.region };
  const row = document.createElement('div');
  row.className = 'row';
  row.innerHTML = `<b>${d.scene} · ${d.id}</b>`;
  const add = (t: number, act: { a: number; n: number } | null) => {
    const c = document.createElement('canvas');
    c.width = W; c.height = H; c.style.width = `${W * zoom}px`; c.style.height = `${H * zoom}px`; c.title = act ? `act n=${act.n} a=${act.a}` : `t=${t}`;
    const ctx = c.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    sc.draw(ctx, t, t > sc.dur, env, act);
    row.append(c);
  };
  for (const t of times) add(t, null);
  for (const n of ns) for (const a of acts) add(sc.dur + 1, { a, n });
  sheet.append(row);
}
document.body.dataset.ready = '1';
