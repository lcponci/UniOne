// Guida: come si usa UniOne e come entrano i dati. Testo fisso, nessun dato personale.

import { esc } from '../ui.js';

const SEZIONI = [
  ['g-idea', 'L\'idea'],
  ['g-pagine', 'Le pagine'],
  ['g-dati', 'Come entrano i dati'],
  ['g-esempi', 'Cosa scrivere a Claude'],
  ['g-calendario', 'Calendario'],
  ['g-voto', 'Accettare un voto'],
  ['g-archivio', 'Archivio e analisi'],
  ['g-dispositivi', 'Telefono, iPad, PC'],
  ['g-errori', 'Se qualcosa va storto'],
];

const PAGINE = [
  ['Oggi', '#/', 'Cosa fare adesso (iscrizioni, esiti da segnare, voti da decidere), i prossimi 30 giorni, il percorso diviso per anno e la tessera studente con i tasti Copia.'],
  ['Carriera', '#/carriera', 'Solo i voti finali: medie, i tre anni (ogni blocco è largo quanto i suoi CFU), il simulatore «e se…» e il voto di laurea con tutti i passaggi.'],
  ['Corsi', '#/corsi', 'La scheda di ogni corso (nei corsi integrati, i moduli come mini schede da aprire): date, regole d\'esame, orario delle lezioni, strategie per le crocette, calcolatori, «Accettare un voto» e lo storico delle prove.'],
  ['Calendario', '#/calendario', 'Agenda, Mese, Settimana (solo lezioni) e La mia sessione (il ritmo degli esami scelti). Da qui si esporta su Google Calendar.'],
  ['Archivio', '#/archivio', 'Tutte le prove sostenute, anche non superate o rifiutate, divise per corso, con il grafico della classe.'],
  ['Altro', null, 'Requisiti e scadenze (borsa DSU, tasse, propedeuticità: puoi ignorare voci o categorie), Riepilogo da stampare, Impostazioni (collegamento ai dati, Google Calendar, i tuoi file) e questa guida.'],
];

const ESEMPI = [
  ['/aggiorna input', 'Claude legge tutto quello che hai messo nella cartella «UniOne input» su OneDrive.'],
  ['/aggiorna ho preso 26 allo scritto di Fisica II, devo ancora decidere', 'Registra la prova; l\'app ti mostrerà i numeri per decidere.'],
  ['/aggiorna (e incolli l\'email del prof con le date degli appelli)', 'Aggiunge tutte le date insieme, con aula, orario e finestre d\'iscrizione.'],
  ['/aggiorna ecco gli esiti del parziale di Geometria (file allegato)', 'Salva i risultati della classe e scrive l\'analisi: com\'è andata e dove ti collochi.'],
  ['/aggiorna il bando DSU di quest\'anno (PDF)', 'Aggiorna CFU minimi e scadenze nella pagina Requisiti.'],
  ['/aggiorna orario', 'Riscarica da Kairos le lezioni dell\'anno: aule, recuperi, il semestre che arriva.'],
  ['/aggiorna il syllabus di Elettronica', 'Compila la scheda del corso: esame, programma, libri, docenti.'],
];

