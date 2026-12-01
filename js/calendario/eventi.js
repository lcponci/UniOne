// Trasforma un appello in un evento di calendario (stesso contenuto per Google Calendar e per il file .ics).

import { nomeIns } from '../modello.js';
import { piuGiorni } from '../ui.js';

export function descriviEvento(a, { promemoriaIscrizione = false } = {}) {
  const titolo = `${nomeIns(a.insegnamento)}: ${a.nome}`;
  const luogo = [a.aula, a.sede].filter(Boolean).join(', ');
  const righe = [
    a.tipo !== 'appello' ? `Tipo: ${a.tipo}` : '',
    a.iscrizione_chiude ? `Iscrizione ${a.iscrizione_dove ? 'su ' + a.iscrizione_dove + ' ' : ''}entro il ${a.iscrizione_chiude.split('-').reverse().join('/')}${a.iscrizione_stimata === 'sì' ? ' (data stimata)' : ''}` : '',
    a.stato === 'provvisorio' ? 'Data PROVVISORIA: da confermare' : '',
    a.note || '',
    'Inserito da UniOne',
  ].filter(Boolean);
  const conOrario = Boolean(a.ora_inizio);
  let fine = a.ora_fine;
  if (conOrario && !fine) { const [h, m] = a.ora_inizio.split(':').map(Number); fine = `${String(Math.min(23, h + 2)).padStart(2, '0')}:${String(m).padStart(2, '0')}`; }
  const ev = {
    id: a.id, titolo, luogo, descrizione: righe.join('\n'),
    inizio: conOrario ? { data: a.data, ora: a.ora_inizio } : { data: a.data },
    fine: conOrario ? { data: a.data, ora: fine } : { data: piuGiorni(a.data, 1) },
  };
  const extra = [];
  if (promemoriaIscrizione && a.iscrizione_chiude) {
    extra.push({ id: `${a.id}-iscr`, titolo: `Ultimo giorno per iscriversi: ${titolo}`, luogo: a.iscrizione_dove || '', descrizione: `Appello del ${a.data.split('-').reverse().join('/')}\nInserito da UniOne`, inizio: { data: a.iscrizione_chiude }, fine: { data: piuGiorni(a.iscrizione_chiude, 1) } });
  }
  return [ev, ...extra];
}
