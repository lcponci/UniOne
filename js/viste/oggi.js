// Pagina "Oggi": numeri principali, cose da fare, prossimi appuntamenti.

import { esc, num, dataLunga, dataBreve, quando, orario, etichetta, oggi, si, primoAvvio } from '../ui.js';
import * as M from '../modello.js';

export function vista(main) {
  const C = M.carrieraAttuale();
  const p = M.percorso();
  const avvisi = M.avvisi();
  const prossimi = M.prossimi(21);
  const esamiTot = C.esami.length, esamiFatti = C.superati.length;

  main.innerHTML = `
  <header class="titolo-pagina">
    <span class="occhiello">${esc([p?.nome || 'Il mio percorso', p?.ateneo].filter(Boolean).join(' · '))}</span>
    <h1>${esc(dataLunga(oggi()).replace(/^\w/, c => c.toUpperCase()))}</h1>
  </header>

  ${esamiTot ? '' : primoAvvio()}
  <section class="cifre" aria-label="La carriera in breve">
    <div class="cifra"><b class="num">${C.cfuAcquisiti}<small> / ${C.totCfu}</small></b><span>CFU acquisiti${C.cfuDaVerbalizzare ? ` (${C.cfuDaVerbalizzare} da verbalizzare)` : ''}</span></div>
    <div class="cifra"><b class="num">${num(C.mediaPonderata)}</b><span>media ponderata</span></div>
    <div class="cifra"><b class="num">${num(C.mediaAritmetica)}</b><span>media aritmetica</span></div>
    <div class="cifra"><b class="num">${esamiFatti}<small> / ${esamiTot}</small></b><span>esami superati</span></div>
  </section>

  <section class="foglio" aria-labelledby="h-fare">
    <h2 id="h-fare">Da fare <span class="occhiello">${avvisi.length ? avvisi.length + (avvisi.length === 1 ? ' voce' : ' voci') : ''}</span></h2>
    ${avvisi.length ? `<ul class="elenco-avvisi">${avvisi.map(a => `
      <li class="avviso ${a.livello}">
        <span class="segno" aria-hidden="true">${esc(a.segno)}</span>
        <div><b>${esc(a.titolo)}</b><div class="dett">${esc(a.dett)}</div></div>
        <div class="azioni">${a.azioni.map(x => x.href ? `<a class="btn piccolo" href="${x.href}">${esc(x.testo)}</a>` : `<button class="btn piccolo ${x.azione === 'iscritto' || x.azione === 'scadenza' ? 'verde' : ''}" data-azione="${x.azione}" data-id="${esc(x.id)}" type="button">${esc(x.testo)}</button>`).join('')}</div>
      </li>`).join('')}</ul>` : '<p class="vuoto">Niente di urgente. Buono studio.</p>'}
  </section>

  <div class="griglia-2">
    <section class="foglio" aria-labelledby="h-prossimi">
      <h2 id="h-prossimi">Prossime tre settimane</h2>
      ${prossimi.length ? `<div class="agenda">${prossimi.map(a => `
        <div class="voce-agenda">
          <span></span>
          <div class="data"><b>${esc(a.data.slice(8).replace(/^0/, ''))}</b><small>${esc(dataBreve(a.data).split(' ').slice(0, 1).join('') + ' ' + dataBreve(a.data).split(' ')[2])}</small></div>
          <div class="info">
            <span class="t"><span class="sigla">${esc(M.siglaIns(a.insegnamento))}</span> ${esc(a.nome)}</span>
            <span class="m">${esc([quando(a.data), orario(a), a.aula].filter(Boolean).join(' · '))}</span>
            <span class="azioni">${a.iscrizione ? etichetta(a.iscrizione.testo, a.iscrizione.tipo) : ''}${si(a.scelto) ? etichetta('Scelto', 'blu') : ''}</span>
          </div>
        </div>`).join('')}</div>` : '<p class="vuoto">Nessuna prova o tutorato nelle prossime tre settimane.</p>'}
      <p><a href="#/calendario">Apri il calendario completo →</a></p>
    </section>

    <section class="foglio" aria-labelledby="h-corso">
      <h2 id="h-corso">In corso</h2>
      ${inCorso(C)}
      <p><a href="#/carriera">Vai alla carriera →</a></p>
    </section>
  </div>`;
}

function inCorso(C) {
  const anni = C.esami.filter(e => e.stato !== 'superato').map(e => e.anno);
  if (!C.esami.length) return '<p class="vuoto">Il piano di studi è ancora vuoto.</p>';
  if (!anni.length) return '<p class="vuoto">Tutti gli esami del piano risultano superati.</p>';
  const anno = Math.min(...anni);
  const lista = C.esami.filter(e => e.anno === anno);
  const prove = M.votiDaDecidere();
  return `<p class="grigio piccolo sans">${anno}° anno · ${lista.filter(e => e.stato === 'superato').length} esami su ${lista.length} superati</p>
  <table><tbody>${lista.map(e => {
    const prossimo = M.appelliRimasti(e.id)[0] || e.moduli.map(m => M.appelliRimasti(m.id)[0]).filter(Boolean)[0];
    const stato = e.stato === 'superato' ? etichetta(e.voto != null ? `${e.voto}${e.lode ? ' e lode' : ''}` : 'idoneo', 'ok')
      : prove.some(p => p.insegnamento === e.id) ? etichetta('voto da decidere', 'att')
      : e.stato === 'in_corso' ? etichetta('in corso', 'blu')
      : prossimo ? `<span class="grigio piccolo sans">prossimo: ${esc(dataBreve(prossimo.data))}</span>` : '';
    return `<tr class="cliccabile" onclick="location.hash='#/corso/${esc(e.id)}'"><td><a href="#/corso/${esc(e.id)}">${esc(e.nome)}</a></td><td class="dx num">${e.cfu} CFU</td><td class="dx">${stato}</td></tr>`;
  }).join('')}</tbody></table>`;
}
