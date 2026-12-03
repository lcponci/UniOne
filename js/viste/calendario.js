// Calendario: agenda, mese, settimana (lezioni), la mia sessione.
// Due cose diverse, con nomi diversi:
//  - «da esportare»: spunta TEMPORANEA per mandare appelli a Google Calendar o nel file .ics. Si azzera uscendo dal Calendario.
//  - «scelto»: salvato nei dati, vuol dire «questo appello lo faccio». Lo vedono tutte le pagine (home, corso, sessione).

import { esc, num, MESI, dataDa, iso, oggi, dataBreve, dataMedia, orario, quando, etichetta, si, notifica, finestra, giorniDa, numero, plurale } from '../ui.js';
import * as M from '../modello.js';
import * as dati from '../dati.js';
import { descriviEvento } from '../calendario/eventi.js';
import { scaricaIcs } from '../calendario/ics.js';
import * as gcal from '../calendario/gcal.js';
import { dialogoAppello } from '../azioni.js';
import { lezioni, grigliaSettimana, nessunOrario, notaAggiornato } from './orario.js';

const st = {
  mese: null,
  nascosti: new Set(),
  tutorati: true,
  passati: false,
  selezione: new Set(),
  promemoria: false,
  settimana: null,
};
// la spunta «da esportare» vale solo dentro il Calendario
addEventListener('hashchange', () => { if (!location.hash.startsWith('#/calendario')) st.selezione.clear(); });

export function vista(main, [modo = 'agenda']) {
  if (!st.mese) st.mese = oggi().slice(0, 7);
  const tutti = M.appelli();
  const insegnamenti = [...new Set(tutti.map(a => a.insegnamento))];
  const filtrati = tutti.filter(a => !st.nascosti.has(a.insegnamento) && (st.tutorati || a.tipo !== 'tutorato'));

  main.innerHTML = `
  <header class="titolo-pagina">
    <span class="occhiello">Appelli, parziali, tutorati, iscrizioni</span>
    <div class="titolo-riga"><h1>Calendario</h1>
      <div class="azioni"><button class="btn" type="button" data-azione="appelli">Aggiungi appelli</button></div></div>
  </header>
  <nav class="linguette" aria-label="Viste del calendario">${[['agenda', 'Agenda'], ['mese', 'Mese'], ['settimana', 'Settimana (lezioni)'], ['sessione', 'La mia sessione']].map(([id, n]) => `<a href="#/calendario/${id}" aria-current="${id === modo}">${n}</a>`).join('')}</nav>
  ${modo !== 'sessione' && modo !== 'settimana' ? `<div class="azioni sans" role="group" aria-label="Filtri">
    ${insegnamenti.map(i => `<button type="button" class="et ${st.nascosti.has(i) ? '' : 'blu'}" data-filtro="${esc(i)}" aria-pressed="${!st.nascosti.has(i)}">${esc(M.siglaIns(i))}</button>`).join('')}
    <button type="button" class="et ${st.tutorati ? 'blu' : ''}" data-tutorati aria-pressed="${st.tutorati}">Tutorati</button>
    ${modo === 'agenda' ? `<button type="button" class="link" data-passati>${st.passati ? 'Nascondi i passati' : 'Mostra anche i passati'}</button>` : ''}
  </div>` : ''}
  <div id="cal"></div>
  <div id="barra"></div>`;

  const box = main.querySelector('#cal');
  if (modo === 'mese') mese(box, filtrati);
  else if (modo === 'sessione') sessione(box);
  else if (modo === 'settimana') settimana(box);
  else agenda(box, filtrati);
  barra(main.querySelector('#barra'));

  main.querySelectorAll('[data-filtro]').forEach(b => b.onclick = () => { const i = b.dataset.filtro; st.nascosti.has(i) ? st.nascosti.delete(i) : st.nascosti.add(i); vista(main, [modo]); });
  main.querySelector('[data-tutorati]')?.addEventListener('click', () => { st.tutorati = !st.tutorati; vista(main, [modo]); });
  main.querySelector('[data-passati]')?.addEventListener('click', () => { st.passati = !st.passati; vista(main, [modo]); });
}

// ---------------------------------------------------------------- agenda

