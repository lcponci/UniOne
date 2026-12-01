// Pagina di un corso: scheda, strategie, calcolatori, accettare un voto, appelli, storico.

import { esc, num, voto, votoBreve, dataMedia, dataBreve, orario, etichetta, passaggi, quando, si, numero } from '../ui.js';
import * as M from '../modello.js';
import * as dati from '../dati.js';
import { markdown, intestazione } from '../markdown.js';
import { eseguiPassi, calcola, riempi } from '../espressioni.js';
import { strategie } from './strategie.js';
import { strumentoAccetta } from './strumento-accetta.js';

export function vista(main, [id, parte = 'scheda']) {
  const ins = M.insegnamento(id);
  if (!ins) { main.innerHTML = `<p class="vuoto">Corso non trovato. <a href="#/corsi">Torna ai corsi</a></p>`; return; }
  const C = M.carrieraAttuale();
  const esame = C.esami.find(e => e.id === id) || C.esami.find(e => e.moduli.some(m => m.id === id));
  const modulo = esame?.moduli.find(m => m.id === id);
  const padre = ins.modulo_di ? M.insegnamento(ins.modulo_di) : null;
  const regole = dati.json(ins.regole) || {};
  const ids = [id, ...(esame?.id === id ? esame.moduli.map(m => m.id) : [])];

  const linguette = [
    ['scheda', 'Scheda'],
    ...(regole.prove?.some(p => p.tipi_domanda?.length) || ins.tipo === 'integrato' ? [] : []),
    ['strategie', 'Strategie'],
    ['calcolatori', 'Calcolatori'],
    ['accettare', 'Accettare un voto'],
    ['appelli', 'Appelli'],
    ['storico', 'Storico'],
  ];
  const stato = modulo ? (modulo.superato ? `Modulo superato: ${voto(modulo.voto, modulo.lode)}` : 'Modulo da sostenere')
    : esame?.stato === 'superato' ? (esame.conVoto ? `Superato con ${voto(esame.voto, esame.lode)}` : 'Idoneità ottenuta') : esame?.stato === 'in_corso' ? 'In corso' : 'Da sostenere';

  main.innerHTML = `
  <header class="titolo-pagina">
    <span class="briciole"><a href="#/corsi">Corsi</a>${padre ? ` › <a href="#/corso/${esc(padre.id)}">${esc(padre.nome)}</a>` : ''}</span>
    <div class="titolo-riga"><h1>${esc(ins.nome)}</h1>${esame?.stato === 'superato' && !modulo ? `<span class="voto num" style="font-size:2rem;color:var(--verde)">${esame.conVoto ? voto(esame.voto, esame.lode) : 'idoneo'}</span>` : ''}</div>
    <span class="sotto">${[`${num(numero(ins.cfu), 0)} CFU`, `${ins.anno}° anno`, ins.semestre === 'annuale' ? 'annuale' : `${ins.semestre}° semestre`, ins.docenti, ins.codice_ateneo ? `codice ${ins.codice_ateneo}` : ''].filter(Boolean).map(esc).join(' · ')}</span>
    <span>${etichetta(stato, esame?.stato === 'superato' || modulo?.superato ? 'ok' : esame?.stato === 'in_corso' ? 'blu' : '')}</span>
  </header>
  <nav class="linguette" aria-label="Parti del corso">${linguette.map(([p, n]) => `<a href="#/corso/${esc(id)}/${p}" aria-current="${p === parte}">${n}</a>`).join('')}</nav>
  <div id="parte" class="sezione"></div>`;

  const box = main.querySelector('#parte');
  ({ scheda, strategie: (b) => strategie(b, id, regole), calcolatori, accettare, appelli, storico }[parte] || scheda)(box, { id, ins, esame, modulo, regole, ids });
}

