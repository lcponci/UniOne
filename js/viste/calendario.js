// Calendario: mese, agenda con selezione multipla (→ Google Calendar / .ics), strumento della sessione.

import { esc, num, MESI, dataDa, iso, oggi, dataBreve, dataMedia, orario, quando, etichetta, si, notifica, finestra, giorniDa, numero, plurale } from '../ui.js';
import * as M from '../modello.js';
import * as dati from '../dati.js';
import { descriviEvento } from '../calendario/eventi.js';
import { scaricaIcs } from '../calendario/ics.js';
import * as gcal from '../calendario/gcal.js';
import { dialogoAppello } from '../azioni.js';

const st = {
  mese: null,
  nascosti: new Set(),
  tutorati: true,
  passati: false,
  selezione: new Set(),
  promemoria: false,
};

export function vista(main, [modo = 'agenda']) {
  if (!st.mese) st.mese = oggi().slice(0, 7);
  const tutti = M.appelli();
  const insegnamenti = [...new Set(tutti.map(a => a.insegnamento))];
  const filtrati = tutti.filter(a => !st.nascosti.has(a.insegnamento) && (st.tutorati || a.tipo !== 'tutorato'));

  main.innerHTML = `
  <header class="titolo-pagina">
    <span class="occhiello">Appelli, parziali, tutorati, iscrizioni</span>
    <div class="titolo-riga"><h1>Calendario</h1>
      <div class="azioni"><button class="btn" type="button" data-azione="appello">Aggiungi un appello</button></div></div>
  </header>
  <nav class="linguette" aria-label="Viste del calendario">${[['agenda', 'Agenda'], ['mese', 'Mese'], ['sessione', 'La mia sessione']].map(([id, n]) => `<a href="#/calendario/${id}" aria-current="${id === modo}">${n}</a>`).join('')}</nav>
  ${modo !== 'sessione' ? `<div class="azioni sans" role="group" aria-label="Filtri">
    ${insegnamenti.map(i => `<button type="button" class="et ${st.nascosti.has(i) ? '' : 'blu'}" data-filtro="${esc(i)}" aria-pressed="${!st.nascosti.has(i)}">${esc(M.siglaIns(i))}</button>`).join('')}
    <button type="button" class="et ${st.tutorati ? 'blu' : ''}" data-tutorati aria-pressed="${st.tutorati}">Tutorati</button>
    ${modo === 'agenda' ? `<button type="button" class="link" data-passati>${st.passati ? 'Nascondi i passati' : 'Mostra anche i passati'}</button>` : ''}
  </div>` : ''}
  <div id="cal"></div>
  <div id="barra"></div>`;

  const box = main.querySelector('#cal');
  if (modo === 'mese') mese(box, filtrati);
  else if (modo === 'sessione') sessione(box);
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
  let h = '<div class="agenda">', cur = '';
  for (const a of vis) {
    const m = a.data.slice(0, 7);
    if (m !== cur) { cur = m; h += `<div class="agenda-mese">${MESI[+m.slice(5) - 1]} ${m.slice(0, 4)}</div>`; }
    const sel = st.selezione.has(a.id);
    h += `<div class="voce-agenda ${a.passato ? 'passata' : ''} ${sel ? 'selezionata' : ''}">
      ${a.tipo !== 'tutorato' ? `<input type="checkbox" data-sel="${esc(a.id)}" ${sel ? 'checked' : ''} aria-label="Seleziona ${esc(M.nomeIns(a.insegnamento))} del ${esc(dataMedia(a.data))}">` : '<span></span>'}
      <div class="data"><b>${+a.data.slice(8)}</b><small>${esc(dataBreve(a.data).split(' ')[0])}</small></div>
      <div class="info">
        <span class="t"><span class="sigla">${esc(M.siglaIns(a.insegnamento))}</span> ${esc(M.nomeIns(a.insegnamento))} · ${esc(a.nome)}</span>
        <span class="m">${esc([orario(a), a.aula, a.sede, a.passato ? '' : quando(a.data)].filter(Boolean).join(' · '))}</span>
        <span class="azioni">
          ${a.iscrizione ? etichetta(a.iscrizione.testo, a.iscrizione.tipo) : ''}
          ${si(a.scelto) ? etichetta('scelto', 'blu') : ''}
          ${a.stato === 'provvisorio' ? etichetta('data provvisoria', 'att') : ''}
          ${a.gcal_id ? etichetta('su Google Calendar') : ''}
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
      ${ev.map(x => `<button type="button" class="ev ${x.tipo} ${si(x.scelto) ? 'scelto' : ''} ${x.passato ? 'passato' : ''} ${x.stato === 'provvisorio' ? 'provvisorio' : ''}" data-ev="${esc(x.id)}" title="${esc(M.nomeIns(x.insegnamento) + ' · ' + x.nome)}"><b>${esc(M.siglaIns(x.insegnamento))}</b><span>${esc(x.nome)}</span></button>`).join('')}
      ${chiusure.map(x => `<button type="button" class="ev iscr" data-ev="${esc(x.id)}" title="Ultimo giorno d'iscrizione: ${esc(M.nomeIns(x.insegnamento))}">⏷<span>iscr. ${esc(M.siglaIns(x.insegnamento))}</span></button>`).join('')}
    </div>`;
  }
  h += '</div><div class="legenda" style="margin-top:8px"><span><i class="l-sessione"></i>sessione d\'esame</span><span><i class="l-superato"></i>appello scelto</span><span><i class="l-iscr"></i>ultimo giorno d\'iscrizione</span></div>';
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
      ${a.tipo !== 'tutorato' ? `<button class="btn" data-x="sel">${sel ? 'Togli dalla selezione' : 'Seleziona'}</button>` : ''}
      ${!a.passato && a.tipo !== 'tutorato' ? `<button class="btn secondario" data-x="scelto">${si(a.scelto) ? 'Tolgo dai scelti' : 'Lo scelgo per la sessione'}</button>` : ''}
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
    <span><b>${plurale(n, 'appello selezionato', 'appelli selezionati')}</b></span>
    <label class="spunta sans" style="color:inherit;font-size:.85rem"><input type="checkbox" data-promemoria ${st.promemoria ? 'checked' : ''}> anche promemoria iscrizione</label>
    <div class="azioni">
      <button class="btn" type="button" data-gcal style="background:var(--foglio);color:var(--inchiostro);border-color:var(--foglio)">Aggiungi a Google Calendar</button>
      <button class="btn secondario" type="button" data-ics>Scarica .ics</button>
      <button class="btn secondario" type="button" data-scegli>Segna come scelti</button>
      <button class="btn secondario" type="button" data-svuota>Annulla selezione</button>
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
    box.innerHTML = `<div class="riquadro"><p>Non hai ancora scelto appelli. Nell'<a href="#/calendario/agenda">agenda</a> seleziona quelli che pensi di fare e premi <b>Segna come scelti</b> (oppure «Lo scelgo» dal dettaglio). Qui vedrai distanze e CFU: l'organizzazione la decidi tu.</p></div>`;
    return;
  }
  const da = dataDa(scelti[0].data), a = dataDa(scelti.at(-1).data);
  const span = Math.max(1, (a - da) / 864e5);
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
  const pos = s => ((dataDa(s) - da) / 864e5 / span) * 92 + 4;

  box.innerHTML = `
  <section class="cifre">
    <div class="cifra"><b class="num">${new Set(scelti.map(x => x.insegnamento)).size}</b><span>esami scelti</span></div>
    <div class="cifra"><b class="num">${cfuTot}</b><span>CFU in gioco</span></div>
    <div class="cifra"><b class="num">${Math.round(span)}</b><span>giorni dal primo all'ultimo</span></div>
    <div class="cifra"><b class="num">${giorniDa(scelti[0].data)}</b><span>giorni al primo</span></div>
  </section>
  <section class="foglio">
    <h2>Linea del tempo</h2>
    <div class="tabella-scorre"><div style="min-width:${Math.max(560, scelti.length * 90)}px;padding:0 30px 36px">
      <div class="sessione-linea">
        ${righe.map((r, i) => `<div class="sessione-punto" style="left:${pos(r.x.data)}%;bottom:${-7}px"><span class="s" style="transform:translateY(${-(i % 2) * 34}px)">${esc(M.siglaIns(r.x.insegnamento))} · ${r.cfu || '—'} CFU</span><span class="grigio" style="transform:translateY(${-(i % 2) * 34}px)">${esc(dataBreve(r.x.data))}</span><i></i></div>`).join('')}
        ${righe.slice(1).map((r, i) => `<span class="sessione-distanza ${r.gap < 4 ? 'stretta' : ''}" style="left:${(pos(r.x.data) + pos(righe[i].x.data)) / 2}%;bottom:-26px">${r.gap} gg</span>`).join('')}
      </div>
    </div></div>
    <div style="height:24px"></div>
    <div class="tabella-scorre"><table>
      <thead><tr><th>Data</th><th>Esame</th><th class="dx">CFU</th><th class="dx">Giorni dal precedente</th><th class="dx">CFU cumulati</th><th>Note</th></tr></thead>
      <tbody>${righe.map(r => `<tr><td class="num">${esc(dataBreve(r.x.data))}</td><td>${esc(M.nomeIns(r.x.insegnamento))} <span class="piccolo grigio">${esc(r.x.nome)}</span></td>
        <td class="dx num">${r.ripetuto ? '<span class="grigio">(già contato)</span>' : r.cfu}</td><td class="dx num" ${r.gap != null && r.gap < 4 ? 'style="color:var(--rosso);font-weight:700"' : ''}>${r.gap ?? '—'}</td><td class="dx num">${r.cumulati}</td>
        <td>${r.x.iscrizione ? etichetta(r.x.iscrizione.testo, r.x.iscrizione.tipo) : ''} ${r.ripetuto ? etichetta('secondo tentativo') : ''} ${r.conflitto ? etichetta('propedeuticità: prima ' + r.conflitto.conflitto.mancanoPrima.map(M.siglaIns).join(', '), 'ko') : ''}</td></tr>`).join('')}</tbody>
    </table></div>
    <p class="piccolo grigio">Distanze in giorni di calendario. In rosso quelle sotto i 4 giorni. Se scegli due appelli dello stesso esame, i CFU contano una volta sola.</p>
  </section>`;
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
