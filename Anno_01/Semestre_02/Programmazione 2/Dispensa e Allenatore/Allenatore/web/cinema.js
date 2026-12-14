/* =====================================================================
   Allenatore Prog2 — scene animate (stile intro)
   ---------------------------------------------------------------------
   Cinema.livello(o)  livello nuovo ed evoluzione di Bit, a tutto schermo:
                      carica (rumore che sale) -> scritta che si decritta ->
                      COLPO (lampo, onde d'urto, esplosione di pixel, scossa)
                      -> numero timbrato, barra XP; con l'evoluzione: Bit
                      lampeggia tra vecchio e nuovo sempre più veloce, lampo
                      bianco, raggi che girano e il nuovo stadio.
   Cinema.vestito(el, prima, dopo, o)  cambio d'abito: un raggio scanner
                      «ridisegna» Bit dall'alto in basso, con scintille.
   Cinema.rabbia(o)   serie spezzata: Bit si arrabbia sul serio.
   Cinema.traguardo(o) medaglia che cade girando, colpo metallico, riflesso.
   Cinema.missioni(o) tris di missioni: timbri, TRIS!, pioggia di monete.
   Cinema.voto(o)     simulazione: rullo di tamburi e cifre da slot machine.
   Cinema.fiamma(o)   serie di giorni: fiamme in pixel e numero timbrato.
   Suoni sintetizzati con la classe Colonna di intro.js (niente file audio).
   o.audio = { attivo, volume, abbassa(), rialza() } (musica abbassata durante la scena)
   ===================================================================== */
