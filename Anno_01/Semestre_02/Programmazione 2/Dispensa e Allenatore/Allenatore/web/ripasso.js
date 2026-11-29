/* =====================================================================
   Allenatore Prog2 — ripasso a intervalli crescenti (Leitner + SM-2 semplificato)
   File CONDIVISO: app per PC (index.html) e telefono (incorporato da crea_mobile.py
   nel segnaposto __RIPASSO__). Lo schema dati è quindi lo stesso per costruzione.

   Ogni voce dei progressi (quiz, orale, esercizi) può avere:
     box  1..5   livello di padronanza (1 = da rifare, 5 = consolidata)
     ef   1.3..2.8  facilità (ease factor): cresce con le risposte giuste, scende con gli errori
     due  'AAAA-MM-GG'  quando riproporla
     v    2       segna il formato nuovo (le voci vecchie vengono lette e convertite al volo)
   più i campi di sempre (g, s, ultima, n, fatto, data…), che non cambiano significato.

   Anti-memorizzazione: una domanda sbagliata non torna subito. Resta «a raffreddare»
   per almeno 6-8 risposte (Raffreddamento) e quando torna ha le opzioni in un altro ordine
   (presenta), con le lettere citate nel commento rimappate.
   ===================================================================== */
(() => {
  'use strict';

  const GIORNO = 86400000;
  const oggi = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
  const piuGiorni = (iso, n) => new Date(Date.parse(iso + 'T12:00:00Z') + n * GIORNO).toISOString().slice(0, 10);
  const giorniTra = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / GIORNO);
  const EF0 = 2.5, EF_MIN = 1.3, EF_MAX = 2.8;
  const INTERVALLI = [0, 1, 3, 7, 16];          // giorni per box 1..5, con ef = 2.5
  const RAFFREDDA = 8;                          // risposte da dare prima di rivedere una sbagliata
  const MIN_IN_MEZZO = 6;                       // nella stessa sessione: almeno 6 altre domande in mezzo

  /* box normalizzato 1..5 (0 = mai vista), anche per le voci scritte dalle versioni ≤ 3.6 */
  function box(s, tipo) {
    if (!s) return 0;
    if (s.v === 2 && s.box) return Math.max(1, Math.min(5, s.box));
    if (tipo === 'orale') return s.n || s.box ? Math.min(5, (s.box || 0) + 1) : 0;   // vecchio 0..4
    if (tipo === 'esercizi') return s.fatto ? 3 : s.iniziato ? 1 : 0;
    if (!('g' in s) && !('s' in s)) return 0;
    return s.ultima === false ? 1 : Math.min(4, 1 + (s.g || 0));
  }
  const ef = s => (s && s.v === 2 && s.ef) ? s.ef : EF0;
  /* scadenza: le voci vecchie scadono oggi se sbagliate, altrimenti dopo l'intervallo del loro box */
  function scadenza(s, tipo) {
    if (!s) return null;
    if (s.v === 2 && s.due) return s.due;
    const b = box(s, tipo);
    if (!b) return null;
    return piuGiorni(s.data || oggi(), Math.round(INTERVALLI[b - 1] * ef(s) / EF0));
  }
  const sicura = (s, tipo) => box(s, tipo) >= 4;

  /* voto: 0 = sbagliata / non la sapevo, 1 = in parte / con fatica, 2 = giusta / la sapevo */
  function aggiorna(s, voto, tipo) {
    const b = box(s, tipo), e = ef(s);
    const nb = voto === 2 ? Math.min(5, Math.max(b, 1) + 1) : voto === 1 ? Math.max(1, b - 1 || 1) : 1;
    const ne = Math.max(EF_MIN, Math.min(EF_MAX, e + (voto === 2 ? .1 : voto === 1 ? -.15 : -.2)));
    const giorni = nb === 1 ? 0 : Math.max(1, Math.round(INTERVALLI[nb - 1] * ne / EF0));
    s.box = nb; s.ef = Math.round(ne * 100) / 100; s.due = piuGiorni(oggi(), giorni); s.v = 2;
    return s;
  }

  /* ---------------------------------------------------------------- migrazione una tantum
     Le voci scritte prima del ripasso adattivo risulterebbero quasi tutte «scadute» lo stesso
     giorno (centinaia di domande da ripassare in un colpo). Qui diventano voci v2 una volta per
     tutte: le sbagliate restano da rifare oggi, le altre si spargono sui prossimi giorni
     (7 per quiz e orale, 14 per gli esercizi), in modo deterministico dall'identificativo,
     così PC e telefono migrano allo stesso modo. Restituisce quante voci ha convertito. */
  const impronta = t => { let h = 2166136261; for (const c of String(t)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
  function migra(prog, giorno = oggi()) {
    let n = 0;
    for (const [tipo, giro] of [['quiz', 7], ['orale', 7], ['esercizi', 14]]) {
      for (const [id, s] of Object.entries((prog && prog[tipo]) || {})) {
        if (!s || s.v === 2) continue;
        const b = box(s, tipo);
        if (!b) continue;
        let due = scadenza(s, tipo);
        const sbagliata = tipo === 'quiz' ? s.ultima === false : tipo === 'orale' ? b === 1 : false;
        if (due < giorno && !sbagliata) due = piuGiorni(giorno, 1 + impronta(id) % giro);
        if (sbagliata) due = giorno;
        Object.assign(s, { box: b, ef: EF0, due, v: 2 });
        n++;
      }
    }
    return n;
  }

  /* ---------------------------------------------------------------- raffreddamento */
  class Raffreddamento {
    constructor(n = RAFFREDDA) { this.n = n; this.conto = 0; this.errori = new Map(); }
    passo() { this.conto++; }
    sbagliata(id) { this.errori.set(id, this.conto); }
    attiva(id) { return this.errori.has(id) && this.conto - this.errori.get(id) < this.n; }
    mancano(id) { return this.attiva(id) ? this.n - (this.conto - this.errori.get(id)) : 0; }
  }

  /* ---------------------------------------------------------------- scelta */
  /* fascia: 0 = da ripassare (scaduta), 1 = mai vista, 2 = non ancora scaduta;
     peso dentro la fascia: più è in ritardo e più il box è basso, prima esce */
  function priorita(s, tipo, giorno) {
    if (!s || !box(s, tipo)) return [1, 1];
    const ritardo = giorniTra(scadenza(s, tipo), giorno);
    if (ritardo >= 0) return [0, 1 + Math.min(ritardo, 14) * .3 + (5 - box(s, tipo))];
    return [2, 1 / (1 - ritardo)];
  }
  /* k elementi da pool: prima le scadute, poi le nuove, poi le altre (a caso, pesate, dentro
     ogni fascia). stato(x) -> voce dei progressi; raff: le sbagliate da poco vanno in fondo */
  function scegli(pool, stato, k, { tipo = 'quiz', raff = null, escludi = null, giorno = oggi() } = {}) {
    const voci = pool.filter(x => !escludi || !escludi(x)).map(x => {
      const [fascia, peso] = priorita(stato(x), tipo, giorno);
      return [raff && raff.attiva(x.id) ? 3 : fascia, Math.pow(Math.random(), 1 / peso), x];
    });
    voci.sort((a, b) => (a[0] - b[0]) || (b[1] - a[1]));
    return voci.slice(0, k).map(v => v[2]);
  }
  function conta(lista, stato, tipo, giorno = oggi()) {
    let scadute = 0, nuove = 0, sicure = 0;
    for (const x of lista) {
      const s = stato(x), b = box(s, tipo);
      if (!b) { nuove++; continue; }
      if (b >= 4) sicure++;
      if (scadenza(s, tipo) <= giorno) scadute++;
    }
    return { scadute, nuove, sicure };
  }

  /* ---------------------------------------------------------------- opzioni mescolate */
  const LETTERE = 'ABCD';
  // riferimenti alle lettere nei commenti: «(C)», «la A», «la risposta B», «; D è falsa»
  // (JavaScript: \b non riconosce le lettere accentate, quindi dopo «è» si guarda lo spazio)
  const RE_RIF = /\(([A-D])((?:\s+(?:è\s+)?fals[ae])?)\)|\b((?:[Ll]a|[Ll]e|[Aa]lla|[Dd]ella|[Dd]alla|[Ss]ulla|[Rr]isposta|[Oo]pzione|[Aa]lternativa)\s+)([A-D])\b|(^|[.;:]\s*)([A-D])(\s+(?:è|e'|sono|va|non)(?=[\s,.;:]|$))/g;
  const RE_POSIZIONE = /\b(?:le|delle|tutte le) precedenti\b|tutte le (risposte|altre|opzioni)|nessuna delle|\b[A-D] e [A-D]\b|\b[A-D]\)?\s*(?:e|o)\s*[A-D]\)/i;
  const senzaCodice = h => String(h || '').replace(/<(code|pre)[^>]*>[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ');
  // mescolabile: le opzioni non si citano per posizione e ogni lettera citata nel commento è riconoscibile
  function mescolabile(q) {
    if (!q || !Array.isArray(q.opzioni) || q.opzioni.length < 2) return false;
    if (q.opzioni.some(o => RE_POSIZIONE.test(senzaCodice(o)))) return false;
    const resto = senzaCodice(q.commento).replace(RE_RIF, ' ');
    return !/(^|[^\w'’])[A-D](?![\w'’])/.test(resto);
  }
  function rimappa(html, nuovaDi) {
    if (!html) return html;
    return String(html).split(/(<(?:code|pre)[^>]*>[\s\S]*?<\/(?:code|pre)>|<[^>]+>)/).map((pezzo, i) => i % 2 ? pezzo
      : pezzo.replace(RE_RIF, (m, a, fals, pre, b, inizio, c, dopo) => a ? '(' + nuovaDi(a) + fals + ')' : b ? pre + nuovaDi(b) : inizio + nuovaDi(c) + dopo)).join('');
  }
  /* copia della domanda con le opzioni in ordine casuale (giusta e commento rimappati) */
  function presenta(q) {
    const n = q.opzioni.length, ordine = [...Array(n).keys()];
    if (mescolabile(q)) {
      for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ordine[i], ordine[j]] = [ordine[j], ordine[i]]; }
    }
    const nuovaDi = L => LETTERE[ordine.indexOf(LETTERE.indexOf(L))] || L;
    return { ...q, opzioni: ordine.map(i => q.opzioni[i]), giusta: ordine.indexOf(q.giusta),
      commento: rimappa(q.commento, nuovaDi), ordine, originale: q };
  }
  /* sessione di allenamento: una sbagliata torna dopo 6-8 altre domande, con un altro ordine;
     se ne restano meno di 6 non torna in questa sessione (tornerà nella prossima) */
  function rimetti(lista, i, q) {
    const resto = lista.length - (i + 1);
    if (resto < MIN_IN_MEZZO) return false;
    lista.splice(i + 1 + Math.min(RAFFREDDA, resto), 0, presenta(q.originale || q));
    return true;
  }

  window.Ripasso = { oggi, piuGiorni, giorniTra, box, ef, scadenza, sicura, aggiorna, priorita, scegli, conta, migra,
    Raffreddamento, mescolabile, presenta, rimappa, rimetti, INTERVALLI, RAFFREDDA, MIN_IN_MEZZO };
})();
