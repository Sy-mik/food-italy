import { readFileSync, writeFileSync } from 'node:fs';
const dir = new URL('.', import.meta.url);
const data = JSON.parse(readFileSync(new URL('data.json', dir), 'utf8'));
const attr = data.attribution; delete data.attribution;
let html = readFileSync(new URL('template.html', dir), 'utf8').replace('__DATA__', () => JSON.stringify(data)).replace('__ATTR__', () => attr);
writeFileSync(process.argv[2], html);
console.log('written', process.argv[2], (html.length / 1024).toFixed(0), 'kB');
