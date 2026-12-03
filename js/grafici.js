// Grafici in SVG, con suggerimenti al passaggio (mouse o dito).
// Regole: segni sottili, griglia leggera, etichette dirette, un solo asse verticale,
// testo sempre nei colori del testo (il colore identifica, non scrive).

import { esc, num } from './ui.js';

const W = 720;

function scala(d0, d1, r0, r1) { const k = (r1 - r0) / ((d1 - d0) || 1); return x => r0 + (x - d0) * k; }
function tacche(min, max, quante = 5) {
  const passo0 = (max - min) / quante;
  const pot = 10 ** Math.floor(Math.log10(passo0 || 1));
  const passo = [1, 2, 2.5, 5, 10].map(m => m * pot).find(p => p >= passo0) || pot * 10;
  const out = [];
  for (let v = Math.ceil(min / passo) * passo; v <= max + 1e-9; v += passo) out.push(Math.round(v * 1000) / 1000);
  return out;
}

function attivaSuggerimento(contenitore, svg, trova) {
  const tip = document.createElement('div');
  tip.className = 'suggerimento'; tip.hidden = true;
  contenitore.append(tip);
  const muovi = e => {
    const r = svg.getBoundingClientRect();
    const VW = svg.viewBox.baseVal.width || W;
    const x = ((e.clientX - r.left) / r.width) * VW;
    const ris = trova(x, e);
    if (!ris) { tip.hidden = true; return; }
    tip.innerHTML = ris.html;
    tip.hidden = false;
    const px = (ris.x / VW) * r.width;
    const sx = Math.min(Math.max(px + 12, 0), r.width - tip.offsetWidth);
    tip.style.left = `${px + 12 + tip.offsetWidth > r.width ? px - tip.offsetWidth - 12 : sx}px`;
    tip.style.top = `${Math.max(0, (ris.y / svg.viewBox.baseVal.height) * r.height - tip.offsetHeight - 10)}px`;
  };
  svg.addEventListener('pointermove', muovi);
  svg.addEventListener('pointerdown', muovi);
  svg.addEventListener('pointerleave', () => { tip.hidden = true; svg.querySelector('.mirino')?.setAttribute('visibility', 'hidden'); });
}

