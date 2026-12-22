// Ustawienia generatora build.mjs dla każdego regionu: nazwa w ISTAT, progi arkuszy wysokości (najwyżej 5: kolory p1–p5),
// zapas kadru [lewo, góra, prawo, dół] km, punkty (nazwa z osm-places.json albo [lon, lat]) i nazwy krain [lon, lat].
// Położenia nazw krain są umowne (to tylko miejsce podpisu na mapie).
export const REGIONS = {
  puglia: {
    istat: 'Puglia', bands: [100, 250, 400, 600, 850], pad: [30, 16, 34, 22],
    marks: { foggia: 'Foggia', barletta: 'Barletta', taranto: 'Taranto', brindisi: 'Brindisi', matera: 'Matera', bari: 'Bari' },
    areas: { Gargano: [15.93, 41.83], Tavoliere: [15.62, 41.5], 'Monti Dauni': [15.17, 41.33], Murge: [16.45, 40.98], Salento: [18.1, 40.12],
      Molise: [14.75, 41.75], Campania: [15.0, 41.05], Basilicata: [15.85, 40.3], 'Mare Adriatico': [17.1, 41.75], 'Mar Ionio': [17.6, 39.95] },
  },
  emilia: {
    istat: 'Emilia-Romagna', bands: [60, 200, 600, 1000, 1500], pad: [30, 40, 40, 30],
    marks: { piacenza: 'Piacenza', parma: 'Parma', reggio: 'Reggio Emilia', modena: 'Modena', ravenna: 'Ravenna', forli: 'Forlì', cesena: 'Cesena', cimone: 'Monte Cimone' },
    areas: { 'Pianura Padana': [11.3, 44.95], Appennino: [10.2, 44.3], Romagna: [11.85, 44.05], 'Delta del Po': [12.28, 44.88],
      Lombardia: [9.4, 45.15], Veneto: [11.25, 45.2], Toscana: [11.58, 43.72], Liguria: [9.35, 44.4], Marche: [12.9, 43.55], 'Mare Adriatico': [12.8, 44.36] },
  },
  molise: {
    istat: 'Molise', bands: [300, 600, 900, 1200, 1600], pad: [40, 30, 50, 30],
    marks: { isernia: 'Isernia', miletto: 'Monte Miletto' },
    areas: { Matese: [14.35, 41.35],
      Abruzzo: [13.85, 42.05], Puglia: [15.3, 41.55], Campania: [14.55, 41.22], Lazio: [13.8, 41.6], 'Mare Adriatico': [15.1, 42.25] },
  },
  toscana: {
    istat: 'Toscana', bands: [100, 300, 600, 1000, 1500], pad: [50, 24, 30, 24],
    marks: { pisa: 'Pisa', lucca: 'Lucca', pistoia: 'Pistoia', prato: 'Prato', arezzo: 'Arezzo', grosseto: 'Grosseto', massa: 'Massa', amiata: 'Monte Amiata' },
    areas: { Chianti: [11.38, 43.52], Mugello: [11.4, 44.0], Garfagnana: [10.38, 44.18], Casentino: [11.8, 43.78], Valdarno: [11.6, 43.6],
      Liguria: [9.42, 44.4], 'Emilia-Romagna': [11.1, 44.35], Umbria: [12.42, 42.88], Lazio: [11.95, 42.42], Marche: [12.68, 43.8], 'Mar Tirreno': [10.3, 42.55], 'Mar Ligure': [9.75, 43.55] },
  },
  liguria: {
    istat: 'Liguria', bands: [200, 500, 900, 1300, 1700], pad: [30, 40, 30, 50],
    marks: { imperia: 'Imperia', savona: 'Savona', spezia: 'La Spezia', nice: 'Nice', saccarello: 'Monte Saccarello' },
    areas: { 'Riviera di Ponente': [7.95, 43.75],
      Piemonte: [8.3, 44.6], 'Emilia-Romagna': [9.9, 44.75], Toscana: [10.15, 44.2], France: [7.3, 43.98], 'Mar Ligure': [8.6, 43.55] },
  },
  abruzzo: {
    istat: 'Abruzzo', bands: [300, 800, 1300, 1800, 2400], pad: [40, 30, 50, 30],
    marks: { chieti: 'Chieti', avezzano: 'Avezzano', cornogrande: 'Corno Grande', amaro: 'Monte Amaro' },
    areas: { Maiella: [14.12, 42.15],
      Lazio: [12.95, 41.95], Marche: [13.48, 43.05], Molise: [14.75, 41.85], 'Mare Adriatico': [14.75, 42.75] },
  },
  basilicata: {
    istat: 'Basilicata', bands: [300, 600, 1000, 1400, 1900], pad: [40, 26, 40, 26],
    marks: { potenza: 'Potenza', taranto: 'Taranto', pollino: 'Monte Pollino' },
    areas: { Murgia: [16.45, 40.78], Vulture: [15.65, 40.95], 'Val d’Agri': [15.95, 40.38], 'Dolomiti Lucane': [16.12, 40.55],
      Puglia: [16.3, 41.1], Campania: [15.15, 40.35], Calabria: [16.7, 39.78], 'Mar Tirreno': [15.45, 39.75], 'Mar Ionio': [16.95, 39.85] },
  },
  sicilia: {
    // `keep`: tylko pierścienie ISTAT w tym prostokącie [lon0, lat0, lon1, lat1]: poza kadrem zostają Wyspy Pelagie (Lampedusa, Linosa, Lampione)
    istat: 'Sicilia', keep: [11.8, 36.5, 16.0, 39.0], bands: [150, 400, 800, 1300, 2200], pad: [34, 22, 34, 26],
    marks: { messina: 'Messina', siracusa: [15.2866, 37.0755], agrigento: [13.5765, 37.3111], enna: [14.2795, 37.5676], caltanissetta: [14.0626, 37.4901], etna: [14.9934, 37.751] },
    areas: { Madonie: [13.85, 37.88], Nebrodi: [14.3, 38.0], Iblei: [14.85, 37.12], Peloritani: [15.2, 38.0],
      Calabria: [15.85, 38.45], 'Mar Tirreno': [13.6, 38.72], 'Mar Ionio': [15.0, 36.2], 'Canale di Sicilia': [14.12, 36.62] },
  },
  lombardia: {
    istat: 'Lombardia', bands: [100, 300, 1000, 2000, 3000], pad: [40, 26, 40, 30],
    marks: { como: 'Como', varese: 'Varese', lecco: 'Lecco', brescia: 'Brescia', cremona: 'Cremona', lodi: 'Lodi', pavia: 'Pavia', monza: 'Monza', adamello: 'Monte Adamello' },
    areas: { Valcamonica: [10.33, 45.98], 'Pianura Padana': [10.38, 45.22],
      Switzerland: [9.0, 46.5], Piemonte: [8.35, 45.95], 'Emilia-Romagna': [10.3, 44.82], Veneto: [11.2, 45.45], 'Trentino-Alto Adige': [10.95, 46.3] },
  },
  campania: {
    istat: 'Campania', bands: [100, 400, 800, 1200, 1600], pad: [40, 24, 40, 26],
    marks: { caserta: 'Caserta', benevento: 'Benevento', avellino: 'Avellino', salerno: 'Salerno', cervati: 'Monte Cervati' },
    areas: { Cilento: [15.18, 40.32], Irpinia: [15.3, 41.05], Sannio: [14.72, 41.25], 'Costiera Amalfitana': [14.62, 40.6],
      Lazio: [13.7, 41.45], Molise: [14.5, 41.58], Puglia: [15.5, 41.3], Basilicata: [15.8, 40.5], 'Golfo di Napoli': [14.15, 40.68], 'Mar Tirreno': [14.69, 39.89] },
  },
  umbria: {
    istat: 'Umbria', bands: [300, 500, 800, 1200, 1700], pad: [36, 20, 40, 24],
    marks: { terni: 'Terni', foligno: 'Foligno', gubbio: 'Gubbio', orvieto: 'Orvieto', castello: 'Città di Castello', vettore: 'Monte Vettore' },
    areas: { Toscana: [11.75, 43.45], Marche: [13.0, 43.4], Lazio: [12.5, 42.38] },
  },
  lazio: {
    istat: 'Lazio', bands: [100, 400, 800, 1300, 1800], pad: [40, 24, 40, 24],
    marks: { viterbo: 'Viterbo', rieti: 'Rieti', latina: 'Latina', frosinone: 'Frosinone', terminillo: 'Monte Terminillo' },
    areas: { Tuscia: [11.8, 42.4], Ciociaria: [13.55, 41.5],
      Toscana: [11.45, 42.75], Umbria: [12.4, 42.85], Abruzzo: [13.6, 42.1], Campania: [14.05, 41.25], Marche: [13.45, 42.95], 'Mar Tirreno': [12.6, 40.75] },
  },
  piemonte: {
    istat: 'Piemonte', bands: [200, 500, 1000, 2000, 3000], pad: [40, 24, 40, 26],
    marks: { cuneo: 'Cuneo', alessandria: 'Alessandria', novara: 'Novara', vercelli: 'Vercelli', biella: 'Biella', verbania: 'Verbania', aosta: 'Aosta', monviso: 'Monviso' },
    areas: { Roero: [7.92, 44.82], Valsesia: [8.15, 45.8], Ossola: [8.28, 46.12],
      France: [6.45, 44.85], 'Valle d’Aosta': [7.35, 45.75], Switzerland: [7.6, 46.15], Lombardia: [9.1, 45.35], Liguria: [8.75, 44.42] },
  },
  veneto: {
    istat: 'Veneto', bands: [60, 300, 1000, 1800, 2600], pad: [40, 24, 44, 26],
    marks: { padova: 'Padova', rovigo: 'Rovigo', belluno: 'Belluno', marmolada: 'Marmolada' },
    areas: { Dolomiti: [12.2, 46.35], Polesine: [11.55, 45.0], Valpolicella: [10.9, 45.56], 'Delta del Po': [12.5, 44.9],
      'Trentino-Alto Adige': [11.0, 46.45], 'Friuli-Venezia Giulia': [12.95, 46.1], Lombardia: [10.35, 45.3], 'Emilia-Romagna': [11.4, 44.85], Austria: [12.4, 46.75], 'Mare Adriatico': [13.25, 44.95] },
  },
  aosta: {
    istat: "Valle d'Aosta/Vallée d'Aoste", bands: [600, 1300, 2000, 2800, 3600], pad: [40, 24, 40, 26],
    marks: { biancoMonte: [6.8651, 45.8326], cervino: [7.6586, 45.9763], granParadiso: [7.2672, 45.5178] },
    areas: { 'Bassa Valle': [7.7, 45.72], 'Monte Rosa': [7.85, 45.9],
      France: [6.75, 45.65], Switzerland: [7.95, 46.14], Piemonte: [7.35, 45.4] },
  },
  trentino: {
    istat: 'Trentino-Alto Adige/Südtirol', bands: [200, 700, 1300, 2000, 2700], pad: [40, 24, 40, 26],
    marks: { bolzano: 'Bolzano', merano: [11.1594, 46.6713], bressanone: [11.6567, 46.7166], ortles: [10.5447, 46.5086] },
    areas: { Dolomiti: [11.85, 46.42], 'Val Venosta': [10.62, 46.68], 'Lago di Garda': [10.52, 45.7],
      Lombardia: [10.12, 45.95], Veneto: [11.95, 45.85], Switzerland: [10.2, 46.75], Austria: [11.75, 47.04] },
  },
  friuli: {
    istat: 'Friuli-Venezia Giulia', bands: [60, 250, 700, 1300, 2000], pad: [72, 40, 52, 48],
    marks: { udine: 'Udine', gorizia: 'Gorizia', montasio: [13.4403, 46.4381] },
    areas: { Carnia: [12.95, 46.27], Carso: [13.78, 45.78], 'Bassa Friulana': [13.2, 45.82],
      Veneto: [12.55, 45.85], Austria: [13.0, 46.62], Slovenia: [14.2, 46.52], 'Mare Adriatico': [12.75, 45.45] },
  },
  marche: {
    istat: 'Marche', bands: [100, 300, 600, 1000, 1500], pad: [40, 24, 40, 26],
    marks: { pesaro: 'Pesaro', vettore: 'Monte Vettore' },
    areas: { Montefeltro: [12.42, 43.82], Sibillini: [13.18, 42.98],
      'Emilia-Romagna': [12.15, 44.05], Toscana: [12.08, 43.66], Umbria: [12.55, 43.15], Lazio: [13.02, 42.65], Abruzzo: [13.6, 42.67], 'San Marino': [12.45, 43.94], 'Mare Adriatico': [13.55, 43.85] },
  },
};
