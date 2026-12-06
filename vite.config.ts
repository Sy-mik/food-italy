import { defineConfig } from 'vite';

// three.js (objaśnienia „How it's made” w src/explainers) trafia do osobnego pliku ładowanego
// dopiero po kliknięciu. Ten plik ma ~640 kB, więc podnosimy próg ostrzeżenia o dużych plikach.
// BASE_PATH ustawia workflow GitHub Pages (strona żyje pod /food-italy/); lokalnie zostaje „/”.
// Strony: jedzenie (index.html), napoje (drinks/index.html, docs/PLAN-NAPOJE.md), sezony (seasons/index.html,
// plan modułu Seasons) i przekierowanie
// ze starego adresu wine/ (był na produkcji po kroku 1 z docs/PLAN-WINA.md).
// dev/city-phone.html to prototyp planszy miasta na telefon: jest w buildzie tylko po to, żeby dało się go sprawdzić
// na prawdziwym telefonie (nic do niego nie prowadzi z aplikacji).
export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  build: {
    chunkSizeWarningLimit: 700,
    rollupOptions: { input: { main: 'index.html', drinks: 'drinks/index.html', seasons: 'seasons/index.html', wine: 'wine/index.html', cityPhone: 'dev/city-phone.html' } },
  },
});
