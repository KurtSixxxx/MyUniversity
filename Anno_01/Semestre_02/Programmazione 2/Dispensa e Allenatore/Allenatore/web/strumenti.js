/* =====================================================================
   Allenatore Prog2 — strumenti didattici CONDIVISI (PC e telefono)
   Il telefono li incorpora con crea_mobile.py (segnaposto __STRUMENTI__).
   Ogni componente disegna dentro un elemento suo e gestisce da sé i propri clic:
   le due app gli passano solo dati e funzioni di salvataggio.
     Strumenti.sbarre(liv)            difficoltà a 3 sbarre (1 base, 2 intermedio, 3 esame)
     new Strumenti.SfidaDebug(...)    «Debug in 60 secondi»: tocca la riga sbagliata
     new Strumenti.Visualizzatore(el) Stack & Heap: liste, pile, code, BST passo per passo
     new Strumenti.Appunti(...)       appunti per modulo
     Strumenti.stampaRipasso(dati)    PDF/stampa «Ripasso pre-appello»
   ===================================================================== */
(() => {
  'use strict';
  const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const NOMI_LIV = { 1: 'Base', 2: 'Intermedio', 3: 'Da esame' };

  /* ---------------------------------------------------------------- difficoltà */
  function sbarre(liv, conNome = false) {
    liv = Math.max(1, Math.min(3, +liv || 2));
    return `<span class="sbarre l${liv}" title="Difficoltà: ${NOMI_LIV[liv]}" aria-label="Difficoltà ${NOMI_LIV[liv]}" role="img">`
      + '<i></i><i></i><i></i></span>' + (conNome ? `<span class="sbarre-nome">${NOMI_LIV[liv]}</span>` : '');
  }
  /* filtro: chip 1/2/3 (insieme dei livelli attivi); azione = nome del data-attributo da usare */
  function filtroLivelli(attivi, attributo) {
    return '<div class="filtro-liv" role="group" aria-label="Filtra per difficoltà">' + [1, 2, 3].map(l =>
      `<button class="chip-liv ${attivi.has(l) ? 'attivo' : ''}" ${attributo}="${l}" aria-pressed="${attivi.has(l)}">${sbarre(l)}<span>${NOMI_LIV[l]}</span></button>`).join('') + '</div>';
  }

  /* ================================================================ DEBUG IN 60 SECONDI */
  class SfidaDebug {
    /* opz: { el, sfide, stato: id -> voce progressi, registra(id, ok), colora(riga) -> html,
              durata (s, 60), suono(tipo), dopo() } */
    constructor(opz) {
      this.o = opz; this.durata = opz.durata || 60;
      this.livelli = new Set([1, 2, 3]);
      this.raff = window.Ripasso ? new Ripasso.Raffreddamento(4) : null;
      this.o.el.addEventListener('click', ev => this.clic(ev));
      this.prossima();
    }
    pool() { return this.o.sfide.filter(s => this.livelli.has(s.liv)); }
    prossima() {
      clearInterval(this.timer);
      const pool = this.pool();
      const prima = this.corrente?.id;
      this.corrente = !pool.length ? null : window.Ripasso
        ? Ripasso.scegli(pool, s => this.o.stato(s.id), 1, { raff: this.raff, escludi: s => s.id === prima && pool.length > 1 })[0]
        : pool[Math.floor(Math.random() * pool.length)];
      this.scelta = null; this.fine = null;
      this.inizio = Date.now();
      this.disegna();
      if (this.corrente) this.timer = setInterval(() => this.tic(), 250);
    }
    resto() { return Math.max(0, this.durata - (Date.now() - this.inizio) / 1000); }
    tic() {
      const r = this.resto(), el = this.o.el.querySelector('.dbg-tempo');
      if (el) {
        el.querySelector('b').textContent = Math.ceil(r);
        el.style.setProperty('--p', r / this.durata);
        el.classList.toggle('urgente', r < 10);
      }
      if (r <= 0) this.chiudi(null);
    }
    chiudi(riga) {
      if (this.fine) return;
      clearInterval(this.timer);
      const ok = riga !== null && this.corrente.righe.includes(riga);
      this.scelta = riga; this.fine = { ok, secondi: Math.round((Date.now() - this.inizio) / 1000), scaduto: riga === null };
      this.raff?.passo(); if (!ok) this.raff?.sbagliata(this.corrente.id);
      this.o.registra?.(this.corrente.id, ok, this.fine.secondi);
      this.o.suono?.(ok ? 'xp' : 'errore');
      this.disegna();
    }
    clic(ev) {
      const b = ev.target.closest('[data-dbg]');
      if (!b) return;
      const a = b.dataset.dbg;
      if (a === 'riga' && !this.fine) this.chiudi(+b.dataset.r);
      else if (a === 'avanti') this.prossima();
      else if (a === 'liv') {
        const l = +b.dataset.l;
        if (this.livelli.has(l) && this.livelli.size > 1) this.livelli.delete(l); else this.livelli.add(l);
        this.prossima();
      }
    }
    disegna() {
      const s = this.corrente, o = this.o;
      const fatti = o.sfide.filter(x => o.stato(x.id)?.ultima).length;
      const testa = `<div class="dbg-testa">${filtroLivelli(this.livelli, 'data-dbg="liv" data-l')}
        <span class="dbg-conta">${fatti}/${o.sfide.length} risolte</span></div>`;
      if (!s) { o.el.innerHTML = testa + '<p class="dbg-vuoto">Nessuna sfida con questi filtri.</p>'; return; }
      const colora = o.colora || esc;
      const righe = s.codice.split('\n').map((t, i) => {
        const n = i + 1;
        let c = '';
        if (this.fine) c = s.righe.includes(n) ? 'giusta' : n === this.scelta ? 'sbagliata' : '';
        return `<button class="dbg-riga ${c}" data-dbg="riga" data-r="${n}" ${this.fine ? 'tabindex="-1"' : ''}><span class="dbg-n">${n}</span><code>${colora(t) || ' '}</code></button>`;
      }).join('');
      const r = this.resto();
      o.el.innerHTML = testa + `<div class="dbg-scheda">
        <div class="dbg-titolo">${sbarre(s.liv)}<b>${esc(s.titolo)}</b><span class="spazio"></span>
          ${this.fine ? '' : `<span class="dbg-tempo" style="--p:${r / this.durata}"><b>${Math.ceil(r)}</b>s</span>`}</div>
        <p class="dbg-domanda">${s.domanda}</p>
        <div class="dbg-codice ${this.fine ? 'chiuso' : ''}" role="list">${righe}</div>
        ${this.fine ? `<div class="dbg-esito ${this.fine.ok ? 'ok' : 'no'}">
          <b>${this.fine.ok ? `Trovato in ${this.fine.secondi} s.` : this.fine.scaduto ? 'Tempo scaduto.' : 'Non è quella.'}</b>
          ${this.fine.ok ? '' : ` La riga sbagliata è la ${s.righe.join(' / ')}.`}
          <div class="dbg-spiega">${s.spiegazione}</div>
          <button class="dbg-avanti" data-dbg="avanti">Prossima sfida →</button></div>`
        : '<p class="dbg-aiuto">Tocca la riga che contiene l\'errore.</p>'}
      </div>`;
      o.dopo?.();
    }
    distruggi() { clearInterval(this.timer); }
  }

  /* ================================================================ VISUALIZZATORE STACK & HEAP
     Ogni operazione produce una sequenza di «fotografie» (passi): variabili sullo stack
     (con l'indirizzo che contengono), nodi sullo heap (indirizzo, valore, puntatori),
     la riga di codice eseguita e una nota. Si scorre avanti e indietro. */
  const CODICE = {
    lista: {
      testa: ['Nodo* nuovo = new Nodo{x, testa};', 'testa = nuovo;'],
      coda: ['Nodo* nuovo = new Nodo{x, nullptr};', 'Nodo* p = testa;', 'while (p->succ) p = p->succ;', 'p->succ = nuovo;'],
      togli: ['Nodo* prec = nullptr; Nodo* p = testa;', 'while (p && p->val != x) { prec = p; p = p->succ; }', 'if (prec) prec->succ = p->succ; else testa = p->succ;', 'delete p;'],
      inverti: ['Nodo* prec = nullptr; Nodo* p = testa;', 'Nodo* dopo = p->succ;', 'p->succ = prec;', 'prec = p; p = dopo;', 'testa = prec;'],
    },
    pila: { push: ['Nodo* nuovo = new Nodo{x, cima};', 'cima = nuovo;'], pop: ['Nodo* via = cima;', 'cima = cima->succ;', 'delete via;'] },
    coda: { enqueue: ['Nodo* nuovo = new Nodo{x, nullptr};', 'if (fondo) fondo->succ = nuovo; else testa = nuovo;', 'fondo = nuovo;'],
            dequeue: ['Nodo* via = testa;', 'testa = testa->succ;', 'if (!testa) fondo = nullptr;', 'delete via;'] },
    bst: { ins: ['if (!r) { r = new Nodo{x}; return; }', 'if (x < r->val) inserisci(r->sx, x);', 'else inserisci(r->dx, x);'],
           del: ['cerca il nodo con x', 'due figli: copia il minimo del sottoalbero destro', 'zero o un figlio: il figlio prende il posto', 'delete via;'] },
  };
  class Visualizzatore {
    constructor(el, opz = {}) {
      this.el = el; this.o = opz;
      this.tipo = 'lista'; this.indir = 0x1040;
      this.reset();
      el.addEventListener('click', ev => this.clic(ev));
      el.addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.target.matches('.viz-valore')) { ev.preventDefault(); this.esegui(this.el.querySelector('[data-viz=op]')?.dataset.op); } });
      this.disegna();
    }
    reset() {
      this.nodi = new Map(); this.indir = 0x1040;
      this.var = { lista: { testa: 0 }, pila: { cima: 0 }, coda: { testa: 0, fondo: 0 }, bst: { radice: 0 } }[this.tipo];
      this.passi = [this.foto('', 'Struttura vuota: i puntatori valgono nullptr.')]; this.i = 0;
    }
    nuovo(val) { const a = this.indir; this.indir += 0x40 + 0x10 * (val % 3); this.nodi.set(a, { val, succ: 0, sx: 0, dx: 0 }); return a; }
    foto(codice, nota, extra = {}) {
      return { codice, nota, var: { ...this.var, ...(extra.var || {}) },
        nodi: [...this.nodi].map(([a, n]) => ({ a, ...n })), nuovo: extra.nuovo || 0, via: extra.via || 0, evid: extra.evid || [] };
    }
    passo(codice, nota, extra) { this.passi.push(this.foto(codice, nota, extra)); }
    ordine() {   // ordine dei nodi lungo la catena (liste, pile, code)
      const start = this.var.testa ?? this.var.cima ?? 0, visti = [], set = new Set();
      for (let a = start; a && !set.has(a); a = this.nodi.get(a)?.succ) { visti.push(a); set.add(a); }
      for (const a of this.nodi.keys()) if (!set.has(a)) visti.push(a);
      return visti;
    }
    esegui(op) {
      const inp = this.el.querySelector('.viz-valore'), x = parseInt(inp?.value, 10);
      const serve = !['pop', 'dequeue', 'inverti'].includes(op);
      if (serve && Number.isNaN(x)) { inp?.focus(); return; }
      this.passi = [this.foto('', 'Prima dell\'operazione.')]; this.i = 0;
      const C = CODICE[this.tipo], v = this.var, N = this.nodi;
      const h = a => '0x' + a.toString(16);
      if (this.tipo === 'lista' && op === 'testa') {
        const n = this.nuovo(x); N.get(n).succ = v.testa;
        this.passo(C.testa[0], `new crea il nodo all'indirizzo ${h(n)} sullo heap; succ punta alla vecchia testa.`, { nuovo: n, var: { nuovo: n } });
        v.testa = n; this.passo(C.testa[1], 'testa ora contiene l\'indirizzo del nodo nuovo.', { nuovo: n, var: { nuovo: n } });
      } else if (this.tipo === 'lista' && op === 'coda') {
        const n = this.nuovo(x);
        this.passo(C.coda[0], `Nodo nuovo a ${h(n)}, con succ = nullptr.`, { nuovo: n, var: { nuovo: n } });
        if (!v.testa) { v.testa = n; this.passo('testa = nuovo;', 'Lista vuota: il nodo diventa la testa.', { nuovo: n }); }
        else {
          let p = v.testa; this.passo(C.coda[1], 'p parte dalla testa.', { var: { nuovo: n, p }, evid: [p], nuovo: n });
          while (N.get(p).succ) { p = N.get(p).succ; this.passo(C.coda[2], `p avanza a ${h(p)}: senza puntatore alla coda serve scorrere tutto (O(n)).`, { var: { nuovo: n, p }, evid: [p], nuovo: n }); }
          N.get(p).succ = n; this.passo(C.coda[3], 'L\'ultimo nodo ora punta al nuovo.', { var: { nuovo: n, p }, evid: [p], nuovo: n });
        }
      } else if (this.tipo === 'lista' && op === 'togli') {
        let prec = 0, p = v.testa;
        this.passo(C.togli[0], 'prec dietro, p davanti.', { var: { prec, p }, evid: [p] });
        while (p && N.get(p).val !== x) { prec = p; p = N.get(p).succ; this.passo(C.togli[1], p ? `p su ${h(p)} (valore ${N.get(p).val}).` : 'p è arrivato a nullptr.', { var: { prec, p }, evid: [p] }); }
        if (!p) this.passo('return;', `${x} non c'è: nulla da togliere.`, { var: { prec, p } });
        else {
          if (prec) N.get(prec).succ = N.get(p).succ; else v.testa = N.get(p).succ;
          this.passo(C.togli[2], prec ? 'Il precedente scavalca il nodo.' : 'Era la testa: testa scavalca il nodo.', { var: { prec, p }, via: p });
          N.delete(p); this.passo(C.togli[3], `Il blocco ${h(p)} torna libero. p ora è un puntatore pendente: non va più usato.`, { var: { prec, p } });
        }
      } else if (this.tipo === 'lista' && op === 'inverti') {
        let prec = 0, p = v.testa;
        this.passo(C.inverti[0], 'Tre puntatori: prec, p, dopo.', { var: { prec, p, dopo: 0 }, evid: [p] });
        while (p) {
          const dopo = N.get(p).succ; this.passo(C.inverti[1], 'Prima si salva il successivo…', { var: { prec, p, dopo }, evid: [p] });
          N.get(p).succ = prec; this.passo(C.inverti[2], '…poi si gira la freccia.', { var: { prec, p, dopo }, evid: [p] });
          prec = p; p = dopo; this.passo(C.inverti[3], 'Si avanza di un nodo.', { var: { prec, p, dopo }, evid: [p] });
        }
        v.testa = prec; this.passo(C.inverti[4], 'prec è la nuova testa. O(n) in tempo, O(1) in spazio.', { var: { prec, p: 0 } });
      } else if (this.tipo === 'pila' && op === 'push') {
        const n = this.nuovo(x); N.get(n).succ = v.cima;
        this.passo(C.push[0], 'Il nodo nuovo punta alla vecchia cima.', { nuovo: n, var: { nuovo: n } });
        v.cima = n; this.passo(C.push[1], 'La cima è il nodo nuovo: push in O(1).', { nuovo: n });
      } else if (this.tipo === 'pila' && op === 'pop') {
        if (!v.cima) this.passo('throw underflow_error(...)', 'Pila vuota: pop non si può fare.');
        else { const via = v.cima; this.passo(C.pop[0], 'Si salva la cima da cancellare.', { var: { via }, evid: [via] });
          v.cima = N.get(via).succ; this.passo(C.pop[1], `Restituirà ${N.get(via).val}; la cima scende.`, { var: { via }, via });
          N.delete(via); this.passo(C.pop[2], 'Nodo liberato.', { var: { via } }); }
      } else if (this.tipo === 'coda' && op === 'enqueue') {
        const n = this.nuovo(x);
        this.passo(C.enqueue[0], 'Nodo nuovo, succ = nullptr.', { nuovo: n, var: { nuovo: n } });
        if (v.fondo) N.get(v.fondo).succ = n; else v.testa = n;
        this.passo(C.enqueue[1], v.testa === n ? 'Coda vuota: il nodo è anche la testa.' : 'Il vecchio fondo punta al nuovo.', { nuovo: n, var: { nuovo: n } });
        v.fondo = n; this.passo(C.enqueue[2], 'fondo aggiornato: enqueue in O(1) grazie al puntatore al fondo.', { nuovo: n });
      } else if (this.tipo === 'coda' && op === 'dequeue') {
        if (!v.testa) this.passo('throw underflow_error(...)', 'Coda vuota.');
        else { const via = v.testa; this.passo(C.dequeue[0], 'Si salva la testa.', { var: { via }, evid: [via] });
          v.testa = N.get(via).succ; this.passo(C.dequeue[1], `Esce ${N.get(via).val} (FIFO).`, { var: { via }, via });
          if (!v.testa) { v.fondo = 0; this.passo(C.dequeue[2], 'Coda vuota: anche fondo torna nullptr (sennò resterebbe pendente).', { var: { via }, via }); }
          N.delete(via); this.passo(C.dequeue[3], 'Nodo liberato.', { var: { via } }); }
      } else if (this.tipo === 'bst' && op === 'ins') {
        let r = v.radice, padre = 0, lato = '';
        while (r) {
          this.passo(x < N.get(r).val ? C.ins[1] : C.ins[2], x === N.get(r).val ? `${x} c'è già.` : `${x} ${x < N.get(r).val ? '<' : '≥'} ${N.get(r).val}: si scende a ${x < N.get(r).val ? 'sinistra' : 'destra'}.`, { var: { r }, evid: [r] });
          if (x === N.get(r).val) { this.passo('return; // duplicato', 'I duplicati si ignorano.', { evid: [r] }); r = -1; break; }
          padre = r; lato = x < N.get(r).val ? 'sx' : 'dx'; r = N.get(r)[lato];
        }
        if (r !== -1) {
          const n = this.nuovo(x);
          if (padre) N.get(padre)[lato] = n; else v.radice = n;
          this.passo(C.ins[0], `r era nullptr: si crea il nodo e, grazie a Nodo*&, si aggiorna ${padre ? 'il puntatore ' + lato + ' del padre' : 'la radice'}.`, { nuovo: n });
        }
      } else if (this.tipo === 'bst' && op === 'del') {
        let r = v.radice, padre = 0, lato = '';
        while (r && N.get(r).val !== x) { this.passo(C.del[0], `${x} ${x < N.get(r).val ? '<' : '>'} ${N.get(r).val}`, { evid: [r] }); padre = r; lato = x < N.get(r).val ? 'sx' : 'dx'; r = N.get(r)[lato]; }
        if (!r) this.passo('return false;', `${x} non c'è.`);
        else {
          const n = N.get(r);
          if (n.sx && n.dx) {
            let pm = r, m = n.dx; this.passo(C.del[1], 'Due figli: si cerca il minimo del sottoalbero destro.', { evid: [r, m] });
            while (N.get(m).sx) { pm = m; m = N.get(m).sx; this.passo(C.del[1], 'Sempre a sinistra.', { evid: [r, m] }); }
            n.val = N.get(m).val; this.passo(C.del[1], `Il valore ${n.val} sale al posto di ${x}; ora si cancella il minimo.`, { evid: [r], via: m });
            if (pm === r) N.get(pm).dx = N.get(m).dx; else N.get(pm).sx = N.get(m).dx;
            N.delete(m); this.passo(C.del[3], 'Il minimo aveva al più un figlio destro: si stacca facilmente.', { evid: [r] });
          } else {
            const figlio = n.sx || n.dx;
            if (padre) N.get(padre)[lato] = figlio; else v.radice = figlio;
            this.passo(C.del[2], figlio ? 'Un figlio: prende il posto del nodo.' : 'Foglia: il puntatore del padre diventa nullptr.', { via: r });
            N.delete(r); this.passo(C.del[3], 'Nodo liberato.');
          }
        }
      }
      this.i = Math.min(1, this.passi.length - 1);
      this.disegna();
    }
    clic(ev) {
      const b = ev.target.closest('[data-viz]'); if (!b) return;
      const a = b.dataset.viz;
      if (a === 'tipo') { this.tipo = b.dataset.t; this.reset(); this.disegna(); }
      else if (a === 'op') this.esegui(b.dataset.op);
      else if (a === 'prima') { this.i = Math.max(0, this.i - 1); this.disegna(); }
      else if (a === 'dopo') { this.i = Math.min(this.passi.length - 1, this.i + 1); this.disegna(); }
      else if (a === 'fine') { this.i = this.passi.length - 1; this.disegna(); }
      else if (a === 'svuota') { this.reset(); this.disegna(); }
      else if (a === 'casuale') {
        const vals = this.tipo === 'bst' ? [50, 30, 70, 20, 40, 60] : [3, 8, 1];
        for (const x of vals) { this.el.querySelector('.viz-valore').value = x; this.esegui({ lista: 'coda', pila: 'push', coda: 'enqueue', bst: 'ins' }[this.tipo]); }
        this.i = this.passi.length - 1; this.disegna();
      }
    }
    svg(f) {
      const h = a => a ? '0x' + a.toString(16) : 'nullptr';
      const W = 640, nodi = new Map(f.nodi.map(n => [n.a, n]));
      const pos = new Map();
      if (this.tipo === 'bst') {
        const rad = f.var.radice;
        const posa = (a, x, y, dx) => { if (!a || !nodi.has(a) || pos.has(a)) return; pos.set(a, [x, y]); posa(nodi.get(a).sx, x - dx, y + 72, dx / 2); posa(nodi.get(a).dx, x + dx, y + 72, dx / 2); };
        posa(rad, 400, 40, 120);
        let k = 0; for (const n of f.nodi) if (!pos.has(n.a)) pos.set(n.a, [200 + 90 * k++, 330]);
      } else {
        const ord = this.ordine.call({ var: f.var, nodi: new Map(f.nodi.map(n => [n.a, n])) });
        ord.forEach((a, k) => pos.set(a, [210 + (k % 4) * 108, 60 + Math.floor(k / 4) * 92]));
      }
      const H = Math.max(260, ...[...pos.values()].map(p => p[1] + 70));
      const larg = this.tipo === 'bst' ? 74 : 88;
      let s = `<svg class="viz-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Stack a sinistra, heap a destra">
        <defs><marker id="viz-fr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="viz-punta"/></marker></defs>
        <rect x="6" y="6" width="150" height="${H - 12}" rx="8" class="viz-zona"/><text x="16" y="26" class="viz-etich">STACK</text>
        <rect x="170" y="6" width="${W - 176}" height="${H - 12}" rx="8" class="viz-zona"/><text x="180" y="26" class="viz-etich">HEAP</text>`;
      const vars = Object.entries(f.var);
      const posVar = new Map();
      vars.forEach(([nome, val], k) => {
        const y = 44 + k * 46; posVar.set(nome, y);
        s += `<text x="16" y="${y + 14}" class="viz-nome">${esc(nome)}</text><rect x="16" y="${y + 18}" width="128" height="22" rx="4" class="viz-cella"/>
          <text x="22" y="${y + 33}" class="viz-val">${h(val)}</text>`;
      });
      for (const n of f.nodi) {
        const [x, y] = pos.get(n.a), cls = n.a === f.via ? 'via' : n.a === f.nuovo ? 'nuovo' : f.evid.includes(n.a) ? 'evid' : '';
        s += `<g class="viz-nodo ${cls}"><text x="${x}" y="${y - 6}" class="viz-indir">${h(n.a)}</text>
          <rect x="${x}" y="${y}" width="${larg}" height="40" rx="5"/>
          <text x="${x + 8}" y="${y + 17}" class="viz-v">${n.val}</text>
          <text x="${x + 8}" y="${y + 33}" class="viz-p">${this.tipo === 'bst' ? `${n.sx ? '↙' : '·'} ${n.dx ? '↘' : '·'}` : 'succ ' + (n.succ ? '→' : '∅')}</text></g>`;
      }
      const freccia = (x1, y1, x2, y2, cls = '') => `<path d="M${x1} ${y1} C ${(x1 + x2) / 2} ${y1}, ${(x1 + x2) / 2} ${y2}, ${x2} ${y2}" class="viz-freccia ${cls}" marker-end="url(#viz-fr)"/>`;
      for (const n of f.nodi) {
        const [x, y] = pos.get(n.a);
        if (this.tipo === 'bst') {
          for (const lato of ['sx', 'dx']) if (n[lato] && pos.has(n[lato])) { const [x2, y2] = pos.get(n[lato]); s += `<line x1="${x + (lato === 'sx' ? 14 : larg - 14)}" y1="${y + 40}" x2="${x2 + larg / 2}" y2="${y2}" class="viz-freccia" marker-end="url(#viz-fr)"/>`; }
        } else if (n.succ && pos.has(n.succ)) {
          const [x2, y2] = pos.get(n.succ);
          s += y2 === y && x2 > x ? `<line x1="${x + larg}" y1="${y + 20}" x2="${x2}" y2="${y2 + 20}" class="viz-freccia" marker-end="url(#viz-fr)"/>` : freccia(x + larg, y + 20, x2, y2 + 20);
        }
      }
      for (const [nome, val] of vars) if (val && pos.has(val)) { const [x2, y2] = pos.get(val); s += freccia(144, posVar.get(nome) + 29, x2, y2 + 20, 'stack'); }
      return s + '</svg>';
    }
    disegna() {
      const f = this.passi[this.i], ops = { lista: [['testa', 'Inserisci in testa'], ['coda', 'Inserisci in coda'], ['togli', 'Togli x'], ['inverti', 'Inverti']],
        pila: [['push', 'push(x)'], ['pop', 'pop()']], coda: [['enqueue', 'enqueue(x)'], ['dequeue', 'dequeue()']], bst: [['ins', 'Inserisci x'], ['del', 'Cancella x']] }[this.tipo];
      this.el.innerHTML = `<div class="viz">
        <div class="viz-tipi">${[['lista', 'Lista'], ['pila', 'Pila'], ['coda', 'Coda'], ['bst', 'BST']].map(([k, t]) => `<button data-viz="tipo" data-t="${k}" class="${k === this.tipo ? 'attivo' : ''}">${t}</button>`).join('')}</div>
        <div class="viz-comandi"><input class="viz-valore" type="number" inputmode="numeric" placeholder="x" value="${Math.floor(Math.random() * 90) + 10}" aria-label="Valore">
          ${ops.map(([k, t]) => `<button data-viz="op" data-op="${k}">${t}</button>`).join('')}
          <button data-viz="casuale" title="Riempi con qualche valore">Riempi</button><button data-viz="svuota">Svuota</button></div>
        <div class="viz-tela">${this.svg(f)}</div>
        <div class="viz-passo"><code>${esc(f.codice || ' ')}</code><p>${esc(f.nota)}</p>
          <div class="viz-nav"><button data-viz="prima" ${this.i ? '' : 'disabled'}>← Passo</button><span>${this.i + 1} / ${this.passi.length}</span>
          <button data-viz="dopo" ${this.i < this.passi.length - 1 ? '' : 'disabled'}>Passo →</button><button data-viz="fine" ${this.i < this.passi.length - 1 ? '' : 'disabled'}>Fine</button></div></div>
      </div>`;
    }
  }

  /* ================================================================ APPUNTI PER MODULO */
  class Appunti {
    /* opz: { el, moduli: [[n, titolo]], leggi: () => {n: testo}, salva: obj => void, modulo } */
    constructor(opz) {
      this.o = opz; this.m = String(opz.modulo || opz.moduli[0][0]);
      this.disegna();
    }
    disegna() {
      const tutti = this.o.leggi() || {}, o = this.o;
      o.el.innerHTML = `<div class="appunti">
        <select class="appunti-modulo" aria-label="Modulo">${o.moduli.map(([n, t]) => `<option value="${n}" ${String(n) === this.m ? 'selected' : ''}>${esc(n === 0 ? t : 'M' + n + ' · ' + t)}${(tutti[n] || '').trim() ? ' ●' : ''}</option>`).join('')}</select>
        <textarea class="appunti-testo" spellcheck="true" placeholder="I tuoi appunti su questo modulo: dubbi da chiedere, trucchi, errori che fai sempre. Si salvano da soli e finiscono nel PDF di ripasso.">${esc(tutti[this.m] || '')}</textarea>
        <div class="appunti-stato" aria-live="polite"></div></div>`;
      const ta = o.el.querySelector('textarea'), st = o.el.querySelector('.appunti-stato');
      o.el.querySelector('select').onchange = ev => { this.m = ev.target.value; this.disegna(); };
      ta.oninput = () => {
        clearTimeout(this.t); st.textContent = '…';
        this.t = setTimeout(() => { const a = { ...(o.leggi() || {}) }; a[this.m] = ta.value.slice(0, 20000); o.salva(a); st.textContent = 'Salvato'; }, 500);
      };
    }
  }

  /* ================================================================ RIPASSO PRE-APPELLO (stampa / PDF)
     dati: { cat, prog, appunti, nome, data_esame, moduloTitolo(n) } — si apre la finestra di
     stampa del sistema: da lì «Salva come PDF» (Windows: Microsoft Print to PDF). */
  function htmlRipasso(d) {
    const { cat, prog } = d, pq = prog.quiz || {}, po = prog.orale || {}, pd = prog.debug || {};
    const testo = h => String(h || '').replace(/<pre[\s\S]*?<\/pre>/g, ' [codice] ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const sbagliate = cat.quiz.filter(q => pq[q.id] && (pq[q.id].s || 0) > 0)
      .sort((a, b) => ((pq[b.id].ultima === false) - (pq[a.id].ultima === false)) || (pq[b.id].s - pq[a.id].s)).slice(0, 40);
    const orale = cat.orale.filter(o => !po[o.id] || (window.Ripasso ? Ripasso.box(po[o.id], 'orale') : 1) <= 2).slice(0, 25);
    const bug = (cat.debug || []).filter(b => pd[b.id] && pd[b.id].ultima === false);
    const app = Object.entries(d.appunti || {}).filter(([, t]) => (t || '').trim());
    const giorni = d.data_esame ? Math.ceil((new Date(d.data_esame + 'T00:00:00') - new Date()) / 864e5) : null;
    return `<!doctype html><html lang="it"><head><meta charset="utf-8"><title>Ripasso pre-appello</title><style>
      body{font:11pt/1.45 Georgia,"Times New Roman",serif;color:#111;margin:18mm 16mm} h1{font-size:20pt;margin:0} h2{font-size:13.5pt;border-bottom:1.5px solid #111;padding-bottom:2px;margin:22px 0 8px;page-break-after:avoid}
      .sotto{color:#444;margin:4px 0 14px} .voce{margin:0 0 10px;page-break-inside:avoid} .voce b{display:block} .giusta{color:#0b5d2a} .nota{color:#333;font-size:10pt}
      .liv{font:9pt sans-serif;color:#555;border:1px solid #999;border-radius:3px;padding:0 4px;margin-right:6px} pre{white-space:pre-wrap;font:9pt Consolas,monospace;background:#f3f3f3;padding:6px;border-radius:4px}
      .kit li{margin:2px 0} @page{margin:14mm}</style></head><body>
      <h1>Ripasso pre-appello</h1><div class="sotto">${esc(d.nome || '')}${d.nome ? ' · ' : ''}Programmazione 2${giorni !== null ? ` · ${giorni > 0 ? giorni + ' giorni all\'esame' : giorni === 0 ? 'l\'esame è oggi' : ''}` : ''} · generato il ${new Date().toLocaleDateString('it-IT')}</div>
      <h2>Le domande del quiz che hai sbagliato (${sbagliate.length})</h2>${sbagliate.map(q => `<div class="voce"><b><span class="liv">${NOMI_LIV[q.liv] || ''}</span>${esc(testo(q.domanda))}</b>
        <span class="giusta">Risposta giusta: ${esc(testo(q.opzioni[q.giusta]))}</span> <span class="nota">(sbagliata ${pq[q.id].s} ${pq[q.id].s === 1 ? 'volta' : 'volte'})</span>
        ${q.commento ? `<div class="nota">${esc(testo(q.commento))}</div>` : ''}</div>`).join('') || '<p>Nessuna: ottimo.</p>'}
      <h2>Domande d'orale da sistemare (${orale.length})</h2>${orale.map(o => `<div class="voce"><b><span class="liv">${NOMI_LIV[o.liv] || ''}</span>${esc(testo(o.domanda))}</b><div class="nota">${esc(testo(o.risposta)).slice(0, 700)}</div></div>`).join('')}
      ${bug.length ? `<h2>Errori di codice che non hai riconosciuto (${bug.length})</h2>${bug.map(b => `<div class="voce"><b>${esc(b.titolo)} — riga ${b.righe.join('/')}</b><div class="nota">${esc(testo(b.spiegazione))}</div></div>`).join('')}` : ''}
      ${app.length ? `<h2>I tuoi appunti</h2>${app.map(([m, t]) => `<div class="voce"><b>${esc(+m === 0 ? 'Generale' : 'Modulo ' + m + ' · ' + (d.moduloTitolo?.(m) || ''))}</b><pre>${esc(t)}</pre></div>`).join('')}` : ''}
      <h2>Il kit da sapere a memoria</h2><ul class="kit"><li>Regola dei Tre: costruttore di copia, operator= (con <code>if (this != &amp;a)</code>), distruttore.</li>
      <li><code>new[]</code> ↔ <code>delete[]</code>; dopo <code>delete</code> non si usa più il puntatore.</li><li>Funzioni che cambiano la testa o la radice: <code>Nodo*&amp;</code>.</li>
      <li>Distruttore virtuale in ogni base polimorfica; classe astratta = almeno un metodo virtuale puro.</li><li>BST: cancellazione con due figli → minimo del sottoalbero destro. Visita in-order = ordine crescente.</li>
      <li>BFS con coda (distanze in archi), DFS ricorsiva o con pila; marca i vertici visitati.</li><li>Complessità: merge sort O(n log n) sempre, quick sort O(n²) nel caso peggiore, ricerca binaria O(log n).</li></ul>
      </body></html>`;
  }
  function stampaRipasso(dati) {
    const html = htmlRipasso(dati);
    const f = document.createElement('iframe');
    f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
    document.body.appendChild(f);
    f.contentDocument.open(); f.contentDocument.write(html); f.contentDocument.close();
    setTimeout(() => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { /* ignorato */ } setTimeout(() => f.remove(), 60000); }, 300);
    return html;
  }

  window.Strumenti = { sbarre, filtroLivelli, NOMI_LIV, SfidaDebug, Visualizzatore, Appunti, htmlRipasso, stampaRipasso };
})();
