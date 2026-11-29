/* =====================================================================
   Allenatore Prog2 — formattatore C++ dell'editor (Shift+Alt+F)
   Rifà SOLO il rientro a inizio riga (4 spazi per livello) e toglie gli spazi in fondo
   alle righe: il contenuto delle righe non viene mai toccato, quindi il programma resta
   identico per il compilatore. Stile della dispensa:
     - public:/private:/protected: allineati alla parola class/struct
     - case/default: un livello dentro lo switch, le istruzioni un livello più in là
     - #include e le altre direttive in colonna 0
     - righe che continuano una parentesi tonda aperta: un livello in più
     - if/for/while/else senza graffa: l'istruzione dopo un livello in più
   ===================================================================== */
(() => {
  'use strict';
  const PASSO = '    ';

  /* toglie stringhe, caratteri e commenti da una riga, tenendo conto dei commenti
     a blocco che continuano dalla riga prima; restituisce il codice «nudo» */
  function nuda(riga, stato) {
    let out = '', i = 0;
    while (i < riga.length) {
      if (stato.blocco) {
        const f = riga.indexOf('*/', i);
        if (f < 0) return out;
        stato.blocco = false; i = f + 2; continue;
      }
      const c = riga[i], d = riga[i + 1];
      if (c === '/' && d === '/') break;
      if (c === '/' && d === '*') { stato.blocco = true; i += 2; continue; }
      if (c === '"' || c === '\'') {
        // R"(...)" su una sola riga: si salta fino alla chiusura
        if (c === '"' && riga[i - 1] === 'R') { const f = riga.indexOf(')"', i); i = f < 0 ? riga.length : f + 2; out += '""'; continue; }
        let j = i + 1;
        while (j < riga.length && riga[j] !== c) j += riga[j] === '\\' ? 2 : 1;
        out += c + c; i = j + 1; continue;
      }
      out += c; i++;
    }
    return out;
  }

  function formatta(testo) {
    const righe = String(testo).replace(/\r\n?/g, '\n').split('\n');
    const stato = { blocco: false };
    // un elemento per graffa aperta: { tipo: 'switch'|'class'|'altro', caso: bool, base: livello della riga che l'ha aperta }
    const pila = [];
    let tonde = 0, sospeso = 0, eraClasse = false, eraSwitch = false, aperta = false, virgola = false;
    const out = [], commenti = [];   // i commenti su riga propria prendono il rientro della riga di codice dopo
    const interno = () => { const c = pila[pila.length - 1]; return c ? c.base + 1 + (c.caso ? 1 : 0) : 0; };
    for (const grezza of righe) {
      const riga = grezza.replace(/[ \t]+$/, '');
      const t = riga.replace(/^[ \t]+/, '');
      const rientroOriginale = riga.length - t.length + (riga.slice(0, riga.length - t.length).split('\t').length - 1) * 3;
      const dentroBlocco = stato.blocco;
      const n = nuda(t, stato).trim();
      if (!t) { out.push(''); continue; }
      if (dentroBlocco) { out.push(riga); continue; }   // dentro /* … */ (disegni ASCII compresi): intatto
      if (t.startsWith('#')) { out.push(t); continue; }
      if (!n) { commenti.push(out.length); out.push(t); continue; }

      const chiudeSubito = /^[}\]]/.test(n) || /^\)/.test(n) && tonde > 0;
      const cima = pila[pila.length - 1];
      let livello = interno();
      if (/^}/.test(n)) livello = cima ? cima.base : 0;
      else if (cima && /^(public|private|protected)\s*:/.test(n) && cima.tipo === 'class') livello = cima.base;
      else if (cima && cima.tipo === 'switch' && /^(case\b|default\s*:)/.test(n)) livello = cima.base + 1;
      if (sospeso && !/^[{}]/.test(n)) livello += sospeso;
      // continuazione (parentesi tonda aperta, o istruzione su più righe come cout << … << …):
      // un livello in più, ma si rispetta l'allineamento scelto da chi scrive se è più profondo
      let rientro = PASSO.repeat(Math.max(0, livello));
      if (((tonde > 0 && !chiudeSubito) || aperta) && !/^}/.test(n)) {
        rientro = PASSO.repeat(Math.max(0, livello + 1));
        // cout << a\n << b : i << della riga nuova sotto il primo << della riga prima
        const precedente = out[out.length - 1] || '', op = n.slice(0, 2), col = precedente.indexOf(op);
        if ((op === '<<' || op === '>>') && aperta && col > 0) rientro = ' '.repeat(col);
        if (rientroOriginale > rientro.length) rientro = ' '.repeat(rientroOriginale);
      } else if (virgola && rientroOriginale > rientro.length && !/^}/.test(n)) rientro = ' '.repeat(rientroOriginale);
      const specifica = /^(public|private|protected)\s*:/.test(n);
      for (const k of commenti) out[k] = (/^}/.test(n) || specifica ? PASSO.repeat(Math.max(0, livello + 1)) : rientro) + out[k];
      commenti.length = 0;
      out.push(rientro + t);
      const livelloRiga = Math.max(0, livello);   // un blocco aperto su una riga di continuazione parte dal livello dell'istruzione

      // aggiorna lo stato per la riga dopo
      const etichettaCaso = cima && cima.tipo === 'switch' && /^(case\b[^;]*|default\s*):\s*$/.test(n);
      if (cima && cima.tipo === 'switch' && /^(case\b|default\s*:)/.test(n)) cima.caso = true;
      const parola = /^(?:template\s*<[^>]*>\s*)?(class|struct|union)\b/.test(n) ? 'class' : /^switch\b/.test(n) ? 'switch' : null;
      let primaGraffa = true;
      for (const c of n) {
        if (c === '(') tonde++;
        else if (c === ')') tonde = Math.max(0, tonde - 1);
        else if (c === '{') {
          pila.push({ tipo: primaGraffa ? (parola || (eraClasse ? 'class' : eraSwitch ? 'switch' : 'altro')) : 'altro',
            caso: false, base: /^}/.test(n) && cima ? cima.base : livelloRiga });
          primaGraffa = false;
        } else if (c === '}') pila.pop();
      }
      virgola = /,$/.test(n) && tonde === 0;
      eraClasse = parola === 'class' && !n.includes('{') && !n.endsWith(';');
      eraSwitch = parola === 'switch' && !n.includes('{');
      // if (…) / for (…) / while (…) / else senza graffa e senza ;  ->  la riga dopo va più in là
      const controllo = /^(\}\s*)?(if|for|while|else(\s+if)?)\b/.test(n) && !/[{;}]$/.test(n) && tonde === 0 && !etichettaCaso;
      if (controllo) sospeso++;
      else if (tonde === 0) sospeso = 0;
      // istruzione non ancora finita (niente ; { } : alla fine): la riga dopo è una continuazione
      aperta = !controllo && tonde === 0 && !/[;{}:,]$/.test(n) && !/^(template\b|enum\b)/.test(n)
        && !(parola && !n.endsWith(';')) && !/\belse$/.test(n) && !/^(public|private|protected)\s*:/.test(n);
    }
    for (const k of commenti) out[k] = PASSO.repeat(interno()) + out[k];
    // al massimo una riga vuota di fila, nessuna in fondo
    const testoFinale = out.join('\n').replace(/\n{3,}/g, '\n\n').replace(/\n+$/, '');
    return testoFinale + '\n';
  }

  window.FormattaCpp = { formatta };
})();
