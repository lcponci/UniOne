// Salvataggio online nel repository GitHub PRIVATO dei dati (es. lcponci/UniOne-dati).
//
// 1. Scarico l'elenco dei file del repository e, solo per quelli cambiati, il contenuto.
// 2. Riapplico le modifiche fatte su questo dispositivo e non ancora salvate.
// 3. Carico su GitHub i file cambiati: ogni salvataggio è un commit (storico completo).
// Se un altro dispositivo ha salvato nel frattempo, GitHub rifiuta: ricomincio dal punto 1.
//
// Il token resta solo su questo dispositivo.

import * as dati from './dati.js';

const API = 'https://api.github.com';
const K_CONFIG = 'unione.github';
const TESTO = /\.(csv|json|md|txt)$/i;

const leggi = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
let config = leggi(K_CONFIG); // { proprietario, repository, token, ramo }

export const configurata = () => Boolean(config?.token && config?.proprietario && config?.repository);
export const repository = () => (configurata() ? `${config.proprietario}/${config.repository}` : null);
export const indirizzoStorico = () => (configurata() ? `https://github.com/${config.proprietario}/${config.repository}/commits` : null);

export class ErroreGithub extends Error {
  constructor(m, { conflitto = false } = {}) { super(m); this.conflitto = conflitto; }
}

let stato = { fase: 'ferma', errore: null, ultima: localStorage.getItem('unione.sincro.ultima') };
const ascoltatori = new Set();
export const statoAttuale = () => ({ ...stato, configurata: configurata(), inCoda: dati.codaAttuale().length });
export const ascoltaStato = f => { ascoltatori.add(f); return () => ascoltatori.delete(f); };
function aggiorna(c) {
  stato = { ...stato, ...c };
  if (c.ultima) localStorage.setItem('unione.sincro.ultima', c.ultima);
  for (const f of ascoltatori) f(statoAttuale());
}

