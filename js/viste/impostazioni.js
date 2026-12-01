// Impostazioni: dati di prova o veri, salvataggio su GitHub, Google Calendar, tema, i tuoi file.

import { esc, dataMedia, notifica, conferma } from '../ui.js';
import * as dati from '../dati.js';
import * as sincro from '../sincro.js';
import * as gcal from '../calendario/gcal.js';
import { creaZip, scarica } from '../zip.js';
import { VERSIONE_APP } from '../versione.js';

export function vista(main) {
  const prova = dati.inProva();
  const s = sincro.statoAttuale();
  const g = gcal.impostazioni();
  const tema = localStorage.getItem('unione.tema') || 'auto';
  const files = dati.elencoFile();

  main.innerHTML = `
  <header class="titolo-pagina"><span class="occhiello">UniOne ${esc(VERSIONE_APP)}</span><h1>Impostazioni e dati</h1></header>

  <section class="foglio">
    <h2>Quali dati usare</h2>
    ${prova ? `
      <div class="riquadro att"><p><b>Stai usando i dati di prova</b>: corsi, voti e regole sono inventati. Le modifiche che fai restano solo su questo dispositivo.</p></div>
      <div class="campi">
        <label class="campo">Giorno simulato (per provare avvisi e scadenze)<input type="date" id="oggi-prova" value="${esc(dati.oggiProva() || '')}"></label>
        <button class="btn secondario piccolo" type="button" id="oggi-vero">Torna a oggi</button>
      </div>
      <div class="azioni"><button class="btn secondario" type="button" id="azzera-prova">Ripristina i dati di prova originali</button>
        <span class="piccolo grigio">${dati.codaAttuale().length} modifiche fatte durante le prove.</span></div>
      <h3>Passa ai tuoi dati veri</h3>
      <p class="piccolo">I dati veri stanno nel tuo repository GitHub <b>privato</b> (es. <code>lcponci/unione-dati</code>). Serve un token «fine-grained» con il solo permesso <b>Contents: Read and write</b> su quel repository: resta su questo dispositivo.</p>
      ${moduloCollega()}`
    : `
      <div class="riquadro ok"><p><b>Dati veri</b> dal repository <code>${esc(sincro.repository() || '—')}</code>.</p></div>
      <table><tbody>
        <tr><td>Stato</td><td>${esc({ ok: 'salvato', attesa: 'modifiche da salvare', 'in-corso': 'salvataggio in corso', errore: 'errore', offline: 'offline', ferma: 'collegato' }[s.fase] || s.fase)}${s.errore ? ` — ${esc(s.errore)}` : ''}</td></tr>
        <tr><td>Ultimo salvataggio</td><td>${s.ultima ? esc(new Date(s.ultima).toLocaleString('it-IT')) : '—'}</td></tr>
        <tr><td>Modifiche in attesa</td><td>${s.inCoda}</td></tr>
      </tbody></table>
      <div class="azioni">
        <button class="btn" type="button" id="salva-ora">Sincronizza ora</button>
        ${sincro.indirizzoStorico() ? `<a class="btn secondario" href="${esc(sincro.indirizzoStorico())}" target="_blank" rel="noopener">Storico delle modifiche su GitHub</a>` : ''}
        <button class="btn secondario" type="button" id="vai-prova">Guarda i dati di prova</button>
        <button class="btn secondario" type="button" id="scollega">Scollega questo dispositivo</button>
      </div>
      ${!sincro.configurata() ? moduloCollega() : ''}`}
  </section>

  <section class="foglio">
    <h2>Google Calendar</h2>
    <p class="piccolo">Per inserire gli appelli direttamente nel tuo Google Calendar serve un «ID client OAuth», da creare <b>una volta sola</b> su Google Cloud (gratis). ${g.clientId ? '<b style="color:var(--verde)">Configurato.</b>' : ''}</p>
    <form class="campi" id="f-gcal">
      <label class="campo largo">ID client OAuth<input type="text" name="clientId" value="${esc(g.clientId || '')}" placeholder="123456789-abc….apps.googleusercontent.com" autocomplete="off" spellcheck="false"></label>
      <label class="campo largo">Calendario (lascia «primary» per quello principale)<input type="text" name="calendario" value="${esc(g.calendario || 'primary')}"></label>
      <div class="azioni"><button class="btn">Salva</button></div>
    </form>
    <details class="piega"><summary>Come si crea l'ID client (circa 10 minuti, ti guida anche Claude)</summary>
      <ol class="piccolo">
        <li>Apri <a href="https://console.cloud.google.com/" target="_blank" rel="noopener">console.cloud.google.com</a> con il tuo account Google e crea un progetto (es. «UniOne»).</li>
        <li>In «API e servizi → Libreria» attiva <b>Google Calendar API</b>.</li>
        <li>In «Schermata di consenso OAuth»: tipo <b>Esterno</b>, nome «UniOne», la tua email; tra gli utenti di test aggiungi il tuo indirizzo Gmail.</li>
        <li>In «Credenziali → Crea credenziali → ID client OAuth»: tipo <b>Applicazione web</b>; in «Origini JavaScript autorizzate» aggiungi <code>${esc(location.origin)}</code>.</li>
        <li>Copia l'ID client (finisce con <code>.apps.googleusercontent.com</code>) e incollalo qui sopra.</li>
      </ol>
      <p class="piccolo grigio">L'ID client non è un segreto: dice solo a Google quale app chiede il permesso. Il permesso vero lo dai tu, ogni volta, nella finestra di Google.</p>
    </details>
  </section>

  <section class="foglio">
    <h2>Aspetto</h2>
    <div class="azioni" role="radiogroup" aria-label="Tema">${[['auto', 'Come il dispositivo'], ['chiaro', 'Chiaro'], ['scuro', 'Scuro']].map(([v, n]) => `<label class="spunta campo"><input type="radio" name="tema" value="${v}" ${tema === v ? 'checked' : ''}> ${n}</label>`).join('')}</div>
  </section>

  <section class="foglio">
    <h2>I tuoi file ${prova ? '<span class="occhiello">di prova</span>' : ''}</h2>
    <p class="piccolo">Sono file normali: le tabelle (.csv) si aprono con Excel, le schede e le analisi (.md) con qualsiasi editor di testo, le regole (.json) con il Blocco note. Il significato di ogni colonna è in <code>LEGGIMI.md</code> e <code>schema.json</code>.</p>
    <div class="azioni"><button class="btn" type="button" id="zip">${'Scarica tutto (.zip)'}</button></div>
    <div class="tabella-scorre"><table><thead><tr><th>File</th><th class="dx">Dimensione</th><th></th></tr></thead><tbody>
      ${files.map(p => `<tr><td><code>${esc(p)}</code></td><td class="dx num">${(new Blob([dati.file(p)]).size / 1024).toFixed(1).replace('.', ',')} kB</td><td class="dx"><button class="link" type="button" data-scarica="${esc(p)}">scarica</button></td></tr>`).join('')}
    </tbody></table></div>
  </section>`;

  // --- eventi
  main.querySelector('#oggi-prova')?.addEventListener('change', e => { dati.impostaOggiProva(e.target.value || null); notifica('Giorno simulato impostato.'); });
  main.querySelector('#oggi-vero')?.addEventListener('click', () => dati.impostaOggiProva(null));
  main.querySelector('#azzera-prova')?.addEventListener('click', async () => {
    if (await conferma('Ripristinare i dati di prova?', '<p>Le modifiche fatte durante le prove su questo dispositivo vengono cancellate. I tuoi dati veri non vengono toccati.</p>', { si: 'Ripristina', pericolo: true })) { dati.azzeraProva(); notifica('Dati di prova ripristinati.'); }
  });
  main.querySelector('#f-collega')?.addEventListener('submit', async e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const msg = main.querySelector('#msg-collega');
    msg.textContent = 'Collegamento…';
    try { await sincro.collega(f.get('repo'), f.get('token')); notifica('Collegato: ora usi i tuoi dati veri.'); location.hash = '#/'; }
    catch (err) { msg.textContent = err.message; }
  });
  main.querySelector('#salva-ora')?.addEventListener('click', () => sincro.sincronizza());
  main.querySelector('#vai-prova')?.addEventListener('click', async () => { await dati.cambiaModalita('prova'); });
  main.querySelector('#scollega')?.addEventListener('click', async () => {
    if (await conferma('Scollegare questo dispositivo?', `<p>Il token viene tolto da questo dispositivo. I dati su GitHub restano intatti.${dati.codaAttuale().length ? ' <b>Attenzione: ci sono modifiche non ancora salvate</b>, andrebbero perse.' : ''}</p>`, { si: 'Scollega', pericolo: true })) {
      sincro.scollega(); dati.dimenticaCopiaReale(); await dati.cambiaModalita('prova');
    }
  });
  main.querySelector('#torna-reale')?.addEventListener('click', async () => { await dati.cambiaModalita('reale'); sincro.sincronizza(); });
  main.querySelector('#f-gcal').addEventListener('submit', e => {
    e.preventDefault();
    const f = new FormData(e.target);
    gcal.salvaImpostazioni({ clientId: String(f.get('clientId') || '').trim(), calendario: String(f.get('calendario') || 'primary').trim() || 'primary' });
    notifica('Impostazioni di Google Calendar salvate.');
    vista(main);
  });
  main.querySelectorAll('[name="tema"]').forEach(r => r.addEventListener('change', () => {
    if (r.value === 'auto') { localStorage.removeItem('unione.tema'); delete document.documentElement.dataset.tema; }
    else { localStorage.setItem('unione.tema', r.value); document.documentElement.dataset.tema = r.value; }
  }));
  main.querySelector('#zip').addEventListener('click', () => {
    const blob = creaZip(files.map(p => ({ nome: p, testo: dati.file(p) })));
    scarica(blob, `unione-${prova ? 'prova' : 'dati'}-${new Date().toISOString().slice(0, 10)}.zip`);
  });
  main.querySelectorAll('[data-scarica]').forEach(b => b.addEventListener('click', () => {
    const p = b.dataset.scarica;
    scarica(new Blob([dati.file(p)], { type: 'text/plain;charset=utf-8' }), p.split('/').pop());
  }));
}

function moduloCollega() {
  return `<form class="campi" id="f-collega">
    <label class="campo">Repository dei dati<input type="text" name="repo" placeholder="lcponci/unione-dati" required autocomplete="off" spellcheck="false"></label>
    <label class="campo">Token<input type="password" name="token" required autocomplete="off"></label>
    <div class="azioni"><button class="btn">Collega</button>${sincro.configurata() ? '<button class="btn secondario" type="button" id="torna-reale">Torna ai dati veri</button>' : ''}</div>
    <p class="piccolo" id="msg-collega" role="status"></p>
  </form>`;
}
