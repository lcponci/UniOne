// Carriera: panoramica (mappa dei tre anni, andamento), simulatore "e se…", voto di laurea.

import { esc, num, voto, votoBreve, dataMedia, percento, etichetta, passaggi, plurale, primoAvvio } from '../ui.js';
import * as M from '../modello.js';
import { andamento, pesi, simula } from '../calcoli/carriera.js';
import { votoLaurea } from '../calcoli/laurea.js';
import { lineeTempo } from '../grafici.js';

const K_SIM = 'unione.simulatore';
const K_LAUREA = 'unione.laurea.scelte';
const leggi = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? d; } catch { return d; } };
const scrivi = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* */ } };

let selezionato = null;
let vistaTabella = false;

export function vista(main, [sezione = 'panoramica']) {
  const linguette = [['panoramica', 'Panoramica'], ['simulatore', 'Simulatore «e se…»'], ['laurea', 'Voto di laurea']];
  main.innerHTML = `
  <header class="titolo-pagina">
    <span class="occhiello">${esc(M.percorso()?.nome || '')}</span>
    <h1>La mia carriera</h1>
  </header>
  <nav class="linguette" aria-label="Parti della carriera">${linguette.map(([id, n]) => `<a href="#/carriera/${id}" aria-current="${id === sezione}">${n}</a>`).join('')}</nav>
  <div id="contenuto" class="sezione"></div>`;
  const c = main.querySelector('#contenuto');
  if (!M.carrieraAttuale().esami.length) { c.innerHTML = primoAvvio(); return; }
  if (sezione === 'simulatore') simulatore(c);
  else if (sezione === 'laurea') laurea(c);
  else panoramica(c);
}

// ---------------------------------------------------------------- panoramica

