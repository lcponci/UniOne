// Quello che le pagine mostrano, ricavato dai dati: carriera, appelli con lo stato
// delle iscrizioni, avvisi, requisiti. Nessun dato è scritto qui dentro.

import * as dati from './dati.js';
import { carriera } from './calcoli/carriera.js';
import { numero, si } from './csv.js';
import { oggi, giorniDa, piuGiorni, annoAccademico } from './ui.js';

export function percorso() {
  const p = dati.tabella('percorsi');
  return p.find(x => x.stato === 'in_corso') || p[0] || null;
}
export const regolamentoLaurea = () => dati.json(percorso()?.regolamento_laurea);
export const insegnamento = id => dati.riga('piano', id);
export const nomeIns = id => insegnamento(id)?.nome || id;
export const siglaIns = id => { const r = insegnamento(id); return r?.sigla || r?.nome?.slice(0, 3) || id; };

let memo = { chiave: null, valore: null };
// La carriera del percorso attivo (ricalcolata solo quando i dati cambiano)
export function carrieraAttuale() {
  const chiave = dati.file('libretto.csv') + '|' + dati.file('piano.csv') + '|' + (percorso()?.id || '');
  if (memo.chiave === chiave) return memo.valore;
  const regole = {};
  for (const r of dati.tabella('piano')) if (r.regole) regole[r.regole] = dati.json(r.regole);
  const lodeVale = regolamentoLaurea()?.media?.lode_vale ?? 30;
  memo = { chiave, valore: carriera(dati.tutto(), { percorso: percorso()?.id, lodeVale, regole }) };
  return memo.valore;
}

// ---------------------------------------------------------------- appelli

export function statoIscrizione(a) {
  if (a.tipo === 'tutorato') return null;
  const apre = a.iscrizione_apre, chiude = a.iscrizione_chiude;
  const stimata = si(a.iscrizione_stimata);
  if (si(a.iscritto)) return { codice: 'iscritto', testo: 'Iscritto', tipo: 'ok' };
  if (!apre && !chiude) return a.iscrizione_dove ? { codice: 'nd', testo: `Iscrizione su ${a.iscrizione_dove}`, tipo: '' } : null;
  const t = oggi();
  const circa = stimata ? 'circa ' : '';
  if (apre && t < apre) return { codice: 'futura', testo: `Iscrizioni dal ${circa}${dataCorta(apre)}`, tipo: '', giorni: giorniDa(apre) };
  if (chiude && t <= chiude) return { codice: 'aperta', testo: `Iscriviti entro ${circa}${dataCorta(chiude)}`, tipo: giorniDa(chiude) <= 3 ? 'ko' : 'att', giorni: giorniDa(chiude) };
  if (chiude) return { codice: 'chiusa', testo: 'Iscrizioni chiuse', tipo: '' };
  return null;
}
const dataCorta = s => { const [a, m, g] = s.split('-'); return `${+g}/${+m}`; };

export function appelli({ conTutorati = true } = {}) {
  return dati.tabella('appelli')
    .filter(a => a.stato !== 'annullato' && (conTutorati || a.tipo !== 'tutorato'))
    .map(a => ({ ...a, ins: insegnamento(a.insegnamento), iscrizione: statoIscrizione(a), passato: a.data < oggi() }))
    .sort((x, y) => (x.data + (x.ora_inizio || '') < y.data + (y.ora_inizio || '') ? -1 : 1));
}

// Appelli futuri di un insegnamento (per contare i tentativi rimasti); per un modulo anche quelli del suo integrato
export function appelliRimasti(idIns, entro = null) {
  const t = oggi();
  const padre = insegnamento(idIns)?.modulo_di;
  return dati.tabella('appelli').filter(a => (a.insegnamento === idIns || (padre && a.insegnamento === padre)) && a.tipo === 'appello' && a.stato !== 'annullato' && a.data > t && (!entro || a.data <= entro))
    .sort((a, b) => (a.data < b.data ? -1 : 1));
}

export function fineAnnoAccademico() {
  const t = oggi();
  const s = dati.tabella('sessioni').filter(x => x.fine >= t).sort((a, b) => (a.fine < b.fine ? -1 : 1));
  if (!s.length) return null;
  const aa = s[0].anno_accademico;
  return s.filter(x => x.anno_accademico === aa).map(x => x.fine).sort().at(-1);
}

