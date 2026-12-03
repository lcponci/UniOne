// Tessera studente: matricola, email, codice fiscale (con «Copia») e link ai siti più usati.
// I dati stanno nella tabella studente.csv del repository privato.

import { esc, attivaCopia, finestra, notifica } from '../ui.js';
import * as dati from '../dati.js';
import * as M from '../modello.js';
import { numero } from '../csv.js';

const righe = () => [...dati.tabella('studente')].sort((a, b) => (numero(a.ordine) ?? 99) - (numero(b.ordine) ?? 99));

export function tessera() {
  const R = righe();
  const nome = R.find(r => r.id === 'nome');
  const campi = R.filter(r => r.tipo !== 'link' && r.id !== 'nome');
  const link = R.filter(r => r.tipo === 'link');
  const p = M.percorso();
  return `<section class="tessera-studente" aria-label="Tessera studente">
    <div class="ts-testa"><span class="ts-ateneo">${esc(p?.ateneo || 'Università')}</span><span class="ts-tipo">Tessera studente</span></div>
    <div class="ts-corpo">
      <div class="ts-nome">${esc(nome?.valore || 'Studente')}</div>
      <div class="ts-corso">${esc(p?.nome || '')}</div>
      ${campi.length ? `<dl class="ts-campi">${campi.map(r => `<div class="ts-campo"><dt>${esc(r.etichetta)}</dt>
        <dd><span class="ts-valore">${esc(r.valore)}</span><button class="ts-copia" type="button" data-copia="${esc(r.valore)}" aria-label="Copia ${esc(r.etichetta)}" title="Copia">Copia</button></dd></div>`).join('')}</dl>`
      : '<p class="ts-vuota">Aggiungi matricola, email e codice fiscale: li copi con un tocco.</p>'}
    </div>
    <div class="ts-piede">
      ${link.map(r => `<a href="${esc(r.valore)}" target="_blank" rel="noopener">${esc(r.etichetta)}</a>`).join('')}
      <button type="button" class="ts-modifica" data-modifica-tessera>Modifica</button>
    </div>
  </section>`;
}

export function attivaTessera(radice) {
  const t = radice.querySelector('.tessera-studente');
  if (!t) return;
  attivaCopia(t);
  t.querySelector('[data-modifica-tessera]')?.addEventListener('click', modifica);
}

// Finestra per modificare i dati della tessera (salvati in studente.csv).
const BASE = [
  { id: 'nome', etichetta: 'Nome e cognome', tipo: 'dato', ordine: '1' },
  { id: 'matricola', etichetta: 'Matricola', tipo: 'dato', ordine: '2' },
  { id: 'email', etichetta: 'Email istituzionale', tipo: 'dato', ordine: '3' },
  { id: 'codice_fiscale', etichetta: 'Codice fiscale', tipo: 'dato', ordine: '4' },
];
function modifica() {
  const R = righe();
  const elenco = [...BASE.filter(b => !R.some(r => r.id === b.id)).map(b => ({ ...b, valore: '', nuovo: true })), ...R].sort((a, b) => (numero(a.ordine) ?? 99) - (numero(b.ordine) ?? 99));
  const riga = (r, i) => `<div class="campi" data-riga="${i}" data-id="${esc(r.id || '')}" data-ordine="${esc(r.ordine || '')}">
    <label class="campo" style="flex:1 1 140px">Nome<input type="text" name="etichetta" value="${esc(r.etichetta || '')}"></label>
    <label class="campo" style="flex:2 1 200px">${r.tipo === 'link' ? 'Indirizzo del sito' : 'Valore'}<input type="${r.tipo === 'link' ? 'url' : 'text'}" name="valore" value="${esc(r.valore || '')}"></label>
    <label class="campo">Tipo<select name="tipo"><option value="dato" ${r.tipo !== 'link' ? 'selected' : ''}>dato da copiare</option><option value="link" ${r.tipo === 'link' ? 'selected' : ''}>link</option></select></label>
  </div>`;
  const d = finestra(`<h2>Tessera studente</h2>
    <p class="piccolo grigio" style="margin:0">Lascia vuoto il valore per togliere una voce. I dati restano nel tuo repository privato.</p>
    <form id="f-tessera" class="sezione" style="gap:10px">${elenco.map(riga).join('')}</form>
    <div class="azioni"><button class="link" type="button" data-agg>+ aggiungi una voce</button></div>
    <div class="azioni"><button class="btn" type="button" data-salva>Salva</button><button class="btn secondario" type="button" data-chiudi>Annulla</button></div>`);
  const form = d.querySelector('#f-tessera');
  d.querySelector('[data-agg]').onclick = () => form.insertAdjacentHTML('beforeend', riga({ tipo: 'link', ordine: '20' }, form.children.length));
  d.querySelector('[data-chiudi]').onclick = () => d.close();
  d.querySelector('[data-salva]').onclick = () => {
    const ops = [];
    const usati = new Set();
    for (const r of form.querySelectorAll('[data-riga]')) {
      const v = n => r.querySelector(`[name="${n}"]`).value.trim();
      let id = r.dataset.id;
      const esiste = id && dati.riga('studente', id);
      if (!v('valore')) { if (esiste) ops.push({ t: 'elimina', tabella: 'studente', id }); continue; }
      if (!id) id = (v('tipo') === 'link' ? 'link-' : '') + (v('etichetta') || 'voce').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      while (usati.has(id)) id += '-2';
      usati.add(id);
      const valori = { etichetta: v('etichetta') || id, valore: v('valore'), tipo: v('tipo'), ordine: r.dataset.ordine || '20' };
      if (!esiste || Object.keys(valori).some(k => (esiste[k] || '') !== valori[k])) ops.push({ t: 'riga', tabella: 'studente', id, valori });
    }
    d.close();
    if (ops.length) { dati.modifica(ops, 'Tessera studente aggiornata'); notifica('Tessera aggiornata.'); }
  };
}