function panoramica(c) {
  const C = M.carrieraAttuale();
  const P = pesi(C);
  const perAnno = {};
  for (const e of C.esami) (perAnno[e.anno] ||= []).push(e);
  const anni = Object.keys(perAnno).map(Number).sort();

  c.innerHTML = `
  <section class="cifre" aria-label="Numeri della carriera">
    <div class="cifra"><b class="num">${C.cfuAcquisiti}<small> / ${C.totCfu}</small></b><span>CFU acquisiti</span></div>
    <div class="cifra"><b class="num">${C.cfuMancanti}</b><span>CFU mancanti</span></div>
    <div class="cifra"><b class="num">${num(C.mediaPonderata)}</b><span>media ponderata sui CFU</span></div>
    <div class="cifra"><b class="num">${num(C.mediaAritmetica)}</b><span>media aritmetica</span></div>
    <div class="cifra"><b class="num">${C.nLodi}</b><span>${C.nLodi === 1 ? 'lode' : 'lodi'}</span></div>
  </section>
  ${C.cfuSospesi ? `<div class="riquadro att"><p>${C.cfuSospesi} CFU di moduli superati sono <b>in sospeso</b>: entrano in carriera quando completi l'esame integrato.</p></div>` : ''}

  <section class="foglio" aria-labelledby="h-mappa">
    <h2 id="h-mappa">I tre anni <span class="occhiello">larghezza = CFU</span></h2>
    <p class="grigio piccolo">Ogni blocco è un esame, largo quanto i suoi CFU. Toccalo per vedere quanto pesa sulla media.</p>
    <div class="mappa" style="${scalaMappa(perAnno)}">${anni.map(a => `
      <div class="mappa-anno"><span class="occhiello">${a}° anno</span>
        <div class="mappa-riga">${perAnno[a].map(e => blocco(e)).join('')}</div>
      </div>`).join('')}
    </div>
    <div class="legenda"><span><i class="l-superato"></i>superato</span><span><i class="l-in_corso"></i>in corso (moduli)</span><span><i></i>da sostenere</span><span>✓ = idoneità superata</span></div>
    <div id="dettaglio-blocco"></div>
  </section>

  <section class="foglio" aria-labelledby="h-andamento">
    <h2 id="h-andamento">Andamento delle medie <button class="link" id="mostra-tabella" type="button">${vistaTabella ? 'Mostra il grafico' : 'Mostra la tabella'}</button></h2>
    <div class="legenda"><span><i class="l-serie-1"></i>media ponderata</span><span><i class="l-serie-2"></i>media aritmetica</span></div>
    <div id="grafico-andamento"></div>
  </section>

  <section class="foglio" aria-labelledby="h-esami">
    <h2 id="h-esami">Tutti gli esami</h2>
    <div class="tabella-scorre"><table>
      <thead><tr><th>Insegnamento</th><th class="dx">Anno</th><th class="dx">CFU</th><th class="dx">Voto</th><th>Data</th><th>Stato</th><th class="dx" title="Quota della media finale">Peso</th></tr></thead>
      <tbody>${C.esami.map(e => {
        const p = P.find(x => x.esame.id === e.id);
        return `<tr class="cliccabile ${e.stato === 'superato' ? '' : 'riga-tenue'}" onclick="location.hash='#/corso/${esc(e.id)}'">
          <td><a href="#/corso/${esc(e.id)}">${esc(e.nome)}</a>${e.moduli.length ? `<div class="piccolo grigio sans">${e.moduli.map(m => `${esc(m.nome)}: ${m.superato ? votoBreve(m.voto, m.lode) : '—'}`).join(' · ')}</div>` : ''}</td>
          <td class="dx num">${e.anno}</td><td class="dx num">${e.cfu}</td>
          <td class="dx num">${e.stato === 'superato' ? (e.conVoto ? voto(e.voto, e.lode) : 'idoneo') : '—'}</td>
          <td class="num">${e.data ? esc(dataMedia(e.data)) : ''}</td>
          <td>${statoEsame(e)}</td>
          <td class="dx num">${p ? percento(p.quota, 1) : '—'}</td></tr>`;
      }).join('')}</tbody>
      <tfoot><tr><td>Totale</td><td></td><td class="dx num">${C.cfuAcquisiti} / ${C.totCfu}</td><td class="dx num">${num(C.mediaPonderata)}</td><td colspan="3" class="grigio piccolo">media ponderata</td></tr></tfoot>
    </table></div>
    <p class="piccolo grigio">«Peso» è la parte della media finale che dipende da quell'esame: CFU dell'esame diviso per i ${C.cfuConVotoTotali} CFU con voto del piano. Un voto più alto di 1 punto in un esame che pesa il 5% alza la media finale di 0,05.</p>
  </section>`;

  const g = c.querySelector('#grafico-andamento');
  const pt = andamento(C).filter(x => x.mediaPonderata != null);
  if (vistaTabella) {
    g.innerHTML = `<div class="tabella-scorre"><table><thead><tr><th>Data</th><th>Esame</th><th class="dx">Voto</th><th class="dx">CFU totali</th><th class="dx">Ponderata</th><th class="dx">Aritmetica</th></tr></thead><tbody>${pt.map(x => `<tr><td class="num">${esc(dataMedia(x.data))}</td><td>${esc(x.esame.nome)}</td><td class="dx num">${x.esame.conVoto ? voto(x.esame.voto, x.esame.lode) : 'idoneo'}</td><td class="dx num">${x.cfu}</td><td class="dx num">${num(x.mediaPonderata)}</td><td class="dx num">${num(x.mediaAritmetica)}</td></tr>`).join('')}</tbody></table></div>`;
  } else {
    lineeTempo(g, pt.map(x => ({ x: x.data, etichetta: `${dataMedia(x.data)} · ${x.esame.nome} (${x.esame.conVoto ? votoBreve(x.esame.voto, x.esame.lode) : 'idoneo'})`, valori: { p: x.mediaPonderata, a: x.mediaAritmetica } })),
      [{ chiave: 'p', nome: 'Ponderata', colore: 'var(--serie-1)' }, { chiave: 'a', nome: 'Aritmetica', colore: 'var(--serie-2)' }],
      { yMin: Math.max(18, Math.floor(Math.min(...pt.map(x => Math.min(x.mediaPonderata, x.mediaAritmetica))) - 1)), yMax: 30, larghezza: Math.max(340, Math.min(1100, g.clientWidth || 720)), altezza: 280, descrizione: 'Andamento della media ponderata e aritmetica dopo ogni esame' });
  }
  c.querySelector('#mostra-tabella').onclick = () => { vistaTabella = !vistaTabella; panoramica(c); };
  c.querySelectorAll('.blocco').forEach(b => b.addEventListener('click', () => { selezionato = selezionato === b.dataset.id ? null : b.dataset.id; panoramica(c); }));
  if (selezionato) mostraDettaglio(c.querySelector('#dettaglio-blocco'), C, P);
}

// Una colonna della griglia = 1 CFU, uguale per tutti gli anni: la larghezza resta proporzionale anche su schermi stretti
// (lì un anno va su due righe da metà CFU ciascuna).
function scalaMappa(perAnno) {
  const tot = Math.max(1, ...Object.values(perAnno).map(l => l.reduce((s, e) => s + Math.round(e.cfu), 0)));
  const max = Math.max(1, ...Object.values(perAnno).flat().map(e => Math.round(e.cfu)));
  return `--cfu-riga:${tot};--cfu-mezza:${Math.max(max, Math.ceil(tot / 2))}`;
}

function blocco(e, ipotesi = null) {
  const h = ipotesi?.[e.id];
  const classe = `blocco ${e.stato} ${e.conVoto ? '' : 'idoneita'} ${h && e.stato !== 'superato' ? 'ipotetico' : ''}`;
  const v = e.stato === 'superato' ? (e.conVoto ? votoBreve(e.voto, e.lode) : '✓') : h?.voto ? `${votoBreve(h.voto, h.lode)}?` : '';
  return `<button type="button" class="${classe}" data-id="${esc(e.id)}" aria-pressed="${selezionato === e.id}" style="--cfu:${Math.max(1, Math.round(e.cfu))}"
    title="${esc(`${e.nome} · ${e.cfu} CFU${v ? ' · ' + v : ''}`)}"><span class="n">${esc(e.cfu <= 3 && e.sigla ? e.sigla : e.nome)}</span><span class="v">${esc(v)}</span><span class="c">${e.cfu} CFU</span></button>`;
}

function statoEsame(e) {
  if (e.stato === 'superato') {
    if (e.statoLibretto === 'calcolato') return etichetta('calcolato dai moduli', 'att');
    if (e.statoLibretto === 'accettato') return etichetta('da verbalizzare', 'att');
    return etichetta('superato', 'ok');
  }
  if (e.stato === 'in_corso') return etichetta('in corso', 'blu');
  return etichetta('da sostenere');
}

function mostraDettaglio(box, C, P) {
  const e = C.esami.find(x => x.id === selezionato);
  if (!e) return;
  const p = P.find(x => x.esame.id === e.id);
  let testo;
  if (!e.conVoto) testo = `<p>${esc(e.nome)} è un'idoneità: dà ${e.cfu} CFU ma <b>non entra nella media</b>.</p>`;
  else {
    testo = `<p><b>${esc(e.nome)}</b> vale ${e.cfu} CFU su ${C.cfuConVotoTotali} con voto: pesa il <b>${percento(p.quota, 1)}</b> della media finale.</p>
    <p class="piccolo">Ogni punto in più o in meno in questo esame sposta la media finale di <b>${num(p.quota, 3)}</b> (= ${e.cfu} ÷ ${C.cfuConVotoTotali}).</p>`;
    if (p.valore != null && p.contributo != null) {
      const segno = p.contributo >= 0 ? 'alza' : 'abbassa';
      testo += `<p class="piccolo">Oggi, con ${voto(e.voto, e.lode)}${e.lode && C.lodeVale !== 30 ? ` (vale ${C.lodeVale})` : ''}, ${segno} la media ponderata attuale di <b>${num(Math.abs(p.contributo), 3)}</b>: (${num(p.valore)} − ${num(C.mediaPonderata)}) × ${e.cfu} ÷ ${C.cfuConVoto}.</p>`;
    }
  }
  box.innerHTML = `<div class="riquadro">${testo}<p><a href="#/corso/${esc(e.id)}">Apri il corso →</a></p></div>`;
}

