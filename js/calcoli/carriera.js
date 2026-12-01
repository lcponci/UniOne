// Calcoli sulla carriera: stato di ogni esame, CFU, medie, andamento, pesi.
// Lavora sulle righe dei CSV così come sono (testi) e non tocca l'interfaccia.

import { numero, si } from '../csv.js';
import { calcola } from '../espressioni.js';

const CON_VOTO = r => r.valutazione !== 'idoneita' && r.tipo !== 'prova_finale';

// Valore numerico di un voto ai fini della media (lode = lodeVale).
export const valoreVoto = (voto, lode, lodeVale = 30) => (voto == null ? null : (lode && voto >= 30 ? lodeVale : voto));

function arrotonda(x, modo) {
  if (modo === 'difetto') return Math.floor(x);
  if (modo === 'eccesso') return Math.ceil(x);
  if (modo === 'nessuno') return x;
  return Math.floor(x + 0.5); // "vicino": da ,5 in su per eccesso
}

// Voto di un esame integrato calcolato dai moduli (se non c'è ancora il voto verbalizzato).
// regola: { lode_vale, arrotondamento, lode_se } da regole/<integrato>.json → "integrato"
export function votoIntegrato(moduli, regola = {}) {
  const lodeVale = regola.lode_vale ?? 30;
  let somma = 0, cfu = 0;
  const passaggi = [];
  for (const m of moduli) {
    const v = valoreVoto(m.voto, m.lode, lodeVale);
    somma += v * m.cfu; cfu += m.cfu;
    passaggi.push(`${m.nome}: ${m.lode ? '30 e lode → ' + lodeVale : v} × ${m.cfu} CFU`);
  }
  const media = somma / cfu;
  let lode = false;
  try { lode = regola.lode_se ? Boolean(calcola(regola.lode_se, { m: media })) : false; } catch { lode = false; }
  const voto = Math.min(30, arrotonda(media, regola.arrotondamento));
  return { voto, lode, media, passaggi };
}

// Modello della carriera di un percorso.
// D = { percorsi, piano, libretto, prove } (righe CSV); regole = { [file]: json }
export function carriera(D, { percorso, lodeVale = 30, regole = {} } = {}) {
  const piano = D.piano.filter(r => !percorso || r.percorso === percorso);
  const perId = Object.fromEntries(piano.map(r => [r.id, r]));
  const libretto = D.libretto.filter(r => perId[r.insegnamento]);
  // ultimo voto valido per insegnamento (verbalizzato > accettato > modulo_superato)
  const ordineStato = { verbalizzato: 3, accettato: 2, modulo_superato: 1 };
  const voti = {};
  for (const r of libretto) {
    const prec = voti[r.insegnamento];
    if (!prec || (ordineStato[r.stato] || 0) > (ordineStato[prec.stato] || 0) || ((ordineStato[r.stato] || 0) === (ordineStato[prec.stato] || 0) && r.data > prec.data)) voti[r.insegnamento] = r;
  }

  const esami = [];
  for (const r of piano) {
    if (r.tipo === 'modulo') continue;
    const e = {
      id: r.id, nome: r.nome, anno: numero(r.anno), semestre: r.semestre, cfu: numero(r.cfu) || 0,
      tipo: r.tipo, valutazione: r.valutazione, conVoto: CON_VOTO(r), sigla: r.sigla || r.nome.slice(0, 2),
      docenti: r.docenti, regole: r.regole, scheda: r.scheda, riga: r,
      stato: 'da_sostenere', voto: null, lode: false, data: null, statoLibretto: null, calcolato: false, moduli: [],
    };
    const v = voti[r.id];
    if (v && v.stato !== 'modulo_superato') {
      e.stato = 'superato';
      e.voto = numero(v.voto); e.lode = si(v.lode); e.data = v.data; e.statoLibretto = v.stato;
      if (!e.conVoto) e.voto = null;
    }
    if (r.tipo === 'integrato') {
      const mod = piano.filter(m => m.modulo_di === r.id);
      e.moduli = mod.map(m => {
        const mv = voti[m.id];
        return { id: m.id, nome: m.nome, cfu: numero(m.cfu) || 0, semestre: m.semestre, superato: Boolean(mv), voto: mv ? numero(mv.voto) : null, lode: mv ? si(mv.lode) : false, data: mv?.data || null, riga: m };
      });
      if (e.stato !== 'superato' && e.moduli.length && e.moduli.every(m => m.superato)) {
        const regola = regole[r.regole]?.integrato || {};
        const calc = votoIntegrato(e.moduli, regola);
        e.stato = 'superato'; e.voto = calc.voto; e.lode = calc.lode; e.calcolato = true; e.calcoloIntegrato = calc;
        e.data = e.moduli.map(m => m.data).sort().at(-1); e.statoLibretto = 'calcolato';
      } else if (e.stato !== 'superato' && e.moduli.some(m => m.superato)) {
        e.stato = 'in_corso';
      }
    }
    esami.push(e);
  }

  const superati = esami.filter(e => e.stato === 'superato');
  const conVoto = superati.filter(e => e.conVoto && e.voto != null);
  const totCfu = numero(D.percorsi.find(p => p.id === percorso)?.cfu_totali) || esami.reduce((s, e) => s + e.cfu, 0);
  const cfuAcquisiti = superati.reduce((s, e) => s + e.cfu, 0);
  const cfuSospesi = esami.filter(e => e.stato === 'in_corso').reduce((s, e) => s + e.moduli.filter(m => m.superato).reduce((a, m) => a + m.cfu, 0), 0);
  const cfuDaVerbalizzare = superati.filter(e => e.statoLibretto === 'accettato' || e.statoLibretto === 'calcolato').reduce((s, e) => s + e.cfu, 0);

  return {
    esami, superati, conVoto, totCfu, cfuAcquisiti, cfuSospesi, cfuDaVerbalizzare,
    cfuMancanti: Math.max(0, totCfu - cfuAcquisiti),
    lodeVale,
    ...medie(conVoto, lodeVale),
    nLodi: conVoto.filter(e => e.lode).length,
    cfuConVotoTotali: esami.filter(e => e.conVoto).reduce((s, e) => s + e.cfu, 0),
  };
}

