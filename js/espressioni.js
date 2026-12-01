// Piccolo calcolatore di formule, usato per i regolamenti (voto di laurea,
// punteggi delle prove). Le formule stanno nei file JSON dei dati e sono
// scritte come in una calcolatrice: es. "min(110, M * 110 / 30 + tesi)".
//
// Consentito: numeri (punto decimale), variabili, + - * / ^ ( ),
// confronti < <= > >= == !=, e/o logici && || !, condizione a ? b : c,
// funzioni min max round floor ceil abs se(cond, a, b) arrotonda(x, cifre).
// Non esegue codice: legge solo queste regole.

const FUNZIONI = {
  min: (...a) => Math.min(...a),
  max: (...a) => Math.max(...a),
  round: x => Math.round(x),
  floor: x => Math.floor(x),
  ceil: x => Math.ceil(x),
  abs: x => Math.abs(x),
  se: (c, a, b) => (c ? a : b),
  arrotonda: (x, cifre = 0) => { const f = 10 ** cifre; return Math.round(x * f) / f; },
  // arrotondamento "all'italiana": da ,5 in su per eccesso (anche per i negativi)
  vicino: x => (x >= 0 ? Math.floor(x + 0.5) : -Math.floor(-x + 0.5)),
};

function simboli(testo) {
  const out = [];
  const re = /\s*(?:(\d+(?:\.\d+)?)|([A-Za-z_àèéìòù][\wàèéìòù]*)|(<=|>=|==|!=|&&|\|\||[-+*/^()<>!?:,]))/y;
  let m;
  re.lastIndex = 0;
  while (re.lastIndex < testo.length) {
    const prima = re.lastIndex;
    m = re.exec(testo);
    if (!m) {
      if (/^\s*$/.test(testo.slice(prima))) break;
      throw new Error(`Simbolo non riconosciuto in «${testo}» vicino a «${testo.slice(prima, prima + 8)}»`);
    }
    if (m[1] != null) out.push({ t: 'num', v: Number(m[1]) });
    else if (m[2] != null) out.push({ t: 'nome', v: m[2] });
    else out.push({ t: 'op', v: m[3] });
  }
  return out;
}

const PRIORITA = { '||': 1, '&&': 2, '==': 3, '!=': 3, '<': 4, '<=': 4, '>': 4, '>=': 4, '+': 5, '-': 5, '*': 6, '/': 6, '^': 8 };

// Testo → albero (si può riusare con valori diversi)
export function compila(testo) {
  const s = simboli(String(testo));
  let i = 0;
  const guarda = () => s[i];
  const prendi = v => {
    const x = s[i];
    if (!x || (v && x.v !== v)) throw new Error(`Nella formula «${testo}» mi aspettavo «${v}»`);
    i++;
    return x;
  };
  function primario() {
    const x = guarda();
    if (!x) throw new Error(`Formula incompleta: «${testo}»`);
    if (x.t === 'num') { i++; return { k: 'n', v: x.v }; }
    if (x.t === 'op' && x.v === '(') { i++; const e = espressione(0); prendi(')'); return e; }
    if (x.t === 'op' && (x.v === '-' || x.v === '!' || x.v === '+')) { i++; return { k: 'u', op: x.v, a: unario() }; }
    if (x.t === 'nome') {
      i++;
      if (guarda()?.v === '(') {
        i++;
        const arg = [];
        if (guarda()?.v !== ')') {
          arg.push(espressione(0));
          while (guarda()?.v === ',') { i++; arg.push(espressione(0)); }
        }
        prendi(')');
        if (!FUNZIONI[x.v]) throw new Error(`Funzione sconosciuta «${x.v}» in «${testo}»`);
        return { k: 'f', nome: x.v, arg };
      }
      return { k: 'v', nome: x.v };
    }
    throw new Error(`Non capisco «${x.v}» nella formula «${testo}»`);
  }
  function unario() { return primario(); }
  function espressione(minimo) {
    let sx = primario();
    for (;;) {
      const x = guarda();
      if (!x || x.t !== 'op') break;
      if (x.v === '?' && minimo === 0) {
        i++;
        const a = espressione(0); prendi(':');
        const b = espressione(0);
        sx = { k: 't', c: sx, a, b };
        continue;
      }
      const p = PRIORITA[x.v];
      if (!p || p < minimo) break;
      i++;
      const dx = espressione(x.v === '^' ? p : p + 1);
      sx = { k: 'b', op: x.v, a: sx, b: dx };
    }
    return sx;
  }
  const albero = espressione(0);
  if (i < s.length) throw new Error(`Formula con parti in più: «${testo}»`);
  return albero;
}

function valuta(n, vars) {
  switch (n.k) {
    case 'n': return n.v;
    case 'v':
      if (!(n.nome in vars)) throw new Error(`Valore sconosciuto: «${n.nome}»`);
      return Number(vars[n.nome]);
    case 'u': { const a = valuta(n.a, vars); return n.op === '-' ? -a : n.op === '!' ? (a ? 0 : 1) : a; }
    case 't': return valuta(n.c, vars) ? valuta(n.a, vars) : valuta(n.b, vars);
    case 'f': return FUNZIONI[n.nome](...n.arg.map(a => valuta(a, vars)));
    case 'b': {
      const a = valuta(n.a, vars);
      if (n.op === '&&') return a ? (valuta(n.b, vars) ? 1 : 0) : 0;
      if (n.op === '||') return a ? 1 : (valuta(n.b, vars) ? 1 : 0);
      const b = valuta(n.b, vars);
      switch (n.op) {
        case '+': return a + b; case '-': return a - b; case '*': return a * b;
        case '/': return b === 0 ? NaN : a / b; case '^': return a ** b;
        case '<': return +(a < b); case '<=': return +(a <= b); case '>': return +(a > b);
        case '>=': return +(a >= b); case '==': return +(Math.abs(a - b) < 1e-9); case '!=': return +(Math.abs(a - b) >= 1e-9);
      }
    }
  }
  throw new Error('Formula non valida');
}

const cache = new Map();
export function calcola(testo, vars = {}) {
  let albero = cache.get(testo);
  if (!albero) { albero = compila(testo); cache.set(testo, albero); }
  return valuta(albero, vars);
}

// Esegue una lista di passi {var, espressione}: ogni passo può usare i precedenti.
// Restituisce i valori e, per ciascun passo, il risultato (per mostrare i calcoli).
export function eseguiPassi(passi, iniziali = {}) {
  const vars = { ...iniziali };
  const dettaglio = [];
  for (const p of passi || []) {
    let valore, errore = null;
    try { valore = calcola(p.espressione, vars); } catch (e) { errore = e.message; valore = NaN; }
    vars[p.var] = valore;
    dettaglio.push({ ...p, valore, errore });
  }
  return { valori: vars, dettaglio };
}

// "Hai {p} punti" → "Hai 12,5 punti"
export function riempi(testo, vars, formatta = v => String(v)) {
  return String(testo || '').replace(/\{(\w+)\}/g, (_, n) => (n in vars ? formatta(vars[n]) : `{${n}}`));
}

export const nomiFunzioni = Object.keys(FUNZIONI);
