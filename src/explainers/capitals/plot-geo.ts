// Gdzie naprawdę leżą miejsca z działek plansz: [długość, szerokość geograficzna]. Działki w samym mieście pomijamy.
// Używa tego prezentacja działek (src/demo-flags.ts): wioski i szlaki na mapie w stylu 'voxel' (map-plots.ts), mini-mapka
// na planszy i naklejki pilota ?seamless (map/seamless.ts).
export const PLOT_WHERE: Record<string, Record<string, [number, number]>> = {
  milano: {
    risaia: [8.74, 45.25], // Lomellina, Mortara
    valtellina: [9.87, 46.17], // Sondrio
    marcite: [9.1, 45.3], // Bassa, Parco Agricolo Sud
    brianza: [9.3, 45.72],
    novara: [8.62, 45.45],
    mantova: [10.79, 45.16],
    bergamo: [9.67, 45.7],
  },
  napoli: {
    vesuvio: [14.43, 40.82],
    bufala: [13.95, 41.03], // Castel Volturno
    limoni: [14.37, 40.63], // Sorrento
    gragnano: [14.52, 40.69],
    pozzuoli: [14.12, 40.82],
  },
  firenze: {
    chianina: [11.86, 43.25], // Valdichiana, Foiano/Cortona
    orcia: [11.68, 43.08], // Pienza
    siena: [11.33, 43.32],
    livorno: [10.31, 43.55],
    maremma: [11.1, 42.66], // Alberese, pod Grosseto
    colonnata: [10.15, 44.08],
  },
  torino: {
    langhe: [7.98, 44.65], // między Albą a Barolo
    castelmagno: [7.21, 44.41],
    monferrato: [8.21, 44.9], // Asti
    carru: [7.88, 44.48],
  },
  bologna: {
    parmigiano: [10.78, 44.62], // między Modeną a Reggio
    acetaia: [10.93, 44.55], // Modena
    piadina: [12.57, 44.06], // Rimini
    culatello: [10.13, 45.02], // Zibello
    prosciutto: [10.27, 44.61], // Langhirano
    cappellacci: [11.62, 44.84], // Ferrara
  },
  genova: {
    recco: [9.14, 44.36],
    basilico: [8.79, 44.42], // Pra’
  },
  roma: {
    ariccia: [12.9, 41.72], // naprawdę 12.67: odsunięte, żeby znaki nie zlewały się z Rzymem
    campagna: [12.5, 41.55], // Agro Romano na południe od miasta (akwedukty stoją bliżej, przy Via Appia)
    amatrice: [13.29, 42.63],
    ladispoli: [12.07, 41.95],
  },
  venezia: {
    radicchio: [12.24, 45.67], // Treviso
    pandoro: [10.99, 45.44], // Werona
    asiago: [11.51, 45.87],
    baccala: [11.55, 45.55], // Vicenza
    laguna: [12.42, 45.48], // Burano i Sant’Erasmo
  },
  palermo: {
    catania: [15.09, 37.5],
    granita: [15.17, 37.61], // Acireale, na wybrzeżu pod Etną
    trapani: [12.5, 37.98], // saliny na południe od miasta
    bronte: [14.83, 37.79],
    mondello: [13.32, 38.2],
    marsala: [12.44, 37.8],
    belice: [12.79, 37.68], // Castelvetrano
    tonnara: [12.82, 38.07], // Scopello
    eolie: [14.87, 38.56], // Salina
    modica: [14.76, 36.86],
    ragusano: [14.6, 36.93], // płaskowyż na zachód od Ragusy; odsunięte od Modiki, żeby znaki się nie zlewały
  },
  catanzaro: {
    sila: [16.45, 39.33], // Camigliatello Silano
    rossano: [16.63, 39.57],
    pizzo: [16.16, 38.73],
    tropea: [15.9, 38.68],
    spilinga: [15.91, 38.63],
    reggio: [15.65, 38.11],
  },
  bari: {
    andria: [16.29, 41.23],
    altamura: [16.55, 40.83],
    itria: [17.42, 40.74], // Cisternino
    lecce: [18.17, 40.35],
  },
  matera: {
    pascoli: [15.92, 40.73], // przybliżone: wyżyna na zachód od Matery (źródła nie podają konkretnej wsi)
    picerno: [15.64, 40.64],
    sarconi: [15.89, 40.25],
    moliterno: [15.87, 40.24],
    senise: [16.29, 40.15],
    rotonda: [16.04, 39.95],
  },
  cagliari: {
    cabras: [8.53, 39.93],
    barbagia: [9.33, 40.32], // Nuoro: przybliżone, carasau piecze się w całej Barbagii (i na całej wyspie)
    gavoi: [9.19, 40.16],
    ogliastra: [9.54, 39.88], // Lanusei
    gallura: [9.1, 40.9], // Tempio Pausania
    // „pastori” (porceddu) bez punktu: źródło nie wiąże dania z żadnym miejscem
  },
  campobasso: {
    agnone: [14.375, 41.811],
    capracotta: [14.27, 41.83],
    tartufo: [14.18, 41.79], // San Pietro Avellana
    conca: [14.01, 41.49], // Conca Casale
    montenero: [14.78, 41.96],
    termoli: [14.99, 42.0],
    sanmartino: [14.97, 41.87],
    // tratturo bez punktu: pas, a nie miejsce (Taverna del Cortile leży tuż przy Campobasso)
  },
  laquila: {
    campotosto: [13.37, 42.56],
    teramo: [13.704, 42.659],
    imperatore: [13.558, 42.444], // Campo Imperatore
    pescara: [14.21, 42.46],
    vasto: [14.708, 42.111],
    navelli: [13.729, 42.239],
    sulmona: [13.926, 42.048],
    // tratturo bez punktu: rusza z placu przed Collemaggio, na kafelku głównym
  },
  perugia: {
    trasimeno: [12.053, 43.128], // Castiglione del Lago
    assisi: [12.6175, 43.0706],
    spoleto: [12.7386, 42.7339],
    norcia: [13.0932, 42.7926],
    castelluccio: [13.207, 42.828],
    // forno, testo i porchetta bez punktu: na kafelku głównym
  },
};