// ---------------------------------------------------------------- simulatore

function simulatore(c) {
  const C = M.carrieraAttuale();
  const ipotesi = leggi(K_SIM, {});
  const mancanti = C.esami.filter(e => e.conVoto && e.stato !== 'superato');
  const S = simula(C, ipotesi);
  const regola = M.regolamentoLaurea();
  const scelte = leggi(K_LAUREA, {});
  const VL = S.completo && regola ? votoLaurea(regola, S, C, scelte) : null;
  const perAnno = {};
  for (const e of C.esami) (perAnno[e.anno] ||= []).push(e);

  c.innerHTML = `
  <p class="grigio">Scrivi un voto ipotetico per gli esami che mancano: vedi subito come cambiano media e voto di laurea. Le ipotesi restano solo su questo dispositivo e non toccano i tuoi dati.</p>
  <div class="griglia-2">
    <section class="foglio" aria-labelledby="h-ipotesi">
      <h2 id="h-ipotesi">Voti ipotetici <span class="occhiello">${plurale(mancanti.length, 'esame', 'esami')}</span></h2>
      <div class="campi sans">
        <label class="campo">Riempi i vuoti con<input type="number" id="tutti" min="18" max="30" step="1" placeholder="es. 26"></label>
        <button class="btn secondario piccolo" type="button" id="applica-tutti">Applica</button>
        <button class="btn secondario piccolo" type="button" id="svuota">Svuota tutto</button>
      </div>
      <div class="tabella-scorre"><table>
        <thead><tr><th>Esame</th><th class="dx">CFU</th><th class="dx">Voto</th><th>Lode</th></tr></thead>
        <tbody>${mancanti.map(e => `<tr><td>${esc(e.nome)}<div class="piccolo grigio sans">${e.anno}° anno${e.stato === 'in_corso' ? ' · moduli in corso' : ''}</div></td><td class="dx num">${e.cfu}</td>
          <td class="dx"><input type="number" min="18" max="30" step="1" data-voto="${esc(e.id)}" value="${esc(ipotesi[e.id]?.voto ?? '')}" aria-label="Voto ipotetico per ${esc(e.nome)}"></td>
          <td><input type="checkbox" data-lode="${esc(e.id)}" ${ipotesi[e.id]?.lode ? 'checked' : ''} aria-label="Lode"></td></tr>`).join('')}</tbody>
      </table></div>
    </section>

    <section class="foglio" aria-labelledby="h-risultato">
      <h2 id="h-risultato">Risultato</h2>
      <section class="cifre">
        <div class="cifra"><b class="num">${num(S.mediaPonderata)}</b><span>media ponderata ${S.completo ? 'finale' : 'con le ipotesi date'}</span></div>
        <div class="cifra"><b class="num">${num(S.mediaAritmetica)}</b><span>media aritmetica</span></div>
        <div class="cifra"><b class="num">${VL ? num(VL.finale, 0) : '—'}</b><span>voto di laurea${VL?.lode?.possibile ? ' (lode possibile)' : ''}</span></div>
      </section>
      <p class="piccolo grigio">Oggi: media ponderata ${num(C.mediaPonderata)} su ${C.cfuConVoto} CFU. ${S.completo ? '' : `Mancano ancora ${plurale(S.mancanti.length, 'voto ipotetico', 'voti ipotetici')} per il voto di laurea.`}</p>
      <h3>Come si arriva alla media</h3>
      <p class="piccolo">Somma di (voto × CFU) = <b class="num">${num(S.lista.reduce((s, e) => s + (e.lode && e.voto >= 30 ? C.lodeVale : e.voto) * e.cfu, 0), 0)}</b>, divisa per <b class="num">${S.cfuConVoto}</b> CFU con voto = <b class="num">${num(S.mediaPonderata, 3)}</b>.</p>
      ${VL ? `<h3>Voto di laurea con queste ipotesi</h3>${passaggi(VL.dettaglio.map(d => ({ ...d, finale: d.var === regola.risultato })))}<p class="piccolo"><a href="#/carriera/laurea">Cambia i punti della prova finale e le altre scelte →</a></p>` : ''}
      <div class="mappa" style="${scalaMappa(perAnno)}">${Object.keys(perAnno).sort().map(a => `<div class="mappa-anno"><span class="occhiello">${a}° anno</span><div class="mappa-riga">${perAnno[a].map(e => blocco(e, ipotesi)).join('')}</div></div>`).join('')}</div>
      <div class="legenda"><span><i class="l-superato"></i>superato</span><span><i style="border:1px dashed var(--blu)"></i>voto ipotetico (con «?»)</span></div>
    </section>
  </div>`;

  const salva = () => { scrivi(K_SIM, ipotesi); simulatore(c); };
  c.querySelectorAll('[data-voto]').forEach(inp => inp.addEventListener('change', () => {
    const v = Number(inp.value);
    if (!inp.value || !Number.isFinite(v)) delete ipotesi[inp.dataset.voto];
    else ipotesi[inp.dataset.voto] = { ...(ipotesi[inp.dataset.voto] || {}), voto: Math.max(18, Math.min(30, Math.round(v))) };
    salva();
  }));
  c.querySelectorAll('[data-lode]').forEach(inp => inp.addEventListener('change', () => {
    const id = inp.dataset.lode;
    ipotesi[id] = { voto: 30, ...(ipotesi[id] || {}), lode: inp.checked };
    if (inp.checked) ipotesi[id].voto = 30;
    salva();
  }));
  c.querySelector('#applica-tutti').onclick = () => {
    const v = Number(c.querySelector('#tutti').value);
    if (!Number.isFinite(v) || v < 18 || v > 30) return;
    for (const e of mancanti) if (!ipotesi[e.id]?.voto) ipotesi[e.id] = { voto: Math.round(v) };
    salva();
  };
  c.querySelector('#svuota').onclick = () => { for (const k of Object.keys(ipotesi)) delete ipotesi[k]; salva(); };
}

