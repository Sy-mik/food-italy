// Dania na mapach z papieru: ilustracje ze strony i szkice rysowane od nowa z papieru (B-260, dev/dish-paper.ts), w wielkości
// z mapy i z karty. Danie ma być przede wszystkim łatwe do rozpoznania. Tylko `npm run dev`: strona nie wchodzi do builda.
import '../src/tokens.css';
import '../src/explainers/capitals/regions/flat/flat.css';
import { illustrationFor } from '../src/illustrations';
import { sticker } from '../src/explainers/capitals/regions/flat/art';
import { unfilter } from '../src/explainers/capitals/regions/flat/unfilter';
import { PAPER_DISHES } from './dish-paper';

const IDS = Object.keys(PAPER_DISHES);
const img = (href: string, x: number, y: number, w: number) => `<image href="${href}" x="${x}" y="${y}" width="${w}" height="${w}"/>`;
const shadow = 'style="filter:drop-shadow(2px 3px 2px rgba(25,18,10,.4))"';
const VARIANTS: { name: string; note: string; draw: (id: string) => string }[] = [
  { name: 'C. Na stronie', note: 'Ilustracja wycięta z tła: biały brzeg i cień, jak winiety.', draw: (id) => `<g ${shadow}>${img(illustrationFor(id)!, 0, 0, 100)}</g>` },
  { name: 'F. Szkic: narysowane od nowa z papieru', note: 'Bez konturów, z warstw kartonu w palecie dioramy. Cztery dania na próbę.', draw: (id) => `<g transform="translate(0 6) scale(.8333)">${sticker(PAPER_DISHES[id], '', 'fm-stickV')}</g>` },
];
const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><filter id="fm-stickV"><feMorphology in="SourceAlpha" operator="dilate" radius="2.6" result="d"/><feFlood flood-color="#fffaf0"/><feComposite in2="d" operator="in" result="edge"/>
  <feDropShadow in="edge" dx="1.6" dy="2.4" stdDeviation="1.4" flood-color="#190f08" flood-opacity=".45" result="sh"/><feMerge><feMergeNode in="sh"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs></svg>`;
const cell = (draw: (id: string) => string, id: string, px: number) => `<svg viewBox="0 0 100 100" width="${px}" height="${px}" role="img" aria-label="${id}"><title>${id}</title>${draw(id)}</svg>`;

const sheet = document.getElementById('sheet')!;
sheet.innerHTML = DEFS + VARIANTS.map(({ name, note, draw }) => `<section><h2>${name}</h2><p>${note}</p>
  <div class="row map">${[20, 24, 40].map((px) => IDS.map((id) => cell(draw, id, px)).join('')).join('<i></i>')}</div>
  <div class="row card">${IDS.map((id) => cell(draw, id, 112)).join('')}</div></section>`).join('');
unfilter(sheet);
document.body.dataset.ready = '1';