function agenda(box, lista) {
  const t = oggi();
  const vis = lista.filter(a => st.passati || a.data >= t);
  if (!vis.length) { box.innerHTML = '<p class="vuoto">Nessun appuntamento con questi filtri.</p>'; return; }
  let h = '<p class="piccolo grigio" style="margin:0 0 4px">La casella serve a <b>esportare</b> (Google Calendar o file .ics) ed è temporanea. «Scelgo» invece salva che quell\'appello lo fai: lo vedrai in home, nel corso e in La mia sessione.</p><div class="agenda">', cur = '';
  for (const a of vis) {
    const m = a.data.slice(0, 7);
    if (m !== cur) { cur = m; h += `<div class="agenda-mese">${MESI[+m.slice(5) - 1]} ${m.slice(0, 4)}</div>`; }
    const sel = st.selezione.has(a.id);
    h += `<div class="voce-agenda ${a.passato ? 'passata' : ''} ${sel ? 'selezionata' : ''}">
      ${a.tipo !== 'tutorato' ? `<input type="checkbox" data-sel="${esc(a.id)}" ${sel ? 'checked' : ''} aria-label="Da esportare: ${esc(M.nomeIns(a.insegnamento))} del ${esc(dataMedia(a.data))}" title="Da esportare">` : '<span></span>'}
      <div class="data"><b>${+a.data.slice(8)}</b><small>${esc(dataBreve(a.data).split(' ')[0])}</small></div>
      <div class="info">
        <span class="t"><span class="sigla">${esc(M.siglaIns(a.insegnamento))}</span> ${esc(M.nomeIns(a.insegnamento))} · ${esc(a.nome)}</span>
        <span class="m">${esc([orario(a), a.aula, a.sede, a.passato ? '' : quando(a.data)].filter(Boolean).join(' · '))}</span>
        <span class="azioni">
          ${a.iscrizione ? etichetta(a.iscrizione.testo, a.iscrizione.tipo) : ''}
          ${si(a.scelto) ? etichetta('scelto', 'blu') : ''}
          ${a.stato === 'provvisorio' ? etichetta('data provvisoria', 'att') : ''}
          ${a.gcal_id ? etichetta('su Google Calendar') : ''}
          ${!a.passato && a.tipo !== 'tutorato' ? `<button class="link" type="button" data-azione="scelto" data-id="${esc(a.id)}" data-valore="${si(a.scelto) ? 'no' : 'sì'}">${si(a.scelto) ? 'non lo faccio più' : 'scelgo'}</button>` : ''}
          ${!a.passato && a.tipo !== 'tutorato' && a.iscrizione?.codice !== 'iscritto' ? `<button class="link" type="button" data-azione="iscritto" data-id="${esc(a.id)}" data-valore="sì">sono iscritto</button>` : ''}
          ${a.passato && si(a.iscritto) ? `<button class="link" type="button" data-azione="esito" data-id="${esc(a.id)}">segna l'esito</button>` : ''}
          <button class="link" type="button" data-azione="appello" data-id="${esc(a.id)}">modifica</button>
        </span>
      </div></div>`;
  }
  box.innerHTML = h + '</div>';
  box.querySelectorAll('[data-sel]').forEach(c => c.onchange = () => { c.checked ? st.selezione.add(c.dataset.sel) : st.selezione.delete(c.dataset.sel); ridisegna(); });
}

// ---------------------------------------------------------------- mese

function mese(box, lista) {
  const [a, m] = st.mese.split('-').map(Number);
  const primo = new Date(a, m - 1, 1);
  const inizio = new Date(primo); inizio.setDate(1 - ((primo.getDay() + 6) % 7));
  const sessioni = dati.tabella('sessioni');
  const t = oggi();
  let h = `<div class="azioni" style="justify-content:space-between;margin-bottom:8px">
    <button class="btn secondario piccolo" type="button" data-mese="-1">← ${MESI[(m + 10) % 12]}</button>
    <h2 style="font-size:1.3rem">${MESI[m - 1].replace(/^\w/, c => c.toUpperCase())} ${a}</h2>
    <button class="btn secondario piccolo" type="button" data-mese="1">${MESI[m % 12]} →</button></div>
    <div class="mese-griglia">${['lun', 'mar', 'mer', 'gio', 'ven', 'sab', 'dom'].map(g => `<div class="gs">${g}</div>`).join('')}`;
  for (let i = 0; i < 42; i++) {
    const d = new Date(inizio); d.setDate(inizio.getDate() + i);
    if (i >= 35 && d.getMonth() !== m - 1) break;
    const s = iso(d);
    const inSessione = sessioni.find(x => s >= x.inizio && s <= x.fine);
    const ev = lista.filter(x => x.data === s);
    const chiusure = lista.filter(x => x.iscrizione_chiude === s && !x.passato && x.iscrizione?.codice !== 'iscritto' && x.iscrizione?.codice !== 'chiusa');
    h += `<div class="giorno ${d.getMonth() !== m - 1 ? 'fuori' : ''} ${s === t ? 'oggi' : ''} ${inSessione ? 'sessione' : ''}" ${inSessione ? `title="${esc(inSessione.nome)}"` : ''}>
      <span class="gn">${d.getDate()}</span>
      ${ev.map(x => `<button type="button" class="ev ${x.tipo} ${si(x.scelto) ? 'scelto' : ''} ${st.selezione.has(x.id) ? 'da-esportare' : ''} ${x.passato ? 'passato' : ''} ${x.stato === 'provvisorio' ? 'provvisorio' : ''}" data-ev="${esc(x.id)}" title="${esc(M.nomeIns(x.insegnamento) + ' · ' + x.nome)}"><b>${esc(M.siglaIns(x.insegnamento))}</b><span>${esc(x.nome)}</span></button>`).join('')}
      ${chiusure.map(x => `<button type="button" class="ev iscr" data-ev="${esc(x.id)}" title="Ultimo giorno d'iscrizione: ${esc(M.nomeIns(x.insegnamento))}">⏷<span>iscr. ${esc(M.siglaIns(x.insegnamento))}</span></button>`).join('')}
    </div>`;
  }
  h += '</div><div class="legenda" style="margin-top:8px"><span><i class="l-sessione"></i>sessione d\'esame</span><span><i class="l-superato"></i>appello scelto</span><span><i class="l-iscr"></i>ultimo giorno d\'iscrizione</span><span><i class="l-esporta"></i>da esportare</span></div>';
  box.innerHTML = h;
  box.querySelectorAll('[data-mese]').forEach(b => b.onclick = () => {
    const d = new Date(a, m - 1 + Number(b.dataset.mese), 1);
    st.mese = iso(d).slice(0, 7);
    ridisegna();
  });
  box.querySelectorAll('[data-ev]').forEach(b => b.onclick = () => dettaglio(b.dataset.ev));
}

function dettaglio(id) {
  const a = M.appelli().find(x => x.id === id);
  if (!a) return;
  const sel = st.selezione.has(id);
  const d = finestra(`<h2>${esc(M.nomeIns(a.insegnamento))}</h2>
    <p><b>${esc(a.nome)}</b> · ${esc(dataMedia(a.data))}${orario(a) ? ', ' + esc(orario(a)) : ''}</p>
    <p class="grigio">${esc([a.aula, a.sede].filter(Boolean).join(', ') || 'Aula non indicata')}</p>
    <div class="azioni">${a.iscrizione ? etichetta(a.iscrizione.testo, a.iscrizione.tipo) : ''}${a.stato === 'provvisorio' ? etichetta('data provvisoria', 'att') : ''}</div>
    ${a.note ? `<p class="piccolo">${esc(a.note)}</p>` : ''}
    <p class="piccolo grigio">Fonte: ${esc(a.fonte || '—')}</p>
    <div class="azioni">
      ${a.tipo !== 'tutorato' ? `<button class="btn secondario" data-x="sel">${sel ? 'Non esportare' : 'Da esportare'}</button>` : ''}
      ${!a.passato && a.tipo !== 'tutorato' ? `<button class="btn" data-x="scelto">${si(a.scelto) ? 'Non lo faccio più' : 'Scelgo questo appello'}</button>` : ''}
      ${!a.passato && a.tipo !== 'tutorato' ? `<button class="btn secondario" data-x="iscritto">${si(a.iscritto) ? 'Togli «iscritto»' : 'Sono iscritto'}</button>` : ''}
      <button class="btn secondario" data-x="modifica">Modifica</button>
      <button class="btn secondario" data-x="chiudi">Chiudi</button>
    </div>`);
  d.addEventListener('click', e => {
    const x = e.target.closest('[data-x]')?.dataset.x;
    if (!x) return;
    d.close();
    if (x === 'sel') { sel ? st.selezione.delete(id) : st.selezione.add(id); ridisegna(); }
    if (x === 'scelto') dati.modifica([{ t: 'riga', tabella: 'appelli', id, valori: { scelto: si(a.scelto) ? 'no' : 'sì' } }], `${si(a.scelto) ? 'Tolto dagli' : 'Aggiunto agli'} appelli scelti: ${M.nomeIns(a.insegnamento)} ${a.data}`);
    if (x === 'iscritto') dati.modifica([{ t: 'riga', tabella: 'appelli', id, valori: { iscritto: si(a.iscritto) ? 'no' : 'sì' } }], `Iscrizione: ${M.nomeIns(a.insegnamento)} ${a.data}`);
    if (x === 'modifica') dialogoAppello(id);
  });
}

// ---------------------------------------------------------------- barra della selezione

function barra(box) {
  const n = st.selezione.size;
  if (!n) { box.innerHTML = ''; return; }
  box.innerHTML = `<div class="barra-selezione" role="region" aria-label="Appelli selezionati">
    <span><b>${plurale(n, 'appello da esportare', 'appelli da esportare')}</b></span>
    <label class="spunta sans" style="color:inherit;font-size:.85rem"><input type="checkbox" data-promemoria ${st.promemoria ? 'checked' : ''}> anche promemoria iscrizione</label>
    <div class="azioni">
      <button class="btn" type="button" data-gcal style="background:var(--foglio);color:var(--inchiostro);border-color:var(--foglio)">Aggiungi a Google Calendar</button>
      <button class="btn secondario" type="button" data-ics>Scarica .ics</button>
      <button class="btn secondario" type="button" data-scegli>Segna anche come scelti</button>
      <button class="btn secondario" type="button" data-svuota>Togli le spunte</button>
    </div></div>`;
  box.querySelector('[data-promemoria]').onchange = e => { st.promemoria = e.target.checked; };
  box.querySelector('[data-svuota]').onclick = () => { st.selezione.clear(); ridisegna(); };
  box.querySelector('[data-ics]').onclick = () => {
    const ev = selezionati().flatMap(a => descriviEvento(a, { promemoriaIscrizione: st.promemoria }));
    scaricaIcs(ev);
    notifica(`Scaricato il file con ${plurale(ev.length, 'evento', 'eventi')}. Su Google Calendar dal computer: Impostazioni → Importa.`, { durata: 8000 });
  };
  box.querySelector('[data-scegli]').onclick = () => {
    const ops = selezionati().filter(a => !si(a.scelto)).map(a => ({ t: 'riga', tabella: 'appelli', id: a.id, valori: { scelto: 'sì' } }));
    if (ops.length) dati.modifica(ops, `Scelti ${ops.length} appelli per la sessione`);
    notifica('Aggiunti alla tua sessione.');
  };
  box.querySelector('[data-gcal]').onclick = inviaGoogle;
}

const selezionati = () => M.appelli().filter(a => st.selezione.has(a.id));

async function inviaGoogle() {
  if (!gcal.configurato()) {
    notifica('Prima collega Google Calendar in Impostazioni (serve una sola volta).', { durata: 7000 });
    location.hash = '#/impostazioni';
    return;
  }
  const lista = selezionati();
  const eventi = lista.flatMap(a => descriviEvento(a, { promemoriaIscrizione: st.promemoria }).map(e => ({ ...e, gcalId: e.id === a.id ? a.gcal_id : null })));
  notifica('Invio a Google Calendar…');
  try {
    const esiti = await gcal.inserisci(eventi);
    const ok = esiti.filter(e => !e.errore);
    const ops = ok.filter(e => lista.some(a => a.id === e.id)).map(e => ({ t: 'riga', tabella: 'appelli', id: e.id, valori: { gcal_id: e.gcalId } }));
    if (ops.length) dati.modifica(ops, `Inviati ${ops.length} appelli a Google Calendar`);
    const creati = ok.filter(e => e.azione === 'creato').length, aggiornati = ok.filter(e => e.azione === 'aggiornato').length;
    const errori = esiti.filter(e => e.errore);
    notifica(`Google Calendar: ${plurale(creati, 'evento creato', 'eventi creati')}${aggiornati ? `, ${plurale(aggiornati, 'aggiornato', 'aggiornati')}` : ''}${errori.length ? `. ${errori.length} non riusciti: ${errori[0].errore}` : '.'}`, { durata: 9000 });
    if (!errori.length) { st.selezione.clear(); ridisegna(); }
  } catch (e) {
    notifica(e.message, { durata: 9000 });
  }
}

// ---------------------------------------------------------------- la mia sessione

function sessione(box) {
  const C = M.carrieraAttuale();
  const t = oggi();
  const scelti = M.appelli({ conTutorati: false }).filter(a => si(a.scelto) && a.data >= t);
  const cfuDi = id => { const e = C.esami.find(x => x.id === id); if (e) return e.cfu; for (const x of C.esami) { const m = x.moduli.find(y => y.id === id); if (m) return m.cfu; } return numero(M.insegnamento(id)?.cfu) || 0; };
  const req = M.statoRequisiti().filter(q => q.tipo === 'propedeuticita' && q.conflitto);
  if (!scelti.length) {
    box.innerHTML = `<div class="riquadro"><p>Non hai ancora scelto appelli. Nell'<a href="#/calendario/agenda">agenda</a> o nella scheda di un corso premi <b>scelgo</b> sugli appelli che pensi di fare. Qui vedrai giorni, distanze e CFU: l'organizzazione la decidi tu.</p></div>`;
    return;
  }
  const visti = new Set();
  let cfuTot = 0;
  const righe = scelti.map((x, i) => {
    const prima = scelti[i - 1];
    const gap = prima ? Math.round((dataDa(x.data) - dataDa(prima.data)) / 864e5) : null;
    const ripetuto = visti.has(x.insegnamento);
    visti.add(x.insegnamento);
    const cfu = ripetuto ? 0 : cfuDi(x.insegnamento);
    cfuTot += cfu;
    const conflitto = req.find(q => q.conflitto.appello.id === x.id && q.conflitto.mancanoPrima.length);
    return { x, gap, cfu, ripetuto, conflitto, cumulati: cfuTot };
  });
  const span = Math.round((dataDa(scelti.at(-1).data) - dataDa(scelti[0].data)) / 864e5);
  const STRETTO = 4;

  box.innerHTML = `
  <section class="cifre">
    <div class="cifra"><span class="etichetta-cifra">Esami</span><b class="num">${new Set(scelti.map(x => x.insegnamento)).size}</b><span>${scelti.length > visti.size ? `${scelti.length} appelli (con i secondi tentativi)` : 'appelli scelti'}</span></div>
    <div class="cifra"><span class="etichetta-cifra">CFU in gioco</span><b class="num">${cfuTot}</b><span>ogni esame contato una volta</span></div>
    <div class="cifra"><span class="etichetta-cifra">Durata</span><b class="num">${span}<small> giorni</small></b><span>dal primo all'ultimo</span></div>
    <div class="cifra accento"><span class="etichetta-cifra">Primo esame</span><b class="num">${giorniDa(scelti[0].data)}<small> giorni</small></b><span>${esc(M.siglaIns(scelti[0].insegnamento))} · ${esc(dataBreve(scelti[0].data))}</span></div>
  </section>
  <div class="cruscotto">
    <section class="foglio c-7"><div class="testa"><h2>Giorno per giorno</h2><span class="occhiello">un pallino per esame</span></div>${griglia(righe, STRETTO)}</section>
    <section class="foglio c-5"><div class="testa"><h2>Il ritmo</h2><span class="occhiello">spazio = giorni</span></div>${ritmo(righe, STRETTO)}</section>
  </div>
  <details class="piega foglio"><summary>Tabella con tutti i numeri</summary>
    <div class="tabella-scorre"><table>
      <thead><tr><th>Data</th><th>Esame</th><th class="dx">CFU</th><th class="dx">Giorni dal precedente</th><th class="dx">CFU cumulati</th><th>Note</th></tr></thead>
      <tbody>${righe.map(r => `<tr><td class="num">${esc(dataBreve(r.x.data))}</td><td>${esc(M.nomeIns(r.x.insegnamento))} <span class="piccolo grigio">${esc(r.x.nome)}</span></td>
        <td class="dx num">${r.ripetuto ? '<span class="grigio">(già contato)</span>' : r.cfu}</td><td class="dx num" ${r.gap != null && r.gap < STRETTO ? 'style="color:var(--rosso);font-weight:700"' : ''}>${r.gap ?? '—'}</td><td class="dx num">${r.cumulati}</td>
        <td>${r.x.iscrizione ? etichetta(r.x.iscrizione.testo, r.x.iscrizione.tipo) : ''} ${r.ripetuto ? etichetta('secondo tentativo') : ''} ${r.conflitto ? etichetta('propedeuticità: prima ' + r.conflitto.conflitto.mancanoPrima.map(M.siglaIns).join(', '), 'ko') : ''}</td></tr>`).join('')}</tbody>
    </table></div>
    <p class="piccolo grigio">Distanze in giorni di calendario. In rosso quelle sotto i ${STRETTO} giorni. Se scegli due appelli dello stesso esame, i CFU contano una volta sola.</p>
  </details>`;
  box.querySelectorAll('[data-ev]').forEach(b => b.onclick = () => dettaglio(b.dataset.ev));
}

// Calendario a settimane dal primo all'ultimo esame scelto. Le settimane vuote consecutive diventano una riga sola.
function griglia(righe, STRETTO) {
  const t = oggi();
  const primo = dataDa(righe[0].x.data), ultimo = dataDa(righe.at(-1).x.data);
  const inizio = new Date(primo); inizio.setDate(primo.getDate() - ((primo.getDay() + 6) % 7));
  const fine = new Date(ultimo); fine.setDate(ultimo.getDate() + (6 - ((ultimo.getDay() + 6) % 7)));
  const perGiorno = {};
  for (const r of righe) (perGiorno[r.x.data] ||= []).push(r);
  // giorni "stretti": tra due esami a meno di STRETTO giorni
  const stretti = new Set();
  righe.forEach((r, i) => { if (i && r.gap < STRETTO) { const d = dataDa(righe[i - 1].x.data); for (let k = 0; k <= r.gap; k++) { stretti.add(iso(d)); d.setDate(d.getDate() + 1); } } });
  const settimane = [];
  for (const d = new Date(inizio); d <= fine; d.setDate(d.getDate() + 7)) {
    const giorni = Array.from({ length: 7 }, (_, k) => { const g = new Date(d); g.setDate(d.getDate() + k); return iso(g); });
    settimane.push({ giorni, vuota: !giorni.some(g => perGiorno[g]) });
  }
  let h = `<div class="sett-griglia"><div class="sg-testa">${['lun', 'mar', 'mer', 'gio', 'ven', 'sab', 'dom'].map(g => `<span>${g}</span>`).join('')}</div>`;
  for (let i = 0; i < settimane.length; i++) {
    const s = settimane[i];
    if (s.vuota) {
      let j = i; while (j + 1 < settimane.length && settimane[j + 1].vuota) j++;
      const n = j - i + 1;
      h += `<div class="sg-salto">${n === 1 ? 'una settimana' : `${n} settimane`} senza esami <span class="grigio">(${esc(dataBreve(s.giorni[0]))} – ${esc(dataBreve(settimane[j].giorni[6]))})</span></div>`;
      i = j; continue;
    }
    h += `<div class="sg-riga">${s.giorni.map((g, k) => {
      const ev = perGiorno[g] || [];
      const gd = dataDa(g);
      const mese = gd.getDate() === 1 || (i === 0 && k === 0) || (k === 0 && settimane[i - 1]?.vuota) ? MESI[gd.getMonth()].slice(0, 3) : '';
      return `<div class="sg-giorno ${k >= 5 ? 'festa' : ''} ${g === t ? 'oggi' : ''} ${stretti.has(g) ? 'stretto' : ''} ${ev.length ? 'con-esame' : ''}">
        <span class="sg-n">${gd.getDate()}${mese ? ` <small>${mese}</small>` : ''}</span>
        ${ev.map(r => `<button type="button" class="sg-esame ${r.ripetuto ? 'ripetuto' : ''} ${r.conflitto ? 'conflitto' : ''}" data-ev="${esc(r.x.id)}" title="${esc(M.nomeIns(r.x.insegnamento) + ' · ' + r.x.nome + (orario(r.x) ? ' · ' + orario(r.x) : ''))}">
          <span class="pallino">${esc(M.siglaIns(r.x.insegnamento))}</span><span class="sg-cfu">${r.ripetuto ? '2° tent.' : r.cfu + ' CFU'}</span></button>`).join('')}
      </div>`;
    }).join('')}</div>`;
  }
  return h + `</div><div class="legenda" style="margin-top:8px"><span><i class="l-superato"></i>esame scelto</span><span><i class="l-ripetuto"></i>secondo tentativo</span><span><i class="l-stretto"></i>meno di ${STRETTO} giorni tra due esami</span></div>`;
}

// Gli esami uno sotto l'altro, distanziati in proporzione ai giorni che li separano.
function ritmo(righe, STRETTO) {
  const px = g => Math.max(26, Math.min(150, 26 + g * 4));
  return `<ol class="ritmo">${righe.map(r => `
    ${r.gap != null ? `<li class="r-distanza ${r.gap < STRETTO ? 'stretta' : ''}" style="height:${px(r.gap)}px"><span>${r.gap === 0 ? 'stesso giorno' : r.gap === 1 ? '1 giorno' : r.gap + ' giorni'}</span></li>` : ''}
    <li class="r-esame ${r.ripetuto ? 'ripetuto' : ''}">
      <button type="button" class="pallino" data-ev="${esc(r.x.id)}">${esc(M.siglaIns(r.x.insegnamento))}</button>
      <div><b>${esc(dataBreve(r.x.data))}</b> · ${esc(M.nomeIns(r.x.insegnamento))}
        <div class="piccolo grigio">${esc([r.x.nome, orario(r.x), r.ripetuto ? 'secondo tentativo' : r.cfu + ' CFU'].filter(Boolean).join(' · '))}${r.conflitto ? ` · <b style="color:var(--rosso)">prima ${esc(r.conflitto.conflitto.mancanoPrima.map(M.siglaIns).join(', '))}</b>` : ''}</div></div>
    </li>`).join('')}</ol>`;
}

// ---------------------------------------------------------------- settimana (solo lezioni)

// Solo le lezioni, per vedere come si incastrano. Prove e tutorati restano nelle altre viste e su Google Calendar.
function settimana(box) {
  const L = lezioni();
  if (!L.length) { box.innerHTML = nessunOrario; return; }
  const corsi = [...new Map(L.map(l => [l.sigla, l])).values()];
  const min = h => { const [a, b] = String(h).split(':').map(Number); return a * 60 + (b || 0); };
  const ore = L.reduce((s, l) => s + (min(l.ora_fine || l.ora_inizio) - min(l.ora_inizio)) / 60, 0);
  box.innerHTML = `<section class="foglio"><div class="testa"><h2>La settimana tipo</h2><span class="occhiello">${L.length} lezioni · ${num(ore, 0)} ore</span></div>
    ${grigliaSettimana(L)}
    <div class="legenda">${corsi.map(l => `<span><b class="sigla">${esc(l.sigla)}</b> ${esc(l.nome)}</span>`).join('')}</div>
    ${notaAggiornato()}</section>`;
}

let ridisegnaFn = null;
function ridisegna() {
  const main = document.getElementById('vista');
  const modo = (location.hash.match(/#\/calendario\/(\w+)/) || [])[1] || 'agenda';
  const y = window.scrollY;
  vista(main, [modo]);
  window.scrollTo(0, y);
}
export { ridisegnaFn };
