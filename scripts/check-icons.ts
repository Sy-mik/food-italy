/**
 * Walidacja ikon w src/icons/: viewBox, waga pliku, kolory z palety (src/icon-palette.ts).
 * Uruchom: npm run check:icons
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { ICON_COLORS, ICON_RULES } from '../src/icon-palette';

const dir = join(import.meta.dirname, '../src/icons');
const errors: string[] = [];
let count = 0;

for (const file of readdirSync(dir).filter((f) => f.endsWith('.svg')).sort()) {
  count++;
  const path = join(dir, file);
  const svg = readFileSync(path, 'utf8');
  const bytes = statSync(path).size;

  const viewBox = svg.match(/<svg[^>]*\bviewBox="([^"]+)"/)?.[1];
  if (viewBox !== ICON_RULES.viewBox) errors.push(`${file}: viewBox "${viewBox ?? 'brak'}", wymagany "${ICON_RULES.viewBox}"`);
  if (bytes > ICON_RULES.maxBytes) errors.push(`${file}: ${bytes} B, limit ${ICON_RULES.maxBytes} B`);

  const colors = new Set((svg.match(/#[0-9a-fA-F]{3,8}\b/g) ?? []).map((c) => c.toLowerCase()));
  const off = [...colors].filter((c) => !ICON_COLORS.has(c));
  if (off.length) errors.push(`${file}: kolory spoza palety: ${off.join(', ')}`);
  if (/<style|<image|<script|style="/.test(svg)) errors.push(`${file}: niedozwolone <style>, <image>, <script> lub atrybut style`);
}

if (errors.length) {
  console.error(`✗ Ikony: ${errors.length} problem(y) w ${count} plikach:\n  ` + errors.join('\n  '));
  process.exit(1);
}
console.log(`✓ Ikony: ${count} plików, wszystkie zgodne z paletą i limitami.`);
