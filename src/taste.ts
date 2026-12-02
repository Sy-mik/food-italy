import type { Dish } from './schema';

/** Osie sześciokąta, zgodnie z ruchem wskazówek zegara od góry. Ostrość (heat) jest osobno. */
const AXES = ['sweet', 'sour', 'bitter', 'salty', 'umami', 'rich'] as const;
const LABEL: Record<keyof NonNullable<Dish['taste']>, string> = {
  sweet: 'Sweet', sour: 'Sour', bitter: 'Bitter', salty: 'Salty', umami: 'Umami', rich: 'Richness', heat: 'Heat',
};

/** Profil smaku: sześciokąt (0–5 na osi) i kropkowa skala ostrości. Pusty string, gdy danie nie ma pola taste. */
export function tasteHtml(d: Dish): string {
  const t = d.taste;
  if (!t) return '';
  const size = 300, c = size / 2, R = 92, ex = 46;
  const pt = (i: number, v: number) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / AXES.length;
    return [c + (Math.cos(a) * R * v) / 5, c + (Math.sin(a) * R * v) / 5];
  };
  const poly = (vals: number[]) => vals.map((v, i) => pt(i, v).map((x) => x.toFixed(1)).join(',')).join(' ');
  const label = 'Estimated taste profile: ' + Object.entries(t).map(([k, v]) => `${LABEL[k as keyof typeof LABEL]} ${v} of 5`).join(', ');

  let svg = `<svg class="taste-hex" viewBox="${-ex} 0 ${size + 2 * ex} ${size}" role="img" aria-label="${label}">`;
  for (let k = 5; k >= 1; k--)
    svg += `<polygon points="${poly(AXES.map(() => k))}" class="${k === 5 ? 'grid outer' : 'grid'}"/>`;
  AXES.forEach((_, i) => {
    const [x, y] = pt(i, 5);
    svg += `<line x1="${c}" y1="${c}" x2="${x}" y2="${y}" class="grid"/>`;
  });
  svg += `<polygon class="val" points="${poly(AXES.map((a) => Math.max(t[a], 0.25)))}"/>`;
  AXES.forEach((a, i) => {
    const [x, y] = pt(i, Math.max(t[a], 0.25));
    svg += `<circle cx="${x}" cy="${y}" r="3.5" class="dot"/>`;
  });
  AXES.forEach((a, i) => {
    const [x, y] = pt(i, 6.2);
    const anchor = Math.abs(x - c) < 2 ? 'middle' : x > c ? 'start' : 'end';
    svg += `<text x="${x}" y="${y + 5}" text-anchor="${anchor}">${LABEL[a]}<tspan class="num"> ${t[a]}</tspan></text>`;
  });
  svg += '</svg>';

  const dots = [1, 2, 3, 4, 5].map((k) => `<i class="${k <= t.heat ? 'on' : ''}"></i>`).join('');
  return `<section class="taste">
    <h3>Taste profile <small>Estimated · 0 to 5</small></h3>
    ${svg}
    <div class="taste-heat" aria-hidden="true"><span>Heat · ${t.heat}</span><span class="dots">${dots}</span></div>
  </section>`;
}
