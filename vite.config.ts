import { defineConfig } from 'vite';

// three.js (objaśnienia „How it's made” w src/explainers) trafia do osobnego pliku ładowanego
// dopiero po kliknięciu. Ten plik ma ~640 kB, więc podnosimy próg ostrzeżenia o dużych plikach.
export default defineConfig({
  build: { chunkSizeWarningLimit: 700 },
});
