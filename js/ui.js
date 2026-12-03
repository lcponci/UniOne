// Funzioni comuni dell'interfaccia: testo sicuro, date e numeri in italiano, icone, notifiche.

import { numero, testoNumero, si } from './csv.js';

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export { numero, si };

// ---------------------------------------------------------------- numeri e voti

export const num = (n, cifre = 2) => (n == null || !Number.isFinite(n) ? '—' : testoNumero(n, cifre));
export const num1 = n => num(n, 1);
export function voto(v, lode) {
  if (v == null || v === '') return '—';
  return lode ? `${v} e lode` : String(v);
}
export const votoBreve = (v, lode) => (v == null ? '—' : lode ? `${v}L` : String(v));
export const percento = (p, cifre = 0) => (p == null ? '—' : `${testoNumero(p * 100, cifre)}%`);
export function plurale(n, uno, molti) { return `${n} ${n === 1 ? uno : molti}`; }

// ---------------------------------------------------------------- date

export const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
export const GIORNI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
export const dataDa = s => { const [a, m, g] = String(s).split('-').map(Number); return new Date(a, m - 1, g); };
export const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const piuGiorni = (s, n) => { const d = dataDa(s); d.setDate(d.getDate() + n); return iso(d); };

// "Oggi": si può simulare un altro giorno (solo con i dati di prova) per provare avvisi e scadenze.
let oggiSimulato = null;
export function simulaOggi(s) { oggiSimulato = s || null; }
export function oggi() {
  if (oggiSimulato) return oggiSimulato;
  return iso(new Date());
}
export const giorniDa = s => Math.round((dataDa(s) - dataDa(oggi())) / 86400000);
export function dataLunga(s) { if (!s) return '—'; const d = dataDa(s); return `${GIORNI[d.getDay()]} ${d.getDate()} ${MESI[d.getMonth()]} ${d.getFullYear()}`; }
export function dataMedia(s) { if (!s) return '—'; const d = dataDa(s); return `${d.getDate()} ${MESI[d.getMonth()]} ${d.getFullYear()}`; }
export function dataBreve(s) { if (!s) return '—'; const d = dataDa(s); return `${GIORNI[d.getDay()].slice(0, 3)} ${d.getDate()} ${MESI[d.getMonth()].slice(0, 3)}`; }
export function dataNumeri(s) { if (!s) return '—'; const d = dataDa(s); return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`; }
export function quando(s) {
  const n = giorniDa(s);
  if (n === 0) return 'oggi';
  if (n === 1) return 'domani';
  if (n === -1) return 'ieri';
  if (n > 1) return `tra ${n} giorni`;
  return `${-n} giorni fa`;
}
export function orario(a) {
  if (!a.ora_inizio) return '';
  return a.ora_fine ? `${a.ora_inizio}–${a.ora_fine}` : `ore ${a.ora_inizio}`;
}
// dove si svolge una prova: aula ed edificio (es. «Aula S12, S. Marta (sottosuolo)»)
export const luogo = a => [a.aula, a.sede].filter(Boolean).join(', ');
// anno accademico di una data (da settembre)
export function annoAccademico(s) { const d = dataDa(s); const a = d.getMonth() >= 8 ? d.getFullYear() : d.getFullYear() - 1; return `${a}/${String((a + 1) % 100).padStart(2, '0')}`; }

// ---------------------------------------------------------------- icone (tratto sottile)

const PERCORSI = {
  oggi: '<path d="M4 5h16v15H4z"/><path d="M4 9h16M8 3v4M16 3v4"/><path d="M9 14l2 2 4-4"/>',
  carriera: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  corsi: '<path d="M4 4h6a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4z"/><path d="M20 4h-6a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h7z"/>',
  calendario: '<rect x="3" y="5" width="18" height="16" rx="1"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  archivio: '<path d="M3 5h18v4H3zM5 9v11h14V9M10 13h4"/>',
  altro: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
  requisiti: '<path d="M9 11l3 3 8-8"/><path d="M20 12v7a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h11"/>',
  stampa: '<path d="M6 9V3h12v6M6 18H4v-7h16v7h-2"/><path d="M6 14h12v7H6z"/>',
  orario: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  impostazioni: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  laurea: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5M22 9v6"/>',
  simula: '<path d="M4 20l5-6 4 3 7-9"/><path d="M15 8h5v5"/>',
  dati: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
  esporta: '<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>',
  freccia: '<path d="M9 6l6 6-6 6"/>',
};
export const icona = (nome, classe = 'icona') => `<svg class="${classe}" viewBox="0 0 24 24" aria-hidden="true">${PERCORSI[nome] || ''}</svg>`;

// ---------------------------------------------------------------- notifiche

export function notifica(testo, { annulla, durata = 4500 } = {}) {
  let box = document.querySelector('.notifiche');
  if (!box) { box = document.createElement('div'); box.className = 'notifiche'; box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'polite'); document.body.append(box); }
  const n = document.createElement('div');
  n.className = 'notifica';
  n.innerHTML = `<span>${esc(testo)}</span>`;
  if (annulla) {
    const b = document.createElement('button');
    b.textContent = 'Annulla';
    b.onclick = () => { annulla(); n.remove(); };
    n.append(b);
  }
  box.append(n);
  setTimeout(() => n.remove(), durata);
}

// Finestra di conferma (testo + bottoni). Restituisce una Promise con true/false.
export function conferma(titolo, testoHtml, { si = 'Conferma', no = 'Annulla', pericolo = false } = {}) {
  return new Promise(risolvi => {
    const d = document.createElement('dialog');
    d.innerHTML = `<form method="dialog" class="dentro"><h2>${esc(titolo)}</h2><div>${testoHtml}</div>
      <div class="azioni"><button class="btn ${pericolo ? 'rosso' : ''}" value="si">${esc(si)}</button><button class="btn secondario" value="no">${esc(no)}</button></div></form>`;
    document.body.append(d);
    d.addEventListener('close', () => { risolvi(d.returnValue === 'si'); d.remove(); });
    d.showModal();
  });
}

// Finestra con contenuto libero; restituisce l'elemento <dialog> (da chiudere con .close()).
export function finestra(html) {
  const d = document.createElement('dialog');
  d.innerHTML = `<div class="dentro">${html}</div>`;
  document.body.append(d);
  d.addEventListener('close', () => d.remove());
  d.addEventListener('click', e => { if (e.target === d) d.close(); });
  d.showModal();
  return d;
}

// Etichetta di stato con testo (mai solo colore)
export const etichetta = (testo, tipo = '') => `<span class="et ${tipo}">${esc(testo)}</span>`;

// Elenco dei passaggi di un calcolo: [{etichetta, espressione, valore, spiegazione, finale}]
export function passaggi(lista, formatta = v => num(v)) {
  return `<ol class="passaggi">${lista.map(p => `<li class="${p.finale ? 'finale' : ''}">
    <span>${esc(p.etichetta || p.var)}</span>
    <span class="formula">${p.espressione ? `<code>${esc(p.var ? p.var + ' = ' : '')}${esc(p.espressione)}</code> ` : ''}${p.spiegazione ? esc(p.spiegazione) : ''}${p.errore ? ` <b style="color:var(--rosso)">${esc(p.errore)}</b>` : ''}</span>
    <span class="valore">${formatta(p.valore, p)}</span></li>`).join('')}</ol>`;
}

// Messaggio per il primo avvio con i dati veri: manca ancora il piano di studi.
export function primoAvvio() {
  return `<div class="riquadro"><p><b>Non c'è ancora il piano di studi.</b> È il primo passo: da lì UniOne ricava esami, CFU, medie e requisiti.</p>
  <p>Metti il piano di studi o il libretto di Gestione carriera (PDF, screenshot o testo copiato) nella cartella «UniOne input» su OneDrive e scrivi <b>/aggiorna input</b> a Claude Code, oppure scrivi <b>/aggiorna</b> e incolla l'elenco degli esami. Claude ti mostra cosa ha capito e salva solo dopo la tua conferma.</p>
  <p class="piccolo grigio">Tutti i modi per far entrare i dati sono nella <a href="#/guida">Guida</a>.</p></div>`;
}

// Pulsanti «Copia»: ogni elemento con data-copia="testo" copia quel testo negli appunti.
export function attivaCopia(radice) {
  radice.querySelectorAll('[data-copia]').forEach(b => b.addEventListener('click', e => {
    e.preventDefault(); e.stopPropagation();
    const t = b.dataset.copia;
    const fatto = () => { notifica(`Copiato: ${t}`); b.classList.add('copiato'); setTimeout(() => b.classList.remove('copiato'), 1200); };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(t).then(fatto, () => copiaVecchioModo(t) ? fatto() : notifica('Non riesco a copiare: selezionalo a mano.'));
    else if (copiaVecchioModo(t)) fatto(); else notifica('Non riesco a copiare: selezionalo a mano.');
  }));
}
function copiaVecchioModo(t) {
  const a = document.createElement('textarea'); a.value = t; a.setAttribute('readonly', ''); a.style.position = 'fixed'; a.style.opacity = '0';
  document.body.append(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { /* */ } a.remove(); return ok;
}
