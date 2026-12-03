// Pagina "Oggi": il cruscotto. Percorso per anno, tessera studente, cose da fare, prossimi 30 giorni,
// corsi dell'anno, requisiti e scadenze (senza quelli ignorati). Niente medie: stanno in Carriera.

import { esc, dataLunga, dataBreve, quando, orario, luogo, etichetta, oggi, si, primoAvvio, giorniDa } from '../ui.js';
import * as M from '../modello.js';
import * as dati from '../dati.js';
import { schedaCorso } from './corsi.js';
import { tessera, attivaTessera } from './tessera.js';

const GIORNI_AGENDA = 30;

export function vista(main) {
  const C = M.carrieraAttuale();
  const p = M.percorso();
  const avvisi = M.avvisi();
  const prossimi = M.prossimi(GIORNI_AGENDA);

  main.innerHTML = `
  <header class="titolo-pagina">
    <span class="occhiello">${esc([p?.nome || 'Il mio percorso', p?.ateneo].filter(Boolean).join(' · '))}</span>
    <h1>${esc(dataLunga(oggi()).replace(/^\w/, c => c.toUpperCase()))}</h1>
  </header>
  ${C.esami.length ? '' : primoAvvio()}

  <div class="cruscotto">
    <section class="foglio c-8" aria-labelledby="h-percorso">${percorsoPerAnno(C)}</section>
    <div class="c-4">${tessera()}</div>

    <section class="foglio c-7" aria-labelledby="h-fare">
      <div class="testa"><h2 id="h-fare">Da fare adesso</h2><span class="occhiello">${avvisi.length ? avvisi.length + (avvisi.length === 1 ? ' voce' : ' voci') : ''}</span></div>
      ${avvisi.length ? `<ul class="elenco-avvisi">${avvisi.map(a => `
        <li class="avviso ${a.livello}">
          <span class="segno" aria-hidden="true">${esc(a.segno)}</span>
          <div><b>${esc(a.titolo)}</b><div class="dett">${esc(a.dett)}</div></div>
          <div class="azioni">${a.azioni.map(x => x.href ? `<a class="btn piccolo" href="${x.href}">${esc(x.testo)}</a>` : `<button class="btn piccolo ${x.azione === 'iscritto' || x.azione === 'scadenza' ? 'verde' : ''}" data-azione="${x.azione}" data-id="${esc(x.id)}" type="button">${esc(x.testo)}</button>`).join('')}</div>
        </li>`).join('')}</ul>` : '<p class="vuoto">Niente di urgente. Buono studio.</p>'}
    </section>

    <section class="foglio c-5" aria-labelledby="h-prossimi">
      <div class="testa"><h2 id="h-prossimi">Prossimi ${GIORNI_AGENDA} giorni</h2><a href="#/calendario">Calendario →</a></div>
      ${prossimi.length ? `<div class="agenda">${prossimi.map(a => `
        <div class="voce-agenda">
          <span></span>
          <div class="data"><b>${esc(a.data.slice(8).replace(/^0/, ''))}</b><small>${esc(dataBreve(a.data).split(' ')[0] + ' ' + dataBreve(a.data).split(' ')[2])}</small></div>
          <div class="info">
            <span class="t"><span class="sigla">${esc(M.siglaIns(a.insegnamento))}</span> ${esc(a.nome)}</span>
            <span class="m">${esc([quando(a.data), orario(a), luogo(a)].filter(Boolean).join(' · '))}</span>
            <span class="azioni">${a.iscrizione ? etichetta(a.iscrizione.testo, a.iscrizione.tipo) : ''}${si(a.scelto) ? etichetta('scelto', 'blu') : ''}</span>
          </div>
        </div>`).join('')}</div>` : `<p class="vuoto">Nessuna prova o tutorato nei prossimi ${GIORNI_AGENDA} giorni.</p>`}
    </section>

    ${corsiDellAnno(C)}

    <section class="foglio c-6" aria-labelledby="h-req">
      <div class="testa"><h2 id="h-req">Requisiti</h2><a href="#/requisiti">Dettagli →</a></div>
      ${requisiti()}
    </section>
    <section class="foglio c-6" aria-labelledby="h-scad">
      <div class="testa"><h2 id="h-scad">Scadenze</h2><a href="#/requisiti">Tutte →</a></div>
      ${scadenze()}
    </section>
  </div>`;
  attivaTessera(main);
}

