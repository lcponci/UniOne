// Voto di laurea secondo il regolamento in regole/voto-laurea.json.
// Il regolamento è una lista di passi con formule (vedi espressioni.js):
// ogni passo viene mostrato con il suo risultato, così il calcolo si può rifare a mano.

import { eseguiPassi } from '../espressioni.js';

// Valori di partenza a disposizione delle formule.
export function variabiliCarriera(sim, model) {
  return {
    media_ponderata: sim.mediaPonderata ?? 0,
    media_aritmetica: sim.mediaAritmetica ?? 0,
    n_lodi: sim.nLodi ?? 0,
    n_esami: sim.nEsamiConVoto ?? 0,
    cfu_con_voto: sim.cfuConVoto ?? 0,
    cfu_totali: model.totCfu ?? 0,
  };
}

// regola: JSON del regolamento; sim: risultato di simula() (o le medie attuali); scelte: valori degli "input"
export function votoLaurea(regola, sim, model, scelte = {}) {
  if (!regola?.passi) return null;
  const iniziali = variabiliCarriera(sim, model);
  for (const inp of regola.input || []) {
    const v = scelte[inp.var];
    iniziali[inp.var] = v == null || v === '' ? Number(inp.predefinito ?? 0) : Number(v);
  }
  const { valori, dettaglio } = eseguiPassi(regola.passi, iniziali);
  const finale = valori[regola.risultato];
  let lode = null;
  if (regola.lode?.condizione) {
    const r = eseguiPassi([{ var: '__lode', espressione: regola.lode.condizione }], valori);
    lode = { possibile: Boolean(r.valori.__lode), spiegazione: regola.lode.spiegazione || '' };
  }
  return { finale, lode, dettaglio, iniziali, valori, errori: dettaglio.filter(d => d.errore) };
}