// ---------------------------------------------------------------- voti da decidere

export function votiDaDecidere() {
  return dati.tabella('prove').filter(p => p.esito === 'superata' && !p.decisione && numero(p.voto) != null && !dati.tabella('libretto').some(l => l.prova === p.id));
}

// ---------------------------------------------------------------- cose ignorate (requisiti e scadenze che non interessano)

export const NOMI_CATEGORIE = { tasse: 'Tasse', dsu: 'Borsa DSU', iscrizione: 'Iscrizione e sbarramenti', piano_studi: 'Piano di studi', tirocinio: 'Tirocinio', tesi: 'Tesi', propedeuticita: 'Propedeuticità', altro: 'Altro' };
export const categoriaDi = r => r.categoria || (r.tipo === 'propedeuticita' ? 'propedeuticita' : 'altro');
export const categorieIgnorate = () => new Set(String(dati.riga('preferenze', 'ignora_categorie')?.valore || '').split(',').map(x => x.trim()).filter(Boolean));
// Ignorato: la voce stessa (colonna «ignorato») oppure tutta la sua categoria.
export const ignorato = r => si(r.ignorato) || categorieIgnorate().has(categoriaDi(r));

// ---------------------------------------------------------------- CFU ed esami per anno

// Per anno del piano (1°, 2°, 3°): CFU ed esami superati su quelli previsti.
// Come il totale di Carriera: un esame integrato conta quando è superato per intero (i moduli già fatti sono in «moduliFatti»).
export function perAnno() {
  const C = carrieraAttuale();
  const anni = [...new Set(C.esami.map(e => e.anno))].sort();
  return anni.map(anno => {
    const lista = C.esami.filter(e => e.anno === anno);
    const cfuTot = lista.reduce((s, e) => s + e.cfu, 0);
    const cfuFatti = lista.filter(e => e.stato === 'superato').reduce((s, e) => s + e.cfu, 0);
    const moduliFatti = lista.filter(e => e.stato !== 'superato').reduce((s, e) => s + e.moduli.filter(m => m.superato).reduce((t, m) => t + m.cfu, 0), 0);
    return { anno, cfuTot, cfuFatti, moduliFatti, esamiTot: lista.length, esamiFatti: lista.filter(e => e.stato === 'superato').length };
  });
}

// CFU acquisiti nell'anno accademico di una data (criterio di borsa DSU e tasse).
export function cfuNellAnnoAccademico(data = oggi()) {
  const aa = annoAccademico(data);
  const C = carrieraAttuale();
  let cfu = 0;
  for (const e of C.esami) {
    if (e.moduli.length) { for (const m of e.moduli) if (m.superato && m.data && annoAccademico(m.data) === aa) cfu += m.cfu; }
    else if (e.stato === 'superato' && e.data && annoAccademico(e.data) === aa) cfu += e.cfu;
  }
  return { aa, cfu };
}

// ---------------------------------------------------------------- requisiti

// CFU validi a una certa data. integratiCompleti: i CFU degli integrati contano solo se tutti i moduli sono superati.
export function cfuAlla(data, { integratiCompleti = false } = {}) {
  const M = carrieraAttuale();
  let cfu = 0;
  for (const e of M.esami) {
    if (e.tipo === 'integrato') {
      const fatti = e.moduli.filter(m => m.superato && m.data && m.data <= data);
      if (e.stato === 'superato' && e.data && e.data <= data && !e.calcolato) cfu += e.cfu;
      else if (fatti.length === e.moduli.length && e.moduli.length) cfu += e.cfu;
      else if (!integratiCompleti) cfu += fatti.reduce((s, m) => s + m.cfu, 0);
    } else if (e.stato === 'superato' && e.data && e.data <= data) cfu += e.cfu;
  }
  return cfu;
}

