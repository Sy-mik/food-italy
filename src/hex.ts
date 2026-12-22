// Wykres profilu 0–5 na N osiach (sześciokąt przy 6 osiach). Bez wiedzy o daniach: osie podaje wywołujący,
// dania w src/taste.ts, wina własne (docs/PLAN-WINA.md, krok 0). Style: .taste-hex w style.css.

export interface HexAxis { key: string; label: string }

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Osie zgodnie z ruchem wskazówek zegara od góry. `vs`: drugi profil nałożony na wykres. */
export function hexSvg(t: Record<string, number>, axes: readonly HexAxis[], vs?: Record<string, number>, label = ''): string {
  const size = 300, c = size / 2, R = 92, ex = 46;
  const pt = (i: number, v: number) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / axes.length;
    return [c + (Math.cos(a) * R * v) / 5, c + (Math.sin(a) * R * v) / 5];
  };
  const poly = (vals: number[]) => vals.map((v, i) => pt(i, v).map((x) => x.toFixed(1)).join(',')).join(' ');
  const shape = (x: Record<string, number>, cls: string) => `<polygon class="${cls}" points="${poly(axes.map((a) => Math.max(x[a.key], 0.25)))}"/>`
    + axes.map((a, i) => { const [px, py] = pt(i, Math.max(x[a.key], 0.25)); return `<circle cx="${px}" cy="${py}" r="3.5" class="dot ${cls}-dot"/>`; }).join('');

  let svg = `<svg class="taste-hex" viewBox="${-ex} 24 ${size + 2 * ex} ${size - 48}" role="img" aria-label="${esc(label)}">`;
  for (let k = 5; k >= 1; k--) svg += `<polygon points="${poly(axes.map(() => k))}" class="${k === 5 ? 'grid outer' : 'grid'}"/>`;
  axes.forEach((_, i) => { const [x, y] = pt(i, 5); svg += `<line x1="${c}" y1="${c}" x2="${x}" y2="${y}" class="grid"/>`; });
  svg += shape(t, 'val');
  if (vs) svg += shape(vs, 'val2');
  axes.forEach((a, i) => {
    const [x, y] = pt(i, 6.2);
    const anchor = Math.abs(x - c) < 2 ? 'middle' : x > c ? 'start' : 'end';
    svg += `<text x="${x}" y="${y + 5}" text-anchor="${anchor}">${a.label}<tspan class="num"> ${t[a.key]}</tspan>${vs ? `<tspan class="num2">·${vs[a.key]}</tspan>` : ''}</text>`;
  });
  return svg + '</svg>';
}
