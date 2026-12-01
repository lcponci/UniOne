// Prove automatiche dei calcoli (risultati confrontati con conti fatti a mano).
// Avvio: node strumenti/prove-calcoli.mjs

import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { leggiCsv, scriviCsv, numero, testoNumero } from '../js/csv.js';
import { calcola, eseguiPassi } from '../js/espressioni.js';
import { carriera, andamento, simula, pesi, votoIntegrato } from '../js/calcoli/carriera.js';
import { votoLaurea } from '../js/calcoli/laurea.js';
import { tabellaTipo, confronta, valoreAtteso } from '../js/calcoli/strategie.js';
import { distribuzione, soglie, attesa, votoSoglia } from '../js/calcoli/accetta.js';
import { descrivi, posizione, dueGruppi, intervalloProporzione } from '../js/calcoli/statistica.js';
import { markdown } from '../js/markdown.js';

const radice = join(dirname(fileURLToPath(import.meta.url)), '..');
let ok = 0, ko = 0;
function prova(nome, attuale, atteso, tolleranza = 1e-6) {
  const uguale = typeof atteso === 'number' ? Math.abs(attuale - atteso) <= tolleranza : JSON.stringify(attuale) === JSON.stringify(atteso);
  if (uguale) ok++; else { ko++; console.log(`✗ ${nome}: atteso ${JSON.stringify(atteso)}, ottenuto ${JSON.stringify(attuale)}`); }
}

// --- CSV
const t = scriviCsv({ colonne: ['a', 'b'], righe: [{ a: 'x;y', b: 'virgolette "qui"' }, { a: 'à', b: '' }] });
const l = leggiCsv(t);
prova('csv andata e ritorno', l.righe, [{ a: 'x;y', b: 'virgolette "qui"' }, { a: 'à', b: '' }]);
prova('csv con virgola (Excel)', leggiCsv('a,b\n1,2\n').righe, [{ a: '1', b: '2' }]);
prova('numero con virgola', numero('27,5'), 27.5);
prova('testo numero', testoNumero(26.94736), '26,95');

// --- formule
prova('precedenza', calcola('2 + 3 * 4'), 14);
prova('sottrazione a sinistra', calcola('a - b - c', { a: 10, b: 3, c: 2 }), 5);
prova('potenza a destra', calcola('2^3^2'), 512);
prova('condizione', calcola('1 < 2 ? 5 : 6'), 5);
prova('condizioni annidate', calcola('t > 25 ? 4 : t > 21 ? 3 : 2', { t: 22 }), 3);
prova('arrotonda vicino', calcola('vicino(104.5)'), 105);
prova('arrotonda vicino giù', calcola('vicino(104.49)'), 104);
prova('min/max', calcola('min(110, max(1, 2) * 60)'), 110);
prova('passi', eseguiPassi([{ var: 'x', espressione: '2*y' }, { var: 'z', espressione: 'x+1' }], { y: 3 }).valori.z, 7);
let erroreAtteso = false; try { calcola('alert(1)'); } catch { erroreAtteso = true; }
prova('funzioni non ammesse rifiutate', erroreAtteso, true);

// --- carriera sul set di prova
const D = {};
for (const n of ['percorsi', 'piano', 'libretto', 'prove']) D[n] = leggiCsv(readFileSync(join(radice, 'esempio', `${n}.csv`), 'utf8')).righe;
const regole = { 'regole/geo-cn.json': JSON.parse(readFileSync(join(radice, 'esempio/regole/geo-cn.json'), 'utf8')) };
const M = carriera(D, { percorso: 'L-triennale', regole });
const gcn = M.esami.find(e => e.id === 'geo-cn');
prova('integrato calcolato dai moduli', [gcn.stato, gcn.voto, gcn.lode, gcn.calcolato], ['superato', 29, false, true]);
prova('media ponderata (1536/57)', M.mediaPonderata, 1536 / 57);
prova('media aritmetica (161/6)', M.mediaAritmetica, 161 / 6);
prova('CFU acquisiti', M.cfuAcquisiti, 63);
prova('CFU da verbalizzare', M.cfuDaVerbalizzare, 12);
prova('lodi', M.nLodi, 1);
prova('CFU con voto nel piano', M.cfuConVotoTotali, 180 - 3 - 3 - 9 - 3);
const and = andamento(M);
prova('andamento: primo punto', [and[0].esame.id, and[0].mediaPonderata], ['an1', 26]);
prova('andamento: ultimo = media attuale', and.at(-1).mediaPonderata, M.mediaPonderata);
const somma = pesi(M).reduce((s, p) => s + p.quota, 0);
prova('pesi: le quote fanno 1', somma, 1);
prova('integrato con lode', votoIntegrato([{ nome: 'a', voto: 30, lode: true, cfu: 6 }, { nome: 'b', voto: 30, lode: false, cfu: 6 }], { lode_vale: 31, lode_se: 'm > 30.4' }).lode, true);

