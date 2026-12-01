// Una prova dell'archivio: risultato, distribuzione della classe, statistiche, analisi.

import { esc, num, dataLunga, percento, numero, etichetta } from '../ui.js';
import * as M from '../modello.js';
import * as dati from '../dati.js';
import { markdown, intestazione } from '../markdown.js';
import { istogramma } from '../calcoli/statistica.js';
import { istogramma as disegnaIstogramma } from '../grafici.js';
import { dueGruppi, intervalloProporzione } from '../calcoli/statistica.js';
import { riassuntoClasse } from './archivio.js';
import { esitoProva } from './corso.js';

let tabellaClasse = false;

export function vista(main, [id]) {
  const p = dati.riga('prove', id);
  if (!p) { main.innerHTML = '<p class="vuoto">Prova non trovata.</p>'; return; }
  const c = riassuntoClasse(p);
  const regole = dati.json(M.insegnamento(p.insegnamento)?.regole);
  const soglia = regole?.prove?.find(x => numero(p.massimo) === x.massimo)?.soglia ?? 18;
  const analisi = p.analisi ? dati.file(p.analisi) : null;
  const metaAn = analisi ? intestazione(analisi) : {};

  main.innerHTML = `
  <header class="titolo-pagina">
    <span class="briciole"><a href="#/archivio">Archivio</a> › <a href="#/corso/${esc(p.insegnamento)}/storico">${esc(M.nomeIns(p.insegnamento))}</a></span>
    <h1>${esc(p.nome)}</h1>
    <span class="sotto">${esc(M.nomeIns(p.insegnamento))} · ${esc(dataLunga(p.data))}</span>
  </header>
  <section class="cifre">
    <div class="cifra"><b class="num">${p.punteggio ? `${esc(p.punteggio)}<small>${p.massimo ? ' / ' + esc(p.massimo) : ''}</small>` : esc(p.voto || '—')}</b><span>il tuo risultato</span></div>
    ${p.voto && p.punteggio ? `<div class="cifra"><b class="num">${esc(p.voto)}</b><span>voto proposto</span></div>` : ''}
    <div class="cifra"><b>${esitoProva(p)}</b><span>esito</span></div>
    ${c?.pos ? `<div class="cifra"><b class="num">${num(c.pos.percentile, 0)}%</b><span>della classe sotto di te (${c.pos.posto}° posto su ${c.pos.n})</span></div>` : ''}
    ${c?.media != null ? `<div class="cifra"><b class="num">${num(c.media, 1)}</b><span>media della classe</span></div>` : ''}
  </section>
  ${p.note ? `<p>${esc(p.note)}</p>` : ''}
  ${c ? `<section class="foglio" id="classe"></section>` : `<div class="riquadro"><p>Per questa prova non ci sono dati della classe. Quando li hai (elenco dei voti, PDF o solo statistiche) passali a Claude con <b>/aggiorna</b>: li salva nell'archivio e fa l'analisi.</p></div>`}
  ${analisi ? `<article class="foglio"><div class="testo-md">${markdown(analisi)}</div><p class="piccolo grigio">Analisi scritta il ${esc(metaAn.scritta_il || '—')} · fonte dei dati: ${esc(metaAn.fonte || '—')} · file <code>${esc(p.analisi)}</code></p></article>` : ''}
  <p class="piccolo grigio">Fonte: ${esc(p.fonte || '—')} · inserita il ${esc(p.inserito_il || '—')}${p.modificato_il ? ` · modificata il ${esc(p.modificato_il)}` : ''}</p>`;

  if (c) classe(main.querySelector('#classe'), p, c, soglia);
}

