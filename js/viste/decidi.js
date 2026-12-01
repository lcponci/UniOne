// Hai ricevuto un voto: accettarlo o rifiutarlo? Numeri e ragionamento, poi decidi tu.

import { esc, num, dataMedia, numero, conferma } from '../ui.js';
import * as M from '../modello.js';
import * as dati from '../dati.js';
import { strumentoAccetta, effettoVoto } from './strumento-accetta.js';
import { registraDecisione } from '../azioni.js';

export function vista(main, [idProva]) {
  const p = dati.riga('prove', idProva);
  if (!p) { main.innerHTML = '<p class="vuoto">Prova non trovata.</p>'; return; }
  const ins = M.insegnamento(p.insegnamento);
  const v = Math.round(numero(p.voto));
  const C = M.carrieraAttuale();
  const regole = dati.json(ins?.regole) || dati.json(M.insegnamento(ins?.modulo_di)?.regole) || {};
  const conVoto = effettoVoto(p.insegnamento, Math.min(30, v), v > 30);
  const deciso = p.decisione;

  main.innerHTML = `
  <header class="titolo-pagina">
    <span class="briciole"><a href="#/corso/${esc(p.insegnamento)}">${esc(ins?.nome || '')}</a> › ${esc(p.nome)}</span>
    <div class="titolo-riga"><h1>Hai ricevuto ${v > 30 ? '30 e lode' : v}: accetti?</h1></div>
    <span class="sotto">${esc(p.nome)} del ${esc(dataMedia(p.data))}${p.note ? ' · ' + esc(p.note) : ''}</span>
  </header>

  ${deciso ? `<div class="riquadro ${deciso === 'accettato' ? 'ok' : ''}"><p>Hai già deciso: <b>${deciso === 'accettato' ? 'accettato' : 'rifiutato'}</b>. Puoi cambiare idea finché il voto non è verbalizzato.</p></div>` : ''}

  <section class="cifre">
    <div class="cifra"><b class="num">${num(C.mediaPonderata)}</b><span>media ponderata oggi</span></div>
    <div class="cifra"><b class="num">${num(conVoto.media)}</b><span>media finale stimata, se accetti</span></div>
    <div class="cifra"><b class="num">${conVoto.laurea != null ? num(conVoto.laurea, 0) : '—'}</b><span>voto di laurea stimato, se accetti</span></div>
  </section>
  ${conVoto.nota ? `<p class="piccolo grigio">${esc(conVoto.nota)}</p>` : ''}

  <section class="foglio">
    <h2>Conviene accettare?</h2>
    <div id="strumento" class="sezione"></div>
  </section>

  <section class="foglio non-stampare">
    <h2>La tua decisione</h2>
    ${regole.rifiuto?.consentito === false ? '<p>In questo corso il voto non si può rifiutare.</p>' : ''}
    <div class="azioni">
      <button class="btn verde" type="button" data-decidi="accettato">Accetto ${v > 30 ? '30 e lode' : v}</button>
      ${regole.rifiuto?.consentito === false ? '' : '<button class="btn secondario" type="button" data-decidi="rifiutato">Rifiuto</button>'}
    </div>
    <p class="piccolo grigio">La decisione si registra qui, nei tuoi dati. Ricordati di comunicarla anche dove serve (es. gestione carriera o email al docente), entro la scadenza.</p>
  </section>`;

  strumentoAccetta(main.querySelector('#strumento'), p.insegnamento, { votoRicevuto: v });
  main.querySelectorAll('[data-decidi]').forEach(b => b.addEventListener('click', async () => {
    const d = b.dataset.decidi;
    const ok = await conferma(d === 'accettato' ? `Accettare ${v}?` : `Rifiutare ${v}?`,
      d === 'accettato' ? `<p>Il voto entra nella tua carriera come «accettato, da verbalizzare». ${ins?.tipo === 'modulo' ? 'È un modulo: conterà quando completi l\'esame integrato.' : ''}</p>` : '<p>La prova resta nell\'archivio con la tua decisione. L\'esame torna «da sostenere».</p>',
      { si: d === 'accettato' ? 'Accetto' : 'Rifiuto' });
    if (!ok) return;
    registraDecisione(p.id, d);
    location.hash = `#/corso/${p.insegnamento}/storico`;
  }));
}
