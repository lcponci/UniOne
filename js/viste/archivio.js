// Archivio: tutte le prove del percorso, con il tuo voto e com'è andata la classe.

import { esc, num, dataMedia, annoAccademico, etichetta, numero } from '../ui.js';
import * as M from '../modello.js';
import * as dati from '../dati.js';
import { descrivi, posizione } from '../calcoli/statistica.js';
import { esitoProva } from './corso.js';

export function riassuntoClasse(p) {
  const mio = numero(p.punteggio) ?? numero(p.voto);
  if (p.classe_file) {
    const e = dati.esitiClasse(p.classe_file);
    if (e?.valori.length) {
      const d = descrivi(e.valori);
      return { n: d.n, media: d.media, mediana: d.mediana, pos: posizione(e.valori, mio), da: 'elenco', stat: d, valori: e.valori, colonna: e.colonna, mio };
    }
  }
  const s = dati.tabella('classe_statistiche').find(x => x.prova === p.id);
  if (s) return { n: numero(s.n_presenti), media: numero(s.media), mediana: numero(s.mediana), pos: null, da: 'statistiche', s, mio };
  return null;
}

export function vista(main) {
  const prove = [...dati.tabella('prove')].sort((a, b) => (a.data < b.data ? 1 : -1));
  const perAnno = {};
  for (const p of prove) (perAnno[annoAccademico(p.data)] ||= []).push(p);
  main.innerHTML = `
  <header class="titolo-pagina"><span class="occhiello">Ogni esame e ogni parziale, per sempre</span><h1>Archivio</h1>
    <span class="sotto">Per ogni prova: il tuo risultato, com'è andata la classe e dove ti sei posizionato. Le analisi complete si aprono dalla prova.</span></header>
  ${prove.length ? Object.keys(perAnno).sort().reverse().map(aa => `
    <section class="sezione">
      <div class="sezione-titolo"><h2>Anno accademico ${esc(aa)}</h2><span class="occhiello">${perAnno[aa].length} prove</span></div>
      <div class="tabella-scorre"><table>
        <thead><tr><th>Data</th><th>Corso</th><th>Prova</th><th class="dx">Tuo risultato</th><th>Esito</th><th class="dx">Classe</th><th class="dx">Media classe</th><th class="dx">Tua posizione</th></tr></thead>
        <tbody>${perAnno[aa].map(p => {
          const c = riassuntoClasse(p);
          return `<tr class="cliccabile" onclick="location.hash='#/prova/${esc(p.id)}'">
            <td class="num">${esc(dataMedia(p.data))}</td><td><span class="sigla">${esc(M.siglaIns(p.insegnamento))}</span> ${esc(M.nomeIns(p.insegnamento))}</td>
            <td><a href="#/prova/${esc(p.id)}">${esc(p.nome)}</a>${p.analisi ? ' ' + etichetta('analisi', 'blu') : ''}</td>
            <td class="dx num">${p.punteggio ? `${esc(p.punteggio)}${p.massimo ? '/' + esc(p.massimo) : ''}` : esc(p.voto || '')}</td>
            <td>${esitoProva(p)}</td>
            <td class="dx num">${c?.n ? c.n : ''}</td><td class="dx num">${c?.media != null ? num(c.media, 1) : ''}</td>
            <td class="dx num">${c?.pos ? `sopra il ${num(c.pos.percentile, 0)}%` : ''}</td></tr>`;
        }).join('')}</tbody></table></div>
    </section>`).join('') : '<p class="vuoto">L\'archivio è vuoto: le prove compaiono qui quando segni un esito.</p>'}`;
}
