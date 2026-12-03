// Pagina di un corso: panoramica a blocchi (come la vecchia guida), strategie, calcolatori, accettare un voto, storico.

import { esc, num, voto, votoBreve, dataMedia, dataBreve, orario, luogo, etichetta, passaggi, quando, si, numero, notifica, giorniDa } from '../ui.js';
import * as M from '../modello.js';
import * as dati from '../dati.js';
import { markdown, intestazione, inline } from '../markdown.js';
import { eseguiPassi, calcola, riempi } from '../espressioni.js';
import { strategie } from './strategie.js';
import { strumentoAccetta } from './strumento-accetta.js';
import { lezioniDi, orarioCorso } from './orario.js';

const LINGUETTE = [['panoramica', 'Panoramica'], ['strategie', 'Strategie'], ['calcolatori', 'Calcolatori'], ['accettare', 'Accettare un voto'], ['storico', 'Storico']];

export function vista(main, [id, parte = 'panoramica']) {
  const ins = M.insegnamento(id);
  if (!ins) { main.innerHTML = `<p class="vuoto">Corso non trovato. <a href="#/corsi">Torna ai corsi</a></p>`; return; }
  if (parte === 'scheda' || parte === 'appelli') parte = 'panoramica'; // vecchi indirizzi
  const C = M.carrieraAttuale();
  const esame = C.esami.find(e => e.id === id) || C.esami.find(e => e.moduli.some(m => m.id === id));
  const modulo = esame?.moduli.find(m => m.id === id);
  const padre = ins.modulo_di ? M.insegnamento(ins.modulo_di) : null;
  const regole = dati.json(ins.regole) || {};
  const ids = [id, ...(esame?.id === id ? esame.moduli.map(m => m.id) : [])];
  const testo = dati.file(ins.scheda);
  const meta = testo ? intestazione(testo) : {};
  const docente = meta.docente || ins.docenti;

  const superato = modulo ? modulo.superato : esame?.stato === 'superato';
  const stato = modulo ? (modulo.superato ? `Modulo superato: ${voto(modulo.voto, modulo.lode)}` : 'Modulo da sostenere')
    : esame?.stato === 'superato' ? (esame.conVoto ? `Superato con ${voto(esame.voto, esame.lode)}` : 'Idoneità ottenuta') : esame?.stato === 'in_corso' ? 'In corso' : 'Da sostenere';
  const votoGrande = modulo ? (modulo.superato ? votoBreve(modulo.voto, modulo.lode) : '') : superato ? (esame.conVoto ? votoBreve(esame.voto, esame.lode) : '✓') : '';

  main.innerHTML = `
  <header class="titolo-pagina">
    <span class="briciole"><a href="#/corsi">Corsi</a>${padre ? ` › <a href="#/corso/${esc(padre.id)}">${esc(padre.nome)}</a>` : ''}</span>
    <div class="titolo-riga">
      <div style="display:flex;gap:14px;align-items:center;min-width:0">
        <span class="distintivo" style="width:48px;height:48px;font-size:1rem">${esc(ins.sigla || ins.nome.slice(0, 2))}</span>
        <div style="min-width:0"><h1>${esc(ins.nome)}</h1>
          <span class="sotto grigio">${[`${num(numero(ins.cfu), 0)} CFU`, `${ins.anno}° anno`, ins.semestre === 'annuale' ? 'annuale' : ins.semestre ? `${ins.semestre}° semestre` : '', ins.codice_ateneo ? `codice ${ins.codice_ateneo}` : ''].filter(Boolean).map(esc).join(' · ')}</span></div>
      </div>
      ${votoGrande ? `<span class="voto num" style="font-family:var(--serif);font-size:2.2rem;font-weight:600;color:var(--verde);line-height:1">${esc(votoGrande)}</span>` : ''}
    </div>
    <div class="azioni" style="margin-top:4px">
      ${etichetta(stato, superato ? 'ok' : esame?.stato === 'in_corso' ? 'blu' : '')}
      ${docente ? `<span class="piccolo">Docente: <b>${esc(docente)}</b></span>` : ''}
      ${meta.email ? `<span class="piccolo"><a href="mailto:${esc(meta.email)}">${esc(meta.email)}</a> <button class="btn piccolo secondario" type="button" data-copia="${esc(meta.email)}">Copia</button></span>` : ''}
      ${meta.moodle ? `<a class="btn piccolo secondario" href="${esc(meta.moodle)}" target="_blank" rel="noopener">Moodle</a>` : ''}
      ${meta.pagina ? `<a class="btn piccolo secondario" href="${esc(meta.pagina)}" target="_blank" rel="noopener">Pagina del corso</a>` : ''}
    </div>
  </header>
  <nav class="linguette" aria-label="Parti del corso">${LINGUETTE.map(([p, n]) => `<a href="#/corso/${esc(id)}/${p}" aria-current="${p === parte}">${n}</a>`).join('')}</nav>
  <div id="parte" class="sezione"></div>`;

  main.querySelector('[data-copia]')?.addEventListener('click', e => {
    navigator.clipboard?.writeText(e.currentTarget.dataset.copia).then(() => notifica('Indirizzo copiato.'), () => notifica('Non riesco a copiare: selezionalo a mano.'));
  });
  const box = main.querySelector('#parte');
  const ctx = { id, ins, esame, modulo, regole, ids, testo, meta };
  ({ panoramica, strategie: b => strategie(b, id, regole), calcolatori, accettare, storico }[parte] || panoramica)(box, ctx);
}

