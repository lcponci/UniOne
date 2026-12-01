// Statistiche sugli esiti della classe.

export function descrivi(valori) {
  const v = valori.filter(x => Number.isFinite(x)).sort((a, b) => a - b);
  const n = v.length;
  if (!n) return { n: 0 };
  const media = v.reduce((s, x) => s + x, 0) / n;
  const q = p => {
    const pos = (n - 1) * p, lo = Math.floor(pos), hi = Math.ceil(pos);
    return v[lo] + (v[hi] - v[lo]) * (pos - lo);
  };
  const varianza = n > 1 ? v.reduce((s, x) => s + (x - media) ** 2, 0) / (n - 1) : 0;
  const ds = Math.sqrt(varianza);
  // asimmetria e curtosi (in eccesso), per il coefficiente di bimodalità
  let m3 = 0, m4 = 0;
  for (const x of v) { const d = x - media; m3 += d ** 3; m4 += d ** 4; }
  const s2 = v.reduce((s, x) => s + (x - media) ** 2, 0) / n;
  const asim = s2 ? (m3 / n) / s2 ** 1.5 : 0;
  const curt = s2 ? (m4 / n) / s2 ** 2 - 3 : 0;
  const bc = n > 3 ? (asim ** 2 + 1) / (curt + (3 * (n - 1) ** 2) / ((n - 2) * (n - 3))) : null;
  return {
    n, media, mediana: q(0.5), q1: q(0.25), q3: q(0.75), min: v[0], max: v[n - 1], ds,
    erroreMedia: n > 1 ? ds / Math.sqrt(n) : null,
    asimmetria: asim, curtosi: curt,
    bimodalita: bc, // > 0,555 fa pensare a due gruppi (indizio, non prova)
    ordinati: v,
  };
}

// Posizione di un punteggio: quanti sotto, quanti uguali, percentile (metà dei pari contano sotto)
export function posizione(valori, mio) {
  const v = valori.filter(x => Number.isFinite(x));
  if (!v.length || mio == null) return null;
  const sotto = v.filter(x => x < mio - 1e-9).length;
  const pari = v.filter(x => Math.abs(x - mio) <= 1e-9).length;
  const sopra = v.length - sotto - pari;
  return { sotto, pari, sopra, n: v.length, percentile: ((sotto + pari / 2) / v.length) * 100, posto: sopra + 1 };
}

// Istogramma con classi di ampiezza fissa
export function istogramma(valori, { da, a, ampiezza = 1 } = {}) {
  const v = valori.filter(x => Number.isFinite(x));
  if (!v.length) return [];
  const lo = da ?? Math.floor(Math.min(...v));
  const hi = a ?? Math.ceil(Math.max(...v));
  const classi = [];
  for (let x = lo; x <= hi; x += ampiezza) classi.push({ da: x, a: x + ampiezza, n: 0 });
  for (const x of v) {
    let i = Math.floor((x - lo) / ampiezza);
    i = Math.max(0, Math.min(classi.length - 1, i));
    classi[i].n++;
  }
  return classi;
}

// Divisione in due gruppi (soglia che rende minima la varianza interna, come il metodo di Otsu)
// e separazione tra i gruppi (D di Ashman: > 2 indica gruppi ben distinti).
export function dueGruppi(valori) {
  const v = valori.filter(x => Number.isFinite(x)).sort((a, b) => a - b);
  if (v.length < 6) return null;
  let migliore = null;
  for (let i = 2; i <= v.length - 2; i++) {
    const A = v.slice(0, i), B = v.slice(i);
    if (A[A.length - 1] === B[0]) continue;
    const ma = A.reduce((s, x) => s + x, 0) / A.length, mb = B.reduce((s, x) => s + x, 0) / B.length;
    const ssa = A.reduce((s, x) => s + (x - ma) ** 2, 0), ssb = B.reduce((s, x) => s + (x - mb) ** 2, 0);
    const interno = ssa + ssb;
    if (!migliore || interno < migliore.interno) migliore = { interno, soglia: (A[A.length - 1] + B[0]) / 2, A, B, ma, mb, ssa, ssb };
  }
  if (!migliore) return null;
  const { A, B, ma, mb, ssa, ssb } = migliore;
  const sa = Math.sqrt(ssa / Math.max(1, A.length - 1)), sb = Math.sqrt(ssb / Math.max(1, B.length - 1));
  const D = Math.SQRT2 * Math.abs(mb - ma) / Math.sqrt(sa ** 2 + sb ** 2 || 1e-9);
  return { soglia: migliore.soglia, basso: { n: A.length, media: ma, ds: sa }, alto: { n: B.length, media: mb, ds: sb }, ashmanD: D };
}

// Intervallo di confidenza al 95% per una proporzione (metodo di Wilson): utile con campioni piccoli
export function intervalloProporzione(successi, n) {
  if (!n) return null;
  const z = 1.96, p = successi / n;
  const den = 1 + z * z / n;
  const centro = (p + z * z / (2 * n)) / den;
  const mezzo = (z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n))) / den;
  return { p, da: Math.max(0, centro - mezzo), a: Math.min(1, centro + mezzo) };
}