export function statoRequisiti() {
  const M = carrieraAttuale();
  const t = oggi();
  const superati = new Set(M.esami.filter(e => e.stato === 'superato').map(e => e.id));
  for (const e of M.esami) for (const m of e.moduli) if (m.superato) superati.add(m.id);
  const scelti = appelli({ conTutorati: false }).filter(a => !a.passato && (si(a.scelto) || si(a.iscritto)));
  const out = [];
  for (const r of dati.tabella('requisiti')) {
    if (r.tipo === 'propedeuticita') {
      const richiesti = (r.richiede || '').split(',').map(s => s.trim()).filter(Boolean);
      const mancano = richiesti.filter(x => !superati.has(x));
      const sostenuto = superati.has(r.insegnamento);
      const pianificati = scelti.filter(a => a.insegnamento === r.insegnamento);
      // un appello scelto prima degli esami richiesti
      let conflitto = null;
      if (mancano.length && pianificati.length) {
        const primo = pianificati[0];
        const prima = mancano.map(x => scelti.find(a => a.insegnamento === x && a.data < primo.data)).filter(Boolean);
        conflitto = { appello: primo, mancanoPrima: mancano.filter(x => !scelti.some(a => a.insegnamento === x && a.data < primo.data)), coperti: prima };
      }
      out.push({ r, ignorato: ignorato(r), tipo: 'propedeuticita', richiesti, mancano, sostenuto, conflitto, livello: sostenuto ? 'ok' : mancano.length ? (conflitto && conflitto.mancanoPrima.length ? 'rischio' : 'bloccato') : 'ok' });
    } else {
      const minimi = numero(r.cfu_minimi) || 0;
      const entro = r.entro || '9999-12-31';
      const ic = si(r.solo_integrati_completi);
      const passato = entro < t;
      const ora = cfuAlla(passato ? entro : t, { integratiCompleti: ic });
      // CFU degli appelli scelti/iscritti prima della scadenza (una volta per insegnamento)
      const visti = new Set();
      let potenziali = 0;
      for (const a of scelti) {
        if (a.data > entro || visti.has(a.insegnamento)) continue;
        const e = M.esami.find(x => x.id === a.insegnamento) || M.esami.find(x => x.moduli.some(m => m.id === a.insegnamento));
        if (!e || e.stato === 'superato') continue;
        visti.add(a.insegnamento);
        const mod = e.moduli.find(m => m.id === a.insegnamento);
        if (mod) {
          const altriFatti = e.moduli.filter(m => m.id !== mod.id).every(m => m.superato || visti.has(m.id));
          potenziali += ic ? (altriFatti ? e.cfu - e.moduli.filter(m => m.superato).reduce((s, m) => s + m.cfu, 0) : 0) : mod.cfu;
        } else potenziali += e.cfu;
      }
      let livello;
      if (ora >= minimi) livello = 'ok';
      else if (passato) livello = 'mancato';
      else if (ora + potenziali >= minimi) livello = 'possibile';
      else livello = 'rischio';
      out.push({ r, ignorato: ignorato(r), tipo: r.tipo, minimi, entro: r.entro, giorni: r.entro ? giorniDa(r.entro) : null, ora, potenziali, mancano: Math.max(0, minimi - ora), passato, integratiCompleti: ic, livello });
    }
  }
  return out;
}

// ---------------------------------------------------------------- avvisi per "Oggi"

