// Wina, przy których karta pokazuje „Go deeper” do planszy bąbelków. Tylko te, których metodę podaje źródło
// (artykuły it.wikipedia, sprawdzone 6 grudnia 2026); nie każde wino o stylu „sparkling” tu trafia.
// Poza listą celowo: Conegliano Valdobbiadene, Asolo, Lambrusco di Sorbara i Vernaccia di Serrapetrona
// (ich artykuły nie podają metody wprost).
export const CLASSICO = ['franciacorta', 'trento', 'alta-langa', 'oltrepo-pavese-metodo-classico'];
export const TANK = ['prosecco', 'asti'];
export const MEMBERS: string[] = [...CLASSICO, ...TANK];
