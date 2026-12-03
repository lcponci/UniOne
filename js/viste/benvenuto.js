// Benvenuto: si vede quando l'app non è ancora collegata ai dati veri (repository GitHub privato).
// Contiene anche il modulo «Collega», usato pure in Impostazioni.

import { notifica } from '../ui.js';
import * as sincro from '../sincro.js';

export function vista(main) {
  main.innerHTML = `
  <header class="titolo-pagina"><span class="occhiello">Primo avvio su questo dispositivo</span><h1>Benvenuto in UniOne</h1>
    <span class="sotto">L'app non contiene dati: legge i tuoi, che stanno nel tuo spazio privato su GitHub.</span></header>

  <div class="cruscotto">
    <section class="foglio c-7">
      <div class="testa"><h2>Collega i tuoi dati</h2><span class="occhiello">una volta per dispositivo</span></div>
      <p>Incolla qui il <b>token</b> di GitHub: è la chiave che permette a questo dispositivo di leggere e salvare nel repository privato <code>UniOne-dati</code>. Resta solo qui, non viene mandato a nessun altro.</p>
      ${moduloCollega()}
      ${istruzioniToken(true)}
    </section>

    <section class="foglio c-5">
      <div class="testa"><h2>E dopo?</h2></div>
      <ol class="guida-strade">
        <li>All'inizio l'archivio è <b>vuoto</b>: le pagine si riempiono man mano che entrano i dati.</li>
        <li>I dati li porta <b>Claude</b>: metti i file nella cartella «UniOne input» su OneDrive e scrivi <code>/aggiorna input</code>, oppure scrivi <code>/aggiorna</code> con un testo o un file.</li>
        <li>Le cose piccole (iscrizioni, esiti, scelte degli appelli) le fai <b>dall'app</b>.</li>
      </ol>
      <p><a href="#/guida">Leggi la guida</a> · <a href="#/impostazioni">Impostazioni</a></p>
    </section>
  </div>`;
  attivaCollega(main);
}

export function moduloCollega() {
  return `<form class="campi" id="f-collega">
    <label class="campo">Repository dei dati<input type="text" name="repo" value="lcponci/UniOne-dati" required autocomplete="off" spellcheck="false"></label>
    <label class="campo">Token<input type="password" name="token" required autocomplete="off" placeholder="github_pat_…"></label>
    <div class="azioni"><button class="btn">Collega</button></div>
    <p class="piccolo" id="msg-collega" role="status"></p>
  </form>`;
}

export function istruzioniToken(aperto = false) {
  return `<details class="piega"${aperto ? ' open' : ''}><summary>Come si crea il token (5 minuti, dal sito di GitHub)</summary>
    <ol class="piccolo">
      <li>Su <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">github.com › Settings › Developer settings › Personal access tokens › <b>Fine-grained tokens</b></a> tocca <b>Generate new token</b>.</li>
      <li><b>Nome</b>: per esempio «UniOne iPhone» (uno per dispositivo: se ne perdi uno, cancelli solo quello). <b>Scadenza</b>: lunga, per esempio un anno; quando scade l'app te lo dice e ne crei un altro.</li>
      <li><b>Repository access</b>: «Only select repositories» › <code>UniOne-dati</code>.</li>
      <li><b>Permissions</b> › Repository permissions › <b>Contents</b>: «Read and write». Nient'altro.</li>
      <li><b>Generate token</b>, copialo (inizia con <code>github_pat_</code>) e incollalo qui sopra. GitHub lo mostra una volta sola.</li>
    </ol>
    <p class="piccolo grigio">Il token non va mai dato a nessuno, nemmeno a Claude: Claude lavora sui dati dal PC, con il suo accesso.</p>
  </details>`;
}

export function attivaCollega(main) {
  main.querySelector('#f-collega')?.addEventListener('submit', async e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const msg = main.querySelector('#msg-collega');
    const bottone = e.target.querySelector('button');
    msg.textContent = 'Collegamento…';
    bottone.disabled = true;
    try {
      await sincro.collega(f.get('repo'), f.get('token'));
      notifica('Collegato: ora usi i tuoi dati veri.');
      if (location.hash === '#/' || !location.hash) window.dispatchEvent(new HashChangeEvent('hashchange'));
      else location.hash = '#/';
    } catch (err) { msg.textContent = err.message; bottone.disabled = false; }
  });
}
