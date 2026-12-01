// File .ics (iCalendar) con più eventi: si importa in Google Calendar (Impostazioni → Importa)
// o si apre direttamente in Calendario su iPhone/iPad.

const TZ = `BEGIN:VTIMEZONE\r\nTZID:Europe/Rome\r\nBEGIN:DAYLIGHT\r\nTZOFFSETFROM:+0100\r\nTZOFFSETTO:+0200\r\nTZNAME:CEST\r\nDTSTART:19700329T020000\r\nRRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU\r\nEND:DAYLIGHT\r\nBEGIN:STANDARD\r\nTZOFFSETFROM:+0200\r\nTZOFFSETTO:+0100\r\nTZNAME:CET\r\nDTSTART:19701025T030000\r\nRRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU\r\nEND:STANDARD\r\nEND:VTIMEZONE\r\n`;

const testo = s => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
// righe al massimo di 75 byte, come vuole lo standard
function piega(riga) {
  const out = [];
  let r = riga;
  while (new TextEncoder().encode(r).length > 74) {
    let n = 74;
    while (new TextEncoder().encode(r.slice(0, n)).length > 74) n--;
    out.push(r.slice(0, n));
    r = ' ' + r.slice(n);
  }
  out.push(r);
  return out.join('\r\n');
}
const dataIcs = d => d.replace(/-/g, '');
const momento = x => (x.ora ? `;TZID=Europe/Rome:${dataIcs(x.data)}T${x.ora.replace(':', '')}00` : `;VALUE=DATE:${dataIcs(x.data)}`);

export function creaIcs(eventi) {
  const ora = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  let s = 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//UniOne//Calendario esami//IT\r\nCALSCALE:GREGORIAN\r\nMETHOD:PUBLISH\r\n' + TZ;
  for (const e of eventi) {
    s += 'BEGIN:VEVENT\r\n';
    s += piega(`UID:${e.id}@unione`) + '\r\n';
    s += `DTSTAMP:${ora}\r\n`;
    s += `DTSTART${momento(e.inizio)}\r\n`;
    s += `DTEND${momento(e.fine)}\r\n`;
    s += piega(`SUMMARY:${testo(e.titolo)}`) + '\r\n';
    if (e.luogo) s += piega(`LOCATION:${testo(e.luogo)}`) + '\r\n';
    if (e.descrizione) s += piega(`DESCRIPTION:${testo(e.descrizione)}`) + '\r\n';
    s += 'END:VEVENT\r\n';
  }
  return s + 'END:VCALENDAR\r\n';
}

export function scaricaIcs(eventi, nome = 'appelli-unione.ics') {
  const blob = new Blob([creaIcs(eventi)], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = nome;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
