/* =====================================================================
   Allenatore Prog2 — funzioni di studio (v3.7)
     Studio.pezzi(cat)          funzioni brevi (4-13 righe) prese dalle soluzioni della dispensa
     new Studio.Parsons(o)      «Ordina le righe»: rimetti in ordine una funzione mescolata
     new Studio.Cloze(o)        «Completa il codice»: scrivi le parole chiave mancanti
     new Studio.Pomodoro(o)     25 minuti di studio + 5 di pausa con 3 domande di ripasso
     Studio.puntiDeboli(cat, prog)  padronanza per modulo (quiz, orale, esercizi) e piano
   Parsons e cloze usano il ripasso a intervalli (Ripasso.aggiorna/scegli) come quiz e debug.
   ===================================================================== */
(function () {
  'use strict';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const mescola = (a, seme = Math.random) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(seme() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* ------------------------------------------------------------ pezzi di codice */
  // toglie il commento di fine riga (non quello dentro una stringa)
  function senzaCommento(r) {
    let str = false, chr = false;
    for (let i = 0; i < r.length - 1; i++) {
      const c = r[i];
      if (c === '\\') { i++; continue; }
      if (c === '"' && !chr) str = !str; else if (c === "'" && !str) chr = !chr;
      else if (!str && !chr && c === '/' && r[i + 1] === '/') return r.slice(0, i).replace(/\s+$/, '');
    }
    return r.replace(/\s+$/, '');
  }
  let CACHE = null;
  function pezzi(cat) {
    if (CACHE && CACHE.cat === cat) return CACHE.lista;
    const lista = [];
    for (const e of cat?.esercizi || []) {
      const f = (e.soluzione?.files || [])[0]; if (!f || !e.modulo) continue;
      const righe = String(f.contenuto || '').replace(/\r/g, '').split('\n');
      let k = 0;
      for (let i = 0; i < righe.length; i++) {
        const r = senzaCommento(righe[i]);
        // inizio di funzione: a colonna 0, con parentesi, che apre la graffa sulla stessa riga
        if (!/^[A-Za-z_]/.test(r) || !r.includes('(') || !r.endsWith('{') || /^(class|struct|using|namespace|enum|union)\b/.test(r)) continue;
        let j = i + 1; while (j < righe.length && !/^}\s*;?\s*$/.test(righe[j].replace(/\s*\/\/.*$/, ''))) j++;
        if (j >= righe.length) break;
        const prima = i > 0 && /^template\s*</.test(righe[i - 1]) ? [senzaCommento(righe[i - 1])] : [];
        const corpo = righe.slice(i, j + 1).map(senzaCommento).filter(x => x.trim() && !/^\s*\/\//.test(x));
        const tutte = prima.concat(corpo).map(x => x.replace(/\t/g, '    '));
        const nome = (r.match(/([A-Za-z_~][\w:~]*(?:operator\s*\S+?)?)\s*\(/) || [])[1] || 'funzione';
        if (tutte.length >= 5 && tutte.length <= 14 && new Set(tutte.map(x => x.trim())).size >= 4 && !/^int main\b/.test(r))
          lista.push({ id: `${e.id}-f${++k}`, modulo: e.modulo, esercizio: e.id, titolo: e.titolo, nome, righe: tutte });
        else k++;
        i = j;
      }
    }
    CACHE = { cat, lista };
    return lista;
  }

  /* parole da far completare: prima quelle che all'esame contano di più */
  const PAROLE = ['new', 'delete', 'nullptr', '->', 'virtual', 'const', 'template', 'typename', 'this', 'return', 'override', 'friend',
    'operator', 'static', 'throw', 'catch', 'try', 'private', 'public', 'protected', 'NULL',
    // i campi delle strutture dati della dispensa: dove punta cosa
    'succ', 'prec', 'valore', 'testa', 'coda', 'radice', 'sx', 'dx', 'cima', 'padre'];
  const BANALI = ['while', 'for', 'if', 'else', 'void', 'bool', 'int', 'double', 'char'];
  const RICORSIVA = 1.5;   // la chiamata ricorsiva vale quasi quanto new/delete
  function buchi(p, max = 4) {
    const cand = [], semplice = p.nome.split('::').pop();
    p.righe.forEach((r, i) => {
      if (i === 0 || /^template\s*</.test(r)) return;   // la firma resta intera: è l'indizio
      const pulita = r.replace(/"(\\.|[^"\\])*"|'(\\.|[^'\\])*'/g, m => ' '.repeat(m.length));   // niente dentro le stringhe
      const re = /->|\b[A-Za-z_]\w*\b/g; let m;
      while ((m = re.exec(pulita))) {
        const w = m[0];
        let pr = PAROLE.indexOf(w);
        if (w === semplice && /^\s*\(/.test(pulita.slice(m.index + w.length))) pr = RICORSIVA;
        else if (pr < 0 && BANALI.includes(w)) pr = 100 + BANALI.indexOf(w);
        if (pr >= 0) cand.push({ riga: i, col: m.index, parola: w, pr });
      }
    });
    // un buco per riga, i più importanti prima; a parità, scelta fissa per pezzo (così il ripasso è sullo stesso esercizio)
    const seme = hash(p.id);
    cand.sort((a, b) => a.pr - b.pr || ((hash(seme + ':' + a.riga + ':' + a.col) % 97) - (hash(seme + ':' + b.riga + ':' + b.col) % 97)));
    const scelte = [], righeUsate = new Set();
    for (const c of cand) { if (scelte.length >= max) break; if (righeUsate.has(c.riga)) continue; righeUsate.add(c.riga); scelte.push(c); }
    // servono almeno due parole «vere»: un esercizio fatto solo di int e while non insegna nulla
    if (scelte.filter(c => c.pr < 100).length < 2) return [];
    return scelte.sort((a, b) => a.riga - b.riga || a.col - b.col);
  }

  function scegliPezzo(lista, stato, ultimo) {
    const pool = lista.length > 1 ? lista.filter(p => p.id !== ultimo) : lista;
    return Ripasso.scegli(pool, p => stato(p.id), 1, { tipo: 'quiz' })[0];
  }
  function intestazione(p, tipo, conta) {
    return `<div class="st-testa"><div><div class="sopratitolo">M${p.modulo} · ${esc(p.titolo)}</div>
      <h2>${tipo === 'parsons' ? 'Rimetti in ordine' : 'Completa'} <code>${esc(p.nome)}</code></h2></div>
      <div class="st-conta">${conta}</div></div>`;
  }

  /* ------------------------------------------------------------ «Ordina le righe» */
  class Parsons {
    constructor(o) { this.o = o; this.lista = pezzi(o.cat).filter(p => !o.moduli || o.moduli.has(p.modulo)); this.fatti = 0; this.giusti = 0; this.nuovo(); }
    nuovo() {
      const p = this.p = scegliPezzo(this.lista, this.o.stato, this.p?.id);
      if (!p) { this.o.el.innerHTML = '<p class="secondario">Nessuna funzione adatta per i moduli scelti.</p>'; return; }
      this.tentativi = 0; this.risolto = false;
      // la firma resta in cima (indizio); il resto si mescola finché non è diverso dall'originale
      this.fisse = /^template\s*</.test(p.righe[0]) ? 2 : 1;   // con template restano fisse due righe
      const resto = p.righe.slice(this.fisse).map((t, k) => ({ t, k }));
      let ord; do ord = mescola(resto); while (ord.every((x, i) => x.t === resto[i].t) && resto.length > 1);
      this.ordine = ord;
      this.disegna();
    }
    disegna(segni) {
      const p = this.p, el = this.o.el;
      el.innerHTML = `<div class="studio-carta parsons">${intestazione(p, 'parsons', `${this.giusti}/${this.fatti} al primo colpo`)}
        <p class="secondario st-aiuto">Trascina le righe (o selezionale e usa <kbd>Alt</kbd> <kbd>↑</kbd> <kbd>↓</kbd>) finché la funzione non torna corretta. La firma è fissa.</p>
        <div class="parsons-codice">${p.righe.slice(0, this.fisse).map((r, i) => `<div class="parsons-riga fissa"><span class="pr-num">${i + 1}</span><code>${this.o.colora(r)}</code></div>`).join('')}
        <div class="parsons-lista">${this.ordine.map((x, i) => `<div class="parsons-riga ${segni ? (segni[i] ? 'ok' : 'no') : ''}" tabindex="0" data-i="${i}">
          <span class="pr-num">${i + 1 + this.fisse}</span><span class="pr-presa" aria-hidden="true">⋮⋮</span><code>${this.o.colora(x.t) || '&nbsp;'}</code></div>`).join('')}</div></div>
        <div class="st-esito" aria-live="polite"></div>
        <div class="azioni">${this.risolto ? `<button class="btn primario" data-st="avanti">Prossima funzione</button>`
          : `<button class="btn primario" data-st="verifica">Verifica</button>${this.tentativi ? '<button class="btn secondario" data-st="mostra">Mostra la soluzione</button>' : ''}
             <button class="btn secondario" data-st="salta">Salta</button>`}</div></div>`;
      el.querySelector('[data-st="verifica"]')?.addEventListener('click', () => this.verifica());
      el.querySelector('[data-st="mostra"]')?.addEventListener('click', () => this.mostra());
      el.querySelector('[data-st="salta"]')?.addEventListener('click', () => this.nuovo());
      el.querySelector('[data-st="avanti"]')?.addEventListener('click', () => this.nuovo());
      if (!this.risolto) this.trascina(el.querySelector('.parsons-lista'));
    }
    trascina(box) {
      // Durante il trascinamento il DOM NON cambia: la riga presa segue il puntatore (transform) e le altre
      // scivolano per farle posto. L'ordine vero si aggiorna solo al rilascio, poi un FLIP rende il passaggio fluido.
      const righe = () => [...box.children];
      const sposta = (da, a) => { if (a < 0 || a >= this.ordine.length || da === a) return; const [x] = this.ordine.splice(da, 1); this.ordine.splice(a, 0, x); };
      const ridisegna = (prima, fuoco) => {
        const per = new Map(righe().map(r => [r.dataset.k, r]));
        this.ordine.forEach((x, i) => { const r = per.get(String(x.k)); r.dataset.i = i; r.querySelector('.pr-num').textContent = i + 1 + this.fisse; box.appendChild(r); });
        for (const r of righe()) {   // FLIP: ogni riga parte da dove si vedeva e arriva al suo posto
          const y0 = prima?.get(r.dataset.k); if (y0 == null) continue;
          const dy = y0 - r.getBoundingClientRect().top;
          if (Math.abs(dy) > .5) r.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 170, easing: 'ease-out' });
        }
        if (fuoco != null) box.children[fuoco]?.focus({ preventScroll: true });
      };
      const posizioni = () => new Map(righe().map(r => [r.dataset.k, r.getBoundingClientRect().top]));
      righe().forEach((r, i) => { r.dataset.k = this.ordine[i].k; });

      box.addEventListener('keydown', ev => {
        const r = ev.target.closest('.parsons-riga'); if (!r || !ev.altKey || !['ArrowUp', 'ArrowDown'].includes(ev.key)) return;
        ev.preventDefault(); const i = +r.dataset.i, a = i + (ev.key === 'ArrowUp' ? -1 : 1);
        if (a < 0 || a >= this.ordine.length) return;
        const prima = posizioni(); sposta(i, a); this.o.suono?.('clic'); ridisegna(prima, a);
      });

      box.addEventListener('pointerdown', ev => {
        const r = ev.target.closest('.parsons-riga'); if (!r || ev.button || this.trascinando) return;
        ev.preventDefault();
        r.focus({ preventScroll: true });
        const tutte = righe(), i0 = tutte.indexOf(r), rects = tutte.map(x => x.getBoundingClientRect());
        const passo = tutte.length > 1 ? rects[1].top - rects[0].top : rects[0].height;
        const yMin = rects[0].top - rects[i0].top, yMax = rects[tutte.length - 1].top - rects[i0].top;
        const y0 = ev.clientY;
        let dest = i0, mosso = false;
        this.trascinando = true;
        try { box.setPointerCapture(ev.pointerId); } catch (_) {}
        const muovi = e => {
          const dy = e.clientY - y0;
          if (!mosso) { if (Math.abs(dy) < 4) return; mosso = true; box.classList.add('trascina'); r.classList.add('presa'); }
          const d = Math.max(yMin - passo * .4, Math.min(yMax + passo * .4, dy));   // non esce dalla lista
          r.style.transform = `translateY(${d}px)`;
          const nuovo = Math.max(0, Math.min(tutte.length - 1, i0 + Math.round(d / passo)));
          if (nuovo === dest) return;
          dest = nuovo; this.o.suono?.('clic');
          tutte.forEach((x, k) => {
            if (x === r) return;
            const s = i0 < dest && k > i0 && k <= dest ? -passo : i0 > dest && k < i0 && k >= dest ? passo : 0;
            x.style.transform = s ? `translateY(${s}px)` : '';
          });
        };
        const su = () => {
          box.removeEventListener('pointermove', muovi); box.removeEventListener('pointerup', su); box.removeEventListener('pointercancel', su);
          this.trascinando = false;
          const prima = posizioni();   // dove si vedono ora (spostamenti compresi)
          box.classList.remove('trascina'); r.classList.remove('presa');
          tutte.forEach(x => { x.style.transform = ''; });
          if (mosso && dest !== i0) sposta(i0, dest);
          ridisegna(prima, mosso ? dest : null);
        };
        box.addEventListener('pointermove', muovi); box.addEventListener('pointerup', su); box.addEventListener('pointercancel', su);
      });
    }
    verifica() {
      const giusto = this.p.righe.slice(this.fisse);
      const segni = this.ordine.map((x, i) => x.t.trim() === giusto[i].trim());
      const ok = segni.every(Boolean);
      this.tentativi++;
      if (ok) {
        this.risolto = true; this.fatti++; if (this.tentativi === 1) { this.giusti++; this.o.registra(this.p.id, true); }
        this.o.suono?.('giusta');
      } else this.o.suono?.('sbagliata');
      this.disegna(segni);
      const n = segni.filter(Boolean).length;
      this.o.el.querySelector('.st-esito').innerHTML = ok
        ? `<div class="riscontro ok"><b>Funzione ricostruita${this.tentativi === 1 ? ' al primo colpo' : ''}.</b> Rileggila una volta dall'alto: è così che si fissa la struttura.</div>`
        : `<div class="riscontro no"><b>${n} righe su ${segni.length} al posto giusto.</b> Quelle rosse sono fuori posto: chiediti cosa deve esistere prima di poter essere usato.</div>`;
      if (!ok && this.tentativi === 1) this.o.registra(this.p.id, false);   // conta solo il primo tentativo (come nel quiz)
    }
    mostra() {
      const giusto = this.p.righe.slice(this.fisse).map((t, k) => ({ t, k }));
      this.ordine = giusto; this.risolto = true; this.fatti++;
      this.disegna(giusto.map(() => true));
      this.o.el.querySelector('.st-esito').innerHTML = '<div class="riscontro no"><b>Ecco l\'ordine giusto.</b> Tornerà nel ripasso fra poco.</div>';
    }
    distruggi() { this.o.el.innerHTML = ''; }
  }

  /* ------------------------------------------------------------ «Completa il codice» */
  class Cloze {
    constructor(o) { this.o = o; this.lista = pezzi(o.cat).filter(p => buchi(p).length >= 2 && (!o.moduli || o.moduli.has(p.modulo))); this.fatti = 0; this.giusti = 0; this.nuovo(); }
    nuovo() {
      const p = this.p = scegliPezzo(this.lista, this.o.stato, this.p?.id);
      if (!p) { this.o.el.innerHTML = '<p class="secondario">Nessun codice adatto per i moduli scelti.</p>'; return; }
      this.b = buchi(p); this.verificato = false;
      const per = {}; this.b.forEach((x, n) => (per[x.riga] = { ...x, n }));
      const righe = p.righe.map((r, i) => {
        const x = per[i];
        if (!x) return this.o.colora(r) || '&nbsp;';
        const w = Math.max(3, x.parola.length + 1);
        return this.o.colora(r.slice(0, x.col)) + `<input class="cloze-buco" data-n="${x.n}" style="width:${w}ch" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="parola mancante ${x.n + 1}">`
          + this.o.colora(r.slice(x.col + x.parola.length));
      });
      this.o.el.innerHTML = `<div class="studio-carta cloze">${intestazione(p, 'cloze', `${this.giusti}/${this.fatti} complete`)}
        <p class="secondario st-aiuto">Scrivi le parole che mancano (${this.b.length}). <kbd>Tab</kbd> passa al buco dopo, <kbd>Invio</kbd> verifica.</p>
        <pre class="cpp cloze-codice">${righe.join('\n')}</pre>
        <div class="st-esito" aria-live="polite"></div>
        <div class="azioni"><button class="btn primario" data-st="verifica">Verifica</button><button class="btn secondario" data-st="salta">Salta</button></div></div>`;
      const el = this.o.el;
      el.querySelector('[data-st="verifica"]').addEventListener('click', () => this.verificato ? this.nuovo() : this.verifica());
      el.querySelector('[data-st="salta"]').addEventListener('click', () => this.nuovo());
      el.querySelectorAll('.cloze-buco').forEach(inp => inp.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); this.verificato ? this.nuovo() : this.verifica(); } }));
      setTimeout(() => el.querySelector('.cloze-buco')?.focus({ preventScroll: true }), 50);
    }
    verifica() {
      const el = this.o.el, inp = [...el.querySelectorAll('.cloze-buco')];
      if (inp.every(i => !i.value.trim())) { inp[0]?.focus(); return; }
      let n = 0;
      inp.forEach(i => {
        const x = this.b[+i.dataset.n], ok = i.value.trim() === x.parola;
        if (ok) n++;
        i.classList.add(ok ? 'ok' : 'no'); i.readOnly = true;
        if (!ok) { i.title = 'Era: ' + x.parola; i.insertAdjacentHTML('afterend', `<span class="cloze-era">${esc(x.parola)}</span>`); i.style.width = Math.max(3, (i.value || ' ').length + 1) + 'ch'; }
      });
      const tutti = n === inp.length;
      this.verificato = true; this.fatti++; if (tutti) this.giusti++;
      this.o.registra(this.p.id, tutti);
      this.o.suono?.(tutti ? 'giusta' : 'sbagliata');
      el.querySelector('.st-esito').innerHTML = tutti ? '<div class="riscontro ok"><b>Tutto giusto.</b> Queste parole ormai le scrivi a occhi chiusi.</div>'
        : `<div class="riscontro no"><b>${n} su ${inp.length}.</b> Sotto ogni errore c'è la parola giusta: questo pezzo tornerà presto nel ripasso.</div>`;
      el.querySelector('[data-st="verifica"]').textContent = 'Prossimo';
      el.querySelector('[data-st="salta"]').remove();
      el.querySelector('[data-st="verifica"]').focus();
    }
    distruggi() { this.o.el.innerHTML = ''; }
  }

  /* ------------------------------------------------------------ Pomodoro con Bit */
  // o: { quiz() -> [3 domande], rispondi(q, ok), fatto(), suono(tipo), avviso(t), pet() -> svg, bit(tipo), presenta(q) }
  class Pomodoro {
    constructor(o) {
      this.o = o; this.min = o.durata || [25, 5];
      this.el = document.createElement('div'); this.el.className = 'pomodoro'; this.el.setAttribute('role', 'dialog'); this.el.setAttribute('aria-label', 'Pomodoro');
      document.body.appendChild(this.el);
      this.fase = 'pronto'; this.aperto = true; this.disegna();
      this.el.addEventListener('click', ev => { const b = ev.target.closest('[data-pom]'); if (b) this.azione(b.dataset.pom, b.dataset); });
      requestAnimationFrame(() => this.el.classList.add('entra'));
    }
    get resto() { return Math.max(0, Math.round((this.fine - Date.now()) / 1000)); }
    avvia(fase) {
      clearInterval(this.t);
      this.fase = fase; this.tot = this.min[fase === 'lavoro' ? 0 : 1] * 60; this.fine = Date.now() + this.tot * 1000; this.pausa = null;
      if (fase === 'pausa') { this.domande = this.o.quiz(3); this.qi = 0; this.qr = {}; this.aperto = true; }
      else this.aperto = false;
      this.t = setInterval(() => this.tic(), 1000); this.disegna();
    }
    tic() {
      if (this.pausa != null) return;
      const r = this.resto, t = this.el.querySelector('.pom-tempo'); if (t) t.textContent = mmss(r);
      const anello = this.el.querySelector('.pom-anello'); if (anello) anello.style.setProperty('--p', 1 - r / this.tot);
      if (r > 0) return;
      clearInterval(this.t);
      if (this.fase === 'lavoro') {
        this.o.fatto(); this.o.suono?.('livello'); this.o.bit?.('combo');
        this.o.avviso?.('Pomodoro completato: +40 XP. Ora 5 minuti di pausa, con 3 domande leggere.');
        this.avvia('pausa');
      } else { this.o.suono?.('ok'); this.fase = 'fine'; this.aperto = true; this.disegna(); }
    }
    azione(a, d) {
      if (a === 'avvia') this.avvia('lavoro');
      else if (a === 'durata') { this.min = d.v === '50' ? [50, 10] : [25, 5]; this.disegna(); }
      else if (a === 'pausa') { if (this.pausa == null) { this.pausa = this.resto; clearInterval(this.t); } else { this.fine = Date.now() + this.pausa * 1000; this.pausa = null; this.t = setInterval(() => this.tic(), 1000); } this.disegna(); }
      else if (a === 'stop') { clearInterval(this.t); this.fase = 'pronto'; this.pausa = null; this.disegna(); }
      else if (a === 'riduci') { this.aperto = false; this.disegna(); }
      else if (a === 'espandi') { this.aperto = true; this.disegna(); }
      else if (a === 'chiudi') this.chiudi();
      else if (a === 'salta-pausa') { clearInterval(this.t); this.fase = 'fine'; this.disegna(); }
      else if (a === 'risposta') {
        if (this.qr[this.qi] !== undefined) return;
        const q = this.domande[this.qi], k = +d.k; this.qr[this.qi] = k;
        this.o.rispondi(q, k === q.giusta); this.o.suono?.(k === q.giusta ? 'giusta' : 'sbagliata'); this.disegna();
      } else if (a === 'avanti') { this.qi++; this.disegna(); }
    }
    chiudi() {
      clearInterval(this.t); this.el.classList.add('si-chiude'); this.o.chiuso?.();
      setTimeout(() => this.el.remove(), 220);
    }
    get attivo() { return this.fase === 'lavoro' || this.fase === 'pausa'; }
    disegna() {
      const f = this.fase, r = this.pausa ?? (this.attivo ? this.resto : this.min[0] * 60), p = this.attivo ? 1 - r / this.tot : 0;
      this.el.classList.toggle('aperto', this.aperto);
      this.el.dataset.fase = f;
      const testa = `<div class="pom-testa"><div class="pom-anello" style="--p:${p}"><span class="pom-pet">${this.o.pet(f === 'pausa' || f === 'fine' ? 'felice' : f === 'lavoro' ? 'neutro' : 'felice')}</span></div>
        <div class="pom-info"><b>${f === 'lavoro' ? 'Concentrazione' : f === 'pausa' ? 'Pausa' : f === 'fine' ? 'Pomodoro finito' : 'Pomodoro con Bit'}</b>
        <span class="pom-tempo">${mmss(r)}</span>${this.pausa != null ? '<span class="pom-stato">in pausa</span>' : ''}</div>
        ${this.aperto ? `<button class="pom-x" data-pom="riduci" aria-label="Riduci">–</button>` : `<button class="pom-x" data-pom="espandi" aria-label="Espandi">+</button>`}
        <button class="pom-x" data-pom="chiudi" aria-label="Chiudi">×</button></div>`;
      let corpo = '';
      if (!this.aperto) corpo = '';
      else if (f === 'pronto') corpo = `<p>${this.min[0]} minuti di studio senza distrazioni, poi ${this.min[1]} di pausa con 3 domande di ripasso. Ogni pomodoro vale <b>40 XP</b> e conta per la missione del codice.</p>
        <div class="segmentato"><button class="${this.min[0] === 25 ? 'attivo' : ''}" data-pom="durata" data-v="25">25 + 5</button><button class="${this.min[0] === 50 ? 'attivo' : ''}" data-pom="durata" data-v="50">50 + 10</button></div>
        <button class="btn primario largo" data-pom="avvia">Inizia</button>`;
      else if (f === 'lavoro') corpo = `<p class="secondario">Telefono lontano. Bit ti tiene il tempo.</p>
        <div class="azioni"><button class="btn secondario piccolo" data-pom="pausa">${this.pausa != null ? 'Riprendi' : 'Metti in pausa'}</button><button class="btn secondario piccolo" data-pom="stop">Annulla</button></div>`;
      else if (f === 'pausa') {
        const q = this.domande[this.qi];
        if (!q) corpo = `<p>Fatto: ${Object.entries(this.qr).filter(([i, k]) => this.domande[i].giusta === k).length} su ${this.domande.length}. Ora alzati, bevi un bicchiere d'acqua.</p>
          <button class="btn secondario piccolo" data-pom="salta-pausa">Finisci la pausa</button>`;
        else {
          const sc = this.qr[this.qi];
          corpo = `<div class="pom-q"><div class="sopratitolo">Domanda ${this.qi + 1} di ${this.domande.length}</div><div class="pom-dom">${q.domanda}</div>
            ${q.opzioni.map((o, k) => `<button class="opzione ${sc === undefined ? '' : k === q.giusta ? 'giusta' : k === sc ? 'sbagliata' : 'attenuata'}" data-pom="risposta" data-k="${k}"><span class="lettera">${'ABCD'[k]}</span><span class="opz-testo">${o}</span></button>`).join('')}
            ${sc !== undefined ? `<button class="btn primario piccolo" data-pom="avanti">${this.qi + 1 < this.domande.length ? 'Avanti' : 'Fine'}</button>` : ''}</div>`;
        }
      } else if (f === 'fine') corpo = `<p>Pausa finita. Un altro giro?</p><button class="btn primario largo" data-pom="avvia">Altro pomodoro</button>`;
      this.el.innerHTML = testa + (corpo ? `<div class="pom-corpo">${corpo}</div>` : '');
    }
  }
  const mmss = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  /* ------------------------------------------------------------ punti deboli */
  // padronanza 0..1 per modulo: quiz (scatola media del ripasso), orale (idem), esercizi fatti; pesi 50/25/25
  function puntiDeboli(cat, prog) {
    const pq = prog.quiz || {}, po = prog.orale || {}, pe = prog.esercizi || {};
    const per = {};
    const m = x => per[x] || (per[x] = { modulo: x, q: [], o: [], e: [] });
    for (const q of cat.quiz || []) if (q.modulo) m(q.modulo).q.push(q);
    for (const q of cat.orale || []) if (q.modulo) m(q.modulo).o.push(q);
    for (const e of cat.esercizi || []) if (e.modulo) m(e.modulo).e.push(e);
    const media = (lista, stato, tipo) => lista.length ? lista.reduce((t, x) => t + Ripasso.box(stato[x.id], tipo) / 5, 0) / lista.length : null;
    return Object.values(per).map(r => {
      const quiz = media(r.q, pq, 'quiz'), orale = media(r.o, po, 'orale');
      const fatti = r.e.filter(e => pe[e.id]?.fatto).length, es = r.e.length ? fatti / r.e.length : null;
      const sbagliate = r.q.filter(q => pq[q.id] && pq[q.id].ultima === false).length;
      const viste = r.q.filter(q => pq[q.id]).length;
      const parti = [[quiz, .5], [orale, .25], [es, .25]].filter(([v]) => v != null);
      const peso = parti.reduce((t, [, w]) => t + w, 0) || 1;
      const punteggio = Math.round(100 * parti.reduce((t, [v, w]) => t + v * w, 0) / peso);
      const prossimo = r.e.find(e => !pe[e.id]?.fatto);
      return { modulo: r.modulo, punteggio, quiz, orale, es, fatti, nEs: r.e.length, nQuiz: r.q.length, viste, sbagliate, prossimo: prossimo?.id || null };
    }).sort((a, b) => a.punteggio - b.punteggio || a.modulo - b.modulo);
  }

  window.Studio = { pezzi, buchi, Parsons, Cloze, Pomodoro, puntiDeboli, mmss };
})();
