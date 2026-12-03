// Requisiti (propedeuticità, CFU minimi per borsa e tasse, sbarramenti) e scadenze.
// Ogni voce si può ignorare (es. una rata che non paghi), e così un'intera categoria (es. tutto ciò che riguarda la DSU).
// Le voci ignorate non danno avvisi e finiscono in fondo, da dove si ripristinano.

import { esc, dataMedia, quando, etichetta, si, numero, giorniDa, notifica } from '../ui.js';
import * as M from '../modello.js';
import * as dati from '../dati.js';

const LIVELLI = { ok: ['soddisfatto', 'ok'], possibile: ['raggiungibile con gli appelli scelti', 'att'], rischio: ['a rischio', 'ko'], mancato: ['non raggiunto', 'ko'], bloccato: ['mancano esami richiesti', 'att'] };

export function vista(main) {
  const R = M.statoRequisiti();
  const scadTutte = [...dati.tabella('scadenze')].sort((a, b) => (a.data < b.data ? -1 : 1));
  const ignCat = M.categorieIgnorate();
  const cfu = R.filter(q => q.tipo !== 'propedeuticita' && !q.ignorato).sort((a, b) => (a.entro || '') < (b.entro || '') ? -1 : 1);
  const prop = R.filter(q => q.tipo === 'propedeuticita' && !q.ignorato);
  const scad = scadTutte.filter(s => !M.ignorato(s));
  const ignorati = [...R.filter(q => q.ignorato).map(q => ({ tabella: 'requisiti', r: q.r })), ...scadTutte.filter(s => M.ignorato(s)).map(s => ({ tabella: 'scadenze', r: s }))];
  const t = M.carrieraAttuale();
  // categorie presenti nei dati (più quelle già ignorate)
  const presenti = new Set([...dati.tabella('requisiti').map(M.categoriaDi), ...scadTutte.map(M.categoriaDi), ...ignCat]);
  const categorie = Object.keys(M.NOMI_CATEGORIE).filter(c => presenti.has(c));
  const bottoneIgnora = (tabella, id) => `<button class="link piccolo" type="button" data-ignora="${esc(tabella)}" data-id="${esc(id)}" title="Non mi interessa: niente più avvisi">ignora</button>`;

  main.innerHTML = `
  <header class="titolo-pagina"><span class="occhiello">Cosa serve per andare avanti</span><h1>Requisiti e scadenze</h1></header>

  ${categorie.length ? `<section class="foglio">
    <div class="testa"><h2>Cosa ti interessa</h2><span class="occhiello">tocca per ignorare o ripristinare</span></div>
    <div class="indice" role="group" aria-label="Categorie">${categorie.map(c => `<a href="#" data-categoria="${esc(c)}" aria-pressed="${!ignCat.has(c)}" class="${ignCat.has(c) ? 'spenta' : ''}">${ignCat.has(c) ? '✕ ' : '✓ '}${esc(M.NOMI_CATEGORIE[c])}</a>`).join('')}</div>
    <p class="piccolo grigio" style="margin:0">Una categoria ignorata sparisce da qui, dalla home e dagli avvisi, anche per le voci che arriveranno in futuro. La scelta è salvata nei tuoi dati: vale su tutti i dispositivi.</p>
  </section>` : ''}

  <div class="cruscotto">
  <section class="foglio c-7">
    <div class="testa"><h2>CFU minimi e sbarramenti</h2></div>
    ${cfu.length ? cfu.map(q => {
      const [testo, tipo] = LIVELLI[q.livello];
      const perc = Math.min(100, (q.ora / (q.minimi || 1)) * 100), percPot = Math.min(100, ((q.ora + q.potenziali) / (q.minimi || 1)) * 100);
      return `<div class="sezione" style="gap:6px;padding:10px 0;border-bottom:1px solid var(--filetto)">
        <div class="azioni" style="justify-content:space-between"><b>${esc(q.r.titolo)}</b><span class="azioni">${etichetta(testo, tipo)}${bottoneIgnora('requisiti', q.r.id)}</span></div>
        <span class="piccolo grigio sans">${esc(q.r.ambito || '')} · servono ${q.minimi} CFU entro il ${esc(dataMedia(q.entro))}${q.passato ? ' (scadenza passata)' : ' · ' + esc(quando(q.entro))}${q.integratiCompleti ? ' · gli esami integrati contano solo se completi' : ''}</span>
        <div class="barra-prob" role="img" aria-label="${q.ora} CFU su ${q.minimi}"><i style="width:${perc}%"></i></div>
        <span class="piccolo">${q.passato ? `Alla scadenza avevi ${q.ora} CFU validi.` : `Oggi hai <b>${q.ora}</b> CFU validi${q.integratiCompleti && t.cfuSospesi ? ` (esclusi ${t.cfuSospesi} CFU di moduli in sospeso)` : ''}${q.mancano > 0 ? `; ne mancano <b>${q.mancano}</b>.` : ': requisito già raggiunto.'}`}
        ${!q.passato && q.mancano > 0 && q.potenziali ? ` Con gli appelli che hai scelto o a cui sei iscritto prima della scadenza potresti aggiungerne ${q.potenziali} (arriveresti a ${q.ora + q.potenziali}${percPot >= 100 ? ', abbastanza' : ', non abbastanza'}).` : ''}
        ${!q.passato && q.mancano > 0 && !q.potenziali ? ' Tra gli appelli scelti o a cui sei iscritto non ce ne sono abbastanza prima della scadenza: per questo è segnato «a rischio». Diventa «raggiungibile» quando scegli in calendario appelli che bastano.' : ''}</span>
        ${q.r.note ? `<span class="piccolo grigio">${esc(q.r.note)}</span>` : ''}
      </div>`;
    }).join('') : '<p class="vuoto">Nessun requisito di CFU da seguire. Quando esce un bando che ti interessa (borsa DSU, tasse), passalo a Claude con /aggiorna.</p>'}
  </section>

  <section class="foglio c-5">
    <div class="testa"><h2>Scadenze</h2></div>
    ${scad.length ? `<div class="righe">${scad.map(s => {
      const g = giorniDa(s.data);
      return `<div class="${si(s.fatto) || g < -30 ? 'riga-tenue' : ''}" style="flex-wrap:wrap"><span class="cresci" style="white-space:normal"><b>${esc(s.titolo)}</b><span class="piccolo grigio"> · ${esc(dataMedia(s.data))}</span>${s.note ? `<div class="piccolo grigio">${esc(s.note)}</div>` : ''}</span>
        <span class="azioni">${si(s.fatto) ? etichetta('fatto', 'ok') : g < 0 ? etichetta('scaduta', 'ko') : `${etichetta(quando(s.data), g <= (numero(s.avviso_giorni) ?? 14) ? 'att' : '')} <button class="btn piccolo verde" type="button" data-azione="scadenza" data-id="${esc(s.id)}">Fatto</button>`}${bottoneIgnora('scadenze', s.id)}</span></div>`;
    }).join('')}</div>` : '<p class="vuoto">Nessuna scadenza da seguire.</p>'}
  </section>
  </div>

  <section class="foglio">
    <div class="testa"><h2>Propedeuticità</h2></div>
    ${prop.length ? `<div class="tabella-scorre"><table><thead><tr><th>Per sostenere</th><th>Servono prima</th><th>Stato</th><th></th></tr></thead><tbody>
      ${prop.map(q => `<tr><td><a href="#/corso/${esc(q.r.insegnamento)}">${esc(M.nomeIns(q.r.insegnamento))}</a></td>
        <td>${q.richiesti.map(x => `${esc(M.nomeIns(x))}${q.mancano.includes(x) ? '' : ' ✓'}`).join(', ')}</td>
        <td>${q.sostenuto ? etichetta('esame già superato', 'ok') : !q.mancano.length ? etichetta('puoi sostenerlo', 'ok') : q.conflitto?.mancanoPrima.length ? etichetta(`hai scelto il ${q.conflitto.appello.data.split('-').reverse().join('/')} ma prima mancano ${q.conflitto.mancanoPrima.map(M.siglaIns).join(', ')}`, 'ko') : etichetta('non ancora: mancano esami', 'att')}</td>
        <td class="dx">${bottoneIgnora('requisiti', q.r.id)}</td></tr>`).join('')}
    </tbody></table></div>` : '<p class="vuoto">Nessuna propedeuticità da seguire.</p>'}
  </section>

  ${ignorati.length ? `<details class="piega foglio">
    <summary>Ignorati (${ignorati.length})</summary>
    <div class="righe">${ignorati.map(({ tabella, r }) => {
      const perCategoria = ignCat.has(M.categoriaDi(r)) && !si(r.ignorato);
      return `<div><span class="cresci" style="white-space:normal">${esc(r.titolo)} <span class="piccolo grigio">· ${esc(M.NOMI_CATEGORIE[M.categoriaDi(r)] || '')}${r.data ? ' · ' + esc(dataMedia(r.data)) : r.entro ? ' · entro ' + esc(dataMedia(r.entro)) : ''}</span></span>
        ${perCategoria ? `<span class="piccolo grigio">ignorata tutta la categoria</span><button class="link piccolo" type="button" data-categoria="${esc(M.categoriaDi(r))}">ripristina la categoria</button>`
          : `<button class="link piccolo" type="button" data-ripristina="${esc(tabella)}" data-id="${esc(r.id)}">ripristina</button>`}</div>`;
    }).join('')}</div>
  </details>` : ''}`;

  main.querySelectorAll('[data-ignora]').forEach(b => b.addEventListener('click', () => segna(b.dataset.ignora, b.dataset.id, 'sì')));
  main.querySelectorAll('[data-ripristina]').forEach(b => b.addEventListener('click', () => segna(b.dataset.ripristina, b.dataset.id, 'no')));
  main.querySelectorAll('[data-categoria]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); cambiaCategoria(b.dataset.categoria); }));
}

function segna(tabella, id, valore) {
  const r = dati.riga(tabella, id);
  if (!r) return;
  const voce = dati.modifica([{ t: 'riga', tabella, id, valori: { ignorato: valore } }], `${valore === 'sì' ? 'Ignorato' : 'Ripristinato'}: ${r.titolo}`);
  notifica(valore === 'sì' ? `Ignorato: ${r.titolo}.` : `Ripristinato: ${r.titolo}.`, { annulla: () => dati.annulla(voce) });
}

function cambiaCategoria(c) {
  const ign = M.categorieIgnorate();
  const era = ign.has(c);
  era ? ign.delete(c) : ign.add(c);
  const voce = dati.modifica([{ t: 'riga', tabella: 'preferenze', id: 'ignora_categorie', valori: { valore: [...ign].join(',') } }], `${era ? 'Ripristinata' : 'Ignorata'} la categoria ${M.NOMI_CATEGORIE[c]}`);
  notifica(era ? `Di nuovo visibile: ${M.NOMI_CATEGORIE[c]}.` : `Ignorata la categoria ${M.NOMI_CATEGORIE[c]}.`, { annulla: () => dati.annulla(voce) });
}
