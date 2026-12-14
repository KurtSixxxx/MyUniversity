/* =====================================================================
   Allenatore Prog2 — musica
   ---------------------------------------------------------------------
   Tre sorgenti, una alla volta:
   • Colonna sonora originale: brani generati dal vivo con Web Audio
     (nessun file audio, nessun diritto d'autore di terzi). Sette brani:
     «Concentrazione» (lo-fi), «Codice notturno» (synthwave), «Deep focus»
     (ambient), «Save Point» (valzer FM), «Pioggia di pixel» (kalimba),
     «Loop infinito» (marimbe a fase), «Biblioteca dei bit» (chip-hop).
     Gli accordi sono fissi, i dettagli cambiano a ogni giro.
   • Spotify: lettore ufficiale incorporato (iFrame API). Con l'accesso
     a Spotify fatto nel lettore si sentono i brani interi.
   • YouTube: lettore ufficiale (IFrame API) ridotto a una miniatura:
     si ascolta la playlist in sottofondo mentre si studia.
   Condiviso tra app per PC e versione per telefono.
   ===================================================================== */
(function () {
  'use strict';

  /* ================================================================ motore della colonna sonora */
  const hz = n => { const m = /^([A-G])([#b]?)(-?\d)$/.exec(n); const b = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 }[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); return 440 * Math.pow(2, (b + (+m[3] - 4) * 12) / 12); };
  const caso = a => a[Math.floor(Math.random() * a.length)];
  const m = s => s.trim().split(/\s+/).map(x => x === '.' ? null : x);          // 'G5 . . Bb5' -> ['G5', null, null, 'Bb5']
  const su = (n, k = 1) => n.replace(/(-?\d)$/, d => +d + k);                  // la stessa nota k ottave sopra
  const lungo = (riga, s, max) => { let k = 1; while (s + k < riga.length && !riga[s + k] && k < max) k++; return k; };   // passi fino alla nota dopo

  const BRANI = [
    { nome: 'Concentrazione', genere: 'lo-fi', bpm: 76, swing: .58, battute: 1,
      accordi: [['D3', 'F3', 'A3', 'C4', 'E4'], ['Bb2', 'D3', 'F3', 'A3'], ['F2', 'A2', 'C3', 'E3', 'G3'], ['C3', 'E3', 'G3', 'A3']],
      bassi: ['D2', 'Bb1', 'F1', 'A1'], scala: ['D4', 'F4', 'G4', 'A4', 'C5', 'D5', 'F5'] },
    { nome: 'Codice notturno', genere: 'synthwave', bpm: 104, swing: .5, battute: 1,
      accordi: [['D3', 'F3', 'A3', 'D4'], ['Bb2', 'D3', 'F3', 'Bb3'], ['F2', 'A2', 'C3', 'F3'], ['C3', 'E3', 'G3', 'C4']],
      bassi: ['D2', 'Bb1', 'F1', 'C2'], scala: ['D5', 'E5', 'F5', 'A5', 'C6'] },
    { nome: 'Deep focus', genere: 'ambient', bpm: 60, swing: .5, battute: 2,
      accordi: [['D3', 'A3', 'E4', 'F4'], ['Bb2', 'F3', 'A3', 'D4'], ['G2', 'D3', 'F3', 'A3', 'Bb3'], ['A2', 'E3', 'G3', 'D4']],
      bassi: ['D2', 'Bb1', 'G1', 'A1'], scala: ['A5', 'C6', 'D6', 'E6', 'F6', 'A6'] },
    /* --- brani nuovi (2026-12): ognuno ha strumenti, tonalità e ritmo suoi,
       per non somigliare a «Concentrazione» e «Deep focus». Melodie scritte a mano:
       una stringa per battuta, una nota per passo, «.» = pausa. */
    { nome: 'Save Point', genere: 'savepoint', descr: 'valzer da sala di salvataggio', bpm: 72, swing: .5, battute: 2, passi: 12,
      accordi: [['Eb3', 'G3', 'Bb3', 'D4'], ['C3', 'Eb3', 'G3', 'Bb3', 'D4'], ['Ab2', 'C3', 'Eb3', 'G3', 'C4'], ['Bb2', 'Eb3', 'F3', 'Ab3']],
      bassi: ['Eb2', 'C2', 'Ab1', 'Bb1'],
      melodie: [m('G5 . . . Bb5 . . . D6 . . .'), m('C6 . . . Bb5 . . . G5 . . .'), m('G5 . . . Eb6 . . . D6 . . .'), m('C6 . . . . . Bb5 . . . . .'),
                m('C6 . . . Eb6 . . . G6 . . .'), m('F6 . . . Eb6 . . . D6 . C6 .'), m('Bb5 . . . C6 . . . D6 . . .'), m('F6 . . . . . D6 . . . . .')] },
    { nome: 'Pioggia di pixel', genere: 'pioggia', descr: 'kalimba e pioggia', bpm: 84, swing: .54, battute: 2,
      accordi: [['A2', 'E3', 'G3', 'B3', 'C4'], ['F2', 'C3', 'E3', 'A3'], ['D3', 'F3', 'A3', 'C4', 'E4'], ['E3', 'G3', 'B3', 'D4']],
      bassi: ['A1', 'F1', 'D2', 'E2'],
      melodie: [m('E5 . . A5 . . G5 . . . E5 . D5 . . .'), m('C5 . . . E5 . . . D5 . . . . . . .'), m('A5 . . C6 . . A5 . G5 . . . E5 . . .'), m('G5 . . . . . E5 . . . . . . . . .'),
                m('D5 . . E5 . . G5 . A5 . . . G5 . E5 .'), m('D5 . . . . . C5 . . . . . . . . .'), m('B4 . . D5 . . E5 . G5 . . . B5 . . .'), m('A5 . . . G5 . . . E5 . . . . . . .')] },
    { nome: 'Loop infinito', genere: 'loop', descr: 'minimalismo a due marimbe', bpm: 100, swing: .5, battute: 4,
      accordi: [['E3', 'G#3', 'B3', 'D#4', 'F#4'], ['C#3', 'E3', 'G#3', 'B3', 'D#4'], ['A2', 'E3', 'G#3', 'C#4'], ['B2', 'E3', 'F#3', 'A#3']],
      bassi: ['E1', 'C#2', 'A1', 'B1'],
      giro: ['E5', 'B5', 'F#5', 'B5', 'G#5', 'C#6', 'B5', 'F#5', 'A#5', 'B5', 'G#5', 'D#6'] },
    { nome: 'Biblioteca dei bit', genere: 'biblio', descr: 'chip-hop', bpm: 86, swing: .6, battute: 1, vinile: true,
      accordi: [['G3', 'Bb3', 'D4', 'F4', 'A4'], ['C3', 'E3', 'Bb3', 'D4'], ['Eb3', 'G3', 'Bb3', 'D4'], ['D3', 'F#3', 'A3', 'C4']],
      bassi: ['G1', 'C2', 'Eb2', 'D2'],
      melodie: [m('D5 . F5 . G5 . . A5 . . Bb5 . A5 . F5 .'), m('G5 . . . E5 . . . D5 . . . . . . .'), m('Bb4 . D5 . F5 . . G5 . . F5 . D5 . . .'), m('C5 . . . A4 . . . . . . . . . . .')] },
  ];
  /* tema del Guardaroba: musica «da ascensore» (bossa morbida con vibrafono), originale, fuori dall'elenco del lettore */
  const TEMA_GUARDAROBA = { nome: 'Guardaroba', genere: 'bossa', bpm: 104, swing: .54, battute: 1,
    accordi: [['A3', 'C4', 'E4', 'F4'], ['F3', 'A3', 'C4', 'D4'], ['F3', 'Bb3', 'D4', 'G4'], ['E3', 'G3', 'Bb3', 'C4']],
    bassi: ['F2', 'D2', 'G2', 'C2'], quinte: ['C3', 'A2', 'D3', 'G2'],
    melodie: [m('A5 . C6 . E6 . . D6 C6 . A5 . G5 . . .'), m('F5 . A5 . C6 . . A5 D6 . C6 . A5 . . .'),
              m('Bb5 . D6 . F6 . . E6 D6 . Bb5 . G5 . A5 Bb5'), m('C6 . . Bb5 A5 . G5 . E5 . G5 . . . . .'),
              m('C6 . A5 . F5 . A5 C6 E6 . . . D6 . C6 .'), m('D6 . . C6 A5 . F5 . A5 . . . G5 . F5 .'),
              m('G5 . Bb5 . D6 . F6 . E6 . D6 . C6 . Bb5 .'), m('A5 . G5 . E5 . C5 . . . . . . . . .')] };

  class MotoreColonna {
    constructor(ctx, uscita) {
      this.ctx = ctx; const c = ctx; this.uscita = uscita;
      const n = Math.floor(c.sampleRate * 2.8), imp = c.createBuffer(2, n, c.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const d = imp.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.8); }
      this.impulso = imp;
      this.catena();
      const r = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), rd = r.getChannelData(0);
      for (let i = 0; i < rd.length; i++) rd[i] = Math.random() * 2 - 1;
      this.rumore = r;
      this.timer = null; this.brano = null;
      // onde a impulso (12,5% e 25%): il timbro «NES», diverso dall'onda quadra
      const impulso = d => { const N = 48, re = new Float32Array(N), im = new Float32Array(N);
        for (let k = 1; k < N; k++) re[k] = 2 * Math.sin(Math.PI * k * d) / (Math.PI * k);
        return c.createPeriodicWave(re, im); };
      this.onde = { pulse12: impulso(.125), pulse25: impulso(.25) };
    }
    /* bus + riverbero + eco. Ogni nota si attacca alla catena del momento: allo stop la catena
       vecchia sfuma in 60 ms e viene staccata, così non resta nessuna coda (note lunghe, eco, riverbero). */
    catena() {
      const c = this.ctx;
      this.bus = c.createGain(); this.bus.gain.value = .8; this.bus.connect(this.uscita);
      this.riv = c.createConvolver(); this.riv.buffer = this.impulso;
      const rg = c.createGain(); rg.gain.value = .35; this.riv.connect(rg).connect(this.bus);
      this.eco = c.createDelay(1.5);
      const fb = c.createGain(); fb.gain.value = .33; const eo = c.createGain(); eo.gain.value = .3;
      this.eco.connect(fb).connect(this.eco); this.eco.connect(eo).connect(this.bus); eo.connect(this.riv);
    }
    sfumaCatena(secondi = .06) {
      const vecchio = this.bus, t = this.ctx.currentTime;
      vecchio.gain.cancelScheduledValues(t); vecchio.gain.setValueAtTime(vecchio.gain.value, t); vecchio.gain.linearRampToValueAtTime(0, t + secondi);
      setTimeout(() => { try { vecchio.disconnect(); } catch (e) { /* già staccato */ } }, secondi * 1000 + 80);
      this.catena();
    }
    /* collega un nodo al bus passando da un pannello stereo (se c'è) */
    alBus(nodo, pan) {
      if (pan && this.ctx.createStereoPanner) { const p = this.ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); nodo.connect(p).connect(this.bus); }
      else nodo.connect(this.bus);
    }
    voce({ note, t, dur, tipo = 'sawtooth', scordo = 6, vol = .1, att = .01, ril = .3, f0 = 2000, f1 = null, q = .8, riv = .25, eco = 0, vib = 0, pan = 0 }) {
      const c = this.ctx, filt = c.createBiquadFilter(), env = c.createGain();
      filt.type = 'lowpass'; filt.Q.value = q; filt.frequency.setValueAtTime(f0, t);
      if (f1 != null) filt.frequency.exponentialRampToValueAtTime(f1, t + dur);
      env.gain.setValueAtTime(0, t); env.gain.linearRampToValueAtTime(vol, t + att);
      env.gain.setValueAtTime(vol, t + Math.max(att, dur - ril)); env.gain.linearRampToValueAtTime(0, t + dur);
      filt.connect(env); this.alBus(env, pan);
      if (riv) { const s = c.createGain(); s.gain.value = riv; env.connect(s).connect(this.riv); }
      if (eco) { const s = c.createGain(); s.gain.value = eco; env.connect(s).connect(this.eco); }
      let lfo = null;   // vibrato che entra dopo l'attacco, come un cantante
      if (vib) { lfo = c.createGain(); lfo.gain.setValueAtTime(0, t); lfo.gain.linearRampToValueAtTime(vib, t + Math.min(.25, dur * .6));
        const o = c.createOscillator(); o.frequency.value = 5.2; o.connect(lfo); o.start(t); o.stop(t + dur + .05); }
      for (const nota of note) {
        const f = typeof nota === 'number' ? nota : hz(nota);
        for (const d of scordo ? [-scordo, scordo] : [0]) {
          const o = c.createOscillator(); if (this.onde[tipo]) o.setPeriodicWave(this.onde[tipo]); else o.type = tipo;
          o.frequency.value = f; o.detune.value = d; if (lfo) lfo.connect(o.detune);
          o.connect(filt); o.start(t); o.stop(t + dur + .05);
        }
      }
    }
    /* FM a due operatori: piano elettrico (rapporto 1), carillon e campanelle (3.5-4), kalimba (5.4), marimba (4, indice alto e brevissimo) */
    fm({ nota, t, dur, rapporto = 2, indice = 2, decIndice = .2, vol = .05, att = .003, riv = .3, eco = 0, pan = 0, trem = 0 }) {
      const c = this.ctx, f = typeof nota === 'number' ? nota : hz(nota);
      const car = c.createOscillator(), mod = c.createOscillator(), mg = c.createGain(), env = c.createGain();
      car.frequency.value = f; mod.frequency.value = f * rapporto;
      mg.gain.setValueAtTime(f * indice, t); mg.gain.exponentialRampToValueAtTime(Math.max(.5, f * indice * .03), t + decIndice);
      mod.connect(mg).connect(car.frequency);
      env.gain.setValueAtTime(0, t); env.gain.linearRampToValueAtTime(vol, t + att); env.gain.exponentialRampToValueAtTime(.0005, t + dur);
      let fine = env;
      if (trem) {   // tremolo del vibrafono: il volume ondeggia 5 volte al secondo
        fine = c.createGain(); const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 5.5; lg.gain.value = trem;
        lfo.connect(lg).connect(fine.gain); env.connect(fine); lfo.start(t); lfo.stop(t + dur + .05);
      }
      car.connect(env); this.alBus(fine, pan);
      if (riv) { const s = c.createGain(); s.gain.value = riv; fine.connect(s).connect(this.riv); }
      if (eco) { const s = c.createGain(); s.gain.value = eco; fine.connect(s).connect(this.eco); }
      car.start(t); mod.start(t); car.stop(t + dur + .05); mod.stop(t + dur + .05);
    }
    colpo(t, { f = 1800, q = 1, dur = .15, vol = .2, tipo = 'bandpass', riv = .1 }) {
      const c = this.ctx, s = c.createBufferSource(); s.buffer = this.rumore;
      s.playbackRate.value = .8 + Math.random() * .4;
      const fl = c.createBiquadFilter(); fl.type = tipo; fl.frequency.value = f; fl.Q.value = q;
      const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
      s.connect(fl).connect(g).connect(this.bus);
      if (riv) { const r = c.createGain(); r.gain.value = riv; g.connect(r).connect(this.riv); }
      s.start(t, Math.random()); s.stop(t + dur + .02);
    }
    cassa(t, vol = .55) {
      const c = this.ctx, o = c.createOscillator(), g = c.createGain();
      o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + .18);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + .35);
      o.connect(g).connect(this.bus); o.start(t); o.stop(t + .4);
    }
    fruscio(on) {   // il crepitio del vinile del brano lo-fi
      if (this._vinile) { try { this._vinile.stop(); } catch (e) { /* già fermo */ } this._vinile = null; }
      if (!on) return;
      const c = this.ctx, s = c.createBufferSource(); s.buffer = this.rumore; s.loop = true; s.playbackRate.value = .5;
      const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 3500;
      const g = c.createGain(); g.gain.value = .012;
      s.connect(f).connect(g).connect(this.bus); s.start(); this._vinile = s;
    }
    pioggia(on) {   // pioggia: rumore filtrato in due strati (fruscio e rombo lontano) che respira piano
      if (this._pioggia) { this._pioggia.forEach(s => { try { s.stop(); } catch (e) { /* già ferma */ } }); this._pioggia = null; }
      if (!on) return;
      const c = this.ctx, strato = (tipo, f, q, vol, rate) => {
        const s = c.createBufferSource(); s.buffer = this.rumore; s.loop = true; s.playbackRate.value = rate;
        const fl = c.createBiquadFilter(); fl.type = tipo; fl.frequency.value = f; fl.Q.value = q;
        const g = c.createGain(); g.gain.value = vol;
        const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = .07 + Math.random() * .05; lg.gain.value = vol * .35;
        lfo.connect(lg).connect(g.gain); lfo.start();
        s.connect(fl).connect(g).connect(this.bus); s.start(0, Math.random() * 1.5);
        return [s, lfo];
      };
      this._pioggia = [...strato('bandpass', 2400, .45, .022, 1), ...strato('lowpass', 380, .3, .03, .6)];
    }
    avviaBrano(b, indice = -1) {   // anche brani fuori dall'elenco (il tema del Guardaroba)
      this.ferma();
      this.brano = b; this.indice = indice;
      this.passo = 0; this.prossimo = this.ctx.currentTime + .08;
      this.fruscio(b.genere === 'lo-fi' || !!b.vinile);
      this.pioggia(b.genere === 'pioggia');
      this.timer = setInterval(() => this.programma(), 25);
    }
    avvia(i) { this.avviaBrano(BRANI[i] || BRANI[0], BRANI[i] ? i : 0); }
    ferma() { clearInterval(this.timer); this.timer = null; this.sfumaCatena(); this.fruscio(false); this.pioggia(false); }
    programma() {
      const B = this.brano, sed = 60 / B.bpm / 4;
      while (this.prossimo < this.ctx.currentTime + .15) {
        const N = B.passi || 16, p = this.passo, inBattuta = p % N, battuta = Math.floor(p / N);
        const k = Math.floor(battuta / B.battute) % B.accordi.length;
        const swing = inBattuta % 2 ? (B.swing - .5) * 2 * sed : 0;
        this.suonaPasso(B, k, inBattuta, battuta, this.prossimo + swing, sed);
        this.prossimo += sed; this.passo++;
      }
    }
    suonaPasso(B, k, s, battuta, t, sed) {
      const acc = B.accordi[k], basso = B.bassi[k], inizioAcc = s === 0 && battuta % B.battute === 0;
      const durAcc = (B.passi || 16) * sed * B.battute;
      if (B.genere === 'lo-fi') {
        if (s === 0) this.voce({ note: acc, t, dur: sed * 9, tipo: 'triangle', scordo: 4, vol: .035, att: .02, ril: 1, f0: 1600, f1: 700, riv: .35 });
        if (s === 10 && Math.random() < .7) this.voce({ note: acc.slice(1), t, dur: sed * 6, tipo: 'triangle', scordo: 4, vol: .026, att: .02, ril: .8, f0: 1400, riv: .35 });
        if (s === 0 || s === 7 || s === 10) this.voce({ note: [basso], t, dur: sed * (s === 0 ? 6 : 3), tipo: 'sine', scordo: 0, vol: .2, att: .01, ril: .3, f0: 500, riv: 0 });
        if (s === 0 || s === 7 || (s === 10 && Math.random() < .5)) this.cassa(t, .38);
        if (s === 4 || s === 12) this.colpo(t, { f: 1700, q: .7, dur: .18, vol: .09, riv: .2 });
        if (s % 2 === 0) this.colpo(t, { f: 8000, q: 1.5, dur: .04, vol: .02 + Math.random() * .025, tipo: 'highpass', riv: 0 });
        if (Math.random() < .16 && s % 2 === 0) this.voce({ note: [caso(B.scala)], t, dur: sed * 3, tipo: 'sine', scordo: 0, vol: .045, att: .01, ril: .5, f0: 3000, riv: .3, eco: .5 });
      } else if (B.genere === 'synthwave') {
        if (s === 0) this.voce({ note: acc, t, dur: sed * 16, tipo: 'sawtooth', scordo: 9, vol: .022, att: .25, ril: .6, f0: 1300, f1: 2200, riv: .5 });
        if (s % 2 === 0) this.voce({ note: [s % 4 === 0 ? basso : basso.replace(/\d/, d => +d + 1)], t, dur: sed * 1.8, tipo: 'sawtooth', scordo: 3, vol: .07, att: .005, ril: .1, f0: 700, f1: 160, q: 4, riv: 0 });
        const nota = acc[[0, 1, 2, 3, 2, 1][s % 6] % acc.length].replace(/\d/, d => +d + 2);
        this.voce({ note: [nota], t, dur: sed * .8, tipo: 'square', scordo: 2, vol: .018, att: .003, ril: .08, f0: 3200, f1: 1200, riv: .2, eco: .6 });
        if (s % 4 === 0) this.cassa(t, .5);
        if (s === 4 || s === 12) this.colpo(t, { f: 1500, q: .6, dur: .3, vol: .12, riv: .55 });
        if (s % 4 === 2) this.colpo(t, { f: 9000, q: 1, dur: .05, vol: .03, tipo: 'highpass', riv: 0 });
        if (s === 14 && battuta % 4 === 3) this.voce({ note: [caso(B.scala)], t, dur: sed * 6, tipo: 'square', scordo: 5, vol: .025, att: .05, ril: .8, f0: 2500, riv: .5, eco: .5 });
      } else if (B.genere === 'chip') {   // chiptune: onda quadra, triangolo per il basso, rumore per la batteria
        const su = n => n.replace(/\d/, d => +d + 1);
        if (B.basso8 ? s % 2 === 0 : (s === 0 || s === 6 || s === 8 || s === 14))
          this.voce({ note: [s % 4 === 2 && B.basso8 ? su(basso) : basso], t, dur: sed * (B.basso8 ? 1.6 : 2.6), tipo: 'triangle', scordo: 0, vol: B.potente ? .2 : .15, att: .004, ril: .06, f0: 3000, riv: 0 });
        if (B.arp && s % B.arp === 0) {
          const n = su(acc[(s / B.arp) % acc.length]);
          this.voce({ note: [n], t, dur: sed * B.arp * .85, tipo: B.carillon ? 'triangle' : 'square', scordo: 0, vol: B.morbido ? .014 : B.potente ? .02 : .016, att: .002, ril: .05, f0: B.morbido ? 2200 : 4200, riv: B.carillon ? .35 : .08 });
        }
        const mel = B.melodie[battuta % B.melodie.length][s];
        if (mel >= 0) this.voce({ note: [B.scala[mel]], t, dur: sed * (B.carillon ? 3 : 1.7), tipo: B.carillon ? 'sine' : 'square', scordo: B.carillon ? 0 : 4,
          vol: B.carillon ? .06 : B.potente ? .034 : .03, att: .002, ril: B.carillon ? .9 : .08, f0: B.potente ? 5000 : 3200, riv: B.carillon ? .5 : .18, eco: B.morbido ? .35 : .15 });
        if (B.cassa.includes(s)) this.cassa(t, B.potente ? .5 : .34);
        if (B.rullante.includes(s)) this.colpo(t, { f: B.potente ? 2400 : 1900, q: .8, dur: B.potente ? .14 : .1, vol: B.potente ? .14 : .08, riv: .1 });
        if (s % 2 === 0 && !B.carillon) this.colpo(t, { f: 9500, q: 1.2, dur: .03, vol: B.potente ? .04 : .022, tipo: 'highpass', riv: 0 });
      } else if (B.genere === 'savepoint') {   // valzer in 3/4: basso, «pa-pa» di piano elettrico FM, carillon
        const ciclo = Math.floor(battuta / 8) % 2, riga = B.melodie[battuta % 8];
        if (s === 0) this.voce({ note: [basso], t, dur: sed * 11, tipo: 'triangle', scordo: 0, vol: .13, att: .01, ril: .9, f0: 600, riv: .15 });
        if (s === 4 || s === 8) acc.slice(1).forEach((n, i) => this.fm({ nota: n, t: t + i * .008, dur: sed * 3.4, rapporto: 1, indice: 1.6, decIndice: .25, vol: .03, riv: .35, pan: (i - 1.5) * .15 }));
        const n = riga[s];
        if (n && (ciclo === 0 || s === 0)) this.fm({ nota: ciclo ? su(n, -1) : n, t, dur: 2.2, rapporto: 3.5, indice: 1.1, decIndice: .12, vol: .065, riv: .5, eco: .25 });
        if (ciclo === 1 && s === 6 && battuta % 2 === 0) this.fm({ nota: su(acc[2], 2), t, dur: 1.8, rapporto: 3.5, indice: .9, decIndice: .1, vol: .03, riv: .6, eco: .3, pan: .4 });
        if (s === 4 || s === 8) this.colpo(t, { f: 6500, q: .7, dur: .05, vol: .012, tipo: 'highpass', riv: .1 });
        if (battuta % 16 === 15 && s === 6)   // «partita salvata»: arpeggio di campanelle
          ['Eb6', 'G6', 'Bb6', 'Eb7'].forEach((x, i) => this.fm({ nota: x, t: t + i * sed * .75, dur: 1.4, rapporto: 4, indice: .8, decIndice: .08, vol: .022, riv: .6, eco: .35, pan: -.3 + i * .2 }));
      } else if (B.genere === 'pioggia') {   // pioggia continua, pad tenue, kalimba, batteria a metà tempo
        if (inizioAcc) this.voce({ note: acc, t, dur: durAcc + 1.2, tipo: 'triangle', scordo: 5, vol: .02, att: 1.4, ril: 1.6, f0: 1100, riv: .6 });
        if (s === 0) this.voce({ note: [basso], t, dur: sed * 10, tipo: 'sine', scordo: 0, vol: .17, att: .02, ril: .6, f0: 400, riv: 0 });
        if (s === 10) this.voce({ note: [basso], t, dur: sed * 5, tipo: 'sine', scordo: 0, vol: .11, att: .02, ril: .4, f0: 400, riv: 0 });
        const n = B.melodie[battuta % 8][s];
        if (n) this.fm({ nota: n, t, dur: 1.5, rapporto: 5.4, indice: 1.3, decIndice: .06, vol: .05, riv: .45, eco: .3, pan: s % 2 ? .3 : -.25 });
        if (!n && s % 2 === 0 && Math.random() < .12) this.fm({ nota: su(caso(acc.slice(1)), 2), t, dur: 1.1, rapporto: 5.4, indice: 1, decIndice: .05, vol: .02, riv: .6, eco: .4, pan: Math.random() - .5 });
        if (s === 0) this.cassa(t, .3); if (s === 10) this.cassa(t, .2);
        if (s === 8) this.colpo(t, { f: 1900, q: 6, dur: .06, vol: .07, riv: .25 });
        if (s % 4 === 2) this.colpo(t, { f: 7000, q: 1, dur: .05, vol: .016, tipo: 'highpass', riv: 0 });
        if (Math.random() < .3) this.colpo(t + Math.random() * sed, { f: 4000 + Math.random() * 4000, q: 4, dur: .015, vol: .012 + Math.random() * .012, riv: .2 });   // gocce
        if (battuta % 8 === 7 && s === 14) ['B6', 'E7'].forEach((x, i) => this.voce({ note: [x], t: t + i * sed, dur: sed * 2, tipo: 'triangle', scordo: 0, vol: .02, att: .003, ril: .2, f0: 6000, riv: .4, eco: .5 }));
      } else if (B.genere === 'loop') {   // due marimbe con lo stesso giro: la seconda slitta di una nota ogni 4 battute
        const g = B.giro, p = battuta * 16 + s, sposta = Math.floor(battuta / 4) % g.length;
        if (inizioAcc) {
          this.voce({ note: acc, t, dur: durAcc + 1, tipo: 'triangle', scordo: 3, vol: .017, att: 2, ril: 2, f0: 900, riv: .6 });
          this.voce({ note: [basso], t, dur: durAcc, tipo: 'sine', scordo: 0, vol: .12, att: 1, ril: 1.5, f0: 300, riv: 0 });
        }
        if (s % 2 === 0) {
          const k = p / 2;
          this.fm({ nota: g[k % g.length], t, dur: .55, rapporto: 4, indice: 2, decIndice: .04, vol: .03, riv: .3, pan: -.5 });
          if (battuta >= 4) this.fm({ nota: g[(k + sposta) % g.length], t: t + .004, dur: .55, rapporto: 4, indice: 2, decIndice: .04, vol: .026, riv: .3, pan: .5 });
        }
        if (s % 4 === 0) this.colpo(t, { f: 9000, q: 1, dur: .02, vol: .01, tipo: 'highpass', riv: 0 });
        if (s === 0 && battuta % 4 === 0) this.cassa(t, .16);
      } else if (B.genere === 'biblio') {   // chip-hop: onde a impulso, basso a triangolo, batteria «boom bap»
        const ciclo = Math.floor(battuta / 4) % 2;
        if (s === 0 || s === 7) this.voce({ note: acc.slice(0, 4), t, dur: sed * (s === 0 ? 3 : 2), tipo: 'pulse12', scordo: 0, vol: .012, att: .003, ril: .1, f0: 1900, riv: .25 });
        if (s === 0 || s === 7 || s === 10) this.voce({ note: [s === 10 ? su(basso) : basso], t, dur: sed * (s === 0 ? 5 : 2.5), tipo: 'triangle', scordo: 0, vol: .17, att: .004, ril: .08, f0: 3000, riv: 0 });
        if (s === 0 || s === 10 || (s === 7 && battuta % 2)) this.cassa(t, .42);
        if (s === 4 || s === 12) { this.colpo(t, { f: 1800, q: .9, dur: .12, vol: .11, riv: .15 }); this.voce({ note: ['E4'], t, dur: .05, tipo: 'square', scordo: 0, vol: .025, att: .001, ril: .03, f0: 3000, riv: 0 }); }
        this.colpo(t, { f: 9000, q: 1.3, dur: s === 14 ? .14 : .03, vol: (s % 4 === 2 ? .03 : .016) * (s === 14 ? 1.4 : 1), tipo: 'highpass', riv: 0 });
        const n = B.melodie[battuta % 4][s];
        if (ciclo === 0 && n) this.voce({ note: [n], t, dur: sed * lungo(B.melodie[battuta % 4], s, 4) * .9, tipo: 'pulse25', scordo: 3, vol: .032, att: .004, ril: .08, f0: 2600, riv: .2, eco: .3, vib: 10 });
        if (ciclo === 1 && s % 3 === 0) this.voce({ note: [su(acc[(s / 3) % acc.length], 2)], t, dur: sed * .7, tipo: 'pulse12', scordo: 0, vol: .011, att: .002, ril: .05, f0: 3500, riv: .2, eco: .45, pan: s % 2 ? .35 : -.35 });
      } else if (B.genere === 'bossa') {   // guardaroba, «da ascensore»: basso bossa, rim leggero, spazzole, piano elettrico sincopato, vibrafono
        const quinta = B.quinte[k], riga = B.melodie[battuta % 8];
        if (s === 0 || s === 8) this.voce({ note: [basso], t, dur: sed * 5, tipo: 'triangle', scordo: 0, vol: .17, att: .005, ril: .12, f0: 2000, riv: 0 });
        if (s === 6 || s === 14) this.voce({ note: [quinta], t, dur: sed * 2, tipo: 'triangle', scordo: 0, vol: .14, att: .005, ril: .1, f0: 2000, riv: 0 });
        if ([2, 6, 10, 13].includes(s)) acc.forEach((x, i) => this.fm({ nota: x, t: t + i * .006, dur: sed * (s === 13 ? 2.6 : 1.6), rapporto: 1, indice: 1.4, decIndice: .15, vol: .02, riv: .2, pan: (i - 1.5) * .2 }));
        if ([0, 3, 6, 10, 12].includes(s)) this.colpo(t, { f: 2600, q: 9, dur: .03, vol: .04, riv: .1 });
        this.colpo(t, { f: 5000, q: .6, dur: s % 4 === 2 ? .12 : .06, vol: s % 2 ? .008 : .014, tipo: 'highpass', riv: .1 });   // spazzole
        if (s === 0) this.cassa(t, .2); if (s === 8) this.cassa(t, .14);
        const n = riga[s];
        if (n) this.fm({ nota: su(n, -1), t, dur: sed * lungo(riga, s, 4) + 1, rapporto: 4, indice: .55, decIndice: .25, vol: .07, riv: .45, eco: .15, trem: .35, pan: .15 });
        if (battuta % 8 === 7 && s === 10) ['C6', 'E6', 'G6', 'C7'].forEach((x, i) => this.fm({ nota: x, t: t + i * sed * .5, dur: .9, rapporto: 4, indice: .7, decIndice: .06, vol: .02, riv: .5, eco: .3, pan: -.45 + i * .3 }));
      } else {   // ambient
        if (inizioAcc) {
          this.voce({ note: acc, t, dur: durAcc + 1.5, tipo: 'sawtooth', scordo: 10, vol: .02, att: 2.2, ril: 2.6, f0: 900, f1: 600, riv: .8 });
          this.voce({ note: [basso], t, dur: durAcc + .5, tipo: 'sine', scordo: 0, vol: .12, att: 1.5, ril: 1.5, f0: 400, riv: .2 });
        }
        if (s % 3 === 0 && Math.random() < .28) this.voce({ note: [caso(B.scala)], t, dur: 2.4, tipo: 'sine', scordo: 0, vol: .04, att: .005, ril: 2.2, f0: 5000, riv: .7, eco: .5 });
        if (s === 8 && Math.random() < .4) this.colpo(t, { f: 600, q: .4, dur: 2.5, vol: .02, tipo: 'lowpass', riv: .6 });
      }
    }
  }

  /* ================================================================ link -> identificativi */
  function uriSpotify(link) {
    link = String(link || '').trim();
    if (/^spotify:(playlist|album|track|artist|show|episode):\w+$/.test(link)) return link;
    const m = /open\.spotify\.com\/(?:intl-[a-z-]+\/)?(?:embed\/)?(playlist|album|track|artist|show|episode)\/([A-Za-z0-9]+)/.exec(link);
    return m ? `spotify:${m[1]}:${m[2]}` : null;
  }
  function idYouTube(link) {
    link = String(link || '').trim();
    const lista = /[?&]list=([A-Za-z0-9_-]+)/.exec(link);
    const video = /(?:youtu\.be\/|[?&]v=|\/embed\/|\/shorts\/)([A-Za-z0-9_-]{11})/.exec(link);
    if (!lista && !video) return null;
    return { lista: lista ? lista[1] : null, video: video ? video[1] : null };
  }
  /* indirizzo di YouTube Music per la finestra: con una playlist parte dal primo brano da solo */
  function urlYouTubeMusic(link) {
    const id = idYouTube(link);
    if (!id) return null;
    const p = new URLSearchParams();
    if (id.video) p.set('v', id.video);
    if (id.lista) p.set('list', id.lista);
    return 'https://music.youtube.com/watch?' + p.toString();
  }
  const carica = {};
  function script(src) {
    return carica[src] || (carica[src] = new Promise((ok, no) => {
      const s = document.createElement('script'); s.src = src; s.async = true; s.onerror = () => { delete carica[src]; no(new Error('rete')); };
      document.head.appendChild(s); setTimeout(() => ok(), 0);
    }));
  }

  /* ================================================================ il lettore */
  const SORGENTI = [['colonna', 'Colonna sonora'], ['spotify', 'Spotify'], ['youtube', 'YouTube'], ['nessuna', 'Silenzio']];
  const ESC = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  class Lettore {
    /* opz: { imp: () => impostazioni, salva: parz => void, dock: elemento, mini: [elementi],
              accediSpotify: () => void (solo PC), avviso: testo => void } */
    constructor(opz) {
      this.o = opz; this.ctx = null; this.motore = null; this.suona = false;
      // cancello: mentre l'intro è in scena nessun suono parte (né musica né effetti).
      // Le richieste di play() arrivate nel frattempo partono solo a cancello aperto.
      this.bloccato = !!opz.bloccato; this.inAttesa = false;
      this.spotify = null; this.spotifyPausa = true; this.yt = null; this.ytPronto = false;
      this.costruisciDock();
      this.aggiorna();
    }
    get imp() { return this.o.imp(); }
    get sorgente() { return this.imp.musica_sorgente || 'colonna'; }
    get muto() { return !!this.imp.musica_muto; }
    get volume() { return this.imp.musica_volume ?? 60; }
    /* PC: YouTube suona nella finestra di YouTube Music (predefinito), non nel lettore incorporato */
    get ytFinestra() { return !!this.o.youtubeFinestra && this.imp.youtube_modo !== 'incorporato'; }
    seguiFinestra() {
      if (this.tFinestra) return;
      const giro = async () => {
        let st = { aperta: false };
        try { st = await this.o.youtubeFinestra.stato(); } catch (e) { /* ignorato */ }
        this.ytAperta = !!st.aperta;
        if (!st.aperta) { clearInterval(this.tFinestra); this.tFinestra = null; }
        if (st.consenso && !this.avvisatoConsenso) { this.avvisatoConsenso = true; this.o.avviso?.('Nella finestra di YouTube accetta i cookie (solo la prima volta)'); }
        if (this.sorgente !== 'youtube' || !this.ytFinestra) return;
        const suona = !!st.aperta && !st.pausa && !!st.video;
        const titolo = st.titolo ? st.titolo + (st.autore ? ' · ' + st.autore : '') : (st.pubblicita ? 'YouTube Music · pubblicità' : '');
        if (suona !== this.suona || titolo !== this.ytTitolo) { this.suona = suona; this.ytTitolo = titolo; this.aggiorna(); }
      };
      this.tFinestra = setInterval(giro, 2000); giro();
    }
    salva(p) { this.o.salva(p); }
    blocca() { this.bloccato = true; if (this.suona) { this.pausa(); this.inAttesa = true; } }
    sblocca(riprendi = true) {
      if (!this.bloccato) return;
      this.bloccato = false;
      const parti = this.inAttesa && riprendi; this.inAttesa = false;
      if (parti) this.play();
    }
    segnaAscolto(chiave) {
      const visti = this.imp.brani_ascoltati || [];
      if (!visti.includes(chiave)) this.salva({ brani_ascoltati: [...visti, chiave] });
    }

    /* ---------------- audio di base (colonna + effetti) */
    audio() {
      if (this.ctx) return this.ctx;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      const comp = this.ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3;
      this.analisi = this.ctx.createAnalyser(); this.analisi.fftSize = 64;
      this.master.connect(comp).connect(this.analisi).connect(this.ctx.destination);
      this.livelloColonna = this.ctx.createGain(); this.livelloColonna.connect(this.master);
      this.motore = new MotoreColonna(this.ctx, this.livelloColonna);
      // ogni brano della colonna sonora ascoltato viene segnato (sblocca le cuffie di Bit nell'armadio)
      const avvia = this.motore.avvia.bind(this.motore);
      this.motore.avvia = i => { avvia(i); this.segnaAscolto('colonna-' + i); };
      this.applicaVolume();
      return this.ctx;
    }
    applicaVolume() {
      if (this.master) this.master.gain.setTargetAtTime(this.muto ? 0 : this.volume / 100 * .9, this.ctx.currentTime, .05);
      if (this.yt && this.ytPronto) { try { this.yt.setVolume(this.volume); this.muto ? this.yt.mute() : this.yt.unMute(); } catch (e) { /* non pronto */ } }
    }
    /* suoni brevi del gioco: XP, livello, traguardo (rispettano il muto) */
    effetto(tipo) {
      if (this.bloccato || this.muto || this.imp.effetti === false) return;
      const c = this.audio(); if (!c) return;
      if (c.state !== 'running') c.resume().catch(() => {});
      const t = c.currentTime + .02, g = c.createGain(); g.connect(c.destination);
      const vol = Math.max(.05, this.volume / 100) * .22;
      if (tipo === 'apri' || tipo === 'chiudi') {   // fruscio d'aria che sale (apri) o scende (chiudi) + un blip a 8 bit
        const su = tipo === 'apri', s = c.createBufferSource(); s.buffer = this.motore.rumore;
        const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.4;
        f.frequency.setValueAtTime(su ? 500 : 3200, t); f.frequency.exponentialRampToValueAtTime(su ? 3000 : 380, t + .18);
        const e = c.createGain(); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(vol * .9, t + .03); e.gain.exponentialRampToValueAtTime(.001, t + .22);
        s.connect(f).connect(e).connect(g); s.start(t, Math.random()); s.stop(t + .25);
        const o = c.createOscillator(), oe = c.createGain(); o.type = 'triangle';
        o.frequency.setValueAtTime(hz(su ? 'E5' : 'B5'), t + .02); o.frequency.exponentialRampToValueAtTime(hz(su ? 'B5' : 'E5'), t + .12);
        oe.gain.setValueAtTime(0, t + .02); oe.gain.linearRampToValueAtTime(vol * .45, t + .03); oe.gain.exponentialRampToValueAtTime(.001, t + .16);
        o.connect(oe).connect(g); o.start(t + .02); o.stop(t + .2);
        return;
      }
      const note = { xp: ['A5', 'E6'], livello: ['D5', 'F5', 'A5', 'D6', 'F6', 'A6'], traguardo: ['A5', 'C6', 'E6', 'A6'], missione: ['E5', 'A5', 'C#6'],
        errore: ['D#3', 'C3'], combo: ['C6', 'E6', 'G6', 'C7'] }[tipo] || ['A5'];
      const passo = tipo === 'xp' ? .06 : .09;
      note.forEach((n, i) => {
        const o = c.createOscillator(), e = c.createGain(); o.type = tipo === 'xp' ? 'triangle' : 'square';
        o.frequency.value = hz(n); e.gain.setValueAtTime(0, t + i * passo);
        e.gain.linearRampToValueAtTime(vol * (tipo === 'xp' ? .8 : .5), t + i * passo + .01);
        e.gain.exponentialRampToValueAtTime(.001, t + i * passo + (i === note.length - 1 ? .7 : .25));
        o.connect(e).connect(g); o.start(t + i * passo); o.stop(t + i * passo + .8);
      });
    }

    /* ---------------- comandi */
    async play() {
      const s = this.sorgente;
      if (s === 'nessuna') return;
      if (this.bloccato) { this.inAttesa = true; return; }   // partirà alla fine dell'intro
      this.suona = true;
      if (s === 'colonna') {
        const c = this.audio(); if (!c) return;
        try { await c.resume(); } catch (e) { /* bloccato finché non si tocca la pagina */ }
        if (!this.motore.timer || this.motore.indice !== (this.imp.musica_traccia || 0)) this.motore.avvia(this.imp.musica_traccia || 0);
      } else if (s === 'spotify') {
        await this.preparaSpotify();
        try {
          if (!this.spotify) return;
          if (!this.spotifyAvviato) { this.spotify.play(); this.spotifyAvviato = true; } else this.spotify.resume();
          this.segnaAscolto('spotify');
        } catch (e) { /* ignorato */ }
      } else if (s === 'youtube' && this.ytFinestra) {
        const url = urlYouTubeMusic(this.linkYouTube());
        if (!url) return this.preparaYouTube();
        const st = await this.o.youtubeFinestra.stato();
        if (!st.aperta || this.ytUrl !== url) { this.ytUrl = url; await this.o.youtubeFinestra.apri(url); }
        else await this.o.youtubeFinestra.comando('play');
        this.segnaAscolto('youtube'); this.seguiFinestra();
      } else if (s === 'youtube') {
        await this.preparaYouTube();
        try { this.yt?.playVideo(); this.segnaAscolto('youtube'); } catch (e) { /* ignorato */ }
      }
      this.aggiorna();
    }
    pausa() {
      this.suona = false;
      this.motore?.ferma();
      try { this.spotify && !this.spotifyPausa && this.spotify.pause(); } catch (e) { /* ignorato */ }
      try { this.yt && this.ytPronto && this.yt.pauseVideo(); } catch (e) { /* ignorato */ }
      if (this.o.youtubeFinestra && this.ytAperta) this.o.youtubeFinestra.comando('pausa');
      this.aggiorna();
    }
    alterna() { (this.suona ? this.pausa() : this.play()); }
    /* durante le scene (livello, evoluzione) la musica scende al 15% e poi torna */
    /* durante i filmati la musica si ferma del tutto (colonna, Spotify, YouTube) e riparte alla fine se suonava */
    abbassa() {
      clearTimeout(this._tRiprendi);
      if (!this._scena) { this._scena = true; if (!this._inAttesa) this._riprendi = this.suona; this._inAttesa = false; }
      if (this.suona) this.pausa();   // sempre: anche se una scena precedente non ha chiamato rialza (tolta senza chiudersi)
    }
    rialza() {   // aspetta un attimo: se parte subito un altro filmato (livello dopo traguardo…) la musica non fa capolino
      if (!this._scena) return; this._scena = false; this._inAttesa = true;
      this._tRiprendi = setTimeout(() => { this._inAttesa = false; if (this._riprendi && !this.suona) this.play(); }, 1500);
    }
    /* Guardaroba: si passa al suo tema e, all'uscita, si torna a quello che suonava prima.
       Niente con il muto (Ctrl+M), durante l'intro o con la musica disattivata («nessuna»). */
    temaSpeciale() {
      if (this.speciale || this.muto || this.bloccato || this.sorgente === 'nessuna') return;
      this.speciale = { suonava: this.suona };
      if (this.suona) this.pausa();
      const c = this.audio(); if (!c) { this.speciale = null; return; }
      c.resume?.().catch?.(() => {});
      this.motore.avviaBrano(TEMA_GUARDAROBA);
    }
    fineTemaSpeciale() {
      if (!this.speciale) return;
      const prima = this.speciale; this.speciale = null;
      this.motore?.ferma();
      if (prima.suonava) this.play();
    }
    alternaMuto() {
      this.salva({ musica_muto: !this.muto });
      this.applicaVolume();
      if (this.o.youtubeFinestra && this.ytAperta) this.o.youtubeFinestra.comando(this.muto ? 'muto' : 'audio');
      if (this.sorgente === 'spotify' && this.spotify) {   // Spotify non ha il volume: muto = pausa
        try {
          if (this.muto) { this.pausaPerMuto = !this.spotifyPausa; this.spotify.pause(); }
          else if (this.pausaPerMuto) { this.pausaPerMuto = false; this.spotify.resume(); }
        } catch (e) { /* ignorato */ }
      }
      this.aggiorna();
    }
    successivo() {
      if (this.sorgente === 'colonna') { this.salva({ musica_traccia: ((this.imp.musica_traccia || 0) + 1) % BRANI.length }); if (this.suona) this.motore.avvia(this.imp.musica_traccia); this.aggiorna(); }
      else if (this.sorgente === 'youtube' && this.ytFinestra) this.o.youtubeFinestra.comando('succ');
      else if (this.sorgente === 'youtube') { try { this.yt?.nextVideo(); } catch (e) { /* ignorato */ } }
    }
    precedente() {
      if (this.sorgente === 'colonna') { this.salva({ musica_traccia: ((this.imp.musica_traccia || 0) + BRANI.length - 1) % BRANI.length }); if (this.suona) this.motore.avvia(this.imp.musica_traccia); this.aggiorna(); }
      else if (this.sorgente === 'youtube' && this.ytFinestra) this.o.youtubeFinestra.comando('prec');
      else if (this.sorgente === 'youtube') { try { this.yt?.previousVideo(); } catch (e) { /* ignorato */ } }
    }
    cambiaSorgente(s) {
      const suonava = this.suona;
      this.pausa();
      this.salva({ musica_sorgente: s });
      this.disegnaCorpo();
      if (s === 'spotify') this.preparaSpotify();
      if (s === 'youtube') this.preparaYouTube();
      if (suonava && s === 'colonna') this.play();
      this.aggiorna();
    }

    /* ---------------- Spotify */
    linkSpotify() { return this.imp.spotify_link || window.CONFIG?.spotifyPlaylist || ''; }
    async preparaSpotify(forza) {
      const uri = uriSpotify(this.linkSpotify());
      const box = this.dock.querySelector('.md-spotify');
      if (!uri) { box.querySelector('.md-embed').innerHTML = '<div class="md-vuoto">Incolla qui sopra il link di una playlist di Spotify.</div>'; return; }
      if (this.spotify && !forza) { if (this.spotifyUri !== uri) { this.spotify.loadUri(uri); this.spotifyUri = uri; this.spotifyAvviato = false; } return; }
      try {
        const api = await new Promise((ok, no) => {
          if (window.__spotifyApi) return ok(window.__spotifyApi);
          window.onSpotifyIframeApiReady = a => { window.__spotifyApi = a; ok(a); };
          script('https://open.spotify.com/embed/iframe-api/v1').catch(no);
          setTimeout(() => no(new Error('tempo')), 15000);
        });
        if (this.spotify) { try { this.spotify.destroy(); } catch (e) { /* ignorato */ } }
        const posto = document.createElement('div');
        box.querySelector('.md-embed').replaceChildren(posto);
        await new Promise(ok => api.createController(posto, { uri, width: '100%', height: 152, theme: 'dark' }, ctrl => {
          this.spotify = ctrl; this.spotifyUri = uri; this.spotifyAvviato = false;
          ctrl.addListener('playback_update', e => {
            // arriva più volte al secondo (posizione del brano): si ridisegna solo se cambia play/pausa
            const pausa = !!e.data?.isPaused, prima = this.suona;
            this.spotifyPausa = pausa;
            if (this.sorgente === 'spotify' && prima !== !pausa) { this.suona = !pausa; this.aggiorna(); }
          });
          ok();
        }));
      } catch (e) {
        box.querySelector('.md-embed').innerHTML = '<div class="md-vuoto">Spotify non risponde: serve la connessione a Internet.</div>';
      }
    }

    /* ---------------- YouTube */
    linkYouTube() { return this.imp.youtube_link || window.CONFIG?.youtubePlaylist || ''; }
    async preparaYouTube(forza) {
      const id = idYouTube(this.linkYouTube());
      const box = this.dock.querySelector('.md-youtube .md-embed');
      if (!id) { box.innerHTML = '<div class="md-vuoto">Incolla qui sopra il link di una playlist (o di un video) di YouTube.</div>'; return; }
      if (this.ytFinestra) {
        if (this.yt) { try { this.yt.destroy(); } catch (e) { /* ignorato */ } this.yt = null; this.ytChiave = null; this.ytPronto = false; }
        box.innerHTML = `<div class="md-finestra"><b>YouTube Music in una finestra a parte</b>
          Si sentono tutti i brani, anche quelli che non si possono incorporare in altre app. Premi play: la finestra si apre
          e quando parte la musica si riduce a icona da sola (la prima volta accetta i cookie di YouTube).
          <button class="md-btn" data-md="yt-mostra">Mostra la finestra</button></div>`;
        return;
      }
      const chiave = (id.lista || '') + '|' + (id.video || '');
      if (this.yt && this.ytChiave === chiave && !forza) return;
      try {
        await new Promise((ok, no) => {
          if (window.YT && window.YT.Player) return ok();
          const prima = window.onYouTubeIframeAPIReady;
          window.onYouTubeIframeAPIReady = () => { prima?.(); ok(); };
          script('https://www.youtube.com/iframe_api').catch(no);
          setTimeout(() => no(new Error('tempo')), 15000);
        });
        if (this.yt) { try { this.yt.destroy(); } catch (e) { /* ignorato */ } }
        this.ytPronto = false; this.ytChiave = chiave;
        const posto = document.createElement('div');
        box.replaceChildren(posto);
        const vars = { playsinline: 1, rel: 0, modestbranding: 1, controls: 1, origin: location.origin, widget_referrer: location.href };
        if (id.lista) { vars.listType = 'playlist'; vars.list = id.lista; } else { vars.loop = 1; vars.playlist = id.video; }
        // con una playlist la chiave videoId NON deve esserci: l'API di YouTube rifiuta
        // videoId: undefined con «Invalid video id» (era la causa di «YouTube non risponde»)
        const base = { width: 192, height: 108, playerVars: vars };
        if (!id.lista) base.videoId = id.video;
        this.yt = new YT.Player(posto, {
          ...base,
          events: {
            onReady: () => { this.ytPronto = true; this.ytErrori = 0; this.applicaVolume(); if (this.suona && this.sorgente === 'youtube') this.yt.playVideo(); },
            onStateChange: e => { if (this.sorgente !== 'youtube') return; if (e.data === 1) { this.suona = true; this.ytErrori = 0; } if (e.data === 2) this.suona = false; this.aggiorna(); },
            onError: e => {
              // 101/150: il proprietario (spesso l'etichetta discografica) vieta la riproduzione fuori da YouTube
              const vietato = e.data === 150 || e.data === 101 || e.data >= 152;
              const lunghezza = (() => { try { return (this.yt.getPlaylist() || []).length; } catch (x) { return 0; } })();
              this.ytErrori = (this.ytErrori || 0) + 1;
              if (this.ytErrori >= Math.max(1, Math.min(lunghezza || 1, 15))) {   // basta saltare: nessun video si può suonare
                this.suona = false; this.aggiorna();
                this.o.avviso?.(vietato ? 'I video di questa playlist non si possono riprodurre fuori da YouTube (lo decide chi li ha pubblicati). Prova un\'altra playlist.' : 'YouTube: video non disponibili');
                return;
              }
              this.o.avviso?.(vietato ? 'Questo video non si può riprodurre fuori da YouTube: salto al successivo' : 'YouTube: video non disponibile');
              try { this.yt.nextVideo(); } catch (x) { /* ignorato */ }
            },
          },
        });
      } catch (e) {
        const rete = e && /^(rete|tempo)$/.test(e.message);
        box.innerHTML = rete ? '<div class="md-vuoto">YouTube non risponde: controlla la connessione a Internet.</div>'
          : `<div class="md-vuoto">Il lettore di YouTube non è partito (${ESC(e && e.message)}). Prova un altro link.</div>`;
      }
    }

    /* ---------------- interfaccia */
    costruisciDock() {
      const d = this.dock = this.o.dock;
      d.classList.add('musica-dock');
      d.innerHTML = `
        <div class="md-testa"><span class="md-titolo">MUSICA</span><span class="md-spazio"></span>
          <button class="md-chiudi" data-md="chiudi" title="Chiudi (la musica continua)">×</button></div>
        <div class="md-sorgenti">${SORGENTI.map(([k, t]) => `<button data-md="sorgente" data-s="${k}">${t}</button>`).join('')}</div>
        <div class="md-corpo">
          <div class="md-pannello md-colonna"></div>
          <div class="md-pannello md-spotify">
            <div class="md-riga"><input class="md-campo" data-md-campo="spotify" placeholder="Link di una playlist Spotify" spellcheck="false">
              <button class="md-btn" data-md="usa-spotify">Usa</button></div>
            <div class="md-embed"></div>
            <div class="md-nota">Per i brani interi accedi a Spotify ${this.o.accediSpotify ? 'con il pulsante qui sotto' : 'dal lettore (Accedi)'}: senza accesso Spotify fa sentire 30 secondi per brano.
              ${this.o.accediSpotify ? '<br><button class="md-btn" data-md="accedi-spotify">Accedi a Spotify</button>' : ''}
              <button class="md-link" data-md="predefinita-spotify">Torna alla playlist predefinita</button></div>
          </div>
          <div class="md-pannello md-youtube">
            <div class="md-riga"><input class="md-campo" data-md-campo="youtube" placeholder="Link di una playlist YouTube" spellcheck="false">
              <button class="md-btn" data-md="usa-youtube">Usa</button></div>
            ${this.o.youtubeFinestra ? `<div class="md-riga md-yt-modo"><span>Lettore</span>
              <button class="md-btn" data-md="yt-modo" data-v="finestra">Finestra di YouTube</button>
              <button class="md-btn" data-md="yt-modo" data-v="incorporato">Dentro l'app</button></div>` : ''}
            <div class="md-yt-riga"><div class="md-embed"></div>
              <div class="md-nota">La playlist suona in sottofondo anche con questo pannello chiuso.
                <button class="md-link" data-md="predefinita-youtube">Torna alla playlist predefinita</button></div></div>
          </div>
          <div class="md-pannello md-nessuna"><div class="md-vuoto">Silenzio. A volte è la colonna sonora migliore.</div></div>
        </div>
        <div class="md-controlli">
          <button class="md-tasto" data-md="prec" title="Precedente">|&lt;</button>
          <button class="md-tasto grande" data-md="play" title="Riproduci / pausa"></button>
          <button class="md-tasto" data-md="succ" title="Successivo">&gt;|</button>
          <button class="md-tasto" data-md="muto" title="Muto"></button>
          <input type="range" min="0" max="100" class="md-volume" data-md-vol title="Volume">
        </div>`;
      d.addEventListener('click', ev => {
        const b = ev.target.closest('[data-md]'); if (!b) return;
        const a = b.dataset.md;
        if (a === 'chiudi') this.chiudi();
        else if (a === 'sorgente') this.cambiaSorgente(b.dataset.s);
        else if (a === 'play') this.alterna();
        else if (a === 'muto') this.alternaMuto();
        else if (a === 'succ') this.successivo();
        else if (a === 'prec') this.precedente();
        else if (a === 'brano') { this.salva({ musica_traccia: +b.dataset.i }); this.play(); this.disegnaCorpo(); }
        else if (a === 'usa-spotify') this.usaLink('spotify');
        else if (a === 'usa-youtube') this.usaLink('youtube');
        else if (a === 'predefinita-spotify') { this.salva({ spotify_link: '' }); this.disegnaCorpo(); this.preparaSpotify(); }
        else if (a === 'predefinita-youtube') { this.salva({ youtube_link: '' }); this.disegnaCorpo(); this.preparaYouTube(true); }
        else if (a === 'accedi-spotify') this.o.accediSpotify?.();
        else if (a === 'yt-mostra') this.o.youtubeFinestra?.mostra();
        else if (a === 'yt-modo') { this.pausa(); this.salva({ youtube_modo: b.dataset.v }); this.disegnaCorpo(); this.preparaYouTube(true); }
      });
      d.querySelector('[data-md-vol]').addEventListener('input', ev => {
        this.salva({ musica_volume: +ev.target.value, musica_muto: false }); this.applicaVolume(); this.aggiorna();
      });
      d.addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.target.dataset.mdCampo) this.usaLink(ev.target.dataset.mdCampo); ev.stopPropagation(); });
      this.disegnaCorpo();
      setInterval(() => this.disegnaOnde(), 140);
    }
    usaLink(tipo) {
      const v = this.dock.querySelector(`[data-md-campo="${tipo}"]`).value.trim();
      const ok = tipo === 'spotify' ? uriSpotify(v) : idYouTube(v);
      if (!ok) return this.o.avviso?.(tipo === 'spotify' ? 'Link di Spotify non riconosciuto (Condividi → Copia link)' : 'Link di YouTube non riconosciuto');
      this.salva({ [tipo + '_link']: v });
      if (this.sorgente !== tipo) this.cambiaSorgente(tipo);
      tipo === 'spotify' ? this.preparaSpotify() : this.preparaYouTube(true);
      this.o.avviso?.('Playlist impostata: premi play');
    }
    disegnaCorpo() {
      const s = this.sorgente, d = this.dock;
      d.dataset.sorgente = s;
      d.querySelectorAll('.md-sorgenti button').forEach(b => b.classList.toggle('attivo', b.dataset.s === s));
      const tr = this.imp.musica_traccia || 0;
      d.querySelector('.md-colonna').innerHTML = `<div class="md-brani">${BRANI.map((b, i) =>
        `<button class="md-brano ${i === tr ? 'attivo' : ''}" data-md="brano" data-i="${i}"><span class="md-num">0${i + 1}</span><span><b>${ESC(b.nome)}</b><small>${b.genere} · ${b.bpm} bpm</small></span></button>`).join('')}</div>
        <div class="md-nota">Colonna sonora originale dell'Allenatore, composta e suonata dal vivo dal tuo computer.</div>`;
      const sp = d.querySelector('[data-md-campo="spotify"]'), yt = d.querySelector('[data-md-campo="youtube"]');
      if (document.activeElement !== sp) sp.value = this.imp.spotify_link || '';
      if (document.activeElement !== yt) yt.value = this.imp.youtube_link || '';
      sp.placeholder = window.CONFIG?.spotifyPlaylist ? 'Predefinita del progetto · incolla un altro link' : 'Link di una playlist Spotify';
      d.querySelectorAll('[data-md="yt-modo"]').forEach(b => b.classList.toggle('attivo', b.dataset.v === (this.ytFinestra ? 'finestra' : 'incorporato')));
      yt.placeholder = window.CONFIG?.youtubePlaylist ? 'Predefinita del progetto · incolla un altro link' : 'Link di una playlist YouTube';
    }
    descrizione() {
      const s = this.sorgente;
      if (s === 'colonna') return (BRANI[this.imp.musica_traccia || 0] || BRANI[0]).nome;
      if (s === 'spotify') return 'Spotify';
      if (s === 'youtube' && this.ytFinestra) return this.ytTitolo || 'YouTube Music';
      if (s === 'youtube') { try { return this.ytPronto && this.yt.getVideoData()?.title || 'YouTube'; } catch (e) { return 'YouTube'; } }
      return 'Musica spenta';
    }
    disegnaOnde() {
      const onde = [...document.querySelectorAll('.md-onde')];
      if (!onde.length) return;
      let barre;
      if (this.suona && !this.muto && this.sorgente === 'colonna' && this.analisi) {
        const dati = new Uint8Array(this.analisi.frequencyBinCount); this.analisi.getByteFrequencyData(dati);
        barre = [1, 2, 3, 4, 6, 8, 11, 14].map(i => dati[i] / 255);
      } else if (this.suona && !this.muto) barre = Array.from({ length: 8 }, (_, i) => .25 + .6 * Math.abs(Math.sin(Date.now() / 300 + i * 1.3)) * Math.random());
      else barre = Array(8).fill(0);
      const car = ' ▁▂▃▄▅▆▇█';
      const t = barre.map(v => car[Math.min(8, Math.round(v * 8))]).join('');
      onde.forEach(o => { o.textContent = t; });
    }
    aggiorna() {
      const d = this.dock;
      d.querySelector('[data-md="play"]').textContent = this.suona ? '||' : '>';
      d.querySelector('[data-md="muto"]').textContent = this.muto ? 'MUTO' : 'VOL';
      d.querySelector('[data-md="muto"]').classList.toggle('attivo', this.muto);
      d.querySelector('[data-md-vol]').value = this.volume;
      d.classList.toggle('suona', this.suona);
      // Il mini-lettore si costruisce UNA volta e poi si aggiornano solo i pezzi cambiati:
      // Spotify manda playback_update più volte al secondo e ricostruirlo ogni volta
      // (innerHTML) faceva sfarfallare la barra (onde azzerate, testo ridisegnato).
      for (const m of this.o.mini?.() || []) {
        if (!m.querySelector('.mm-play')) {
          m.innerHTML = `<button class="mm-play" data-mm="play" title="Riproduci / pausa"></button>
            <button class="mm-testo" data-mm="apri" title="Apri il lettore musicale"><span class="md-onde"></span><span class="mm-nome"></span></button>
            <button class="mm-muto" data-mm="muto"></button>`;
          m.onclick = ev => { const b = ev.target.closest('[data-mm]'); if (!b) return; const a = b.dataset.mm;
            a === 'play' ? this.alterna() : a === 'muto' ? this.alternaMuto() : this.apri(); };
        }
        const metti = (sel, prop, v) => { const el = m.querySelector(sel); if (el && el[prop] !== v) el[prop] = v; };
        metti('.mm-play', 'textContent', this.suona ? '||' : '>');
        metti('.mm-nome', 'textContent', this.descrizione());
        metti('.mm-muto', 'textContent', this.muto ? 'M' : '♪');
        metti('.mm-muto', 'title', (this.muto ? 'Riattiva l\'audio' : 'Muto') + ' (Ctrl+M)');
        const mu = m.querySelector('.mm-muto'); if (mu && mu.classList.contains('attivo') !== this.muto) mu.classList.toggle('attivo', this.muto);
      }
    }
    apri() { this.o.primaDiAprire?.(); this.dock.classList.add('aperto'); this.disegnaCorpo(); if (this.sorgente === 'spotify') this.preparaSpotify(); if (this.sorgente === 'youtube') this.preparaYouTube(); }
    chiudi() { if (this.dock.classList.contains('aperto')) this.effetto('chiudi'); this.dock.classList.remove('aperto'); }
    alternaDock() { this.dock.classList.contains('aperto') ? this.chiudi() : this.apri(); }
    /* da chiamare dopo l'accesso a Spotify (PC): ricarica il lettore con i cookie nuovi */
    ricaricaSpotify() { this.spotify = null; this.preparaSpotify(true); }
  }

  window.Musica = { Lettore, BRANI, MotoreColonna, TEMA_GUARDAROBA, uriSpotify, idYouTube, urlYouTubeMusic };
})();
