# UniOne – app (repository pubblico `UniOne`, sito lcponci.github.io/UniOne/)

Dashboard universitaria personale. **Qui c'è solo il codice**: i dati veri stanno nel repository privato `UniOne-dati` (cartella `../dati`). Nessun dato personale va mai in questo repository.

## Regole
- Rispondi in italiano, spiegando in modo semplice (l'utente è alle prime armi).
- JavaScript semplice a moduli, **nessuna compilazione**, nessuna libreria esterna (a parte Google Identity per Calendar, caricata solo quando serve).
- Ogni calcolo mostra i passaggi: niente decisioni "chiuse", niente indicatori "quanto ti manca per X".
- Grafici: palette validata (vedi `css/app.css`, variabili `--serie-*`), legenda + etichette dirette + vista tabella.
- I dati di prova (`esempio/`) sono **inventati**; si rigenerano con `node strumenti/genera-esempio.mjs` (non modificarli a mano).
- Dal 2026-12-03 (v0.5.0, «grande reset») l'app usa **solo i dati veri**: senza token mostra il Benvenuto (`js/viste/benvenuto.js`). I dati inventati si vedono solo con `?prova` nell'indirizzo, l'archivio vuoto con `?prova=vuoto`, la cartella `laboratorio/dati/` (con `indice.json`; per provare dati veri prima di salvarli, mai su Git) con `?prova=locale`: le prove nel browser vanno fatte così (es. `http://localhost:8765/?prova#/carriera`), mai sui dati veri. `esempio/` non va nell'elenco offline di `sw.js`.

## Prima di pubblicare
1. `node strumenti/controlla.mjs` deve dire «Tutto in ordine» (sintassi, elenco offline, versioni, schema, dati di prova, prove dei calcoli).
2. Se cambia un file dell'app: aumentare la versione in `js/versione.js` **e** `VERSIONE` in `sw.js`; se si aggiunge un file, aggiungerlo a `FILE_APP` in `sw.js`. Sul dispositivo la versione nuova arriva da sola (`js/aggiornamenti.js`: controllo a ogni ritorno nell'app, ricarica automatica + avviso; tasto «Cerca aggiornamenti» in Impostazioni). Le versioni fino alla 0.6.2 non lo facevano: lì serve chiudere del tutto l'app e riaprirla (anche due volte).
3. Prova nel browser: `python -m http.server 8765` e `node laboratorio/pilota.mjs <scenario.json>` (Edge senza finestra; `laboratorio/` non va su Git).
   Su `localhost` il service worker è spento; per provare l'offline usare `http://127.0.0.2:8765/`.

## Struttura
- `js/dati.js` carica i dati (prova: `esempio/` + modifiche in localStorage; reale: GitHub privato) · `js/sincro.js` salva su GitHub.
- `js/modello.js` ricava carriera, appelli, requisiti, avvisi · `js/calcoli/*` matematica pura (provata da `strumenti/prove-calcoli.mjs`).
- `js/viste/*` una pagina per file, ognuna esporta `vista(main, parametri)` · `js/azioni.js` azioni comuni (iscritto, esito, decisione…).
- `js/calendario/*` evento → .ics e Google Calendar (proprietà privata `unione` = id appello, per non creare doppioni).
- `schema.json` (in `esempio/` e in `../dati/`) descrive tabelle e colonne: devono restare uguali.
- Calendario: «da esportare» (spunta temporanea, solo per Google Calendar/.ics, si azzera uscendo dal Calendario) ≠ «scelto» (salvato: «questo appello lo faccio»). Non confonderli.
- Home senza medie (scelta dell'utente: stanno solo in Carriera). Carriera = solo voti finali; Archivio = tutte le prove, per corso, con i grafici della classe.
- Orario delle lezioni: niente pagina a sé (`js/viste/orario.js` fornisce i pezzi): vista «Settimana» del Calendario (solo lezioni) e blocco «Orario» nella scheda del corso. `auto/orario.csv` ha due forme: con la colonna `data` (una riga per lezione, scaricata da Kairos con `dati/strumenti/orario-kairos.mjs`: settimane sfogliabili, recuperi in ambra, annullate barrate; nella scheda la settimana abituale dei corsi non finiti) oppure senza (settimana tipo, dati di prova).
- Corso integrato: nel blocco «Moduli» della Panoramica i moduli sono mini schede (come nella pagina Corsi, tutta la scheda apre il modulo: semestre, CFU, voto o prossima prova o inizio lezioni). Le schede dei moduli NON vanno mostrate dentro la pagina del corso integrato (l'utente l'ha provato e preferisce la pagina compatta).
- Calendario › Mese = griglia a blocchetti (pallini, festività, sessione); La mia sessione = solo «Il ritmo» (scelta dell'utente). Carriera › i tre anni: griglia a colonne da 1 CFU, proporzionale a ogni larghezza.
- Guida (`js/viste/guida.js`): testo fisso; **aggiornarla** quando cambia il modo d'uso o d'ingresso dei dati (cartella «UniOne input» su OneDrive + `/aggiorna input`).
- Icone: si rigenerano da `strumenti/icone.html` (disegno a 512 px ridotto alle altre misure; «maskable» più piccola per Android).
