// Orario delle lezioni (file auto/orario.csv, scaricato da Kairos con dati/strumenti/orario-kairos.mjs): niente pagina a sé.
// Si vede nel Calendario (vista «Settimana») e nella scheda di ogni corso.
// Il file può avere due forme:
//  - con la colonna «data»: una riga per ogni lezione, come su Kairos (recuperi, festività e semestri compresi);
//  - senza «data»: una sola settimana tipo (giorno, ora, aula), valida sempre.

import { esc, dataMedia, dataBreve, dataDa, iso, oggi, piuGiorni, GIORNI as NOMI_GIORNI } from '../ui.js';
import * as dati from '../dati.js';
import * as M from '../modello.js';
import { leggiCsv } from '../csv.js';

const GIORNI = ['lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
const minuti = h => { const [a, b] = String(h || '0:0').split(':').map(Number); return a * 60 + (b || 0); };

// Le lezioni, con l'insegnamento riconosciuto (per codice o per nome).
export function lezioni() {
  const testo = dati.file('auto/orario.csv');
  if (!testo) return [];
  const piano = dati.tabella('piano');
  const trova = v => piano.find(p => p.id === v) || piano.find(p => p.nome?.toLowerCase() === String(v).toLowerCase()) || null;
  return leggiCsv(testo).righe.filter(r => (r.data || r.giorno) && r.ora_inizio).map(r => {
    const ins = trova(r.insegnamento);
    const giorno = r.data ? NOMI_GIORNI[dataDa(r.data).getDay()] : r.giorno.toLowerCase();
    const tipo = r.tipo || 'Lezione';
    return {
      ...r, giorno, tipo,
      annullata: /annullat/i.test(tipo),
      speciale: !/^lezione$/i.test(tipo), // recupero, esercitazione, annullata…
      id: ins?.id || null, nome: ins?.nome || r.insegnamento, sigla: ins ? M.siglaIns(ins.id) : String(r.insegnamento).slice(0, 3),
    };
  }).sort((a, b) => ((a.data || '') + a.ora_inizio < (b.data || '') + b.ora_inizio ? -1 : 1));
}
export const lezioniDi = ids => lezioni().filter(l => ids.includes(l.id));
export const conDate = L => L.some(l => l.data);
export const aggiornato = () => lezioni().map(r => r.aggiornato_il).filter(Boolean).sort().at(-1);

// ---------------------------------------------------------------- settimane (orario con le date)

export const lunediDi = s => { const d = dataDa(s); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return iso(d); };
export const diSettimana = (L, lun) => { const dom = piuGiorni(lun, 6); return L.filter(l => l.data >= lun && l.data <= dom); };

// La settimana da mostrare all'inizio: quella della prossima lezione (da oggi in poi); a lezioni finite, l'ultima.
export function settimanaIniziale(L) {
  const o = oggi();
  const prossima = L.find(l => l.data >= o && !l.annullata);
  return lunediDi(prossima?.data || L.at(-1)?.data || o);
}

// Settimana tipo ricavata dalle lezioni con la data: stesso giorno, stessa ora, stesso corso = una riga.
// L'aula è la più frequente. Le lezioni ordinarie capitate una volta sola restano fuori (vanno tra le date particolari).
export function settimanaTipo(L) {
  const gruppi = new Map();
  for (const l of L) {
    const k = [l.giorno, l.ora_inizio, l.ora_fine, l.id || l.nome].join('|');
    if (!gruppi.has(k)) gruppi.set(k, { ...l, n: 0, dal: l.data, al: l.data, aule: {} });
    const g = gruppi.get(k);
    g.n++; g.al = l.data; g.aule[l.aula] = (g.aule[l.aula] || 0) + 1;
  }
  const tutti = [...gruppi.values()].map(g => ({ ...g, aula: Object.entries(g.aule).sort((a, b) => b[1] - a[1])[0][0], piuAule: Object.keys(g.aule).length > 1 }));
  const soglia = Math.min(2, Math.max(0, ...tutti.map(g => g.n)));
  return { regolari: tutti.filter(g => g.n >= soglia), unaVolta: tutti.filter(g => g.n < soglia) };
}

// ---------------------------------------------------------------- griglia

// Griglia della settimana: giorni in colonna, ore in verticale, una casella per lezione.
// Con { lunedi } le colonne portano anche la data e la colonna di oggi è evidenziata.
export function grigliaSettimana(lista, { evidenzia = [], lunedi = null } = {}) {
  if (!lista.length) return '';
  const giorni = GIORNI.filter((g, i) => i < 5 || lista.some(l => l.giorno === g));
  const da = Math.floor(Math.min(...lista.map(l => minuti(l.ora_inizio))) / 60) * 60;
  const a = Math.ceil(Math.max(...lista.map(l => minuti(l.ora_fine || l.ora_inizio) + (l.ora_fine ? 0 : 60))) / 60) * 60;
  const PX = 0.9; // pixel per minuto
  const ore = []; for (let m = da; m <= a; m += 60) ore.push(m);
  const dataDi = i => lunedi ? piuGiorni(lunedi, i) : null;
  return `<div class="orario" style="--colonne:${giorni.length}">
    <div class="or-testa"><span></span>${giorni.map(g => { const d = dataDi(GIORNI.indexOf(g)); return `<span class="${d === oggi() ? 'or-oggi' : ''}">${g.slice(0, 3)}${d ? ` ${dataDa(d).getDate()}` : ''}</span>`; }).join('')}</div>
    <div class="or-corpo" style="height:${(a - da) * PX}px">
      <div class="or-ore">${ore.map(m => `<span style="top:${(m - da) * PX}px">${String(m / 60).padStart(2, '0')}:00</span>`).join('')}</div>
      ${giorni.map(g => `<div class="or-giorno ${dataDi(GIORNI.indexOf(g)) === oggi() ? 'or-oggi' : ''}">${ore.map(m => `<i style="top:${(m - da) * PX}px"></i>`).join('')}
        ${lista.filter(l => l.giorno === g).map(l => {
          const ini = minuti(l.ora_inizio), fin = l.ora_fine ? minuti(l.ora_fine) : ini + 60;
          const tenue = evidenzia.length && !evidenzia.includes(l.id);
          const classi = ['or-lezione', tenue ? 'tenue' : '', l.speciale ? 'speciale' : '', l.annullata ? 'annullata' : ''].filter(Boolean).join(' ');
          return `<${l.id ? `a href="#/corso/${esc(l.id)}"` : 'div'} class="${classi}" style="top:${(ini - da) * PX}px;height:${(fin - ini) * PX - 2}px" title="${esc(`${l.nome} · ${l.ora_inizio}–${l.ora_fine} · ${l.aula || ''}${l.speciale ? ' · ' + l.tipo : ''}`)}">
            <b>${esc(l.sigla)}</b>${l.speciale ? `<span class="or-tipo">${esc(l.tipo.replace(/ lezione$/i, ''))}</span>` : ''}<span class="or-ora">${esc(l.ora_inizio)}–${esc(l.ora_fine || '')}</span><span class="or-aula">${esc(l.aula || '')}</span></${l.id ? 'a' : 'div'}>`;
        }).join('')}</div>`).join('')}
    </div></div>`;
}

// ---------------------------------------------------------------- orario di un corso (pagina del corso)

const GIORNO_MAIUSCOLO = g => g.replace(/^\p{L}/u, c => c.toUpperCase());
const ordina = (a, b) => GIORNI.indexOf(a.giorno) - GIORNI.indexOf(b.giorno) || (a.ora_inizio < b.ora_inizio ? -1 : 1);

export function orarioCorso(lez, conSigla) {
  const testa = `<div class="testa"><h2>Orario delle lezioni</h2><a href="#/calendario/settimana">Settimana →</a></div>`;
  const riga = (l, extra = '') => `<tr><td style="width:7em"><b>${esc(GIORNO_MAIUSCOLO(l.giorno))}</b></td><td class="num" style="white-space:nowrap">${esc(l.ora_inizio)}–${esc(l.ora_fine || '')}</td><td>${esc(l.aula || '')}${l.piuAule ? ' <span class="grigio piccolo">(di solito)</span>' : ''}${extra}</td>${conSigla ? `<td><span class="sigla">${esc(l.sigla)}</span></td>` : ''}</tr>`;

  if (!conDate(lez)) return `${testa}<table><tbody>${[...lez].sort(ordina).map(l => riga(l)).join('')}</tbody></table>${notaAggiornato()}`;

  const o = oggi();
  const lontano = s => s > piuGiorni(o, 7);
  const valide = lez.filter(l => !l.annullata);
  // corso per corso (in un integrato ci sono più moduli): settimana abituale, date particolari, periodo
  const perCorso = [...new Set(valide.map(l => l.id || l.nome))].map(k => {
    const L = valide.filter(l => (l.id || l.nome) === k);
    const future = L.filter(l => l.data >= o);
    const fine = L.at(-1).data;
    const { regolari, unaVolta } = settimanaTipo(L.filter(l => !l.speciale));
    return {
      sigla: L[0].sigla, inizio: future[0]?.data, fine, finito: !future.length,
      // le fasce smesse da più di tre settimane prima della fine (orario cambiato) non contano più
      regolari: regolari.filter(g => g.al >= piuGiorni(fine, -21)),
      particolari: future.filter(l => l.speciale || unaVolta.some(g => g.giorno === l.giorno && g.ora_inizio === l.ora_inizio && g.ora_fine === l.ora_fine)),
    };
  }).sort((a, b) => a.finito - b.finito || ((a.inizio || a.fine) < (b.inizio || b.fine) ? -1 : 1));
  const attivi = perCorso.filter(c => !c.finito);
  if (!attivi.length) {
    return `${testa}<p style="margin:0">Le lezioni sono finite: l'ultima è stata <b>${esc(dataMedia(perCorso.map(c => c.fine).sort().at(-1)))}</b>.</p>${notaAggiornato()}`;
  }
  const periodo = c => lontano(c.inizio) ? `dal <b>${esc(dataBreve(c.inizio))}</b> al ${esc(dataBreve(c.fine))}` : `ultima lezione <b>${esc(dataBreve(c.fine))}</b>`;
  const righe = attivi.flatMap(c => c.regolari.map(g => ({ ...g, extra: attivi.length > 1 && lontano(c.inizio) ? ` <span class="grigio piccolo">dal ${esc(dataBreve(c.inizio))}</span>` : '' })));
  const particolari = attivi.flatMap(c => c.particolari).sort((a, b) => (a.data + a.ora_inizio < b.data + b.ora_inizio ? -1 : 1));
  const annullate = lez.filter(l => l.annullata && l.data >= o);
  const finiti = perCorso.filter(c => c.finito);
  return `${testa}
    <p style="margin:0">${attivi.length === 1 && !conSigla ? periodo(attivi[0]).replace(/^./, c => c.toUpperCase()) + '.'
      : attivi.map(c => `<span class="sigla">${esc(c.sigla)}</span> ${periodo(c)}`).join(' · ') + (finiti.length ? ` · ${finiti.map(c => `<span class="sigla">${esc(c.sigla)}</span> finito`).join(' · ')}` : '')}</p>
    ${righe.length ? `<table><tbody>${righe.sort(ordina).map(g => riga(g, g.extra)).join('')}</tbody></table>` : ''}
    ${particolari.length ? `<p class="piccolo" style="margin:0"><b>In date particolari:</b> ${particolari.map(l => `${esc(dataBreve(l.data))} ${esc(l.ora_inizio)}–${esc(l.ora_fine || '')}${conSigla ? ` ${esc(l.sigla)}` : ''}${l.speciale ? ` (${esc(l.tipo.toLowerCase())})` : ''}, ${esc(l.aula || '')}`).join(' · ')}.</p>` : ''}
    ${annullate.length ? `<p class="piccolo" style="margin:0;color:var(--rosso)"><b>Annullate:</b> ${annullate.map(l => `${esc(dataBreve(l.data))} ${esc(l.ora_inizio)}`).join(' · ')}.</p>` : ''}
    ${notaAggiornato()}`;
}

export const nessunOrario = `<div class="riquadro"><p>L'orario non è ancora stato scaricato. Si scarica da Kairos con lo strumento del repository dei dati (file <code>auto/orario.csv</code>): chiedi a Claude di aggiornarlo con <b>/aggiorna</b>.</p></div>`;
export const notaAggiornato = () => { const d = aggiornato(); return `<p class="piccolo grigio" style="margin:0">Orario scaricato da Kairos il ${esc(d ? dataMedia(d) : '—')}. Fa fede Kairos: aule e orari possono cambiare.</p>`; };

// Il vecchio indirizzo #/orario porta alla vista Settimana del calendario.
export function vista() { location.replace('#/calendario/settimana'); }
