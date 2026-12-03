// Azioni usate in più pagine: iscrizione, esito di una prova, scadenze, appelli.

import * as dati from './dati.js';
import { esc, notifica, finestra, conferma, si, numero, dataMedia, oggi } from './ui.js';
import { nomeIns } from './modello.js';

export function gestisciAzione(azione, d) {
  switch (azione) {
    case 'iscritto': return segna('appelli', d.id, { iscritto: si(d.valore ?? 'sì') ? 'sì' : 'no' }, d.valore === 'no' ? 'Tolta l\'iscrizione' : 'Segnato: iscritto');
    case 'scelto': return segna('appelli', d.id, { scelto: d.valore === 'no' ? 'no' : 'sì' }, d.valore === 'no' ? 'Tolto dagli appelli scelti' : 'Aggiunto agli appelli scelti');
    case 'scadenza': return segna('scadenze', d.id, { fatto: 'sì' }, 'Scadenza segnata come fatta');
    case 'esito': return dialogoEsito(d.id);
    case 'appello': return dialogoAppello(d.id || null, d.insegnamento || '');
    case 'appelli': return dialogoAppelli(d.insegnamento || '');
  }
}

function segna(tabella, id, valori, testo) {
  const r = dati.riga(tabella, id);
  if (!r) return;
  const desc = `${testo}: ${r.titolo || (nomeIns(r.insegnamento) + ' ' + (r.data || ''))}`;
  const voce = dati.modifica([{ t: 'riga', tabella, id, valori }], desc);
  notifica(testo + '.', { annulla: () => dati.annulla(voce) });
}

const nuovoId = prefisso => `${prefisso}-${Date.now().toString(36)}`;

// Esito di una prova legata a un appello del calendario
export function dialogoEsito(idAppello) {
  const a = dati.riga('appelli', idAppello);
  if (!a) return;
  const d = finestra(`<h2>Com'è andata?</h2>
    <p class="grigio">${esc(nomeIns(a.insegnamento))} · ${esc(a.nome)} · ${esc(dataMedia(a.data))}</p>
    <form class="campi" id="f-esito">
      <label class="campo largo">Esito
        <select name="esito">
          <option value="superata">Superata</option><option value="non_superata">Non superata</option>
          <option value="ritirato">Mi sono ritirato</option><option value="assente">Non sono andato</option><option value="in_attesa">Aspetto i risultati</option>
        </select></label>
      <label class="campo">Punteggio<input name="punteggio" type="number" step="0.25"></label>
      <label class="campo">Su (massimo)<input name="massimo" type="number" step="0.5" placeholder="30"></label>
      <label class="campo">Voto proposto (in trentesimi)<input name="voto" type="number" min="0" max="31" step="1"></label>
      <label class="campo largo">Note<input name="note" type="text" placeholder="es. orale facoltativo, scadenza per rifiutare…"></label>
      <p class="piccolo grigio campo largo">Se c'è un voto proposto da accettare o rifiutare, UniOne ti mostrerà i numeri per decidere.</p>
      <div class="azioni"><button class="btn">Salva</button><button class="btn secondario" type="button" data-chiudi>Annulla</button></div>
    </form>`);
  d.querySelector('[data-chiudi]').onclick = () => d.close();
  d.querySelector('form').onsubmit = e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const v = k => String(f.get(k) || '').trim().replace('.', ',');
    const id = nuovoId(a.insegnamento);
    const tipo = a.tipo === 'parziale' ? 'parziale' : a.tipo === 'test' ? 'test' : a.tipo === 'orale' ? 'orale' : 'appello';
    dati.modifica([{ t: 'riga', tabella: 'prove', id, valori: { insegnamento: a.insegnamento, appello: a.id, tipo, nome: a.nome, data: a.data, punteggio: v('punteggio'), massimo: v('massimo'), voto: v('voto'), esito: f.get('esito'), decisione: '', note: v('note') } }],
      `Esito: ${nomeIns(a.insegnamento)}, ${a.nome} del ${a.data}`);
    d.close();
    if (f.get('esito') === 'superata' && v('voto')) location.hash = `#/decidi/${id}`;
    else notifica('Esito salvato nell\'archivio.');
  };
}