(function () {
  'use strict';
  const GLIFI = '01{}<>[]();*&#=+-/\\|ABCDEF0123456789';
  const dorme = ms => new Promise(r => setTimeout(r, ms));
  const rgbTema = () => (getComputedStyle(document.documentElement).getPropertyValue('--fosforo-rgb') || '51, 255, 153').trim();

  /* ---------------------------------------------------------------- suono */
  function suoni(audio) {
    if (!audio?.attivo || typeof Colonna === 'undefined') return null;
    const col = new Colonna(Math.max(.15, (audio.volume ?? 60) / 100) * .7);
    if (!col.ctx) return null;
    col.ctx.resume?.()?.catch?.(() => {});   // se la scena si chiude prima che l'audio parta, niente errore
    const T = () => col.ctx.currentTime + .02;
    const api = {
      col, spento: false,
      carica(dur) {   // rumore filtrato che sale + bordone che cresce
        const c = col.ctx, t = T(), s = c.createBufferSource(); s.buffer = col.rumore; s.loop = true;
        const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 2.4;
        bp.frequency.setValueAtTime(220, t); bp.frequency.exponentialRampToValueAtTime(6500, t + dur);
        const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.18, t + dur - .03); g.gain.linearRampToValueAtTime(0, t + dur + .02);
        s.connect(bp).connect(g).connect(col.master); s.start(t); s.stop(t + dur + .1);
        col.voce({ note: ['D2'], t, dur, tipo: 'sawtooth', scordo: 8, vol: .06, att: dur * .9, ril: .05, f0: 150, f1: 1400, riv: .2 });
      },
      colpo(accordo = ['D3', 'A3', 'D4', 'F#4', 'A4']) {   // accordo maggiore enorme + boato + scoppio
        const c = col.ctx, t = T();
        col.voce({ note: accordo, t, dur: 3.2, scordo: 12, vol: .07, att: .01, ril: 2.4, f0: 5200, f1: 500, q: 1.2, riv: .55 });
        const o = c.createOscillator(), g = c.createGain();
        o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(30, t + .9);
        g.gain.setValueAtTime(.85, t); g.gain.exponentialRampToValueAtTime(.001, t + 1.4);
        o.connect(g).connect(col.master); o.start(t); o.stop(t + 1.5);
        const s = c.createBufferSource(); s.buffer = col.rumore;
        const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(9000, t); f.frequency.exponentialRampToValueAtTime(300, t + .5);
        const sg = c.createGain(); sg.gain.setValueAtTime(.3, t); sg.gain.exponentialRampToValueAtTime(.001, t + .6);
        s.connect(f).connect(sg).connect(col.master); sg.connect(col.riv); s.start(t); s.stop(t + .7);
      },
      fanfara(note = ['D5', 'F#5', 'A5', 'D6', 'A5', 'D6'], passo = .11) {   // arpeggio da vittoria a onda quadra
        const t = T();
        note.forEach((n, i) => col.voce({ note: [n], t: t + i * passo, dur: i === note.length - 1 ? .9 : passo * 1.6, tipo: 'square', scordo: 4, vol: .03,
          att: .004, ril: i === note.length - 1 ? .6 : .06, f0: 4200, f1: 2000, riv: .35, verso: [col.master, col.eco] }));
      },
      bip(nota, dur = .07, vol = .03, tipo = 'square') { col.voce({ note: [nota], t: T(), dur, tipo, scordo: 0, vol, att: .003, ril: .04, f0: 5000, riv: .2 }); },
      ringhio() {   // la rabbia: basso distorto che vibra + colpi
        const c = col.ctx, t = T();
        col.voce({ note: ['C2', 'F#2'], t, dur: 1.4, tipo: 'sawtooth', scordo: 25, vol: .09, att: .02, ril: .5, f0: 900, f1: 200, q: 6, riv: .2 });
        [0, .18, .36].forEach(d => {
          const o = c.createOscillator(), g = c.createGain();
          o.frequency.setValueAtTime(90, t + d); o.frequency.exponentialRampToValueAtTime(40, t + d + .25);
          g.gain.setValueAtTime(.7, t + d); g.gain.exponentialRampToValueAtTime(.001, t + d + .3);
          o.connect(g).connect(col.master); o.start(t + d); o.stop(t + d + .35);
        });
      },
      sweep(su = true, dur = .5) {   // raggio scanner
        const c = col.ctx, t = T(), o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
        o.type = 'sawtooth'; o.frequency.setValueAtTime(su ? 180 : 900, t); o.frequency.exponentialRampToValueAtTime(su ? 1200 : 160, t + dur);
        f.type = 'bandpass'; f.Q.value = 6; f.frequency.setValueAtTime(su ? 600 : 3000, t); f.frequency.exponentialRampToValueAtTime(su ? 3500 : 500, t + dur);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05, t + .05); g.gain.linearRampToValueAtTime(0, t + dur);
        o.connect(f).connect(g).connect(col.master); g.connect(col.riv); o.start(t); o.stop(t + dur + .05);
      },
      tenda() {   // tenda di velluto che scorre sul bastone: fruscio largo + anelli che tintinnano
        const c = col.ctx, t = T(), s = c.createBufferSource(); s.buffer = col.rumore;
        const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = .8; f.frequency.setValueAtTime(900, t); f.frequency.linearRampToValueAtTime(2400, t + .45);
        const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.14, t + .08); g.gain.linearRampToValueAtTime(0, t + .5);
        s.connect(f).connect(g).connect(col.master); s.start(t, Math.random()); s.stop(t + .55);
        for (let k = 0; k < 5; k++) col.voce({ note: [3400 + Math.random() * 1400], t: t + .04 + k * .08, dur: .06, tipo: 'sine', scordo: 0, vol: .012, att: .001, ril: .05, f0: 9000, riv: .15 });
      },
      fruscio() {   // dietro la tenda: stoffa che si muove
        const c = col.ctx, t = T();
        [0, .22, .41].forEach(d => { const s = c.createBufferSource(); s.buffer = col.rumore;
          const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 2500;
          const g = c.createGain(); g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(.06, t + d + .04); g.gain.linearRampToValueAtTime(0, t + d + .16);
          s.connect(f).connect(g).connect(col.master); s.start(t + d, Math.random()); s.stop(t + d + .2); });
      },
      ding() {   // din-don da ascensore: due campane (Mi6 -> Do6)
        const t = T();
        [['E6', 0], ['C6', .42]].forEach(([n, d]) => {
          const c = col.ctx, f = Colonna.hz(n), car = c.createOscillator(), mod = c.createOscillator(), mg = c.createGain(), e = c.createGain();
          car.frequency.value = f; mod.frequency.value = f * 3.5; mg.gain.setValueAtTime(f * 1.2, t + d); mg.gain.exponentialRampToValueAtTime(f * .02, t + d + 1.2);
          mod.connect(mg).connect(car.frequency);
          e.gain.setValueAtTime(0, t + d); e.gain.linearRampToValueAtTime(.12, t + d + .005); e.gain.exponentialRampToValueAtTime(.0005, t + d + 2.4);
          car.connect(e).connect(col.master); const r = c.createGain(); r.gain.value = .4; e.connect(r).connect(col.riv);
          car.start(t + d); mod.start(t + d); car.stop(t + d + 2.5); mod.stop(t + d + 2.5);
        });
      },
      cassetto() {   // cassetto di legno: colpo sordo
        const c = col.ctx, t = T(), o = c.createOscillator(), g = c.createGain();
        o.type = 'triangle'; o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(90, t + .08);
        g.gain.setValueAtTime(.18, t); g.gain.exponentialRampToValueAtTime(.001, t + .12);
        o.connect(g).connect(col.master); o.start(t); o.stop(t + .14);
      },
      clang() {   // medaglia di metallo che atterra: parziali non armoniche (FM 1:2.76) + colpo
        const c = col.ctx, t = T();
        [[1046, .1, 2.6], [1046 * 1.47, .05, 1.6], [523, .06, 1.2]].forEach(([f, v, d]) => {
          const car = c.createOscillator(), mod = c.createOscillator(), mg = c.createGain(), e = c.createGain();
          car.frequency.value = f; mod.frequency.value = f * 2.76; mg.gain.setValueAtTime(f * 2, t); mg.gain.exponentialRampToValueAtTime(f * .05, t + d * .6);
          mod.connect(mg).connect(car.frequency);
          e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v, t + .003); e.gain.exponentialRampToValueAtTime(.0005, t + d);
          car.connect(e).connect(col.master); const r = c.createGain(); r.gain.value = .6; e.connect(r).connect(col.riv);
          car.start(t); mod.start(t); car.stop(t + d + .1); mod.stop(t + d + .1);
        });
        this.cassa(.6);
      },
      cassa(vol = .8) {   // colpo sordo (cassa)
        const c = col.ctx, t = T(), o = c.createOscillator(), g = c.createGain();
        o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + .25);
        g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + .4);
        o.connect(g).connect(col.master); o.start(t); o.stop(t + .45);
      },
      tamburo(dur = 1.7) {   // rullo di rullante che accelera e cresce
        const c = col.ctx, t0 = T();
        let t = 0, passo = .12;
        while (t < dur) {
          const s = c.createBufferSource(); s.buffer = col.rumore;
          const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2200 + Math.random() * 600; f.Q.value = .9;
          const g = c.createGain(), v = .05 + .16 * (t / dur);
          g.gain.setValueAtTime(v, t0 + t); g.gain.exponentialRampToValueAtTime(.001, t0 + t + .07);
          s.connect(f).connect(g).connect(col.master); s.start(t0 + t, Math.random()); s.stop(t0 + t + .08);
          t += passo; passo = Math.max(.032, passo * .9);
        }
      },
      triste() {   // tre note che scendono, piano: niente dramma
        const t = T();
        ['A4', 'F4', 'D4'].forEach((n, i) => col.voce({ note: [n], t: t + i * .28, dur: i === 2 ? .9 : .26, tipo: 'triangle', scordo: 3, vol: .05,
          att: .01, ril: i === 2 ? .7 : .1, f0: 2500, riv: .4 }));
      },
      fuoco(dur = 4) {   // falò: rombo grave + scoppiettii a caso
        const c = col.ctx, t = T(), s = c.createBufferSource(); s.buffer = col.rumore; s.loop = true;
        const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500;
        const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16, t + .8); g.gain.setValueAtTime(.16, t + dur - 1); g.gain.linearRampToValueAtTime(0, t + dur);
        s.connect(f).connect(g).connect(col.master); s.start(t); s.stop(t + dur + .1);
        for (let k = 0; k < dur * 14; k++) {
          const d = Math.random() * dur, p = c.createBufferSource(); p.buffer = col.rumore;
          const hf = c.createBiquadFilter(); hf.type = 'highpass'; hf.frequency.value = 1800 + Math.random() * 3000;
          const pg = c.createGain(), v = .03 + Math.random() * .09;
          pg.gain.setValueAtTime(v, t + d); pg.gain.exponentialRampToValueAtTime(.001, t + d + .015 + Math.random() * .03);
          p.connect(hf).connect(pg).connect(col.master); p.start(t + d, Math.random()); p.stop(t + d + .06);
        }
      },
      fine(sec = 2.5) { if (!api.spento) { api.spento = true; col.sfuma(sec); } },
    };
    // scena chiusa prima della fine (Esc): i suoni che la scena chiede dopo diventano muti, niente errori
    for (const [k, f] of Object.entries(api)) if (typeof f === 'function' && k !== 'fine')
      api[k] = (...a) => { if (api.spento || col.ctx.state === 'closed') return; try { return f.apply(api, a); } catch (_) {} };
    return api;
  }

  /* ---------------------------------------------------------------- particelle su canvas */
  function scena(canvas) {
    const g = canvas.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1);
    // secondo livello, ripulito a ogni fotogramma: pixel, monete, coriandoli e fuoco restano nitidi (niente scie)
    const nitido = document.createElement('canvas'); nitido.className = 'cn-nitido'; canvas.after(nitido);
    const g2 = nitido.getContext('2d');
    let w, h, vivo = true, part = [], onde = [], raggi = null, pioggia = [], tPioggia = .25, fuoco = null, stelle = null, velStelle = 1;
    // fuoco «alla Doom»: griglia di intensità 0..36 che sale dal basso
    const TAPPE_F = [[0, [7, 7, 7]], [6, [71, 15, 7]], [12, [159, 47, 7]], [18, [223, 87, 7]], [24, [231, 135, 35]], [30, [207, 175, 55]], [35, [239, 239, 159]], [36, [255, 255, 255]]];
    const PAL_F = Array.from({ length: 37 }, (_, i) => {
      const k = TAPPE_F.findIndex(([v]) => v >= i), [v1, c1] = TAPPE_F[Math.max(0, k - 1)], [v2, c2] = TAPPE_F[k], t = v2 === v1 ? 0 : (i - v1) / (v2 - v1);
      return `rgb(${c1.map((x, j) => Math.round(x + (c2[j] - x) * t)).join(',')})`; });
    const dim = () => { w = canvas.offsetWidth; h = canvas.offsetHeight; canvas.width = w * dpr; canvas.height = h * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
      nitido.width = w * dpr; nitido.height = h * dpr; g2.setTransform(dpr, 0, 0, dpr, 0, 0); fuoco = null;
      pioggia = Array.from({ length: Math.ceil(w / 18) }, () => Math.random() * -h); };
    dim(); addEventListener('resize', dim);
    const giro = () => {
      if (!vivo) return;
      const rgb = rgbTema();
      g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(0, 0, w, h);
      g2.clearRect(0, 0, w, h);
      // pioggia di glifi
      g.font = '14px Cascadia Mono, Consolas, monospace';
      pioggia.forEach((y, i) => {
        if (Math.random() < tPioggia) { g.fillStyle = Math.random() < .05 ? 'rgba(255,255,255,.8)' : `rgba(${rgb},.55)`; g.fillText(GLIFI[Math.floor(Math.random() * GLIFI.length)], i * 18, y); }
        pioggia[i] = y > h && Math.random() > .975 ? 0 : y + 16;
      });
      // campo stellare (sul livello nitido: punti netti con una breve scia verso il centro)
      if (stelle) {
        const cx = w / 2, cy = h / 2;
        for (const s of stelle) {
          const px = cx + s.x / s.z * w * .5, py = cy + s.y / s.z * w * .5;
          s.z -= 4 * velStelle;
          if (s.z < 1) { s.x = (Math.random() - .5) * w; s.y = (Math.random() - .5) * h; s.z = w; continue; }
          const nx = cx + s.x / s.z * w * .5, ny = cy + s.y / s.z * w * .5, luce = Math.min(1, (1 - s.z / w) * 1.6);
          g2.strokeStyle = `rgba(${Math.random() < .08 ? '255,255,255' : rgb},${luce})`; g2.lineWidth = 1 + luce * 1.6;
          g2.beginPath(); g2.moveTo(px, py); g2.lineTo(nx, ny); g2.stroke();
        }
      }
      // raggi rotanti (evoluzione)
      if (raggi) {
        raggi.a += .006; raggi.alfa = Math.min(1, raggi.alfa + .02);
        g.save(); g.translate(raggi.x, raggi.y); g.rotate(raggi.a);
        for (let k = 0; k < 16; k++) {
          g.rotate(Math.PI * 2 / 16);
          const gr = g.createLinearGradient(0, 0, 0, -Math.max(w, h));
          gr.addColorStop(0, `rgba(${rgb},${.35 * raggi.alfa})`); gr.addColorStop(1, `rgba(${rgb},0)`);
          g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.lineTo(-38, -Math.max(w, h)); g.lineTo(38, -Math.max(w, h)); g.fill();
        }
        g.restore();
      }
      // fuoco
      if (fuoco) {
        const { col: C, rig: R, cel, f } = fuoco;
        for (let x = 0; x < C; x++) f[(R - 1) * C + x] = fuoco.acceso ? 36 : Math.max(0, f[(R - 1) * C + x] - 2);
        for (let x = 0; x < C; x++) for (let y = 1; y < R; y++) {
          const src = y * C + x, rnd = Math.floor(Math.random() * 3), dst = src - rnd + 1 - C;
          if (dst >= 0) f[dst] = Math.max(0, f[src] - Math.floor(Math.random() * 2.7));   // si spegne salendo: lingue irregolari
        }
        const y0 = h - R * cel;
        g2.globalAlpha = .92;
        for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) { const v = f[y * C + x]; if (v > 2) { g2.fillStyle = PAL_F[v]; g2.fillRect(x * cel, y0 + y * cel, cel, cel); } }
        g2.globalAlpha = 1;
      }
      // onde d'urto
      onde = onde.filter(o => o.r < o.max);
      onde.forEach(o => { o.r += o.v; o.v *= .985; const a = 1 - o.r / o.max;
        g.strokeStyle = o.bianco ? `rgba(255,255,255,${a})` : `rgba(${rgb},${a})`; g.lineWidth = 6 * a + 1;
        g.beginPath(); g.arc(o.x, o.y, o.r, 0, Math.PI * 2); g.stroke(); });
      // pixel che esplodono (quadratini, come i frammenti a 8 bit)
      part = part.filter(p => p.vita > 0);
      part.forEach(p => { p.x += p.vx; p.y += p.vy; p.vy += p.grav; p.vx *= .985; p.vita -= p.dec;
        g2.globalAlpha = Math.max(0, Math.min(1, p.vita)); g2.fillStyle = p.col;
        if (p.tipo === 'coriandolo') { p.fase += p.vf; p.vx += Math.sin(p.fase) * .05; const lw = Math.max(1, p.s * Math.abs(Math.cos(p.fase))); g2.fillRect(p.x - lw / 2, p.y, lw, p.s * 1.6); }
        else if (p.tipo === 'moneta') { p.fase += p.vf; const lw = Math.max(2, p.s * Math.abs(Math.cos(p.fase))), x0 = Math.round(p.x - lw / 2), y0 = Math.round(p.y);
          g2.fillStyle = '#b07a10'; g2.fillRect(x0, y0 + 1, lw, p.s);                       // bordo scuro (spessore)
          g2.fillStyle = '#ffcc33'; g2.fillRect(x0, y0, lw, p.s - 1);                         // faccia
          g2.fillStyle = '#fff6c4'; g2.fillRect(x0 + 1, y0 + 1, Math.max(1, lw / 3), Math.max(1, p.s / 3)); }   // riflesso
        else g2.fillRect(p.x, p.y, p.s, p.s); });
      g2.globalAlpha = 1;
      requestAnimationFrame(giro);
    };
    requestAnimationFrame(giro);
    return {
      esplodi(x, y, n = 160, colori) {
        const rgb = rgbTema(), cols = colori || [`rgb(${rgb})`, '#ffffff', '#ffd447', `rgb(${rgb})`];
        for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = 2 + Math.random() * 11;
          part.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, grav: .16, vita: 1, dec: .008 + Math.random() * .012, s: 3 + Math.floor(Math.random() * 4), col: cols[i % cols.length] }); }
      },
      onda(x, y, max = 900, bianco = false) { onde.push({ x, y, r: 10, v: 22, max, bianco }); },
      raggi(x, y) { raggi = { x, y, a: 0, alfa: 0 }; },
      coriandoli(n = 200) {   // dall'alto, che girano su se stessi
        const cols = ['#ff3b5c', '#ffd447', '#33ff99', '#4dc3ff', '#c77dff', '#ffffff', `rgb(${rgbTema()})`];
        for (let i = 0; i < n; i++) part.push({ tipo: 'coriandolo', x: Math.random() * w, y: -20 - Math.random() * h * .6, vx: (Math.random() - .5) * 3, vy: 1 + Math.random() * 3,
          grav: .04, vita: 1.6, dec: .0035, s: 5 + Math.random() * 5, fase: Math.random() * 6, vf: .1 + Math.random() * .2, col: cols[i % cols.length] });
      },
      monete(n = 150) {   // monete d'oro che piovono girando
        for (let i = 0; i < n; i++) part.push({ tipo: 'moneta', x: Math.random() * w, y: -20 - Math.random() * h * .7, vx: (Math.random() - .5) * 1.5, vy: 2 + Math.random() * 3,
          grav: .12, vita: 1.5, dec: .004, s: 10 + Math.floor(Math.random() * 6), fase: Math.random() * 6, vf: .12 + Math.random() * .15, col: '#ffcc33' });
      },
      fuoco(acceso = true) {
        if (!fuoco) { const cel = 6, C = Math.ceil(w / cel), R = Math.ceil(h * .36 / cel); fuoco = { cel, col: C, rig: R, f: new Uint8Array(C * R), acceso }; }
        fuoco.acceso = acceso;
      },
      // campo stellare «a curvatura»: le stelle partono dal centro e accelerano verso i bordi
      stelle(vel = 1) {
        if (!stelle) stelle = Array.from({ length: 260 }, () => ({ x: (Math.random() - .5) * w, y: (Math.random() - .5) * h, z: Math.random() * w }));
        velStelle = vel;
      },
      set pioggia(v) { tPioggia = v; },
      ferma() { vivo = false; removeEventListener('resize', dim); nitido.remove(); },
    };
  }

  /* scritta ASCII che si decritta in dur ms */
  function decritta(el, testo, dur) {
    const arte = Ascii.scrivi(testo), inizio = performance.now();
    return new Promise(ok => {
      const giro = () => {
        const p = Math.min(1, (performance.now() - inizio) / dur);
        el.innerHTML = Ascii.html(p < 1 ? Ascii.scompiglia(arte, p, GLIFI) : arte);
        if (p < 1) setTimeout(giro, 33); else ok();
      };
      giro();
    });
  }
  async function scrivi(el, testo, ms = 18) { for (let i = 0; i <= testo.length; i++) { el.textContent = testo.slice(0, i); await dorme(ms); } }

  /* ================================================================ LIVELLO / EVOLUZIONE
     o = { livello, titolo, xp, xpDa, xpA, nomePet, evoluzione: { prima: svg, dopo: svg, stadio, descr } | null,
           svg: svg di Bit (senza evoluzione), audio } -> Promise alla chiusura */
  function livello(o) {
    return new Promise(async fine => {
      document.querySelector('.cinema')?.remove();
      const el = document.createElement('div');
      el.className = 'cinema';
      el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', `Livello ${o.livello} raggiunto`);
      el.innerHTML = `<canvas></canvas><div class="cn-log"></div>
        <div class="cn-centro">
          <div class="ascii-arte cn-scritta"></div>
          <div class="cn-numero ascii-arte"></div>
          <div class="cn-titolo"></div>
          <div class="cn-barra"><i></i><span></span></div>
          <div class="cn-palco"><div class="cn-bit"></div><div class="cn-bit nuovo"></div></div>
          <div class="cn-nota"></div>
        </div>
        <div class="cn-flash"></div><div class="cn-continua">[ CLIC O INVIO PER CONTINUARE ]</div>`;
      document.body.appendChild(el);
      const $ = s => el.querySelector(s);
      const fx = scena($('canvas'));
      const au = suoni(o.audio);
      o.audio?.abbassa?.();
      let finito = false, pronto = false;
      const chiudi = () => {
        if (finito) return; finito = true;
        removeEventListener('keydown', tasto, true);
        au?.fine(1.2); o.audio?.rialza?.();
        el.classList.add('via');
        setTimeout(() => { fx.ferma(); el.remove(); fine(); }, 450);
      };
      const tasto = ev => { ev.preventDefault(); ev.stopPropagation(); if (pronto || ev.key === 'Escape') chiudi(); };
      addEventListener('keydown', tasto, true);
      el.addEventListener('click', () => { if (pronto) chiudi(); });

      // 1. log + carica
      const log = $('.cn-log');
      const righe = [`> xp_buffer: ${o.xp?.toLocaleString?.('it-IT') ?? ''} XP ........ OVERFLOW`, `> livello_corrente++ ...........`, o.evoluzione ? '> rilevata mutazione dello sprite ........ !!' : '> ricompilazione di ' + (o.nomePet || 'Bit') + ' ........'];
      au?.carica(1.25);
      for (const r of righe) { const d = document.createElement('div'); log.appendChild(d); scrivi(d, r, 9); await dorme(260); }
      await decritta($('.cn-scritta'), 'LIVELLO', 560);
      if (finito) return;

      // 2. IL COLPO
      au?.colpo();
      el.classList.add('scossa');
      $('.cn-flash').classList.add('vai');
      const r = $('.cn-numero').getBoundingClientRect();
      const cx = innerWidth / 2, cy = r.top + 50;
      fx.onda(cx, cy, 1100); setTimeout(() => fx.onda(cx, cy, 700), 120);
      fx.esplodi(cx, cy, 220);
      fx.pioggia = .6;
      $('.cn-numero').innerHTML = Ascii.html(Ascii.scrivi(String(o.livello)));
      $('.cn-numero').classList.add('timbro');
      setTimeout(() => el.classList.remove('scossa'), 500);
      await dorme(380);
      au?.fanfara();
      await scrivi($('.cn-titolo'), o.titolo || '', 22);
      // barra XP che si riempie
      const pct = Math.max(0, Math.min(100, Math.round(100 * ((o.xp ?? 0) - (o.xpDa ?? 0)) / Math.max(1, (o.xpA ?? 1) - (o.xpDa ?? 0)))));
      $('.cn-barra').classList.add('vis');
      $('.cn-barra span').textContent = `prossimo livello a ${(o.xpA ?? 0).toLocaleString('it-IT')} XP`;
      requestAnimationFrame(() => { $('.cn-barra i').style.width = pct + '%'; });

      if (!o.evoluzione) {
        $('.cn-bit').innerHTML = o.svg || '';
        $('.cn-palco').classList.add('vis', 'festa');
        $('.cn-nota').textContent = `${o.nomePet || 'Bit'} è fiero di te.`;
        await dorme(1400);
      } else {
        // 3. EVOLUZIONE: lampeggio sempre più veloce tra vecchio e nuovo
        const ev = o.evoluzione, palco = $('.cn-palco'), vecchio = $('.cn-bit'), nuovo = $('.cn-bit.nuovo');
        vecchio.innerHTML = ev.prima; nuovo.innerHTML = ev.dopo;
        palco.classList.add('vis', 'evolve');
        await dorme(900);
        $('.cn-nota').textContent = `Cosa? ${o.nomePet || 'Bit'} si sta evolvendo!`;
        const rp = palco.getBoundingClientRect(), px = rp.left + rp.width / 2, py = rp.top + rp.height / 2;
        fx.pioggia = .9;
        let pausa = 380, k = 0;
        while (pausa > 45 && !finito) {
          palco.classList.toggle('mostra-nuovo', k % 2 === 0);
          au?.bip(k % 2 ? 'A4' : 'D5', Math.min(.12, pausa / 1000 * .8), .028);
          await dorme(pausa); pausa *= .83; k++;
        }
        if (finito) return;
        // lampo bianco, raggi, il nuovo stadio
        $('.cn-flash').classList.remove('vai'); void el.offsetWidth; $('.cn-flash').classList.add('vai', 'bianco');
        palco.classList.remove('evolve'); palco.classList.add('mostra-nuovo', 'evoluto');
        au?.colpo(['D3', 'A3', 'D4', 'F#4', 'A4', 'D5']);
        fx.raggi(px, py); fx.onda(px, py, 1200, true); fx.esplodi(px, py, 260, ['#ffffff', '#ffd447', `rgb(${rgbTema()})`]);
        setTimeout(() => au?.fanfara(['A4', 'D5', 'F#5', 'A5', 'D6', 'F#6', 'A6'], .09), 350);
        $('.cn-nota').innerHTML = '';
        await scrivi($('.cn-nota'), `${o.nomePet || 'Bit'} è diventato ${ev.stadio}! ${ev.descr || ''}`, 16);
        await dorme(900);
      }
      if (finito) return;
      pronto = true;
      $('.cn-continua').classList.add('vis');
      fx.pioggia = .25;
    });
  }

  /* ================================================================ CAMBIO D'ABITO
     el: contenitore dello sprite; prima/dopo: SVG; o.audio. Il nuovo look viene «stampato» da un raggio. */
  function vestito(el, prima, dopo, o = {}) {
    return new Promise(fine => {
      el.classList.add('cn-scanner');
      el.innerHTML = `<div class="cs-strato prima">${prima}</div><div class="cs-strato dopo">${dopo}</div><i class="cs-raggio"></i><canvas class="cs-scintille"></canvas>`;
      const proprio = !o.au, au = o.au || suoni(o.audio);   // nel guardaroba si riusano i suoi suoni
      au?.sweep(false, .55);
      const cv = el.querySelector('canvas'), g = cv.getContext('2d');
      const W = cv.width = el.offsetWidth, H = cv.height = el.offsetHeight;
      let part = [], t0 = performance.now(), vivo = true;
      const DUR = 620;
      const giro = () => {
        if (!vivo) return;
        const p = Math.min(1, (performance.now() - t0) / DUR), y = p * H;
        el.style.setProperty('--scan', (p * 100).toFixed(1) + '%');
        if (p < 1) for (let i = 0; i < 5; i++) part.push({ x: W * .2 + Math.random() * W * .6, y, vx: (Math.random() - .5) * 3, vy: -Math.random() * 2.5, v: 1, c: Math.random() < .3 ? '#fff' : `rgb(${rgbTema()})` });
        g.clearRect(0, 0, W, H);
        part = part.filter(q => q.v > 0);
        part.forEach(q => { q.x += q.vx; q.y += q.vy; q.vy += .08; q.v -= .03; g.globalAlpha = q.v; g.fillStyle = q.c; g.fillRect(q.x, q.y, 3, 3); });
        g.globalAlpha = 1;
        if (p < 1 || part.length) requestAnimationFrame(giro);
        else { vivo = false; el.classList.remove('cn-scanner'); el.innerHTML = dopo; el.classList.add('cs-posa'); setTimeout(() => el.classList.remove('cs-posa'), 900); fine(); }
      };
      requestAnimationFrame(giro);
      setTimeout(() => au?.fanfara(['E6', 'G#6', 'B6', 'E7'], .06), DUR - 80);
      if (proprio) setTimeout(() => au?.fine(1.5), DUR + 900);
    });
  }

  /* ================================================================ RABBIA (serie spezzata)
     o = { svg: Bit arrabbiato, nome, serie (giorni persi), audio } */
  function rabbia(o) {
    return new Promise(async fine => {
      document.querySelector('.cinema')?.remove();
      const el = document.createElement('div');
      el.className = 'cinema rabbia';
      el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Serie spezzata');
      el.innerHTML = `<canvas></canvas><div class="cn-centro">
          <div class="ascii-arte cn-scritta"></div>
          <div class="cn-palco vis"><div class="cn-bit">${o.svg}</div><div class="cn-fumo"></div></div>
          <div class="cn-titolo"></div><div class="cn-nota"></div></div>
        <div class="cn-flash"></div><div class="cn-continua">[ CLIC: PROMETTO DI NON FARLO PIÙ ]</div>`;
      document.body.appendChild(el);
      const $ = s => el.querySelector(s);
      const fx = scena($('canvas')); fx.pioggia = .08;
      const au = suoni(o.audio); o.audio?.abbassa?.();
      let pronto = false, finito = false;
      const chiudi = () => { if (finito) return; finito = true; removeEventListener('keydown', tasto, true); au?.fine(.8); o.audio?.rialza?.();
        el.classList.add('via'); setTimeout(() => { fx.ferma(); el.remove(); fine(); }, 450); };
      const tasto = ev => { ev.preventDefault(); ev.stopPropagation(); if (pronto || ev.key === 'Escape') chiudi(); };
      addEventListener('keydown', tasto, true); el.addEventListener('click', () => { if (pronto) chiudi(); });
      await dorme(250);
      au?.ringhio();
      el.classList.add('scossa-forte'); $('.cn-flash').classList.add('vai', 'rosso');
      $('.cn-palco').classList.add('furia');
      const r = $('.cn-palco').getBoundingClientRect();
      fx.esplodi(r.left + r.width / 2, r.top + r.height / 2, 120, ['#ff3b5c', '#ff8a00', '#ffd447', '#ffffff']);
      fx.onda(r.left + r.width / 2, r.top + r.height / 2, 900);
      await decritta($('.cn-scritta'), 'SERIE PERSA!', 500);
      el.classList.remove('scossa-forte');
      await scrivi($('.cn-titolo'), o.serie > 1 ? `${o.serie} giorni di fila buttati via.` : 'Ieri niente studio.', 26);
      await scrivi($('.cn-nota'), o.frase || 'Ci tenevo, sai? Oggi recuperiamo: tre missioni e facciamo pace.', 16);
      pronto = true; $('.cn-continua').classList.add('vis');
    });
  }

  /* ================================================================ impalcatura comune delle scene nuove */
  function apri(o, classe, etichetta, html, continua) {
    document.querySelector('.cinema')?.remove();
    const el = document.createElement('div');
    el.className = 'cinema ' + classe;
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', etichetta);
    el.innerHTML = `<canvas></canvas>${html}<div class="cn-flash"></div><div class="cn-continua">[ ${continua} ]</div>`;
    document.body.appendChild(el);
    const $ = s => el.querySelector(s);
    const fx = scena($('canvas'));
    const au = suoni(o.audio); o.audio?.abbassa?.();
    const c = { el, $, fx, au, finito: false, pronto: false };
    const tasto = ev => { ev.preventDefault(); ev.stopPropagation(); if (c.pronto || ev.key === 'Escape') c.chiudi(); };
    c.chiuso = new Promise(ok => {
      c.chiudi = () => {
        if (c.finito) return; c.finito = true;
        removeEventListener('keydown', tasto, true); au?.fine(1); o.audio?.rialza?.();
        el.classList.add('via'); setTimeout(() => { fx.ferma(); el.remove(); ok(); }, 450);
      };
    });
    addEventListener('keydown', tasto, true);
    el.addEventListener('click', () => { if (c.pronto) c.chiudi(); });
    c.fatto = () => { if (c.finito) return; c.pronto = true; $('.cn-continua').classList.add('vis'); };
    c.flash = (col = '') => { const f = $('.cn-flash'); f.className = 'cn-flash'; void f.offsetWidth; f.classList.add('vai'); if (col) f.classList.add(col); };
    c.scossa = () => { el.classList.remove('scossa'); void el.offsetWidth; el.classList.add('scossa'); setTimeout(() => el.classList.remove('scossa'), 500); };
    c.centro = sel => { const r = $(sel).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
    c.log = async righe => { const log = $('.cn-log'); if (!log) return; for (const r of righe) { const d = document.createElement('div'); log.appendChild(d); scrivi(d, r, 8); await dorme(230); } };
    return c;
  }

  /* ================================================================ TRAGUARDO SBLOCCATO
     o = { nome, descr, icona (sigla breve), altri: [nomi], audio }
     la medaglia cade girando come una moneta, atterra con un colpo metallico, un riflesso la attraversa */
  function traguardo(o) {
    const c = apri(o, 'trofeo', 'Traguardo sbloccato', `<div class="cn-log"></div><div class="cn-centro">
        <div class="tr-medaglia"><div class="tr-nastro"></div><div class="tr-faccia"><span class="tr-sigla"></span></div></div>
        <div class="ascii-arte cn-scritta"></div><div class="cn-titolo"></div><div class="cn-nota"></div><div class="tr-altri"></div></div>`, 'CLIC O INVIO PER CONTINUARE');
    const { $, fx, au } = c;
    (async () => {
      $('.tr-sigla').textContent = o.icona || '★';
      fx.pioggia = .12;
      c.log(['> scansione del registro traguardi ........', `> voce sbloccata: «${o.nome}» ........ OK`]);
      await dorme(380);
      au?.carica(1.05);
      $('.tr-medaglia').classList.add('cade');
      await dorme(1080);
      if (c.finito) return;
      au?.clang();
      const [x, y] = c.centro('.tr-faccia');
      c.flash(); c.scossa();
      fx.onda(x, y, 900); fx.esplodi(x, y, 170, ['#ffd447', '#fff3b0', '#ffffff', '#e0a526']);
      $('.tr-medaglia').classList.add('brilla');
      await decritta($('.cn-scritta'), 'TRAGUARDO', 480);
      au?.fanfara(['G5', 'C6', 'E6', 'G6', 'C7'], .09);
      await scrivi($('.cn-titolo'), o.nome || '', 24);
      await scrivi($('.cn-nota'), o.descr || '', 12);
      if (o.altri?.length) $('.tr-altri').textContent = `e ${o.altri.length === 1 ? 'anche' : 'altri ' + o.altri.length + ':'} ${o.altri.join(' · ')}`;
      c.fatto();
    })();
    return c.chiuso;
  }

  /* ================================================================ TRIS DI MISSIONI
     o = { missioni: [testo, testo, testo], bonus (XP), audio }
     le tre missioni entrano, vengono timbrate una per una, si uniscono: TRIS! e pioggia di monete */
  function missioni(o) {
    const c = apri(o, 'tris', 'Missioni del giorno completate', `<div class="cn-centro">
        <div class="ms-righe">${(o.missioni || []).map(t => `<div class="ms-riga"><span class="ms-casella">[ ]</span><span class="ms-testo">${String(t).replace(/[<>&]/g, '')}</span></div>`).join('')}</div>
        <div class="ascii-arte cn-scritta"></div><div class="ms-xp"></div><div class="cn-nota"></div></div>`, 'CLIC O INVIO PER CONTINUARE');
    const { $, el, fx, au } = c;
    (async () => {
      fx.pioggia = .1;
      const righe = [...el.querySelectorAll('.ms-riga')];
      for (const [i, r] of righe.entries()) {
        r.classList.add('entra'); au?.sweep(true, .25);
        await dorme(330);
        if (c.finito) return;
        r.querySelector('.ms-casella').textContent = '[✓]'; r.classList.add('timbrata');
        au?.cassa(); au?.bip(['C5', 'E5', 'G5'][i] || 'C6', .16, .035);
        const b = r.querySelector('.ms-casella').getBoundingClientRect();
        fx.esplodi(b.left + b.width / 2, b.top + b.height / 2, 45);
        await dorme(260);
      }
      righe.forEach(r => r.classList.add('unite'));
      await dorme(250);
      au?.colpo(['C3', 'G3', 'C4', 'E4', 'G4']);
      c.flash(); c.scossa();
      const [x, y] = c.centro('.ms-righe');
      fx.onda(x, y, 1000); fx.monete(170);
      await decritta($('.cn-scritta'), 'TRIS!', 420);
      au?.fanfara(['C5', 'E5', 'G5', 'C6', 'G5', 'C6'], .1);
      // contatore dei bonus che sale
      const tot = o.bonus || 100, xp = $('.ms-xp'); xp.classList.add('vis');
      for (let k = 0; k <= 20 && !c.finito; k++) { xp.textContent = `+${Math.round(tot * k / 20)} XP`; if (k % 2 === 0) au?.bip('E7', .02, .012); await dorme(40); }
      xp.classList.add('pieno');
      await scrivi($('.cn-nota'), 'Tre su tre. Il dovere di oggi è fatto: da qui in poi è tutto bonus.', 16);
      c.fatto();
    })();
    return c.chiuso;
  }

  /* ================================================================ VOTO (simulazione di quiz o di laboratorio)
     o = { tipo: 'quiz'|'lab', valore, su, soglia, lode, superato, nota, audio }
     rullo di tamburi, cifre che girano come una slot machine e si fermano una alla volta */
  function voto(o) {
    const lab = o.tipo === 'lab';
    const c = apri(o, 'verdetto' + (o.superato ? '' : ' bocciato') + (o.lode ? ' lode' : ''), 'Risultato della simulazione', `<div class="cn-log"></div><div class="cn-centro">
        <div class="vt-etichetta">${lab ? 'Voto della prova di laboratorio' : 'Risposte giuste'}</div>
        <div class="vt-cifre"><div class="ascii-arte vt-c"></div><div class="ascii-arte vt-c"></div></div>
        <div class="vt-su">${lab ? 'su 30 · si passa con 18' : `su ${o.su} · si passa con ${o.soglia}`}</div>
        <div class="ascii-arte cn-scritta"></div><div class="cn-nota"></div></div>`, 'CLIC O INVIO PER CONTINUARE');
    const { $, el, fx, au } = c;
    const cif = String(Math.max(0, Math.min(99, Math.round(o.valore || 0)))).padStart(2, '0').split('');
    const caselle = [...el.querySelectorAll('.vt-c')];
    (async () => {
      fx.pioggia = .18;
      await c.log(lab ? ['> g++ -Wall -Wextra su ogni problema ........ OK', '> esecuzione dei test nascosti ........', '> controllo della memoria ........', '> calcolo del voto ........']
        : ['> correzione automatica ........', '> confronto con le risposte del docente ........', '> calcolo del punteggio ........']);
      if (c.finito) return;
      // la slot machine
      au?.tamburo(1.75);
      const ferme = [false, false], t0 = performance.now();
      const gira = () => {
        caselle.forEach((cs, i) => { if (!ferme[i]) cs.innerHTML = Ascii.html(Ascii.scrivi(String(Math.floor(Math.random() * 10)))); });
        if (!ferme[1] && !c.finito) setTimeout(gira, 55);
      };
      gira();
      await dorme(1100);
      ferme[0] = true; caselle[0].innerHTML = Ascii.html(Ascii.scrivi(cif[0])); caselle[0].classList.add('ferma'); au?.cassa();
      await dorme(650);
      ferme[1] = true; caselle[1].innerHTML = Ascii.html(Ascii.scrivi(cif[1])); caselle[1].classList.add('ferma');
      if (c.finito) return;
      const [x, y] = c.centro('.vt-cifre');
      if (o.superato) {
        au?.colpo(['D3', 'A3', 'D4', 'F#4', 'A4']);
        c.flash(o.lode ? 'oro' : ''); c.scossa();
        fx.onda(x, y, 1100); setTimeout(() => fx.onda(x, y, 700), 140); fx.coriandoli(240);
        await decritta($('.cn-scritta'), 'PROMOSSO', 480);
        au?.fanfara();
        if (o.lode) {
          await dorme(450);
          au?.colpo(['A3', 'E4', 'A4', 'C#5', 'E5', 'A5']); c.flash('oro');
          fx.monete(200); fx.esplodi(x, y, 220, ['#ffd447', '#fff3b0', '#ffffff']);
          el.classList.add('con-lode');
          await decritta($('.cn-scritta'), 'E LODE!', 420);
          au?.fanfara(['A5', 'C#6', 'E6', 'A6', 'E6', 'A6'], .09);
        }
      } else {
        au?.cassa(); au?.triste();
        el.classList.add('spento');
        await decritta($('.cn-scritta'), 'NON ANCORA', 520);
      }
      await scrivi($('.cn-nota'), o.nota || '', 15);
      c.fatto();
    })();
    return c.chiuso;
  }

  /* ================================================================ SERIE DI FUOCO
     o = { giorni, record, frase, audio }: fiamme in pixel dal basso, il numero dei giorni timbrato */
  function fiamma(o) {
    const c = apri(o, 'falo', `${o.giorni} giorni di fila`, `<div class="cn-centro">
        <div class="ascii-arte cn-numero fm-numero"></div><div class="ascii-arte cn-scritta"></div><div class="cn-titolo"></div><div class="cn-nota"></div></div>`, 'CLIC O INVIO PER CONTINUARE');
    const { $, fx, au } = c;
    (async () => {
      fx.pioggia = 0; fx.fuoco(true);
      au?.fuoco(5);
      await dorme(900);
      if (c.finito) return;
      au?.colpo(['A2', 'E3', 'A3', 'C#4', 'E4']);
      c.flash('arancio'); c.scossa();
      $('.fm-numero').innerHTML = Ascii.html(Ascii.scrivi(String(o.giorni)));
      $('.fm-numero').classList.add('timbro');
      const [x, y] = c.centro('.fm-numero');
      fx.onda(x, y, 900); fx.esplodi(x, y, 160, ['#ffd447', '#ff8a00', '#ff3b1f', '#ffffff']);
      await dorme(300);
      await decritta($('.cn-scritta'), 'GIORNI DI FILA', 520);
      au?.fanfara(['A4', 'C#5', 'E5', 'A5', 'E5', 'A5'], .1);
      await scrivi($('.cn-titolo'), o.record ? 'Nuovo record personale!' : 'La serie è in fiamme', 24);
      await scrivi($('.cn-nota'), o.frase || '', 15);
      c.fatto();
    })();
    return c.chiuso;
  }

  /* ================================================================ NELLA PUNTATA PRECEDENTE
     primo avvio del giorno: riassunto di ieri in stile serie TV, poi la puntata di oggi.
     o = { nome, ieri: { domande, giuste, orale, esercizi, xp }, serie, giorni (all'appello, o null),
           episodio, oggi: { argomento, obiettivo } | null, svg, audio } */
  function buongiorno(o) {
    const i = o.ieri || {};
    const voci = [['domande al quiz', i.domande], ['risposte giuste', i.giuste], ['domande d\'orale', i.orale], ['esercizi completati', i.esercizi], ['XP guadagnati', i.xp]]
      .filter(([, v]) => v > 0);
    const c = apri(o, 'puntata', 'Nella puntata precedente', `<div class="pt-tv"></div><div class="cn-centro">
        <div class="pt-sopra"></div>
        <div class="pt-voci">${voci.map(([t]) => `<div class="pt-voce"><b>0</b><span>${t}</span></div>`).join('')}</div>
        <div class="ascii-arte cn-scritta"></div><div class="cn-titolo"></div>
        <div class="cn-palco"><div class="cn-bit">${o.svg || ''}</div></div><div class="cn-nota"></div></div>`, 'CLIC O INVIO: SI COMINCIA');
    const { $, el, fx, au } = c;
    (async () => {
      fx.pioggia = .05;
      au?.sweep(false, .4);
      await dorme(350);
      await scrivi($('.pt-sopra'), voci.length ? 'NELLA PUNTATA PRECEDENTE…' : 'PREVIOUSLY ON PROGRAMMAZIONE 2…', 40);
      for (const [k, nodo] of [...el.querySelectorAll('.pt-voce')].entries()) {
        if (c.finito) return;
        nodo.classList.add('vis');
        const fine = voci[k][1], b = nodo.querySelector('b');
        for (let s = 0; s <= 14; s++) { b.textContent = Math.round(fine * s / 14).toLocaleString('it-IT'); if (s % 3 === 0) au?.bip('A6', .02, .012); await dorme(28); }
        au?.cassa(.35);
        await dorme(160);
      }
      if (!voci.length) { $('.cn-titolo').textContent = 'Ieri niente studio. Oggi si recupera.'; }
      await dorme(500);
      if (c.finito) return;
      el.classList.add('cambio');                     // la «sigla»: lampo, scossa e titolo della puntata
      au?.colpo(['E3', 'B3', 'E4', 'G#4', 'B4']);
      c.flash(); c.scossa();
      const [x, y] = c.centro('.cn-scritta');
      fx.onda(x, y, 1000); fx.esplodi(x, y, 140); fx.pioggia = .3;
      await decritta($('.cn-scritta'), 'EPISODIO ' + (o.episodio || 1), 520);
      au?.fanfara(['E5', 'G#5', 'B5', 'E6'], .1);
      await scrivi($('.cn-titolo'), o.oggi ? 'Oggi: ' + o.oggi.argomento : (o.nome ? 'Buongiorno, ' + o.nome : 'Buongiorno'), 22);
      $('.cn-palco').classList.add('vis', 'festa');
      const pezzi = [];
      if (o.giorni > 0) pezzi.push(`${o.giorni === 1 ? 'Manca 1 giorno' : 'Mancano ' + o.giorni + ' giorni'} all'appello.`);
      if (o.serie > 1) pezzi.push(`Serie: ${o.serie} giorni di fila, non spezzarla.`);
      if (o.oggi?.obiettivo) pezzi.push('Obiettivo: ' + o.oggi.obiettivo + '.');
      await scrivi($('.cn-nota'), pezzi.join(' '), 14);
      c.fatto();
    })();
    return c.chiuso;
  }

  /* ================================================================ IL FILM DI BIT
     o = { nome, studente, stadi: [{ svg, nome, livello, data, raggiunto }], dati: [[etichetta, valore]], audio }
     viaggio tra le stelle: ogni stadio arriva e si accende con la sua data, poi i titoli di coda */
  function viaggio(o) {
    const c = apri(o, 'film', 'Il film di ' + (o.nome || 'Bit'), `<div class="cn-centro">
        <div class="ascii-arte cn-scritta"></div><div class="cn-titolo"></div>
        <div class="fl-stadi">${o.stadi.map(s => `<div class="fl-stadio ${s.raggiunto ? '' : 'buio'}"><div class="fl-bit">${s.svg}</div>
          <b>${s.raggiunto ? s.nome : '???'}</b><span>${s.raggiunto ? (s.data || 'Lv ' + s.livello) : 'Lv ' + s.livello}</span></div>`).join('')}</div>
        <div class="cn-nota"></div></div>
        <div class="fl-coda"><div class="fl-rullo"></div></div>`, 'CLIC O INVIO PER USCIRE');
    const { $, el, fx, au } = c;
    (async () => {
      fx.pioggia = 0; fx.stelle(3);
      au?.carica(1.6);
      await dorme(900);
      await decritta($('.cn-scritta'), 'IL VIAGGIO', 700);
      await scrivi($('.cn-titolo'), `di ${o.nome || 'Bit'}`, 40);
      fx.stelle(1);
      const nodi = [...el.querySelectorAll('.fl-stadio')];
      for (const [k, n] of nodi.entries()) {
        if (c.finito) return;
        n.classList.add('vis');
        if (o.stadi[k].raggiunto) {
          au?.bip(['C5', 'E5', 'G5', 'C6', 'E6', 'G6', 'C7'][k] || 'C7', .12, .03);
          const r = n.getBoundingClientRect(); fx.esplodi(r.left + r.width / 2, r.top + r.height / 3, 40);
        } else au?.bip('C3', .1, .02, 'triangle');
        await dorme(o.stadi[k].raggiunto ? 650 : 320);
      }
      const ultimo = [...o.stadi].reverse().find(s => s.raggiunto);
      au?.colpo(['C3', 'G3', 'C4', 'E4', 'G4']); c.flash();
      const [x, y] = c.centro('.fl-stadi'); fx.onda(x, y, 1100); fx.stelle(5);
      await scrivi($('.cn-nota'), ultimo ? `Oggi è un ${ultimo.nome}. ${o.stadi.some(s => !s.raggiunto) ? 'Il resto del viaggio è ancora da scrivere.' : 'Il viaggio è completo.'}` : '', 18);
      await dorme(1600);
      if (c.finito) return;
      // titoli di coda
      el.classList.add('coda');
      au?.fanfara(['C5', 'G5', 'E5', 'C6'], .3);
      fx.stelle(.6);
      $('.fl-rullo').innerHTML = [['', 'IL VIAGGIO DI ' + (o.nome || 'BIT').toUpperCase()], ['un film di', o.studente || 'te'],
        ['protagonista', o.nome || 'Bit'], ...(o.dati || []), ['musica', 'Colonna sonora originale, generata dal vivo'],
        ['effetti speciali', 'g++ -Wall -Wextra'], ['', 'Nessun puntatore è stato maltrattato'], ['', 'durante le riprese.'], ['', 'FINE?']]
        .map(([a, b]) => `<div class="fl-riga">${a ? `<small>${a}</small>` : ''}<b>${String(b).replace(/[<>&]/g, '')}</b></div>`).join('');
      await dorme(12500);
      c.fatto();
    })();
    return c.chiuso;
  }

  /* ================================================================ ESERCIZIO SUPERATO
     o = { titolo, tipo, codice (testo del tuo programma), svg, audio }
     il tuo codice scorre veloce, il compilatore dà via libera, timbro verde */
  function compilato(o) {
    const righe = String(o.codice || '').split('\n').filter(r => r.trim()).slice(0, 60);
    const c = apri(o, 'superato', 'Esercizio superato', `<div class="sp-codice"><pre></pre></div><div class="cn-centro">
        <div class="sp-esito"></div><div class="ascii-arte cn-scritta"></div><div class="cn-titolo"></div>
        <div class="cn-palco"><div class="cn-bit">${o.svg || ''}</div></div></div>`, 'CLIC O INVIO PER CONTINUARE');
    const { $, el, fx, au } = c;
    (async () => {
      fx.pioggia = .15;
      const pre = $('.sp-codice pre');
      au?.carica(1);
      for (const r of righe.length ? righe : ['int main() {', '    // ...', '}']) {   // il codice che sfila
        if (c.finito) return;
        pre.textContent += r.replace(/\t/g, '    ') + '\n'; pre.scrollTop = pre.scrollHeight;
        await dorme(Math.max(8, 700 / Math.max(1, righe.length)));
      }
      await scrivi($('.sp-esito'), '$ g++ -Wall -Wextra ... 0 errori, 0 avvisi  [OK]', 12);
      el.classList.add('via-codice');
      await dorme(250);
      if (c.finito) return;
      au?.colpo(['G3', 'D4', 'G4', 'B4', 'D5']);
      c.flash('verde'); c.scossa();
      const [x, y] = c.centro('.cn-scritta');
      fx.onda(x, y, 1000); fx.esplodi(x, y, 200, ['#33ff99', '#b6ff3b', '#ffffff', `rgb(${rgbTema()})`]); fx.coriandoli(120);
      await decritta($('.cn-scritta'), o.tipo === 'lab' || o.tipo === 'esame' ? 'LABORATORIO OK' : 'SUPERATO', 480);
      au?.fanfara(['G5', 'B5', 'D6', 'G6'], .09);
      $('.cn-palco').classList.add('vis', 'festa');
      await scrivi($('.cn-titolo'), o.titolo || '', 20);
      c.fatto();
    })();
    return c.chiuso;
  }

  /* ================================================================ SALVASCHERMO
     o = { svg, frasi: [..], orologio: true }: stelle, Bit che galleggia, una frase ogni 7 s.
     Si chiude con qualunque tasto o movimento del mouse. */
  function salvaschermo(o) {
    document.querySelector('.cinema')?.remove();
    const el = document.createElement('div');
    el.className = 'cinema schermo';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Salvaschermo');
    el.innerHTML = `<canvas></canvas><div class="ss-ora"></div><div class="ss-bit">${o.svg || ''}</div><div class="ss-frase"></div>
      <div class="cn-continua vis">[ MUOVI IL MOUSE O PREMI UN TASTO ]</div>`;
    document.body.appendChild(el);
    const fx = scena(el.querySelector('canvas')); fx.pioggia = 0; fx.stelle(.7);
    o.audio?.abbassa?.();
    const ora = () => { el.querySelector('.ss-ora').textContent = new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }); };
    let k = 0;
    const frase = () => { const f = el.querySelector('.ss-frase'); f.classList.remove('vis'); setTimeout(() => { f.textContent = (o.frasi || [])[k++ % Math.max(1, (o.frasi || []).length)] || ''; f.classList.add('vis'); }, 400); };
    ora(); frase();
    const t1 = setInterval(ora, 10000), t2 = setInterval(frase, 7000);
    return new Promise(fine => {
      const t0 = performance.now();
      const chiudi = ev => {
        if (ev.type === 'mousemove' && performance.now() - t0 < 800) return;   // il movimento che l'ha appena aperto non conta
        ['keydown', 'mousedown', 'mousemove', 'wheel'].forEach(t => removeEventListener(t, chiudi, true));
        clearInterval(t1); clearInterval(t2); o.audio?.rialza?.();
        el.classList.add('via'); setTimeout(() => { fx.ferma(); el.remove(); fine(); }, 450);
      };
      ['keydown', 'mousedown', 'mousemove', 'wheel'].forEach(t => addEventListener(t, chiudi, true));
    });
  }

  window.Cinema = { livello, vestito, rabbia, traguardo, missioni, voto, fiamma, buongiorno, viaggio, compilato, salvaschermo, suoni };
})();
