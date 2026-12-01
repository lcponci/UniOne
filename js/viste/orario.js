// Orario settimanale delle lezioni, dal file auto/orario.csv (scaricato da Kairos).

import { esc, dataMedia } from '../ui.js';
import * as dati from '../dati.js';
import { leggiCsv } from '../csv.js';

const GIORNI = ['lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];

export function vista(main) {
  const testo = dati.file('auto/orario.csv');
  const righe = testo ? leggiCsv(testo).righe : [];
  const intestazione = `<header class="titolo-pagina"><span class="occhiello">Dalla pagina pubblica di Kairos</span><h1>Orario delle lezioni</h1></header>`;
  if (!righe.length) {
    main.innerHTML = `${intestazione}<div class="riquadro"><p>L'orario non è ancora stato scaricato. Lo scarica in automatico un controllo programmato nel repository dei dati (file <code>auto/orario.csv</code>), oppure puoi chiedere a Claude di aggiornarlo con <b>/aggiorna</b>.</p></div>`;
    return;
  }
  const ore = [...new Set(righe.map(r => r.ora_inizio))].sort();
  const aggiornato = righe.map(r => r.aggiornato_il || r.inserito_il).filter(Boolean).sort().at(-1);
  main.innerHTML = `${intestazione}
  <section class="foglio"><div class="tabella-scorre"><table>
    <thead><tr><th>Ora</th>${GIORNI.slice(0, 5).map(g => `<th>${g}</th>`).join('')}</tr></thead>
    <tbody>${ore.map(o => `<tr><td class="num">${esc(o)}</td>${GIORNI.slice(0, 5).map(g => {
      const l = righe.filter(r => r.giorno === g && r.ora_inizio === o);
      return `<td>${l.map(r => `<b>${esc(r.insegnamento)}</b><div class="piccolo grigio">${esc(r.ora_inizio)}–${esc(r.ora_fine)} · ${esc(r.aula || '')}</div>`).join('')}</td>`;
    }).join('')}</tr>`).join('')}</tbody></table></div>
    <p class="piccolo grigio">Aggiornato il ${esc(aggiornato ? dataMedia(aggiornato) : '—')}. Fa fede Kairos: le aule possono cambiare.</p></section>`;
}