// ---------------------------------------------------------------- panoramica a blocchi

const slug = t => 's-' + t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Divide la scheda Markdown nelle sezioni "## Titolo".
function sezioni(testo) {
  const linee = String(testo || '').replace(/\r\n?/g, '\n').split('\n');
  if (linee[0] === '---') { const f = linee.indexOf('---', 1); if (f > 0) linee.splice(0, f + 1); }
  const out = [{ titolo: '', righe: [] }];
  for (const l of linee) {
    const m = l.match(/^##\s+(.+?)\s*$/);
    if (m) out.push({ titolo: m[1], righe: [] });
    else if (!/^#\s/.test(l)) out.at(-1).righe.push(l);
  }
  return out.map(s => ({ ...s, corpo: s.righe.join('\n').trim() })).filter(s => s.titolo || s.corpo);
}

// "In breve": ogni punto "- **valore** spiegazione" diventa una tessera.
function tessere(corpo) {
  const punti = corpo.split('\n').filter(l => /^\s*[-*]\s+/.test(l)).map(l => l.replace(/^\s*[-*]\s+/, ''));
  if (!punti.length) return null;
  return `<div class="tessere">${punti.map(p => {
    const m = p.match(/^\*\*(.+?)\*\*\s*[:·—–-]?\s*(.*)$/);
    return m ? `<div class="tessera"><b>${inline(m[1])}</b><span>${inline(m[2])}</span></div>` : `<div class="tessera"><span>${inline(p)}</span></div>`;
  }).join('')}</div>`;
}

const IN_BREVE = /^(in breve|da ricordare|le cose da ricordare)$/i;

// I pezzi di una scheda Markdown: testo iniziale, «In breve» a tessere, un blocco per ogni "## Titolo".
function pezziScheda(testo) {
  const S = sezioni(testo);
  const breve = S.find(s => IN_BREVE.test(s.titolo));
  const intro = S.find(s => !s.titolo);
  const altre = S.filter(s => s.titolo && s !== breve);
  const ancora = slug;
  return {
    breveAncora: breve ? ancora('In breve') : null,
    indice: altre.map(s => [ancora(s.titolo), s.titolo]),
    intro: intro?.corpo ? `<div class="testo-md">${markdown(intro.corpo)}</div>` : '',
    breve: breve ? `<section class="foglio" id="${ancora('In breve')}"><div class="testa"><h2>In breve</h2></div>${tessere(breve.corpo) || `<div class="testo-md">${markdown(breve.corpo)}</div>`}</section>` : '',
    blocchi: altre.map(s => {
      const lungo = s.corpo.length > 900 || /^\|/m.test(s.corpo);
      return `<section class="foglio ${lungo ? 'largo' : ''}" id="${ancora(s.titolo)}"><div class="testa"><h2>${esc(s.titolo)}</h2></div><div class="testo-md">${markdown(s.corpo, { livelloBase: 2 })}</div></section>`;
    }).join(''),
  };
}
const fonteScheda = (meta, file) => `<p class="piccolo grigio">Scheda: fonte ${esc(meta.fonte || '—')}${meta.aggiornata_il ? ` · aggiornata il ${esc(meta.aggiornata_il)}` : ''} · file <code>${esc(file)}</code></p>`;

function panoramica(box, { id, ins, esame, regole, ids, testo, meta }) {
  const propria = testo ? pezziScheda(testo) : null;
  // in un modulo valgono anche gli appelli del corso integrato (Gestione carriera li intesta al C.I.)
  const idsAppelli = ins.modulo_di ? [...ids, ins.modulo_di] : ids;
  const appelli = M.appelli().filter(a => idsAppelli.includes(a.insegnamento));
  const prossima = appelli.find(a => !a.passato && a.tipo !== 'tutorato');
  const integrato = esame?.id === id && esame.moduli.length;
  const lez = lezioniDi(ids);

  const indice = [
    ['s-date', 'Date'],
    ...(propria?.breveAncora ? [['s-in-breve', 'In breve']] : []),
    ...(lez.length ? [['s-orario', 'Orario']] : []),
    ...(integrato ? [['s-moduli', 'Moduli']] : []),
    ...(regole.prove?.length ? [['s-prove', 'Struttura delle prove']] : []),
    ...(propria?.indice || []),
  ];
  const blocchi = propria ? [propria.blocchi] : [];

  box.innerHTML = `
  ${indice.length > 1 ? `<nav class="indice" aria-label="Vai alla sezione">${indice.map(([a, n]) => `<a href="#${a}" data-salta="${a}">${esc(n)}</a>`).join('')}</nav>` : ''}
  ${prossima ? `<div class="evidenza">
      <span class="occhiello">Prossima prova · ${esc(quando(prossima.data))}</span>
      <b class="grande">${esc(prossima.nome)}: ${esc(dataMedia(prossima.data))}${orario(prossima) ? ', ' + (prossima.ora_fine ? 'ore ' : '') + esc(orario(prossima)) : ''}${luogo(prossima) ? ', ' + esc(luogo(prossima)) : ''}</b>
      <span>${prossima.iscrizione ? etichetta(prossima.iscrizione.testo, prossima.iscrizione.tipo) : ''} ${prossima.iscrizione_dove ? `<span class="piccolo">Iscrizione su ${esc(prossima.iscrizione_dove)}${prossima.iscrizione_chiude ? `, entro il ${esc(dataBreve(prossima.iscrizione_chiude))}` : ''}.</span>` : ''}</span>
    </div>` : ''}
  ${propria ? propria.intro + propria.breve : ''}

  <div class="blocchi">
    ${appelli.length ? `<section class="foglio largo" id="s-date">${date(id, appelli)}</section>` : ''}
    ${lez.length ? `<section class="foglio" id="s-orario">${orarioCorso(lez, ids.length > 1)}</section>` : ''}
    ${integrato ? `<section class="foglio" id="s-moduli">${moduli(esame, regole)}</section>` : ''}
    ${regole.prove?.length ? `<section class="foglio" id="s-prove">${struttura(regole, id)}</section>` : ''}
    ${blocchi.join('')}
    ${appelli.length ? '' : `<section class="foglio" id="s-date">${date(id, appelli)}</section>`}
  </div>
  ${testo ? fonteScheda(meta, ins.scheda)
    : `<div class="riquadro"><p>Non c'è ancora una scheda per questo corso. Passa a Claude con <b>/aggiorna</b> quello che trovi (Moodle, syllabus, programma, libri, regole d'esame): lo riordina in blocchi come questi.</p></div>`}`;

  box.querySelectorAll('[data-salta]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault(); // il link "#…" cambierebbe pagina: scorro soltanto
    box.querySelector('#' + a.dataset.salta)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }));
}

