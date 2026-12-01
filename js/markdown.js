// Trasforma il Markdown delle schede e delle analisi in HTML.
// Copre quello che serve: titoli, paragrafi, elenchi (anche numerati e annidati di un livello),
// grassetto, corsivo, codice, link, tabelle, citazioni, righe orizzontali,
// e i riquadri "> [!nota]" / "> [!attenzione]".
// Il testo viene sempre "ripulito" (niente HTML eseguibile dai dati).

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function inline(testo) {
  let s = esc(testo);
  const codici = [];
  s = s.replace(/`([^`]+)`/g, (_, c) => { codici.push(c); return `\u0000${codici.length - 1}\u0000`; });
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) => {
    const sicuro = /^(https?:|mailto:|#|\.\/|[\w-]+\.(md|html|pdf)$)/i.test(u) ? u : '#';
    const esterno = /^https?:/i.test(sicuro);
    return `<a href="${sicuro}"${esterno ? ' target="_blank" rel="noopener"' : ''}>${t}</a>`;
  });
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/(^|[^*\w])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>');
  s = s.replace(/(^|[^_\w])_([^_\s][^_]*)_(?!\w)/g, '$1<em>$2</em>');
  s = s.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${codici[+i]}</code>`);
  return s;
}

function tabella(righe) {
  const celle = r => r.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
  const testa = celle(righe[0]);
  const allinea = celle(righe[1]).map(c => (/^:-+:$/.test(c) ? 'center' : /-+:$/.test(c) ? 'right' : ''));
  const st = j => (allinea[j] ? ` style="text-align:${allinea[j]}"` : '');
  let h = '<div class="tabella-scorre"><table><thead><tr>' + testa.map((c, j) => `<th${st(j)}>${inline(c)}</th>`).join('') + '</tr></thead><tbody>';
  for (const r of righe.slice(2)) h += '<tr>' + celle(r).map((c, j) => `<td${st(j)}>${inline(c)}</td>`).join('') + '</tr>';
  return h + '</tbody></table></div>';
}

export function markdown(testo, { livelloBase = 2 } = {}) {
  const linee = String(testo || '').replace(/\r\n?/g, '\n').split('\n');
  // via le "intestazioni" YAML (--- ... ---) all'inizio
  if (linee[0] === '---') {
    const fine = linee.indexOf('---', 1);
    if (fine > 0) linee.splice(0, fine + 1);
  }
  let h = '';
  let i = 0;
  while (i < linee.length) {
    const l = linee[i];
    if (!l.trim()) { i++; continue; }
    let m;
    if ((m = l.match(/^(#{1,6})\s+(.*)$/))) {
      const liv = Math.min(6, m[1].length - 1 + livelloBase);
      const id = m[2].toLowerCase().replace(/[^\wàèéìòù]+/g, '-').replace(/^-|-$/g, '');
      h += `<h${liv} id="md-${id}">${inline(m[2])}</h${liv}>`;
      i++; continue;
    }
    if (/^(-{3,}|\*{3,})\s*$/.test(l)) { h += '<hr>'; i++; continue; }
    if (/^\s*\|/.test(l) && i + 1 < linee.length && /^\s*\|?\s*:?-+/.test(linee[i + 1])) {
      const blocco = [];
      while (i < linee.length && /^\s*\|/.test(linee[i])) blocco.push(linee[i++]);
      h += tabella(blocco); continue;
    }
    if (/^>/.test(l)) {
      const blocco = [];
      while (i < linee.length && /^>/.test(linee[i])) blocco.push(linee[i++].replace(/^>\s?/, ''));
      let classe = 'citazione';
      const tipo = blocco[0]?.match(/^\[!(\w+)\]\s*(.*)$/);
      if (tipo) {
        classe = 'riquadro riquadro-' + tipo[1].toLowerCase();
        blocco[0] = tipo[2] ? `**${tipo[2]}**` : '';
      }
      h += `<div class="${classe}">${markdown(blocco.join('\n'), { livelloBase })}</div>`;
      continue;
    }
    if ((m = l.match(/^(\s*)([-*+]|\d+[.)])\s+/))) {
      h += elenco(); continue;
    }
    const par = [];
    while (i < linee.length && linee[i].trim() && !/^(#{1,6}\s|>|\s*([-*+]|\d+[.)])\s|\s*\|)/.test(linee[i]) && !/^(-{3,}|\*{3,})\s*$/.test(linee[i])) par.push(linee[i++].trim());
    h += `<p>${inline(par.join(' '))}</p>`;
  }
  return h;

  function elenco() {
    const rientro = linee[i].match(/^(\s*)/)[1].length;
    const numerato = /^\s*\d+[.)]/.test(linee[i]);
    let out = numerato ? '<ol>' : '<ul>';
    while (i < linee.length) {
      const l = linee[i];
      const m = l.match(/^(\s*)([-*+]|\d+[.)])\s+(.*)$/);
      if (!m || m[1].length < rientro) break;
      if (m[1].length > rientro) { out = out.replace(/<\/li>$/, '') + elenco() + '</li>'; continue; }
      let voce = m[3];
      i++;
      while (i < linee.length && linee[i].trim() && !/^\s*([-*+]|\d+[.)])\s/.test(linee[i]) && /^\s{2,}/.test(linee[i])) voce += ' ' + linee[i++].trim();
      out += `<li>${inline(voce)}</li>`;
      if (i < linee.length && !linee[i].trim() && i + 1 < linee.length && /^\s*([-*+]|\d+[.)])\s/.test(linee[i + 1])) i++;
    }
    return out + (numerato ? '</ol>' : '</ul>');
  }
}

// Legge le intestazioni YAML semplici (chiave: valore) all'inizio di un file Markdown.
export function intestazione(testo) {
  const linee = String(testo || '').replace(/\r\n?/g, '\n').split('\n');
  const out = {};
  if (linee[0] !== '---') return out;
  for (let i = 1; i < linee.length && linee[i] !== '---'; i++) {
    const m = linee[i].match(/^([\w-]+):\s*(.*)$/);
    if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
  return out;
}