export function avvisi() {
  const t = oggi();
  const out = [];
  for (const p of votiDaDecidere()) {
    out.push({ ordine: 0, livello: 'urgente', segno: '?', titolo: `Hai ricevuto ${p.voto} in ${nomeIns(p.insegnamento)}: accetti o rifiuti?`, dett: p.note || `${p.nome} del ${dataCorta(p.data)}.`, azioni: [{ testo: 'Vedi i numeri', href: `#/decidi/${p.id}` }] });
  }
  for (const a of appelli({ conTutorati: false })) {
    if (a.passato) continue;
    const s = a.iscrizione;
    if (s?.codice === 'aperta') out.push({ ordine: s.giorni <= 3 ? 1 : 3, livello: s.giorni <= 3 ? 'urgente' : 'attenzione', segno: '!', titolo: `Iscriviti: ${nomeIns(a.insegnamento)}, ${a.nome.toLowerCase()} del ${dataCorta(a.data)}`, dett: `${a.iscrizione_dove ? 'Su ' + a.iscrizione_dove + '. ' : ''}Chiude ${si(a.iscrizione_stimata) ? 'circa ' : ''}${s.giorni === 0 ? 'oggi' : s.giorni === 1 ? 'domani' : 'tra ' + s.giorni + ' giorni'}.`, azioni: [{ testo: 'Fatto, sono iscritto', azione: 'iscritto', id: a.id }] });
    else if (s?.codice === 'futura' && s.giorni <= 7) out.push({ ordine: 5, livello: '', segno: 'i', titolo: `Si aprono le iscrizioni: ${nomeIns(a.insegnamento)}, ${a.nome.toLowerCase()} del ${dataCorta(a.data)}`, dett: `${s.giorni === 0 ? 'Oggi' : s.giorni === 1 ? 'Domani' : 'Tra ' + s.giorni + ' giorni'}${a.iscrizione_dove ? ', su ' + a.iscrizione_dove : ''}.`, azioni: [] });
  }
  // prove passate senza esito
  const prove = dati.tabella('prove');
  for (const a of appelli({ conTutorati: false })) {
    if (!a.passato || !si(a.iscritto)) continue;
    if (prove.some(p => p.appello === a.id || (p.insegnamento === a.insegnamento && p.data === a.data))) continue;
    if (giorniDa(a.data) < -60) continue;
    out.push({ ordine: 2, livello: 'attenzione', segno: '✎', titolo: `Com'è andata? ${nomeIns(a.insegnamento)}, ${a.nome.toLowerCase()} del ${dataCorta(a.data)}`, dett: 'Segna l\'esito: entra nell\'archivio.', azioni: [{ testo: 'Segna l\'esito', azione: 'esito', id: a.id }] });
  }
  // scadenze
  for (const s of dati.tabella('scadenze')) {
    if (si(s.fatto) || ignorato(s)) continue;
    const g = giorniDa(s.data), avviso = numero(s.avviso_giorni) ?? 14;
    if (g < 0 && g >= -30) out.push({ ordine: 1, livello: 'urgente', segno: '!', titolo: `Scaduta: ${s.titolo}`, dett: `Era il ${dataCorta(s.data)}.`, azioni: [{ testo: 'Fatto', azione: 'scadenza', id: s.id }] });
    else if (g >= 0 && g <= avviso) out.push({ ordine: g <= 3 ? 1 : 4, livello: g <= 3 ? 'urgente' : 'attenzione', segno: '€', titolo: s.titolo, dett: `Scade ${g === 0 ? 'oggi' : g === 1 ? 'domani' : 'tra ' + g + ' giorni'} (${dataCorta(s.data)}).`, azioni: [{ testo: 'Fatto', azione: 'scadenza', id: s.id }] });
  }
  // requisiti
  for (const q of statoRequisiti().filter(q => !q.ignorato)) {
    if (q.tipo !== 'propedeuticita' && (q.livello === 'rischio' || q.livello === 'possibile') && !q.passato && q.giorni <= 300) {
      out.push({ ordine: q.livello === 'rischio' ? 2 : 6, livello: q.livello === 'rischio' ? 'urgente' : '', segno: '§', titolo: `${q.r.titolo}: ${q.livello === 'rischio' ? 'a rischio' : 'raggiungibile con gli appelli scelti'}`, dett: `Hai ${q.ora} CFU validi su ${q.minimi} richiesti entro il ${dataCorta(q.entro)}${q.potenziali ? `; con gli appelli scelti potresti arrivare a ${q.ora + q.potenziali}` : ''}.`, azioni: [{ testo: 'Dettagli', href: '#/requisiti' }] });
    }
    if (q.tipo === 'propedeuticita' && q.livello === 'rischio') {
      out.push({ ordine: 2, livello: 'attenzione', segno: '§', titolo: `Propedeuticità: ${nomeIns(q.r.insegnamento)}`, dett: `Hai scelto l'appello del ${dataCorta(q.conflitto.appello.data)}, ma prima servono: ${q.conflitto.mancanoPrima.map(nomeIns).join(', ')}.`, azioni: [{ testo: 'Dettagli', href: '#/requisiti' }] });
    }
  }
  return out.sort((a, b) => a.ordine - b.ordine);
}

export function prossimi(giorni = 21) {
  const t = oggi(), fino = piuGiorni(t, giorni);
  return appelli().filter(a => a.data >= t && a.data <= fino && (a.tipo === 'tutorato' || si(a.iscritto) || si(a.scelto) || a.iscrizione?.codice === 'aperta'));
}
