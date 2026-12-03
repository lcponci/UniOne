// Service worker: conserva una copia dell'app sul dispositivo, così si apre anche senza rete.
// I dati veri non passano di qui: arrivano da GitHub e restano nella memoria del browser.
// I dati di prova (esempio/, solo per lo sviluppo) non vengono copiati in anticipo.
// Quando si cambia l'app, aumentare VERSIONE (lo controlla strumenti/controlla.mjs).

const VERSIONE = 'unione-0.6.3';
const FILE_APP = [
  'css/app.css',
  'fonts/sans3.woff2',
  'fonts/serif4-italic.woff2',
  'fonts/serif4.woff2',
  'icone/icona-180.png',
  'icone/icona-192.png',
  'icone/icona-512.png',
  'icone/icona-32.png',
  'icone/icona-maskable-512.png',
  'js/aggiornamenti.js',
  'js/app.js',
  'js/azioni.js',
  'js/calcoli/accetta.js',
  'js/calcoli/carriera.js',
  'js/calcoli/laurea.js',
  'js/calcoli/statistica.js',
  'js/calcoli/strategie.js',
  'js/calendario/eventi.js',
  'js/calendario/gcal.js',
  'js/calendario/ics.js',
  'js/csv.js',
  'js/dati.js',
  'js/espressioni.js',
  'js/grafici.js',
  'js/markdown.js',
  'js/modello.js',
  'js/sincro.js',
  'js/ui.js',
  'js/versione.js',
  'js/viste/archivio.js',
  'js/viste/benvenuto.js',
  'js/viste/calendario.js',
  'js/viste/carriera.js',
  'js/viste/corsi.js',
  'js/viste/corso.js',
  'js/viste/decidi.js',
  'js/viste/impostazioni.js',
  'js/viste/oggi.js',
  'js/viste/orario.js',
  'js/viste/prova.js',
  'js/viste/requisiti.js',
  'js/viste/riepilogo.js',
  'js/viste/strategie.js',
  'js/viste/strumento-accetta.js',
  'js/viste/tessera.js',
  'js/viste/guida.js',
  'js/zip.js',
  './', 'index.html', 'manifest.webmanifest',
];

self.addEventListener('install', e => {
  // cache: 'reload' = file presi davvero dalla rete, non dalla memoria del browser (che potrebbe averne una copia vecchia)
  e.waitUntil(caches.open(VERSIONE).then(c => c.addAll(FILE_APP.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(nomi => Promise.all(nomi.filter(n => n.startsWith('unione-') && n !== VERSIONE).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  // GitHub, Google e tutto ciò che non è dell'app: sempre dalla rete
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(copia => copia || fetch(e.request).then(r => {
      if (r.ok && url.pathname.startsWith(new URL('./', location).pathname)) {
        const c = r.clone();
        caches.open(VERSIONE).then(x => x.put(e.request, c));
      }
      return r;
    }).catch(() => e.request.mode === 'navigate' ? caches.match('index.html') : Response.error())),
  );
});
