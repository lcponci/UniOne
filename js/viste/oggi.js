// Pagina "Oggi": il cruscotto. Numeri principali, cose da fare, prossime prove, corsi dell'anno, requisiti, medie.

import { esc, num, dataLunga, dataBreve, dataMedia, quando, orario, etichetta, oggi, si, primoAvvio, votoBreve, giorniDa } from '../ui.js';
import * as M from '../modello.js';
import * as dati from '../dati.js';
import { andamento } from '../calcoli/carriera.js';
import { lineeTempo } from '../grafici.js';
import { schedaCorso } from './corsi.js';

export function vista(main) {
  const C = M.carrieraAttuale();
  const p = M.percorso();
  const avvisi = M.avvisi();
  const prossimi = M.prossimi(21);
  const prossimaProva = M.appelli({ conTutorati: false }).find(a => !a.passato && (si(a.iscritto) || si(a.scelto)))
    || M.appelli({ conTutorati: false }).find(a => !a.passato);
  const percCfu = C.totCfu ? Math.min(100, (C.cfuAcquisiti / C.totCfu) * 100) : 0;

  main.innerHTML = `
  <header class="titolo-pagina">
    <span class="occhiello">${esc([p?.nome || 'Il mio percorso', p?.ateneo].filter(Boolean).join(' · '))}</span>
    <h1>${esc(dataLunga(oggi()).replace(/^\w/, c => c.toUpperCase()))}</h1>
  </header>
  ${C.esami.length ? '' : primoAvvio()}

  <section class="cifre" aria-label="La carriera in breve">
    <a class="cifra" href="#/carriera" style="text-decoration:none;color:inherit"><span class="etichetta-cifra">CFU</span><b class="num">${C.cfuAcquisiti}<small> / ${C.totCfu}</small></b>
      <div class="barra-prob" role="img" aria-label="${num(percCfu, 0)}% dei CFU"><i style="width:${percCfu}%"></i></div>
      <span>${C.cfuDaVerbalizzare ? `${C.cfuDaVerbalizzare} da verbalizzare` : `${num(percCfu, 0)}% del percorso`}</span></a>
    <a class="cifra" href="#/carriera" style="text-decoration:none;color:inherit"><span class="etichetta-cifra">Media ponderata</span><b class="num">${num(C.mediaPonderata)}</b><span>pesata sui CFU</span></a>
    <a class="cifra" href="#/carriera" style="text-decoration:none;color:inherit"><span class="etichetta-cifra">Media aritmetica</span><b class="num">${num(C.mediaAritmetica)}</b><span>${C.nEsamiConVoto} esami con voto</span></a>
    <a class="cifra" href="#/corsi" style="text-decoration:none;color:inherit"><span class="etichetta-cifra">Esami</span><b class="num">${C.superati.length}<small> / ${C.esami.length}</small></b><span>superati${C.nLodi ? `, ${C.nLodi} con lode` : ''}</span></a>
    ${prossimaProva ? `<a class="cifra accento" href="#/corso/${esc(prossimaProva.insegnamento)}" style="text-decoration:none;color:inherit"><span class="etichetta-cifra">Prossima prova${si(prossimaProva.scelto) || si(prossimaProva.iscritto) ? ' scelta' : ''}</span><b class="num">${giorniDa(prossimaProva.data) === 0 ? 'oggi' : `${giorniDa(prossimaProva.data)}<small> giorni</small>`}</b><span>${esc(M.siglaIns(prossimaProva.insegnamento))} · ${esc(prossimaProva.nome)}, ${esc(dataBreve(prossimaProva.data))}</span></a>` : ''}
  </section>

  <div class="cruscotto">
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
      <div class="testa"><h2 id="h-prossimi">Prossime tre settimane</h2><a href="#/calendario">Calendario →</a></div>
      ${prossimi.length ? `<div class="agenda">${prossimi.map(a => `
        <div class="voce-agenda">
          <span></span>
          <div class="data"><b>${esc(a.data.slice(8).replace(/^0/, ''))}</b><small>${esc(dataBreve(a.data).split(' ')[0] + ' ' + dataBreve(a.data).split(' ')[2])}</small></div>
          <div class="info">
            <span class="t"><span class="sigla">${esc(M.siglaIns(a.insegnamento))}</span> ${esc(a.nome)}</span>
            <span class="m">${esc([quando(a.data), orario(a), a.aula].filter(Boolean).join(' · '))}</span>
            <span class="azioni">${a.iscrizione ? etichetta(a.iscrizione.testo, a.iscrizione.tipo) : ''}${si(a.scelto) ? etichetta('scelto', 'blu') : ''}</span>
          </div>
        </div>`).join('')}</div>` : '<p class="vuoto">Nessuna prova o tutorato nelle prossime tre settimane.</p>'}
    </section>

    ${corsiDellAnno(C)}

    <section class="foglio c-6" aria-labelledby="h-req">
      <div class="testa"><h2 id="h-req">Requisiti e scadenze</h2><a href="#/requisiti">Dettagli →</a></div>
      ${requisiti()}
    </section>

    <section class="foglio c-6" aria-labelledby="h-medie">
      <div class="testa"><h2 id="h-medie">Andamento delle medie</h2><a href="#/carriera">Carriera →</a></div>
      <div class="legenda"><span><i class="l-serie-1"></i>ponderata</span><span><i class="l-serie-2"></i>aritmetica</span></div>
      <div id="mini-grafico"></div>
    </section>
  </div>`;

  const pt = andamento(C).filter(x => x.mediaPonderata != null);
  const g = main.querySelector('#mini-grafico');
  if (pt.length) {
    lineeTempo(g, pt.map(x => ({ x: x.data, etichetta: `${dataMedia(x.data)} · ${x.esame.nome} (${x.esame.conVoto ? votoBreve(x.esame.voto, x.esame.lode) : 'idoneo'})`, valori: { p: x.mediaPonderata, a: x.mediaAritmetica } })),
      [{ chiave: 'p', nome: 'Ponderata', colore: 'var(--serie-1)' }, { chiave: 'a', nome: 'Aritmetica', colore: 'var(--serie-2)' }],
      { yMin: Math.max(18, Math.floor(Math.min(...pt.map(x => Math.min(x.mediaPonderata, x.mediaAritmetica))) - 1)), yMax: 30, altezza: 240, larghezza: Math.max(340, g.clientWidth || 520), descrizione: 'Andamento della media ponderata e aritmetica' });
  } else g.innerHTML = '<p class="vuoto">Il grafico compare dopo il primo esame con voto.</p>';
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

function requisiti() {
  const R = M.statoRequisiti().filter(q => q.tipo !== 'propedeuticita' && !q.passato).sort((a, b) => (a.entro < b.entro ? -1 : 1)).slice(0, 4);
  const t = oggi();
  const scad = dati.tabella('scadenze').filter(s => !si(s.fatto) && s.data >= t).sort((a, b) => (a.data < b.data ? -1 : 1)).slice(0, 3);
  const LIV = { ok: ['ok', 'ok'], possibile: ['raggiungibile', 'att'], rischio: ['a rischio', 'ko'], mancato: ['non raggiunto', 'ko'] };
  if (!R.length && !scad.length) return '<p class="vuoto">Nessun requisito o scadenza inserito.</p>';
  return `<div class="righe">
    ${R.map(q => `<a href="#/requisiti"><span class="cresci">${esc(q.r.titolo)} <span class="grigio piccolo">· ${q.minimi} CFU entro ${esc(dataBreve(q.entro))}</span></span>
      <div class="barra-prob" role="img" aria-label="${q.ora} su ${q.minimi} CFU"><i style="width:${Math.min(100, (q.ora / (q.minimi || 1)) * 100)}%"></i></div>
      <span class="num piccolo">${q.ora}/${q.minimi}</span>${etichetta(...LIV[q.livello])}</a>`).join('')}
    ${scad.map(s => `<a href="#/requisiti"><span class="cresci">${esc(s.titolo)}</span><span class="piccolo grigio">${esc(dataBreve(s.data))}</span>${etichetta(quando(s.data), giorniDa(s.data) <= 14 ? 'att' : '')}</a>`).join('')}
  </div>`;
}
