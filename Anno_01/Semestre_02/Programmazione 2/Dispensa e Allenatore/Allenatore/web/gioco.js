/* =====================================================================
   Allenatore Prog2 — gioco: XP, livelli, serie di giorni, missioni,
   traguardi, il compagno «Bit» e il colore d'accento.
   ---------------------------------------------------------------------
   Condiviso tra l'app per PC e la versione per telefono.
   Tutti i punti sono CALCOLATI dai progressi (quiz, orale, esercizi...),
   mai salvati a parte: così PC e telefono, dopo la sincronizzazione,
   mostrano sempre gli stessi numeri.
   L'unica cosa nuova nei progressi è prog.attivita = { 'AAAA-MM-GG':
   { q: risposte, g: giuste, o: orale, e: esercizi, p: output, s: simulazioni } }
   ===================================================================== */
(function () {
  'use strict';

  const oggiISO = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const giornoPrima = iso => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() - 1); return oggiISO(d); };
  const hash = s => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };

  /* ------------------------------------------------------------ valori */
  const XP_ES = { es: 60, pattern: 50, lab: 200, esame: 400 };
  const XP_MISSIONE = 40, XP_TRIS = 60;

  /* livello L richiede 50·L·(L−1) XP: 0, 100, 300, 600, 1000, 1500, ... */
  const sogliaLivello = L => 50 * L * (L - 1);
  function livelloDa(xp) { let L = 1; while (xp >= sogliaLivello(L + 1)) L++; return L; }

  const TITOLI = [
    [1, 'Hello World'], [3, 'Apprendista del puntatore'], [5, 'Cacciatore di segfault'],
    [8, 'Domatore dell\'heap'], [11, 'Cavaliere dei template'], [14, 'Architetto delle classi'],
    [17, 'Maestro della ricorsione'], [20, 'Custode degli alberi'], [23, 'Esploratore di grafi'],
    [26, 'Leggenda di Prog2'],
  ];
  const titolo = L => TITOLI.filter(t => L >= t[0]).at(-1)[1];
  /* livello di padronanza 1..5 (ripasso.js); senza ripasso.js, il vecchio box dell'orale + 1 */
  const boxDi = (s, tipo) => window.Ripasso ? Ripasso.box(s, tipo) : (s ? Math.min(5, (s.box || 0) + (tipo === 'orale' ? 1 : 0)) : 0);

  /* ------------------------------------------------------------ attività del giorno */
  function registra(prog, tipo, n = 1) {
    const g = oggiISO();
    prog.attivita = prog.attivita || {};
    const a = prog.attivita[g] || (prog.attivita[g] = {});
    a[tipo] = (a[tipo] || 0) + n;
    // orari speciali (traguardi «Maratoneta notturno» e «Mattiniero»): n = dopo mezzanotte, a = all'alba
    const h = new Date().getHours();
    if (tipo !== 'm' && h < 5) a.n = (a.n || 0) + n;
    else if (tipo !== 'm' && h >= 5 && h < 7) a.a = (a.a || 0) + n;
  }

  /* ------------------------------------------------------------ missioni del giorno */
  /* Tre missioni al giorno, uguali su PC e telefono (dipendono solo dalla data). */
  function missioni(data) {
    const h = hash('missioni' + data);
    const quiz = [
      { k: 'q', n: 10, t: 'Rispondi a 10 domande del quiz' },
      { k: 'q', n: 20, t: 'Rispondi a 20 domande del quiz' },
      { k: 'g', n: 12, t: 'Dai 12 risposte giuste al quiz' },
      { k: 's', n: 1, t: 'Fai una simulazione del quiz (30 domande)' },
    ][h % 4];
    const orale = [
      { k: 'o', n: 5, t: 'Ripassa 5 domande d\'orale ad alta voce' },
      { k: 'o', n: 8, t: 'Ripassa 8 domande d\'orale ad alta voce' },
    ][(h >>> 3) % 2];
    const codice = { k: 'ep', n: 1, t: 'Completa un esercizio al PC, un pomodoro con Bit o 3 sfide brevi di codice' };
    return [quiz, orale, codice];
  }
  function valoreMissione(a, m) {
    if (m.k === 'ep') return Math.max(a.e || 0, Math.floor((a.p || 0) / 3), a.pm || 0);
    return a[m.k] || 0;
  }
  function esitoMissioni(a, data) {
    return missioni(data).map(m => ({ ...m, fatto: valoreMissione(a || {}, m) >= m.n, valore: Math.min(m.n, valoreMissione(a || {}, m)) }));
  }

  /* ------------------------------------------------------------ calcolo completo */
  function calcola(prog, cat, opz = {}) {
    prog = prog || {};
    const pq = prog.quiz || {}, po = prog.orale || {}, pe = prog.esercizi || {}, pp = prog.prevedi || {};
    const sims = prog.simulazioni || [], att = prog.attivita || {};
    const esPer = {}; for (const e of (cat?.esercizi || [])) esPer[e.id] = e;

    let xpQuiz = 0, giuste = 0, corretti = 0;
    for (const s of Object.values(pq)) {
      xpQuiz += Math.min(s.g || 0, 5) * 10 + Math.min(s.s || 0, 5) * 2;
      giuste += s.g || 0;
      if ((s.s || 0) > 0 && s.ultima) corretti++;
    }
    let xpOrale = 0;
    for (const s of Object.values(po)) xpOrale += Math.max(0, boxDi(s, 'orale') - 1) * 15 + Math.min(s.n || 0, 10) * 3;
    let xpEs = 0;
    for (const [id, s] of Object.entries(pe)) {
      const tipo = esPer[id]?.tipo || 'es';
      xpEs += s.fatto ? XP_ES[tipo] || 60 : s.iniziato ? 10 : 0;
    }
    let xpPrev = 0, indovinati = 0;
    for (const s of Object.values(pp)) { xpPrev += s.ok ? 25 : Math.min(s.n || 0, 3) * 5; if (s.ok) indovinati++; }
    let xpSim = 0;
    for (const s of sims) xpSim += (s.giuste || 0) * 5 + (s.superato ? 150 : 0);
    // simulazioni di laboratorio (voto in trentesimi) e sfide «Debug in 60 secondi»
    for (const l of prog.laboratori || []) xpSim += (l.voto || 0) * 8 + (l.voto >= 18 ? 120 : 0) + (l.lode ? 100 : 0);
    for (const s of Object.values(prog.debug || {})) xpPrev += Math.min(s.g || 0, 3) * 15;
    // «Ordina le righe» e «Completa il codice»: come il debug
    for (const k of ['parsons', 'cloze']) for (const s of Object.values(prog[k] || {})) xpPrev += Math.min(s.g || 0, 3) * 15;
    // pomodori completati: 40 XP l'uno
    let xpPom = 0; for (const a of Object.values(att)) xpPom += (a.pm || 0) * 40;

    // missioni: si ricalcolano per ogni giorno registrato
    let xpMis = 0, giorniTris = 0;
    for (const [data, a] of Object.entries(att)) {
      const es = esitoMissioni(a, data), fatte = es.filter(m => m.fatto).length;
      xpMis += fatte * XP_MISSIONE + (fatte === 3 ? XP_TRIS : 0);
      if (fatte === 3) giorniTris++;
    }
    const xp = xpQuiz + xpOrale + xpEs + xpPrev + xpSim + xpMis + xpPom;
    const L = livelloDa(xp);

    // giorni di studio: quelli registrati + le date dei progressi (anche dei dati vecchi)
    const giorni = new Set(Object.keys(att).filter(d => Object.values(att[d] || {}).some(v => v > 0)));
    for (const gruppo of [pq, po, pe, pp]) for (const s of Object.values(gruppo)) if (s && s.data) giorni.add(s.data);
    for (const s of sims) if (s.data) giorni.add(s.data);
    const oggi = oggiISO();
    let serie = 0, d = giorni.has(oggi) ? oggi : giornoPrima(oggi);
    while (giorni.has(d)) { serie++; d = giornoPrima(d); }
    let serieMax = 0, corr = 0, prec = null;
    for (const x of [...giorni].sort()) { corr = prec && giornoPrima(x) === prec ? corr + 1 : 1; serieMax = Math.max(serieMax, corr); prec = x; }
    const ultimo = [...giorni].sort().at(-1) || null;
    const giorniFermo = ultimo ? Math.round((new Date(oggi + 'T12:00:00') - new Date(ultimo + 'T12:00:00')) / 86400000) : null;
    // serie spezzata: l'ultimo giorno di studio è prima di ieri e chiudeva una serie di almeno 2 giorni
    let seriePersa = null;
    if (ultimo && giorniFermo >= 2) {
      let n = 0, x = ultimo; while (giorni.has(x)) { n++; x = giornoPrima(x); }
      if (n >= 2) seriePersa = { lunghezza: n, fine: ultimo };
    }

    // XP di oggi (stima dalle attività del giorno, missioni comprese)
    const a = att[oggi] || {};
    const misOggi = esitoMissioni(a, oggi), fatteOggi = misOggi.filter(m => m.fatto).length;
    const xpOggi = (a.g || 0) * 10 + Math.max(0, (a.q || 0) - (a.g || 0)) * 2 + (a.o || 0) * 15 + (a.e || 0) * 60
      + (a.p || 0) * 15 + (a.s || 0) * 150 + (a.pm || 0) * 40 + fatteOggi * XP_MISSIONE + (fatteOggi === 3 ? XP_TRIS : 0);

    const stato = {
      xp, livello: L, titolo: titolo(L), base: sogliaLivello(L), prossimo: sogliaLivello(L + 1),
      dettaglio: { quiz: xpQuiz, orale: xpOrale, esercizi: xpEs, prevedi: xpPrev, simulazioni: xpSim, missioni: xpMis, pomodoro: xpPom },
      serie, serieMax: Math.max(serieMax, serie), giorniStudio: giorni.size, giorniFermo, xpOggi, seriePersa,
      obiettivo: opz.obiettivo || 300, missioni: misOggi, giorniTris,
      giuste, corretti, indovinati,
      simOggi: sims.some(s => s.data === oggi && s.superato),
    };
    stato.traguardi = traguardi(prog, cat, stato);
    return stato;
  }

  /* ------------------------------------------------------------ traguardi */
  function traguardi(prog, cat, st) {
    const pq = prog.quiz || {}, po = prog.orale || {}, pe = prog.esercizi || {};
    const sims = prog.simulazioni || [];
    const quiz = cat?.quiz || [], orale = cat?.orale || [], es = cat?.esercizi || [];
    const labs = es.filter(e => e.tipo === 'lab'), fattiEs = es.filter(e => e.tipo === 'es' && pe[e.id]?.fatto).length;
    const sicure = orale.filter(o => boxDi(po[o.id], 'orale') >= 4).length;
    const moduliQuiz = [...new Set(quiz.filter(q => q.modulo > 0).map(q => q.modulo))];
    const moduloPerfetto = moduliQuiz.some(m => { const qs = quiz.filter(q => q.modulo === m); return qs.length && qs.every(q => pq[q.id]?.ultima); });
    const migliore = sims.reduce((m, s) => Math.max(m, s.totale >= 30 ? s.giuste : 0), 0);
    const T = (id, icona, nome, descr, ok, prog = null) => ({ id, icona, nome, descr, ok: !!ok, prog });
    // --- dati per i traguardi delle funzioni nuove (debug, laboratorio, memoria, orari, moduli)
    const pd = prog.debug || {}, bugRisolti = Object.values(pd).filter(x => (x.g || 0) > 0).length;
    const bugVeloce = Object.values(pd).some(x => x.t && x.t <= 10), labs2 = prog.laboratori || [];
    const att = prog.attivita || {}, somma = k => Object.values(att).reduce((t, a) => t + (a[k] || 0), 0);
    const notte = Object.values(att).some(a => (a.n || 0) >= 20), alba = Object.values(att).some(a => (a.a || 0) >= 20);
    const ripassiOrale = Object.values(po).reduce((t, x) => t + (x.n || 0), 0);
    const consolidate = [...Object.values(pq), ...Object.values(po)].filter(x => x.v === 2 && (x.box || 0) >= 5).length;
    const domato = m => { const qs = quiz.filter(q => q.modulo === m), ee = es.filter(e => e.modulo === m && e.tipo === 'es');
      return qs.length > 0 && qs.every(q => pq[q.id]?.ultima) && ee.filter(e => pe[e.id]?.fatto).length >= 5; };
    const avanzo = m => { const qs = quiz.filter(q => q.modulo === m), ee = es.filter(e => e.modulo === m && e.tipo === 'es');
      return [qs.filter(q => pq[q.id]?.ultima).length + Math.min(5, ee.filter(e => pe[e.id]?.fatto).length), qs.length + 5]; };
    const nBug = (cat?.debug || []).length;
    const lista = [
      T('primo', '>_', 'Primo sangue', 'La prima risposta giusta al quiz.', st.giuste >= 1),
      T('cento', '100', 'Centurione', '100 risposte giuste al quiz.', st.giuste >= 100, [Math.min(st.giuste, 100), 100]),
      T('cinquecento', '500', 'Macchina da quiz', '500 risposte giuste al quiz.', st.giuste >= 500, [Math.min(st.giuste, 500), 500]),
      T('spazzino', 'GC', 'Garbage collector', 'Correggi 20 domande che avevi sbagliato.', st.corretti >= 20, [Math.min(st.corretti, 20), 20]),
      T('enciclopedia', '[*]', 'Enciclopedia', 'Rispondi almeno una volta a tutte le domande.', quiz.length && quiz.every(q => pq[q.id]), [quiz.filter(q => pq[q.id]).length, quiz.length]),
      T('perfetto', '100%', 'Modulo perfetto', 'Tutte le domande di un modulo giuste all\'ultimo tentativo.', moduloPerfetto),
      T('promosso', '18+', 'Promosso', 'Supera una simulazione del quiz.', sims.some(s => s.superato)),
      T('chirurgo', '27+', 'Precisione chirurgica', 'Almeno 27/30 in una simulazione.', migliore >= 27),
      T('lode', '30L', 'Trenta e lode', '30 su 30 in una simulazione.', migliore >= 30),
      T('hello', '{ }', 'Hello, World!', 'Il primo esercizio al PC completato.', fattiEs >= 1),
      T('dieci', 'x10', 'Mani calde', '10 esercizi al PC completati.', fattiEs >= 10, [Math.min(fattiEs, 10), 10]),
      T('cinquanta', 'x50', 'Mani d\'acciaio', '50 esercizi al PC completati.', fattiEs >= 50, [Math.min(fattiEs, 50), 50]),
      T('lab', 'LAB', 'Camice bianco', 'Il primo laboratorio a step completato.', labs.some(e => pe[e.id]?.fatto)),
      T('tuttilab', 'ALL', 'Full stack', 'Tutti i laboratori a step completati.', labs.length && labs.every(e => pe[e.id]?.fatto), [labs.filter(e => pe[e.id]?.fatto).length, labs.length]),
      T('esame', 'EXE', 'Prova generale', 'Il laboratorio della simulazione d\'esame completato.', pe['esame-lab']?.fatto),
      T('oratore', 'ORL', 'Oratore', '10 domande d\'orale sicure.', sicure >= 10, [Math.min(sicure, 10), 10]),
      T('professore', 'PRF', 'Cattedra', 'Tutte le domande d\'orale sicure.', orale.length && sicure >= orale.length, [sicure, orale.length]),
      T('oracolo', '???', 'Oracolo', 'Indovina l\'output di 10 programmi (telefono).', st.indovinati >= 10, [Math.min(st.indovinati, 10), 10]),
      T('tris', '3/3', 'Missione compiuta', 'Completa tutte e tre le missioni di un giorno.', st.giorniTris >= 1),
      T('serie3', 'S03', 'Costanza', '3 giorni di studio di fila.', st.serieMax >= 3, [Math.min(st.serieMax, 3), 3]),
      T('serie7', 'S07', 'Una settimana', '7 giorni di studio di fila.', st.serieMax >= 7, [Math.min(st.serieMax, 7), 7]),
      T('serie14', 'S14', 'Abitudine', '14 giorni di studio di fila.', st.serieMax >= 14, [Math.min(st.serieMax, 14), 14]),
      T('serie30', 'S30', 'Inarrestabile', '30 giorni di studio di fila.', st.serieMax >= 30, [Math.min(st.serieMax, 30), 30]),
      T('liv10', 'L10', 'Livello 10', 'Raggiungi il livello 10.', st.livello >= 10, [Math.min(st.livello, 10), 10]),
      T('liv20', 'L20', 'Livello 20', 'Raggiungi il livello 20.', st.livello >= 20, [Math.min(st.livello, 20), 20]),
      // --- 17 traguardi nuovi (debug, laboratorio, memoria, orari, moduli, evoluzioni)
      T('evoluzione', 'EVO', 'Si schiude!', 'Bit esce dall\'uovo (livello 3).', st.livello >= 3, [Math.min(st.livello, 3), 3]),
      T('bugcacciatore', 'BUG', 'Cacciatore di bug', 'Risolvi 10 sfide «Debug in 60 secondi».', bugRisolti >= 10, [Math.min(bugRisolti, 10), 10]),
      T('bugveloce', '<10', 'Riflessi da debugger', 'Trova la riga sbagliata in meno di 10 secondi.', bugVeloce),
      T('bugtutti', 'ALL', 'Esorcista dei segfault', 'Risolvi tutte le sfide di debug.', nBug && bugRisolti >= nBug, [bugRisolti, nBug || 1]),
      T('memoria', 'RAM', 'Memoria di ferro', '10 controlli della memoria senza nessuna perdita.', somma('m') >= 10, [Math.min(somma('m'), 10), 10]),
      T('labsup', 'LB18', 'Laboratorio superato', 'Almeno 18 in una simulazione di laboratorio.', labs2.some(l => l.voto >= 18)),
      T('lab30l', '30L', 'Primo 30L in laboratorio', '30 e lode in una simulazione di laboratorio.', labs2.some(l => l.lode)),
      T('notturno', 'Zz', 'Maratoneta notturno', '20 risposte dopo mezzanotte nella stessa notte.', notte),
      T('mattiniero', 'AM', 'Mattiniero', '20 risposte tra le 5 e le 7 di mattina.', alba),
      T('liste', 'LST', 'Re delle liste', 'Modulo 11: tutti i quiz giusti e 5 esercizi fatti.', domato(11), avanzo(11)),
      T('alberi', 'BST', 'Maestro degli alberi', 'Modulo 13: tutti i quiz giusti e 5 esercizi fatti.', domato(13), avanzo(13)),
      T('grafi', 'BFS', 'Signore dei grafi', 'Modulo 14: tutti i quiz giusti e 5 esercizi fatti.', domato(14), avanzo(14)),
      T('logorroico', 'BLA', 'Logorroico', '100 ripassi di domande d\'orale.', ripassiOrale >= 100, [Math.min(ripassiOrale, 100), 100]),
      T('consolidato', 'MAX', 'Memoria a lungo termine', '30 domande arrivate al livello di padronanza 5.', consolidate >= 30, [Math.min(consolidate, 30), 30]),
      T('serie60', 'S60', 'Leggenda della costanza', '60 giorni di studio di fila.', st.serieMax >= 60, [Math.min(st.serieMax, 60), 60]),
      T('liv35', 'KRN', '???', 'Un traguardo segreto: continua a salire di livello.', st.livello >= 35, [Math.min(st.livello, 35), 35]),
    ];
    const fatti = lista.filter(t => t.ok).length;
    lista.push(T('collezionista', 'COL', 'Collezionista compulsivo', 'Sblocca 20 traguardi.', fatti >= 20, [Math.min(fatti, 20), 20]));
    const segreto = lista.find(t => t.id === 'liv35');
    if (segreto.ok) Object.assign(segreto, { nome: 'Kernel', descr: 'Livello 35: Bit è diventato Kernel, lo stadio segreto.' });
    return lista;
  }

  /* ------------------------------------------------------------ unione dei progressi (PC <-> telefono) */
  /* per ogni voce vince la più recente; a parità si uniscono le informazioni */
  /* SICUREZZA: i progressi arrivano anche da fuori (codice P2: incollato, cloud del telefono).
     Qui si tengono solo numeri, booleani e date: niente testo che finisca nell'HTML come codice. */
  const RE_ID = /^[A-Za-z0-9_-]{1,40}$/, RE_DATA = /^\d{4}-\d{2}-\d{2}$/;
  const numero = v => { v = Number(v); return Number.isFinite(v) ? Math.max(0, Math.min(v, 1e7)) : 0; };
  const data = v => typeof v === 'string' && RE_DATA.test(v) ? v : '';
  const oggetto = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  function pulisci(p) {
    p = oggetto(p);
    const out = {};
    for (const k of ['quiz', 'orale', 'esercizi', 'prevedi', 'debug', 'parsons', 'cloze']) {
      out[k] = {};
      for (const [id, v] of Object.entries(oggetto(p[k]))) {
        if (!RE_ID.test(id)) continue;
        const r = {};
        for (const [c, x] of Object.entries(oggetto(v))) {
          if (!/^[a-z_]{1,20}$/.test(c)) continue;
          if (c === 'data' || c === 'due') r[c] = data(x);
          else if (typeof x === 'boolean' || x === null) r[c] = !!x;
          else r[c] = numero(x);
        }
        out[k][id] = r;
      }
    }
    out.laboratori = (Array.isArray(p.laboratori) ? p.laboratori : []).slice(-200).map(l => {
      l = oggetto(l);
      return { data: data(l.data), voto: Math.min(30, numero(l.voto)), lode: !!l.lode, minuti: numero(l.minuti),
        problemi: (Array.isArray(l.problemi) ? l.problemi : []).filter(x => typeof x === 'string' && /^p\d{2}$/.test(x)).slice(0, 3) };
    });
    out.simulazioni = (Array.isArray(p.simulazioni) ? p.simulazioni : []).slice(-500).map(s => {
      s = oggetto(s);
      return { data: data(s.data), giuste: numero(s.giuste), totale: numero(s.totale), superato: !!s.superato };
    });
    out.attivita = {};
    for (const [d, v] of Object.entries(oggetto(p.attivita))) {
      if (!RE_DATA.test(d)) continue;
      out.attivita[d] = {};
      for (const [c, n] of Object.entries(oggetto(v))) if (/^[a-z]{1,3}$/.test(c)) out.attivita[d][c] = numero(n);
    }
    if (data(p.data_esame)) out.data_esame = p.data_esame;
    if (data(p.data_esame_agg)) out.data_esame_agg = p.data_esame_agg;
    return out;
  }
  /* il profilo che viaggia nel codice P2: testo breve, colore esadecimale, numeri e date */
  function pulisciProfilo(o) {
    o = oggetto(o);
    const out = {}, testo = (v, n) => typeof v === 'string' ? v.replace(/[<>"`]/g, '').trim().slice(0, n) : '';
    for (const k of ['nome', 'professore', 'corso', 'nome_pet']) if (testo(o[k], 60)) out[k] = testo(o[k], k === 'nome_pet' ? 16 : 60);
    if (typeof o.accento === 'string' && /^#[0-9a-fA-F]{6}$/.test(o.accento)) out.accento = o.accento;
    if ([150, 300, 500, 800].includes(Number(o.obiettivo_xp))) out.obiettivo_xp = Number(o.obiettivo_xp);
    if (data(o.data_esame)) out.data_esame = o.data_esame;
    const a = oggetto(o.armadio), arm = {};
    for (const k of ['palette', 'faccia', 'occhi', 'testa', 'collo', 'viso', 'mano', 'schiena', 'alone']) {
      if (a[k] === null) arm[k] = null; else if (typeof a[k] === 'string' && RE_ID.test(a[k])) arm[k] = a[k];
    }
    if (Object.keys(arm).length) out.armadio = arm;
    return out;
  }

  function unisci(a, b) {
    a = pulisci(a); b = pulisci(b);
    const out = { ...a, ...b, simulazioni: [], laboratori: [] };
    const visteLab = new Set();
    for (const l of [...(a.laboratori || []), ...(b.laboratori || [])]) {
      const ch = [l.data, l.voto, l.minuti, l.problemi.join(',')].join('|');
      if (!visteLab.has(ch)) { visteLab.add(ch); out.laboratori.push(l); }
    }
    out.laboratori.sort((p, q) => (p.data || '') < (q.data || '') ? -1 : 1);
    for (const k of ['quiz', 'orale', 'esercizi', 'prevedi', 'debug', 'parsons', 'cloze']) {
      const x = a[k] || {}, y = b[k] || {}; out[k] = {};
      for (const id of new Set([...Object.keys(x), ...Object.keys(y)])) {
        const u = x[id], v = y[id];
        if (!u || !v) { out[k][id] = { ...(u || v) }; continue; }
        const du = u.data || '', dv = v.data || '';
        if (du !== dv) { out[k][id] = { ...(dv > du ? v : u) }; continue; }
        const r = { ...u, ...v };
        for (const c of ['g', 's', 'n', 'box', 'v']) if (c in u || c in v) r[c] = Math.max(u[c] || 0, v[c] || 0);
        if (u.due || v.due) r.due = (u.due || '') > (v.due || '') ? u.due : v.due;
        for (const c of ['fatto', 'visto', 'iniziato']) if (c in u || c in v) r[c] = !!(u[c] || v[c]);
        out[k][id] = r;
      }
    }
    const viste = new Set();
    for (const s of [...(a.simulazioni || []), ...(b.simulazioni || [])]) {
      const ch = [s.data, s.giuste, s.totale].join('|');
      if (!viste.has(ch)) { viste.add(ch); out.simulazioni.push(s); }
    }
    out.simulazioni.sort((p, q) => (p.data || '') < (q.data || '') ? -1 : 1);
    // attività: per ogni giorno e tipo il valore più alto (non si sommano: sarebbero contate due volte)
    out.attivita = {};
    for (const src of [a.attivita || {}, b.attivita || {}]) {
      for (const [d, v] of Object.entries(src)) {
        const t = out.attivita[d] || (out.attivita[d] = {});
        for (const [k, n] of Object.entries(v || {})) t[k] = Math.max(t[k] || 0, n || 0);
      }
    }
    return out;
  }

  /* ------------------------------------------------------------ colore d'accento */
  const COLORI = [
    ['#33ff99', 'Fosforo'], ['#00e5ff', 'Ciano'], ['#ffb000', 'Ambra'], ['#ff4fd8', 'Magenta'],
    ['#ff4d6d', 'Rosso'], ['#b388ff', 'Viola'], ['#4d9fff', 'Blu'], ['#e6e6e6', 'Bianco'],
  ];
  function rgbDa(hex) {
    const h = String(hex || '').replace('#', '');
    const v = h.length === 3 ? h.split('').map(c => c + c).join('') : h.padEnd(6, '0').slice(0, 6);
    return [0, 2, 4].map(i => parseInt(v.slice(i, i + 2), 16) || 0);
  }
  function hslDa([r, g, b]) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
    if (max === min) return [0, 0, l * 100];
    const d = max - min, s = l > .5 ? d / (2 - max - min) : d / (max + min);
    let h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [h * 60, s * 100, l * 100];
  }
  const hsl = (h, s, l) => `hsl(${h.toFixed(1)} ${s.toFixed(1)}% ${l.toFixed(1)}%)`;
  /* ---- contrasto WCAG 2.x: luminanza relativa e rapporto (4.5 = AA testo normale, 7 = AAA) */
  function rgbDaHsl(h, s, l) {
    s /= 100; l /= 100;
    const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
    return [0, 8, 4].map(n => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)))));
  }
  const esa = rgb => '#' + rgb.map(c => Math.max(0, Math.min(255, c)).toString(16).padStart(2, '0')).join('');
  function luminanza(rgb) {
    const [r, g, b] = rgb.map(c => { c /= 255; return c <= .03928 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); });
    return .2126 * r + .7152 * g + .0722 * b;
  }
  function contrasto(a, b) {
    const x = luminanza(typeof a === 'string' ? rgbDa(a) : a), y = luminanza(typeof b === 'string' ? rgbDa(b) : b);
    return (Math.max(x, y) + .05) / (Math.min(x, y) + .05);
  }
  /* stessa tinta, luminosità spostata (verso il nero se lo sfondo è chiaro, verso il bianco se è
     scuro) finché il contrasto con lo sfondo non arriva al minimo richiesto */
  function conContrasto(hex, sfondo, minimo = 4.5) {
    if (contrasto(hex, sfondo) >= minimo) return hex;
    const [h, s, l0] = hslDa(rgbDa(hex)), giu = luminanza(rgbDa(sfondo)) > .18;
    for (let l = l0; l >= 0 && l <= 100; l += giu ? -1 : 1) {
      const c = esa(rgbDaHsl(h, s, l));
      if (contrasto(c, sfondo) >= minimo) return c;
    }
    return giu ? '#000000' : '#ffffff';
  }
  /* il testo da mettere SOPRA un colore pieno (pulsanti): nero o bianco, quello che si legge meglio */
  const testoSu = hex => contrasto(hex, '#000000') >= contrasto(hex, '#ffffff') ? '#000000' : '#ffffff';
  /* superfici dei temi chiaro e scuro di stile.css (servono per calcolare il contrasto dell'accento) */
  const SUPERFICI = { chiaro: ['#ffffff', '#f2f2f5'], scuro: ['#17171a', '#0b0b0d'] };
  /* variabili CSS del tema «Terminale» costruite da un solo colore */
  function paletta(hex) {
    const rgb = rgbDa(hex), [h, s0] = hslDa(rgb), s = Math.min(100, s0), k = s / 100;
    const rgbs = rgb.join(', ');
    const chiaro = rgb.map(c => Math.round(c + (255 - c) * .42));
    return {
      '--fosforo': hex, '--fosforo-rgb': rgbs, '--fosforo-chiaro': `rgb(${chiaro.join(', ')})`,
      '--accento': hex, '--accento-2': `rgb(${chiaro.join(', ')})`, '--accento-tenue': `rgba(${rgbs}, .14)`,
      '--testo': hsl(h, 100 * k, 89),
      // secondario ≥ 7:1 (AAA) e terziario ≥ 4.5:1 (AA) sul fondo quasi nero del terminale
      '--testo-2': conContrasto(esa(rgbDaHsl(h, 39 * k, 55)), '#020403', 7),
      '--testo-3': conContrasto(esa(rgbDaHsl(h, 39 * k, 34)), '#020403', 4.6),
      '--superficie': hsl(h, 70 * k, 1.4), '--superficie-2': hsl(h, 70 * k, .8),
      '--linea': `rgba(${rgbs}, .16)`, '--linea-forte': `rgba(${rgbs}, .34)`,
      '--riempi': `rgba(${rgbs}, .045)`, '--riempi-2': `rgba(${rgbs}, .085)`,
      '--seg': `rgba(${rgbs}, .05)`, '--seg-attivo': `rgba(${rgbs}, .2)`, '--bordo-card': `rgba(${rgbs}, .2)`,
      '--riga-attiva': `rgba(${rgbs}, .06)`, '--selezione': `rgba(${rgbs}, .3)`,
      '--c-com': conContrasto(esa(rgbDaHsl(h, 41 * k, 40)), '#000000', 4.6), '--su-accento': testoSu(hex),
      '--bagliore': `0 0 8px rgba(${rgbs}, .45)`,
      '--ombra-alta': `0 0 0 1px rgba(${rgbs}, .3), 0 0 40px rgba(${rgbs}, .12)`,
    };
  }
  /* terminale = true: tutta la paletta; altrimenti solo l'accento (temi chiaro/scuro), corretto
     perché resti leggibile: un verde fosforo su bianco (1,3:1) diventa un verde scuro (≥ 4,5:1) */
  function applicaAccento(hex, terminale, radice = document.documentElement, scuro = false) {
    hex = /^#[0-9a-fA-F]{6}$/.test(hex || '') ? hex : COLORI[0][0];
    const p = paletta(hex);
    const tutte = [...Object.keys(paletta('#33ff99')), '--accento-testo', '--su-accento', '--accento-rgb'];
    for (const k of tutte) radice.style.removeProperty(k);
    if (terminale) for (const k of Object.keys(p)) radice.style.setProperty(k, p[k]);
    if (!terminale) {
      const [sup, fondo] = SUPERFICI[scuro ? 'scuro' : 'chiaro'];
      // accento come testo/icone: ≥ 4.5:1 su superficie E sfondo; come pulsante: testo nero o bianco
      const acc = conContrasto(conContrasto(hex, sup, 4.5), fondo, 4.5), rgb = rgbDa(acc).join(', ');
      const [h, s, l] = hslDa(rgbDa(acc));
      radice.style.setProperty('--accento', acc);
      radice.style.setProperty('--accento-2', esa(rgbDaHsl(h, s, Math.max(0, Math.min(100, l + (scuro ? 7 : -7))))));
      radice.style.setProperty('--accento-testo', acc);
      radice.style.setProperty('--accento-rgb', rgb);
      radice.style.setProperty('--accento-tenue', `rgba(${rgb}, ${scuro ? .2 : .12})`);
      radice.style.setProperty('--su-accento', testoSu(acc));
      // anche i pezzi «da terminale» (Bit, XP, livello) usano --fosforo: stesso colore leggibile
      radice.style.setProperty('--fosforo', acc);
      radice.style.setProperty('--fosforo-rgb', rgb);
      radice.style.setProperty('--fosforo-chiaro', esa(rgbDaHsl(h, s, Math.max(0, Math.min(100, l + (scuro ? 10 : -10))))));
    }
  }

  window.Gioco = {
    oggiISO, registra, calcola, missioni, esitoMissioni,
    sogliaLivello, livelloDa, unisci, pulisci, pulisciProfilo, COLORI, paletta, applicaAccento, XP_ES,
    contrasto, conContrasto, testoSu, boxDi,
    _util: { rgbDa, hslDa, hash, oggiISO },   // per bit.js
  };
})();
