// Accettare o rifiutare un voto: numeri e ragionamento.
//
// Idea (metodo classico "quando fermarsi"): con k appelli ancora disponibili,
// rifiutare vale quanto il voto che ti aspetti di ottenere in media se giochi
// bene i tentativi rimasti. Si accetta un voto se è almeno quel valore.
//
//   V(0) = voto atteso "dopo la scadenza" (prima o poi lo superi: media dei voti possibili)
//          meno il costo dei tentativi che servono in media (1/p)
//   V(k) = − costo + p · E[ max(voto, V(k−1)) ] + (1 − p) · V(k−1)
//
// p = probabilità di superare un tentativo; i voti possibili e le loro probabilità
// vengono dalla tua stima (minimo, più probabile, massimo). Il costo (in punti di voto)
// è quanto "ti pesa" un tentativo in più: tempo, studio, altri esami rimandati.

// Distribuzione triangolare sui voti interi da min a max con picco in moda.
// Il 31 rappresenta il 30 e lode.
export function distribuzione(min, moda, max) {
  min = Math.round(min); max = Math.round(max); moda = Math.round(Math.min(max, Math.max(min, moda)));
  const pesi = [];
  for (let v = min; v <= max; v++) {
    let w;
    if (v === moda) w = 1;
    else if (v < moda) w = (v - min + 1) / (moda - min + 1);
    else w = (max - v + 1) / (max - moda + 1);
    pesi.push({ voto: v, w });
  }
  const tot = pesi.reduce((s, x) => s + x.w, 0);
  return pesi.map(x => ({ voto: x.voto, p: x.w / tot }));
}

export const attesa = dist => dist.reduce((s, x) => s + x.voto * x.p, 0);

// Valori di soglia per k = 0..n tentativi rimasti.
// opzioni: { dist, pSupero (0–1), costo (punti per tentativo), tentativi (n) }
export function soglie({ dist, pSupero = 0.7, costo = 0, tentativi = 3 }) {
  const p = Math.min(1, Math.max(0.01, pSupero));
  const eG = attesa(dist);
  const V = [eG - costo * (1 / p)];
  const righe = [{ k: 0, valore: V[0], spiegazione: `media dei voti possibili ${fmt(eG)} − costo ${fmt(costo)} × ${fmt(1 / p)} tentativi attesi` }];
  for (let k = 1; k <= tentativi; k++) {
    const prec = V[k - 1];
    const eMax = dist.reduce((s, x) => s + Math.max(x.voto, prec) * x.p, 0);
    const v = -costo + p * eMax + (1 - p) * prec;
    V.push(v);
    righe.push({ k, valore: v, eMax, spiegazione: `−${fmt(costo)} + ${fmt(p)} × ${fmt(eMax)} + ${fmt(1 - p)} × ${fmt(prec)}` });
  }
  return { V, righe, eG, p };
}

// Il voto minimo da accettare quando restano k tentativi dopo questo.
export function votoSoglia(V, k) {
  const v = V[Math.min(k, V.length - 1)];
  return Math.ceil(v - 1e-9); // accetta se voto ≥ V(k)
}

const fmt = n => String(Math.round(n * 100) / 100).replace('.', ',');
