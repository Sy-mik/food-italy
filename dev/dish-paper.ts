// Dania narysowane od nowa z papieru (szkic, B-260; widać w dev/dish-sheet.html): pole 120 × 100, bez konturów, każda warstwa
// kartonu ma pod spodem przesuniętą ciemną kopię, czyli grubość. Kolory z palety d-* (flat.css), nowe wpisane wprost.
const lay = (d: string, fill: string) => `<path d="${d}" transform="translate(1.1 1.5)" fill="#190f08" opacity=".24"/><path d="${d}" fill="${fill}"/>`;
const oval = (x: number, y: number, a: number, b: number) => `M${x - a} ${y}a${a} ${b} 0 1 0 ${2 * a} 0a${a} ${b} 0 1 0 ${-2 * a} 0z`;
const plate = lay(oval(60, 64, 54, 27), '#d9c6a0') + lay(oval(60, 61, 54, 27), '#b4553a') + `<path d="${oval(60, 61, 51, 25)}" fill="#f4efe4"/>` + `<path d="${oval(60, 62, 40, 18)}" fill="#e6d9bd"/>`;
const board = lay(oval(60, 73, 55, 21), '#6b4526') + lay(oval(60, 69, 55, 21), '#a9643b') + `<path d="M12 66q46-9 96 0M10 73q50 9 100 0" fill="none" stroke="#8a5a36" stroke-width="1.6"/>`;
const dots = (pts: number[][], r: number, fill: string) => pts.map(([x, y, k = 1]) => `<path d="${oval(x, y, r * k, r * 0.72 * k)}" fill="${fill}"/>`).join('');

export const PAPER_DISHES: Record<string, string> = {
  // szafranowy kopiec w trzech warstwach, ziarna ryżu, nitki szafranu i płatek masła
  'risotto-alla-milanese': plate
    + lay('M23 62c1-9 12-15 24-17 14-3 32-1 42 6 8 5 10 11 5 16-9 8-26 10-40 9-16 0-30-5-31-14z', '#d8921f')
    + lay('M30 59c3-8 14-12 25-13 12-1 26 2 32 8 4 5 2 10-5 13-9 4-22 5-32 4-12-1-21-5-20-12z', '#f2b632')
    + lay('M40 55c4-6 14-8 23-7 8 1 15 4 15 8 0 5-9 8-19 8s-22-3-19-9z', '#f8cf5a')
    + dots([[36, 64], [44, 69], [54, 71], [68, 70], [78, 65], [84, 59], [47, 60], [72, 61], [62, 66], [34, 57], [80, 53]], 2, '#ffe08a')
    + '<path d="M46 53q5-4 9-1M66 60q5 2 8-1M54 63q3-3 7-2" fill="none" stroke="#c2452f" stroke-width="1.7" stroke-linecap="round"/>'
    + lay('M57 50l10-3 5 5-10 4z', '#fff3c4'),
  // kopuła w papierowej foremce i odcięty kawałek z rodzynkami i skórką pomarańczy
  panettone: board
    + lay('M24 38h50l-4 34c-12 5-30 5-42 0z', '#8a5a36') + '<path d="M32 40l2 32M41 40l1 34M50 40v35M59 40l-1 34M67 40l-3 32" stroke="#6b4526" stroke-width="2"/>'
    + lay('M20 40c-4-12 6-28 29-29 23 1 33 17 29 29-8 6-18 2-29 3-11-1-21 3-29-3z', '#a9643b')
    + '<path d="M26 34c1-10 10-18 23-19-9 5-14 12-14 21-4 1-8 1-9-2z" fill="#c9944a"/><path d="M49 15l3 14 13 6M49 15l-5 14" fill="none" stroke="#ecc983" stroke-width="2.6" stroke-linecap="round"/>'
    + lay('M70 76l5-30c2-9 10-14 17-12 8 2 13 10 11 18l-6 27c-9 4-19 3-27-3z', '#c9944a') + lay('M74 75l4-28c2-7 8-11 14-9 6 1 10 8 8 14l-5 24c-7 3-15 2-21-1z', '#ecc983')
    + dots([[84, 48], [92, 58], [81, 63], [90, 70]], 2.6, '#4a3a2c') + dots([[91, 47], [83, 56], [94, 65], [83, 71]], 2.3, '#f29b38'),
  // klin sera ze skórką i niebieskozielonymi żyłkami, z przodu odkrojony kawałek
  gorgonzola: board
    + lay('M20 42l62-20 14 14v32l-60 8-16-8z', '#c4a15e') + lay('M20 42l62-20 14 14-60 16z', '#f4efe4') + lay('M36 52l60-16v31l-60 8z', '#efe1c4')
    + '<path d="M44 59q6-6 11 0t10-3M70 50q6 5 11-1t10 3M46 69q8-5 14 0M68 64q7-6 12 0t10-5M40 42q8-5 13-1M62 36q7-5 13-1M76 30l7 2" fill="none" stroke="#5f8f86" stroke-width="3" stroke-linecap="round"/>'
    + lay('M62 78l26-8 14 6-6 8-28 3z', '#f4efe4') + '<path d="M72 79q5-4 9 0M86 76q4-3 8 1" fill="none" stroke="#5f8f86" stroke-width="2.600" stroke-linecap="round"/>',
  // panierowany kotlet z kostką, ćwiartka cytryny i liście rukoli
  'cotoletta-alla-milanese': plate
    + lay('M80 47l19-14c-1-5 5-7 7-3 5 0 5 6 0 7L88 54z', '#f4efe4')
    + lay('M22 60c-1-11 11-18 26-19 14-1 29-2 38 5 8 7 5 17-5 21-11 5-23 3-35 5-13 2-23-3-24-12z', '#a9743a') + lay('M26 58c0-9 11-14 24-14 12-1 25-2 32 4 6 6 3 13-5 16-10 4-21 2-32 4-10 2-19-2-19-10z', '#d9a050')
    + '<path d="M34 54q7-6 15-4-5 5-15 4zM56 50q9-3 15 1-7 4-15-1zM40 64q8-4 15-1-7 4-15 1zM64 60q7-4 12-1-4 4-12 1z" fill="#ecc983"/>'
    + lay('M72 78c2-9 11-14 20-11l-4 12c-5 3-12 3-16-1z', '#f2b632') + '<path d="M75 77c2-6 8-10 14-8l-3 9c-4 2-8 2-11-1z" fill="#ffe08a"/>'
    + lay('M30 76c4-6 11-8 17-5-3 6-10 9-17 5z', '#5f8a45') + lay('M42 80c3-5 10-7 16-4-3 5-10 7-16 4z', '#476d38'),
};
