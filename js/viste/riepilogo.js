// Riepilogo di carriera da stampare o salvare in PDF (borse, Erasmus, colloqui).

import { esc, num, voto, dataMedia, dataNumeri, oggi } from '../ui.js';
import * as M from '../modello.js';
import * as dati from '../dati.js';
import { riassuntoClasse } from './archivio.js';

export function vista(main) {
  const C = M.carrieraAttuale();
  const p = M.percorso();
  const superati = [...C.superati].sort((a, b) => ((a.data || '') < (b.data || '') ? -1 : 1));
  const mancanti = C.esami.filter(e => e.stato !== 'superato');
  const prove = dati.tabella('prove').filter(x => x.classe_file || dati.tabella('classe_statistiche').some(s => s.prova === x.id));

  main.innerHTML = `
  <div class="azioni non-stampare"><button class="btn" type="button" onclick="window.print()">Stampa o salva in PDF</button>
    <span class="piccolo grigio">Nella finestra di stampa scegli «Salva come PDF». Tutti i dati vengono dai tuoi file.</span></div>
  <header class="titolo-pagina">
    <span class="occhiello">Riepilogo di carriera · aggiornato al ${esc(dataNumeri(oggi()))}</span>
    <h1>${esc(p?.nome || 'Percorso di studi')}</h1>
    <span class="sotto">${esc([p?.ateneo, p?.classe ? 'classe ' + p.classe : '', p?.anno_inizio ? 'immatricolazione ' + p.anno_inizio + '/' + String((+p.anno_inizio + 1) % 100).padStart(2, '0') : ''].filter(Boolean).join(' · '))}</span>
  </header>
  <section class="cifre">
    <div class="cifra"><b class="num">${C.cfuAcquisiti}<small> / ${C.totCfu}</small></b><span>CFU acquisiti</span></div>
    <div class="cifra"><b class="num">${num(C.mediaPonderata)}</b><span>media ponderata (30 e lode = ${C.lodeVale})</span></div>
    <div class="cifra"><b class="num">${num(C.mediaAritmetica)}</b><span>media aritmetica</span></div>
    <div class="cifra"><b class="num">${C.superati.length}</b><span>esami superati, ${C.nLodi} con lode</span></div>
  </section>
  <section class="foglio">
    <h2>Esami superati</h2>
    <table><thead><tr><th>Data</th><th>Insegnamento</th><th class="dx">CFU</th><th class="dx">Voto</th><th>Note</th></tr></thead>
    <tbody>${superati.map(e => `<tr><td class="num">${esc(e.data ? dataNumeri(e.data) : '')}</td><td>${esc(e.nome)}${e.moduli.length ? `<div class="piccolo grigio">${e.moduli.map(m => `${esc(m.nome)}: ${voto(m.voto, m.lode)}`).join(' · ')}</div>` : ''}</td>
      <td class="dx num">${e.cfu}</td><td class="dx num">${e.conVoto ? voto(e.voto, e.lode) : 'idoneo'}</td>
      <td class="piccolo">${e.statoLibretto === 'accettato' ? 'da verbalizzare' : e.statoLibretto === 'calcolato' ? 'calcolato dai moduli, da verbalizzare' : ''}</td></tr>`).join('')}</tbody>
    <tfoot><tr><td></td><td>Totale</td><td class="dx num">${C.cfuAcquisiti}</td><td class="dx num">${num(C.mediaPonderata)}</td><td class="piccolo">media ponderata</td></tr></tfoot></table>
  </section>
  ${mancanti.length ? `<section class="foglio"><h2>Esami da sostenere</h2><table><thead><tr><th>Insegnamento</th><th class="dx">Anno</th><th class="dx">CFU</th><th>Note</th></tr></thead><tbody>
    ${mancanti.map(e => `<tr><td>${esc(e.nome)}</td><td class="dx num">${e.anno}</td><td class="dx num">${e.cfu}</td><td class="piccolo">${e.stato === 'in_corso' ? 'moduli superati: ' + e.moduli.filter(m => m.superato).map(m => esc(m.nome)).join(', ') : ''}</td></tr>`).join('')}
    </tbody></table></section>` : ''}
  ${prove.length ? `<section class="foglio"><h2>Posizione rispetto alla classe</h2><table><thead><tr><th>Data</th><th>Prova</th><th class="dx">Risultato</th><th class="dx">Media classe</th><th class="dx">Percentile</th></tr></thead><tbody>
    ${prove.sort((a, b) => (a.data < b.data ? -1 : 1)).map(x => { const c = riassuntoClasse(x); return `<tr><td class="num">${esc(dataNumeri(x.data))}</td><td>${esc(M.nomeIns(x.insegnamento))} · ${esc(x.nome)}</td><td class="dx num">${esc(x.punteggio || x.voto)}${x.massimo ? '/' + esc(x.massimo) : ''}</td><td class="dx num">${c?.media != null ? num(c.media, 1) : '—'}</td><td class="dx num">${c?.pos ? num(c.pos.percentile, 0) : '—'}</td></tr>`; }).join('')}
    </tbody></table><p class="piccolo grigio">Percentile: percentuale della classe con un risultato inferiore.</p></section>` : ''}
  <p class="piccolo grigio">Documento personale generato da UniOne a partire dai dati inseriti dallo studente; non sostituisce il certificato ufficiale dell'Ateneo.</p>`;
}
