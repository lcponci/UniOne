// Strategie per le prove a crocette: quando rispondere, due strategie a confronto, foglio da prova.

import { esc, num, percento } from '../ui.js';
import { tabellaTipo, confronta, valoreAtteso } from '../calcoli/strategie.js';
import { barreProbabilita } from '../grafici.js';

const K = 'unione.scenari';
const leggi = () => { try { return JSON.parse(localStorage.getItem(K) || '{}'); } catch { return {}; } };
const scrivi = v => { try { localStorage.setItem(K, JSON.stringify(v)); } catch { /* */ } };

const segno = n => (n > 0 ? '+' : n < 0 ? '−' : '') + num(Math.abs(n));

export function strategie(box, idIns, regole) {
  const prove = (regole?.prove || []).filter(p => p.tipi_domanda?.length);
  if (!prove.length) {
    box.innerHTML = `<p class="vuoto">Per questo corso non ci sono prove a crocette con regole di punteggio. Quando le passi a Claude (/aggiorna), qui compaiono le strategie.</p>`;
    return;
  }
  box.innerHTML = prove.map((p, i) => `<section class="sezione" data-prova="${i}"></section>`).join('<hr style="border:0;border-top:1px solid var(--filetto);width:100%">');
  prove.forEach((p, i) => unaProva(box.querySelector(`[data-prova="${i}"]`), idIns, p));
}