function date(id, lista) {
  const futuri = lista.filter(a => !a.passato);
  const passati = lista.filter(a => a.passato).slice(-3);
  const riga = a => `<tr class="${a.passato ? 'riga-tenue' : ''}">
    <td class="num" style="white-space:nowrap">${a.passato ? `<s>${esc(dataBreve(a.data))}</s>` : `<b>${esc(dataBreve(a.data))}</b>`}${a.insegnamento !== id ? ` <span class="sigla">${esc(M.siglaIns(a.insegnamento))}</span>` : ''}</td>
    <td>${esc(a.nome)}${a.tipo === 'tutorato' ? ' <span class="grigio piccolo">(tutorato)</span>' : ''}${a.stato === 'provvisorio' ? ' ' + etichetta('provvisoria', 'att') : ''}</td>
    <td class="num" style="white-space:nowrap">${esc(orario(a) || '')}</td>
    <td>${esc(luogo(a))}</td>
    <td>${!a.passato && a.iscrizione ? etichetta(a.iscrizione.testo, a.iscrizione.tipo) : ''}${si(a.scelto) && !a.passato ? ' ' + etichetta('scelto', 'blu') : ''}</td>
    <td class="dx" style="white-space:nowrap">${!a.passato && a.tipo !== 'tutorato' ? `<button class="link" type="button" data-azione="scelto" data-id="${esc(a.id)}" data-valore="${si(a.scelto) ? 'no' : 'sì'}">${si(a.scelto) ? 'togli' : 'scelgo'}</button> · <button class="link" type="button" data-azione="iscritto" data-id="${esc(a.id)}" data-valore="${si(a.iscritto) ? 'no' : 'sì'}">${si(a.iscritto) ? 'non iscritto' : 'iscritto'}</button> · ` : ''}<button class="link" type="button" data-azione="appello" data-id="${esc(a.id)}">modifica</button></td>
  </tr>`;
  return `<div class="testa"><h2>Tutte le date</h2><span class="occhiello">${futuri.length} in programma</span><button class="link" type="button" data-azione="appelli" data-insegnamento="${esc(id)}">+ aggiungi date</button></div>
    ${lista.length ? `<div class="tabella-scorre"><table><thead><tr><th>Data</th><th>Prova</th><th>Orario</th><th>Aula</th><th>Iscrizione</th><th></th></tr></thead>
    <tbody>${[...passati, ...futuri].map(riga).join('')}</tbody></table></div>
    ${futuri[0]?.iscrizione_dove ? `<p class="piccolo grigio" style="margin:0">Iscrizione su ${esc(futuri[0].iscrizione_dove)}. Le date possono cambiare: fa fede la fonte ufficiale.</p>` : ''}`
    : '<p class="vuoto">Nessuna data in calendario. Quando escono, aggiungile qui o passale a Claude.</p>'}`;
}

