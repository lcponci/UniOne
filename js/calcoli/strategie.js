// Strategie per le prove a risposta multipla.
//
// Per una domanda con k opzioni, se ne escludo e con certezza e scelgo a caso
// tra le restanti, indovino con probabilità 1/(k−e). Il punteggio atteso è
//   EV = giusta · 1/(k−e) + sbagliata · (k−e−1)/(k−e)
// e conviene rispondere se EV supera il punteggio della risposta vuota.

export function valoreAtteso(tipo, escluse) {
  const rimaste = tipo.opzioni - escluse;
  const p = 1 / rimaste;
  return p * tipo.giusta + (1 - p) * tipo.sbagliata;
}

// Tabella "opzioni escluse → conviene?" per un tipo di domanda
export function tabellaTipo(tipo) {
  const righe = [];
  for (let e = 0; e < tipo.opzioni; e++) {
    const rimaste = tipo.opzioni - e;
    const ev = valoreAtteso(tipo, e);
    const vuota = tipo.vuota ?? 0;
    righe.push({
      escluse: e, rimaste, p: 1 / rimaste, ev, vuota, vantaggio: ev - vuota,
      decisione: ev > vuota + 1e-9 ? 'rispondi' : ev < vuota - 1e-9 ? 'lascia vuota' : 'indifferente',
    });
  }
  // da quante esclusioni in su conviene
  const prima = righe.find(r => r.decisione === 'rispondi');
  return { righe, daEscluse: prima ? prima.escluse : null };
}

// ---------------------------------------------------------------- distribuzioni di punteggio

const chiave = x => Math.round(x * 100) / 100;

function convolvi(a, b) {
  const out = new Map();
  for (const [x, px] of a) for (const [y, py] of b) {
    const k = chiave(x + y);
    out.set(k, (out.get(k) || 0) + px * py);
  }
  return out;
}

// distribuzione del punteggio di UNA domanda in un gruppo, risposta o vuota
function singola(tipo, gruppo, risposta) {
  if (!risposta) return new Map([[chiave(tipo.vuota ?? 0), 1]]);
  const p = gruppo.certa ? (gruppo.fiducia ?? 1) : 1 / (tipo.opzioni - gruppo.escluse);
  const m = new Map();
  m.set(chiave(tipo.giusta), (m.get(chiave(tipo.giusta)) || 0) + p);
  m.set(chiave(tipo.sbagliata), (m.get(chiave(tipo.sbagliata)) || 0) + (1 - p));
  return m;
}

// gruppi: [{ tipo, escluse, certa, fiducia, quante }]; risposte: per ogni gruppo quante rispondo
export function distribuzionePunteggio(gruppi, risposte, base = 0) {
  let d = new Map([[chiave(base), 1]]);
  gruppi.forEach((g, i) => {
    const a = risposte[i];
    const si1 = singola(g.tipo, g, true), no1 = singola(g.tipo, g, false);
    for (let j = 0; j < g.quante; j++) d = convolvi(d, j < a ? si1 : no1);
  });
  return d;
}

export function riassunto(d, soglia) {
  let atteso = 0, pSoglia = 0;
  const punti = [...d.entries()].sort((x, y) => x[0] - y[0]);
  for (const [x, p] of punti) { atteso += x * p; if (x >= soglia - 1e-9) pSoglia += p; }
  return { atteso, pSoglia, punti };
}

// Due strategie a confronto.
//  - "alto": in ogni gruppo rispondi se il punteggio atteso supera la risposta vuota
//  - "minimo": scegli quante domande di ogni gruppo rispondere per rendere massima
//    la probabilità di arrivare alla soglia (ricerca passo passo, gruppo per gruppo)
export const GUADAGNO_MINIMO = 0.02;

export function confronta(gruppi, soglia, base = 0) {
  const alto = gruppi.map(g => (g.certa ? (g.tipo.giusta * (g.fiducia ?? 1) + g.tipo.sbagliata * (1 - (g.fiducia ?? 1)) > (g.tipo.vuota ?? 0) ? g.quante : 0)
    : (valoreAtteso(g.tipo, g.escluse) > (g.tipo.vuota ?? 0) + 1e-9 ? g.quante : 0)));
  const rAlto = riassunto(distribuzionePunteggio(gruppi, alto, base), soglia);

  let migliore = [...alto];
  let rMin = rAlto;
  const meglio = (r, s) => r.pSoglia > s.pSoglia + 1e-9 || (Math.abs(r.pSoglia - s.pSoglia) <= 1e-9 && r.atteso > s.atteso + 1e-9);
  for (let giro = 0; giro < 6; giro++) {
    let cambiato = false;
    gruppi.forEach((g, i) => {
      for (let a = 0; a <= g.quante; a++) {
        if (a === migliore[i]) continue;
        const prova = [...migliore]; prova[i] = a;
        const r = riassunto(distribuzionePunteggio(gruppi, prova, base), soglia);
        if (meglio(r, rMin)) { migliore = prova; rMin = r; cambiato = true; }
      }
    });
    if (!cambiato) break;
  }
  // Ci si discosta dalla strategia "alto" solo se la probabilità di superare cresce di almeno
  // GUADAGNO_MINIMO: guadagni più piccoli sono effetti dei punteggi "a scalini" e costano punti attesi.
  if (rMin.pSoglia - rAlto.pSoglia < GUADAGNO_MINIMO) { migliore = [...alto]; rMin = rAlto; }
  return {
    alto: { risposte: alto, ...rAlto },
    minimo: { risposte: migliore, ...rMin },
  };
}