async function github(percorso, { metodo = 'GET', corpo, token = config?.token } = {}) {
  let r;
  try {
    r = await fetch(API + percorso, {
      method: metodo, cache: 'no-store',
      headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}`, ...(corpo ? { 'Content-Type': 'application/json' } : {}) },
      body: corpo ? JSON.stringify(corpo) : undefined,
    });
  } catch { throw new ErroreGithub('Non riesco a contattare GitHub. Controlla la connessione.'); }
  if (r.ok) return r.status === 204 ? {} : r.json();
  if (r.status === 404) return null;
  if (r.status === 401) throw new ErroreGithub('GitHub non accetta il token: forse è scaduto o è stato cancellato.');
  if (r.status === 409 || r.status === 422) throw new ErroreGithub('Un altro dispositivo ha appena salvato.', { conflitto: true });
  if (r.status === 403 || r.status === 429) {
    const limite = r.headers.get('x-ratelimit-remaining') === '0' || r.status === 429;
    throw new ErroreGithub(limite ? 'GitHub chiede di rallentare: riprovo tra poco.' : 'Il token non ha il permesso di scrivere (serve «Contents: Read and write» sul repository dei dati).');
  }
  throw new ErroreGithub(`GitHub ha risposto con un errore (${r.status}).`);
}

function inBase64(testo) {
  const b = new TextEncoder().encode(testo);
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
}
function daBase64(b64) {
  const s = atob(String(b64).replace(/\s/g, ''));
  return new TextDecoder().decode(Uint8Array.from(s, c => c.charCodeAt(0)));
}
const repo = () => `/repos/${encodeURIComponent(config.proprietario)}/${encodeURIComponent(config.repository)}`;
const percorsoUrl = p => p.split('/').map(encodeURIComponent).join('/');

function dispositivo() {
  const ua = navigator.userAgent;
  if (/iPhone/.test(ua)) return 'iPhone';
  if (/iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'iPad';
  if (/Android/.test(ua)) return 'Android';
  if (/Windows/.test(ua)) return 'PC';
  if (/Macintosh/.test(ua)) return 'Mac';
  return 'browser';
}

// Scarica i file cambiati. Restituisce { sha: {percorso: sha} }
async function scarica() {
  const albero = await github(`${repo()}/git/trees/${encodeURIComponent(config.ramo || 'main')}?recursive=1`);
  if (!albero) {
    // repository vuoto (nessun commit)
    dati.impostaBase(new Map());
    return {};
  }
  const locali = dati.shaLocali();
  const nuovi = new Map();
  const sha = {};
  const daScaricare = [];
  for (const voce of albero.tree) {
    if (voce.type !== 'blob' || !TESTO.test(voce.path) || voce.path.startsWith('.')) continue;
    sha[voce.path] = voce.sha;
    const vecchio = dati.testoBase(voce.path);
    if (locali[voce.path] === voce.sha && vecchio != null) nuovi.set(voce.path, vecchio);
    else daScaricare.push(voce);
  }
  for (let i = 0; i < daScaricare.length; i += 6) {
    await Promise.all(daScaricare.slice(i, i + 6).map(async v => {
      const blob = await github(`${repo()}/git/blobs/${v.sha}`);
      if (blob) nuovi.set(v.path, daBase64(blob.content));
    }));
  }
  dati.impostaBase(nuovi);
  dati.salvaCopiaLocale(sha);
  return sha;
}

let inCorso = null, ancora = false, timer = null;

export function sincronizza() {
  if (!configurata() || dati.inProva()) return Promise.resolve();
  if (inCorso) { ancora = true; return inCorso; }
  inCorso = esegui().finally(() => { inCorso = null; if (ancora) { ancora = false; programma(800); } });
  return inCorso;
}

async function esegui() {
  clearTimeout(timer); timer = null;
  if (navigator.onLine === false) { aggiorna({ fase: 'offline', errore: null }); return; }
  aggiorna({ fase: 'in-corso', errore: null });
  try {
    for (let tentativo = 0; tentativo < 4; tentativo++) {
      const sha = await scarica(); // riapplica anche la coda
      const coda = dati.codaAttuale();
      if (!coda.length) { aggiorna({ fase: 'ok', ultima: new Date().toISOString() }); return; }
      const toccati = new Set();
      for (const v of coda) for (const op of v.ops) toccati.add(op.t === 'file' ? op.path : `${op.tabella}.csv`);
      const attuali = dati.filesAttuali();
      const messaggio = coda.length === 1 ? coda[0].descrizione : `${coda.length} modifiche: ` + coda.map(v => v.descrizione).join('; ');
      try {
        for (const p of toccati) {
          const testo = attuali.get(p);
          const prima = dati.testoBase(p);
          if (testo === prima) continue;
          if (testo == null) {
            if (sha[p]) await github(`${repo()}/contents/${percorsoUrl(p)}`, { metodo: 'DELETE', corpo: { message: `${messaggio} (da ${dispositivo()})`, sha: sha[p], branch: config.ramo || 'main' } });
            continue;
          }
          const r = await github(`${repo()}/contents/${percorsoUrl(p)}`, {
            metodo: 'PUT',
            corpo: { message: `${messaggio.slice(0, 300)} (da UniOne su ${dispositivo()})`, content: inBase64(testo), branch: config.ramo || 'main', ...(sha[p] ? { sha: sha[p] } : {}) },
          });
          if (!r) throw new ErroreGithub('Repository non trovato: forse è stato rinominato o il token non vi ha più accesso.');
          sha[p] = r.content.sha;
        }
        dati.rimuoviDallaCoda(coda.map(v => v.id));
        // la versione caricata diventa la nuova base
        const base = new Map(dati.elencoBase().map(p => [p, dati.testoBase(p)]));
        for (const p of toccati) { const t = attuali.get(p); if (t == null) base.delete(p); else base.set(p, t); }
        dati.impostaBase(base);
        dati.salvaCopiaLocale(sha);
        aggiorna({ fase: 'ok', ultima: new Date().toISOString() });
        return;
      } catch (e) {
        if (!e.conflitto) throw e;
      }
    }
    throw new ErroreGithub('Troppi salvataggi contemporanei: riprovo tra poco.');
  } catch (e) {
    console.warn('Sincronizzazione non riuscita', e);
    aggiorna({ fase: 'errore', errore: e.message });
  }
}

function programma(ms = 2500) {
  if (!configurata() || dati.inProva()) return;
  clearTimeout(timer);
  timer = setTimeout(sincronizza, ms);
}

export function avviaSincronizzazione() {
  dati.ascolta(motivo => {
    if (motivo !== 'modifica' || dati.inProva()) return;
    aggiorna({ fase: 'attesa' });
    programma();
  });
  document.addEventListener('visibilitychange', () => {
    if (!configurata() || dati.inProva()) return;
    if (document.hidden) { if (timer) sincronizza(); } else programma(500);
  });
  window.addEventListener('online', () => programma(500));
  programma(300);
}

export function leggiNomeRepository(testo) {
  const p = (testo || '').trim().replace(/^https?:\/\/(www\.)?github\.com\//, '').replace(/\.git$/, '').replace(/\/+$/, '');
  const m = p.match(/^([\w.-]+)\/([\w.-]+)$/);
  return m ? { proprietario: m[1], repository: m[2] } : null;
}

export async function collega(testoRepo, token) {
  if (dati.inProva()) throw new ErroreGithub('Sei nei dati di prova: esci dalla prova prima di collegare i dati veri.');
  const nome = leggiNomeRepository(testoRepo);
  if (!nome) throw new ErroreGithub('Scrivi il repository nella forma «utente/nome», per esempio lcponci/UniOne-dati.');
  const t = (token || '').trim();
  if (!t) throw new ErroreGithub('Incolla il token.');
  const r = await github(`/repos/${encodeURIComponent(nome.proprietario)}/${encodeURIComponent(nome.repository)}`, { token: t });
  if (!r) throw new ErroreGithub('Non trovo il repository: controlla il nome e che il token possa accedervi.');
  if (!r.private) throw new ErroreGithub('Questo repository è PUBBLICO: i tuoi dati sarebbero visibili a tutti. Rendilo privato e riprova.');
  config = { ...nome, token: t, ramo: r.default_branch || 'main' };
  localStorage.setItem(K_CONFIG, JSON.stringify(config));
  dati.dimenticaCopiaReale();
  await dati.avvia();
  await sincronizza();
  if (stato.fase === 'errore') throw new ErroreGithub(stato.errore);
}

export function scollega() {
  clearTimeout(timer);
  config = null;
  localStorage.removeItem(K_CONFIG);
  aggiorna({ fase: 'ferma', errore: null });
}