// Linee nel tempo. punti: [{ x: 'AAAA-MM-GG', etichetta, valori: { chiave: numero } }]
// serie: [{ chiave, nome, colore: 'var(--serie-1)' }]
export function lineeTempo(contenitore, punti, serie, { yMin, yMax, altezza = 260, larghezza = W, formatoY = v => num(v, 1), descrizione = '' } = {}) {
  const W = larghezza;
  if (!punti.length) { contenitore.innerHTML = '<p class="vuoto">Ancora nessun dato da mostrare.</p>'; return; }
  const H = altezza, m = { s: 40, d: 130, a: 14, b: 30 };
  const tempi = punti.map(p => new Date(p.x + 'T12:00:00').getTime());
  const t0 = Math.min(...tempi), t1 = Math.max(...tempi) === t0 ? t0 + 864e5 * 30 : Math.max(...tempi);
  const tutti = punti.flatMap(p => serie.map(s => p.valori[s.chiave])).filter(Number.isFinite);
  const lo = yMin ?? Math.floor(Math.min(...tutti) - 1), hi = yMax ?? Math.ceil(Math.max(...tutti) + 1);
  const X = scala(t0, t1, m.s, W - m.d), Y = scala(lo, hi, H - m.b, m.a);
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(descrizione)}">`;
  for (const v of tacche(lo, hi, 5)) s += `<line class="griglia" x1="${m.s}" x2="${W - m.d}" y1="${Y(v)}" y2="${Y(v)}"/><text class="tacca" x="${m.s - 6}" y="${Y(v) + 4}" text-anchor="end">${formatoY(v)}</text>`;
  s += `<line class="asse" x1="${m.s}" x2="${W - m.d}" y1="${H - m.b}" y2="${H - m.b}"/>`;
  // etichette dell'asse del tempo: ogni mese, trimestre o semestre a seconda del periodo
  const MESI3 = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
  const d0 = new Date(t0), d1 = new Date(t1);
  const mesiTot = (d1.getFullYear() - d0.getFullYear()) * 12 + d1.getMonth() - d0.getMonth();
  const passo = mesiTot <= 8 ? 1 : mesiTot <= 30 ? 3 : 6;
  let primaTacca = true;
  for (let a = d0.getFullYear(); a <= d1.getFullYear(); a++) for (let mese = 0; mese < 12; mese += passo) {
    const t = new Date(a, mese, 1).getTime();
    if (t < t0 || t > t1) continue;
    const testo = MESI3[mese] + (mese === 0 || primaTacca ? ' ' + a : ''); // l'anno sulla prima tacca e a gennaio
    primaTacca = false;
    s += `<line class="asse" x1="${X(t)}" x2="${X(t)}" y1="${H - m.b}" y2="${H - m.b + 5}"/><text class="tacca" x="${X(t)}" y="${H - m.b + 18}" text-anchor="middle">${testo}</text>`;
  }
  s += `<line class="mirino" visibility="hidden" y1="${m.a}" y2="${H - m.b}"/>`;
  const fine = [];
  for (const se of serie) {
    const pts = punti.map((p, i) => [X(tempi[i]), Y(p.valori[se.chiave])]).filter(([, y]) => Number.isFinite(y));
    if (!pts.length) continue;
    const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join('');
    s += `<path d="${d}" fill="none" stroke="${se.colore}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
    for (const [x, y] of pts) s += `<circle cx="${x}" cy="${y}" r="4" fill="${se.colore}" stroke="var(--foglio)" stroke-width="2"/>`;
    const [lx, ly] = pts.at(-1);
    fine.push({ y: ly, x: lx, testo: `${se.nome} ${formatoY(punti.at(-1).valori[se.chiave])}` });
  }
  // etichette dirette a destra, senza sovrapposizioni
  fine.sort((a, b) => a.y - b.y);
  for (let i = 1; i < fine.length; i++) if (fine[i].y - fine[i - 1].y < 15) fine[i].y = fine[i - 1].y + 15;
  for (const f of fine) s += `<text class="etichetta" x="${W - m.d + 10}" y="${f.y + 4}">${esc(f.testo)}</text>`;
  s += `<rect x="${m.s}" y="0" width="${W - m.s - m.d}" height="${H}" fill="transparent"/></svg>`;
  contenitore.innerHTML = `<div class="grafico">${s}</div>`;
  const g = contenitore.querySelector('.grafico'), svg = g.querySelector('svg'), mir = svg.querySelector('.mirino');
  attivaSuggerimento(g, svg, x => {
    let i = 0, best = Infinity;
    tempi.forEach((t, j) => { const d = Math.abs(X(t) - x); if (d < best) { best = d; i = j; } });
    const p = punti[i], px = X(tempi[i]);
    mir.setAttribute('x1', px); mir.setAttribute('x2', px); mir.setAttribute('visibility', 'visible');
    const ys = serie.map(se => Y(p.valori[se.chiave])).filter(Number.isFinite);
    return { x: px, y: Math.min(...ys), html: `<b>${esc(p.etichetta)}</b>` + serie.map(se => `<div class="r"><i style="background:${se.colore}"></i>${esc(se.nome)}: <b>${formatoY(p.valori[se.chiave])}</b></div>`).join('') + (p.nota ? `<div class="grigio">${esc(p.nota)}</div>` : '') };
  });
}

// Istogramma. classi: [{ da, a, n }]; mio: valore da segnare; soglia: linea verticale (es. 18)
export function istogramma(contenitore, classi, { mio = null, soglia = null, altezza = 230, larghezza = W, etichettaX = 'punteggio', descrizione = '', colore = 'var(--serie-1)' } = {}) {
  const W = larghezza;
  if (!classi.length) { contenitore.innerHTML = '<p class="vuoto">Nessun dato.</p>'; return; }
  const H = altezza, m = { s: 34, d: 12, a: 24, b: 34 };
  const lo = classi[0].da, hi = classi.at(-1).a, maxN = Math.max(...classi.map(c => c.n), 1);
  const X = scala(lo, hi, m.s, W - m.d), Y = scala(0, maxN, H - m.b, m.a);
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(descrizione)}">`;
  for (const v of tacche(0, maxN, 4)) s += `<line class="griglia" x1="${m.s}" x2="${W - m.d}" y1="${Y(v)}" y2="${Y(v)}"/><text class="tacca" x="${m.s - 6}" y="${Y(v) + 4}" text-anchor="end">${v}</text>`;
  if (soglia != null && soglia >= lo && soglia <= hi) s += `<rect x="${m.s}" y="${m.a}" width="${X(soglia) - m.s}" height="${H - m.b - m.a}" fill="var(--foglio-2)"/><text class="etichetta-tenue" x="${X(soglia) + 4}" y="${m.a - 8}">sufficienza ${num(soglia)}</text><line class="asse" x1="${X(soglia)}" x2="${X(soglia)}" y1="${m.a - 4}" y2="${H - m.b}" stroke-dasharray="4 3"/>`;
  classi.forEach((c, i) => {
    const x = X(c.da) + 1, w = Math.max(1, X(c.a) - X(c.da) - 2), y = Y(c.n), h = H - m.b - y;
    const contiene = mio != null && mio >= c.da && (mio < c.a || (i === classi.length - 1 && mio <= c.a));
    if (c.n) s += `<path d="M${x},${H - m.b}V${y + Math.min(3, h)}q0,-3 3,-3h${Math.max(0, w - 6)}q3,0 3,3V${H - m.b}z" fill="${contiene ? 'var(--serie-2)' : colore}"/>`;
  });
  const passo = (hi - lo) / Math.min(12, classi.length);
  for (const v of tacche(lo, hi, Math.min(10, Math.round((hi - lo) / Math.max(passo, 1))))) s += `<text class="tacca" x="${X(v)}" y="${H - m.b + 16}" text-anchor="middle">${num(v, 1)}</text>`;
  s += `<line class="asse" x1="${m.s}" x2="${W - m.d}" y1="${H - m.b}" y2="${H - m.b}"/>`;
  s += `<text class="etichetta-tenue" x="${W - m.d}" y="${H - 2}" text-anchor="end">${esc(etichettaX)}</text>`;
  if (mio != null) {
    const xm = X(Math.min(hi, Math.max(lo, mio)));
    s += `<line x1="${xm}" x2="${xm}" y1="${m.a - 2}" y2="${H - m.b}" stroke="var(--inchiostro)" stroke-width="1.5"/><text class="etichetta" x="${xm}" y="${m.a - 8}" text-anchor="${xm > W - 120 ? 'end' : 'middle'}">tu: ${num(mio, 1)}</text>`;
  }
  s += '</svg>';
  contenitore.innerHTML = `<div class="grafico">${s}</div>`;
  const g = contenitore.querySelector('.grafico'), svg = g.querySelector('svg');
  attivaSuggerimento(g, svg, x => {
    const c = classi.find(c => x >= X(c.da) && x < X(c.a));
    if (!c) return null;
    return { x: X((c.da + c.a) / 2), y: Y(c.n), html: `<b>${num(c.da, 1)}${c.a - c.da > 1 ? '–' + num(c.a, 1) : ''}</b><div>${c.n} ${c.n === 1 ? 'studente' : 'studenti'}</div>` };
  });
}

