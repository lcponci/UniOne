// Elenco dei corsi, per anno, a schede (come la vecchia dashboard).

import { esc, voto, dataBreve, quando, etichetta } from '../ui.js';
import * as M from '../modello.js';

export function vista(main) {
  const C = M.carrieraAttuale();
  const perAnno = {};
  for (const e of C.esami) (perAnno[e.anno] ||= []).push(e);
  main.innerHTML = `
  <header class="titolo-pagina"><span class="occhiello">Schede, regole d'esame, strategie</span><h1>Corsi</h1></header>
  ${Object.keys(perAnno).sort().map(a => {
    const lista = perAnno[a];
    const fatti = lista.filter(e => e.stato === 'superato');
    return `<section class="foglio">
      <div class="testa"><h2>${a}° anno</h2><span class="occhiello">${fatti.length} su ${lista.length} superati · ${fatti.reduce((s, e) => s + e.cfu, 0)} / ${lista.reduce((s, e) => s + e.cfu, 0)} CFU</span></div>
      <div class="schede-corsi">${lista.map(schedaCorso).join('')}</div>
    </section>`;
  }).join('')}`;
}

// Scheda di un corso: distintivo, docente, stato, prossima prova. Usata anche nella pagina Oggi.
export function schedaCorso(e) {
  const ins = e.riga;
  const prossimo = [e.id, ...e.moduli.map(m => m.id)].map(id => M.appelliRimasti(id)[0]).filter(Boolean).sort((a, b) => (a.data < b.data ? -1 : 1))[0];
  const daDecidere = M.votiDaDecidere().some(p => p.insegnamento === e.id || e.moduli.some(m => m.id === p.insegnamento));
  const superato = e.stato === 'superato';
  let riga, pila = false;
  if (superato) riga = `<span class="occhiello">${e.conVoto ? 'Voto' : 'Idoneità'}</span>${e.conVoto ? `<span class="voto num">${esc(voto(e.voto, e.lode))}</span>` : etichetta('superata', 'ok')}`;
  else if (daDecidere) riga = `<span class="occhiello">Voto ricevuto</span>${etichetta('da decidere', 'att')}`;
  else if (prossimo) pila = true, riga = `<span class="occhiello">Prossima prova</span><span><b>${esc(dataBreve(prossimo.data))}</b> · ${esc(prossimo.nome)} <span class="grigio">${esc(quando(prossimo.data))}</span></span>`;
  else riga = `<span class="occhiello">Prossima prova</span><span class="grigio">nessuna data</span>`;
  return `<a class="corso ${superato ? 'fatto' : ''}" href="#/corso/${esc(e.id)}">
    <div class="capo"><span class="distintivo">${esc(e.sigla)}</span>
      <div><h3>${esc(e.nome)}</h3><span class="meta">${[ins.docenti, `${e.cfu} CFU`, e.semestre === 'annuale' ? 'annuale' : e.semestre ? `${e.semestre}° sem.` : ''].filter(Boolean).map(esc).join(' · ')}</span></div></div>
    ${e.moduli.length ? `<span class="meta">Moduli: ${e.moduli.map(m => `${esc(m.nome)}${m.superato ? ' ✓' : ''}`).join(' · ')}</span>` : ''}
    ${e.stato === 'in_corso' ? `<span>${etichetta('in corso: un modulo superato', 'blu')}</span>` : ''}
    <div class="riga ${pila ? 'pila' : ''}">${riga}</div>
  </a>`;
}
