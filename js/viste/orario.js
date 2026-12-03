// Orario delle lezioni (file auto/orario.csv, scaricato da Kairos): niente pagina a sé.
// Si vede nel Calendario (vista «Settimana») e nella scheda di ogni corso.

import { esc, dataMedia } from '../ui.js';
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
  return leggiCsv(testo).righe.filter(r => r.giorno && r.ora_inizio).map(r => {
    const ins = trova(r.insegnamento);
    return { ...r, giorno: r.giorno.toLowerCase(), id: ins?.id || null, nome: ins?.nome || r.insegnamento, sigla: ins ? M.siglaIns(ins.id) : String(r.insegnamento).slice(0, 3) };
  });
}
export const lezioniDi = ids => lezioni().filter(l => ids.includes(l.id));
export const aggiornato = () => lezioni().map(r => r.aggiornato_il).filter(Boolean).sort().at(-1);

// Griglia della settimana: giorni in colonna, ore in verticale, una casella per lezione.
export function grigliaSettimana(lista, { evidenzia = [] } = {}) {
  if (!lista.length) return '';
  const giorni = GIORNI.filter((g, i) => i < 5 || lista.some(l => l.giorno === g));
  const da = Math.floor(Math.min(...lista.map(l => minuti(l.ora_inizio))) / 60) * 60;
  const a = Math.ceil(Math.max(...lista.map(l => minuti(l.ora_fine || l.ora_inizio) + (l.ora_fine ? 0 : 60))) / 60) * 60;
  const PX = 0.9; // pixel per minuto
  const ore = []; for (let m = da; m <= a; m += 60) ore.push(m);
  return `<div class="orario" style="--colonne:${giorni.length}">
    <div class="or-testa"><span></span>${giorni.map(g => `<span>${g.slice(0, 3)}</span>`).join('')}</div>
    <div class="or-corpo" style="height:${(a - da) * PX}px">
      <div class="or-ore">${ore.map(m => `<span style="top:${(m - da) * PX}px">${String(m / 60).padStart(2, '0')}:00</span>`).join('')}</div>
      ${giorni.map(g => `<div class="or-giorno">${ore.map(m => `<i style="top:${(m - da) * PX}px"></i>`).join('')}
        ${lista.filter(l => l.giorno === g).map(l => {
          const ini = minuti(l.ora_inizio), fin = l.ora_fine ? minuti(l.ora_fine) : ini + 60;
          const tenue = evidenzia.length && !evidenzia.includes(l.id);
          return `<${l.id ? `a href="#/corso/${esc(l.id)}"` : 'div'} class="or-lezione ${tenue ? 'tenue' : ''}" style="top:${(ini - da) * PX}px;height:${(fin - ini) * PX - 2}px" title="${esc(`${l.nome} · ${l.ora_inizio}–${l.ora_fine} · ${l.aula || ''}`)}">
            <b>${esc(l.sigla)}</b><span class="or-ora">${esc(l.ora_inizio)}–${esc(l.ora_fine || '')}</span><span class="or-aula">${esc(l.aula || '')}</span></${l.id ? 'a' : 'div'}>`;
        }).join('')}</div>`).join('')}
    </div></div>`;
}

export const nessunOrario = `<div class="riquadro"><p>L'orario non è ancora stato scaricato. Lo scarica in automatico un controllo programmato nel repository dei dati (file <code>auto/orario.csv</code>, da Kairos), oppure puoi chiedere a Claude di aggiornarlo con <b>/aggiorna</b>.</p></div>`;
export const notaAggiornato = () => { const d = aggiornato(); return `<p class="piccolo grigio" style="margin:0">Orario aggiornato il ${esc(d ? dataMedia(d) : '—')}. Fa fede Kairos: le aule possono cambiare.</p>`; };

// Il vecchio indirizzo #/orario porta alla vista Settimana del calendario.
export function vista() { location.replace('#/calendario/settimana'); }