// ---------------------------------------------------------------- voto di laurea

function laurea(c) {
  const C = M.carrieraAttuale();
  const regola = M.regolamentoLaurea();
  if (!regola) {
    c.innerHTML = `<div class="riquadro att"><p>Manca il regolamento del voto di laurea (<code>regole/voto-laurea.json</code>). Passalo a Claude con la skill <b>/aggiorna</b>: lo traduce in passaggi calcolabili.</p></div>`;
    return;
  }
  const scelte = leggi(K_LAUREA, {});
  const ipotesi = leggi(K_SIM, {});
  const S = simula(C, ipotesi);
  const usaSim = S.completo && Object.keys(ipotesi).length;
  const base = usaSim ? S : C;
  const VL = votoLaurea(regola, base, C, scelte);

  c.innerHTML = `
  <div class="griglia-2">
    <section class="foglio" aria-labelledby="h-reg">
      <h2 id="h-reg">Il calcolo, passo per passo</h2>
      <p class="grigio piccolo">${usaSim ? 'Con i voti ipotetici del simulatore per gli esami mancanti.' : `Con gli esami superati finora (media di oggi). Per una stima a fine percorso, completa il <a href="#/carriera/simulatore">simulatore</a>.`}</p>
      ${!usaSim && !C.cfuConVoto ? `<div class="riquadro att"><p><b>Non hai ancora esami con voto</b>: il risultato qui sotto dipende solo dalle tue scelte a destra e non è una stima. Per una stima usa il <a href="#/carriera/simulatore">simulatore</a>.</p></div>` : ''}
      ${passaggi(VL.dettaglio.map(d => ({ ...d, finale: d.var === regola.risultato })))}
      ${VL.lode ? `<div class="riquadro ${VL.lode.possibile ? 'ok' : ''}"><p><b>Lode: ${VL.lode.possibile ? 'possibile' : 'no'}.</b> ${esc(VL.lode.spiegazione)}</p></div>` : ''}
      ${VL.errori.length ? `<div class="riquadro ko"><p>Il regolamento contiene una formula che non riesco a calcolare: ${esc(VL.errori[0].errore)}</p></div>` : ''}
    </section>
    <section class="foglio" aria-labelledby="h-scelte">
      <h2 id="h-scelte">Le parti che dipendono da te</h2>
      <form class="campi" id="scelte">${(regola.input || []).map(inp => inp.tipo === 'sino'
        ? `<label class="campo spunta largo"><input type="checkbox" name="${esc(inp.var)}" ${Number(scelte[inp.var] ?? inp.predefinito) ? 'checked' : ''}> ${esc(inp.etichetta)}</label>${inp.spiegazione ? `<p class="piccolo grigio campo largo">${esc(inp.spiegazione)}</p>` : ''}`
        : `<label class="campo largo">${esc(inp.etichetta)}: <b class="num" data-mostra="${esc(inp.var)}">${num(Number(scelte[inp.var] ?? inp.predefinito))}</b>
            <input type="range" name="${esc(inp.var)}" min="${inp.min}" max="${inp.max}" step="${inp.passo || 1}" value="${esc(scelte[inp.var] ?? inp.predefinito)}"></label>${inp.spiegazione ? `<p class="piccolo grigio campo largo">${esc(inp.spiegazione)}</p>` : ''}`).join('')}
      </form>
      <h3>Valori di partenza</h3>
      <table><tbody>
        <tr><td>Media ponderata <code>media_ponderata</code></td><td class="dx num">${num(VL.iniziali.media_ponderata, 3)}</td></tr>
        <tr><td>Media aritmetica <code>media_aritmetica</code></td><td class="dx num">${num(VL.iniziali.media_aritmetica, 3)}</td></tr>
        <tr><td>Lodi <code>n_lodi</code></td><td class="dx num">${VL.iniziali.n_lodi}</td></tr>
        <tr><td>CFU con voto <code>cfu_con_voto</code></td><td class="dx num">${VL.iniziali.cfu_con_voto}</td></tr>
      </tbody></table>
      <details class="piega"><summary>Da dove viene questo regolamento</summary>
        <p class="piccolo">${esc(regola.titolo || '')}<br>Fonte: ${esc(regola.fonte || '—')} · inserito il ${esc(regola.inserito_il || '—')}</p>
        <p class="piccolo">Il file è <code>${esc(M.percorso()?.regolamento_laurea || '')}</code> nei tuoi dati: ogni passo è una formula leggibile, che puoi rifare con la calcolatrice.</p>
      </details>
    </section>
  </div>`;

  const form = c.querySelector('#scelte');
  form.addEventListener('input', e => {
    const t = e.target;
    const m = form.querySelector(`[data-mostra="${t.name}"]`);
    if (m) m.textContent = num(Number(t.value));
  });
  form.addEventListener('change', e => {
    const t = e.target;
    scelte[t.name] = t.type === 'checkbox' ? (t.checked ? 1 : 0) : Number(t.value);
    scrivi(K_LAUREA, scelte);
    laurea(c);
    c.querySelector(`[name="${t.name}"]`)?.focus();
  });
}