// simulatore: tutti 27 negli esami mancanti
const ipotesi = {};
for (const e of M.esami) if (e.conVoto && e.stato !== 'superato') ipotesi[e.id] = { voto: 27 };
const S = simula(M, ipotesi);
prova('simulatore completo', S.completo, true);
const atteso = (1536 + 27 * (M.cfuConVotoTotali - 57)) / M.cfuConVotoTotali;
prova('simulatore: media finale', S.mediaPonderata, atteso);

// voto di laurea con il regolamento inventato
const regola = JSON.parse(readFileSync(join(radice, 'esempio/regole/voto-laurea.json'), 'utf8'));
const VL = votoLaurea(regola, M, M, { tesi: 4, in_corso: 1 });
const T = (1536 / 57) * 110 / 30 + 4 + 0.5 + 2;
prova('voto di laurea: totale', VL.valori.T, T);
prova('voto di laurea: finale', VL.finale, Math.floor(T + 0.5));
prova('voto di laurea: nessun errore', VL.errori.length, 0);

// --- strategie (Geometria inventata)
const C = { opzioni: 5, giusta: 4, sbagliata: -1.6, vuota: 0 };
prova('EV tipo C a caso', valoreAtteso(C, 0), 0.8 - 1.28);
prova('tipo C: conviene da 2 escluse', tabellaTipo(C).daEscluse, 2);
prova('tipo A: conviene sempre', tabellaTipo({ opzioni: 4, giusta: 3, sbagliata: -0.75, vuota: 0 }).daEscluse, 0);
prova('tipo B: vuota penalizzata → rispondi', tabellaTipo({ opzioni: 4, giusta: 3, sbagliata: -1, vuota: -0.5 }).righe[0].decisione, 'rispondi');
const gruppi = [
  { tipo: { opzioni: 4, giusta: 3, sbagliata: -0.75, vuota: 0 }, certa: true, fiducia: 1, escluse: 0, quante: 5 },
  { tipo: C, certa: false, escluse: 0, quante: 3 },
];
const cf = confronta(gruppi, 18);
prova('alto: lascia le C a caso', cf.alto.risposte, [5, 0]);
prova('alto: 15 punti certi', cf.alto.atteso, 15);
prova('minimo: per arrivare a 18 deve rischiare', cf.minimo.risposte[1] > 0, true);
prova('minimo: probabilità migliore', cf.minimo.pSoglia > cf.alto.pSoglia, true);

// --- accettare un voto
const d = distribuzione(18, 24, 28);
prova('distribuzione somma 1', d.reduce((s, x) => s + x.p, 0), 1);
const s = soglie({ dist: d, pSupero: 1, costo: 0, tentativi: 2 });
prova('V0 = voto medio', s.V[0], attesa(d));
prova('più tentativi, soglia più alta', s.V[2] > s.V[1] && s.V[1] > s.V[0], true);
const s2 = soglie({ dist: d, pSupero: 0.5, costo: 1, tentativi: 2 });
prova('con il costo la soglia scende', s2.V[2] < s.V[2], true);
prova('voto soglia intero', votoSoglia([23.2], 0), 24);

// --- statistica
const st = descrivi([1, 2, 3, 4, 5]);
prova('media', st.media, 3);
prova('mediana', st.mediana, 3);
prova('dev std campionaria', st.ds, Math.sqrt(2.5));
prova('posizione', posizione([10, 20, 20, 30], 20).percentile, 50);
const bim = dueGruppi([1, 2, 2, 3, 20, 21, 21, 22]);
prova('due gruppi: soglia', bim.soglia, 11.5);
prova('Wilson', intervalloProporzione(5, 10).p, 0.5);

// --- markdown
prova('markdown pulisce l\'HTML', markdown('<script>x</script> **a**').includes('<script>'), false);
prova('markdown tabella', markdown('| a | b |\n|---|---:|\n| 1 | 2 |').includes('<td style="text-align:right">2</td>'), true);
prova('markdown riquadro', markdown('> [!nota] Titolo\n> testo').includes('riquadro-nota'), true);
prova('markdown elenco annidato', markdown('- a\n  - b\n- c'), '<ul><li>a<ul><li>b</li></ul></li><li>c</li></ul>');

console.log(`${ok} prove riuscite, ${ko} fallite.`);
if (ko) process.exit(1);