// Il percorso diviso per anno del piano, con i CFU fatti nell'anno accademico in corso.
function percorsoPerAnno(C) {
  const anni = M.perAnno();
  const attuale = anni.find(a => a.esamiFatti < a.esamiTot)?.anno;
  const { aa, cfu } = M.cfuNellAnnoAccademico();
  return `<div class="testa"><h2 id="h-percorso">Il percorso</h2><a href="#/carriera">Carriera →</a></div>
    <div class="percorso-totale">
      <div><b class="num">${C.cfuAcquisiti}</b><span class="grigio"> / ${C.totCfu} CFU</span></div>
      <div><b class="num">${C.superati.length}</b><span class="grigio"> / ${C.esami.length} esami</span></div>
      <div class="piccolo grigio">Nell'anno accademico ${esc(aa)}: <b class="num">${cfu}</b> CFU${C.cfuDaVerbalizzare ? ` · ${C.cfuDaVerbalizzare} da verbalizzare` : ''}</div>
    </div>
    ${anni.length ? `<div class="anni">${anni.map(a => {
      const manca = a.cfuTot - a.cfuFatti;
      return `<div class="anno-riga ${a.anno === attuale ? 'attuale' : ''}">
        <span class="anno-nome">${a.anno}° anno${a.anno === attuale ? '<small>in corso</small>' : ''}</span>
        <div class="barra-anno" role="img" aria-label="${a.cfuFatti} CFU su ${a.cfuTot}"><i style="width:${a.cfuTot ? (a.cfuFatti / a.cfuTot) * 100 : 0}%"></i>${a.moduliFatti ? `<i class="moduli" style="width:${(a.moduliFatti / a.cfuTot) * 100}%" title="moduli già superati"></i>` : ''}</div>
        <span class="num anno-cfu"><b>${a.cfuFatti}</b>/${a.cfuTot} CFU</span>
        <span class="num anno-esami"><b>${a.esamiFatti}</b>/${a.esamiTot} esami</span>
        <span class="anno-manca">${manca ? `mancano <b class="num">${manca}</b> CFU${a.moduliFatti ? ` <small class="grigio">(${a.moduliFatti} già in moduli)</small>` : ''}` : etichetta('completo', 'ok')}</span>
      </div>`;
    }).join('')}</div>` : '<p class="vuoto">Il piano di studi è ancora vuoto.</p>'}`;
}

function corsiDellAnno(C) {
  if (!C.esami.length) return '';
  const anni = C.esami.filter(e => e.stato !== 'superato').map(e => e.anno);
  const anno = anni.length ? Math.min(...anni) : Math.max(...C.esami.map(e => e.anno));
  const lista = C.esami.filter(e => e.anno === anno);
  return `<section class="foglio" aria-labelledby="h-corsi">
    <div class="testa"><h2 id="h-corsi">I corsi del ${anno}° anno</h2><span class="occhiello">${lista.filter(e => e.stato === 'superato').length} su ${lista.length} superati</span><a href="#/corsi">Tutti i corsi →</a></div>
    <div class="schede-corsi">${lista.map(schedaCorso).join('')}</div>
  </section>`;
}

const LIV = { ok: ['ok', 'ok'], possibile: ['raggiungibile', 'att'], rischio: ['a rischio', 'ko'], mancato: ['non raggiunto', 'ko'] };

function requisiti() {
  const R = M.statoRequisiti().filter(q => q.tipo !== 'propedeuticita' && !q.passato && !q.ignorato).sort((a, b) => (a.entro < b.entro ? -1 : 1)).slice(0, 4);
  if (!R.length) return '<p class="vuoto">Nessun requisito da tenere d\'occhio.</p>';
  return `<div class="righe">${R.map(q => `<a href="#/requisiti"><span class="cresci">${esc(q.r.titolo)} <span class="grigio piccolo">· ${q.minimi} CFU entro ${esc(dataBreve(q.entro))}</span></span>
      <div class="barra-prob" role="img" aria-label="${q.ora} su ${q.minimi} CFU"><i style="width:${Math.min(100, (q.ora / (q.minimi || 1)) * 100)}%"></i></div>
      <span class="num piccolo">${q.ora}/${q.minimi}</span>${etichetta(...LIV[q.livello])}</a>`).join('')}</div>`;
}

function scadenze() {
  const t = oggi();
  const S = dati.tabella('scadenze').filter(s => !si(s.fatto) && !M.ignorato(s) && s.data >= t).sort((a, b) => (a.data < b.data ? -1 : 1)).slice(0, 4);
  if (!S.length) return '<p class="vuoto">Nessuna scadenza in arrivo.</p>';
  return `<div class="righe">${S.map(s => `<a href="#/requisiti"><span class="cresci">${esc(s.titolo)}</span><span class="piccolo grigio">${esc(dataBreve(s.data))}</span>${etichetta(quando(s.data), giorniDa(s.data) <= 14 ? 'att' : '')}</a>`).join('')}</div>`;
}