export function vista(main) {
  main.innerHTML = `
  <header class="titolo-pagina"><span class="occhiello">Come si usa</span><h1>Guida a UniOne</h1>
    <span class="sotto">Cinque minuti per sapere dove sono le cose e come ci entrano i dati.</span></header>
  <nav class="indice" aria-label="Vai alla sezione" style="margin-bottom:16px">${SEZIONI.map(([a, n]) => `<a href="#${a}" data-salta="${a}">${esc(n)}</a>`).join('')}</nav>

  <div class="cruscotto">
    <section class="foglio" id="g-idea">
      <div class="testa"><h2>L'idea</h2><span class="occhiello">due parti separate</span></div>
      <div class="guida-flusso" role="img" aria-label="Tu passi file e testi a Claude, Claude li salva nei tuoi dati privati, l'app li legge su telefono, iPad e PC">
        <div class="gf-passo"><b>Tu</b><span>file, foto, PDF, email, testo copiato</span></div>
        <div class="gf-freccia" aria-hidden="true">→</div>
        <div class="gf-passo"><b>Claude · /aggiorna</b><span>capisce, ti mostra un'anteprima, salva solo dopo il tuo ok</span></div>
        <div class="gf-freccia" aria-hidden="true">→</div>
        <div class="gf-passo scuro"><b>I tuoi dati</b><span>repository privato <code>UniOne-dati</code>: tabelle che si aprono con Excel, con lo storico di ogni modifica</span></div>
        <div class="gf-freccia" aria-hidden="true">→</div>
        <div class="gf-passo"><b>L'app</b><span>legge i dati su telefono, iPad e PC; funziona anche offline</span></div>
      </div>
      <p>L'<b>app</b> è solo lo strumento: non contiene nessun tuo dato. I <b>dati</b> stanno in file normali (tabelle CSV, testi), nel tuo spazio privato su GitHub: anche se un giorno l'app sparisse, i file restano leggibili. Ogni modifica, fatta dall'app o da Claude, diventa una versione datata che si può sempre recuperare.</p>
      <p>Ogni calcolo (medie, voto di laurea, soglie, strategie) mostra il ragionamento: l'app non decide per te, ti dà i numeri.</p>
    </section>

    <section class="foglio" id="g-pagine">
      <div class="testa"><h2>Le pagine</h2></div>
      <div class="tabella-scorre"><table><thead><tr><th>Pagina</th><th>A cosa serve</th></tr></thead><tbody>
        ${PAGINE.map(([n, h, d]) => `<tr><td><b>${h ? `<a href="${h}">${esc(n)}</a>` : esc(n)}</b></td><td>${esc(d)}</td></tr>`).join('')}
      </tbody></table></div>
    </section>

    <section class="foglio" id="g-dati">
      <div class="testa"><h2>Come entrano i dati</h2><span class="occhiello">quattro strade</span></div>
      <ol class="guida-strade">
        <li><b>La cartella «UniOne input» su OneDrive</b> (in Scuola › Università). Ci butti dentro di tutto: PDF, foto, screenshot, Excel, email salvate, anche file .zip, senza rinominarli. Poi, sul PC, apri Claude Code nella cartella <code>UniOne\\dati</code> e scrivi <code>/aggiorna input</code>. Claude apre ogni file, ti dice cosa ha capito e dove metterebbe ogni dato, salva solo dopo il tuo ok, conserva gli originali utili e sposta i file letti in «già elaborati». Dal telefono: Condividi › OneDrive › UniOne input.</li>
        <li><b>Scrivere a Claude</b>: <code>/aggiorna</code> seguito da testo incollato o da un file allegato (email del prof, avviso Moodle, libretto, bando). Funziona anche dal telefono con Claude Code sul web, aprendo il repository <code>UniOne-dati</code>.</li>
        <li><b>Dall'app</b>, per le cose piccole: «Fatto, sono iscritto», «Segna l'esito», accetta o rifiuta un voto, «Aggiungi appelli» (anche incollando un elenco), «Scelgo questo appello», «ignora», «Modifica» sulla tessera. Si salva subito; per qualche secondo compare «Annulla».</li>
        <li><b>Da Kairos</b>: l'orario delle lezioni di tutto l'anno (1° e 2° semestre, recuperi compresi). Se cambia qualcosa (aule, recuperi, nuovo anno) scrivi <code>/aggiorna orario</code>: Claude lo riscarica e ti mostra le differenze.</li>
      </ol>
      <div class="riquadro"><p>Qualunque strada usi, i dati finiscono nello stesso posto. L'app li vede alla prossima sincronizzazione (all'apertura o con il tasto in Impostazioni).</p></div>
    </section>

    <section class="foglio c-7" id="g-esempi">
      <div class="testa"><h2>Cosa scrivere a Claude</h2><span class="occhiello">esempi</span></div>
      <dl class="guida-esempi">${ESEMPI.map(([c, d]) => `<div><dt><code>${esc(c)}</code></dt><dd>${esc(d)}</dd></div>`).join('')}</dl>
      <p class="piccolo grigio">Non serve una formula precisa: scrivi come scriveresti a una persona. Se manca qualcosa, Claude te lo chiede.</p>
    </section>

    <section class="foglio c-5" id="g-calendario">
      <div class="testa"><h2>Calendario</h2></div>
      <p><b>Scelgo</b> = «questo appello lo faccio». È salvato nei dati, compare in La mia sessione e serve ai calcoli (per esempio i CFU per la borsa).</p>
      <p><b>Da esportare</b> = una spunta temporanea, solo per mandare appelli su Google Calendar o in un file .ics. Si azzera quando esci dal Calendario.</p>
      <p><b>Settimana</b> mostra solo le lezioni: per tutto il resto c'è Google Calendar.</p>
    </section>

    <section class="foglio c-6" id="g-voto">
      <div class="testa"><h2>Accettare un voto</h2></div>
      <p>In ogni corso, la scheda <b>Accettare un voto</b> calcola <i>prima</i> dell'esame da che voto conviene accettare, partendo da quanti appelli restano e da una tua stima di come andrebbe un nuovo tentativo. Tutti i numeri si possono cambiare.</p>
      <p>Sotto, la <b>rotella</b> fa vedere cosa cambia nella media e nel voto di laurea per ogni voto possibile. Quando arriva un voto vero, in Oggi compare «accetti o rifiuti?» con gli stessi numeri.</p>
    </section>

    <section class="foglio c-6" id="g-archivio">
      <div class="testa"><h2>Archivio e analisi</h2></div>
      <p>Ogni prova ha la sua pagina. In alto c'è una parte <b>uguale per tutte</b>: il tuo risultato, il grafico della classe e le statistiche principali. Sotto c'è l'<b>analisi scritta da Claude</b>, diversa ogni volta perché dipende dalla prova: com'è fatto il punteggio, se ci sono gruppi distinti, il confronto con chi tira a caso, la strategia per la prossima volta.</p>
      <p class="piccolo grigio">I risultati degli altri studenti restano solo nei tuoi dati privati: le analisi riportano solo numeri complessivi.</p>
    </section>

    <section class="foglio c-6" id="g-dispositivi">
      <div class="testa"><h2>Telefono, iPad, PC</h2></div>
      <ul>
        <li><b>Installare</b>: su iPhone o iPad apri il sito con Safari › Condividi › «Aggiungi alla schermata Home».</li>
        <li><b>Nuova icona</b>: se cambia, togli l'app dalla schermata Home e aggiungila di nuovo.</li>
        <li><b>Collegare i dati</b>: al primo avvio su ogni dispositivo l'app ti chiede il token di GitHub (le istruzioni per crearlo sono lì). Si cambia o si toglie in Impostazioni. Il token non va mai dato a nessuno, nemmeno a Claude.</li>
        <li><b>Senza rete</b>: l'app funziona lo stesso; le modifiche aspettano e partono quando torna la connessione.</li>
        <li><b>Archivio vuoto</b>: le pagine si riempiono man mano che i dati entrano; finché manca il piano di studi, Carriera e Oggi ti dicono da dove cominciare.</li>
      </ul>
    </section>

    <section class="foglio c-6" id="g-errori">
      <div class="testa"><h2>Se qualcosa va storto</h2></div>
      <ul>
        <li>Subito dopo un'azione: tocca <b>Annulla</b> nell'avviso in basso.</li>
        <li>Più tardi: in Impostazioni c'è lo <b>storico delle modifiche</b> su GitHub; ogni versione si può recuperare (chiedilo a Claude).</li>
        <li>Un dato sbagliato: scrivi a Claude «il voto di Chimica è 25, non 23». Corregge la riga e ti mostra prima → dopo.</li>
        <li>Claude non cancella, non sposta e non sovrascrive niente senza mostrartelo e chiederti conferma.</li>
      </ul>
    </section>
  </div>`;

  main.querySelectorAll('[data-salta]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    main.querySelector('#' + a.dataset.salta)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }));
}
