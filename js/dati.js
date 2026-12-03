// I dati di UniOne: file CSV, JSON e Markdown, letti e modificati qui.
//
// Due modalità:
//  - "reale" (quella normale): il repository GitHub privato (vedi sincro.js), con una copia
//    sul dispositivo per funzionare offline;
//  - "prova": solo per gli sviluppatori, aprendo l'indirizzo con ?prova (il set inventato in
//    esempio/), ?prova=vuoto (archivio appena creato, tutto vuoto) o ?prova=locale (cartella
//    laboratorio/dati/, solo sul PC di sviluppo). Le modifiche restano su questo dispositivo.
//    Senza ?prova l'app usa sempre i dati veri.
//
// Ogni modifica è un'"operazione" (aggiungi/cambia una riga, elimina una riga, scrivi un file).
// Le operazioni si applicano subito ai file e restano in coda finché non sono salvate su GitHub:
// se nel frattempo un altro dispositivo ha cambiato qualcosa, vengono riapplicate sulla versione nuova.

import { leggiCsv, scriviCsv } from './csv.js';
import { oggi, simulaOggi } from './ui.js';

const PARAMETRO_PROVA = new URLSearchParams(location.search).get('prova'); // null = dati veri
// esempio = dati inventati · vuoto = archivio appena creato · locale = laboratorio/dati/ (solo sul PC di sviluppo, mai su Git)
const VARIANTE = ['vuoto', 'locale'].includes(PARAMETRO_PROVA) ? PARAMETRO_PROVA : 'esempio';
const K = {
  provaOps: 'unione.prova.modifiche' + (VARIANTE === 'esempio' ? '' : '.' + VARIANTE),
  provaOggi: 'unione.prova.oggi',
  copia: 'unione.reale.copia',
  coda: 'unione.reale.coda',
};

const leggi = (k, def = null) => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? def; } catch { return def; } };
const scrivi = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

const modo = PARAMETRO_PROVA === null ? 'reale' : 'prova';
if (modo === 'reale') {
  // pulizia: resti delle versioni in cui l'app partiva con i dati di prova
  for (const k of ['unione.modo', 'unione.prova.modifiche', 'unione.prova.modifiche.vuoto', 'unione.prova.modifiche.locale', 'unione.prova.oggi']) localStorage.removeItem(k);
}
let base = new Map();      // percorso → testo, come arrivato (esempio/ o GitHub)
let files = new Map();     // percorso → testo, con le modifiche applicate
let coda = [];             // modifiche non ancora salvate: [{ id, quando, descrizione, ops }]
let cacheTabelle = new Map();
let cacheJson = new Map();
let schema = null;
const ascoltatori = new Set();

export const modalita = () => modo;
export const inProva = () => modo === 'prova';
export const ascolta = f => { ascoltatori.add(f); return () => ascoltatori.delete(f); };
const avvisa = motivo => { for (const f of ascoltatori) f(motivo); };

// ---------------------------------------------------------------- caricamento

export async function avvia() {
  if (modo === 'prova') {
    simulaOggi(leggi(K.provaOggi));
    await caricaProva();
    coda = leggi(K.provaOps, []);
  } else {
    const copia = leggi(K.copia, { files: {} });
    base = new Map(Object.entries(copia.files || {}).map(([p, f]) => [p, f.testo]));
    coda = leggi(K.coda, []);
  }
  ricostruisci();
}

async function caricaProva() {
  if (VARIANTE === 'vuoto') {
    // come un repository dei dati appena creato: solo lo schema, tabelle vuote
    const r = await fetch('esempio/schema.json', { cache: 'no-cache' });
    base = new Map([['schema.json', await r.text()]]);
    return;
  }
  const cartella = VARIANTE === 'locale' ? 'laboratorio/dati/' : 'esempio/';
  const indice = await (await fetch(cartella + 'indice.json', { cache: 'no-cache' })).json();
  const testi = await Promise.all(indice.files.map(async p => {
    const r = await fetch(cartella + p.split('/').map(encodeURIComponent).join('/'), { cache: 'no-cache' });
    return [p, r.ok ? await r.text() : null];
  }));
  base = new Map(testi.filter(([, t]) => t != null));
}

// Ricalcola i file applicando la coda alle versioni di base.
export function ricostruisci() {
  files = new Map(base);
  cacheTabelle.clear(); cacheJson.clear();
  schema = jsonDa(files.get('schema.json'));
  for (const voce of coda) for (const op of voce.ops) applica(op);
  cacheTabelle.clear(); cacheJson.clear();
  avvisa('dati');
}

// Usato dalla sincronizzazione: nuove versioni di base (da GitHub).
export function impostaBase(mappa) { base = new Map(mappa); ricostruisci(); }
export const testoBase = p => base.get(p);
export const elencoBase = () => [...base.keys()];

// ---------------------------------------------------------------- lettura

const jsonDa = t => { try { return t ? JSON.parse(t) : null; } catch { return null; } };
export const file = p => files.get(p) ?? null;
export function json(p) {
  if (!p) return null;
  if (!cacheJson.has(p)) cacheJson.set(p, jsonDa(files.get(p)));
  return cacheJson.get(p);
}
export const elencoFile = (prefisso = '') => [...files.keys()].filter(p => p.startsWith(prefisso)).sort();
export const schemaDati = () => schema;

