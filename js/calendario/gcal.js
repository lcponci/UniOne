// Inserimento diretto in Google Calendar.
//
// Serve un "ID client OAuth" creato una volta su Google Cloud (vedi Impostazioni):
// UniOne chiede a Google il permesso di creare e modificare eventi nel tuo calendario.
// Il permesso dura circa un'ora; poi Google lo richiede (basta un tocco).
// Per non creare doppioni, ogni evento porta con sé il codice dell'appello
// (proprietà privata "unione"): se esiste già viene aggiornato.

const SCOPE = 'https://www.googleapis.com/auth/calendar.events';
const API = 'https://www.googleapis.com/calendar/v3';
const K = 'unione.gcal';

export const impostazioni = () => { try { return JSON.parse(localStorage.getItem(K) || '{}'); } catch { return {}; } };
export const salvaImpostazioni = v => localStorage.setItem(K, JSON.stringify(v));
export const configurato = () => Boolean(impostazioni().clientId);

let token = null, scade = 0;

function caricaGoogle() {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  return new Promise((ok, ko) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.onload = ok;
    s.onerror = () => ko(new Error('Non riesco a raggiungere Google: controlla la connessione.'));
    document.head.append(s);
  });
}

async function permesso() {
  if (token && Date.now() < scade) return token;
  const { clientId } = impostazioni();
  if (!clientId) throw new Error('Manca l\'ID client di Google: impostalo in Impostazioni → Google Calendar.');
  await caricaGoogle();
  return new Promise((ok, ko) => {
    const client = window.google.accounts.oauth2.initTokenClient({
      client_id: clientId, scope: SCOPE,
      callback: r => {
        if (r.error) { ko(new Error(r.error === 'access_denied' ? 'Hai negato il permesso a Google Calendar.' : `Google ha risposto: ${r.error}`)); return; }
        token = r.access_token; scade = Date.now() + (Number(r.expires_in || 3600) - 60) * 1000; ok(token);
      },
      error_callback: e => ko(new Error(e?.type === 'popup_closed' ? 'Finestra di Google chiusa prima di dare il permesso.' : 'Accesso a Google non riuscito.')),
    });
    client.requestAccessToken();
  });
}

async function chiama(percorso, { metodo = 'GET', corpo } = {}) {
  const t = await permesso();
  const r = await fetch(API + percorso, { method: metodo, headers: { Authorization: `Bearer ${t}`, ...(corpo ? { 'Content-Type': 'application/json' } : {}) }, body: corpo ? JSON.stringify(corpo) : undefined });
  if (r.status === 401) { token = null; throw new Error('Il permesso di Google è scaduto: riprova.'); }
  if (r.status === 404 || r.status === 410) return null;
  if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j?.error?.message || `Google Calendar ha risposto con un errore (${r.status}).`); }
  return r.status === 204 ? {} : r.json();
}

const momento = x => (x.ora ? { dateTime: `${x.data}T${x.ora}:00`, timeZone: 'Europe/Rome' } : { date: x.data });

function corpoEvento(e) {
  return {
    summary: e.titolo, location: e.luogo || undefined, description: e.descrizione,
    start: momento(e.inizio), end: momento(e.fine),
    extendedProperties: { private: { unione: e.id } },
  };
}

// eventi: [{ id, titolo, ... , gcalId? }]. Restituisce [{ id, gcalId, azione: 'creato'|'aggiornato', errore }]
export async function inserisci(eventi) {
  const cal = encodeURIComponent(impostazioni().calendario || 'primary');
  await permesso();
  const esiti = [];
  for (const e of eventi) {
    try {
      let esistente = null;
      if (e.gcalId) esistente = await chiama(`/calendars/${cal}/events/${encodeURIComponent(e.gcalId)}`);
      if (!esistente || esistente.status === 'cancelled') {
        const cerca = await chiama(`/calendars/${cal}/events?privateExtendedProperty=${encodeURIComponent('unione=' + e.id)}&maxResults=1&showDeleted=false`);
        esistente = cerca?.items?.[0] || null;
      }
      if (esistente) {
        const r = await chiama(`/calendars/${cal}/events/${encodeURIComponent(esistente.id)}`, { metodo: 'PUT', corpo: corpoEvento(e) });
        esiti.push({ id: e.id, gcalId: r.id, azione: 'aggiornato' });
      } else {
        const r = await chiama(`/calendars/${cal}/events`, { metodo: 'POST', corpo: corpoEvento(e) });
        esiti.push({ id: e.id, gcalId: r.id, azione: 'creato' });
      }
    } catch (err) {
      esiti.push({ id: e.id, errore: err.message });
    }
  }
  return esiti;
}
