// Requisiti (propedeuticità, CFU minimi per borsa e tasse, sbarramenti) e scadenze.

import { esc, dataMedia, quando, etichetta, si, numero, giorniDa } from '../ui.js';
import * as M from '../modello.js';
import * as dati from '../dati.js';

const LIVELLI = { ok: ['soddisfatto', 'ok'], possibile: ['raggiungibile con gli appelli scelti', 'att'], rischio: ['a rischio', 'ko'], mancato: ['non raggiunto', 'ko'], bloccato: ['mancano esami richiesti', 'att'] };

export function vista(main) {
  const R = M.statoRequisiti();
  const cfu = R.filter(q => q.tipo !== 'propedeuticita').sort((a, b) => (a.entro || '') < (b.entro || '') ? -1 : 1);
  const prop = R.filter(q => q.tipo === 'propedeuticita');
  const scad = [...dati.tabella('scadenze')].sort((a, b) => (a.data < b.data ? -1 : 1));
  const t = M.carrieraAttuale();

  main.innerHTML = `
  <header class="titolo-pagina"><span class="occhiello">Cosa serve per andare avanti</span><h1>Requisiti e scadenze</h1></header>

  <section class="foglio">
    <h2>CFU minimi e sbarramenti</h2>
    ${cfu.length ? cfu.map(q => {
      const [testo, tipo] = LIVELLI[q.livello];
      const perc = Math.min(100, (q.ora / (q.minimi || 1)) * 100), percPot = Math.min(100, ((q.ora + q.potenziali) / (q.minimi || 1)) * 100);
      return `<div class="sezione" style="gap:6px;padding:10px 0;border-bottom:1px solid var(--filetto)">
        <div class="azioni" style="justify-content:space-between"><b>${esc(q.r.titolo)}</b>${etichetta(testo, tipo)}</div>
        <span class="piccolo grigio sans">${esc(q.r.ambito || '')} · servono ${q.minimi} CFU entro il ${esc(dataMedia(q.entro))}${q.passato ? ' (scadenza passata)' : ' · ' + esc(quando(q.entro))}${q.integratiCompleti ? ' · gli esami integrati contano solo se completi' : ''}</span>
        <div class="barra-prob" role="img" aria-label="${q.ora} CFU su ${q.minimi}"><i style="width:${perc}%"></i></div>
        <span class="piccolo">${q.passato ? `Alla scadenza avevi ${q.ora} CFU validi.` : `Oggi hai <b>${q.ora}</b> CFU validi${q.integratiCompleti && t.cfuSospesi ? ` (esclusi ${t.cfuSospesi} CFU di moduli in sospeso)` : ''}${q.mancano > 0 ? `; ne mancano <b>${q.mancano}</b>.` : ': requisito già raggiunto.'}`}
        ${!q.passato && q.mancano > 0 && q.potenziali ? ` Con gli appelli che hai scelto o a cui sei iscritto prima della scadenza potresti aggiungerne ${q.potenziali} (arriveresti a ${q.ora + q.potenziali}${percPot >= 100 ? ', abbastanza' : ', non abbastanza'}).` : ''}
        ${!q.passato && q.mancano > 0 && !q.potenziali ? ' Tra gli appelli scelti o a cui sei iscritto non ce ne sono abbastanza prima della scadenza: per questo è segnato «a rischio». Diventa «raggiungibile» quando scegli in calendario appelli che bastano.' : ''}</span>
        ${q.r.note ? `<span class="piccolo grigio">${esc(q.r.note)}</span>` : ''}
      </div>`;
    }).join('') : '<p class="vuoto">Nessun requisito di CFU inserito. Quando esce il bando (borsa DSU, tasse), passalo a Claude con /aggiorna.</p>'}
  </section>

  <section class="foglio">
    <h2>Propedeuticità</h2>
    ${prop.length ? `<div class="tabella-scorre"><table><thead><tr><th>Per sostenere</th><th>Servono prima</th><th>Stato</th></tr></thead><tbody>
      ${prop.map(q => `<tr><td><a href="#/corso/${esc(q.r.insegnamento)}">${esc(M.nomeIns(q.r.insegnamento))}</a></td>
        <td>${q.richiesti.map(x => `${esc(M.nomeIns(x))}${q.mancano.includes(x) ? '' : ' ✓'}`).join(', ')}</td>
        <td>${q.sostenuto ? etichetta('esame già superato', 'ok') : !q.mancano.length ? etichetta('puoi sostenerlo', 'ok') : q.conflitto?.mancanoPrima.length ? etichetta(`hai scelto il ${q.conflitto.appello.data.split('-').reverse().join('/')} ma prima mancano ${q.conflitto.mancanoPrima.map(M.siglaIns).join(', ')}`, 'ko') : etichetta('non ancora: mancano esami', 'att')}</td></tr>`).join('')}
    </tbody></table></div>` : '<p class="vuoto">Nessuna propedeuticità inserita.</p>'}
  </section>

  <section class="foglio">
    <h2>Scadenze</h2>
    ${scad.length ? `<table><tbody>${scad.map(s => {
      const g = giorniDa(s.data);
      return `<tr class="${si(s.fatto) || g < -30 ? 'riga-tenue' : ''}"><td class="num">${esc(dataMedia(s.data))}</td><td>${esc(s.titolo)}${s.note ? `<div class="piccolo grigio">${esc(s.note)}</div>` : ''}</td>
        <td>${etichetta(s.categoria.replace('_', ' '))}</td>
        <td class="dx">${si(s.fatto) ? etichetta('fatto', 'ok') : g < 0 ? etichetta('scaduta', 'ko') : `${etichetta(quando(s.data), g <= (numero(s.avviso_giorni) ?? 14) ? 'att' : '')} <button class="btn piccolo verde" type="button" data-azione="scadenza" data-id="${esc(s.id)}">Fatto</button>`}</td></tr>`;
    }).join('')}</tbody></table>` : '<p class="vuoto">Nessuna scadenza inserita.</p>'}
  </section>`;
}
