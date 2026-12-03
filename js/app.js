// Avvio di UniOne: carica i dati, disegna la cornice e mostra la pagina richiesta.

import * as dati from './dati.js';
import * as sincro from './sincro.js';
import { esc, icona, notifica } from './ui.js';
import { VERSIONE_APP } from './versione.js';
import { gestisciAzione } from './azioni.js';

import * as oggi from './viste/oggi.js';
import * as carriera from './viste/carriera.js';
import * as corsi from './viste/corsi.js';
import * as corso from './viste/corso.js';
import * as decidi from './viste/decidi.js';
import * as calendario from './viste/calendario.js';
import * as archivio from './viste/archivio.js';
import * as prova from './viste/prova.js';
import * as requisiti from './viste/requisiti.js';
import * as riepilogo from './viste/riepilogo.js';
import * as orario from './viste/orario.js';
import * as impostazioni from './viste/impostazioni.js';
import * as guida from './viste/guida.js';
import * as benvenuto from './viste/benvenuto.js';

const SEZIONI = [
  { id: 'oggi', nome: 'Oggi', href: '#/', icona: 'oggi' },
  { id: 'carriera', nome: 'Carriera', href: '#/carriera', icona: 'carriera' },
  { id: 'corsi', nome: 'Corsi', href: '#/corsi', icona: 'corsi' },
  { id: 'calendario', nome: 'Calendario', href: '#/calendario', icona: 'calendario' },
  { id: 'archivio', nome: 'Archivio', href: '#/archivio', icona: 'archivio' },
];
const ALTRO = [
  { id: 'requisiti', nome: 'Requisiti e scadenze', dett: 'Propedeuticità, borsa di studio, tasse', href: '#/requisiti', icona: 'requisiti' },
  { id: 'riepilogo', nome: 'Riepilogo di carriera', dett: 'Da stampare o salvare in PDF', href: '#/riepilogo', icona: 'stampa' },
  { id: 'guida', nome: 'Guida', dett: 'Come si usa e come entrano i dati', href: '#/guida', icona: 'corsi' },
  { id: 'impostazioni', nome: 'Impostazioni e dati', dett: 'Salvataggio, Google Calendar, i tuoi file', href: '#/impostazioni', icona: 'impostazioni' },
];

const ROTTE = [
  [/^\/?$/, oggi, 'oggi'],
  [/^\/carriera(?:\/([\w-]+))?$/, carriera, 'carriera'],
  [/^\/corsi$/, corsi, 'corsi'],
  [/^\/corso\/([\w-]+)(?:\/([\w-]+))?$/, corso, 'corsi'],
  [/^\/decidi\/([\w-]+)$/, decidi, 'corsi'],
  [/^\/calendario(?:\/([\w-]+))?$/, calendario, 'calendario'],
  [/^\/archivio$/, archivio, 'archivio'],
  [/^\/prova\/([\w-]+)$/, prova, 'archivio'],
  [/^\/requisiti$/, requisiti, 'altro'],
  [/^\/riepilogo$/, riepilogo, 'altro'],
  [/^\/orario$/, orario, 'altro'],
  [/^\/impostazioni$/, impostazioni, 'altro'],
  [/^\/guida$/, guida, 'altro'],
];

const main = document.getElementById('vista');
let ultimaRotta = null;

function cornice() {
  const alto = SEZIONI.map(s => `<a href="${s.href}" data-sez="${s.id}">${esc(s.nome)}</a>`).join('') +
    `<button type="button" data-apri-altro aria-haspopup="true">${icona('altro')}<span>Altro</span></button>`;
  document.getElementById('nav-alto').innerHTML = alto;
  document.getElementById('nav-basso').innerHTML = SEZIONI.map(s => `<a href="${s.href}" data-sez="${s.id}">${icona(s.icona)}<span>${esc(s.nome)}</span></a>`).join('') +
    `<button type="button" data-apri-altro data-sez="altro">${icona('altro')}<span>Altro</span></button>`;
  document.addEventListener('click', e => {
    if (e.target.closest('[data-apri-altro]')) apriAltro();
  });
  aggiornaFascia();
}

