import { defineConfig } from 'vite';

// three.js (objaśnienia „How it's made” w src/explainers) trafia do osobnego pliku ładowanego
// dopiero po kliknięciu. Ten plik ma ~640 kB, więc podnosimy próg ostrzeżenia o dużych plikach.
// BASE_PATH ustawia workflow GitHub Pages (strona żyje pod /food-italy/); lokalnie zostaje „/”.
// Dwie strony: jedzenie (index.html) i wino (wine/index.html, docs/PLAN-WINA.md, krok 1).
export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  build: {
    chunkSizeWarningLimit: 700,
    rollupOptions: { input: { main: 'index.html', wine: 'wine/index.html' } },
  },
});
