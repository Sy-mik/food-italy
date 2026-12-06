/**
 * Walidacja ikon w src/icons/ (dania) i src/wine/icons/ (wina): viewBox, waga pliku, kolory z palety (src/icon-palette.ts).
 * Uruchom: npm run check:icons
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { ICON_COLORS, ICON_RULES, WINE_ICON_COLORS } from '../src/icon-palette';

const DIRS: { dir: string; label: string; colors: Set<string> }[] = [
  { dir: join(import.meta.dirname, '../src/icons'), label: '', colors: ICON_COLORS },
  { dir: join(import.meta.dirname, '../src/wine/icons'), label: 'wine/', colors: WINE_ICON_COLORS },
];
const errors: string[] = [];
let count = 0;

for (const { dir, label, colors: palette } of DIRS) for (const name of readdirSync(dir).filter((f) => f.endsWith('.svg')).sort()) {
  count++;
  const file = label + name;
  const path = join(dir, name);
  const svg = readFileSync(path, 'utf8');
  const bytes = statSync(path).size;

  const viewBox = svg.match(/<svg[^>]*\bviewBox="([^"]+)"/)?.[1];
  if (viewBox !== ICON_RULES.viewBox) errors.push(`${file}: viewBox "${viewBox ?? 'brak'}", wymagany "${ICON_RULES.viewBox}"`);
  if (bytes > ICON_RULES.maxBytes) errors.push(`${file}: ${bytes} B, limit ${ICON_RULES.maxBytes} B`);

  const colors = new Set((svg.match(/#[0-9a-fA-F]{3,8}\b/g) ?? []).map((c) => c.toLowerCase()));
  const off = [...colors].filter((c) => !palette.has(c));
  if (off.length) errors.push(`${file}: kolory spoza palety: ${off.join(', ')}`);
  if (/<style|<image|<script|style="/.test(svg)) errors.push(`${file}: niedozwolone <style>, <image>, <script> lub atrybut style`);
}

if (errors.length) {
  console.error(`✗ Ikony: ${errors.length} problem(y) w ${count} plikach:\n  ` + errors.join('\n  '));
  process.exit(1);
}
console.log(`✓ Ikony: ${count} plików, wszystkie zgodne z paletą i limitami.`);