function apriAltro() {
  const box = document.createElement('div');
  box.className = 'menu-altro';
  box.innerHTML = `<nav aria-label="Altre sezioni">${ALTRO.map(a => `<a href="${a.href}">${icona(a.icona)}<span>${esc(a.nome)}<small>${esc(a.dett)}</small></span></a>`).join('')}</nav>`;
  const chiudi = () => { box.remove(); document.removeEventListener('keydown', esci); };
  const esci = e => { if (e.key === 'Escape') chiudi(); };
  box.addEventListener('click', e => { if (e.target === box || e.target.closest('a')) chiudi(); });
  document.addEventListener('keydown', esci);
  document.body.append(box);
  box.querySelector('a').focus();
}

function aggiornaFascia() {
  const f = document.getElementById('fascia');
  if (dati.inProva()) {
    const o = dati.oggiProva();
    f.innerHTML = `<div class="fascia-prova"><b>Dati di prova${{ vuoto: ' · archivio vuoto', locale: ' · cartella locale' }[dati.varianteProva()] || ''}</b> · solo per lo sviluppo, le modifiche restano su questo dispositivo${o ? ` · giorno simulato: ${esc(o.split('-').reverse().join('/'))}` : ''} · <a href="#/impostazioni">impostazioni</a> · <a href="${esc(location.pathname)}#/">esci</a></div>`;
  } else f.innerHTML = '';
}

function aggiornaSalvataggio(s = sincro.statoAttuale()) {
  const el = document.getElementById('salvataggio');
  if (dati.inProva() || !s.configurata) { el.hidden = true; return; }
  el.hidden = false;
  const testi = { ok: 'Salvato', attesa: 'Da salvare…', 'in-corso': 'Salvataggio…', errore: 'Non salvato', offline: 'Offline: salvo dopo', ferma: 'Collegato' };
  el.dataset.fase = s.fase;
  el.textContent = testi[s.fase] || '';
  el.title = s.errore || '';
}

function mostra({ scorri = true } = {}) {
  const percorso = decodeURIComponent(location.hash.replace(/^#/, '')) || '/';
  for (const [re, vista, sez] of ROTTE) {
    const m = percorso.match(re);
    if (!m) continue;
    document.querySelectorAll('[data-sez]').forEach(a => a.setAttribute('aria-current', a.dataset.sez === sez ? 'page' : 'false'));
    const y = window.scrollY;
    // senza collegamento ai dati veri si vedono solo benvenuto, guida e impostazioni
    const libera = vista === guida || vista === impostazioni;
    const daMostrare = !dati.inProva() && !sincro.configurata() && !libera ? benvenuto : vista;
    try {
      daMostrare.vista(main, m.slice(1));
    } catch (e) {
      console.error(e);
      main.innerHTML = `<div class="riquadro ko"><p><b>Questa pagina non si è aperta.</b> ${esc(e.message)}</p><p><a href="#/">Torna a Oggi</a></p></div>`;
    }
    if (scorri && ultimaRotta !== percorso) { window.scrollTo(0, 0); main.focus({ preventScroll: true }); }
    else window.scrollTo(0, y);
    ultimaRotta = percorso;
    aggiornaFascia();
    return;
  }
  main.innerHTML = '<p class="vuoto">Pagina non trovata. <a href="#/">Torna a Oggi</a></p>';
}

// azioni comuni (pulsanti con data-azione in qualsiasi pagina)
document.addEventListener('click', e => {
  const b = e.target.closest('[data-azione]');
  if (!b || !main.contains(b)) return;
  e.preventDefault();
  gestisciAzione(b.dataset.azione, b.dataset);
});

async function avvio() {
  cornice();
  try {
    await dati.avvia();
  } catch (e) {
    console.error(e);
    main.innerHTML = `<div class="riquadro ko"><p><b>Non riesco a caricare i dati.</b> ${esc(e.message)}</p></div>`;
    return;
  }
  dati.ascolta(() => mostra({ scorri: false }));
  sincro.ascoltaStato(aggiornaSalvataggio);
  sincro.avviaSincronizzazione();
  aggiornaSalvataggio();
  window.addEventListener('hashchange', () => mostra());
  mostra();
  if ('serviceWorker' in navigator && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  console.info(`UniOne ${VERSIONE_APP}`);
}

avvio();
export { notifica };