// I moduli di un corso integrato come mini schede (come nella pagina Corsi): tutta la scheda apre il modulo.
function schedaModulo(m) {
  const r = m.riga || {};
  const lezioni = lezioniDi([m.id]).filter(l => !l.annullata && l.data);
  const future = lezioni.filter(l => giorniDa(l.data) >= 0);
  const nonIniziato = lezioni.length && future.length === lezioni.length && giorniDa(future[0].data) > 7;
  // prima le prove del modulo, poi gli appelli del corso integrato (Gestione carriera li intesta al C.I.)
  const prossima = M.appelli().find(a => a.insegnamento === m.id && !a.passato && a.tipo !== 'tutorato') || M.appelliRimasti(m.id)[0];
  let riga, pila = true;
  if (m.superato) { pila = false; riga = `<span class="occhiello">Voto</span><span class="voto num">${esc(voto(m.voto, m.lode))}</span>`; }
  else if (nonIniziato) riga = `<span class="occhiello">Lezioni</span><span>da <b>${esc(dataBreve(future[0].data))}</b> <span class="grigio">${esc(quando(future[0].data))}</span></span>`;
  else if (prossima) riga = `<span class="occhiello">Prossima prova</span><span><b>${esc(dataBreve(prossima.data))}</b> · ${esc(prossima.nome)} <span class="grigio">${esc(quando(prossima.data))}</span></span>`;
  else if (future.length) riga = `<span class="occhiello">Lezioni</span><span>fino a <b>${esc(dataBreve(future.at(-1).data))}</b></span>`;
  else riga = `<span class="occhiello">Prossima prova</span><span class="grigio">nessuna data</span>`;
  const semestre = m.semestre === 'annuale' ? 'annuale' : m.semestre ? `${m.semestre}° sem.` : '';
  return `<a class="corso ${m.superato ? 'fatto' : ''}" href="#/corso/${esc(m.id)}">
    <div class="capo"><span class="distintivo">${esc(r.sigla || m.nome.slice(0, 2))}</span>
      <div><h3>${esc(m.nome)}</h3><span class="meta">${[r.docenti, `${m.cfu} CFU`, semestre].filter(Boolean).map(esc).join(' · ')}</span></div></div>
    <div class="riga ${pila ? 'pila' : ''}">${riga}</div>
  </a>`;
}

