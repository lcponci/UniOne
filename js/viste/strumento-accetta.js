// Strumento "da che voto conviene accettare", usato nella pagina del corso e quando ricevi un voto.

import { esc, num, voto as fVoto, percento, dataBreve } from '../ui.js';
import * as M from '../modello.js';
import * as dati from '../dati.js';
import { simula, votoIntegrato } from '../calcoli/carriera.js';
import { votoLaurea } from '../calcoli/laurea.js';
import { distribuzione, soglie, votoSoglia, attesa } from '../calcoli/accetta.js';

const K = 'unione.stime';
const leggi = () => { try { return JSON.parse(localStorage.getItem(K) || '{}'); } catch { return {}; } };
const scrivi = v => { try { localStorage.setItem(K, JSON.stringify(v)); } catch { /* */ } };

// Effetto di un voto in un insegnamento (o modulo) su media finale e voto di laurea.
// Gli altri esami mancanti: voti del simulatore se ci sono, altrimenti la media attuale.
export function effettoVoto(idIns, v, lode = false) {
  const C = M.carrieraAttuale();
  let sim = {};
  try { sim = JSON.parse(localStorage.getItem('unione.simulatore') || '{}'); } catch { /* */ }
  const ins = M.insegnamento(idIns);
  const riferimento = C.mediaPonderata ?? 24;
  const ipotesi = {};
  for (const e of C.esami) if (e.conVoto && e.stato !== 'superato') ipotesi[e.id] = sim[e.id]?.voto ? sim[e.id] : { voto: riferimento };
  let idEsame = idIns, votoEsame = v, lodeEsame = lode, nota = '';
  if (ins?.tipo === 'modulo') {
    const padre = C.esami.find(e => e.id === ins.modulo_di);
    idEsame = padre.id;
    const regola = dati.json(padre.regole)?.integrato || {};
    const moduli = padre.moduli.map(m => m.id === idIns ? { ...m, voto: v, lode } : m.superato ? m : { ...m, voto: Math.round(riferimento), lode: false });
    const calc = votoIntegrato(moduli, regola);
    votoEsame = calc.voto; lodeEsame = calc.lode;
    nota = `Il voto finale di ${padre.nome} sarebbe ${fVoto(calc.voto, calc.lode)} (media pesata dei moduli ${num(calc.media)}).`;
  }
  ipotesi[idEsame] = { voto: votoEsame, lode: lodeEsame };
  // se l'esame risulta già superato (es. voto da decidere su esame già nel libretto) lo sostituisco
  const C2 = { ...C, esami: C.esami.map(e => e.id === idEsame ? { ...e, stato: 'da_sostenere', voto: null } : e) };
  const S = simula(C2, ipotesi);
  const regola = M.regolamentoLaurea();
  let laurea = null;
  if (regola && S.completo) {
    let scelte = {};
    try { scelte = JSON.parse(localStorage.getItem('unione.laurea.scelte') || '{}'); } catch { /* */ }
    laurea = votoLaurea(regola, S, C, scelte);
  }
  return { media: S.mediaPonderata, laurea: laurea?.finale ?? null, totale: laurea?.valori?.[(regola?.passi || []).at(-2)?.var] ?? null, nota, riferimento, usaSimulatore: Object.keys(sim).length > 0 };
}

