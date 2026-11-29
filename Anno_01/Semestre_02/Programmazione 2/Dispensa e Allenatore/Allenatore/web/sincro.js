/* =====================================================================
   Allenatore Prog2 — codice di sincronizzazione PC <-> telefono e backup
   File CONDIVISO: app per PC (index.html) e telefono (incorporato da
   crea_mobile.py nel segnaposto __SINCRO__). Nessuna dipendenza esterna.

   Formati del codice (tutti con dentro lo stesso oggetto {v, prog, profilo}):
     P2Z:<base64url(deflate-raw(JSON))>.<crc32>   compresso (dalla v3.6)
     P2J:<base64url(JSON)>.<crc32>                senza compressione, per i browser
                                                  che non hanno CompressionStream
     P2:<base64(JSON)>                            vecchio formato (≤ 3.5): solo lettura
   Il CRC32 (8 cifre esadecimali) è calcolato sul JSON originale e sta IN CODA:
   un codice tagliato da WhatsApp o Telegram perde proprio la coda, e l'errore si
   vede prima di toccare i progressi.
   ===================================================================== */
(() => {
  'use strict';

  const TABELLA = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  })();
  function crc32(byte) {
    let c = 0xFFFFFFFF;
    for (let i = 0; i < byte.length; i++) c = TABELLA[(c ^ byte[i]) & 0xFF] ^ (c >>> 8);
    return ((c ^ 0xFFFFFFFF) >>> 0).toString(16).padStart(8, '0');
  }

  const utf8 = s => new TextEncoder().encode(s);
  const daUtf8 = b => new TextDecoder('utf-8', { fatal: true }).decode(b);

  function base64url(byte) {
    let s = '';
    for (let i = 0; i < byte.length; i += 0x8000) s += String.fromCharCode.apply(null, byte.subarray(i, i + 0x8000));
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function daBase64url(t) {
    let s = t.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    const bin = atob(s), b = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
    return b;
  }

  async function passa(byte, Classe) {
    const flusso = new Blob([byte]).stream().pipeThrough(new Classe('deflate-raw'));
    return new Uint8Array(await new Response(flusso).arrayBuffer());
  }
  const comprimi = b => passa(b, CompressionStream);
  const decomprimi = b => passa(b, DecompressionStream);
  function sapeteComprimere() {
    try { new CompressionStream('deflate-raw'); new DecompressionStream('deflate-raw'); return true; }
    catch (e) { return false; }
  }

  const INCOMPLETO = 'Codice incompleto: manca la parte finale (succede quando WhatsApp o Telegram lo tagliano). '
    + 'Ricopialo per intero, oppure usa il file di backup. I tuoi progressi non sono stati toccati.';
  const DANNEGGIATO = 'Codice danneggiato: il controllo di integrità non torna (qualche carattere è cambiato '
    + 'o manca). Ricopialo per intero. I tuoi progressi non sono stati toccati.';
  const errore = m => Object.assign(new Error(m), { sincro: true });

  /* oggetto -> codice (P2Z se il browser sa comprimere, altrimenti P2J) */
  async function codifica(oggetto) {
    const json = utf8(JSON.stringify(oggetto)), controllo = crc32(json);
    if (sapeteComprimere()) {
      try { return 'P2Z:' + base64url(await comprimi(json)) + '.' + controllo; } catch (e) { /* si ripiega sul JSON */ }
    }
    return 'P2J:' + base64url(json) + '.' + controllo;
  }

  /* Ripulisce quello che si incolla: spazi e a-capo (WhatsApp spezza le righe), virgolette,
     asterischi del grassetto, e accetta anche l'intero link con #importa=… */
  function estrai(testo) {
    let c = String(testo || '').trim();
    const i = c.search(/[#?&]importa=/);
    if (i >= 0) c = c.slice(c.indexOf('=', i) + 1);
    try { if (/%[0-9A-Fa-f]{2}/.test(c)) c = decodeURIComponent(c); } catch (e) { /* lasciato com'è */ }
    return c.replace(/\s+/g, '').replace(/^["'«*`]+|["'»*`]+$/g, '');
  }

  /* codice -> oggetto; lancia un Error con un messaggio da mostrare all'utente */
  async function decodifica(testo) {
    const c = estrai(testo);
    if (!c) throw errore('Incolla prima il codice (inizia con P2).');
    const m = /^P2([ZJ]):(.*)$/i.exec(c);
    if (!m) {
      if (!/^P2:/i.test(c)) throw errore('Il codice deve iniziare con P2: copialo dall\'app, dall\'inizio alla fine.');
      // vecchio formato P2:<base64>, senza controllo: la sola difesa è che il JSON tagliato non si legge
      let o;
      try { o = JSON.parse(decodeURIComponent(escape(atob(c.slice(3))))); } catch (e) { throw errore(INCOMPLETO); }
      if (!o || typeof o !== 'object' || !o.prog) throw errore('Codice non valido.');
      return o;
    }
    const tipo = m[1].toUpperCase(), corpo = m[2], punto = corpo.lastIndexOf('.');
    if (punto < 0 || !/^[0-9a-f]{8}$/i.test(corpo.slice(punto + 1))) throw errore(INCOMPLETO);
    const dati = corpo.slice(0, punto), atteso = corpo.slice(punto + 1).toLowerCase();
    if (!/^[A-Za-z0-9_-]+$/.test(dati)) throw errore(DANNEGGIATO);
    let json;
    try {
      const byte = daBase64url(dati);
      if (tipo === 'Z') {
        if (!sapeteComprimere()) throw errore('Questo browser è troppo vecchio per leggere i codici compressi: aggiorna il sistema, oppure usa il file di backup.');
        json = await decomprimi(byte);
      } else json = byte;
    } catch (e) { throw e.sincro ? e : errore(DANNEGGIATO); }
    if (crc32(json) !== atteso) throw errore(DANNEGGIATO);
    let o;
    try { o = JSON.parse(daUtf8(json)); } catch (e) { throw errore(DANNEGGIATO); }
    if (!o || typeof o !== 'object' || !o.prog) throw errore('Codice non valido.');
    return o;
  }

  /* ---------------------------------------------------------------- file di backup */
  const FORMATO = 'allenatore-prog2-backup';
  function backup(oggetto, app) {
    const compatto = JSON.stringify(oggetto);
    return JSON.stringify({ formato: FORMATO, versione: 2, creato: new Date().toISOString(), app: app || '',
      crc32: crc32(utf8(compatto)), dati: oggetto }, null, 1) + '\n';
  }
  async function leggiBackup(testo) {
    const t = String(testo || '').replace(/^﻿/, '').trim();
    if (/^P2/i.test(t) || /[#?&]importa=/.test(t)) return decodifica(t);   // file con dentro un codice
    let o;
    try { o = JSON.parse(t); } catch (e) { throw errore('Il file non è un backup valido (forse è stato salvato solo a metà).'); }
    if (!o || o.formato !== FORMATO || !o.dati || !o.dati.prog) throw errore('Questo file non è un backup dell\'Allenatore Prog2.');
    if (o.crc32 && crc32(utf8(JSON.stringify(o.dati))) !== String(o.crc32).toLowerCase())
      throw errore('Il backup è stato modificato o è danneggiato: il controllo di integrità non torna.');
    return o.dati;
  }
  const nomeBackup = () => 'allenatore-prog2-backup-' + new Date().toISOString().slice(0, 10) + '.json';

  /* link per il QR: la versione per telefono legge #importa=… all'apertura.
     Il frammento dopo # non viene mai inviato al server (GitHub Pages non lo vede). */
  function linkImporta(base, codice) {
    if (!base) return codice;
    return base.replace(/#.*$/, '') + '#importa=' + codice;
  }

  window.Sincro = { crc32, codifica, decodifica, estrai, backup, leggiBackup, nomeBackup, linkImporta, sapeteComprimere };
})();
