// Stolice regionów (capoluoghi di regione) na widoku całych Włoch: mapa pokazuje je zamiast pieczątek dań.
// Klucz to kod ISTAT regionu, współrzędne [długość, szerokość]. Stolica z gotową planszą „Food capitals”
// (src/explainers/capitals/members.ts, CAPITAL_OF_REGION) otwiera miasto, pozostałe otwierają region.
export const REGION_CAPITALS: Record<string, { name: string; coords: [number, number] }> = {
  '01': { name: 'Torino', coords: [7.6869, 45.0703] },
  '02': { name: 'Aosta', coords: [7.3201, 45.737] },
  '03': { name: 'Milano', coords: [9.19, 45.4642] },
  '04': { name: 'Trento', coords: [11.1217, 46.0679] },
  '05': { name: 'Venezia', coords: [12.3155, 45.4408] },
  '06': { name: 'Trieste', coords: [13.7768, 45.6495] },
  '07': { name: 'Genova', coords: [8.9463, 44.4056] },
  '08': { name: 'Bologna', coords: [11.3426, 44.4949] },
  '09': { name: 'Firenze', coords: [11.2558, 43.7696] },
  '10': { name: 'Perugia', coords: [12.3888, 43.1107] },
  '11': { name: 'Ancona', coords: [13.5189, 43.6158] },
  '12': { name: 'Roma', coords: [12.4964, 41.9028] },
  '13': { name: "L'Aquila", coords: [13.3995, 42.3498] },
  '14': { name: 'Campobasso', coords: [14.6667, 41.5603] },
  '15': { name: 'Napoli', coords: [14.2681, 40.8518] },
  '16': { name: 'Bari', coords: [16.8719, 41.1171] },
  // Basilicata: znak stoi w Materze, a nie w Potenzy, bo tam jest plansza (PLAN-ROZWOJU §21)
  '17': { name: 'Matera', coords: [16.6044, 40.6664] },
  '18': { name: 'Catanzaro', coords: [16.5987, 38.9098] },
  '19': { name: 'Palermo', coords: [13.3615, 38.1157] },
  '20': { name: 'Cagliari', coords: [9.1217, 39.2238] },
};