function moduli(esame, regole) {
  const r = regole.integrato || {};
  return `<div class="testa"><h2>Moduli</h2><span class="occhiello">${esame.moduli.length} · premi per aprire</span></div>
    <div class="schede-corsi">${esame.moduli.map(schedaModulo).join('')}</div>
    ${r.spiegazione ? `<p class="piccolo" style="margin:0">${esc(r.spiegazione)}</p>` : ''}
    ${esame.calcoloIntegrato ? `<p class="piccolo" style="margin:0">Calcolo: (${esame.calcoloIntegrato.passaggi.map(esc).join(' + ')}) ÷ ${esame.cfu} CFU = <b>${num(esame.calcoloIntegrato.media)}</b> → voto <b>${voto(esame.voto, esame.lode)}</b>.${esame.statoLibretto === 'calcolato' ? ' Non ancora verbalizzato.' : ''}</p>` : ''}`;
}

function struttura(regole, id) {
  return `<div class="testa"><h2>Struttura delle prove</h2><a href="#/corso/${esc(id)}/strategie">Strategie →</a></div>
    <table><thead><tr><th>Prova</th><th>Durata</th><th class="dx">Massimo</th><th class="dx">Soglia</th></tr></thead><tbody>
    ${regole.prove.map(p => `<tr><td>${esc(p.nome)}${p.tipi_domanda?.length ? `<div class="piccolo grigio">${p.tipi_domanda.map(t => `${esc(t.nome)}: ${t.giusta > 0 ? '+' : ''}${num(t.giusta)} / ${num(t.sbagliata)} / ${num(t.vuota ?? 0)}`).join(' · ')}</div>` : ''}${p.note ? `<div class="piccolo grigio">${esc(p.note)}</div>` : ''}</td><td>${esc(p.durata || '')}</td><td class="dx num">${num(p.massimo)}</td><td class="dx num">${num(p.soglia)}</td></tr>`).join('')}
    </tbody></table>
    ${regole.parziali?.regola ? `<p class="piccolo" style="margin:0"><b>Parziali:</b> ${esc(regole.parziali.regola)}</p>` : ''}
    ${regole.rifiuto ? `<p class="piccolo" style="margin:0"><b>Rifiuto del voto:</b> ${regole.rifiuto.consentito === false ? 'non consentito.' : 'consentito.'} ${esc(regole.rifiuto.note || '')}</p>` : ''}`;
}

// ---------------------------------------------------------------- calcolatori

