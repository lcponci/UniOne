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