// Medie su un elenco di esami {voto, lode, cfu}
export function medie(lista, lodeVale = 30) {
  let s = 0, sp = 0, c = 0;
  for (const e of lista) {
    const v = valoreVoto(e.voto, e.lode, lodeVale);
    s += v; sp += v * e.cfu; c += e.cfu;
  }
  return {
    mediaAritmetica: lista.length ? s / lista.length : null,
    mediaPonderata: c ? sp / c : null,
    cfuConVoto: c,
    nEsamiConVoto: lista.length,
  };
}

// Andamento nel tempo: dopo ogni esame superato, le due medie e i CFU.
export function andamento(model) {
  const lista = [...model.superati].filter(e => e.data).sort((a, b) => (a.data < b.data ? -1 : a.data > b.data ? 1 : 0));
  const punti = [];
  const fatti = [];
  let cfu = 0;
  for (const e of lista) {
    cfu += e.cfu;
    if (e.conVoto && e.voto != null) fatti.push(e);
    const m = medie(fatti, model.lodeVale);
    punti.push({ data: e.data, esame: e, cfu, ...m });
  }
  return punti;
}

// Peso di ogni esame con voto sulla media ponderata finale (sull'intero piano)
// e contributo attuale (quanto alza o abbassa la media di oggi).
export function pesi(model) {
  const tot = model.cfuConVotoTotali;
  const mp = model.mediaPonderata;
  return model.esami.filter(e => e.conVoto).map(e => {
    const quota = tot ? e.cfu / tot : 0;
    const v = e.stato === 'superato' && e.voto != null ? valoreVoto(e.voto, e.lode, model.lodeVale) : null;
    const contributo = v != null && mp != null && model.cfuConVoto ? ((v - mp) * e.cfu) / model.cfuConVoto : null;
    return { esame: e, quota, valore: v, contributo, punti1: quota }; // punti1: di quanto cambia la media finale se il voto sale di 1
  });
}

// Simulazione "e se…": ipotesi = { idEsame: { voto, lode } } per gli esami non ancora superati.
// Restituisce le medie finali (piano completo) e l'elenco usato.
export function simula(model, ipotesi) {
  const lista = [];
  const mancanti = [];
  for (const e of model.esami) {
    if (!e.conVoto) continue;
    if (e.stato === 'superato' && e.voto != null) { lista.push({ ...e, ipotetico: false }); continue; }
    const h = ipotesi[e.id];
    if (h && h.voto != null) lista.push({ ...e, voto: h.voto, lode: Boolean(h.lode), ipotetico: true });
    else mancanti.push(e);
  }
  const m = medie(lista, model.lodeVale);
  return { ...m, lista, mancanti, nLodi: lista.filter(e => e.lode && e.voto >= 30).length, completo: mancanti.length === 0 };
}