function unaProva(box, idIns, prova) {
  const chiave = `${idIns}/${prova.id}`;
  const tutti = leggi();
  const sc = tutti[chiave] || {};
  const nuovo = !tutti[chiave]; // primo accesso: scenario d'esempio (metà sicure, un quarto con 1 esclusa)
  const tipi = Object.fromEntries(prova.tipi_domanda.map(t => [t.id, t]));
  const base = sc.base ?? prova.base ?? 0;

  // gruppi: per ogni tipo, "sicure" + per ogni livello di esclusione
  const gruppi = [];
  const righeScenario = [];
  for (const d of prova.domande || []) {
    const t = tipi[d.tipo];
    const s = sc[d.tipo] || {};
    let usate = 0;
    const certe = Math.min(d.quante, s.certe ?? (nuovo ? Math.round(d.quante / 2) : 0));
    usate += certe;
    const livelli = [];
    for (let e = 1; e <= t.opzioni - 2; e++) {
      const n = Math.max(0, Math.min(d.quante - usate, s['e' + e] ?? (nuovo && e === 1 ? Math.round(d.quante / 4) : 0)));
      usate += n;
      livelli.push({ e, n });
    }
    const caso = d.quante - usate;
    if (certe) gruppi.push({ tipo: t, certa: true, fiducia: (s.fiducia ?? 95) / 100, escluse: 0, quante: certe, etichetta: `${t.nome}: sicure` });
    for (const l of livelli) if (l.n) gruppi.push({ tipo: t, certa: false, escluse: l.e, quante: l.n, etichetta: `${t.nome}: ne escludo ${l.e}` });
    if (caso) gruppi.push({ tipo: t, certa: false, escluse: 0, quante: caso, etichetta: `${t.nome}: a caso` });
    righeScenario.push({ d, t, certe, livelli, caso, fiducia: s.fiducia ?? 95 });
  }
  const R = confronta(gruppi, prova.soglia ?? 18, base);

  box.innerHTML = `
  <h3>${esc(prova.nome)} <span class="occhiello">${[prova.durata, `massimo ${num(prova.massimo)}`, `soglia ${num(prova.soglia ?? 18)}`].filter(Boolean).map(esc).join(' · ')}</span></h3>
  ${prova.note ? `<p class="piccolo grigio">${esc(prova.note)}</p>` : ''}

  <h4>1. Per ogni tipo di domanda: quando conviene rispondere</h4>
  <p class="piccolo">Se escludi <i>e</i> opzioni su <i>k</i> e scegli a caso tra le altre, indovini con probabilità 1/(k−e). Il punteggio atteso è <b>giusta × 1/(k−e) + sbagliata × (k−e−1)/(k−e)</b>: se supera il punteggio della risposta vuota, conviene rispondere.</p>
  <div class="griglia-3">${prova.tipi_domanda.map(t => {
    const T = tabellaTipo(t);
    return `<div class="foglio" style="padding:14px">
      <b>${esc(t.nome)}</b>
      <span class="piccolo grigio sans">${t.opzioni} opzioni · giusta ${segno(t.giusta)} · sbagliata ${segno(t.sbagliata)} · vuota ${segno(t.vuota ?? 0)}</span>
      <table><thead><tr><th>Escluse</th><th class="dx">Indovini</th><th class="dx">Atteso</th><th>Conviene?</th></tr></thead><tbody>
      ${T.righe.map(r => `<tr><td class="num">${r.escluse}</td><td class="dx num">1/${r.rimaste}</td><td class="dx num">${segno(r.ev)}</td><td>${r.decisione === 'rispondi' ? '<b style="color:var(--verde)">rispondi</b>' : r.decisione === 'indifferente' ? 'indifferente' : '<span style="color:var(--rosso)">lascia vuota</span>'}</td></tr>`).join('')}
      </tbody></table>
      <p class="piccolo" style="margin:0"><b>${T.daEscluse === 0 ? 'Conviene sempre rispondere, anche a caso.' : T.daEscluse == null ? 'Non conviene mai tirare a indovinare: rispondi solo se sei sicuro.' : `Rispondi solo se hai escluso almeno ${T.daEscluse} ${T.daEscluse === 1 ? 'opzione' : 'opzioni'}.`}</b></p>
    </div>`;
  }).join('')}</div>

  <h4>2. Il tuo scenario: due strategie a confronto</h4>
  ${nuovo ? '<p class="piccolo grigio">Scenario d’esempio: metà domande sicure e un quarto in cui escludi un’opzione. Cambialo con i tuoi numeri.</p>' : ''}
  <p class="piccolo">Dimmi quante domande pensi di sapere e quante riesci a ridurre: calcolo il punteggio atteso e la probabilità di arrivare a ${num(prova.soglia ?? 18)} con le due strategie. Puoi rifarlo durante la prova, a mente, con la tabella del punto 1.</p>
  <form class="sezione" data-scenario>
    <div class="tabella-scorre"><table>
      <thead><tr><th>Tipo</th><th class="dx">Domande</th><th class="dx">Sicure</th>${Array.from({ length: Math.max(...prova.tipi_domanda.map(t => t.opzioni)) - 2 }, (_, i) => `<th class="dx">Ne escludo ${i + 1}</th>`).join('')}<th class="dx">A caso</th></tr></thead>
      <tbody>${righeScenario.map(r => `<tr><td>${esc(r.t.nome)}</td><td class="dx num">${r.d.quante}</td>
        <td class="dx"><input type="number" min="0" max="${r.d.quante}" name="${esc(r.t.id)}.certe" value="${r.certe}"></td>
        ${Array.from({ length: Math.max(...prova.tipi_domanda.map(t => t.opzioni)) - 2 }, (_, i) => { const l = r.livelli[i]; return l ? `<td class="dx"><input type="number" min="0" max="${r.d.quante}" name="${esc(r.t.id)}.e${l.e}" value="${l.n}"></td>` : '<td></td>'; }).join('')}
        <td class="dx num">${r.caso}</td></tr>`).join('')}</tbody>
    </table></div>
    <div class="campi">
      <label class="campo">Quanto sei sicuro delle «sicure» (%)<input type="number" name="fiducia" min="50" max="100" value="${righeScenario[0]?.fiducia ?? 95}"></label>
      <label class="campo">Punti da altre parti della prova<input type="number" name="base" step="0.5" value="${base}"></label>
    </div>
  </form>
  <div class="griglia-2">
    ${colonnaStrategia('Puntare a un voto alto', 'Rispondi solo dove il punteggio atteso è positivo (rispetto alla risposta vuota): rende massimo il punteggio medio.', R.alto, gruppi, 'alto')}
    ${colonnaStrategia('Superare con il minimo indispensabile', 'Scegli quante domande rischiare in ogni gruppo per rendere massima la probabilità di arrivare alla soglia: a volte conviene rischiare di più (o di meno). Si discosta dall’altra strategia solo se guadagna almeno 2 punti percentuali.', R.minimo, gruppi, 'minimo')}
  </div>
  ${JSON.stringify(R.alto.risposte) === JSON.stringify(R.minimo.risposte) ? '<p class="piccolo grigio">In questo scenario le due strategie coincidono.</p>' : ''}

  <details class="piega"><summary>3. Foglio da tenere a mente durante la prova</summary>
    <div class="riquadro">${prova.tipi_domanda.map(t => {
      const T = tabellaTipo(t);
      return `<p><b>${esc(t.nome)}</b> (${segno(t.giusta)} / ${segno(t.sbagliata)} / ${segno(t.vuota ?? 0)}): ${T.daEscluse === 0 ? 'rispondi sempre' : T.daEscluse == null ? 'solo se sicuro' : `rispondi se ne hai escluse ≥ ${T.daEscluse}`}. A caso vale ${segno(valoreAtteso(t, 0))}${T.daEscluse ? `, con ${T.daEscluse} escluse ${segno(valoreAtteso(t, T.daEscluse))}` : ''}.</p>`;
    }).join('')}</div>
  </details>`;

  box.querySelectorAll('[data-grafico]').forEach(g => {
    const r = g.dataset.grafico === 'alto' ? R.alto : R.minimo;
    barreProbabilita(g, r.punti.filter(([, p]) => p > 0.0005), { soglia: prova.soglia ?? 18, larghezza: 460, descrizione: 'Probabilità di ogni punteggio' });
  });
  box.querySelector('[data-scenario]').addEventListener('change', e => {
    const f = new FormData(e.currentTarget);
    const n = { base: Number(f.get('base')) || 0 };
    for (const [k, v] of f.entries()) {
      if (!k.includes('.')) continue;
      const [tipo, campo] = k.split('.');
      (n[tipo] ||= {})[campo] = Math.max(0, Number(v) || 0);
    }
    const fid = Number(f.get('fiducia')) || 95;
    for (const t of prova.tipi_domanda) (n[t.id] ||= {}).fiducia = fid;
    tutti[chiave] = n;
    scrivi(tutti);
    unaProva(box, idIns, prova);
  });
}

function colonnaStrategia(titolo, spiegazione, r, gruppi, id) {
  return `<div class="foglio" style="padding:16px">
    <b>${esc(titolo)}</b>
    <p class="piccolo grigio" style="margin:0">${esc(spiegazione)}</p>
    <div class="cifre"><div class="cifra"><b class="num">${num(r.atteso, 1)}</b><span>punteggio atteso</span></div><div class="cifra"><b class="num">${percento(r.pSoglia)}</b><span>probabilità di superare</span></div></div>
    <table><tbody>${gruppi.map((g, i) => `<tr><td>${esc(g.etichetta)}</td><td class="dx num">${r.risposte[i] === g.quante ? `rispondi a tutte (${g.quante})` : r.risposte[i] === 0 ? 'lascia vuote' : `rispondi a ${r.risposte[i]} su ${g.quante}`}</td></tr>`).join('') || '<tr><td class="grigio">Inserisci il tuo scenario qui sopra.</td></tr>'}</tbody></table>
    <div data-grafico="${id}"></div>
  </div>`;
}