function calcolatori(box, { regole }) {
  const lista = regole.calcolatori || [];
  if (!lista.length) { box.innerHTML = '<p class="vuoto">Nessun calcolatore per questo corso. Si aggiungono nelle regole del corso (file JSON), anche tramite Claude.</p>'; return; }
  box.innerHTML = `<div class="blocchi">${lista.map((c, i) => `<section class="foglio" data-calc="${i}"><div class="testa"><h2>${esc(c.titolo)}</h2></div>${c.descrizione ? `<p class="grigio" style="margin:0">${esc(c.descrizione)}</p>` : ''}
    <form class="campi">${c.input.map(inp => `<label class="campo">${esc(inp.etichetta)}<input type="number" name="${esc(inp.var)}" min="${inp.min ?? ''}" max="${inp.max ?? ''}" step="${inp.passo ?? 1}" value="${inp.predefinito ?? ''}"></label>`).join('')}</form>
    <div data-esito></div></section>`).join('')}</div>`;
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

// ---------------------------------------------------------------- accettare un voto

function accettare(box, { id, ins, esame }) {
  if (ins.valutazione === 'idoneita' || ins.tipo === 'prova_finale') { box.innerHTML = '<p class="vuoto">È un\'idoneità: non c\'è un voto da accettare o rifiutare.</p>'; return; }
  if (ins.tipo === 'integrato') { box.innerHTML = `<p class="vuoto">Il voto si accetta modulo per modulo: ${esame.moduli.map(m => `<a href="#/corso/${esc(m.id)}/accettare">${esc(m.nome)}</a>`).join(', ')}.</p>`; return; }
  box.innerHTML = `<section class="foglio"><div class="testa"><h2>Da che voto conviene accettare</h2></div><p class="grigio" style="margin:0">Prima di sostenere l'esame: la soglia e il ragionamento. Tutti i numeri sono modificabili.</p><div id="strumento" class="sezione"></div></section>`;
  strumentoAccetta(box.querySelector('#strumento'), id, { dopoQuesto: false });
}

// ---------------------------------------------------------------- storico

function storico(box, { ids }) {
  const prove = dati.tabella('prove').filter(p => ids.includes(p.insegnamento)).sort((a, b) => (a.data < b.data ? 1 : -1));
  const lib = dati.tabella('libretto').filter(l => ids.includes(l.insegnamento));
  box.innerHTML = `<div class="cruscotto">
    <section class="foglio ${lib.length ? 'c-8' : ''}"><div class="testa"><h2>Prove sostenute</h2><span class="occhiello">${prove.length}</span></div>
    ${prove.length ? `<div class="tabella-scorre"><table><thead><tr><th>Data</th><th>Prova</th><th class="dx">Punteggio</th><th class="dx">Voto</th><th>Esito</th><th>Classe</th></tr></thead><tbody>
    ${prove.map(p => `<tr class="cliccabile" onclick="location.hash='#/prova/${esc(p.id)}'"><td class="num">${esc(dataMedia(p.data))}</td><td><a href="#/prova/${esc(p.id)}">${esc(p.nome)}</a></td>
      <td class="dx num">${p.punteggio ? esc(p.punteggio) + (p.massimo ? '/' + esc(p.massimo) : '') : ''}</td><td class="dx num">${esc(p.voto)}</td>
      <td>${esitoProva(p)}</td><td>${p.classe_file || dati.tabella('classe_statistiche').some(s => s.prova === p.id) ? etichetta('dati della classe', 'blu') : ''}${p.analisi ? ' ' + etichetta('analisi') : ''}</td></tr>`).join('')}
    </tbody></table></div>` : '<p class="vuoto">Nessuna prova registrata.</p>'}</section>
    ${lib.length ? `<section class="foglio c-4"><div class="testa"><h2>Nel libretto</h2></div><table><tbody>${lib.map(l => `<tr><td>${esc(M.nomeIns(l.insegnamento))}</td><td class="dx num">${l.voto ? voto(l.voto, si(l.lode)) : 'idoneo'}</td><td>${esc(dataBreve(l.data))}</td><td>${etichetta(l.stato.replace('_', ' '), l.stato === 'verbalizzato' ? 'ok' : 'att')}</td></tr>`).join('')}</tbody></table></section>` : ''}
  </div>`;
}

export function esitoProva(p) {
  if (p.decisione === 'accettato') return etichetta('accettato', 'ok');
  if (p.decisione === 'rifiutato') return etichetta('rifiutato', 'ko');
  if (p.esito === 'superata' && p.voto && !p.decisione) return `<a href="#/decidi/${esc(p.id)}">${etichetta('da decidere', 'att')}</a>`;
  return etichetta({ superata: 'superata', non_superata: 'non superata', ritirato: 'ritirato', assente: 'assente', in_attesa: 'in attesa' }[p.esito] || p.esito, p.esito === 'superata' ? 'ok' : p.esito === 'non_superata' ? 'ko' : '');
}
export { votoBreve, giorniDa };
