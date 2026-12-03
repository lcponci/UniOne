// Archivio: conserva TUTTO. Ogni prova sostenuta (parziali, scritti, orali, tentativi rifiutati o non superati),
// divisa per corso, con il tuo risultato e il grafico della classe. La Carriera invece ha solo i voti finali.

import { esc, num, dataMedia, etichetta, numero, annoAccademico } from '../ui.js';
import * as M from '../modello.js';
import * as dati from '../dati.js';
import { descrivi, posizione, istogramma } from '../calcoli/statistica.js';
import { istogramma as disegnaIstogramma } from '../grafici.js';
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

const st = { anno: 'tutti' };

export function vista(main) {
  const tutte = [...dati.tabella('prove')].sort((a, b) => (a.data < b.data ? 1 : -1));
  const anni = [...new Set(tutte.map(p => annoAccademico(p.data)))].sort().reverse();
  if (st.anno !== 'tutti' && !anni.includes(st.anno)) st.anno = 'tutti';
  const prove = tutte.filter(p => st.anno === 'tutti' || annoAccademico(p.data) === st.anno);
  const C = M.carrieraAttuale();
  // ordine dei corsi: come nel piano di studi (i moduli subito dopo il loro esame)
  const ordine = [];
  for (const e of C.esami) { ordine.push(e.id); for (const m of e.moduli) ordine.push(m.id); }
  const perCorso = new Map();
  for (const p of prove) { if (!perCorso.has(p.insegnamento)) perCorso.set(p.insegnamento, []); perCorso.get(p.insegnamento).push(p); }
  const corsi = [...perCorso.keys()].sort((a, b) => (ordine.indexOf(a) + 1 || 999) - (ordine.indexOf(b) + 1 || 999));
  const conClasse = tutte.filter(p => riassuntoClasse(p)).length;

  main.innerHTML = `
  <header class="titolo-pagina"><span class="occhiello">Ogni prova, per sempre</span><h1>Archivio</h1>
    <span class="sotto">Tutte le prove sostenute, anche quelle non superate o con voto rifiutato, divise per corso. Per ognuna: il tuo risultato e com'è andata la classe. I voti finali degli esami sono in <a href="#/carriera">Carriera</a>.</span></header>
  <section class="cifre">
    <div class="cifra"><span class="etichetta-cifra">Prove</span><b class="num">${tutte.length}</b><span>in ${new Set(tutte.map(p => p.insegnamento)).size} corsi</span></div>
    <div class="cifra"><span class="etichetta-cifra">Con la classe</span><b class="num">${conClasse}</b><span>prove con i risultati della classe</span></div>
    <div class="cifra"><span class="etichetta-cifra">Analisi</span><b class="num">${tutte.filter(p => p.analisi).length}</b><span>analisi scritte</span></div>
    <div class="cifra"><span class="etichetta-cifra">Non superate o rifiutate</span><b class="num">${tutte.filter(p => p.esito === 'non_superata' || p.decisione === 'rifiutato' || p.esito === 'ritirato').length}</b><span>restano qui anche loro</span></div>
  </section>
  ${anni.length > 1 ? `<div class="indice" role="group" aria-label="Anno accademico">${['tutti', ...anni].map(a => `<a href="#" data-anno="${esc(a)}" aria-current="${st.anno === a}">${a === 'tutti' ? 'Tutti gli anni' : 'A.a. ' + esc(a)}</a>`).join('')}</div>` : ''}
  ${corsi.length ? corsi.map(id => sezioneCorso(id, perCorso.get(id), C)).join('') : '<p class="vuoto">L\'archivio è vuoto: le prove compaiono qui quando segni un esito.</p>'}`;

  main.querySelectorAll('[data-anno]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); st.anno = a.dataset.anno; vista(main); }));
  // i grafici della classe, piccoli, dentro ogni scheda
  for (const box of main.querySelectorAll('[data-isto]')) {
    const p = dati.riga('prove', box.dataset.isto);
    const c = riassuntoClasse(p);
    const d = c.stat;
    const max = numero(p.massimo) || Math.ceil(d.max);
    const ampiezza = max > 40 ? Math.ceil(max / 20) : 1;
    const regole = dati.json(M.insegnamento(p.insegnamento)?.regole);
    const soglia = regole?.prove?.find(x => numero(p.massimo) === x.massimo)?.soglia ?? 18;
    disegnaIstogramma(box, istogramma(c.valori, { da: Math.min(0, Math.floor(d.min)), a: Math.max(max, Math.ceil(d.max)), ampiezza }),
      { mio: c.mio, soglia, altezza: 150, larghezza: 380, etichettaX: c.colonna, descrizione: `Risultati della classe: ${p.nome}` });
  }
}

function sezioneCorso(id, prove, C) {
  const esame = C.esami.find(e => e.id === id);
  const padre = C.esami.find(e => e.moduli.some(m => m.id === id));
  const mod = padre?.moduli.find(m => m.id === id);
  const finale = esame?.stato === 'superato' ? (esame.conVoto ? `voto finale ${esame.voto}${esame.lode ? ' e lode' : ''}` : 'idoneità') : mod?.superato ? `modulo superato: ${mod.voto}${mod.lode ? ' e lode' : ''}` : '';
  return `<section class="foglio">
    <div class="testa"><h2><span class="sigla">${esc(M.siglaIns(id))}</span> ${esc(M.nomeIns(id))}</h2>
      ${padre ? `<span class="piccolo grigio">modulo di ${esc(padre.nome)}</span>` : ''}
      <span class="occhiello">${prove.length} ${prove.length === 1 ? 'prova' : 'prove'}${finale ? ' · ' + esc(finale) : ''}</span>
      <a href="#/corso/${esc(id)}/storico">Corso →</a></div>
    <div class="schede-prove">${prove.map(schedaProva).join('')}</div>
  </section>`;
}

function schedaProva(p) {
  const c = riassuntoClasse(p);
  const risultato = p.punteggio ? `${esc(p.punteggio)}<small>${p.massimo ? ' / ' + esc(p.massimo) : ''}</small>` : esc(p.voto || '—');
  return `<article class="prova-scheda">
    <div class="ps-capo">
      <div><a class="ps-nome" href="#/prova/${esc(p.id)}">${esc(p.nome)}</a><div class="piccolo grigio">${esc(dataMedia(p.data))}${p.tipo ? ' · ' + esc(p.tipo) : ''}</div></div>
      <div class="ps-voto"><b class="num">${risultato}</b>${p.voto && p.punteggio ? `<span class="piccolo grigio">voto ${esc(p.voto)}</span>` : ''}</div>
    </div>
    <div class="azioni">${esitoProva(p)}${p.analisi ? ' ' + etichetta('analisi', 'blu') : ''}</div>
    ${c?.da === 'elenco' ? `<div data-isto="${esc(p.id)}"></div>` : ''}
    ${c ? `<div class="ps-classe">
        <span><b class="num">${c.n ?? '—'}</b> in classe</span>
        <span>media <b class="num">${c.media != null ? num(c.media, 1) : '—'}</b></span>
        ${c.pos ? `<span>sopra il <b class="num">${num(c.pos.percentile, 0)}%</b></span>` : c.mio != null && c.media != null ? `<span><b>${c.mio >= c.media ? 'sopra' : 'sotto'}</b> la media</span>` : ''}
      </div>` : '<p class="piccolo grigio" style="margin:0">Nessun dato della classe.</p>'}
    ${p.note ? `<p class="piccolo" style="margin:0">${esc(p.note)}</p>` : ''}
    <a class="piccolo" href="#/prova/${esc(p.id)}">${c || p.analisi ? 'Grafico completo e analisi →' : 'Apri la prova →'}</a>
  </article>`;
}
