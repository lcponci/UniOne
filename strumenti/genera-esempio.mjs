// Genera il set di DATI INVENTATI in esempio/ (per provare UniOne senza dati veri).
// Avvio: node strumenti/genera-esempio.mjs
// Tutto è fittizio: corsi, docenti, regole, voti, date. Lo studente immaginario
// si è immatricolato nel 2025 ed è al 2° anno (dicembre 2026).

import { writeFileSync, mkdirSync, copyFileSync, readdirSync, statSync, rmSync, existsSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { scriviCsv } from '../js/csv.js';

const radice = join(dirname(fileURLToPath(import.meta.url)), '..');
const DEST = join(radice, 'esempio');
const SCHEMA = JSON.parse((await import('node:fs')).readFileSync(join(radice, '..', 'dati', 'schema.json'), 'utf8'));

if (existsSync(DEST)) rmSync(DEST, { recursive: true });
mkdirSync(DEST, { recursive: true });
copyFileSync(join(radice, '..', 'dati', 'schema.json'), join(DEST, 'schema.json'));

const FONTE = 'Dati inventati (prova)';
const INS = '2026-12-01';

function scrivi(percorso, testo) {
  const p = join(DEST, percorso);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, testo, 'utf8');
}
function tabella(nome, righe) {
  const def = SCHEMA.tabelle[nome];
  const colonne = [...def.colonne.map(c => c.nome), ...SCHEMA.comuni.map(c => c.nome)];
  const complete = righe.map(r => ({ fonte: FONTE, inserito_il: INS, modificato_il: '', ...r }));
  scrivi(`${nome}.csv`, scriviCsv({ colonne, righe: complete }));
}
const json = (p, o) => scrivi(p, JSON.stringify(o, null, 2) + '\n');

// numeri casuali ripetibili
let seme = 20261201;
const caso = () => ((seme = (seme * 1664525 + 1013904223) % 4294967296) / 4294967296);
const normale = (m, s) => m + s * Math.sqrt(-2 * Math.log(caso() || 1e-9)) * Math.cos(2 * Math.PI * caso());
const limita = (x, a, b) => Math.max(a, Math.min(b, x));
const mezzo = x => Math.round(x * 2) / 2;
const matricola = () => String(7000000 + Math.floor(caso() * 999999));

// ---------------------------------------------------------------- percorso e piano

tabella('percorsi', [
  { id: 'L-triennale', nome: 'Ingegneria Biomedica (PROVA)', livello: 'triennale', classe: 'L-8/L-9', ateneo: 'Università di prova', anno_inizio: '2025', cfu_totali: '180', regolamento_laurea: 'regole/voto-laurea.json', stato: 'in_corso', note: 'Percorso inventato per provare UniOne' },
]);

const P = (id, nome, anno, semestre, cfu, tipo, extra = {}) => ({
  id, percorso: 'L-triennale', nome, anno: String(anno), semestre: String(semestre), cfu: String(cfu), ssd: '', tipo,
  modulo_di: '', valutazione: tipo === 'idoneita' || tipo === 'tirocinio' || tipo === 'prova_finale' ? 'idoneita' : 'voto',
  codice_ateneo: 'X' + (100000 + Math.floor(caso() * 899999)), docenti: '', regole: '', scheda: '', sigla: '', note: '', ...extra,
});
const piano = [
  P('an1', 'Analisi Matematica I', 1, 1, 9, 'esame', { docenti: 'Prof. Aldo Pagani', regole: 'regole/an1.json', scheda: 'corsi/an1.md', sigla: 'An1', ssd: 'MAT/05' }),
  P('geo-cn', 'Geometria e Calcolo Numerico', 1, 'annuale', 12, 'integrato', { regole: 'regole/geo-cn.json', sigla: 'GCN' }),
  P('geo', 'Geometria e Algebra Lineare', 1, 1, 6, 'modulo', { modulo_di: 'geo-cn', docenti: 'Prof.ssa Livia Serra', regole: 'regole/geo.json', scheda: 'corsi/geo.md', sigla: 'Geo', ssd: 'MAT/03' }),
  P('cn', 'Calcolo Numerico', 1, 2, 6, 'modulo', { modulo_di: 'geo-cn', docenti: 'Prof. Bruno Fabbri', sigla: 'CN', ssd: 'MAT/08' }),
  P('chi', 'Chimica', 1, 1, 9, 'esame', { docenti: 'Prof.ssa Carla Neri', regole: 'regole/chi.json', scheda: 'corsi/chi.md', sigla: 'Ch', ssd: 'CHIM/07' }),
  P('fis1', 'Fisica I', 1, 2, 9, 'esame', { docenti: 'Prof. Dario Conti', sigla: 'Fi1', ssd: 'FIS/01' }),
  P('inf', 'Fondamenti di Informatica', 1, 2, 9, 'esame', { docenti: 'Prof.ssa Elena Galli', sigla: 'Inf', ssd: 'ING-INF/05' }),
  P('bio', 'Biologia e Biochimica', 1, 2, 9, 'esame', { docenti: 'Prof. Fabio Riva', sigla: 'Bio', ssd: 'BIO/10' }),
  P('ing', 'Lingua inglese B1', 1, 2, 3, 'idoneita', { sigla: 'Eng' }),
  P('an2', 'Analisi Matematica II', 2, 1, 9, 'esame', { docenti: 'Prof. Aldo Pagani', regole: 'regole/an2.json', scheda: 'corsi/an2.md', sigla: 'An2', ssd: 'MAT/05' }),
  P('fis2', 'Fisica II', 2, 1, 9, 'esame', { docenti: 'Prof.ssa Gaia Marino', regole: 'regole/fis2.json', scheda: 'corsi/fis2.md', sigla: 'Fi2', ssd: 'FIS/01' }),
  P('ele', 'Elettrotecnica', 2, 1, 9, 'esame', { docenti: 'Prof. Ivo Ferri', regole: 'regole/ele.json', scheda: 'corsi/ele.md', sigla: 'El', ssd: 'ING-IND/31' }),
  P('sic', 'Sicurezza nei laboratori', 2, 1, 3, 'idoneita', { sigla: 'Sic' }),
  P('fisiol', 'Fisiologia', 2, 2, 6, 'esame', { docenti: 'Prof.ssa Lara Testa', sigla: 'Fsl', ssd: 'BIO/09' }),
  P('seg', 'Teoria dei Segnali', 2, 2, 9, 'esame', { docenti: 'Prof. Marco Villa', sigla: 'Seg', ssd: 'ING-INF/03' }),
  P('bmat', 'Biomateriali', 2, 2, 9, 'esame', { docenti: 'Prof.ssa Nora Gatti', sigla: 'BMt', ssd: 'ING-IND/34' }),
  P('prob', 'Probabilità e Statistica', 2, 2, 6, 'esame', { docenti: 'Prof. Oscar Leone', regole: 'regole/prob.json', sigla: 'PS', ssd: 'MAT/06' }),
  P('elb', 'Elettronica', 3, 1, 9, 'esame', { sigla: 'Elb', ssd: 'ING-INF/01' }),
  P('bimm', 'Bioimmagini', 3, 1, 9, 'esame', { sigla: 'BIm', ssd: 'ING-INF/06' }),
  P('aut', 'Fondamenti di Automatica', 3, 1, 9, 'esame', { sigla: 'Aut', ssd: 'ING-INF/04' }),
  P('strum', 'Strumentazione Biomedica', 3, 2, 9, 'esame', { sigla: 'Str', ssd: 'ING-INF/06' }),
  P('scelta1', 'Insegnamento a scelta 1', 3, 2, 6, 'scelta', { sigla: 'S1' }),
  P('scelta2', 'Insegnamento a scelta 2', 3, 2, 6, 'scelta', { sigla: 'S2' }),
  P('tir', 'Tirocinio', 3, 2, 9, 'tirocinio', { sigla: 'Tir' }),
  P('pf', 'Prova finale', 3, 2, 3, 'prova_finale', { sigla: 'PF' }),
];
tabella('piano', piano);