function colonneSchema(nome) {
  const t = schema?.tabelle?.[nome];
  if (!t) return null;
  return [...t.colonne.map(c => c.nome), ...schema.comuni.map(c => c.nome)];
}

// Le righe di una tabella (oggetti con valori testuali). Non modificarle direttamente: usa modifica().
export function tabella(nome) {
  if (!cacheTabelle.has(nome)) {
    const t = files.get(`${nome}.csv`);
    const letto = t ? leggiCsv(t) : { colonne: colonneSchema(nome) || [], righe: [] };
    cacheTabelle.set(nome, letto);
  }
  return cacheTabelle.get(nome).righe;
}
export const riga = (nome, id) => tabella(nome).find(r => r.id === id) || null;

// Tutto ciò che serve ai calcoli, in un oggetto.
export function tutto() {
  return Object.fromEntries(['percorsi', 'piano', 'libretto', 'prove', 'appelli', 'sessioni', 'classe_statistiche', 'scadenze', 'requisiti'].map(n => [n, tabella(n)]));
}

// Esiti della classe: valori numerici di un file classe/*.csv
export function esitiClasse(p) {
  const t = files.get(p);
  if (!t) return null;
  const { colonne, righe } = leggiCsv(t);
  const col = colonne.find(c => /^voto$/i.test(c)) || colonne.find(c => /^punteggio$/i.test(c));
  if (!col) return null;
  return { colonna: col, valori: righe.map(r => Number(String(r[col]).replace(',', '.'))).filter(Number.isFinite), righe: righe.length };
}

// ---------------------------------------------------------------- modifica

function applica(op) {
  if (op.t === 'file') { if (op.testo == null) files.delete(op.path); else files.set(op.path, op.testo); return; }
  const percorso = `${op.tabella}.csv`;
  const t = files.get(percorso);
  const letto = t ? leggiCsv(t) : { colonne: colonneSchema(op.tabella) || ['id'], righe: [] };
  const colonne = [...letto.colonne];
  for (const c of colonneSchema(op.tabella) || []) if (!colonne.includes(c)) colonne.push(c);
  const righe = letto.righe;
  const i = righe.findIndex(r => r.id === op.id);
  if (op.t === 'elimina') {
    if (i >= 0) righe.splice(i, 1);
  } else if (op.t === 'riga') {
    for (const c of Object.keys(op.valori)) if (!colonne.includes(c)) colonne.push(c);
    if (i >= 0) righe[i] = { ...righe[i], ...op.valori, modificato_il: op.giorno };
    else righe.push({ id: op.id, fonte: op.fonte || 'UniOne (app)', inserito_il: op.giorno, modificato_il: '', ...op.valori });
  }
  files.set(percorso, scriviCsv({ colonne, righe }));
  cacheTabelle.delete(op.tabella);
}

// ops: [{ t:'riga', tabella, id, valori, fonte? } | { t:'elimina', tabella, id } | { t:'file', path, testo }]
export function modifica(ops, descrizione) {
  const giorno = oggiVero();
  const voce = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), quando: new Date().toISOString(), descrizione, ops: ops.map(o => ({ ...o, giorno })) };
  for (const op of voce.ops) applica(op);
  cacheJson.clear();
  coda.push(voce);
  salvaCoda();
  avvisa('modifica');
  return voce.id;
}

// Annulla l'ultima modifica (solo se non è ancora stata salvata online)
export function annulla(idVoce) {
  const i = coda.findIndex(v => v.id === idVoce);
  if (i < 0) return false;
  coda.splice(i, 1);
  salvaCoda();
  ricostruisci();
  return true;
}

const oggiVero = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

function salvaCoda() {
  const ok = scrivi(modo === 'prova' ? K.provaOps : K.coda, coda);
  if (!ok) console.warn('Memoria del dispositivo piena: le modifiche restano solo finché l\'app è aperta.');
}

// ---------------------------------------------------------------- per la sincronizzazione

export const codaAttuale = () => coda;
export function rimuoviDallaCoda(ids) { coda = coda.filter(v => !ids.includes(v.id)); salvaCoda(); }
export function salvaCopiaLocale(mappaSha) {
  const out = {};
  for (const [p, testo] of base) out[p] = { testo, sha: mappaSha?.[p] ?? null };
  if (!scrivi(K.copia, { files: out, quando: new Date().toISOString() })) console.warn('Copia locale non salvata (memoria piena).');
}
export function shaLocali() {
  const c = leggi(K.copia, { files: {} });
  return Object.fromEntries(Object.entries(c.files || {}).map(([p, f]) => [p, f.sha]));
}
export const filesAttuali = () => files;

// ---------------------------------------------------------------- modalità

export const varianteProva = () => VARIANTE;
// Dalla prova ai dati veri (e viceversa) si passa cambiando indirizzo: ricarica la pagina.
export function esciDallaProva() { location.href = location.pathname + (location.hash || '#/'); }
export function azzeraProva() { coda = []; scrivi(K.provaOps, null); ricostruisci(); }
export function impostaOggiProva(s) { scrivi(K.provaOggi, s || null); simulaOggi(s || null); avvisa('oggi'); }
export const oggiProva = () => leggi(K.provaOggi);
export function dimenticaCopiaReale() { scrivi(K.copia, null); scrivi(K.coda, null); }

export { oggi };
