# UniOne

Dashboard personale per la carriera universitaria: esami e medie, voto di laurea, simulatore, archivio di ogni prova con il confronto con la classe, strategie per le prove a crocette, calendario degli appelli (con invio a Google Calendar), requisiti e scadenze, riepilogo stampabile.

- Funziona su telefono, tablet e computer; si installa sulla schermata Home e funziona anche offline.
- Questo repository contiene **solo il codice**. I dati personali stanno in un repository GitHub privato, in file CSV/Markdown/JSON leggibili anche senza l'app (vedi `schema.json`).
- Al primo avvio l'app chiede di collegare il repository privato dei dati. Per lo sviluppo c'è un **set di dati inventati** (`esempio/`), visibile solo aprendo l'indirizzo con `?prova` (oppure `?prova=vuoto` per un archivio vuoto).

Avvio in locale: `python -m http.server 8765` nella cartella, poi <http://localhost:8765/>.
Controlli: `node strumenti/controlla.mjs`.