export function strumentoAccetta(box, idIns, { votoRicevuto = null, dopoQuesto = true } = {}) {
  const ins = M.insegnamento(idIns);
  const regole = dati.json(ins?.regole) || dati.json(M.insegnamento(ins?.modulo_di)?.regole) || {};
  const fine = M.fineAnnoAccademico();
  const rimasti = M.appelliRimasti(idIns, fine);
  const tutte = leggi();
  const st = { min: 20, moda: 25, max: 29, p: 70, costo: 0.5, tentativi: rimasti.length, ...(tutte[idIns] || {}) };
  if (st.tentativi == null) st.tentativi = rimasti.length;

  const dist = distribuzione(st.min, st.moda, st.max);
  const S = soglie({ dist, pSupero: st.p / 100, costo: st.costo, tentativi: Math.max(0, st.tentativi) });
  const k = Math.max(0, st.tentativi);
  const soglia = votoSoglia(S.V, k);
  const rifiutoOk = regole.rifiuto?.consentito !== false;

  const righeVoti = [];
  for (let v = 18; v <= 31; v++) {
    const e = effettoVoto(idIns, Math.min(30, v), v === 31);
    righeVoti.push({ v, ...e });
  }
  const conV = effettoVoto(idIns, Math.min(30, Math.round(S.V[k])), false);

  box.innerHTML = `
  ${!rifiutoOk ? `<div class="riquadro ko"><p><b>In questo corso il voto non si può rifiutare.</b> ${esc(regole.rifiuto?.note || '')}</p></div>` : regole.rifiuto?.note ? `<div class="riquadro att"><p><b>Regole del corso:</b> ${esc(regole.rifiuto.note)}</p></div>` : ''}
  <div class="griglia-2">
    <div class="sezione">
      <h3>La tua stima per un nuovo tentativo</h3>
      <form class="campi" data-stime>
        <label class="campo">Voto più basso<input type="number" name="min" min="18" max="31" value="${st.min}"></label>
        <label class="campo">Più probabile<input type="number" name="moda" min="18" max="31" value="${st.moda}"></label>
        <label class="campo">Più alto<input type="number" name="max" min="18" max="31" value="${st.max}"></label>
        <label class="campo">Probabilità di superarlo (%)<input type="number" name="p" min="1" max="100" value="${st.p}"></label>
        <label class="campo">Quanto ti costa un tentativo (punti)<input type="number" name="costo" min="0" max="5" step="0.25" value="${st.costo}"></label>
        <label class="campo">Appelli ancora disponibili${dopoQuesto ? ' dopo questo' : ''}<input type="number" name="tentativi" min="0" max="12" value="${st.tentativi}"></label>
      </form>
      <p class="piccolo grigio">31 = 30 e lode. Il «costo» traduce in punti di voto il tempo e la fatica di un altro appello (e gli altri esami che rimandi): 0 = nessun costo. ${rimasti.length ? `In calendario ci sono ${rimasti.length} appelli entro la fine dell'anno accademico: ${rimasti.map(a => esc(dataBreve(a.data))).join(', ')}.` : 'Nessun appello in calendario entro la fine dell\'anno accademico.'}</p>
      <div class="riquadro ${votoRicevuto != null ? (votoRicevuto >= soglia ? 'ok' : 'att') : ''}">
        <p style="font-size:1.1rem"><b>${k ? `Con ${k} ${k === 1 ? 'appello' : 'appelli'} ancora a disposizione, conviene accettare da ${soglia > 30 ? '30 e lode' : soglia} in su.` : `Senza altri appelli, rifiutare vale quanto il voto che prenderesti più avanti: circa ${num(S.V[0], 1)}.`}</b></p>
        ${votoRicevuto != null ? `<p>Hai ricevuto <b>${votoRicevuto}</b>: secondo i tuoi numeri ${votoRicevuto >= soglia ? '<b>conviene accettare</b>' : '<b>conviene rifiutare e riprovare</b>'}${Math.abs(votoRicevuto - S.V[k]) < 1 ? ', ma la differenza è minima: decidi tu in base a come ti senti' : ''}.</p>` : ''}
        <p class="piccolo">È una soglia calcolata, non un ordine: cambia le stime e guarda come si sposta.</p>
      </div>
    </div>
    <div class="sezione">
      <h3>Il ragionamento</h3>
      <p class="piccolo">Rifiutare vale quanto il voto che ti aspetti di ottenere <i>giocando bene</i> gli appelli rimasti. Si calcola partendo dall'ultimo:</p>
      <ol class="passaggi">${S.righe.map(r => `<li class="${r.k === k ? 'finale' : ''}"><span>${r.k === 0 ? 'Nessun appello rimasto' : `${r.k} ${r.k === 1 ? 'appello rimasto' : 'appelli rimasti'}`}</span><span class="formula">V(${r.k}) = ${esc(r.spiegazione)}</span><span class="valore">${num(r.valore)}</span></li>`).join('')}</ol>
      <p class="piccolo">Con k appelli rimasti accetti un voto se è almeno V(k). Per V(k) conta il voto migliore tra «quello che prendi» e «riprovare ancora» (E[max]), pesato per la probabilità di superare.</p>
      <details class="piega"><summary>La distribuzione dei voti che hai stimato</summary>
        <table><thead><tr><th>Voto</th><th class="dx">Probabilità (se superi)</th></tr></thead><tbody>${dist.map(d => `<tr><td class="num">${d.voto > 30 ? '30 e lode' : d.voto}</td><td class="dx num">${percento(d.p, 1)}</td></tr>`).join('')}</tbody></table>
        <p class="piccolo">Voto medio atteso se superi: ${num(attesa(dist))}. Forma «a triangolo»: più probabile il voto centrale, meno gli estremi.</p>
      </details>
    </div>
  </div>
  <h3>Effetto del voto sulla carriera</h3>
  <p class="piccolo grigio">Gira la rotella per scegliere il voto. Gli altri esami mancanti sono valutati ${conV.usaSimulatore ? 'con i voti del simulatore (dove ci sono) o' : ''} alla tua media attuale (${num(conV.riferimento)}). ${esc(conV.nota ? 'Per i moduli: ' + conV.nota.replace(/sarebbe.*$/, 'conta il voto finale dell\'esame integrato.') : '')}</p>
  <div class="tabella-scorre"><table class="tabella-ruota">
    <thead><tr><th>Voto</th><th class="dx">Media ponderata finale</th><th class="dx">Differenza col voto soglia</th><th class="dx">Voto di laurea stimato</th></tr></thead>
    <tbody><tr>
      <td><div class="ruota" tabindex="0" role="spinbutton" aria-label="Voto" aria-valuemin="18" aria-valuemax="31" data-ruota>
        ${righeVoti.map(r => `<div class="ruota-voce" data-v="${r.v}">${r.v > 30 ? '30L' : r.v}</div>`).join('')}
      </div><div class="ruota-nota" data-nota></div></td>
      <td class="dx num grande" data-c="media"></td><td class="dx num grande" data-c="diff"></td><td class="dx num grande" data-c="laurea"></td>
    </tr></tbody>
  </table></div>
  <p class="piccolo grigio">Nota come cambia poco il voto di laurea tra un voto e l'altro: l'arrotondamento finale spesso assorbe le differenze di un punto.</p>`;

  // la rotella del voto: scorre a scatti, la riga si aggiorna
  const scrivi1 = v => {
    const r = righeVoti.find(x => x.v === v);
    const c = n => box.querySelector(`[data-c="${n}"]`);
    c('media').textContent = num(r.media, 3);
    c('diff').textContent = r.media != null && conV.media != null ? (Math.abs(r.media - conV.media) < 5e-4 ? '0' : (r.media > conV.media ? '+' : '−') + num(Math.abs(r.media - conV.media), 3)) : '—';
    c('laurea').textContent = r.laurea != null ? num(r.laurea, 0) : '—';
    box.querySelector('[data-nota]').textContent = [v === soglia ? 'è la soglia' : '', v === votoRicevuto ? 'è il voto ricevuto' : ''].filter(Boolean).join(' · ');
  };
  ruota(box.querySelector('[data-ruota]'), votoRicevuto ?? Math.min(31, soglia), scrivi1);

  box.querySelector('[data-stime]').addEventListener('change', e => {
    const f = new FormData(e.currentTarget);
    const n = {};
    for (const [kk, v] of f.entries()) n[kk] = Number(v);
    if (n.min > n.max) [n.min, n.max] = [n.max, n.min];
    n.moda = Math.min(n.max, Math.max(n.min, n.moda));
    tutte[idIns] = n;
    scrivi(tutte);
    strumentoAccetta(box, idIns, { votoRicevuto, dopoQuesto });
  });
}

// Rotella a scatti (come la sveglia dell'iPhone): scorri, trascini, tocchi una voce o usi le frecce.
function ruota(el, iniziale, cambia) {
  const voci = [...el.querySelectorAll('.ruota-voce')];
  const alto = () => voci[0].offsetHeight || 36;
  let attuale = null;
  const segna = i => {
    i = Math.max(0, Math.min(voci.length - 1, i));
    const v = Number(voci[i].dataset.v);
    if (v === attuale) return;
    attuale = v;
    voci.forEach((x, j) => x.classList.toggle('scelta', j === i));
    el.setAttribute('aria-valuenow', v);
    el.setAttribute('aria-valuetext', v > 30 ? '30 e lode' : String(v));
    cambia(v);
  };
  const vai = (i, liscio = true) => el.scrollTo({ top: Math.max(0, Math.min(voci.length - 1, i)) * alto(), behavior: liscio ? 'smooth' : 'auto' });
  const i0 = Math.max(0, voci.findIndex(x => Number(x.dataset.v) === iniziale));
  requestAnimationFrame(() => { vai(i0, false); segna(i0); });
  let t;
  el.addEventListener('scroll', () => { const i = Math.round(el.scrollTop / alto()); segna(i); clearTimeout(t); t = setTimeout(() => segna(Math.round(el.scrollTop / alto())), 90); }, { passive: true });
  voci.forEach((x, i) => x.addEventListener('click', () => vai(i)));
  el.addEventListener('keydown', e => {
    const i = voci.findIndex(x => Number(x.dataset.v) === attuale);
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); vai(i + 1); }
    if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); vai(i - 1); }
  });
}