// Nuovo appello o modifica di uno esistente
export function dialogoAppello(id, insegnamento = '') {
  const a = id ? dati.riga('appelli', id) : null;
  const piano = dati.tabella('piano').filter(r => r.tipo !== 'integrato' && r.valutazione !== 'idoneita' || r.tipo === 'idoneita');
  const val = k => esc(a?.[k] ?? '');
  const d = finestra(`<h2>${a ? 'Modifica' : 'Aggiungi'} un appello</h2>
    <form class="campi">
      <label class="campo largo">Insegnamento<select name="insegnamento" required>${piano.map(r => `<option value="${esc(r.id)}" ${(a?.insegnamento || insegnamento) === r.id ? 'selected' : ''}>${esc(r.nome)}</option>`).join('')}</select></label>
      <label class="campo">Tipo<select name="tipo">${['appello', 'parziale', 'test', 'orale', 'tutorato', 'altro'].map(t => `<option ${a?.tipo === t ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <label class="campo">Nome<input name="nome" type="text" value="${val('nome') || 'Appello'}" required></label>
      <label class="campo">Data<input name="data" type="date" value="${val('data')}" required></label>
      <label class="campo">Inizio<input name="ora_inizio" type="time" value="${val('ora_inizio')}"></label>
      <label class="campo">Fine<input name="ora_fine" type="time" value="${val('ora_fine')}"></label>
      <label class="campo">Aula<input name="aula" type="text" value="${val('aula')}"></label>
      <label class="campo">Sede<input name="sede" type="text" value="${val('sede')}"></label>
      <label class="campo">Iscrizioni dal<input name="iscrizione_apre" type="date" value="${val('iscrizione_apre')}"></label>
      <label class="campo">Iscrizioni fino al<input name="iscrizione_chiude" type="date" value="${val('iscrizione_chiude')}"></label>
      <label class="campo">Dove ci si iscrive<input name="iscrizione_dove" type="text" value="${val('iscrizione_dove')}" placeholder="Gestione carriera, Moodle…"></label>
      <label class="campo spunta"><input name="iscrizione_stimata" type="checkbox" ${si(a?.iscrizione_stimata) ? 'checked' : ''}> date d'iscrizione stimate</label>
      <label class="campo">Stato<select name="stato">${['confermato', 'provvisorio', 'annullato'].map(t => `<option ${a?.stato === t ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <label class="campo largo">Fonte<input name="fonte" type="text" value="${esc(a?.fonte || '')}" placeholder="es. Moodle, sito del corso"></label>
      <label class="campo largo">Note<input name="note" type="text" value="${val('note')}"></label>
      <div class="azioni"><button class="btn">Salva</button><button class="btn secondario" type="button" data-chiudi>Annulla</button>
      ${a ? '<button class="btn secondario" type="button" data-elimina style="margin-left:auto">Elimina</button>' : ''}</div>
    </form>`);
  d.querySelector('[data-chiudi]').onclick = () => d.close();
  d.querySelector('[data-elimina]')?.addEventListener('click', async () => {
    d.close();
    if (await conferma('Eliminare l\'appello?', `<p>${esc(nomeIns(a.insegnamento))}, ${esc(a.nome)} del ${esc(dataMedia(a.data))}. Lo puoi recuperare dallo storico dei dati.</p>`, { si: 'Elimina', pericolo: true })) {
      const voce = dati.modifica([{ t: 'elimina', tabella: 'appelli', id: a.id }], `Eliminato l'appello ${a.id}`);
      notifica('Appello eliminato.', { annulla: () => dati.annulla(voce) });
    }
  });
  d.querySelector('form').onsubmit = e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const valori = {};
    for (const k of ['insegnamento', 'tipo', 'nome', 'data', 'ora_inizio', 'ora_fine', 'aula', 'sede', 'iscrizione_apre', 'iscrizione_chiude', 'iscrizione_dove', 'stato', 'note']) valori[k] = String(f.get(k) || '').trim();
    valori.iscrizione_stimata = f.get('iscrizione_stimata') ? 'sì' : 'no';
    if (!a) { valori.iscritto = 'no'; valori.scelto = 'no'; }
    const fonte = String(f.get('fonte') || '').trim();
    if (fonte) valori.fonte = fonte;
    const nid = a?.id || nuovoId(valori.insegnamento);
    dati.modifica([{ t: 'riga', tabella: 'appelli', id: nid, valori, fonte: fonte || 'Inserito a mano in UniOne' }], `${a ? 'Modificato' : 'Aggiunto'} appello: ${nomeIns(valori.insegnamento)} ${valori.data}`);
    d.close();
    notifica(a ? 'Appello aggiornato.' : 'Appello aggiunto al calendario.');
  };
}

// Registra la decisione su un voto proposto
export function registraDecisione(idProva, decisione) {
  const p = dati.riga('prove', idProva);
  if (!p) return;
  const ops = [{ t: 'riga', tabella: 'prove', id: p.id, valori: { decisione } }];
  if (decisione === 'accettato') {
    const ins = dati.riga('piano', p.insegnamento);
    const v = Math.round(numero(p.voto));
    const lode = v > 30;
    ops.push({ t: 'riga', tabella: 'libretto', id: `l-${p.id}`, valori: { insegnamento: p.insegnamento, voto: String(Math.min(30, v)), lode: lode ? 'sì' : 'no', idoneo: '', data: p.data || oggi(), stato: ins?.tipo === 'modulo' ? 'modulo_superato' : 'accettato', prova: p.id, note: 'Accettato in UniOne: da verbalizzare' } });
  }
  const voce = dati.modifica(ops, `${decisione === 'accettato' ? 'Accettato' : 'Rifiutato'} ${p.voto} in ${nomeIns(p.insegnamento)}`);
  notifica(decisione === 'accettato' ? 'Voto accettato: è nella tua carriera (da verbalizzare).' : 'Voto rifiutato: resta nell\'archivio.', { annulla: () => dati.annulla(voce) });
}

// ---------------------------------------------------------------- più appelli insieme

// Le parti comuni si scrivono una volta; ogni riga ha solo data, orario e aula.
// Le righe si possono incollare da Excel o da un elenco (una data per riga).
export function dialogoAppelli(insegnamento = '') {
  const piano = dati.tabella('piano').filter(r => r.tipo !== 'integrato' && r.valutazione !== 'idoneita' || r.tipo === 'idoneita');
  const riga = (r = {}) => `<tr>
    <td><input type="date" name="data" value="${esc(r.data || '')}" aria-label="Data"></td>
    <td><input type="time" name="ora_inizio" value="${esc(r.ora_inizio || '')}" aria-label="Inizio"></td>
    <td><input type="time" name="ora_fine" value="${esc(r.ora_fine || '')}" aria-label="Fine"></td>
    <td><input type="text" name="aula" value="${esc(r.aula || '')}" aria-label="Aula" style="width:100%"></td>
    <td><button type="button" class="link" data-togli aria-label="Togli la riga">✕</button></td></tr>`;
  const d = finestra(`<h2>Aggiungi appelli</h2>
    <p class="piccolo grigio" style="margin:0">Scrivi una volta sola quello che è uguale per tutti; poi una riga per appello. Puoi anche passare il testo del professore a Claude con <b>/aggiorna</b>.</p>
    <form class="sezione" style="gap:12px">
      <fieldset class="campi" style="border:1px solid var(--filetto);border-radius:6px;padding:10px 12px">
        <legend class="piccolo" style="padding:0 6px;font-weight:700">Uguale per tutti</legend>
        <label class="campo largo">Insegnamento<select name="insegnamento" required>${piano.map(r => `<option value="${esc(r.id)}" ${insegnamento === r.id ? 'selected' : ''}>${esc(r.nome)}</option>`).join('')}</select></label>
        <label class="campo">Tipo<select name="tipo">${['appello', 'parziale', 'test', 'orale', 'tutorato', 'altro'].map(t => `<option>${t}</option>`).join('')}</select></label>
        <label class="campo">Nome<input name="nome" type="text" value="Appello" required></label>
        <label class="campo">Orario di solito<input name="ora_tipo" type="text" placeholder="09:00-12:00" style="width:9em"></label>
        <label class="campo">Aula di solito<input name="aula_tipo" type="text" placeholder="Aula Magna"></label>
        <label class="campo">Dove ci si iscrive<input name="iscrizione_dove" type="text" value="Gestione carriera"></label>
        <label class="campo">Iscrizioni: aprono<span style="display:flex;gap:6px;align-items:center"><input name="apre" type="number" min="0" max="90" placeholder="—" style="width:5em"> giorni prima</span></label>
        <label class="campo">e chiudono<span style="display:flex;gap:6px;align-items:center"><input name="chiude" type="number" min="0" max="60" placeholder="—" style="width:5em"> giorni prima</span></label>
        <label class="campo spunta"><input name="iscrizione_stimata" type="checkbox"> date d'iscrizione stimate</label>
        <label class="campo">Stato<select name="stato"><option>confermato</option><option>provvisorio</option></select></label>
        <label class="campo largo">Fonte<input name="fonte" type="text" placeholder="es. email del prof, Moodle"></label>
      </fieldset>
      <div class="tabella-scorre"><table class="righe-appelli">
        <thead><tr><th>Data</th><th>Inizio</th><th>Fine</th><th>Aula</th><th></th></tr></thead>
        <tbody>${riga()}${riga()}${riga()}</tbody></table></div>
      <div class="azioni"><button class="btn secondario piccolo" type="button" data-agg>+ riga</button><button class="btn secondario piccolo" type="button" data-incolla>Incolla da Excel o da un elenco</button></div>
      <div data-zona-incolla hidden class="sezione" style="gap:6px">
        <label class="campo largo">Una riga per appello: data, poi (se c'è) orario e aula. Va bene «14/01/2027 9:00-12:00 Aula Magna» o tre colonne copiate da Excel.
          <textarea name="incolla" rows="5" placeholder="14/01/2027	09:00-12:00	Aula Magna&#10;04/02/2027	09:00-12:00	Aula 3"></textarea></label>
        <div class="azioni"><button class="btn piccolo" type="button" data-leggi>Metti nelle righe</button><span class="piccolo grigio" data-esito-incolla></span></div>
      </div>
      <div class="azioni"><button class="btn" data-salva>Salva</button><button class="btn secondario" type="button" data-chiudi>Annulla</button></div>
    </form>`);
  d.style.maxWidth = 'min(760px, calc(100vw - 24px))';
  const form = d.querySelector('form');
  const corpo = d.querySelector('tbody');
  const aggiornaConteggio = () => { const n = [...corpo.querySelectorAll('[name="data"]')].filter(i => i.value).length; d.querySelector('[data-salva]').textContent = n ? `Salva ${n === 1 ? '1 appello' : n + ' appelli'}` : 'Salva'; };
  corpo.addEventListener('input', aggiornaConteggio);
  corpo.addEventListener('click', e => { if (e.target.closest('[data-togli]')) { e.target.closest('tr').remove(); aggiornaConteggio(); } });
  d.querySelector('[data-agg]').onclick = () => corpo.insertAdjacentHTML('beforeend', riga());
  d.querySelector('[data-chiudi]').onclick = () => d.close();
  d.querySelector('[data-incolla]').onclick = () => { const z = d.querySelector('[data-zona-incolla]'); z.hidden = !z.hidden; if (!z.hidden) z.querySelector('textarea').focus(); };
  d.querySelector('[data-leggi]').onclick = () => {
    const lette = leggiElenco(form.incolla.value);
    for (const tr of [...corpo.querySelectorAll('tr')]) if (!tr.querySelector('[name="data"]').value) tr.remove();
    corpo.insertAdjacentHTML('beforeend', lette.righe.map(riga).join(''));
    d.querySelector('[data-esito-incolla]').textContent = `${lette.righe.length} righe lette${lette.scartate.length ? `; non capite: ${lette.scartate.map(s => `«${s.slice(0, 30)}»`).join(', ')}` : ''}.`;
    aggiornaConteggio();
  };
  form.onsubmit = e => {
    e.preventDefault();
    const f = new FormData(form);
    const comune = k => String(f.get(k) || '').trim();
    const [oi, of] = comune('ora_tipo').split(/\s*[-–]\s*/);
    const apre = numero(comune('apre')), chiude = numero(comune('chiude'));
    const ins = comune('insegnamento');
    const righe = [...corpo.querySelectorAll('tr')].map(tr => Object.fromEntries([...tr.querySelectorAll('input')].map(i => [i.name, i.value.trim()]))).filter(r => r.data);
    if (!righe.length) { notifica('Scrivi almeno una data.'); return; }
    const meno = (data, g) => { const x = new Date(data + 'T12:00:00'); x.setDate(x.getDate() - g); return x.toISOString().slice(0, 10); };
    const base = Date.now();
    const ops = righe.map((r, i) => ({
      t: 'riga', tabella: 'appelli', id: `${ins}-${(base + i).toString(36)}`, fonte: comune('fonte') || 'Inserito a mano in UniOne',
      valori: {
        insegnamento: ins, tipo: comune('tipo'), nome: comune('nome') || 'Appello', data: r.data,
        ora_inizio: r.ora_inizio || oi || '', ora_fine: r.ora_fine || of || '', aula: r.aula || comune('aula_tipo'), sede: '',
        iscrizione_apre: apre != null ? meno(r.data, apre) : '', iscrizione_chiude: chiude != null ? meno(r.data, chiude) : '',
        iscrizione_dove: comune('iscrizione_dove'), iscrizione_stimata: f.get('iscrizione_stimata') ? 'sì' : 'no',
        stato: comune('stato'), iscritto: 'no', scelto: 'no', note: '',
      },
    }));
    dati.modifica(ops, `Aggiunti ${ops.length} appelli: ${nomeIns(ins)}`);
    d.close();
    notifica(`${ops.length === 1 ? 'Aggiunto 1 appello' : `Aggiunti ${ops.length} appelli`} di ${nomeIns(ins)}.`);
  };
}

// Legge un elenco incollato: date (14/01/2027, 14-1-27, 2027-01-14, «14 gennaio 2027»), orari (9:00-12:00 o 9-12), aula (il resto).
const MESI_NOMI = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
export function leggiElenco(testo) {
  const righe = [], scartate = [];
  for (const grezza of String(testo || '').split(/\r?\n/)) {
    const l = grezza.trim();
    if (!l) continue;
    let data = null, resto = l;
    let m = l.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (m) data = [m[1], m[2], m[3]];
    if (!data && (m = l.match(/(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})/))) data = [m[3].length === 2 ? '20' + m[3] : m[3], m[2], m[1]];
    if (!data && (m = l.toLowerCase().match(/(\d{1,2})\s+(gen|feb|mar|apr|mag|giu|lug|ago|set|ott|nov|dic)[a-z]*\.?\s+(\d{4})/))) data = [m[3], String(MESI_NOMI.indexOf(m[2]) + 1), m[1]];
    if (!data) { scartate.push(l); continue; }
    resto = resto.replace(m[0], ' ');
    const iso = `${data[0]}-${String(data[1]).padStart(2, '0')}-${String(data[2]).padStart(2, '0')}`;
    const ora = h => { const [a, b = '00'] = h.replace('.', ':').split(':'); return `${String(a).padStart(2, '0')}:${String(b).padStart(2, '0')}`; };
    let ora_inizio = '', ora_fine = '';
    const o = resto.match(/(?:ore\s*)?(\d{1,2}(?:[:.]\d{2})?)\s*[-–]\s*(\d{1,2}(?:[:.]\d{2})?)/i) || resto.match(/(?:ore\s*)(\d{1,2}(?:[:.]\d{2})?)/i) || resto.match(/\b(\d{1,2}[:.]\d{2})\b/);
    if (o) { ora_inizio = ora(o[1]); ora_fine = o[2] ? ora(o[2]) : ''; resto = resto.replace(o[0], ' '); }
    const aula = resto.trim().replace(/^(lun|mar|mer|gio|ven|sab|dom)[a-zì]*\.?(?=[\s,;]|$)/i, '').replace(/^[\s\t;,·-]+|[\s\t;,·-]+$/g, '').replace(/\s*[\t;]\s*/g, ' ').replace(/\s{2,}/g, ' ').trim();
    righe.push({ data: iso, ora_inizio, ora_fine, aula });
  }
  return { righe, scartate };
}
