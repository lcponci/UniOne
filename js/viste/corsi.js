// Elenco dei corsi, per anno.

import { esc, voto, dataBreve, etichetta } from '../ui.js';
import * as M from '../modello.js';

export function vista(main) {
  const C = M.carrieraAttuale();
  const perAnno = {};
  for (const e of C.esami) (perAnno[e.anno] ||= []).push(e);
  main.innerHTML = `
  <header class="titolo-pagina"><span class="occhiello">Schede, regole d'esame, strategie</span><h1>Corsi</h1></header>
  ${Object.keys(perAnno).sort().map(a => `
    <section class="sezione">
      <div class="sezione-titolo"><h2>${a}° anno</h2><span class="occhiello">${perAnno[a].reduce((s, e) => s + e.cfu, 0)} CFU</span></div>
      <div class="schede">${perAnno[a].map(scheda).join('')}</div>
    </section>`).join('')}`;
}

function scheda(e) {
  const ins = e.riga;
  const prossimo = M.appelliRimasti(e.id)[0] || e.moduli.map(m => M.appelliRimasti(m.id)[0]).filter(Boolean).sort((a, b) => (a.data < b.data ? -1 : 1))[0];
  const daDecidere = M.votiDaDecidere().filter(p => p.insegnamento === e.id || e.moduli.some(m => m.id === p.insegnamento));
  return `<a class="scheda ${e.stato === 'superato' ? 'fatto' : ''}" href="#/corso/${esc(e.id)}">
    <div class="azioni" style="justify-content:space-between"><span class="sigla">${esc(e.sigla)}</span><span class="meta">${e.cfu} CFU · ${e.semestre === 'annuale' ? 'annuale' : e.semestre + '° semestre'}</span></div>
    <h3>${esc(e.nome)}</h3>
    ${ins.docenti ? `<span class="meta">${esc(ins.docenti)}</span>` : ''}
    ${e.moduli.length ? `<span class="meta">Moduli: ${e.moduli.map(m => `${esc(m.nome)} ${m.superato ? '✓' : ''}`).join(' · ')}</span>` : ''}
    <div class="azioni">
      ${e.stato === 'superato' ? (e.conVoto ? `<span class="voto num">${voto(e.voto, e.lode)}</span>` : etichetta('idoneo', 'ok')) : ''}
      ${daDecidere.length ? etichetta('voto da decidere', 'att') : ''}
      ${e.stato !== 'superato' && prossimo ? `<span class="meta">Prossimo appello: ${esc(dataBreve(prossimo.data))}</span>` : ''}
      ${e.stato === 'in_corso' ? etichetta('in corso', 'blu') : ''}
    </div>
  </a>`;
}