// Barre verticali di probabilità (distribuzione del punteggio di una strategia)
export function barreProbabilita(contenitore, punti, { soglia = null, altezza = 190, descrizione = '', formatoX = v => num(v, 2), larghezza = W } = {}) {
  const W = larghezza;
  if (!punti.length) { contenitore.innerHTML = ''; return; }
  const H = altezza, m = { s: 40, d: 12, a: 22, b: 30 };
  const xs = punti.map(p => p[0]);
  const lo = Math.min(...xs, soglia ?? Infinity) - 1, hi = Math.max(...xs, soglia ?? -Infinity) + 1;
  const maxP = Math.max(...punti.map(p => p[1]));
  const X = scala(lo, hi, m.s, W - m.d), Y = scala(0, maxP, H - m.b, m.a);
  const larg = Math.max(2, Math.min(14, ((W - m.s - m.d) / (hi - lo)) * 0.6));
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(descrizione)}">`;
  for (const v of tacche(0, maxP, 3)) s += `<line class="griglia" x1="${m.s}" x2="${W - m.d}" y1="${Y(v)}" y2="${Y(v)}"/><text class="tacca" x="${m.s - 6}" y="${Y(v) + 4}" text-anchor="end">${num(v * 100, 0)}%</text>`;
  for (const [x, p] of punti) {
    const y = Y(p);
    s += `<rect x="${X(x) - larg / 2}" y="${y}" width="${larg}" height="${Math.max(0, H - m.b - y)}" rx="1.5" fill="${soglia != null && x >= soglia - 1e-9 ? 'var(--serie-1)' : 'var(--asse)'}"/>`;
  }
  for (const v of tacche(lo, hi, 8)) s += `<text class="tacca" x="${X(v)}" y="${H - m.b + 16}" text-anchor="middle">${num(v, 1).replace('-', '−')}</text>`;
  s += `<line class="asse" x1="${m.s}" x2="${W - m.d}" y1="${H - m.b}" y2="${H - m.b}"/>`;
  if (soglia != null) s += `<line x1="${X(soglia) - larg / 2 - 2}" x2="${X(soglia) - larg / 2 - 2}" y1="${m.a - 6}" y2="${H - m.b}" stroke="var(--inchiostro)" stroke-dasharray="4 3"/><text class="etichetta" x="${X(soglia) - larg / 2}" y="${m.a - 10}">soglia ${num(soglia)}</text>`;
  s += '</svg>';
  contenitore.innerHTML = `<div class="grafico">${s}</div>`;
  const g = contenitore.querySelector('.grafico'), svg = g.querySelector('svg');
  attivaSuggerimento(g, svg, x => {
    let best = null, d = Infinity;
    for (const pt of punti) { const dd = Math.abs(X(pt[0]) - x); if (dd < d) { d = dd; best = pt; } }
    if (!best || d > 20) return null;
    return { x: X(best[0]), y: Y(best[1]), html: `<b>${formatoX(best[0])} punti</b><div>probabilità ${num(best[1] * 100, 1)}%</div>` };
  });
}