function scheda(box, { id, ins, esame, regole }) {
  const testo = dati.file(ins.scheda);
  const meta = testo ? intestazione(testo) : {};
  let integrato = '';
  if (esame?.id === id && esame.moduli.length) {
    const r = regole.integrato || {};
    integrato = `<section class="foglio"><h2>Moduli</h2>
      <table><thead><tr><th>Modulo</th><th class="dx">CFU</th><th class="dx">Voto</th><th>Data</th></tr></thead><tbody>
      ${esame.moduli.map(m => `<tr class="cliccabile" onclick="location.hash='#/corso/${esc(m.id)}'"><td><a href="#/corso/${esc(m.id)}">${esc(m.nome)}</a></td><td class="dx num">${m.cfu}</td><td class="dx num">${m.superato ? voto(m.voto, m.lode) : '—'}</td><td>${m.data ? esc(dataMedia(m.data)) : ''}</td></tr>`).join('')}
      </tbody></table>
      ${r.spiegazione ? `<p class="piccolo">${esc(r.spiegazione)}</p>` : ''}
      ${esame.calcoloIntegrato ? `<p class="piccolo">Calcolo: (${esame.calcoloIntegrato.passaggi.map(esc).join(' + ')}) ÷ ${esame.cfu} CFU = <b>${num(esame.calcoloIntegrato.media)}</b> → voto <b>${voto(esame.voto, esame.lode)}</b>. ${esame.statoLibretto === 'calcolato' ? 'Non ancora verbalizzato.' : ''}</p>` : ''}
    </section>`;
  }
  box.innerHTML = `${integrato}
  ${testo ? `<article class="foglio"><div class="testo-md">${markdown(testo)}</div>
    <p class="piccolo grigio">Fonte: ${esc(meta.fonte || '—')}${meta.aggiornata_il ? ` · aggiornata il ${esc(meta.aggiornata_il)}` : ''} · file <code>${esc(ins.scheda)}</code></p></article>`
    : `<div class="riquadro"><p>Non c'è ancora una scheda per questo corso. Passa a Claude le informazioni (programma, modalità d'esame, regole, materiali) con <b>/aggiorna</b>: le riordina in una scheda.</p></div>`}
  ${regole.prove?.length ? `<section class="foglio"><h2>Struttura delle prove</h2><table><thead><tr><th>Prova</th><th>Durata</th><th class="dx">Massimo</th><th class="dx">Soglia</th></tr></thead><tbody>
    ${regole.prove.map(p => `<tr><td>${esc(p.nome)}${p.note ? `<div class="piccolo grigio">${esc(p.note)}</div>` : ''}</td><td>${esc(p.durata || '')}</td><td class="dx num">${num(p.massimo)}</td><td class="dx num">${num(p.soglia)}</td></tr>`).join('')}
    </tbody></table>${regole.parziali?.regola ? `<p class="piccolo"><b>Parziali:</b> ${esc(regole.parziali.regola)}</p>` : ''}</section>` : ''}`;
}

function calcolatori(box, { regole }) {
  const lista = regole.calcolatori || [];
  if (!lista.length) { box.innerHTML = '<p class="vuoto">Nessun calcolatore per questo corso. Si aggiungono nelle regole del corso (file JSON), anche tramite Claude.</p>'; return; }
  box.innerHTML = lista.map((c, i) => `<section class="foglio" data-calc="${i}"><h2>${esc(c.titolo)}</h2>${c.descrizione ? `<p class="grigio">${esc(c.descrizione)}</p>` : ''}
    <form class="campi">${c.input.map(inp => `<label class="campo">${esc(inp.etichetta)}<input type="number" name="${esc(inp.var)}" min="${inp.min ?? ''}" max="${inp.max ?? ''}" step="${inp.passo ?? 1}" value="${inp.predefinito ?? ''}"></label>`).join('')}</form>
    <div data-esito></div></section>`).join('');
  lista.forEach((c, i) => {
    const sez = box.querySelector(`[data-calc="${i}"]`);
    const aggiorna = () => {
      const vars = {};
      for (const inp of c.input) vars[inp.var] = Number(sez.querySelector(`[name="${inp.var}"]`).value) || 0;
      const { valori, dettaglio } = eseguiPassi(c.passi, vars);
      let esito = null;
      for (const e of c.esiti || []) { try { if (calcola(e.se, valori)) { esito = e; break; } } catch { /* */ } }
      sez.querySelector('[data-esito]').innerHTML = (esito ? `<div class="esito-calcolo ${esito.tipo === 'ok' ? 'ok' : esito.tipo === 'ko' ? 'ko' : ''}">${esc(riempi(esito.testo, valori, v => num(v)))}</div>` : '') + passaggi(dettaglio);
    };
    sez.querySelector('form').addEventListener('input', aggiorna);
    sez.querySelector('form').addEventListener('submit', e => e.preventDefault());
    aggiorna();
  });
}

function accettare(box, { id, ins, esame, regole }) {
  if (ins.valutazione === 'idoneita' || ins.tipo === 'prova_finale') { box.innerHTML = '<p class="vuoto">È un\'idoneità: non c\'è un voto da accettare o rifiutare.</p>'; return; }
  if (ins.tipo === 'integrato') { box.innerHTML = `<p class="vuoto">Il voto si accetta modulo per modulo: ${esame.moduli.map(m => `<a href="#/corso/${esc(m.id)}/accettare">${esc(m.nome)}</a>`).join(', ')}.</p>`; return; }
  box.innerHTML = `<p class="grigio">Prima di sostenere l'esame: da che voto in su conviene accettare, e perché. Tutti i numeri sono modificabili.</p><div id="strumento" class="sezione"></div>`;
  strumentoAccetta(box.querySelector('#strumento'), id, { dopoQuesto: false });
}

