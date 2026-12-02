/** Kroki produkcji Parmigiano Reggiano. Tekst jest osobno od grafiki, więc łatwo go przetłumaczyć. */
export interface Step {
  /** Miejsce na makiecie 3D. */
  place: string;
  title: string;
  text: string;
  facts: string[];
}

export const STEPS: Step[] = [
  { place: 'Pasture', title: 'The milk', text: 'Only raw cow’s milk from one area is used: the provinces of Parma, Reggio Emilia and Modena, Bologna west of the Reno and Mantua south of the Po. Traditionally the cows eat grass and hay.', facts: ['raw milk', 'one defined area'] },
  { place: 'Evening milk room', title: 'Evening and morning milk', text: 'The evening milk rests overnight and the cream rises to the top on its own, where it is skimmed off. In the morning it is mixed with whole milk from the morning milking.', facts: ['natural skimming', 'part-skimmed mix'] },
  { place: 'Vat 1', title: 'Starter and rennet', text: 'The milk goes into a copper vat. A natural whey starter, made from the previous day’s whey, is added and the milk is warmed to 33–35 °C. Calf rennet follows, and in 10–12 minutes the milk sets into curd.', facts: ['≈ 1,100 L per vat', '33–35 °C', '10–12 min'] },
  { place: 'Vat 2', title: 'Breaking the curd', text: 'The cheesemaker breaks the curd with the spino, a large balloon whisk, until the pieces are about the size of rice grains.', facts: ['rice-sized grains'] },
  { place: 'Vat 3', title: 'Cooking', text: 'The vat is heated to 55 °C. The grains sink to the bottom and fuse into a single mass, which is left to settle for 45–60 minutes under the whey.', facts: ['55 °C', '45–60 min'] },
  { place: 'Vat 4', title: 'The twins', text: 'The mass is lifted out in a linen cloth and cut in two. Each vat therefore makes two wheels, the “twins”, about 550 litres of milk each.', facts: ['2 wheels per vat', '≈ 550 L each'] },
  { place: 'Moulding table', title: 'Mould and marks', text: 'Each half goes into a round mould. A marking band presses a pattern of dots into the rind: the name Parmigiano Reggiano, the dairy’s number, the month and year. A casein plate adds a unique code, like an ID card.', facts: ['pin-dot name', 'dairy number', 'month and year', 'casein plate'] },
  { place: 'Brine room', title: 'Brine bath', text: 'The wheels float in salt-saturated brine for about three weeks (sources give 20–25 days) and slowly absorb the salt.', facts: ['≈ 20–25 days'] },
  { place: 'Ageing warehouse', title: 'Ageing', text: 'The wheels rest on wooden shelves for at least 12 months, the minimum allowed. They are turned and brushed regularly. On average they age about two years, often longer.', facts: ['12 months minimum', '≈ 2 years on average'] },
  { place: 'Inspection', title: 'The hammer test', text: 'At 12 months an expert from the Consorzio taps every wheel with a small hammer and listens for hidden cracks or holes. Wheels that pass are fire-branded. Second-grade wheels are marked with lines, and the third grade loses all its rind markings.', facts: ['every wheel tested', 'fire brand'] },
  { place: 'The finished cheese', title: 'At a glance', text: 'About 550 litres of milk become one wheel of about 40 kg after at least a year. The cheese goes back to the 12th century and the abbeys between Parma and Reggio Emilia, and its name has been protected since 1955.', facts: ['PDO', 'Emilia-Romagna', 'Lombardy'] },
];

export const SOURCES = [
  'https://it.wikipedia.org/wiki/Parmigiano_Reggiano',
  'https://en.wikipedia.org/wiki/Parmigiano_Reggiano',
];
