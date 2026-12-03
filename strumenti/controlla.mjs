// Controllo generale prima di pubblicare: node strumenti/controlla.mjs
// 1) sintassi di ogni file JavaScript  2) elenco dei file offline nel service worker
// 3) versioni coerenti  4) schema dei dati uguale tra esempio e repository dati
// 5) validazione dei dati di prova  6) prove dei calcoli
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const app = join(dirname(fileURLToPath(import.meta.url)), '..');
const errori = [];
const ok = m => console.log('  ✓ ' + m);
const tutti = d => readdirSync(d).flatMap(n => { const p = join(d, n); return statSync(p).isDirectory() ? tutti(p) : [p]; });
const rel = p => relative(app, p).split('\\').join('/');

// 1
console.log('1. Sintassi');
const js = [...tutti(join(app, 'js')), join(app, 'sw.js'), ...tutti(join(app, 'strumenti'))].filter(p => /\.(m?js)$/.test(p));
for (const f of js) {
  const r = spawnSync(process.execPath, ['--check', f], { encoding: 'utf8' });
  if (r.status) errori.push(`sintassi in ${rel(f)}:\n${r.stderr}`);
}
ok(`${js.length} file`);

// 2
console.log('2. File per l\'uso offline');
const sw = readFileSync(join(app, 'sw.js'), 'utf8');
const elenco = new Set([...sw.matchAll(/^\s+'([^']+)',/gm)].map(m => m[1]));
const servono = ['js', 'css', 'fonts', 'icone'].flatMap(d => tutti(join(app, d))).map(rel);
for (const f of servono) if (!elenco.has(f)) errori.push(`sw.js: manca ${f}`);
for (const f of elenco) if (f.startsWith('esempio/')) errori.push(`sw.js: ${f} è un dato di prova, non va copiato sui dispositivi`);
for (const f of elenco) if (!['./', 'index.html', 'manifest.webmanifest'].includes(f) && !existsSync(join(app, f))) errori.push(`sw.js: elenca ${f} che non esiste`);
ok(`${elenco.size} file elencati`);

// 3
console.log('3. Versioni');
const vApp = readFileSync(join(app, 'js/versione.js'), 'utf8').match(/'([\d.]+)'/)[1];
const vSw = sw.match(/VERSIONE = 'unione-([\d.]+)'/)[1];
if (vApp !== vSw) errori.push(`versione dell'app ${vApp} diversa da quella del service worker ${vSw}`);
ok(`app ${vApp}, service worker ${vSw}`);

// 4
console.log('4. Schema dei dati');
const schemaDati = join(app, '../dati/schema.json');
if (existsSync(schemaDati)) {
  if (readFileSync(schemaDati, 'utf8').replace(/\r/g, '') !== readFileSync(join(app, 'esempio/schema.json'), 'utf8').replace(/\r/g, '')) errori.push('schema.json diverso tra dati/ e app/esempio/');
  ok('uguale in dati/ e app/esempio/');
} else ok('cartella dati/ non presente qui: salto');

// 5
console.log('5. Dati di prova');
const validatore = existsSync(join(app, '../dati/strumenti/valida.mjs')) ? join(app, '../dati/strumenti/valida.mjs') : null;
if (validatore) {
  const r = spawnSync(process.execPath, [validatore, join(app, 'esempio')], { encoding: 'utf8' });
  if (r.status) errori.push('dati di prova non validi:\n' + r.stdout + r.stderr); else ok(r.stdout.trim().split('\n').at(-1));
} else ok('validatore non presente: salto');

// 6
console.log('6. Prove dei calcoli');
const p = spawnSync(process.execPath, [join(app, 'strumenti/prove-calcoli.mjs')], { encoding: 'utf8' });
if (p.status) errori.push('prove dei calcoli fallite:\n' + p.stdout + p.stderr); else ok(p.stdout.trim().split('\n').at(-1));

console.log(errori.length ? `\n✗ ${errori.length} problemi:\n- ` + errori.join('\n- ') : '\nTutto in ordine.');
process.exit(errori.length ? 1 : 0);