function appelli(box, { id, ids }) {
  const lista = M.appelli().filter(a => ids.includes(a.insegnamento));
  const futuri = lista.filter(a => !a.passato), passati = lista.filter(a => a.passato);
  const riga = a => `<div class="voce-agenda ${a.passato ? 'passata' : ''}">
    <span></span>
    <div class="data"><b>${esc(String(+a.data.slice(8)))}</b><small>${esc(dataBreve(a.data).split(' ')[2])} ${esc(a.data.slice(2, 4))}</small></div>
    <div class="info"><span class="t">${esc(a.nome)}${a.insegnamento !== id ? ` <span class="sigla">${esc(M.siglaIns(a.insegnamento))}</span>` : ''}</span>
      <span class="m">${esc([dataBreve(a.data), orario(a), a.aula, a.sede, a.passato ? '' : quando(a.data)].filter(Boolean).join(' · '))}</span>
      <span class="azioni">${a.iscrizione ? etichetta(a.iscrizione.testo, a.iscrizione.tipo) : ''}${a.stato === 'provvisorio' ? etichetta('provvisorio', 'att') : ''}
        ${!a.passato && a.tipo !== 'tutorato' ? `<button class="btn piccolo secondario" type="button" data-azione="scelto" data-id="${esc(a.id)}" data-valore="${si(a.scelto) ? 'no' : 'sì'}">${si(a.scelto) ? 'Tolgo dai scelti' : 'Lo scelgo'}</button>
        <button class="btn piccolo secondario" type="button" data-azione="iscritto" data-id="${esc(a.id)}" data-valore="${si(a.iscritto) ? 'no' : 'sì'}">${si(a.iscritto) ? 'Togli «iscritto»' : 'Sono iscritto'}</button>` : ''}
        <button class="link" type="button" data-azione="appello" data-id="${esc(a.id)}">modifica</button></span>
    </div></div>`;
  box.innerHTML = `<div class="azioni"><button class="btn" type="button" data-azione="appello" data-insegnamento="${esc(id)}">Aggiungi un appello</button></div>
    <section class="foglio"><h2>In programma</h2>${futuri.length ? `<div class="agenda">${futuri.map(riga).join('')}</div>` : '<p class="vuoto">Nessun appello in programma.</p>'}</section>
    ${passati.length ? `<section class="foglio"><h2>Passati</h2><div class="agenda">${passati.reverse().map(riga).join('')}</div></section>` : ''}`;
}

function storico(box, { ids }) {
  const prove = dati.tabella('prove').filter(p => ids.includes(p.insegnamento)).sort((a, b) => (a.data < b.data ? 1 : -1));
  const lib = dati.tabella('libretto').filter(l => ids.includes(l.insegnamento));
  box.innerHTML = `<section class="foglio"><h2>Prove sostenute</h2>
    ${prove.length ? `<div class="tabella-scorre"><table><thead><tr><th>Data</th><th>Prova</th><th class="dx">Punteggio</th><th class="dx">Voto</th><th>Esito</th><th>Classe</th></tr></thead><tbody>
    ${prove.map(p => `<tr class="cliccabile" onclick="location.hash='#/prova/${esc(p.id)}'"><td class="num">${esc(dataMedia(p.data))}</td><td><a href="#/prova/${esc(p.id)}">${esc(p.nome)}</a></td>
      <td class="dx num">${p.punteggio ? esc(p.punteggio) + (p.massimo ? '/' + esc(p.massimo) : '') : ''}</td><td class="dx num">${esc(p.voto)}</td>
      <td>${esitoProva(p)}</td><td>${p.classe_file || dati.tabella('classe_statistiche').some(s => s.prova === p.id) ? etichetta('dati della classe', 'blu') : ''}${p.analisi ? ' ' + etichetta('analisi') : ''}</td></tr>`).join('')}
    </tbody></table></div>` : '<p class="vuoto">Nessuna prova registrata.</p>'}</section>
    ${lib.length ? `<section class="foglio"><h2>Nel libretto</h2><table><tbody>${lib.map(l => `<tr><td>${esc(M.nomeIns(l.insegnamento))}</td><td class="dx num">${l.voto ? voto(l.voto, si(l.lode)) : 'idoneo'}</td><td>${esc(dataMedia(l.data))}</td><td>${etichetta(l.stato.replace('_', ' '), l.stato === 'verbalizzato' ? 'ok' : 'att')}</td></tr>`).join('')}</tbody></table></section>` : ''}`;
}

export function esitoProva(p) {
  if (p.decisione === 'accettato') return etichetta('accettato', 'ok');
  if (p.decisione === 'rifiutato') return etichetta('rifiutato', 'ko');
  if (p.esito === 'superata' && p.voto && !p.decisione) return `<a href="#/decidi/${esc(p.id)}">${etichetta('da decidere', 'att')}</a>`;
  return etichetta({ superata: 'superata', non_superata: 'non superata', ritirato: 'ritirato', assente: 'assente', in_attesa: 'in attesa' }[p.esito] || p.esito, p.esito === 'superata' ? 'ok' : p.esito === 'non_superata' ? 'ko' : '');
}
export { votoBreve };