function classe(box, p, c, soglia) {
  if (c.da === 'statistiche') {
    const s = c.s;
    const prom = numero(s.n_promossi), pres = numero(s.n_presenti);
    const ic = prom != null && pres ? intervalloProporzione(prom, pres) : null;
    box.innerHTML = `<h2>Com'è andata la classe <span class="occhiello">solo statistiche</span></h2>
      <p class="grigio piccolo">Il docente ha pubblicato solo un riassunto: niente distribuzione completa.</p>
      <table><tbody>
        ${[['Iscritti', s.n_iscritti], ['Presenti', s.n_presenti], ['Promossi', s.n_promossi], ['Media', s.media], ['Mediana', s.mediana], ['Deviazione standard', s.dev_std], ['Minimo', s.minimo], ['Massimo', s.massimo]].filter(([, v]) => v).map(([k, v]) => `<tr><td>${k}</td><td class="dx num">${esc(v)}</td></tr>`).join('')}
        ${ic ? `<tr><td>Percentuale di promossi</td><td class="dx num">${percento(ic.p)} <span class="grigio piccolo">(tra ${percento(ic.da)} e ${percento(ic.a)} con il 95% di fiducia)</span></td></tr>` : ''}
      </tbody></table>
      ${s.note ? `<p class="piccolo">${esc(s.note)}</p>` : ''}
      ${c.mio != null && c.media != null ? `<p>Il tuo ${num(c.mio)} è <b>${c.mio >= c.media ? 'sopra' : 'sotto'}</b> la media della classe di ${num(Math.abs(c.mio - c.media), 1)} punti.</p>` : ''}`;
    return;
  }
  const d = c.stat;
  const max = numero(p.massimo) || Math.ceil(d.max);
  const ampiezza = max > 40 ? Math.ceil(max / 20) : 1;
  const classi = istogramma(c.valori, { da: Math.min(0, Math.floor(d.min)), a: Math.max(max, Math.ceil(d.max)), ampiezza });
  const g2 = dueGruppi(c.valori);
  const promossi = c.valori.filter(v => v >= soglia).length;
  const ic = intervalloProporzione(promossi, d.n);
  box.innerHTML = `<h2>Com'è andata la classe <span class="occhiello">${d.n} risultati</span> <button class="link" type="button" data-tab>${tabellaClasse ? 'Mostra il grafico' : 'Mostra la tabella'}</button></h2>
    <div class="legenda"><span><i style="background:var(--serie-1);border:0"></i>studenti per ${esc(c.colonna)}</span><span><i style="background:var(--serie-2);border:0"></i>la tua fascia</span></div>
    <div id="isto"></div>
    <div class="griglia-2">
      <table><tbody>
        <tr><td>Media</td><td class="dx num">${num(d.media, 2)} <span class="grigio piccolo">± ${num(1.96 * d.erroreMedia, 1)}</span></td></tr>
        <tr><td>Mediana</td><td class="dx num">${num(d.mediana, 1)}</td></tr>
        <tr><td>Deviazione standard</td><td class="dx num">${num(d.ds, 2)}</td></tr>
        <tr><td>Quartili (25% – 75%)</td><td class="dx num">${num(d.q1, 1)} – ${num(d.q3, 1)}</td></tr>
        <tr><td>Minimo – massimo</td><td class="dx num">${num(d.min, 1)} – ${num(d.max, 1)}</td></tr>
        <tr><td>Sufficienti (≥ ${num(soglia)})</td><td class="dx num">${promossi} su ${d.n} (${percento(ic.p)})</td></tr>
      </tbody></table>
      <table><tbody>
        ${c.pos ? `<tr><td>Il tuo risultato</td><td class="dx num">${num(c.mio)}</td></tr>
        <tr><td>Studenti sotto / pari / sopra</td><td class="dx num">${c.pos.sotto} / ${c.pos.pari} / ${c.pos.sopra}</td></tr>
        <tr><td>Percentile</td><td class="dx num">${num(c.pos.percentile, 1)}</td></tr>
        <tr><td>Scarto dalla media</td><td class="dx num">${c.mio - d.media >= 0 ? '+' : ''}${num(c.mio - d.media, 1)} (${num((c.mio - d.media) / (d.ds || 1), 2)} deviazioni standard)</td></tr>` : ''}
        <tr><td>Coefficiente di bimodalità</td><td class="dx num">${d.bimodalita != null ? num(d.bimodalita, 3) : '—'} ${d.bimodalita > 0.555 ? etichetta('due gruppi?', 'att') : ''}</td></tr>
        ${g2 && d.bimodalita > 0.555 ? `<tr><td>Se si divide a ${num(g2.soglia, 1)}</td><td class="dx num">${g2.basso.n} con media ${num(g2.basso.media, 1)} · ${g2.alto.n} con media ${num(g2.alto.media, 1)}</td></tr>` : ''}
      </tbody></table>
    </div>
    <p class="piccolo grigio">Il coefficiente di bimodalità sopra 0,555 è un <i>indizio</i> di due gruppi distinti, non una prova; con meno di 30 risultati va preso con molta cautela${d.n < 30 ? ' (qui sono solo ' + d.n + ')' : ''}. Il «±» sulla media è l'intervallo al 95%.</p>`;
  const isto = box.querySelector('#isto');
  if (tabellaClasse) isto.innerHTML = `<div class="tabella-scorre"><table><thead><tr><th>Fascia</th><th class="dx">Studenti</th></tr></thead><tbody>${classi.filter(x => x.n).map(x => `<tr><td class="num">${num(x.da, 1)}${ampiezza > 1 ? '–' + num(x.a, 1) : ''}</td><td class="dx num">${x.n}</td></tr>`).join('')}</tbody></table></div>`;
  else disegnaIstogramma(isto, classi, { mio: c.mio, soglia, etichettaX: c.colonna, descrizione: `Distribuzione dei risultati della classe: ${d.n} studenti, media ${num(d.media, 1)}` });
  box.querySelector('[data-tab]').onclick = () => { tabellaClasse = !tabellaClasse; classe(box, p, c, soglia); };
}