// ---------------------------------------------------------------- prove (archivio) e libretto

const prove = [];
const PR = (id, insegnamento, tipo, nome, data, extra = {}) => prove.push({
  id, insegnamento, appello: '', tipo, nome, data, punteggio: '', massimo: '', voto: '', esito: 'superata', decisione: '', classe_file: '', analisi: '', note: '', ...extra,
});
PR('geo-p1', 'geo', 'parziale', '1° parziale', '2025-11-17', { punteggio: '30', massimo: '33', classe_file: 'classe/2025-11-17-geo-p1.csv', analisi: 'analisi/2025-11-17-geo-p1.md' });
PR('geo-p2', 'geo', 'parziale', '2° parziale', '2026-01-19', { punteggio: '33', massimo: '33', classe_file: 'classe/2026-01-19-geo-p2.csv', note: 'Media dei parziali 31,5 → 30 e lode' });
PR('an1-s1', 'an1', 'scritto', 'Scritto di gennaio', '2026-01-12', { punteggio: '24', massimo: '30', classe_file: 'classe/2026-01-12-an1-scritto.csv', analisi: 'analisi/2026-01-12-an1-scritto.md' });
PR('an1-o1', 'an1', 'orale', 'Orale', '2026-01-22', { voto: '26', decisione: 'accettato' });
PR('chi-t1', 'chi', 'test', 'Test al computer', '2026-01-12', { punteggio: '22', massimo: '30' });
PR('chi-c1', 'chi', 'scritto', 'Compito di gennaio', '2026-01-15', { punteggio: '17', massimo: '30', voto: '19', decisione: 'rifiutato', note: 'Compito 17 + bonus test 2 = 19: rifiutato' });
PR('chi-t2', 'chi', 'test', 'Test al computer', '2026-02-05', { punteggio: '25', massimo: '30' });
PR('chi-c2', 'chi', 'scritto', 'Compito di febbraio', '2026-02-09', { punteggio: '20', massimo: '30', voto: '23', decisione: 'accettato', note: 'Compito 20 + bonus test 3 = 23' });
PR('fis1-s1', 'fis1', 'scritto', 'Scritto di giugno', '2026-06-20', { punteggio: '24', massimo: '30', classe_file: 'classe/2026-06-20-fis1-scritto.csv' });
PR('fis1-o1', 'fis1', 'orale', 'Orale', '2026-07-10', { voto: '28', decisione: 'accettato' });
PR('inf-s1', 'inf', 'appello', 'Appello di giugno', '2026-06-30', { punteggio: '31', massimo: '31', voto: '30', decisione: 'accettato', note: '30 e lode' });
PR('bio-s1', 'bio', 'appello', 'Appello di giugno', '2026-06-25', { punteggio: '15', massimo: '30', esito: 'non_superata' });
PR('bio-s2', 'bio', 'appello', 'Appello di settembre', '2026-09-15', { voto: '25', decisione: 'accettato' });
PR('cn-s1', 'cn', 'appello', 'Appello di luglio', '2026-07-15', { voto: '22', decisione: 'rifiutato' });
PR('cn-s2', 'cn', 'appello', 'Appello di novembre', '2026-11-18', { voto: '27', decisione: 'accettato' });
PR('an2-p1', 'an2', 'parziale', '1° parziale', '2026-11-12', { punteggio: '22', massimo: '30' });
PR('ele-a1', 'ele', 'appello', 'Appello anticipato di novembre', '2026-11-26', { appello: 'ele-a0', punteggio: '24', massimo: '30', voto: '24', classe_file: 'classe/2026-11-26-ele.csv', note: 'Voto proposto: da accettare o rifiutare entro il 05/12' });
tabella('prove', prove);

const L = (id, insegnamento, voto, lode, data, stato, prova = '', extra = {}) => ({ id, insegnamento, voto: voto == null ? '' : String(voto), lode: lode ? 'sì' : 'no', idoneo: '', data, stato, prova, note: '', ...extra });
tabella('libretto', [
  L('l-an1', 'an1', 26, false, '2026-01-22', 'verbalizzato', 'an1-o1'),
  L('l-geo', 'geo', 30, true, '2026-01-19', 'modulo_superato', 'geo-p2', { note: 'Media dei parziali 31,5/33' }),
  L('l-chi', 'chi', 23, false, '2026-02-12', 'verbalizzato', 'chi-c2'),
  L('l-ing', 'ing', null, false, '2026-04-20', 'verbalizzato', '', { idoneo: 'sì' }),
  L('l-inf', 'inf', 30, true, '2026-06-30', 'verbalizzato', 'inf-s1'),
  L('l-fis1', 'fis1', 28, false, '2026-07-10', 'verbalizzato', 'fis1-o1'),
  L('l-bio', 'bio', 25, false, '2026-09-15', 'verbalizzato', 'bio-s2'),
  L('l-sic', 'sic', null, false, '2026-11-10', 'verbalizzato', '', { idoneo: 'sì' }),
  L('l-cn', 'cn', 27, false, '2026-11-18', 'modulo_superato', 'cn-s2'),
]);

// ---------------------------------------------------------------- esiti della classe

