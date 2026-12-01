// Lettura e scrittura dei file CSV di UniOne.
// Formato: separatore ';', UTF-8 con BOM (per Excel), righe CRLF, virgolette
// solo quando servono. Decimali con la virgola, sì/no per esteso.

const BOM = '﻿';

// Testo CSV → { colonne: [...], righe: [{colonna: valore}] }
export function leggiCsv(testo) {
  if (!testo) return { colonne: [], righe: [] };
  if (testo.startsWith(BOM)) testo = testo.slice(1);
  const sep = indovinaSeparatore(testo);
  const tabella = [];
  let riga = [], campo = '', virgolette = false;
  for (let i = 0; i < testo.length; i++) {
    const c = testo[i];
    if (virgolette) {
      if (c === '"') {
        if (testo[i + 1] === '"') { campo += '"'; i++; }
        else virgolette = false;
      } else campo += c;
    } else if (c === '"' && campo === '') virgolette = true;
    else if (c === sep) { riga.push(campo); campo = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && testo[i + 1] === '\n') i++;
      riga.push(campo); campo = '';
      tabella.push(riga); riga = [];
    } else campo += c;
  }
  if (campo !== '' || riga.length) { riga.push(campo); tabella.push(riga); }
  const piene = tabella.filter(r => r.some(v => v.trim() !== ''));
  if (!piene.length) return { colonne: [], righe: [] };
  const colonne = piene[0].map(c => c.trim());
  const righe = piene.slice(1).map(r => {
    const o = {};
    colonne.forEach((c, j) => { o[c] = (r[j] ?? '').trim(); });
    return o;
  });
  return { colonne, righe };
}

// Excel a volte salva con la virgola: guardo la prima riga.
function indovinaSeparatore(testo) {
  const prima = testo.slice(0, testo.search(/\r?\n|$/));
  const pv = (prima.match(/;/g) || []).length, v = (prima.match(/,/g) || []).length, t = (prima.match(/\t/g) || []).length;
  if (t > pv && t > v) return '\t';
  return v > pv ? ',' : ';';
}

function campoCsv(valore) {
  const s = valore == null ? '' : String(valore);
  return /[;"\r\n]/.test(s) || /^\s|\s$/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

// { colonne, righe } → testo CSV (con BOM)
export function scriviCsv({ colonne, righe }) {
  const linee = [colonne.map(campoCsv).join(';')];
  for (const r of righe) linee.push(colonne.map(c => campoCsv(r[c])).join(';'));
  return BOM + linee.join('\r\n') + '\r\n';
}

// ---------------------------------------------------------------- valori

// "27,5" / "27.5" → 27.5 ; vuoto o non numerico → null
export function numero(v) {
  if (v == null) return null;
  const s = String(v).trim().replace(/\s/g, '');
  if (!s) return null;
  const n = Number(s.replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

// 27.5 → "27,5" (al massimo `cifre` decimali, senza zeri inutili)
export function testoNumero(n, cifre = 2) {
  if (n == null || !Number.isFinite(n)) return '';
  const f = 10 ** cifre;
  return String(Math.round(n * f) / f).replace('.', ',');
}

export const si = v => /^(sì|si|s|yes|y|true|1|x|vero)$/i.test(String(v ?? '').trim());
export const testoSi = b => (b ? 'sì' : 'no');