function scriviClasse(file, voti, colonnaVoto = 'voto') {
  const righe = voti.map(v => ({ matricola: matricola(), [colonnaVoto]: String(v).replace('.', ','), esito: v >= 18 ? 'ammesso' : 'non ammesso' }));
  scrivi(file, scriviCsv({ colonne: ['matricola', colonnaVoto, 'esito'], righe }));
}
// Geometria, 1° parziale: due gruppi (chi ha studiato e chi ha tirato a indovinare)
const geoP1 = [
  ...Array.from({ length: 82 }, () => mezzo(limita(normale(22.5, 4.2), 0, 33))),
  ...Array.from({ length: 66 }, () => mezzo(limita(normale(8.5, 3.6), -3, 33))),
  30,
];
scriviClasse('classe/2025-11-17-geo-p1.csv', geoP1, 'punteggio');
scriviClasse('classe/2026-01-19-geo-p2.csv', [...Array.from({ length: 70 }, () => mezzo(limita(normale(21, 5.5), 0, 33))), 33], 'punteggio');
scriviClasse('classe/2026-01-12-an1-scritto.csv', [...Array.from({ length: 111 }, () => Math.round(limita(normale(17.5, 6), 0, 30))), 24]);
scriviClasse('classe/2026-06-20-fis1-scritto.csv', [...Array.from({ length: 64 }, () => Math.round(limita(normale(19, 5), 0, 30))), 24]);
scriviClasse('classe/2026-11-26-ele.csv', [...Array.from({ length: 27 }, () => Math.round(limita(normale(22, 3.5), 10, 30))), 24]);

tabella('classe_statistiche', [
  { id: 'st-chi-c2', prova: 'chi-c2', n_iscritti: '96', n_presenti: '81', n_promossi: '41', media: '19,8', mediana: '19', dev_std: '', minimo: '', massimo: '29', note: 'Il docente ha pubblicato solo il riassunto' },
  { id: 'st-cn-s2', prova: 'cn-s2', n_iscritti: '40', n_presenti: '33', n_promossi: '25', media: '23,1', mediana: '', dev_std: '', minimo: '', massimo: '30', note: '' },
]);

// ---------------------------------------------------------------- calendario

const appelli = [];
const A = (id, insegnamento, tipo, nome, data, ora_inizio, ora_fine, aula, extra = {}) => appelli.push({
  id, insegnamento, tipo, nome, data, ora_inizio, ora_fine, aula, sede: 'Polo di prova', iscrizione_apre: '', iscrizione_chiude: '', iscrizione_dove: '',
  iscrizione_stimata: 'no', iscritto: 'no', scelto: 'no', gcal_id: '', stato: 'confermato', note: '', ...extra,
});
const giorni = (data, n) => { const d = new Date(data + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const conIscrizione = (data, apre, chiude, dove, stimata = 'no') => ({ iscrizione_apre: giorni(data, apre), iscrizione_chiude: giorni(data, chiude), iscrizione_dove: dove, iscrizione_stimata: stimata });

A('ele-a0', 'ele', 'appello', 'Appello anticipato', '2026-11-26', '09:00', '12:00', 'Aula 2', { iscritto: 'sì', ...conIscrizione('2026-11-26', -20, -4, 'Gestione carriera') });
A('fis2-it', 'fis2', 'parziale', 'Prova in itinere', '2026-11-27', '14:00', '16:00', 'Aula 5', { iscritto: 'sì', iscrizione_dove: 'Moodle' });
A('an2-tut1', 'an2', 'tutorato', 'Tutorato: integrali doppi', '2026-12-04', '16:00', '18:00', 'Online');
A('an2-tut2', 'an2', 'tutorato', 'Tutorato: serie di funzioni', '2026-12-11', '16:00', '18:00', 'Online');
A('ele-a1', 'ele', 'appello', 'Appello di dicembre', '2026-12-16', '09:00', '12:00', 'Aula 1', conIscrizione('2026-12-16', -21, -13, 'Gestione carriera'));
A('an2-p2', 'an2', 'parziale', '2° parziale', '2027-01-14', '09:00', '12:00', 'Aula Magna', { iscrizione_apre: '2027-01-02', iscrizione_chiude: '2027-01-10', iscrizione_dove: 'Moodle' });
for (const [i, d] of ['2027-01-26', '2027-02-16', '2027-06-15', '2027-07-06', '2027-09-07'].entries()) A(`an2-a${i + 1}`, 'an2', 'appello', 'Appello', d, '09:00', '12:30', i % 2 ? 'Aula 3' : 'Aula Magna', conIscrizione(d, -21, -5, 'Gestione carriera', i > 1 ? 'sì' : 'no'));
for (const [i, d] of ['2027-01-20', '2027-02-10', '2027-06-18', '2027-07-09', '2027-09-10'].entries()) A(`fis2-a${i + 1}`, 'fis2', 'appello', 'Scritto', d, '14:00', '17:00', 'Aula 5', conIscrizione(d, -21, -4, 'Gestione carriera', i > 1 ? 'sì' : 'no'));
for (const [i, d] of ['2027-01-28', '2027-02-18', '2027-06-22', '2027-07-14', '2027-09-14'].entries()) A(`ele-a${i + 2}`, 'ele', 'appello', 'Appello', d, '09:00', '12:00', 'Aula 1', conIscrizione(d, -21, -5, 'Gestione carriera', i > 1 ? 'sì' : 'no'));
for (const [c, date] of Object.entries({ fisiol: ['2027-06-16', '2027-07-08', '2027-09-09'], seg: ['2027-06-24', '2027-07-15', '2027-09-15'], bmat: ['2027-06-28', '2027-07-19', '2027-09-16'], prob: ['2027-06-17', '2027-07-12', '2027-09-08'] })) {
  date.forEach((d, i) => A(`${c}-a${i + 1}`, c, 'appello', 'Appello', d, i % 2 ? '14:00' : '09:00', i % 2 ? '17:00' : '12:00', `Aula ${2 + i}`, conIscrizione(d, -21, -5, 'Gestione carriera', 'sì')));
}
A('seg-a0', 'seg', 'appello', 'Appello straordinario', '2027-04-12', '09:00', '12:00', 'Aula 4', { stato: 'provvisorio', note: 'Data da confermare' });
// la sessione invernale "scelta": tre esami a gennaio (due a 2 giorni di distanza) e Segnali ad aprile
for (const id of ['fis2-a1', 'an2-a1', 'ele-a2', 'seg-a0']) appelli.find(a => a.id === id).scelto = 'sì';
tabella('appelli', appelli);

tabella('sessioni', [
  { id: 's25-inv', percorso: 'L-triennale', anno_accademico: '2025/26', nome: 'Sessione invernale', inizio: '2026-01-07', fine: '2026-02-20', note: '' },
  { id: 's25-est', percorso: 'L-triennale', anno_accademico: '2025/26', nome: 'Sessione estiva', inizio: '2026-06-08', fine: '2026-07-31', note: '' },
  { id: 's25-aut', percorso: 'L-triennale', anno_accademico: '2025/26', nome: 'Sessione autunnale', inizio: '2026-08-31', fine: '2026-09-25', note: '' },
  { id: 's26-inv', percorso: 'L-triennale', anno_accademico: '2026/27', nome: 'Sessione invernale', inizio: '2026-12-14', fine: '2027-02-19', note: '' },
  { id: 's26-apr', percorso: 'L-triennale', anno_accademico: '2026/27', nome: 'Appelli di aprile', inizio: '2027-04-06', fine: '2027-04-16', note: '' },
  { id: 's26-est', percorso: 'L-triennale', anno_accademico: '2026/27', nome: 'Sessione estiva', inizio: '2027-06-14', fine: '2027-07-30', note: '' },
  { id: 's26-aut', percorso: 'L-triennale', anno_accademico: '2026/27', nome: 'Sessione autunnale', inizio: '2027-09-01', fine: '2027-09-24', note: '' },
]);

// ---------------------------------------------------------------- scadenze e requisiti

tabella('scadenze', [
  { id: 'tasse-2r', percorso: 'L-triennale', titolo: 'Seconda rata delle tasse', categoria: 'tasse', data: '2026-12-15', avviso_giorni: '21', fatto: 'no', ignorato: 'no', link: '', note: 'Importo in base all\'ISEE' },
  { id: 'piano-27', percorso: 'L-triennale', titolo: 'Presentazione del piano di studi (esami a scelta)', categoria: 'piano_studi', data: '2027-01-31', avviso_giorni: '30', fatto: 'no', ignorato: 'no', link: '', note: '' },
  { id: 'tasse-3r', percorso: 'L-triennale', titolo: 'Terza rata delle tasse', categoria: 'tasse', data: '2027-03-31', avviso_giorni: '14', fatto: 'no', ignorato: 'no', link: '', note: '' },
  { id: 'dsu-27', percorso: 'L-triennale', titolo: 'Domanda borsa di studio 2027/28', categoria: 'dsu', data: '2027-09-07', avviso_giorni: '30', fatto: 'no', ignorato: 'no', link: '', note: 'Serve l\'ISEE aggiornato' },
  { id: 'tir-27', percorso: 'L-triennale', titolo: 'Domanda di tirocinio', categoria: 'tirocinio', data: '2027-10-15', avviso_giorni: '30', fatto: 'no', ignorato: 'no', link: '', note: '' },
  { id: 'iscr-26', percorso: 'L-triennale', titolo: 'Iscrizione al 2° anno', categoria: 'iscrizione', data: '2026-10-05', avviso_giorni: '14', fatto: 'sì', ignorato: 'no', link: '', note: '' },
]);

const R = (id, tipo, titolo, extra) => ({ id, percorso: 'L-triennale', tipo, titolo, categoria: tipo === 'propedeuticita' ? 'propedeuticita' : 'altro', ignorato: 'no', insegnamento: '', richiede: '', cfu_minimi: '', entro: '', ambito: '', solo_integrati_completi: 'no', note: '', ...extra });
tabella('requisiti', [
  R('p-an2', 'propedeuticita', 'Analisi II dopo Analisi I', { insegnamento: 'an2', richiede: 'an1' }),
  R('p-fis2', 'propedeuticita', 'Fisica II dopo Fisica I e Analisi I', { insegnamento: 'fis2', richiede: 'fis1,an1' }),
  R('p-ele', 'propedeuticita', 'Elettrotecnica dopo Fisica I', { insegnamento: 'ele', richiede: 'fis1' }),
  R('p-seg', 'propedeuticita', 'Segnali dopo Analisi II', { insegnamento: 'seg', richiede: 'an2' }),
  R('p-elb', 'propedeuticita', 'Elettronica dopo Elettrotecnica', { insegnamento: 'elb', richiede: 'ele' }),
  R('p-aut', 'propedeuticita', 'Automatica dopo Segnali e Analisi II', { insegnamento: 'aut', richiede: 'seg,an2' }),
  R('p-bimm', 'propedeuticita', 'Bioimmagini dopo Segnali', { insegnamento: 'bimm', richiede: 'seg' }),
  R('p-strum', 'propedeuticita', 'Strumentazione dopo Elettronica', { insegnamento: 'strum', richiede: 'elb' }),
  R('dsu-2', 'cfu_minimi', 'Borsa DSU per il 2° anno', { cfu_minimi: '35', entro: '2026-08-10', ambito: 'Borsa DSU', categoria: 'dsu', solo_integrati_completi: 'sì' }),
  R('dsu-3', 'cfu_minimi', 'Borsa DSU per il 3° anno', { cfu_minimi: '80', entro: '2027-08-10', ambito: 'Borsa DSU', categoria: 'dsu', solo_integrati_completi: 'sì', note: 'Numeri inventati: quelli veri sono nel bando di ogni anno' }),
  R('tasse-rid', 'cfu_minimi', 'Riduzione delle tasse 2027/28', { cfu_minimi: '100', entro: '2027-09-30', ambito: 'Riduzione tasse', categoria: 'tasse' }),
  R('sb-3', 'sbarramento', 'Iscrizione al 3° anno', { cfu_minimi: '60', entro: '2027-09-30', ambito: 'Iscrizione al 3° anno', categoria: 'iscrizione' }),
]);

// ---------------------------------------------------------------- tessera studente, preferenze, orario

tabella('studente', [
  { id: 'nome', etichetta: 'Studente', valore: 'Studente di Prova', tipo: 'dato', ordine: '1', note: '' },
  { id: 'matricola', etichetta: 'Matricola', valore: '7123456', tipo: 'dato', ordine: '2', note: '' },
  { id: 'email', etichetta: 'Email istituzionale', valore: 'studente.prova@stud.universita-di-prova.example', tipo: 'dato', ordine: '3', note: '' },
  { id: 'codice_fiscale', etichetta: 'Codice fiscale', valore: 'PRVSTD05A01D612X', tipo: 'dato', ordine: '4', note: 'Inventato' },
  { id: 'link-carriera', etichetta: 'Gestione carriera', valore: 'https://example.org/carriera', tipo: 'link', ordine: '10', note: '' },
  { id: 'link-moodle', etichetta: 'Moodle', valore: 'https://example.org/moodle', tipo: 'link', ordine: '11', note: '' },
  { id: 'link-kairos', etichetta: 'Kairos', valore: 'https://example.org/kairos', tipo: 'link', ordine: '12', note: '' },
  { id: 'link-posta', etichetta: 'Posta', valore: 'https://example.org/posta', tipo: 'link', ordine: '13', note: '' },
]);

tabella('preferenze', [
  { id: 'ignora_categorie', valore: '', note: 'Categorie di requisiti e scadenze da non mostrare (es. dsu,tasse).' },
]);

// orario delle lezioni (in realtà lo scarica il controllo automatico da Kairos)
const LEZ = (giorno, da, a, insegnamento, aula) => ({ giorno, ora_inizio: da, ora_fine: a, insegnamento, aula, aggiornato_il: INS });
scrivi('auto/orario.csv', scriviCsv({ colonne: ['giorno', 'ora_inizio', 'ora_fine', 'insegnamento', 'aula', 'aggiornato_il'], righe: [
  LEZ('lunedì', '09:00', '11:00', 'an2', 'Aula Magna'), LEZ('lunedì', '11:00', '13:00', 'fis2', 'Aula 3'), LEZ('lunedì', '14:00', '16:00', 'ele', 'Aula 12'),
  LEZ('martedì', '09:00', '11:00', 'ele', 'Aula 12'), LEZ('martedì', '11:00', '13:00', 'an2', 'Aula Magna'), LEZ('martedì', '14:30', '16:30', 'sic', 'Laboratorio B'),
  LEZ('mercoledì', '08:30', '10:30', 'fis2', 'Aula 3'), LEZ('mercoledì', '11:00', '13:00', 'ele', 'Aula 12'),
  LEZ('giovedì', '09:00', '11:00', 'an2', 'Aula 5'), LEZ('giovedì', '11:00', '13:00', 'fis2', 'Aula 3'), LEZ('giovedì', '14:00', '17:00', 'ele', 'Laboratorio A'),
  LEZ('venerdì', '10:00', '12:00', 'an2', 'Aula Magna'),
] }));

// ---------------------------------------------------------------- regole

json('regole/voto-laurea.json', {
  titolo: 'Voto di laurea (REGOLAMENTO INVENTATO per le prove)',
  fonte: FONTE, inserito_il: INS,
  media: { lode_vale: 30, spiegazione: 'Il 30 e lode vale 30 nella media.' },
  input: [
    { var: 'tesi', etichetta: 'Punti della prova finale', min: 0, max: 6, passo: 0.5, predefinito: 4, spiegazione: 'Assegnati dalla commissione (da 0 a 6).' },
    { var: 'in_corso', etichetta: 'Laurea entro la durata normale (3 anni)', tipo: 'sino', predefinito: 1, spiegazione: '2 punti in più se ti laurei in corso.' },
  ],
  passi: [
    { var: 'M', espressione: 'media_ponderata', etichetta: 'Media ponderata sui CFU', spiegazione: 'Somma di voto × CFU, divisa per la somma dei CFU con voto.' },
    { var: 'B', espressione: 'M * 110 / 30', etichetta: 'Media in centodecimi', spiegazione: 'La media in trentesimi riportata su 110.' },
    { var: 'Lo', espressione: 'min(n_lodi * 0.5, 2)', etichetta: 'Bonus lodi', spiegazione: 'Mezzo punto per ogni lode, al massimo 2.' },
    { var: 'C', espressione: 'in_corso ? 2 : 0', etichetta: 'Bonus laurea in corso', spiegazione: '2 punti se in corso.' },
    { var: 'T', espressione: 'B + tesi + Lo + C', etichetta: 'Totale prima dell\'arrotondamento' },
    { var: 'finale', espressione: 'min(110, vicino(T))', etichetta: 'Voto di laurea', spiegazione: 'Arrotondato all\'intero più vicino (da ,5 in su per eccesso), al massimo 110.' },
  ],
  risultato: 'finale',
  lode: { condizione: 'T >= 112', spiegazione: 'La lode si può chiedere se il totale prima dell\'arrotondamento arriva ad almeno 112.' },
});

json('regole/geo-cn.json', {
  insegnamento: 'geo-cn', titolo: 'Geometria e Calcolo Numerico: come si calcola il voto', fonte: FONTE, inserito_il: INS,
  integrato: { lode_vale: 31, arrotondamento: 'vicino', lode_se: 'm > 30.5', spiegazione: 'Media pesata sui CFU dei due moduli; il 30 e lode di Geometria vale 31. Lode se la media supera 30,5.' },
  rifiuto: { consentito: true, note: 'Ogni modulo si può rifiutare separatamente.' },
});

const tipoGeo = [
  { id: 'A', nome: 'Tipo A (4 opzioni)', opzioni: 4, giusta: 3, sbagliata: -0.75, vuota: 0 },
  { id: 'B', nome: 'Tipo B (4 opzioni, vuota penalizzata)', opzioni: 4, giusta: 3, sbagliata: -1, vuota: -0.5 },
  { id: 'C', nome: 'Tipo C (5 opzioni)', opzioni: 5, giusta: 4, sbagliata: -1.6, vuota: 0 },
];
json('regole/geo.json', {
  insegnamento: 'geo', titolo: 'Geometria: prove scritte (INVENTATE)', fonte: FONTE, inserito_il: INS,
  prove: [
    { id: 'scritto', nome: 'Scritto a crocette (anche ogni parziale)', durata: '2 ore', massimo: 33, soglia: 18, base: 0, tipi_domanda: tipoGeo, domande: [{ tipo: 'A', quante: 3 }, { tipo: 'B', quante: 4 }, { tipo: 'C', quante: 3 }], note: '33 punti = 30 e lode.' },
  ],
  parziali: { regola: 'Al 2° parziale si accede con almeno 15 al 1°. Superati se la media è almeno 18 e nessun voto è sotto 15.' },
  rifiuto: { consentito: true, note: 'Il voto dello scritto si può rifiutare.' },
  calcolatori: [
    {
      id: 'parziali', titolo: 'Parziali: li supero?',
      input: [{ var: 'p1', etichetta: '1° parziale (0–33)', min: 0, max: 33, passo: 0.5, predefinito: 16 }, { var: 'p2', etichetta: '2° parziale (0–33)', min: 0, max: 33, passo: 0.5, predefinito: 22 }],
      passi: [{ var: 'media', espressione: '(p1 + p2) / 2', etichetta: 'Media dei due parziali' }],
      esiti: [
        { se: 'p1 < 15', tipo: 'ko', testo: 'Con {p1} al 1° non puoi fare il 2°: serve almeno 15.' },
        { se: 'p2 < 15', tipo: 'ko', testo: 'Il 2° è sotto 15: parziali non superati.' },
        { se: 'media < 18', tipo: 'ko', testo: 'Media {media}: sotto 18, parziali non superati.' },
        { se: 'media >= 18', tipo: 'ok', testo: 'Media {media}: parziali superati.' },
      ],
    },
  ],
});

json('regole/an1.json', {
  insegnamento: 'an1', titolo: 'Analisi I: scritto e orale (INVENTATE)', fonte: FONTE, inserito_il: INS,
  prove: [
    { id: 'parte1', nome: '1ª parte dello scritto: crocette', durata: '45 minuti', massimo: 10, soglia: 6, base: 0, tipi_domanda: [{ id: 'U', nome: 'Domanda (4 opzioni)', opzioni: 4, giusta: 1, sbagliata: -0.25, vuota: 0 }], domande: [{ tipo: 'U', quante: 10 }], note: 'Sotto 6 la 2ª parte non viene corretta.' },
  ],
  rifiuto: { consentito: true, note: 'Dopo 3 scritti insufficienti l\'orale diventa obbligatorio.' },
  calcolatori: [{
    id: 'parte1', titolo: 'Calcola la 1ª parte',
    input: [{ var: 'g', etichetta: 'Risposte giuste', min: 0, max: 10, passo: 1, predefinito: 8 }, { var: 's', etichetta: 'Risposte sbagliate', min: 0, max: 10, passo: 1, predefinito: 2 }],
    passi: [{ var: 'p', espressione: 'g - 0.25 * s', etichetta: 'Punteggio = giuste − 0,25 × sbagliate' }],
    esiti: [{ se: 'g + s > 10', tipo: 'ko', testo: 'Le domande sono 10: controlla i numeri.' }, { se: 'p >= 6', tipo: 'ok', testo: 'Punteggio {p}: la 2ª parte viene corretta.' }, { se: 'p < 6', tipo: 'ko', testo: 'Punteggio {p}: sotto 6, la 2ª parte non viene corretta.' }],
  }],
});

json('regole/chi.json', {
  insegnamento: 'chi', titolo: 'Chimica: test e compito (INVENTATE)', fonte: FONTE, inserito_il: INS,
  prove: [
    { id: 'test', nome: 'Test al computer', durata: '40 minuti', massimo: 30, soglia: 18, base: 0, tipi_domanda: [{ id: 'T', nome: 'Domanda (5 opzioni)', opzioni: 5, giusta: 1, sbagliata: -0.3, vuota: 0 }], domande: [{ tipo: 'T', quante: 30 }], note: 'Serve almeno 18 per fare il compito.' },
  ],
  rifiuto: { consentito: true, note: 'Se rifiuti, rifai test e compito.' },
  calcolatori: [{
    id: 'finale', titolo: 'Voto finale con il bonus del test',
    input: [{ var: 't', etichetta: 'Punti al test (0–30)', min: 0, max: 30, passo: 0.1, predefinito: 22 }, { var: 'c', etichetta: 'Voto del compito (0–30)', min: 0, max: 30, passo: 0.5, predefinito: 20 }],
    passi: [{ var: 'bonus', espressione: 't > 25 ? 4 : t > 21 ? 3 : 2', etichetta: 'Bonus del test (18–21 → 2, fino a 25 → 3, oltre → 4)' }, { var: 'f', espressione: 'c + bonus', etichetta: 'Voto finale = compito + bonus' }],
    esiti: [{ se: 't < 18', tipo: 'ko', testo: 'Test sotto 18: non accedi al compito.' }, { se: 'c < 18', tipo: 'ko', testo: 'Compito sotto 18: il bonus non conta, esame non superato.' }, { se: 'f > 30', tipo: 'ok', testo: 'Totale {f}: oltre 30, la lode la decide la docente.' }, { se: 'f >= 18', tipo: 'ok', testo: 'Voto finale {f}.' }],
  }],
});

json('regole/an2.json', {
  insegnamento: 'an2', titolo: 'Analisi II (INVENTATE)', fonte: FONTE, inserito_il: INS,
  prove: [{ id: 'parziale', nome: 'Parziale: 6 domande a crocette + 2 esercizi', durata: '3 ore', massimo: 30, soglia: 18, base: 14, tipi_domanda: [{ id: 'Q', nome: 'Crocetta (4 opzioni)', opzioni: 4, giusta: 2, sbagliata: -1, vuota: 0 }], domande: [{ tipo: 'Q', quante: 6 }], note: 'Gli esercizi valgono fino a 18 punti: qui «base» è quanto pensi di prendere dagli esercizi.' }],
  parziali: { regola: 'Due parziali; media almeno 18 con nessuno sotto 15.' },
  rifiuto: { consentito: true, note: '' },
});
json('regole/ele.json', {
  insegnamento: 'ele', titolo: 'Elettrotecnica (INVENTATE)', fonte: FONTE, inserito_il: INS,
  prove: [{ id: 'scritto', nome: 'Scritto: 4 esercizi', durata: '3 ore', massimo: 30, soglia: 18, note: 'Orale facoltativo per chi ha almeno 24.' }],
  rifiuto: { consentito: true, note: 'Il voto si può rifiutare entro 7 giorni dalla pubblicazione; si può rifiutare al massimo 2 volte nello stesso anno.' },
});
json('regole/fis2.json', {
  insegnamento: 'fis2', titolo: 'Fisica II (INVENTATE)', fonte: FONTE, inserito_il: INS,
  prove: [{ id: 'scritto', nome: 'Scritto: 3 esercizi da 10 punti', durata: '2 ore e 30', massimo: 30, soglia: 18, note: 'Orale obbligatorio tra 15 e 20.' }],
  rifiuto: { consentito: true, note: '' },
});
json('regole/prob.json', {
  insegnamento: 'prob', titolo: 'Probabilità e Statistica (INVENTATE)', fonte: FONTE, inserito_il: INS,
  prove: [{ id: 'quiz', nome: 'Quiz: 20 domande', durata: '1 ora', massimo: 30, soglia: 18, base: 0, tipi_domanda: [{ id: 'P', nome: 'Domanda (3 opzioni)', opzioni: 3, giusta: 1.5, sbagliata: -1, vuota: 0 }], domande: [{ tipo: 'P', quante: 20 }] }],
  rifiuto: { consentito: false, note: 'Il voto del quiz non si può rifiutare: si può solo non consegnare.' },
});

// ---------------------------------------------------------------- schede dei corsi
// Formato standard (vedi la skill /aggiorna): intestazione con docente, email, moodle;
// sezioni "## ..." che l'app mostra come blocchi; "In breve" con punti "- **valore** spiegazione" → tessere.

scrivi('corsi/geo.md', `---
insegnamento: geo
docente: Prof.ssa Livia Serra
email: livia.serra@universita-di-prova.example
moodle: https://example.org/moodle/geometria
fonte: ${FONTE}
aggiornata_il: ${INS}
---
# Geometria e Algebra Lineare

> [!nota] Dati inventati
> Questa scheda serve solo a provare UniOne.

## In breve
- **≥ 18** Voto minimo per **superare lo scritto** (il massimo è 33).
- **33 = 30L** 33 viene registrato come **30 e lode** e conta 31 nella media con Calcolo Numerico.
- **10 · 2 h** **10 domande** a risposta multipla in **2 ore**. Le sbagliate tolgono punti.
- **−4 gg** L'iscrizione apre circa **10 giorni prima** e chiude circa **4 giorni prima**.
- **OFA** Puoi iscriverti solo se hai superato gli **OFA**.
- **📵** Telefono al banco, **anche spento** = compito annullato.

## Esame
Geometria è un **modulo** dell'esame *Geometria e Calcolo Numerico* (12 CFU): il voto va in carriera solo quando superi anche Calcolo Numerico.

- **Scritto** a crocette: 10 domande di tre tipi diversi (vedi *Struttura delle prove*).
- **Orale** solo se il docente ti inserisce nella lista dopo lo scritto (voto sotto 20 o compito dubbio).
- Il voto di Geometria **non scade**.

## Parziali
1. **1° parziale** a metà semestre, **2° parziale** a fine corso.
2. Al 2° si accede con almeno **15** al 1°.
3. Superati se la media è almeno **18** e nessun voto è sotto 15: la media diventa il voto d'esame.

## Regole
- Il voto dello scritto **si può rifiutare** comunicandolo al docente entro la verbalizzazione.
- Nessun limite al numero di appelli.
- Ogni domanda ha **una sola** risposta corretta: se pensi che non ce ne sia nessuna, segnalalo sul foglio.

## Il giorno dell'esame
- Documento d'identità e libretto.
- Penne nere o blu, calcolatrice **non scientifica**.
- **Niente telefono** al banco, nemmeno spento: va nello zaino.
- Arriva 15 minuti prima: l'appello in aula inizia all'orario indicato.

## Programma
1. Vettori nel piano e nello spazio, prodotto scalare e vettoriale
2. Spazi vettoriali, sottospazi, basi e dimensione
3. Matrici, determinante, rango, sistemi lineari (Rouché–Capelli)
4. Applicazioni lineari, nucleo e immagine
5. Autovalori, autovettori, diagonalizzazione
6. Geometria affine ed euclidea: rette e piani, posizioni reciproche, distanze
7. Coniche (cenni)

## Libri e materiale
| Cosa | Dove | Note |
|---|---|---|
| *Algebra lineare e geometria* (libro di prova) | Biblioteca, 3 copie | Capitoli 1–9 |
| Dispense del corso | Moodle | Aggiornate ogni settimana |
| Esercizi svolti | Moodle | Con le soluzioni dei parziali passati |
| Simulazioni d'esame | Moodle, sezione «Esami» | 6 compiti degli anni scorsi |

## Docenti e ricevimento
- **Prof.ssa Livia Serra** · ricevimento il martedì 11–13, studio 214 (su appuntamento via email).
- **Esercitatore**: Dott. Marco Bini · giovedì 14–15, aula 12.

## Link
- [Pagina Moodle del corso](https://example.org/moodle/geometria)
- [Syllabus ufficiale](https://example.org/syllabus/geometria)

## DSA e casi particolari
- Tempo aggiuntivo del 30% e calcolatrice: da chiedere **almeno 10 giorni prima** all'ufficio inclusione.
- Chi lavora può concordare un appello in altra data scrivendo al docente.
`);

scrivi('corsi/an1.md', `---
insegnamento: an1
docente: Prof. Aldo Pagani
email: aldo.pagani@universita-di-prova.example
fonte: ${FONTE}
aggiornata_il: ${INS}
---
# Analisi Matematica I

> [!nota] Dati inventati

## In breve
- **6 / 10** Minimo nella 1ª parte (crocette) per far correggere la 2ª.
- **+1 / −0,25** Crocetta giusta / sbagliata. Vuota: 0.
- **> 22** Sopra 22 l'orale è facoltativo; sotto è obbligatorio.

## Esame
1. **Scritto**, 1ª parte: 10 crocette (+1 giusta, −0,25 sbagliata). Serve almeno 6.
2. **Scritto**, 2ª parte: 3 esercizi.
3. **Orale**: facoltativo sopra 22, obbligatorio tra 18 e 22.

## Regole
- Dopo **3 scritti insufficienti** nello stesso anno l'orale diventa obbligatorio.
- Il voto si può rifiutare una volta per appello.

## Programma
- Numeri reali, successioni, limiti
- Funzioni continue e derivabili, studio di funzione
- Integrali di Riemann, integrali impropri
- Serie numeriche, equazioni differenziali del primo ordine

## Libri e materiale
- *Analisi Uno*, libro di prova, cap. 1–9.
- Esercizi settimanali su Moodle.

## Docenti e ricevimento
- **Prof. Aldo Pagani** · mercoledì 10–12, studio 108.
`);

scrivi('corsi/chi.md', `---
insegnamento: chi
docente: Prof.ssa Carla Neri
email: carla.neri@universita-di-prova.example
fonte: ${FONTE}
aggiornata_il: ${INS}
---
# Chimica

> [!nota] Dati inventati

## In breve
- **18 / 30** Minimo al test al computer per accedere al compito.
- **+2…+4** Bonus del test sul compito, solo se il compito è già sufficiente.
- **3–5 gg** Distanza tra test e compito.

## Esame
1. **Test** al computer: 30 domande in 40 minuti (+1 / 0 / −0,3). Serve **18**.
2. **Compito** scritto 3–5 giorni dopo.

> [!attenzione] Validità del test
> Il test superato vale solo per lo stesso appello o per quello subito dopo.

## Libri e materiale
- *Chimica generale*, libro di prova.
- Eserciziario con soluzioni (Moodle).
`);

scrivi('corsi/an2.md', `---
insegnamento: an2
docente: Prof. Aldo Pagani
email: aldo.pagani@universita-di-prova.example
moodle: https://example.org/moodle/analisi2
fonte: ${FONTE}
aggiornata_il: ${INS}
---
# Analisi Matematica II

> [!nota] Dati inventati

## In breve
- **2 parziali** Novembre e gennaio, in alternativa all'appello.
- **≥ 15** Voto minimo in ciascun parziale.
- **6 + 2** 6 crocette (+2 / −1 / 0) e 2 esercizi per prova.

## Esame
- Due **parziali** (novembre e gennaio) oppure un **appello**.
- Ogni prova: 6 crocette (+2 / −1 / 0) e 2 esercizi (fino a 18 punti).

## Parziali
- Superati con media ≥ 18 e nessun voto sotto 15.
- Valgono fino all'appello di febbraio compreso.

## Programma
- Funzioni di più variabili, derivate parziali, massimi e minimi
- Integrali doppi e tripli
- Serie di funzioni e di potenze
- Equazioni differenziali (sistemi)

## Libri e materiale
- *Analisi Due*, libro di prova, cap. 1–7.
- Video delle esercitazioni su Moodle.

## Link
- [Pagina Moodle del corso](https://example.org/moodle/analisi2)
`);

scrivi('corsi/ele.md', `---
insegnamento: ele
docente: Prof. Ivo Ferri
email: ivo.ferri@universita-di-prova.example
fonte: ${FONTE}
aggiornata_il: ${INS}
---
# Elettrotecnica

> [!nota] Dati inventati

## In breve
- **4 esercizi** Scritto di 3 ore.
- **≥ 24** Orale facoltativo per alzare il voto.
- **7 gg** Tempo per rifiutare il voto dalla pubblicazione.

## Esame
- **Scritto** con 4 esercizi (3 ore).
- **Orale** facoltativo per chi prende almeno 24.

## Regole
> [!attenzione] Rifiuto del voto
> Il voto si rifiuta entro **7 giorni** dalla pubblicazione, al massimo **2 volte** nello stesso anno accademico.

## Programma
- Circuiti in regime stazionario
- Regime sinusoidale, fasori, potenze
- Transitori del primo e secondo ordine
- Sistemi trifase

## Libri e materiale
- *Circuiti elettrici*, libro di prova.
- Raccolta di temi d'esame con soluzioni.
`);

scrivi('corsi/fis2.md', `---
insegnamento: fis2
docente: Prof.ssa Gaia Marino
email: gaia.marino@universita-di-prova.example
fonte: ${FONTE}
aggiornata_il: ${INS}
---
# Fisica II

> [!nota] Dati inventati

## In breve
- **3 × 10** Tre esercizi da 10 punti, 2 ore e 30.
- **15–20** In questa fascia l'orale è obbligatorio.

## Esame
- **Scritto**: 3 esercizi da 10 punti (2 ore e 30).
- **Orale obbligatorio** se lo scritto è tra 15 e 20.

## Programma
- Elettrostatica, conduttori, dielettrici
- Corrente elettrica, magnetostatica
- Induzione, equazioni di Maxwell, onde

## Libri e materiale
- *Fisica 2*, libro di prova.
`);

// ---------------------------------------------------------------- analisi della classe

scrivi('analisi/2025-11-17-geo-p1.md', `---
prova: geo-p1
titolo: Geometria, 1° parziale — analisi della classe
fonte: ${FONTE}
scritta_il: 2025-11-25
---
# Geometria, 1° parziale (17/11/2025)

> [!nota] Analisi di prova
> Dati e classe inventati per provare UniOne.

## 1. I dati
- **Fonte**: elenco matricola–punteggio pubblicato su Moodle (149 presenti).
- Punteggi da 4 a 32. Media 16,2; mediana 17; deviazione standard 8,0.
- Sufficienti (≥ 18): 71 su 149 (48%).
- **Il mio punteggio: 30/33**, 4° posto circa, sopra il 97% della classe.

## 2. Cosa si vede
- L'istogramma **non ha una sola gobba**: ci sono due gruppi, uno intorno a 8–9 punti e uno intorno a 22–23.
- Il coefficiente di bimodalità è 0,58 (sopra la soglia indicativa di 0,555). Dividendo la classe a 16 punti: 71 studenti con media 8,7 e 78 con media 23,0, ben separati (D di Ashman ≈ 4,1).

## 3. Interpretazioni (ipotesi, non fatti)
1. **Ipotesi principale**: una parte della classe ha studiato, l'altra ha risposto quasi a caso. Rispondendo a caso, con questi schemi di punteggio il valore atteso è vicino a +6/+8 punti: coerente con il gruppo basso.
2. **Alternativa**: due "popolazioni" diverse (es. chi ripete l'esame e chi è al primo anno).
3. **Alternativa**: alcune domande molto difficili hanno spinto in basso chi ha sbagliato quelle e non altre (effetto delle penalità).

## 4. Quanto è affidabile
- Campione grande (149): media e percentuali sono solide (errore sulla media circa ±1,3 punti, cioè 2 × 0,65).
- La divisione in due gruppi è un **indizio forte**, ma non dice *perché*: per distinguere tra le ipotesi servirebbero i punteggi per domanda.

## 5. Cosa ne ricavo
- Rispondere a caso alle domande di tipo C (5 opzioni, −1,6) non conviene: conviene solo dopo averne escluse almeno 2.
`);

scrivi('analisi/2026-01-12-an1-scritto.md', `---
prova: an1-s1
titolo: Analisi I, scritto di gennaio — analisi della classe
fonte: ${FONTE}
scritta_il: 2026-01-16
---
# Analisi I, scritto del 12/01/2026

> [!nota] Analisi di prova

## 1. I dati
- 112 presenti, voti da 6 a 30. Media 18,3, mediana 18, deviazione standard 5,9.
- Sufficienti: 63 su 112 (56%).
- **Il mio voto: 24**, 19° posto: sopra circa l'82% della classe.

## 2. Cosa si vede
- Distribuzione a una sola gobba, abbastanza simmetrica (coefficiente di bimodalità 0,40, sotto 0,555): niente gruppi separati.

## 3. Interpretazioni
- Prova "regolare": la difficoltà ha distribuito i voti in modo continuo.
- Alternativa: il taglio della 1ª parte (sotto 6 non si corregge) crea un piccolo accumulo di voti bassi.

## 4. Quanto è affidabile
- Campione buono (112). Le conclusioni valgono per questo appello, non per gli altri.
`);

// ---------------------------------------------------------------- indice dei file

function elenca(cartella) {
  return readdirSync(cartella).flatMap(n => {
    const p = join(cartella, n);
    return statSync(p).isDirectory() ? elenca(p) : [relative(DEST, p).replaceAll('\\', '/')];
  });
}
const files = elenca(DEST).filter(f => f !== 'indice.json').sort();
json('indice.json', { generato: INS, nota: 'Elenco dei file del set di prova (serve all\'app per caricarli).', files });
console.log(`Set di prova creato: ${files.length} file in esempio/`);
