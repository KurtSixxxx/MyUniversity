'use strict';
/* =====================================================================
   Allenatore Prog2 — interfaccia
   I contenuti arrivano da Python (window.pywebview.api), che li legge
   dalla dispensa. Qui c'è solo presentazione e logica di allenamento.
   ===================================================================== */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const api = () => window.pywebview.api;
const pausa = ms => new Promise(r => setTimeout(r, ms));

/* ---------------------------------------------------------------- icone */
const ICONE = {
  oggi: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
  quiz: '<path d="m3 17 2 2 4-4"/><path d="m3 7 2 2 4-4"/><path d="M13 6h8"/><path d="M13 12h8"/><path d="M13 18h8"/>',
  orale: '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><path d="M12 19v3"/>',
  codice: '<path d="m16 18 6-6-6-6"/><path d="m8 6-6 6 6 6"/>',
  impostazioni: '<path d="M20 7h-9"/><path d="M14 17H5"/><circle cx="17" cy="17" r="3"/><circle cx="7" cy="7" r="3"/>',
  play: '<path d="M7 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 7 4.5Z" fill="currentColor" stroke="none"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  orologio: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  occhio: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  sinistra: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
  destra: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  cerca: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  cartella: '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
  ricomincia: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
  confronta: '<circle cx="18" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><path d="M13 6h3a2 2 0 0 1 2 2v7"/><path d="M11 18H8a2 2 0 0 1-2-2V9"/>',
  libro: '<path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z"/><path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z"/>',
  fulmine: '<path d="M13 2 4 14h8l-1 8 9-12h-8l1-8z"/>',
  ordina: '<path d="M3 6h11"/><path d="M3 12h7"/><path d="M3 18h11"/><path d="m17 8 3-3 3 3"/><path d="M20 5v14"/>',
  pomodoro: '<circle cx="12" cy="14" r="7"/><path d="M12 7c0-2 1-3.5 3-4"/><path d="M9 6.5c1 .8 2 .9 3 .5 1 .4 2 .3 3-.5"/><path d="M12 11v3l2 1.5"/>',
  bersaglio: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  terminale: '<path d="m5 17 5-5-5-5"/><path d="M12 19h7"/>',
  giu: '<path d="m6 9 6 6 6-6"/>',
  avanti: '<path d="m9 18 6-6-6-6"/>',
  altro: '<circle cx="5" cy="12" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><circle cx="19" cy="12" r="1.2" fill="currentColor"/>',
  attenzione: '<path d="m21.7 18-8-14a2 2 0 0 0-3.4 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  ripeti: '<path d="M17 2l4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
  tastiera: '<rect x="2" y="5" width="20" height="14" rx="2.5"/><path d="M6 9h.01M10 9h.01M14 9h.01M18 9h.01M6 13h.01M18 13h.01M9 15.5h6"/>',
  stella: '<path d="m12 3 2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6-4.5-4.2 6.1-.7z"/>',
  pannello: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M9 4v16"/>',
  salva: '<path d="M5 3h11l5 5v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"/><path d="M7 3v5h8"/><path d="M7 21v-7h10v7"/>',
  bit: '<rect x="4" y="7" width="16" height="12" rx="2"/><path d="M12 3v4"/><circle cx="12" cy="3" r="1"/><path d="M9 12h.01M15 12h.01"/><path d="M9.5 15.5h5"/><path d="M2 12v3M22 12v3"/>',
  musica: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  telefono: '<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M11 18h2"/>',
};
const ic = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONE[n] || ''}</svg>`;

/* ---------------------------------------------------------------- stato */
const S = {
  cat: null, prog: null, imp: null, gpp: null, versione: '', cartellaDati: '',
  vista: null, moduli: [], quizPer: {}, esPer: {},
  q: { fase: 'scelta', modo: 'allenamento', moduli: null, num: 10, livelli: new Set([1, 2, 3]) },
  o: { filtro: 'tutti', corrente: null, mostrata: false, timer: null, livelli: new Set([1, 2, 3]) },
  lab: { fase: 'scelta', n: 2, minuti: 120 },
  c: { id: null, filtro: 'tutti', cerca: '', aperti: new Set(), sporco: false, ultimo: null,
       scheda: 'output', crono: { inizio: null, acc: 0, id: null }, tracciaAperta: false, costruito: false, inCorso: false },
};
/* ripasso a intervalli (ripasso.js): una domanda sbagliata «raffredda» per qualche risposta */
const RAFF_QUIZ = new Ripasso.Raffreddamento(), RAFF_ORALE = new Ripasso.Raffreddamento(4);
const VISTE = [['oggi', 'Oggi'], ['quiz', 'Quiz'], ['orale', 'Orale'], ['codice', 'Codice'], ['bit', 'Bit'], ['dispensa', 'Dispensa']];
ICONE.dispensa = ICONE.libro;
const nomePet = () => (S.imp?.nome_pet || '').trim() || 'Bit';
/* come si installa il compilatore, a seconda del sistema */
const comeInstallareGpp = () => S.mac
  ? 'apri il Terminale, scrivi <code>xcode-select --install</code> e conferma, poi premi «Verifica di nuovo».'
  : S.sistema === 'linux' ? 'installalo (<code>sudo apt install g++</code> o simile), poi premi «Verifica di nuovo».'
  : 'installa MSYS2 (msys2.org) e nel suo terminale scrivi <code>pacman -S mingw-w64-ucrt-x86_64-gcc</code>, poi premi «Verifica di nuovo». '
    + 'Lo cerco da solo in C:\\msys64, C:\\MinGW, Code::Blocks e Dev-C++: non serve toccare il PATH.';
/* banner guidato quando g++ manca: istruzioni + «Verifica di nuovo» + «Indica g++…» */
const bannerGpp = () => `<div class="banner" id="banner-gpp">${ic('attenzione')}<div><b>Non trovo il compilatore g++.</b> Per compilare ed eseguire, ${comeInstallareGpp()}
  <div class="azioni"><button class="btn primario piccolo" data-azione="verifica-gpp">${ic('ricomincia')}Verifica di nuovo</button>
  <button class="btn secondario piccolo" data-azione="scegli-gpp">${ic('cartella')}Indica g++…</button></div></div></div>`;
const CORTI = { 0: 'Simulazione', 1: 'OOP', 2: 'C++ base', 3: 'Puntatori', 4: 'Classi', 5: 'Template', 6: 'Complessità',
  7: 'Ordinamento', 8: 'Ricorsione', 9: 'Ereditarietà', 10: 'Operatori', 11: 'Liste', 12: 'Pile e code', 13: 'Alberi', 14: 'Grafi' };
const ETICHETTE_TIPO = { es: '', lab: 'Laboratorio a step', pattern: 'Pattern a memoria', esame: 'Simulazione d\'esame' };

/* ---------------------------------------------------------------- avvio */
window.addEventListener('pywebviewready', avvia);

async function avvia() {
  let d;
  try { d = await api().avvio(); }
  catch (e) { return erroreAvvio('Errore di avvio: ' + e); }
  $('#voce-impostazioni').innerHTML = `${ic('impostazioni')}<span>Impostazioni</span>`;
  $('#riduci-barra').innerHTML = ic('pannello');
  if (!caricaDati(d)) return;
  // v2.2: il tema «Terminale» diventa quello predefinito (una volta sola; poi decide lo studente)
  if (!S.imp.tema_terminale_proposto) salvaImp({ tema: 'hacker', tema_terminale_proposto: true });
  disegnaMenu();
  applicaPannelli();
  applicaTema();
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applicaTema);
  const conIntro = S.imp.intro !== false && !!S.imp.configurato && typeof avviaIntro === 'function';
  S.lettore = new Musica.Lettore({
    bloccato: conIntro,   // nessun suono finché l'intro non è finita o saltata
    imp: () => S.imp, salva: p => salvaImp(p), dock: $('#musica-dock'), mini: () => [$('#musica-mini')],
    accediSpotify: () => accediSpotify(), avviso: t => avviso(t),
    primaDiAprire: () => { chiudiFinestre('musica'); suonoFinestra('apri'); },
    // YouTube nella finestra di YouTube Music (comandata da app.py): suonano anche i video non incorporabili
    youtubeFinestra: {
      apri: url => api().youtube_apri(url), stato: () => api().youtube_stato(),
      comando: c => api().youtube_comando(c), mostra: () => api().youtube_mostra(),
    },
  });
  S.gioco = Gioco.calcola(S.prog, S.cat, { obiettivo: S.imp.obiettivo_xp });
  S.traguardiVisti = new Set(S.imp.traguardi_visti || S.gioco.traguardi.filter(t => t.ok).map(t => t.id));
  S.bit = new Gioco.Compagno({
    stato: () => Gioco.pet(S.gioco || statoGioco(), nomePet()), vestito: vestitoBit,
    contesto: () => S.vista, attivo: () => S.imp.compagno !== false && !!S.imp.configurato,
    // nella vista Bit c'è già quello grande; nella simulazione d'esame Bit si fa da parte, come in aula
    // in laboratorio niente Bit né suggerimenti: come all'esame
    visibile: () => S.vista !== 'bit' && S.vista !== 'dispensa' && S.vista !== 'laboratorio' && !(S.vista === 'quiz' && S.q.fase === 'sessione' && S.q.esame && !S.q.finito),
    lato: 84, osserva: $('#contenuto'), suono: t => S.lettore?.effetto(t),
  });
  S.armadioPrima = new Set(Gioco.armadio(S.gioco, S.prog, S.imp).sbloccati);
  aggiornaMini();
  setInterval(() => { aggiornaMini(); disegnaPetMini(); disegnaTmux(); }, 60000);
  $('#app').hidden = false;
  const intro = conIntro ? mostraIntro() : Promise.resolve();   // l'intro copre l'app mentre questa si disegna sotto
  $('#avvio').classList.add('via');
  setTimeout(() => $('#avvio')?.remove(), 500);
  vai(S.imp.vista && S.imp.vista !== 'codice' ? S.imp.vista : 'oggi');
  if (S.cat.avvisi?.length) console.warn(S.cat.avvisi);
  intro.then(async esito => {
    // la musica dell'app parte solo a sigla dell'intro sfumata (niente sovrapposizioni)
    if (esito?.codaAudio) await new Promise(r => setTimeout(r, esito.codaAudio));
    S.lettore.sblocca();
    if (!S.imp.configurato) return benvenuto();
    if (S.imp.musica_auto !== false && S.lettore.sorgente === 'colonna') S.lettore.play();
    if (giorniAllEsame() === 0) giornoEsame();          // il giorno dell'esame: prima di tutto, la calma
    else if (S.gioco.seriePersa && S.imp.rabbia_vista !== S.gioco.seriePersa.fine) setTimeout(rabbiaSerie, 700);   // serie spezzata: Bit si arrabbia
    else if (!S.imp.tour_visto && typeof avviaTour === 'function') setTimeout(avviaTour, 400);   // il giro guidato con Bit, una volta
    else if (S.imp.puntata !== false && S.imp.puntata_vista !== oggiISO() && ultimaPuntata()) puntataPrecedente();   // primo avvio del giorno
    else setTimeout(chiediStella, 6000);                // altrimenti, con calma, la stella su GitHub
    salvaschermoInAttesa();
  });
}

function disegnaMenu() {
  $('#menu').innerHTML = VISTE.map(([v, t]) => { if (v === 'bit') t = nomePet();
    return `<button class="voce-menu ${v === S.vista ? 'attiva' : ''}" data-azione="vai" data-vista="${v}" data-titolo="${esc(t)}">${ic(v)}<span>${esc(t)}</span></button>`; }).join('');
  $('#marchio-sotto').textContent = (S.imp.professore || '').trim() ? 'prof. ' + S.imp.professore.trim() : 'Allenatore d\'esame';
}

function mostraIntro() {
  if (typeof avviaIntro !== 'function' || $('.intro')) return Promise.resolve();
  return avviaIntro({
    nome: S.imp.nome, giorni: giorniAllEsame() ?? -1, quiz: S.cat.quiz.length, orale: S.cat.orale.length,
    esercizi: S.cat.esercizi.length, gpp: !!S.gpp, versione: 'v' + S.versione, musica: S.imp.musica !== false,
    professore: (S.imp.professore || '').trim(),
    livello: S.gioco?.livello, pet: nomePet(),
  });
}

function caricaDati(d) {
  S.imp = d.impostazioni; S.gpp = d.gpp; S.versione = d.versione; S.cartellaDati = d.cartella_dati;
  S.mac = d.sistema === 'mac'; S.sistema = d.sistema || 'windows';
  S.tempoEsecuzione = d.tempo_esecuzione || 4;
  document.documentElement.dataset.sistema = S.sistema;
  S.prog = Gioco.pulisci(d.progressi);
  // voci di prima del ripasso adattivo: convertite una volta, sparse sui prossimi giorni
  if (Ripasso.migra(S.prog)) setTimeout(() => salvaProgressi(), 0);
  for (const k of ['quiz', 'orale', 'esercizi']) S.prog[k] = S.prog[k] || {};
  S.prog.simulazioni = S.prog.simulazioni || [];
  if (d.errore || !d.catalogo) { erroreAvvio(d.errore || 'Contenuti non trovati.', true); return false; }
  S.cat = d.catalogo;
  S.quizPer = Object.fromEntries(S.cat.quiz.map(q => [q.id, q]));
  S.esPer = Object.fromEntries(S.cat.esercizi.map(e => [e.id, e]));
  S.moduli = Object.keys(S.cat.moduli).map(Number).sort((a, b) => a - b);
  if (!S.q.moduli) S.q.moduli = new Set(S.moduli.filter(m => S.cat.quiz.some(q => q.modulo === m)));
  return true;
}

function erroreAvvio(msg, conScelta) {
  $('#avvio')?.remove();
  document.body.insertAdjacentHTML('beforeend', `
    <div class="errore-avvio"><div class="card">
      ${ic('attenzione', 'grande arancio')}
      <h2>Non trovo i contenuti</h2>
      <p>${esc(msg)}</p>
      ${conScelta ? '<button class="btn primario" data-azione="scegli-dispensa">Scegli la cartella della dispensa…</button>' : ''}
    </div></div>`);
}

/* ---------------------------------------------------------------- utilità */
let _tSalva;
function salvaProgressi() { clearTimeout(_tSalva); _tSalva = setTimeout(() => api().salva_progressi(S.prog), 250); aggiornaGioco(); disegnaTmux(); }
function salvaImp(parz) { Object.assign(S.imp, parz); api().salva_impostazioni(parz); }
const oggiISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const maiuscola = t => t.charAt(0).toUpperCase() + t.slice(1);
const nomeModulo = m => +m === 0 ? 'Simulazione d\'esame' : `Modulo ${m}`;
const titoloModulo = m => S.cat.moduli[String(m)] || '';
const percento = (a, b) => b ? Math.round(100 * a / b) : 0;
const plur = (n, s, p) => `${n} ${n === 1 ? s : p}`;
const mmss = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}` : `${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}`; };
function mescola(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function campionePesato(lista, pesi, k) {
  return lista.map((x, i) => [Math.pow(Math.random(), 1 / Math.max(pesi[i], 1e-6)), x])
    .sort((a, b) => b[0] - a[0]).slice(0, k).map(p => p[1]);
}

function avviso(testo, tipo = '') {
  const el = document.createElement('div');
  el.className = 'avviso ' + tipo;
  el.innerHTML = (tipo === 'ok' ? ic('check') : tipo === 'errore' ? ic('attenzione') : '') + `<span>${esc(testo)}</span>`;
  $('#avvisi').appendChild(el);
  setTimeout(() => el.classList.add('via'), 2400);
  setTimeout(() => el.remove(), 2800);
}

/* ---------------------------------------------------------------- telefono: codice dei progressi */
const linkTelefono = () => (window.CONFIG?.linkTelefono || '').trim();
/* la regola di unione (per ogni voce vince la più recente) è in gioco.js, uguale sul telefono */
const unisciProgressi = (a, b) => Gioco.unisci(a, b);
/* il profilo viaggia con i progressi, così il telefono si personalizza da solo */
const CAMPI_PROFILO = ['nome', 'data_esame', 'professore', 'corso', 'accento', 'nome_pet', 'obiettivo_xp', 'armadio'];
function datiProgressi() {
  const profilo = Object.fromEntries(CAMPI_PROFILO.filter(k => S.imp[k] !== undefined && S.imp[k] !== '').map(k => [k, S.imp[k]]));
  const prog = { ...S.prog, data_esame: S.imp.data_esame };
  return { v: 2, prog, profilo };
}
const codiceProgressi = () => Sincro.codifica(datiProgressi());
/* tutto ciò che arriva da fuori passa da Gioco.pulisci (un XSS qui = codice eseguito sul PC) */
const pulisciDati = o => ({ prog: Gioco.pulisci(o.prog), profilo: Gioco.pulisciProfilo(o.profilo) });
const leggiCodiceProgressi = async c => pulisciDati(await Sincro.decodifica(c));
/* unione (mai sovrascrittura): per ogni voce vince il tentativo più recente */
function unisciDaFuori({ prog: remoto, profilo }, messaggio) {
  delete remoto.data_esame;
  S.prog = unisciProgressi(S.prog, remoto);
  Ripasso.migra(S.prog);   // un codice di una versione vecchia porta voci da convertire
  // il profilo dell'altro dispositivo riempie solo i campi ancora vuoti sul PC
  const vuoti = Object.fromEntries(Object.entries(profilo).filter(([k, v]) => CAMPI_PROFILO.includes(k) && v && !S.imp[k]));
  if (Object.keys(vuoti).length) { salvaImp(vuoti); applicaTema(); disegnaMenu(); aggiornaMini(); }
  salvaProgressi();
  avviso(messaggio, 'ok');
  if (S.vista === 'codice') disegnaLista(); else if (S.vista !== 'quiz') RENDER[S.vista]();
}
/* dopo «Verifica di nuovo» / «Indica g++…»: via i banner, impostazioni ridisegnate */
function aggiornaDopoGpp() {
  const f = $('#foglio');
  if (f && !f.hidden && $('#imp-codice')) apriImpostazioni();
  if (!S.gpp) return;
  $$('#banner-gpp').forEach(b => { if (!b.closest('#foglio')) b.remove(); });
  if (S.c?.ultimo?.senza_compilatore) { S.c.ultimo = null; disegnaConsole(); }
}

/* ---------------------------------------------------------------- tema */
function temaScuro() {
  const t = S.imp?.tema || 'auto';
  return t === 'scuro' || t === 'hacker' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
}
/* varianti del tema Terminale (temi.css): cambiano colori e sfondo, la struttura resta quella del Terminale */
const VARIANTI = [['', 'Classico'], ['synth', 'Synthwave'], ['blueprint', 'Blueprint'], ['gameboy', 'Game Boy']];
function applicaTema() {
  const scuro = temaScuro(), terminale = S.imp?.tema === 'hacker';
  document.documentElement.dataset.tema = terminale ? 'hacker' : scuro ? 'scuro' : 'chiaro';
  document.documentElement.dataset.variante = terminale ? (S.imp?.variante || '') : '';
  Gioco.applicaAccento(S.imp?.accento || Gioco.COLORI[0][0], terminale, document.documentElement, scuro);
  S.bit?.aggiorna();
  try { api().barra_titolo(scuro, scuro ? '#000000' : '#F5F5F7'); } catch (e) { /* non su Windows */ }
}

/* ---------------------------------------------------------------- navigazione */
const RENDER = { oggi: renderOggi, quiz: renderQuiz, orale: renderOrale, codice: renderCodice, bit: renderBit, dispensa: renderDispensa,
  laboratorio: renderLaboratorio };
function vai(v) {
  chiudiFinestre();
  if (S.vista === 'codice' && v !== 'codice') salvaCodice();
  if (S.vista === 'orale' && v !== 'orale') fermaTimerOrale();
  S.vista = v;
  $$('#menu .voce-menu').forEach(b => b.classList.toggle('attiva', b.dataset.vista === v));
  $$('.vista').forEach(s => { s.hidden = s.id !== 'v-' + v; });
  const sez = $('#v-' + v);
  sez.classList.remove('entra'); void sez.offsetWidth; sez.classList.add('entra');
  RENDER[v]();
  if (v !== 'codice') $('#contenuto').scrollTop = 0;
  salvaImp({ vista: v });
  S.bit?.cambiaVista();
  if (v !== 'bit') { S.fermaPioggia?.(); S.fermaPioggia = null; }
  disegnaTmux();
}

/* =====================================================================
   DISPENSA (PDF)
   Il PDF arriva da app.py in base64 e diventa un blob: il visualizzatore integrato di
   WebView2/WebKit ha già ricerca nel testo (Ctrl+F), zoom e segnalibri. A sinistra
   l'indice dei capitoli (dai segnalibri del PDF), filtrabile.
   ===================================================================== */
S.pdf = { url: null, variante: null, pagina: 1, cerca: '', aperti: new Set() };
const variantePdf = () => (S.imp.pdf_variante || (temaScuro() ? 'dark' : 'light'));
async function caricaPdf() {
  const v = variantePdf();
  if (S.pdf.url && S.pdf.variante === v) return true;
  const r = await api().pdf_dispensa(v);
  if (!r || r.errore) { S.pdf.errore = r?.errore || 'errore'; return false; }
  const bin = atob(r.dati), b = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
  if (S.pdf.url) URL.revokeObjectURL(S.pdf.url);
  S.pdf.url = URL.createObjectURL(new Blob([b], { type: 'application/pdf' }));
  S.pdf.variante = v; S.pdf.errore = null;
  return true;
}
const pulisciTitolo = t => String(t).replace(/\s*[\u2013\u2014\ufffd]\s*/, ' — ');
function indicePdf() {
  const ind = S.cat.pdf?.indice || [], q = S.pdf.cerca.trim().toLowerCase();
  const capitoli = [];
  for (const [liv, titolo, pagina] of ind) {
    if (liv === 1 || !capitoli.length) capitoli.push({ titolo: pulisciTitolo(titolo), pagina, sezioni: [] });
    else capitoli.at(-1).sezioni.push({ titolo: pulisciTitolo(titolo), pagina });
  }
  return capitoli.map((c, i) => {
    const sez = q ? c.sezioni.filter(s => (c.titolo + ' ' + s.titolo).toLowerCase().includes(q)) : c.sezioni;
    if (q && !sez.length && !c.titolo.toLowerCase().includes(q)) return '';
    const aperto = q || S.pdf.aperti.has(i);
    return `<div class="pdf-capitolo ${aperto ? 'aperto' : ''}">
      <div class="pdf-cap-riga"><button class="pdf-freccia" data-azione="pdf-apri-cap" data-i="${i}" aria-label="Sezioni">${ic('avanti', 'freccia')}</button>
        <button class="pdf-voce cap" data-azione="pdf-pagina" data-p="${c.pagina}">${esc(c.titolo)}<span>p. ${c.pagina}</span></button></div>
      ${aperto ? `<div class="pdf-sezioni">${sez.map(s => `<button class="pdf-voce" data-azione="pdf-pagina" data-p="${s.pagina}">${esc(s.titolo)}<span>p. ${s.pagina}</span></button>`).join('')}</div>` : ''}</div>`;
  }).join('') || '<p class="secondario piccola">Nessun capitolo con queste parole. Per cercare nel testo usa Ctrl+F dentro il PDF.</p>';
}
function mostraPagina(p) {
  S.pdf.pagina = +p || 1;
  const box = $('#pdf-box'); if (!box || !S.pdf.url) return;
  if (navigator.pdfViewerEnabled === false) {   // visualizzatore PDF integrato spento (criteri aziendali…)
    box.innerHTML = `<div class="console-attesa">${ic('libro')}<span>Il visualizzatore PDF integrato non è disponibile.
      <br><button class="btn primario piccolo" style="margin-top:12px" data-azione="pdf-esterno">Apri nel lettore PDF del sistema</button></span></div>`;
    return;
  }
  // un iframe nuovo: cambiare solo il #page di un blob già aperto non sposta il visualizzatore
  box.innerHTML = `<iframe class="pdf-frame" title="Dispensa in PDF" src="${S.pdf.url}#page=${S.pdf.pagina}&view=FitH"></iframe>`;
}
async function renderDispensa() {
  const el = $('#v-dispensa'), varianti = S.cat.pdf?.varianti || [];
  el.innerHTML = `<div class="pdf-layout">
    <aside class="pdf-indice">
      <div class="elenco-testa"><h2>Dispensa</h2></div>
      <label class="cerca">${ic('cerca')}<input id="pdf-cerca" placeholder="Cerca un capitolo o una sezione" value="${esc(S.pdf.cerca)}"></label>
      <div class="pdf-azioni">${varianti.length > 1 ? `<div class="segmentato piccolo" id="pdf-variante">
        <button data-v="light" class="${variantePdf() === 'light' ? 'attivo' : ''}">Chiara</button><button data-v="dark" class="${variantePdf() === 'dark' ? 'attivo' : ''}">Scura</button></div>` : ''}
        ${varianti.length ? `<button class="btn secondario piccolo" data-azione="pdf-esterno" title="Apri nel lettore PDF del sistema">${ic('cartella')}Apri fuori</button>` : ''}</div>
      <div class="pdf-strumenti"><button class="btn secondario piccolo" data-azione="ripasso-stampa" title="I tuoi errori più frequenti, l'orale da sistemare e i tuoi appunti, pronti da stampare">${ic('salva')}Ripasso pre-appello (PDF)</button>
        <button class="btn ${S.pdf.appunti ? 'primario' : 'secondario'} piccolo" data-azione="appunti-apri">${ic('libro')}${S.pdf.appunti ? 'Torna all’indice' : 'I tuoi appunti'}</button></div>
      ${S.pdf.appunti ? '<div class="pdf-voci" id="appunti-box"></div>' : `<div class="pdf-voci" id="pdf-voci">${indicePdf()}</div>`}
      <p class="secondario piccola pdf-nota">Dentro il PDF: <kbd>Ctrl</kbd> <kbd>F</kbd> cerca nel testo, la barra in alto ha zoom e segnalibri.</p>
    </aside>
    <div class="pdf-box" id="pdf-box"><div class="console-attesa"><span class="rotella grande"></span><span>Apro la dispensa…</span></div></div>
  </div>`;
  $('#pdf-cerca').addEventListener('input', ev => { S.pdf.cerca = ev.target.value; if (S.pdf.appunti) { S.pdf.appunti = false; return renderDispensa(); } $('#pdf-voci').innerHTML = indicePdf(); });
  if (S.pdf.appunti) montaAppunti();
  $('#pdf-variante')?.addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return;
    salvaImp({ pdf_variante: b.dataset.v }); renderDispensa(); });
  if (!varianti.length) {
    const link = (window.CONFIG?.linkPdf || '').trim();
    $('#pdf-box').innerHTML = `<div class="console-attesa">${ic('libro')}<span>${S.cat.fonte === 'copia'
      ? 'Questa copia dell\'app non ha la cartella della dispensa accanto, quindi non ho il PDF da mostrare.' : 'Nella cartella della dispensa non trovo dispensa-light.pdf o dispensa-dark.pdf.'}
      ${link ? `<br><button class="btn primario piccolo" style="margin-top:12px" data-azione="pdf-online">Apri la dispensa online</button>` : ''}
      <br><button class="btn secondario piccolo" style="margin-top:8px" data-azione="scegli-dispensa">Scegli la cartella della dispensa…</button></span></div>`;
    return;
  }
  if (await caricaPdf()) mostraPagina(S.pdf.pagina);
  else $('#pdf-box').innerHTML = `<div class="console-attesa">${ic('attenzione')}<span>Non riesco ad aprire il PDF (${esc(S.pdf.errore)}).</span></div>`;
}


/* =====================================================================
   STRUMENTI (strumenti.js, condivisi col telefono): difficoltà, debug,
   memoria, Stack & Heap, appunti, ripasso, simulazione di laboratorio
   ===================================================================== */
function alternaLivello(insieme, l) {
  if (insieme.has(l) && insieme.size > 1) insieme.delete(l); else insieme.add(l);
}

/* ---- Debug in 60 secondi (nella vista Quiz) ---- */
function registraDebug(id, ok, secondi) {
  S.prog.debug = S.prog.debug || {};
  const s = S.prog.debug[id] || (S.prog.debug[id] = { g: 0, s: 0 });
  if (ok && secondi >= 0) s.t = Math.min(s.t || 999, secondi);   // il tempo migliore (traguardo «Riflessi da debugger»)
  s[ok ? 'g' : 's'] = (s[ok ? 'g' : 's'] || 0) + 1;
  Ripasso.aggiorna(s, ok ? 2 : 0, 'quiz');
  s.ultima = ok; s.data = oggiISO();
  Gioco.registra(S.prog, 'p');
  S.bit?.reagisci(ok ? 'giusta' : 'sbagliata');
  salvaProgressi();
}
function renderDebug(el) {
  el.innerHTML = `<header class="testata riga"><div><div class="sopratitolo">Prova scritta · allenamento</div><h1>Debug in 60 secondi</h1>
      <p class="sottotitolo">Ogni programma ha un solo errore, di quelli che all'esame costano caro. Tocca la riga sbagliata.</p></div>
    <div class="testata-destra"><button class="btn secondario" data-azione="debug-esci">${ic('sinistra')}Quiz</button></div></header>
    <div class="debug-palco"><div id="debug-box"></div><div class="bit-posto" data-posto="orale" data-layout="colonna" data-lato="110" data-sguardo="sx"></div></div>`;
  S.debug?.distruggi();
  S.debug = new Strumenti.SfidaDebug({ el: $('#debug-box'), sfide: S.cat.debug || [], stato: id => (S.prog.debug || {})[id],
    registra: registraDebug, colora: t => cpp(t), suono: t => S.lettore?.effetto(t) });
}

/* ---- Palestra: «Ordina le righe», «Completa il codice», Pomodoro, Punti deboli (studio.js) ---- */
function registraStudio(tipo, id, ok) {
  const t = S.prog[tipo] || (S.prog[tipo] = {});
  const s = t[id] || (t[id] = { g: 0, s: 0 });
  s[ok ? 'g' : 's'] = (s[ok ? 'g' : 's'] || 0) + 1;
  Ripasso.aggiorna(s, ok ? 2 : 0, 'quiz');
  s.ultima = ok; s.data = oggiISO();
  Gioco.registra(S.prog, 'p');
  S.bit?.reagisci(ok ? 'giusta' : 'sbagliata');
  salvaProgressi();
}
function renderStudio(el, tipo) {
  const parsons = tipo === 'parsons';
  el.innerHTML = `<header class="testata riga"><div><div class="sopratitolo">Palestra · ripasso a intervalli</div><h1>${parsons ? 'Ordina le righe' : 'Completa il codice'}</h1>
      <p class="sottotitolo">${parsons ? 'Funzioni vere delle soluzioni della dispensa, con le righe mescolate. Ricostruirle fissa la struttura: cosa viene prima, cosa dopo.'
        : 'Funzioni vere della dispensa con le parole chiave tolte. Sono quelle che all\'esame si sbagliano scrivendo a mano.'}</p></div>
    <div class="testata-destra"><button class="btn secondario" data-azione="debug-esci">${ic('sinistra')}Quiz</button></div></header>
    <div class="debug-palco"><div id="studio-box"></div><div class="bit-posto" data-posto="orale" data-layout="colonna" data-lato="110" data-sguardo="sx"></div></div>`;
  S.studio?.distruggi?.();
  const moduli = S.q.moduli?.size ? new Set([...S.q.moduli].filter(Boolean)) : null;
  const Cl = parsons ? Studio.Parsons : Studio.Cloze;
  S.studio = new Cl({ el: $('#studio-box'), cat: S.cat, moduli: moduli && moduli.size ? moduli : null,
    stato: id => (S.prog[tipo] || {})[id], registra: (id, ok) => registraStudio(tipo, id, ok),
    colora: t => cpp(t), suono: t => S.lettore?.effetto(t) });
}
function apriPomodoro() {
  if (S.pomodoro?.el?.isConnected) { S.pomodoro.aperto = true; S.pomodoro.disegna(); return; }
  chiudiFinestre('pomodoro'); suonoFinestra('apri');
  S.pomodoro = new Studio.Pomodoro({
    quiz: n => Ripasso.scegli(S.cat.quiz.filter(q => q.modulo), q => S.prog.quiz[q.id], n, { tipo: 'quiz' }).map(q => Ripasso.presenta(q)),
    rispondi: (q, ok) => { registraQuiz(q, ok); salvaProgressi(); S.bit?.reagisci(ok ? 'giusta' : 'sbagliata'); },
    fatto: () => { Gioco.registra(S.prog, 'pm'); salvaProgressi(); },
    suono: t => S.lettore?.effetto(t), avviso: t => avviso(t, 'ok'), bit: t => S.bit?.reagisci(t),
    pet: umore => { const st = S.gioco || statoGioco(); return svgPet(Gioco.pet(st, nomePet()).indice, umore, 44); },
    chiuso: () => { S.pomodoro = null; },
  });
}
function apriPuntiDeboli() {
  const righe = Studio.puntiDeboli(S.cat, S.prog);
  const pct = v => v == null ? '—' : Math.round(v * 100) + '%';
  const tre = righe.slice(0, 3);
  const es = tre.map(r => r.prossimo).filter(Boolean)[0];
  const esObj = es && S.cat.esercizi.find(e => e.id === es);
  apriFoglio(`<div class="foglio-testa riga"><div><div class="sopratitolo">Padronanza per modulo</div><h3 style="margin:0">Punti deboli</h3></div><span class="spazio"></span>
      <button class="btn icona piccolo secondario" data-azione="chiudi-foglio">${ic('x')}</button></div>
    <div class="deboli" style="overflow:auto;flex:1">
      <div class="deboli-piano card">
        <div class="etichetta-campo">Studia questo ora</div>
        <ol>
          <li><b>15 domande</b> sui moduli ${tre.map(r => 'M' + r.modulo).join(', ')} (${tre.map(r => esc(CORTI[r.modulo] || titoloModulo(r.modulo))).join(', ')}).</li>
          <li><b>3 domande d'orale</b> del Modulo ${tre[0]?.modulo}, ad alta voce.</li>
          ${esObj ? `<li><b>L'esercizio ${esc(esObj.numero ? esObj.modulo + '.' + esObj.numero : '')} «${esc(esObj.titolo)}»</b>, senza guardare la soluzione.</li>` : ''}
        </ol>
        <div class="azioni"><button class="btn primario" data-azione="deboli-via" data-ms="${tre.map(r => r.modulo).join(',')}">${ic('quiz')}Inizia dalle domande</button>
          ${esObj ? `<button class="btn secondario" data-azione="deboli-es" data-id="${esObj.id}">${ic('codice')}Apri l'esercizio</button>` : ''}</div>
      </div>
      <p class="secondario piccola">Padronanza = quanto sono salite nel ripasso le domande del quiz (50%) e d'orale (25%) e quanti esercizi hai fatto (25%). Dal più debole al più forte.</p>
      <div class="deboli-tabella">${righe.map((r, k) => `<div class="deboli-riga ${k < 3 ? 'caldo' : ''}">
        <div class="deboli-nome"><b>M${r.modulo}</b> ${esc(CORTI[r.modulo] || titoloModulo(r.modulo))}</div>
        <div class="deboli-barra"><i style="width:${r.punteggio}%"></i><span>${r.punteggio}%</span></div>
        <div class="deboli-dati secondario">quiz ${pct(r.quiz)} · orale ${pct(r.orale)} · esercizi ${r.fatti}/${r.nEs}${r.sbagliate ? ` · <span class="rosso">${r.sbagliate} da rivedere</span>` : ''}</div>
        <button class="btn secondario piccolo" data-azione="deboli-modulo" data-m="${r.modulo}">Quiz</button></div>`).join('')}</div>
    </div>`, 'largo');
}

/* ---- Controlla memoria (console del Codice) ---- */
async function controllaMemoria() {
  if (!S.c.id || !S.c.editor) return;
  S.c.scheda = 'memoria'; segnaSchede();
  $('#console-corpo').innerHTML = `<div class="console-attesa"><span class="rotella grande"></span><span>Compilo con il controllo di new e delete${S.mac || S.sistema === 'linux' ? ' (e AddressSanitizer)' : ''}…</span></div>`;
  let r;
  try { r = await api().controlla_memoria(S.c.id, S.c.editor.valore, S.c.input || ''); }
  catch (err) { r = { compilato: false, diagnostica: [], messaggi: String(err) }; }
  S.c.memoria = r;
  if (r.compilato && r.bilancio) {
    const pulito = !r.bilancio.persi_blocchi && !(r.errori || []).length;
    if (pulito) { Gioco.registra(S.prog, 'm'); salvaProgressi(); }   // traguardo «Memoria di ferro»
    S.bit?.reagisci(pulito ? 'memoriaOk' : 'memoriaPersa');
  } else if (r.compilato === false) S.bit?.reagisci(Gioco.reazioneCompilazione(r) || 'compilaErrore');
  if (r.compilato) S.c.editor.segnaErrori((r.errori || []).map(x => ({ riga: x.riga, colonna: 1, tipo: 'errore', testo: x.testo }))
    .concat((r.perdite || []).map(p => ({ riga: p.riga, colonna: 1, tipo: 'avviso', testo: `memoria persa: ${p.byte} byte (${plur(p.blocchi, 'blocco', 'blocchi')}) allocati qui` }))));
  disegnaMemoria();
}
function disegnaMemoria() {
  const corpo = $('#console-corpo'), stato = $('#console-stato'), r = S.c.memoria;
  if (!r) {
    stato.innerHTML = '';
    corpo.innerHTML = `<div class="console-attesa">${ic('bersaglio')}<span>Premi <b>Controlla memoria</b>: il programma viene compilato con un controllo di ogni <code>new</code> e <code>delete</code>
      e alla fine vedi il bilancio esatto: blocchi persi (con la riga dove sono stati allocati), doppi <code>delete</code>, <code>new[]</code> liberati senza quadre, scritture oltre la fine o dopo il <code>delete</code>.</span></div>`;
    return;
  }
  if (!r.compilato) {
    stato.innerHTML = `<span class="pill no">${ic('x')}Non compila</span>`;
    corpo.innerHTML = r.senza_compilatore ? bannerGpp() : `<pre class="uscita">${esc(r.messaggi || '')}</pre>`;
    return;
  }
  const b = r.bilancio, pulito = b && !b.persi_blocchi && !(r.errori || []).length;
  stato.innerHTML = `<span class="pill ${pulito ? 'ok' : 'no'}">${pulito ? ic('check') + 'Memoria in ordine' : ic('attenzione') + 'Problemi di memoria'}</span>`;
  corpo.innerHTML = `
    ${r.nota ? `<div class="banner errore">${ic('attenzione')}<span>${esc(r.nota)}</span></div>` : ''}
    ${b ? `<div class="mem-bilancio">
      <div><b>${b.allocazioni}</b><span>new eseguiti</span></div><div><b>${b.liberazioni}</b><span>delete eseguiti</span></div>
      <div class="${b.persi_blocchi ? 'male' : 'bene'}"><b>${b.persi_byte}</b><span>byte persi (${plur(b.persi_blocchi, 'blocco', 'blocchi')})</span></div>
      <div><b>${b.picco}</b><span>byte al massimo in uso</span></div></div>` : ''}
    ${(r.errori || []).map(x => `<button class="diag errore" data-azione="vai-riga" data-r="${x.riga}"><span class="diag-riga">Riga ${x.riga}</span><span class="diag-testo">${esc(x.testo)} (blocco allocato a questa riga)</span>${ic('avanti')}</button>`).join('')}
    ${(r.perdite || []).map(p => `<button class="diag avviso" data-azione="vai-riga" data-r="${p.riga}"><span class="diag-riga">Riga ${p.riga}</span><span class="diag-testo">${p.byte} byte mai liberati: ${plur(p.blocchi, 'blocco allocato', 'blocchi allocati')} qui con new${p.array ? '[]' : ''}. Manca un delete${p.array ? '[]' : ''} (distruttore? Regola dei Tre?)</span>${ic('avanti')}</button>`).join('')}
    ${pulito ? `<div class="suggerimento">${ic('check')} Ogni <code>new</code> ha il suo <code>delete</code>: nessuna perdita, nessun errore.</div>` : ''}
    ${r.asan ? `<details open><summary>AddressSanitizer</summary><pre class="uscita rosso">${esc(r.asan)}</pre></details>` : ''}
    <details><summary>Output del programma</summary><pre class="uscita">${r.stdout ? esc(r.stdout) : '(nessun output)'}</pre></details>
    <p class="secondario piccola">Controllati solo i <code>new</code> scritti nel tuo codice (non quelli interni di <code>string</code> e <code>iostream</code>). L'input usato è quello della scheda Input.</p>`;
}

/* ---- Stack & Heap ---- */
function apriVisualizzatore() {
  apriFoglio(`<div class="foglio-testa riga"><h3 style="margin:0">Stack &amp; Heap</h3><span class="spazio"></span>
      <button class="btn icona piccolo secondario" data-azione="chiudi-foglio" aria-label="Chiudi">${ic('x')}</button></div>
    <p class="secondario" style="margin:4px 0 12px">Scegli la struttura, scrivi un valore e un'operazione: segui passo per passo dove finiscono i nodi (heap) e cosa contengono i puntatori (stack).</p>
    <div id="viz-box" style="overflow:auto;flex:1"></div>`, 'largo');
  new Strumenti.Visualizzatore($('#viz-box'));
}

/* ---- Appunti e ripasso pre-appello (scheda Dispensa) ---- */
function montaAppunti() {
  const box = $('#appunti-box'); if (!box) return;
  new Strumenti.Appunti({ el: box, moduli: [[0, 'Generale'], ...S.moduli.filter(m => m > 0).map(m => [m, titoloModulo(m)])],
    leggi: () => S.imp.appunti || {}, salva: a => salvaImp({ appunti: a }), modulo: S.imp.ultimo_modulo_appunti || 0 });
}
function stampaRipasso() {
  Strumenti.stampaRipasso({ cat: S.cat, prog: S.prog, appunti: S.imp.appunti || {}, nome: S.imp.nome, data_esame: S.imp.data_esame,
    moduloTitolo: titoloModulo });
  avviso('Nella finestra di stampa scegli «Salva come PDF» (o «Microsoft Print to PDF»)');
}

/* ---- Simulazione della prova di laboratorio ---- */
const fmtMin = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60;
  return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
function estraiProblemi(n) {
  const tutti = S.cat.problemi || [], mix = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
  const oop = mix(tutti.filter(p => p.categoria === 'oop')), str = mix(tutti.filter(p => p.categoria !== 'oop'));
  const scelti = [...oop.slice(0, 1), ...str.slice(0, n - 1)];
  for (const p of mix(tutti)) if (scelti.length < n && !scelti.includes(p)) scelti.push(p);
  return scelti.slice(0, n);
}
function renderLaboratorio() {
  const el = $('#v-laboratorio'), L = S.lab;
  if (L.fase === 'prova') return renderLabProva(el);
  if (L.fase === 'esito') return renderLabEsito(el);
  const storico = (S.prog.laboratori || []).slice(-6).reverse();
  el.innerHTML = `<div class="lab-scelta">
    <header class="testata"><div class="sopratitolo">Prova pratica</div><h1>Simulazione di laboratorio</h1>
      <p class="sottotitolo">Come in aula: ${L.n} problemi, cronometro vero, niente soluzioni né suggerimenti. Alla consegna il tuo programma
      viene eseguito su più test nascosti (non solo sull'esempio) e ricevi un voto in trentesimi.</p></header>
    <div class="card blocco"><div class="etichetta-campo">Problemi</div>
      <div class="segmentato">${[2, 3].map(n => `<button class="${L.n === n ? 'attivo' : ''}" data-azione="lab-n" data-n="${n}">${n} problemi</button>`).join('')}</div>
      <p class="secondario descr-modo">Uno su OOP o template, ${L.n === 2 ? 'uno' : 'due'} sulle strutture dati (liste, BST…). Ogni problema vale ${L.n === 2 ? 15 : 10} punti, divisi tra i suoi test.</p>
      <div class="etichetta-campo" style="margin-top:14px">Tempo</div>
      <div class="segmentato">${[90, 120].map(m => `<button class="${L.minuti === m ? 'attivo' : ''}" data-azione="lab-minuti" data-m="${m}">${m} minuti</button>`).join('')}</div></div>
    <div class="card blocco"><div class="etichetta-campo">Regole</div><div class="testo-ricco">
      <p>Il <code>main</code> di ogni problema è già scritto e legge dei comandi da tastiera: completa le classi e le funzioni. Puoi compilare e provare l'esempio quante volte vuoi.</p>
      <p>Voto: i punti di ogni problema sono proporzionali ai test superati; un programma che non compila prende zero. La lode arriva con tutti i test superati, nessun avviso del compilatore e nessuna perdita di memoria.</p></div></div>
    <div class="avvio-quiz"><div class="avvio-info"><div class="grande-info"><b>${L.n}</b> problemi · <b>${L.minuti}</b> minuti</div>
      <span class="secondario">${(S.cat.problemi || []).length} problemi nella banca</span></div>
      <button class="btn primario grande" data-azione="lab-inizia" ${S.gpp ? '' : 'disabled'}>Inizia ${ic('destra')}</button></div>
    ${S.gpp ? '' : bannerGpp()}
    ${storico.length ? `<div class="card blocco"><div class="etichetta-campo">Le tue prove</div><div class="storico">${storico.map(l => `<div class="storico-riga">
      <span>${esc(new Date(l.data + 'T00:00:00').toLocaleDateString('it-IT', { day: 'numeric', month: 'long' }))}</span>
      <div class="barretta lunga"><i style="width:${percento(l.voto, 30)}%;background:var(--${l.voto >= 18 ? 'verde' : 'rosso'})"></i></div>
      <b>${l.voto}${l.lode ? 'L' : ''}/30</b><span class="pill ${l.voto >= 18 ? 'ok' : 'no'}">${l.voto >= 18 ? 'Superata' : 'Insufficiente'}</span></div>`).join('')}</div></div>` : ''}
  </div>`;
}
function labInizia() {
  const probs = estraiProblemi(S.lab.n);
  if (!probs.length) return avviso('Nessun problema nella banca dell\'Eserciziario.');
  S.lab = { ...S.lab, fase: 'prova', problemi: probs, att: probs[0].id, codici: Object.fromEntries(probs.map(p => [p.id, p.partenza])),
    inizio: Date.now(), scadenza: Date.now() + S.lab.minuti * 60000, esempio: {} };
  clearInterval(S.lab.timer);
  S.lab.timer = setInterval(labTic, 1000);
  renderLaboratorio();
}
function labTic() {
  const resto = (S.lab.scadenza - Date.now()) / 1000, t = $('#lab-timer');
  if (t) { t.textContent = fmtMin(resto); t.classList.toggle('urgente', resto < 600); }
  if (resto <= 0 && S.lab.fase === 'prova') { clearInterval(S.lab.timer); avviso('Tempo scaduto: consegna automatica.'); labConsegna(true); }
}
function labSalvaAttuale() {
  if (S.lab.editor && S.lab.att) { S.lab.codici[S.lab.att] = S.lab.editor.valore; api().salva_codice('lab-' + S.lab.att, S.lab.editor.valore); }
}
function renderLabProva(el) {
  const L = S.lab, p = L.problemi.find(x => x.id === L.att), es = L.esempio[p.id];
  el.innerHTML = `<div class="lab-prova">
    <div class="lab-barra"><button class="btn fantasma piccolo" data-azione="lab-esci">${ic('sinistra')}Abbandona</button>
      <div class="segmentato piccolo">${L.problemi.map((x, k) => `<button class="${x.id === L.att ? 'attivo' : ''}" data-azione="lab-scheda" data-id="${x.id}">${k + 1}. ${esc(x.titolo)}</button>`).join('')}</div>
      <span class="spazio"></span><span class="pill timer" id="lab-timer">${fmtMin((L.scadenza - Date.now()) / 1000)}</span>
      <button class="btn primario piccolo" data-azione="lab-consegna">Consegna</button></div>
    <div class="lab-corpo">
      <div class="lab-traccia testo-ricco"><h3>${esc(p.titolo)}</h3>${p.testo}
        ${p.esempio ? `<div class="etichetta-campo">Esempio: input</div><pre class="uscita">${esc(p.esempio.input)}</pre>
        <div class="etichetta-campo">Esempio: output atteso</div><pre class="uscita">${esc(p.esempio.output)}</pre>` : ''}
        <p class="secondario piccola">Alla consegna il programma viene provato su ${plur(p.n_test, 'test', 'test')} (questo esempio compreso).</p></div>
      <div class="lab-destra">
        <div class="editor-card"><div class="editor-barra"><span class="file">${ic('codice')}${esc(p.id)}.cpp</span><span class="spazio"></span>
          <button class="btn secondario piccolo" data-azione="formatta">${ic('codice')}Formatta</button>
          <button class="btn primario piccolo" data-azione="lab-prova" id="lab-bottone">${ic('play')}Compila e prova l'esempio</button></div>
          <div class="editor" id="lab-editor"></div></div>
        <div class="console lab-console"><div class="console-corpo" id="lab-console">${es ? es.html : `<div class="console-attesa">${ic('terminale')}<span>Compila e prova il tuo programma sull'input dell'esempio. <kbd>Ctrl</kbd><kbd>↵</kbd></span></div>`}</div></div>
      </div></div></div>`;
  evidenziaBlocchi(el);
  L.editor = new Editor($('#lab-editor'), { onCambio: () => { clearTimeout(L.tAuto); L.tAuto = setTimeout(labSalvaAttuale, 1500); },
    onEsegui: () => labProva(), onSalva: () => labSalvaAttuale() });
  L.editor.valore = L.codici[p.id];
  S.c.editor = L.editor;   // «Formatta» e le scorciatoie dell'editor
}
function labScheda(id) { labSalvaAttuale(); S.lab.att = id; renderLaboratorio(); }
async function labProva() {
  const L = S.lab, p = L.problemi.find(x => x.id === L.att);
  labSalvaAttuale();
  const b = $('#lab-bottone'); if (b) { b.disabled = true; b.innerHTML = '<span class="rotella"></span>Compilazione…'; }
  const r = await api().esegui('lab-' + p.id, L.codici[p.id], p.esempio?.input || '', S.tempoEsecuzione);
  let html;
  if (!r.compilato) html = `<div class="banner errore">${ic('x')}<span>Non compila: il voto di questo problema sarebbe zero.</span></div><pre class="uscita">${esc(r.messaggi || '')}</pre>`;
  else {
    const c = p.esempio ? await api().confronta(p.esempio.output, r.stdout || '') : null;
    html = `${r.nota ? `<div class="banner errore">${ic('attenzione')}<span>${esc(r.nota)}</span></div>` : ''}
      ${c ? `<div class="pill ${c.uguale ? 'ok' : 'no'}" style="margin-bottom:8px">${c.uguale ? ic('check') + 'Esempio superato' : ic('x') + 'L\'output dell\'esempio è diverso'}</div>` : ''}
      ${(r.diagnostica || []).filter(d => d.tipo === 'avviso').length ? `<p class="secondario piccola">${plur(r.diagnostica.filter(d => d.tipo === 'avviso').length, 'avviso', 'avvisi')} del compilatore: per la lode non ce ne devono essere.</p>` : ''}
      <pre class="uscita">${r.stdout ? esc(r.stdout) : '(nessun output)'}</pre>`;
  }
  L.esempio[p.id] = { html };
  if (S.vista === 'laboratorio' && L.att === p.id) { $('#lab-console').innerHTML = html; const bb = $('#lab-bottone'); if (bb) { bb.disabled = false; bb.innerHTML = `${ic('play')}Compila e prova l'esempio`; } }
}
async function labConsegna(forza) {
  const L = S.lab;
  if (L.fase !== 'prova') return;
  if (!forza && !await chiedi({ titolo: 'Consegnare la prova?', testo: 'Il programma di ogni problema verrà eseguito su tutti i test, anche quelli nascosti. Dopo non potrai più modificarlo.', ok: 'Consegna', annulla: 'Continua' })) return;
  labSalvaAttuale();
  clearInterval(L.timer);
  L.fase = 'correzione';
  $('#v-laboratorio').innerHTML = `<div class="console-attesa" style="height:100%">${ic('orologio')}<span class="rotella grande"></span><span>Correzione in corso: compilo ed eseguo ogni problema su tutti i test…</span></div>`;
  const r = await api().valuta_laboratorio(L.problemi.map(p => ({ id: p.id, codice: L.codici[p.id] })));
  if (r.errore) { avviso(r.errore, 'errore'); L.fase = 'prova'; L.timer = setInterval(labTic, 1000); return renderLaboratorio(); }
  L.esito = r; L.fase = 'esito'; L.minutiUsati = Math.round((Date.now() - L.inizio) / 60000);
  S.prog.laboratori = S.prog.laboratori || [];
  S.prog.laboratori.push({ data: oggiISO(), voto: r.voto, lode: r.lode, minuti: L.minutiUsati, problemi: L.problemi.map(p => p.id) });
  Gioco.registra(S.prog, 's');
  inScena(() => Cinema.voto({ tipo: 'lab', valore: r.voto, su: 30, soglia: 18, superato: !!r.superato, lode: !!r.lode,
    nota: r.lode ? 'Tutti i test, zero avvisi, zero perdite di memoria. Da manuale.' : r.superato ? 'Prova superata. Guarda i test falliti: lì c\'è il prossimo punto.'
      : 'Non ancora. Apri i test che non passano e confronta gli output: il voto sale in fretta.', audio: audioScene() }), 300);
  salvaProgressi();
  renderLaboratorio();
  setTimeout(() => S.bit?.reagisci(r.superato ? 'simulazioneOk' : 'simulazioneNo'), 400);
}
async function labEsci() {
  if (!await chiedi({ titolo: 'Abbandonare la prova?', testo: 'Il codice resta salvato, ma la prova non viene corretta né registrata.', ok: 'Abbandona', annulla: 'Continua', pericolo: true })) return;
  labSalvaAttuale(); clearInterval(S.lab.timer);
  S.lab = { fase: 'scelta', n: S.lab.n, minuti: S.lab.minuti }; renderLaboratorio();
}
function renderLabEsito(el) {
  const L = S.lab, r = L.esito;
  el.innerHTML = `<div class="lab-scelta">
    <div class="lab-voto ${r.superato ? 'ok' : 'no'}"><b>${r.voto}${r.lode ? '<sup>L</sup>' : ''}</b><span>/ 30</span></div>
    <h1 style="text-align:center">${r.lode ? 'Trenta e lode.' : r.superato ? 'Prova superata.' : 'Non ancora sufficiente.'}</h1>
    <p class="secondario" style="text-align:center">${r.punti} punti · ${L.minutiUsati} minuti su ${L.minuti}${r.superato ? '' : ' · servono 18 punti'}</p>
    ${r.problemi.map(p => { const pr = L.problemi.find(x => x.id === p.id), m = p.memoria || {}; return `<div class="card blocco">
      <div class="riga-campo"><div class="etichetta-campo">${esc(pr?.titolo || p.id)}</div><b>${p.punti} / ${p.peso} punti</b></div>
      ${!p.compilato ? `<div class="banner errore">${ic('x')}<span>Non compila: zero punti.</span></div><details><summary>Messaggi del compilatore</summary><pre class="uscita">${esc(p.messaggi)}</pre></details>`
      : `<div class="lab-test">${p.test.map(t => `<span class="pill ${t.ok ? 'ok' : 'no'}" title="${t.visibile ? 'Esempio visibile' : 'Test nascosto'}">${t.ok ? ic('check') : ic('x')}${t.visibile ? 'esempio' : 'test ' + t.nome}</span>`).join('')}</div>
        <p class="secondario piccola">${p.superati} test superati su ${p.totale}${p.avvisi ? ` · ${plur(p.avvisi, 'avviso', 'avvisi')} del compilatore` : ''}${m.bilancio ? ` · memoria: ${m.perdite?.length ? m.bilancio.persi_byte + ' byte persi' : 'nessuna perdita'}${m.errori?.length ? ', ' + m.errori.length + ' errori' : ''}` : ''}</p>
        ${p.test.filter(t => !t.ok).slice(0, 2).map(t => `<details><summary>Test ${esc(t.nome)} non superato${t.nota ? ': ' + esc(t.nota) : ''}</summary>
          <div class="lab-diff"><div><div class="etichetta-campo">Input</div><pre class="uscita">${esc(t.input)}</pre></div>
          <div><div class="etichetta-campo">Atteso</div><pre class="uscita">${esc(t.atteso)}</pre></div>
          <div><div class="etichetta-campo">Il tuo programma</div><pre class="uscita">${esc(t.ottenuto) || '(niente)'}</pre></div></div></details>`).join('')}`}
      <div class="azioni"><button class="btn secondario piccolo" data-azione="lab-soluzione" data-id="${p.id}">${ic('libro')}Soluzione di riferimento</button></div></div>`; }).join('')}
    <div class="azioni centro"><button class="btn primario" data-azione="lab-nuova">Nuova simulazione</button></div></div>`;
}
function labSoluzione(id) {
  const p = (S.cat.problemi || []).find(x => x.id === id); if (!p) return;
  apriFoglio(`<div class="foglio-testa riga"><h3 style="margin:0">Soluzione · ${esc(p.titolo)}</h3><span class="spazio"></span>
    <button class="btn icona piccolo secondario" data-azione="chiudi-foglio">${ic('x')}</button></div>
    <div style="overflow:auto;flex:1"><pre class="cpp">${esc(p.soluzione)}</pre></div>`, 'largo');
}


/* =====================================================================
   HUD: palette comandi (Ctrl+K) e barra di stato in stile tmux
   ===================================================================== */
function comandi() {
  const c = [
    ...VISTE.map(([v, t], k) => ({ t: 'Vai a ' + (v === 'bit' ? nomePet() : t), ic: v, tasto: 'Ctrl+' + (k + 1), f: () => vai(v) })),
    { t: 'Ripasso di oggi (quiz)', ic: 'ripeti', f: () => AZIONI['quiz-ripasso']() },
    { t: 'Simulazione del quiz (30 domande)', ic: 'orologio', f: () => AZIONI['quiz-esame']?.() },
    { t: 'Simulazione di laboratorio con voto', ic: 'orologio', f: () => vai('laboratorio') },
    { t: 'Debug in 60 secondi', ic: 'bersaglio', f: () => { vai('quiz'); S.q.fase = 'debug'; renderQuiz(); } },
    { t: 'Ordina le righe (funzioni mescolate)', ic: 'ordina', f: () => AZIONI['studio-parsons']() },
    { t: 'Completa il codice (parole mancanti)', ic: 'codice', f: () => AZIONI['studio-cloze']() },
    { t: 'Pomodoro con ' + nomePet(), ic: 'pomodoro', f: () => apriPomodoro() },
    { t: 'Punti deboli: cosa studiare ora', ic: 'bersaglio', f: () => apriPuntiDeboli() },
    { t: 'Stack & Heap', ic: 'altro', f: () => apriVisualizzatore() },
    { t: 'Guardaroba di ' + nomePet(), ic: 'bit', f: () => apriArmadio() },
    { t: 'Lettore musicale', ic: 'musica', tasto: 'Ctrl+M muto', f: () => S.lettore?.apri() },
    { t: 'Ripasso pre-appello (PDF)', ic: 'salva', f: () => stampaRipasso() },
    { t: 'Impostazioni', ic: 'impostazioni', tasto: 'Ctrl+,', f: () => apriImpostazioni() },
    ...S.moduli.filter(m => m > 0).map(m => ({ t: `Quiz del Modulo ${m} · ${titoloModulo(m)}`, ic: 'quiz', f: () => AZIONI['quiz-modulo']({ m }) })),
    ...S.cat.esercizi.map(e => ({ t: `${e.modulo ? 'M' + e.modulo : 'Esame'} · ${e.tipo === 'es' ? e.numero + '. ' : ''}${e.titolo}`, ic: 'codice', piccolo: true,
      f: () => { if (S.vista !== 'codice') vai('codice'); apriEsercizio(e.id); } })),
  ];
  return c;
}
function punteggio(testo, q) {   // ricerca «a salti»: le lettere nell'ordine, premiando parole intere e inizio
  testo = testo.toLowerCase(); q = q.toLowerCase().trim();
  if (!q) return 1;
  if (testo.includes(q)) return 100 - testo.indexOf(q);
  let i = 0, p = 0;
  for (const c of q) { const k = testo.indexOf(c, i); if (k < 0) return 0; p += k === i ? 2 : 1; i = k + 1; }
  return p;
}
function apriComandi() {
  document.querySelector('.cmdk-velo')?.remove();
  chiudiFinestre('cmdk'); suonoFinestra('apri');
  const tutti = comandi();
  const velo = document.createElement('div');
  velo.className = 'cmdk-velo';
  velo.innerHTML = `<div class="cmdk" role="dialog" aria-label="Palette dei comandi"><input placeholder="Cerca un comando, un modulo, un esercizio…" aria-label="Comando">
    <div class="cmdk-lista" role="listbox"></div></div>`;
  document.body.appendChild(velo);
  const inp = velo.querySelector('input'), lista = velo.querySelector('.cmdk-lista');
  let trovati = [], sel = 0;
  const disegna = () => {
    const q = inp.value;
    trovati = tutti.map(c => [punteggio(c.t, q), c]).filter(([p, c]) => p > 0 && (q.trim() || !c.piccolo)).sort((a, b) => b[0] - a[0]).slice(0, 40).map(x => x[1]);
    sel = Math.min(sel, Math.max(0, trovati.length - 1));
    lista.innerHTML = trovati.map((c, k) => `<button class="cmdk-voce ${k === sel ? 'sel' : ''}" data-k="${k}" role="option" aria-selected="${k === sel}">${ic(c.ic)}<span>${esc(c.t)}</span>${c.tasto ? `<small>${esc(c.tasto)}</small>` : ''}</button>`).join('')
      || '<div class="cmdk-vuoto">Nessun comando con queste lettere.</div>';
    lista.querySelector('.sel')?.scrollIntoView({ block: 'nearest' });
  };
  const chiudi = () => chiudiAnimato(velo);
  const esegui = k => { const c = trovati[k]; velo.remove(); c?.f(); };
  inp.addEventListener('input', () => { sel = 0; disegna(); });
  inp.addEventListener('keydown', ev => {
    if (ev.key === 'ArrowDown') { ev.preventDefault(); sel = Math.min(trovati.length - 1, sel + 1); disegna(); }
    else if (ev.key === 'ArrowUp') { ev.preventDefault(); sel = Math.max(0, sel - 1); disegna(); }
    else if (ev.key === 'Enter') { ev.preventDefault(); esegui(sel); }
    else if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); chiudi(); }
  });
  velo.addEventListener('click', ev => { if (ev.target === velo) return chiudi(); const b = ev.target.closest('.cmdk-voce'); if (b) esegui(+b.dataset.k); });
  disegna(); inp.focus();
}
/* indicatore in alto a destra: SOLO data dell'appello, serie, livello e ora (richiesta dello studente) */
function ritmo() {
  const g = giorniAllEsame();
  if (g === null || g < 1) return null;
  const es = S.cat.esercizi.filter(e => e.tipo === 'es' && !S.prog.esercizi[e.id]?.fatto).length;
  const quiz = S.cat.quiz.filter(q => !S.prog.quiz[q.id]?.ultima).length;
  const orale = S.cat.orale.filter(o => !Ripasso.sicura(S.prog.orale[o.id], 'orale')).length;
  return { g, es: Math.ceil(es / g), quiz: Math.ceil(quiz / g), orale: Math.ceil(orale / g) };
}
function disegnaTmux() {
  const el = $('#tmux'); if (!el || !S.cat) return;
  const st = S.gioco || statoGioco(), ora = new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
  const g = giorniAllEsame(), data = g === null ? null : new Date(S.imp.data_esame + 'T12:00:00').toLocaleDateString('it-IT', { day: 'numeric', month: 'short' });
  const appello = data ? `<span class="hud-voce" title="${g > 0 ? `Mancano ${g} ${g === 1 ? 'giorno' : 'giorni'} all'appello` : g === 0 ? "L'appello è oggi" : 'Appello passato'}">${Gioco.iconaPixel('calendario', 12, 'hud-ic')}<b>${esc(data)}</b></span>`
    : `<button class="hud-voce link" data-azione="impostazioni" title="Imposta la data dell'appello">${Gioco.iconaPixel('calendario', 12, 'hud-ic')}appello?</button>`;
  el.innerHTML = `${appello}<span class="hud-voce ${st.serie ? '' : 'spento'}" title="Serie: giorni di studio di fila">${Gioco.iconaPixel('fiamma', 12, 'hud-ic')}<b>${st.serie}</b></span>
    <span class="hud-voce" title="Livello di ${esc(nomePet())}">LV <b>${st.livello}</b></span><span class="hud-voce hud-ora">${ora}</span>`;
}

/* --- pannelli comprimibili: barra principale (Ctrl+B) ed elenco esercizi (Ctrl+E) --- */
function applicaPannelli() {
  const stretta = !!S.imp.barra_stretta, senzaElenco = !!S.imp.elenco_nascosto;
  $('#app').classList.toggle('stretta', stretta);
  $$('#menu .voce-menu').forEach(b => b.title = stretta ? b.dataset.titolo : '');
  $('#voce-impostazioni').title = stretta ? 'Impostazioni' : '';
  $('#riduci-barra').title = stretta ? 'Allarga il pannello (Ctrl+B)' : 'Riduci il pannello (Ctrl+B)';
  $('.codice')?.classList.toggle('senza-elenco', senzaElenco);
  const b = $('#mostra-elenco');
  if (b) b.title = senzaElenco ? 'Mostra l\'elenco degli esercizi (Ctrl+E)' : 'Nascondi l\'elenco degli esercizi (Ctrl+E)';
}
function cambiaPannello(chiave) { salvaImp({ [chiave]: !S.imp[chiave] }); applicaPannelli(); }

function aggiornaMini() {
  const g = giorniAllEsame();
  $('#conto-mini').innerHTML = g > 0 ? `<b>${g}</b> ${g === 1 ? 'giorno' : 'giorni'} all'esame`
    : g === 0 ? '<b>Oggi</b> è il giorno dell\'esame' : '<button class="link" data-azione="impostazioni">Imposta la data dell\'appello</button>';
  disegnaPetMini();
}

/* ---------------------------------------------------------------- statistiche */
function statModulo(m) {
  const pq = S.prog.quiz, po = S.prog.orale, pe = S.prog.esercizi;
  const qs = S.cat.quiz.filter(q => q.modulo === m);
  const provati = qs.filter(q => pq[q.id]);
  const giusti = provati.filter(q => pq[q.id].ultima);
  const os = S.cat.orale.filter(o => o.modulo === m);
  const sapute = os.filter(o => Ripasso.sicura(po[o.id], 'orale'));
  const es = S.cat.esercizi.filter(e => e.modulo === m && e.tipo === 'es');
  const fatti = es.filter(e => pe[e.id]?.fatto);
  const lab = S.cat.esercizi.filter(e => e.modulo === m && (e.tipo === 'lab' || e.tipo === 'esame'));
  return { quiz: qs.length, provati: provati.length, giusti: giusti.length, orale: os.length, sapute: sapute.length,
    es: es.length, fatti: fatti.length, lab: lab.length, labFatti: lab.filter(e => pe[e.id]?.fatto).length };
}
function statGlobali() {
  const t = { quiz: 0, provati: 0, giusti: 0, orale: 0, sapute: 0, es: 0, fatti: 0, lab: 0, labFatti: 0 };
  for (const m of S.moduli) { const s = statModulo(m); for (const k in t) t[k] += s[k]; }
  return t;
}
/* giorni che mancano all'appello; null se la data non è impostata */
function giorniAllEsame() {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(S.imp?.data_esame || '')) return null;
  const d = new Date(S.imp.data_esame + 'T00:00:00');
  const o = new Date(); o.setHours(0, 0, 0, 0);
  return Math.round((d - o) / 86400000);
}
function pianoDiOggi() {
  const cal = S.cat.calendario || [], n = cal.length, g = giorniAllEsame();
  const giorno = n + 1 - g;
  if (!n || g === null || g <= 0) return null;
  if (giorno < 1) return { prima: true, tra: 1 - giorno, n };
  const v = cal[Math.min(giorno, n) - 1];
  const moduli = [...(v.argomento.match(/M(\d+)/g) || [])].map(x => +x.slice(1));
  return { giorno: Math.min(giorno, n), n, ...v, moduli };
}

/* =====================================================================
   OGGI
   ===================================================================== */
function saluto() { const h = new Date().getHours(); return h < 13 ? 'Buongiorno' : h < 18 ? 'Buon pomeriggio' : 'Buonasera'; }

function consigli() {
  const pq = S.prog.quiz, pe = S.prog.esercizi, po = S.prog.orale, out = [];
  const rq = Ripasso.conta(S.cat.quiz, q => pq[q.id], 'quiz');
  if (rq.scadute) out.push({ icona: 'ripeti', colore: 'rosso', titolo: `Ripasso di oggi: ${plur(rq.scadute, 'domanda', 'domande')}`,
    testo: 'Il ripasso a intervalli ti ripropone le sbagliate e quelle che stai per dimenticare, ognuna al momento giusto.', azione: 'quiz-ripasso', bottone: 'Ripassa' });
  const esDaRifare = S.cat.esercizi.filter(e => pe[e.id]?.fatto && Ripasso.scadenza(pe[e.id], 'esercizi') <= oggiISO());
  if (esDaRifare.length) out.push({ icona: 'terminale', colore: 'arancio', titolo: `Rifai a memoria: ${esc(esDaRifare[0].titolo)}`,
    testo: `${plur(esDaRifare.length, 'esercizio fatto', 'esercizi fatti')} da riscrivere senza guardare la soluzione: è così che il codice si fissa.`,
    azione: 'codice-apri', id: esDaRifare[0].id, bottone: 'Apri' });
  const deboli = S.moduli.filter(m => m > 0).map(m => [m, statModulo(m)])
    .filter(([, s]) => s.provati >= 3 && s.giusti / s.provati < 0.7)
    .sort((a, b) => a[1].giusti / a[1].provati - b[1].giusti / b[1].provati);
  for (const [m, s] of deboli.slice(0, 1)) out.push({ icona: 'bersaglio', colore: 'arancio', titolo: `Ripassa il Modulo ${m}`,
    testo: `${titoloModulo(m)}: ${percento(s.giusti, s.provati)}% di risposte giuste. Rileggi la teoria, poi rifai i quiz.`,
    azione: 'quiz-modulo', m, bottone: 'Quiz del modulo' });
  const lab = S.cat.esercizi.find(e => (e.tipo === 'lab' || e.tipo === 'esame') && !pe[e.id]?.fatto && e.modulo > 0
    && (pianoDiOggi()?.moduli || []).includes(e.modulo))
    || S.cat.esercizi.find(e => e.tipo === 'lab' && !pe[e.id]?.fatto);
  if (lab) out.push({ icona: 'terminale', colore: 'verde', titolo: `Laboratorio del Modulo ${lab.modulo}`,
    testo: 'Il laboratorio è la prova più selettiva. Uno step alla volta, compilando sempre.', azione: 'codice-apri', id: lab.id, bottone: 'Apri' });
  const daFare = S.cat.orale.filter(o => !Ripasso.sicura(po[o.id], 'orale')).length;
  if (daFare) out.push({ icona: 'orale', colore: 'viola', titolo: 'Allenati all\'orale',
    testo: `${daFare} domande su ${S.cat.orale.length} non sono ancora sicure. Rispondi ad alta voce.`, azione: 'vai', vista: 'orale', bottone: 'Inizia' });
  const ultima = S.prog.simulazioni.at(-1);
  if (!ultima || ultima.data !== oggiISO()) out.push({ icona: 'orologio', colore: 'accento', titolo: 'Simulazione del quiz',
    testo: ultima ? `L'ultima volta: ${ultima.giuste}/${ultima.totale}. Trenta domande, sessanta minuti.` : 'Trenta domande in sessanta minuti, come all\'esame. Soglia: 18.',
    azione: 'quiz-esame', bottone: 'Inizia' });
  if (S.cat.problemi?.length && !(S.prog.laboratori || []).some(l => l.data === oggiISO()) && giorniAllEsame() !== null && giorniAllEsame() <= 14)
    out.push({ icona: 'orologio', colore: 'verde', titolo: 'Simulazione di laboratorio', azione: 'vai', vista: 'laboratorio', bottone: 'Inizia',
      testo: '2 o 3 problemi d\'esame, cronometro vero, test nascosti e voto in trentesimi alla consegna.' });
  const mai = S.moduli.filter(m => m > 0 && statModulo(m).provati === 0);
  if (mai.length && out.length < 4) out.push({ icona: 'stella', colore: 'accento', titolo: `Prova i quiz del Modulo ${mai[0]}`,
    testo: `${titoloModulo(mai[0])}: non hai ancora risposto a nessuna domanda.`, azione: 'quiz-modulo', m: mai[0], bottone: 'Inizia' });
  return out.slice(0, 4);
}

function anelli(valori, dim = 184, spessore = 14, spazio = 5) {
  const c = dim / 2;
  let s = `<svg class="anelli" viewBox="0 0 ${dim} ${dim}" width="${dim}" height="${dim}">`;
  valori.forEach((v, i) => {
    const r = c - spessore / 2 - i * (spessore + spazio), C = 2 * Math.PI * r, p = Math.max(0, Math.min(1, v.p));
    s += `<circle cx="${c}" cy="${c}" r="${r}" fill="none" style="stroke:var(--${v.colore})" stroke-opacity=".16" stroke-width="${spessore}"/>`;
    s += `<circle class="arco" cx="${c}" cy="${c}" r="${r}" fill="none" style="stroke:var(--${v.colore})" stroke-width="${spessore}" stroke-linecap="round"
      stroke-dasharray="${C}" stroke-dashoffset="${C}" data-fine="${C * (1 - p)}" transform="rotate(-90 ${c} ${c})"/>`;
  });
  return s + '</svg>';
}
function animaAnelli(r) { requestAnimationFrame(() => requestAnimationFrame(() => $$('.arco', r).forEach(a => a.setAttribute('stroke-dashoffset', a.dataset.fine)))); }

function renderOggi() {
  const el = $('#v-oggi');
  const g = giorniAllEsame(), p = pianoDiOggi(), t = statGlobali();
  const dataEsame = g === null ? null : new Date(S.imp.data_esame + 'T00:00:00');
  const oggi = new Date().toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });
  const nome = (S.imp.nome || '').trim();
  const corso = [(S.imp.corso || '').trim() || 'Programmazione 2', (S.imp.professore || '').trim() && 'prof. ' + S.imp.professore.trim()].filter(Boolean).join(' · ');
  let piano;
  if (!p) piano = `<div class="sopratitolo">Piano di studio</div><h3>${g === null ? 'Quando è il tuo appello?' : g <= 0 ? 'In bocca al lupo.' : 'Nessun piano'}</h3>
      <p class="secondario">${g === null ? 'Imposta la data dell\'appello: il piano di studio e il conto alla rovescia partono da lì.' : g <= 0 ? 'Oggi niente di nuovo: checklist, colazione, arriva presto.' : 'Il calendario non è stato trovato nella dispensa.'}</p>
      ${g === null ? '<div class="azioni"><button class="btn primario" data-azione="impostazioni">Imposta la data</button></div>' : ''}`;
  else if (p.prima) piano = `<div class="sopratitolo">Piano di studio</div><h3>Il piano di ${p.n} giorni parte tra ${plur(p.tra, 'giorno', 'giorni')}</h3>
      <p class="secondario">Intanto studia i moduli in ordine: teoria, quiz, esercizi.</p>
      <div class="azioni"><button class="btn primario" data-azione="vai" data-vista="quiz">Allenati con i quiz</button></div>`;
  else piano = `<div class="sopratitolo">Oggi · giorno ${p.giorno} di ${p.n}</div>
      <h3>${esc(p.argomento)}</h3>
      <p class="secondario">${esc(p.obiettivo.charAt(0).toUpperCase() + p.obiettivo.slice(1))}.</p>
      <div class="azioni">
        ${p.moduli.length ? `<button class="btn primario" data-azione="quiz-piano">${ic('quiz')}Quiz di oggi</button>
        <button class="btn secondario" data-azione="codice-modulo" data-m="${p.moduli[0]}">${ic('codice')}Esercizi di oggi</button>`
        : `<button class="btn primario" data-azione="codice-modulo" data-m="0">${ic('terminale')}Apri le tracce</button>`}
      </div>`;

  const valori = [
    { nome: 'Quiz', colore: 'accento', a: t.giusti, b: t.quiz, nota: 'risposte giuste' },
    { nome: 'Orale', colore: 'viola', a: t.sapute, b: t.orale, nota: 'domande sicure' },
    { nome: 'Esercizi', colore: 'verde', a: t.fatti, b: t.es, nota: 'esercizi completati' },
    { nome: 'Laboratori', colore: 'arancio', a: t.labFatti, b: t.lab, nota: 'laboratori svolti' },
  ];
  const sim = S.prog.simulazioni.slice(-5).reverse();
  el.innerHTML = `
    <header class="testata">
      <div class="sopratitolo">${esc(oggi)} · ${esc(corso)}</div>
      <h1>${saluto()}${nome ? ', ' + esc(nome) : ''}.</h1>
    </header>
    <div class="card eroe">
      <div class="eroe-numero">
        <div class="numero">${g > 0 ? g : g === 0 ? '0' : '—'}</div>
        <div class="numero-sotto">${g === 1 ? 'giorno' : 'giorni'} all'esame</div>
        <div class="numero-data">${dataEsame ? esc(maiuscola(dataEsame.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))) : 'Data dell\'appello non impostata'}</div>
      </div>
      <div class="eroe-piano">${piano}</div>
    </div>
    ${typeof cartaPanico === 'function' ? cartaPanico(g) : ''}
    ${cartaBitOggi()}
    <div class="griglia-2">
      <div class="card anelli-card">
        <div class="card-titolo">Il tuo allenamento</div>
        <div class="anelli-corpo">
          ${anelli(valori.map(v => ({ p: v.b ? v.a / v.b : 0, colore: v.colore })), 200, 15)}
          <div class="legenda">
            ${valori.map(v => `<div class="legenda-voce"><i style="background:var(--${v.colore})"></i>
              <div><div class="legenda-nome">${v.nome}</div><div class="legenda-valore"><b>${v.a}</b><span>/${v.b}</span> <em>${percento(v.a, v.b)}%</em></div>
              <div class="legenda-nota">${v.nota}</div></div></div>`).join('')}
          </div>
        </div>
        ${sim.length ? `<div class="sim-storico"><div class="sopratitolo">Simulazioni del quiz</div>
          <div class="sim-righe">${sim.map(s => `<span class="sim ${s.superato ? 'ok' : 'no'}" title="${esc(s.data)}">${s.giuste}<small>/${s.totale}</small></span>`).join('')}</div></div>` : ''}
      </div>
      <div class="card consigli-card">
        <div class="card-titolo">Consigliati per te</div>
        <div class="consigli">
          ${consigli().map(c => `<div class="consiglio">
            <div class="consiglio-icona ${c.colore}">${ic(c.icona)}</div>
            <div class="consiglio-testo"><div class="consiglio-titolo">${esc(c.titolo)}</div><div class="secondario">${esc(c.testo)}</div></div>
            <button class="btn secondario piccolo" data-azione="${c.azione}" ${c.m !== undefined ? `data-m="${c.m}"` : ''} ${c.id ? `data-id="${c.id}"` : ''} ${c.vista ? `data-vista="${c.vista}"` : ''}>${esc(c.bottone)}</button>
          </div>`).join('') || '<p class="secondario">Tutto in ordine. Continua così.</p>'}
        </div>
      </div>
    </div>
    <div class="titolo-sezione"><h2>Moduli</h2><span class="secondario">Quiz giusti, domande d'orale sicure ed esercizi fatti per ogni modulo.</span></div>
    <div class="griglia-moduli">
      ${S.moduli.filter(m => m > 0).map(m => cartaModulo(m)).join('')}
    </div>`;
  animaAnelli(el);
}

function cartaModulo(m) {
  const s = statModulo(m);
  const barra = (nome, a, b, colore) => `<div class="mini"><div class="mini-riga"><span>${nome}</span><span>${a}/${b}</span></div>
    <div class="barretta"><i style="width:${percento(a, b)}%;background:var(--${colore})"></i></div></div>`;
  return `<div class="card modulo">
    <div class="sopratitolo">Modulo ${m}</div>
    <div class="modulo-titolo">${esc(titoloModulo(m))}</div>
    ${barra('Quiz', s.giusti, s.quiz, 'accento')}${barra('Orale', s.sapute, s.orale, 'viola')}${barra('Esercizi', s.fatti, s.es, 'verde')}
    <div class="modulo-azioni">
      <button class="link" data-azione="quiz-modulo" data-m="${m}">Quiz</button>
      <button class="link" data-azione="orale-modulo" data-m="${m}">Orale</button>
      <button class="link" data-azione="codice-modulo" data-m="${m}">Codice</button>
    </div>
  </div>`;
}

/* =====================================================================
   QUIZ
   ===================================================================== */
const MODI = {
  allenamento: ['Allenamento', 'Correzione immediata. Prima le domande da ripassare, poi le nuove. Una sbagliata torna dopo almeno 6 altre domande, con le risposte in un altro ordine.'],
  ripasso: ['Da ripassare', 'Solo quelle che il ripasso a intervalli ti propone oggi (sbagliate o quasi dimenticate).'],
  errori: ['Da correggere', 'Solo le domande a cui l\'ultima volta hai risposto male.'],
  nuove: ['Mai viste', 'Solo le domande che non hai ancora affrontato.'],
  esame: ['Esame', 'Come la prova vera: 30 domande, 60 minuti, correzione solo alla consegna. Soglia: 18 risposte giuste.'],
};

function quizPool() {
  const pq = S.prog.quiz;
  let pool = S.cat.quiz.filter(q => S.q.moduli.has(q.modulo));
  if (S.q.modo === 'errori') pool = pool.filter(q => pq[q.id]?.ultima === false);
  if (S.q.modo === 'ripasso') pool = pool.filter(q => pq[q.id] && Ripasso.scadenza(pq[q.id], 'quiz') <= oggiISO());
  if (S.q.modo === 'nuove') pool = pool.filter(q => !pq[q.id]);
  pool = pool.filter(q => S.q.livelli.has(q.liv));
  return pool;
}

function renderQuiz() {
  const el = $('#v-quiz');
  el.classList.toggle('vista-quiz-sessione', S.q.fase === 'sessione');
  if (S.q.fase !== 'sessione') S.bit?.domanda(null);
  if (S.q.fase === 'sessione') return renderQuizSessione(el);
  if (S.q.fase === 'esito') return renderQuizEsito(el);
  if (S.q.fase === 'debug') return renderDebug(el);
  if (S.q.fase === 'parsons' || S.q.fase === 'cloze') return renderStudio(el, S.q.fase);
  const pool = quizPool(), esame = S.q.modo === 'esame';
  const n = esame ? Math.min(30, pool.length) : Math.min(S.q.num, pool.length);
  const sim = S.prog.simulazioni.slice(-8).reverse();
  el.innerHTML = `
    <header class="testata">
      <div class="sopratitolo">Prova scritta</div>
      <h1>Quiz a crocette</h1>
      <p class="sottotitolo">All'esame: trenta domande in un'ora su tutto il programma. Si passa con diciotto.</p>
    </header>
    <div class="card blocco">
      <div class="etichetta-campo">Modalità</div>
      <div class="segmentato largo">${Object.entries(MODI).map(([k, [t]]) =>
        `<button class="${k === S.q.modo ? 'attivo' : ''}" data-azione="quiz-modo" data-modo="${k}">${t}</button>`).join('')}</div>
      <p class="secondario descr-modo">${MODI[S.q.modo][1]}</p>
    </div>
    <div class="card blocco">
      <div class="riga-campo"><div class="etichetta-campo">Argomenti</div>
        <div><button class="link" data-azione="quiz-tutti">Tutti</button><span class="sep">·</span><button class="link" data-azione="quiz-nessuno">Nessuno</button></div></div>
      <div class="chips">${S.moduli.filter(m => S.cat.quiz.some(q => q.modulo === m)).map(m =>
        `<button class="chip ${S.q.moduli.has(m) ? 'on' : ''}" data-azione="quiz-chip" data-m="${m}">
          ${m ? `<b>M${m}</b> ${CORTI[m] || ''}` : `${ic('orologio')} Simulazione d'esame`}</button>`).join('')}</div>
      <div class="riga-campo" style="margin-top:14px"><div class="etichetta-campo">Difficoltà</div></div>
      ${Strumenti.filtroLivelli(S.q.livelli, 'data-azione="quiz-liv" data-l')}
    </div>
    ${S.cat.debug?.length ? `<div class="card blocco riga-debug"><div><div class="etichetta-campo">Debug in 60 secondi</div>
      <p class="secondario" style="margin:4px 0 0">Un programma con un solo errore da esame: trova la riga prima che scada il minuto.</p></div>
      <button class="btn secondario" data-azione="quiz-debug">${ic('bersaglio')}Gioca</button></div>` : ''}
    <div class="card blocco palestra"><div class="etichetta-campo">Palestra</div>
      <div class="palestra-griglia">
        <button class="palestra-voce" data-azione="studio-parsons">${ic('ordina')}<b>Ordina le righe</b><span>Una funzione della dispensa, mescolata: rimettila in ordine.</span></button>
        <button class="palestra-voce" data-azione="studio-cloze">${ic('codice')}<b>Completa il codice</b><span>Mancano new, delete, -&gt;, const…: scrivile tu.</span></button>
        <button class="palestra-voce" data-azione="pomodoro">${ic('pomodoro')}<b>Pomodoro con ${esc(nomePet())}</b><span>25 minuti di studio, 5 di pausa con 3 domande. +40 XP.</span></button>
        <button class="palestra-voce" data-azione="punti-deboli">${ic('bersaglio')}<b>Punti deboli</b><span>Dove sei più indietro, modulo per modulo, e cosa fare ora.</span></button>
      </div><p class="secondario piccola" style="margin:10px 0 0">Le sfide usano i moduli scelti sopra.</p></div>
    <div class="avvio-quiz">
      <div class="avvio-info">
        ${esame ? `<div class="grande-info"><b>${n}</b> domande · <b>${Math.round(60 * n / 30)}</b> minuti</div>`
        : `<div class="stepper"><button data-azione="quiz-num" data-d="-5" aria-label="meno">−</button><span><b>${n}</b> domande</span><button data-azione="quiz-num" data-d="5" aria-label="più">+</button></div>`}
        <span class="secondario">${plur(pool.length, 'domanda disponibile', 'domande disponibili')}</span>
      </div>
      <button class="btn primario grande" data-azione="quiz-inizia" ${pool.length ? '' : 'disabled'}>Inizia ${ic('destra')}</button>
    </div>
    ${sim.length ? `<div class="card blocco"><div class="etichetta-campo">Le tue simulazioni</div>
      <div class="storico">${sim.map(s => `<div class="storico-riga"><span>${esc(new Date(s.data + 'T00:00:00').toLocaleDateString('it-IT', { day: 'numeric', month: 'long' }))}</span>
        <div class="barretta lunga"><i style="width:${percento(s.giuste, s.totale)}%;background:var(--${s.superato ? 'verde' : 'rosso'})"></i></div>
        <b>${s.giuste}/${s.totale}</b><span class="pill ${s.superato ? 'ok' : 'no'}">${s.superato ? 'Superato' : 'Sotto soglia'}</span></div>`).join('')}</div></div>` : ''}`;
}

function quizInizia() {
  const pool = quizPool();
  if (!pool.length) return avviso('Nessuna domanda con questi filtri.');
  const pq = S.prog.quiz;
  let lista;
  // ogni domanda viene «presentata» con le opzioni in ordine casuale (e il commento rimappato)
  if (S.q.modo === 'esame') lista = mescola(pool).slice(0, 30).map(Ripasso.presenta);
  else lista = Ripasso.scegli(pool, q => pq[q.id], Math.min(S.q.num, pool.length), { raff: RAFF_QUIZ }).map(Ripasso.presenta);
  Object.assign(S.q, { fase: 'sessione', lista, i: 0, risposte: {}, ritorno: {}, esame: S.q.modo === 'esame', finito: false, inizio: Date.now() });
  S.bit?.azzeraSerie();
  clearInterval(S.q.timer);
  if (S.q.esame) {
    S.q.scadenza = Date.now() + 60 * 60000 * lista.length / 30;
    S.q.timer = setInterval(tickQuiz, 1000);
  }
  renderQuiz();
}

function tickQuiz() {
  const resto = (S.q.scadenza - Date.now()) / 1000;
  const t = $('#quiz-timer');
  if (t) { t.textContent = mmss(resto); t.classList.toggle('urgente', resto < 300); }
  if (resto <= 0) { clearInterval(S.q.timer); avviso('Tempo scaduto: consegna automatica.'); quizConsegna(true); }
}

function renderQuizSessione(el) {
  const Q = S.q, q = Q.lista[Q.i], n = Q.lista.length, scelta = Q.risposte[Q.i];
  const rivela = scelta !== undefined && (!Q.esame || Q.finito);
  const date = Object.keys(Q.risposte).length;
  const dove = q.modulo === 0 ? `Simulazione d'esame${q.rif ? ' · argomento del Modulo ' + q.rif : ''}` : `${nomeModulo(q.modulo)} · ${titoloModulo(q.modulo)}`;
  const opz = q.opzioni.map((o, k) => {
    let cls = '';
    if (rivela) cls = k === q.giusta ? 'giusta' : k === scelta ? 'sbagliata' : 'attenuata';
    else if (k === scelta) cls = 'scelta';
    const segno = rivela && k === q.giusta ? ic('check') : rivela && k === scelta ? ic('x') : 'ABCD'[k];
    return `<button class="opzione ${cls}" data-azione="quiz-scegli" data-k="${k}"><span class="lettera">${segno}</span><span class="opz-testo">${o}</span></button>`;
  }).join('');
  let riscontro = '';
  if (rivela) {
    const ok = scelta === q.giusta;
    riscontro = `<div class="riscontro ${ok ? 'ok' : 'no'}">
      <div class="riscontro-titolo">${ok ? ic('check') + 'Esatto.' : ic('x') + `Non esatto. La risposta corretta è la ${'ABCD'[q.giusta]}.`}</div>
      ${q.commento ? `<div class="testo-ricco">${q.commento}</div>` : ''}
      ${!ok && !Q.esame ? `<div class="secondario piccola ritorno">${ic('ripeti')} ${Q.ritorno[Q.i]
        ? 'La rivedrai fra qualche domanda, con le risposte in un altro ordine: non memorizzare la lettera, capisci il perché.'
        : 'Tornerà nel prossimo ripasso, con le risposte in un altro ordine.'}</div>` : ''}</div>`;
  }
  const ultima = Q.i === n - 1;
  el.innerHTML = `
    <div class="sessione">
      <div class="sessione-barra">
        <button class="btn fantasma piccolo" data-azione="quiz-esci">${ic('sinistra')}${Q.finito ? 'Risultati' : 'Esci'}</button>
        <div class="progresso"><i style="width:${percento(Q.esame && !Q.finito ? date : Q.i + 1, n)}%"></i></div>
        <span class="conteggio">${Q.i + 1} di ${n}</span>
        ${Q.esame && !Q.finito ? `<span class="pill timer" id="quiz-timer">${mmss((Q.scadenza - Date.now()) / 1000)}</span>` : ''}
      </div>
      <div class="sessione-corpo">
        ${Q.esame && !Q.finito ? '' : '<div class="bit-posto" data-posto="quiz" data-layout="riga" data-lato="104" data-sguardo="giu"></div>'}
        <div class="sopratitolo accento riga-sbarre">${Strumenti.sbarre(q.liv)}<span>${esc(dove)}</span></div>
        <div class="domanda testo-ricco">${q.domanda}</div>
        <div class="opzioni ${rivela ? 'rivelate' : ''}">${opz}</div>
        ${riscontro}
        ${Q.esame ? `<div class="navigatore">${Q.lista.map((x, k) => {
          let c = k === Q.i ? 'qui' : '';
          if (Q.finito) c += Q.risposte[k] === x.giusta ? ' ok' : ' no';
          else if (Q.risposte[k] !== undefined) c += ' data';
          return `<button class="punto ${c}" data-azione="quiz-vai" data-k="${k}" title="Domanda ${k + 1}">${k + 1}</button>`;
        }).join('')}</div>` : ''}
      </div>
      <div class="sessione-piede">
        <span class="tasti">${ic('tastiera')} <kbd>A</kbd>–<kbd>D</kbd> per rispondere · <kbd>↵</kbd> per continuare</span>
        <div class="spazio"></div>
        ${Q.esame || Q.finito ? `<button class="btn secondario" data-azione="quiz-prec" ${Q.i ? '' : 'disabled'}>${ic('sinistra')}Precedente</button>` : ''}
        ${Q.esame && !Q.finito ? `<button class="btn secondario" data-azione="quiz-consegna">Consegna</button>` : ''}
        <button class="btn primario" data-azione="quiz-succ" ${(!Q.esame && !Q.finito && scelta === undefined) ? 'disabled' : ''}>
          ${ultima ? (Q.esame || Q.finito ? (Q.finito ? 'Risultati' : 'Consegna') : 'Fine') : 'Successiva'}${ic('destra')}</button>
      </div>
    </div>`;
  evidenziaBlocchi(el);
  // Bit conta i secondi solo in allenamento: nella simulazione d'esame resta in silenzio, come in aula
  S.bit?.domanda(!Q.esame && !rivela ? q.id + '#' + Q.i : null);
}

function registraQuiz(q, ok) {
  const s = S.prog.quiz[q.id] || (S.prog.quiz[q.id] = { g: 0, s: 0 });
  s[ok ? 'g' : 's'] = (s[ok ? 'g' : 's'] || 0) + 1;
  Ripasso.aggiorna(s, ok ? 2 : 0, 'quiz');          // box, facilità e prossima scadenza
  RAFF_QUIZ.passo(); if (!ok) RAFF_QUIZ.sbagliata(q.id);
  s.ultima = ok; s.data = oggiISO();
  Gioco.registra(S.prog, 'q'); if (ok) Gioco.registra(S.prog, 'g');
}

function quizScegli(k) {
  const Q = S.q;
  if (Q.fase !== 'sessione' || Q.finito) return;
  const q = Q.lista[Q.i];
  if (k >= q.opzioni.length) return;
  if (!Q.esame) {
    if (Q.risposte[Q.i] !== undefined) return;
    Q.risposte[Q.i] = k;
    registraQuiz(q, k === q.giusta);
    // sbagliata: torna dopo 6-8 altre domande (se la sessione è abbastanza lunga), rimescolata
    if (k !== q.giusta) Q.ritorno[Q.i] = Ripasso.rimetti(Q.lista, Q.i, q);
    S.bit?.reagisci(k === q.giusta ? 'giusta' : 'sbagliata');
    salvaProgressi();
  } else Q.risposte[Q.i] = k;
  renderQuiz();
}
function quizSucc() {
  const Q = S.q;
  if (Q.fase !== 'sessione') return;
  if (!Q.esame && !Q.finito && Q.risposte[Q.i] === undefined) return;
  if (Q.i < Q.lista.length - 1) { Q.i++; renderQuiz(); }
  else if (Q.finito) { Q.fase = 'esito'; renderQuiz(); }
  else if (Q.esame) quizConsegna();
  else { Q.finito = true; Q.fase = 'esito'; renderQuiz(); }
}
function quizPrec() { const Q = S.q; if (Q.fase === 'sessione' && (Q.esame || Q.finito) && Q.i > 0) { Q.i--; renderQuiz(); } }

async function quizConsegna(forza) {
  const Q = S.q;
  if (!Q.esame || Q.finito) return;
  const mancano = Q.lista.length - Object.keys(Q.risposte).length;
  if (!forza && !await chiedi({ titolo: 'Consegnare il quiz?',
    testo: mancano ? `Ci sono ${plur(mancano, 'domanda', 'domande')} senza risposta. Se gli errori non tolgono punti, conviene rispondere a tutte.` : 'Dopo la consegna vedrai il risultato e le risposte corrette.',
    ok: 'Consegna', annulla: 'Continua' })) return;
  clearInterval(Q.timer);
  Q.finito = true;
  let giuste = 0;
  Q.lista.forEach((q, i) => { const r = Q.risposte[i]; const ok = r === q.giusta; giuste += ok; if (r !== undefined) registraQuiz(q, ok); });
  const tot = Q.lista.length, soglia = Math.ceil(tot * 0.6);
  Q.esito = { giuste, tot, soglia, superato: giuste >= soglia, durata: (Date.now() - Q.inizio) / 1000 };
  S.prog.simulazioni.push({ data: oggiISO(), giuste, totale: tot, superato: giuste >= soglia });
  if (tot >= 30) Gioco.registra(S.prog, 's');
  inScena(() => Cinema.voto({ tipo: 'quiz', valore: giuste, su: tot, soglia, superato: giuste >= soglia, lode: giuste === tot && tot >= 30,
    nota: giuste >= soglia ? (giuste === tot ? 'Nemmeno un errore. Il quiz vero non ti fa paura.' : `Sopra la soglia di ${giuste - soglia + 1}. Ora ripassa le ${tot - giuste} sbagliate: sono i punti che ti mancano.`)
      : `Mancano ${soglia - giuste} risposte alla soglia. Le sbagliate tornano nel ripasso: rifalla domani.`, audio: audioScene() }), 300);
  salvaProgressi();
  Q.fase = 'esito';
  renderQuiz();
  setTimeout(() => S.bit?.reagisci(giuste >= soglia ? 'simulazioneOk' : 'simulazioneNo'), 400);
}

function renderQuizEsito(el) {
  const Q = S.q, tot = Q.lista.length;
  const giuste = Q.lista.filter((q, i) => Q.risposte[i] === q.giusta).length;
  const esame = Q.esame, soglia = Math.ceil(tot * 0.6), superato = giuste >= soglia;
  const titolo = esame ? (superato ? 'Superato.' : 'Non ancora.') : (giuste / tot >= 0.8 ? 'Ottimo lavoro.' : giuste / tot >= 0.6 ? 'Buon allenamento.' : 'Continua ad allenarti.');
  const sbagliate = Q.lista.map((q, i) => [q, i]).filter(([q, i]) => Q.risposte[i] !== q.giusta);
  const durata = (Date.now() - Q.inizio) / 1000;
  el.innerHTML = `
    <div class="esito">
      <div class="esito-anello">
        ${anelli([{ p: giuste / tot, colore: esame ? (superato ? 'verde' : 'rosso') : 'accento' }], 220, 18)}
        <div class="esito-numero"><b>${giuste}</b><span>su ${tot}</span></div>
      </div>
      <h1>${titolo}</h1>
      <p class="sottotitolo centro">${esame ? `Soglia: ${soglia} risposte giuste su ${tot}. ${superato ? 'Punta a restare sempre qualche risposta sopra.' : 'Ripassa i moduli delle domande sbagliate e riprova.'}`
        : `${percento(giuste, tot)}% di risposte giuste. Le domande sbagliate torneranno più spesso.`}</p>
      <div class="esito-dati"><span>${ic('orologio')} ${mmss(Q.esito?.durata ?? durata)}</span><span>${ic('check')} ${giuste} giuste</span><span>${ic('x')} ${tot - giuste} da rivedere</span></div>
      <div class="azioni centro">
        <button class="btn secondario grande" data-azione="quiz-rivedi" data-k="${sbagliate.length ? sbagliate[0][1] : 0}">${ic('occhio')}Rivedi le risposte</button>
        <button class="btn primario grande" data-azione="quiz-nuovo">Nuovo quiz${ic('destra')}</button>
      </div>
      ${sbagliate.length ? `<div class="card elenco-sbagliate">
        <div class="etichetta-campo">Da rivedere</div>
        ${sbagliate.map(([q, i]) => `<button class="riga-sbagliata" data-azione="quiz-rivedi" data-k="${i}">
          <span class="num">${i + 1}</span>
          <span class="rs-testo"><span class="rs-domanda">${q.domanda.replace(/<[^>]+>/g, ' ').slice(0, 140)}</span>
          <span class="secondario">${esc(q.modulo ? nomeModulo(q.modulo) + ' · ' + titoloModulo(q.modulo) : 'Simulazione d\'esame')} · risposta ${Q.risposte[i] !== undefined ? 'ABCD'[Q.risposte[i]] : 'non data'}, corretta ${'ABCD'[q.giusta]}</span></span>
          ${ic('avanti')}</button>`).join('')}
      </div>` : ''}
    </div>`;
  animaAnelli(el);
}

/* =====================================================================
   ORALE
   ===================================================================== */
function oralePool() {
  const p = (S.o.filtro === 'tutti' ? S.cat.orale : S.cat.orale.filter(o => o.modulo === +S.o.filtro)).filter(o => S.o.livelli.has(o.liv));
  return p.length ? p : S.cat.orale.filter(o => S.o.filtro === 'tutti' || o.modulo === +S.o.filtro);
}
function oraleProssima() {
  const pool = oralePool(), po = S.prog.orale;
  if (!pool.length) return;
  const prima = S.o.corrente?.id;
  S.o.corrente = Ripasso.scegli(pool, o => po[o.id], 1,
    { tipo: 'orale', raff: RAFF_ORALE, escludi: o => o.id === prima && pool.length > 1 })[0];
  S.o.mostrata = false;
  fermaTimerOrale();
  renderOrale();
  setTimeout(() => { if (S.vista === 'orale' && !S.o.valutata) S.bit?.parla('orale'); S.o.valutata = false; }, 60);
}
function renderOrale() {
  const el = $('#v-orale');
  if (!S.o.corrente || (S.o.filtro !== 'tutti' && S.o.corrente.modulo !== +S.o.filtro)) { S.o.corrente = null; return oraleProssima(); }
  const o = S.o.corrente, po = S.prog.orale, box = Ripasso.box(po[o.id], 'orale');
  const sicure = S.cat.orale.filter(x => Ripasso.sicura(po[x.id], 'orale')).length;
  const moduli = S.moduli.filter(m => S.cat.orale.some(x => x.modulo === m));
  el.innerHTML = `
    <header class="testata riga">
      <div><div class="sopratitolo">Prova orale</div><h1>Orale</h1></div>
      <div class="testata-destra">
        <div class="selettore">${ic('giu')}<select data-cambia="orale-filtro">
          <option value="tutti">Tutti i moduli</option>
          ${moduli.map(m => `<option value="${m}" ${String(m) === String(S.o.filtro) ? 'selected' : ''}>Modulo ${m} · ${esc(titoloModulo(m))}</option>`).join('')}
        </select></div>
        ${Strumenti.filtroLivelli(S.o.livelli, 'data-azione="orale-liv" data-l')}
        <span class="pill">${sicure} di ${S.cat.orale.length} sicure</span>
      </div>
    </header>
    <div class="orale-palco"><div class="card flashcard">
      <div class="flash-testa">
        <span class="sopratitolo accento riga-sbarre">${Strumenti.sbarre(o.liv)}<span>${esc(nomeModulo(o.modulo))} · ${esc(titoloModulo(o.modulo))}</span></span>
        <span class="livello" title="Padronanza ${box} di 5${po[o.id] ? ' · prossimo ripasso ' + Ripasso.scadenza(po[o.id], 'orale').split('-').reverse().join('/') : ''}">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= box ? 'on' : ''}"></i>`).join('')}</span>
      </div>
      <h2 class="flash-domanda">${o.domanda}</h2>
      <p class="secondario metodo">Rispondi <b>ad alta voce</b>, prima di guardare: una frase di definizione, un esempio o un disegno, perché serve.</p>
      <div class="flash-azioni" ${S.o.mostrata ? 'hidden' : ''}>
        <button class="btn secondario timer-orale" data-azione="orale-timer" id="orale-timer">
          <svg viewBox="0 0 36 36" class="mini-anello"><circle cx="18" cy="18" r="15" class="binario"/><circle cx="18" cy="18" r="15" class="avanz" id="orale-arco"/></svg>
          <span id="orale-timer-testo">Cronometro 90 s</span></button>
        <button class="btn primario" data-azione="orale-mostra">${ic('occhio')}Mostra la risposta <kbd>Spazio</kbd></button>
      </div>
      <div class="flash-risposta testo-ricco" ${S.o.mostrata ? '' : 'hidden'}>${o.risposta}</div>
      <div class="flash-valuta" ${S.o.mostrata ? '' : 'hidden'}>
        <span class="secondario">Com'è andata?</span>
        <button class="btn valuta rosso" data-azione="orale-valuta" data-v="0">Non la sapevo <kbd>1</kbd></button>
        <button class="btn valuta arancio" data-azione="orale-valuta" data-v="1">In parte <kbd>2</kbd></button>
        <button class="btn valuta verde" data-azione="orale-valuta" data-v="2">La sapevo <kbd>3</kbd></button>
      </div>
    </div>
    <div class="bit-posto" data-posto="orale" data-layout="colonna" data-lato="120" data-sguardo="sx"></div></div>
    <div class="orale-piede"><button class="btn fantasma" data-azione="orale-salta">Salta questa domanda ${ic('destra')}</button></div>`;
  evidenziaBlocchi(el);
}
function oraleMostra() {
  if (S.o.mostrata) return;
  S.o.mostrata = true; fermaTimerOrale();
  const el = $('#v-orale');
  $('.flash-azioni', el).hidden = true;
  $('.flash-risposta', el).hidden = false;
  $('.flash-valuta', el).hidden = false;
  $('.flash-risposta', el).classList.add('appare');
  S.bit?.parla('risposta');
}
function oraleValuta(v) {
  const o = S.o.corrente, po = S.prog.orale;
  const s = po[o.id] || (po[o.id] = { n: 0 });
  Ripasso.aggiorna(s, v, 'orale');                   // 0 non la sapevo, 1 in parte, 2 la sapevo
  RAFF_ORALE.passo(); if (v === 0) RAFF_ORALE.sbagliata(o.id);
  s.n = (s.n || 0) + 1; s.data = oggiISO();
  Gioco.registra(S.prog, 'o');
  S.bit?.reagisci(v === 2 ? 'oraleAlta' : 'oraleBassa', { m: titoloModulo(o.modulo) });
  S.o.valutata = true;   // la reazione resta nel fumetto: niente frase nuova sulla domanda successiva
  salvaProgressi();
  oraleProssima();
}
function oraleTimer() {
  if (S.o.timer) return fermaTimerOrale();
  const fine = Date.now() + 90000, arco = $('#orale-arco'), C = 2 * Math.PI * 15;
  arco.style.strokeDasharray = C;
  const tick = () => {
    const r = (fine - Date.now()) / 1000;
    const t = $('#orale-timer-testo'); if (!t) return fermaTimerOrale();
    if (r <= 0) { t.textContent = 'Tempo! Ora guarda la risposta'; fermaTimerOrale(true); return; }
    t.textContent = `${Math.ceil(r)} s`;
    arco.style.strokeDashoffset = C * (1 - r / 90);
  };
  tick(); S.o.timer = setInterval(tick, 250);
}
function fermaTimerOrale(tieniTesto) {
  clearInterval(S.o.timer); S.o.timer = null;
  if (!tieniTesto) { const t = $('#orale-timer-testo'); if (t) t.textContent = 'Cronometro 90 s'; const a = $('#orale-arco'); if (a) a.style.strokeDashoffset = 0; }
}

/* =====================================================================
   EVIDENZIATORE C++ (stile Xcode)
   ===================================================================== */
const KW = new Set(('alignas alignof and asm auto bool break case catch char class const constexpr const_cast continue decltype default delete do double ' +
  'dynamic_cast else enum explicit export extern false float for friend goto if inline int long mutable namespace new noexcept not nullptr operator or ' +
  'private protected public register reinterpret_cast return short signed sizeof static static_assert static_cast struct switch template this throw true ' +
  'try typedef typeid typename union unsigned using virtual void volatile while override final').split(' '));
const STD = new Set(('std string size_t ostream istream cout cin cerr endl exception runtime_error out_of_range underflow_error overflow_error ' +
  'invalid_argument logic_error bad_cast stringstream istringstream ostringstream ifstream ofstream fstream getline srand rand time swap max min').split(' '));
const RE_CPP = /(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|("(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)|(^[ \t]*#[^\n]*)|(\b\d[\w.']*)|([A-Za-z_]\w*)/gm;
function cpp(src) {
  let out = '', ultimo = 0, m;
  RE_CPP.lastIndex = 0;
  while ((m = RE_CPP.exec(src))) {
    if (!m[0]) { RE_CPP.lastIndex++; continue; }
    out += esc(src.slice(ultimo, m.index));
    const t = m[0];
    let c = '';
    if (m[1]) c = 'c-com';
    else if (m[2]) c = 'c-str';
    else if (m[3]) c = 'c-pre';
    else if (m[4]) c = 'c-num';
    else if (KW.has(t)) c = 'c-kw';
    else if (STD.has(t)) c = 'c-std';
    else if (/^[A-Z]/.test(t)) c = 'c-tipo';
    else if (/^\s*\(/.test(src.slice(RE_CPP.lastIndex, RE_CPP.lastIndex + 3))) c = 'c-fn';
    if (c === 'c-pre') {
      const r = esc(t).replace(/(&lt;[^&]*&gt;|"[^"]*")/, '<span class="c-str">$1</span>');
      out += `<span class="c-pre">${r}</span>`;
    } else out += c ? `<span class="${c}">${esc(t)}</span>` : esc(t);
    ultimo = RE_CPP.lastIndex;
  }
  return out + esc(src.slice(ultimo));
}
function evidenziaBlocchi(r) { $$('pre.cpp:not(.fatto)', r).forEach(p => { p.innerHTML = cpp(p.textContent); p.classList.add('fatto'); }); }

/* =====================================================================
   EDITOR (textarea + strato evidenziato)
   ===================================================================== */
const espandiTab = s => s.replace(/\t/g, '    ');
/* Messaggi di g++ con un suggerimento in italiano per i casi più frequenti all'esame */
function spiegaErrore(msg, colonna, riga) {
  const inizioRiga = (riga || '').search(/\S/) + 1 === colonna;
  const regole = [
    [/^expected '[;,]' before|^expected initializer before|^expected ';'/, inizioRiga ? 'manca probabilmente il ; alla fine della riga PRIMA' : 'manca un ;'],
    [/was not declared in this scope/, 'nome sconosciuto: scritto male, non dichiarato o manca un #include'],
    [/expected '}' at end of input/, 'manca una } di chiusura'],
    [/expected unqualified-id|expected primary-expression/, 'sintassi non valida in questo punto'],
    [/no match for 'operator/, 'operatore non definito per questi tipi'],
    [/no matching function for call/, 'nessuna funzione con questi parametri'],
    [/unused variable/, 'variabile mai usata'],
    [/unused parameter/, 'parametro mai usato'],
    [/comparison of integer expressions of different signedness/, 'confronto tra int e unsigned'],
    [/control reaches end of non-void function/, 'manca il return'],
    [/is used uninitialized|may be used uninitialized/, 'variabile usata senza valore iniziale'],
    [/has virtual functions and accessible non-virtual destructor|deleting object of polymorphic class type .* non-virtual destructor/, 'serve un distruttore virtual'],
    [/abstract type|pure virtual/, 'classe astratta: non si può istanziare'],
    [/is private within this context|is protected within this context/, 'membro non accessibile (private/protected)'],
    [/invalid conversion from/, 'tipi non compatibili'],
    [/redeclaration of|redefinition of/, 'dichiarato due volte'],
  ];
  for (const [re, it] of regole) if (re.test(msg)) return `${msg}  → ${it}`;
  return msg;
}

class Editor {
  constructor(el, { onCambio, onEsegui, onSalva, onAvviso = t => avviso(t) }) {
    this.el = el; this.onCambio = onCambio; this.onEsegui = onEsegui; this.onSalva = onSalva; this.onAvviso = onAvviso;
    el.innerHTML = `<div class="ed-numeri"><div class="ed-numeri-int"></div></div>
      <div class="ed-area"><div class="ed-strato"><div class="ed-riga-attiva"></div><div class="ed-errori"></div></div>
      <pre class="ed-hl" aria-hidden="true"><code></code></pre>
      <div class="ed-segni" aria-hidden="true"></div>
      <textarea class="ed-testo" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off"></textarea></div>`;
    this.ta = $('textarea', el); this.hl = $('code', el); this.pre = $('pre', el);
    this.num = $('.ed-numeri-int', el); this.strato = $('.ed-strato', el); this.attiva = $('.ed-riga-attiva', el);
    this.erroriEl = $('.ed-errori', el); this.errori = new Map(); this.nRighe = 0;
    this.segni = $('.ed-segni', el); this.diag = [];
    this.LH = 22; this.PT = 16;
    this.ta.addEventListener('input', () => { this.disegna(); this.onCambio?.(); });
    this.ta.addEventListener('scroll', () => this.scorri());
    this.ta.addEventListener('keydown', e => this.tasto(e));
    for (const ev of ['click', 'keyup', 'focus']) this.ta.addEventListener(ev, () => this.rigaAttiva());
    this.ta.addEventListener('blur', () => this.attiva.classList.remove('vis'));
  }
  get valore() { return this.ta.value; }
  set valore(v) { this.ta.value = v; this.ta.setSelectionRange(0, 0); this.errori.clear(); this.disegna(); this.ta.scrollTop = 0; this.ta.scrollLeft = 0; this.scorri(); }
  disegna() {
    const v = this.ta.value;
    this.hl.innerHTML = cpp(v) + '\n ';
    const n = v.split('\n').length;
    if (n !== this.nRighe || this._numSporco) {
      this.nRighe = n; this._numSporco = false;
      let s = '';
      for (let i = 1; i <= n; i++) s += `<div class="${this.errori.has(i) ? 'err ' + this.errori.get(i) : ''}">${i}</div>`;
      this.num.innerHTML = s;
    }
    this.rigaAttiva(); this.scorri();
  }
  scorri() {
    const t = this.ta.scrollTop, l = this.ta.scrollLeft;
    this.pre.scrollTop = t; this.pre.scrollLeft = l;
    this.num.style.transform = `translateY(${-t}px)`;
    this.strato.style.transform = `translateY(${-t}px)`;
    this.segni.style.transform = `translate(${-l}px, ${-t}px)`;
  }
  rigaAttiva() {
    if (document.activeElement !== this.ta) return;
    const riga = this.ta.value.slice(0, this.ta.selectionStart).split('\n').length;
    this.attiva.style.top = (this.PT + (riga - 1) * this.LH) + 'px';
    this.attiva.classList.add('vis');
  }
  segnaErrori(diag) {
    this.errori.clear();
    this.diag = diag || [];
    for (const d of this.diag) if (!this.errori.has(d.riga) || d.tipo === 'errore') this.errori.set(d.riga, d.tipo === 'errore' ? 'errore' : 'avviso');
    this.erroriEl.innerHTML = [...this.errori].map(([r, t]) => `<div class="ed-err ${t}" style="top:${this.PT + (r - 1) * this.LH}px"></div>`).join('');
    // come in un IDE: sottolineatura ondulata sotto il punto esatto + messaggio in fondo alla riga
    const righe = this.ta.value.split('\n'), visti = new Set();
    this.segni.classList.remove('vecchi');
    this.segni.innerHTML = this.diag.map(d => {
      const testo = righe[d.riga - 1];
      if (testo === undefined) return '';
      const col = Math.max(1, Math.min(d.colonna || 1, testo.length + 1)) - 1;
      const parola = /^[A-Za-z_0-9]+|^\S/.exec(testo.slice(col));
      const larg = parola ? parola[0].length : 1;
      const top = this.PT + (d.riga - 1) * this.LH;
      let s = `<div class="ed-onda ${d.tipo}" style="top:${top}px;left:calc(20px + ${espandiTab(testo.slice(0, col)).length}ch);width:${larg}ch"></div>`;
      if (!visti.has(d.riga)) {      // un solo messaggio per riga: il primo (di solito quello giusto)
        visti.add(d.riga);
        s += `<div class="ed-msg ${d.tipo}" style="top:${top}px;left:calc(20px + ${espandiTab(testo).length + 3}ch)">${d.tipo === 'errore' ? '✖' : '⚠'} ${esc(spiegaErrore(d.testo, d.colonna, testo))}</div>`;
      }
      return s;
    }).join('');
    this._numSporco = true; this.disegna();
  }
  /* il testo è cambiato: i segni restano ma sbiaditi finché il controllo non li ricalcola */
  sbiadisciSegni() { if (this.diag.length) this.segni.classList.add('vecchi'); }
  vaiARiga(r) {
    const righe = this.ta.value.split('\n');
    r = Math.max(1, Math.min(r, righe.length));
    let pos = 0; for (let i = 0; i < r - 1; i++) pos += righe[i].length + 1;
    this.ta.focus();
    this.ta.setSelectionRange(pos + (righe[r - 1].match(/^\s*/)[0].length), pos + righe[r - 1].length);
    this.ta.scrollTop = Math.max(0, (r - 1) * this.LH - this.ta.clientHeight / 2);
    this.rigaAttiva();
  }
  inserisci(t) { document.execCommand('insertText', false, t); }
  /* Shift+Alt+F: rientri rifatti da formatta.js (il contenuto delle righe non cambia).
     Si sostituisce tutto con insertText, così Ctrl+Z torna indietro in un colpo solo. */
  formatta() {
    const ta = this.ta, prima = ta.value;
    if (!window.FormattaCpp) return;
    const dopo = FormattaCpp.formatta(prima);
    if (dopo === prima) { this.onAvviso?.('Il codice è già in ordine'); return; }
    const riga = prima.slice(0, ta.selectionStart).split('\n').length;
    ta.focus(); ta.setSelectionRange(0, prima.length); this.inserisci(dopo);
    const righe = dopo.split('\n'), p = righe.slice(0, riga - 1).join('\n').length + (riga > 1 ? 1 : 0);
    const pos = Math.min(dopo.length, p + (righe[riga - 1] || '').match(/^\s*/)[0].length);
    ta.setSelectionRange(pos, pos); this.rigaAttiva?.(); this.onAvviso?.('Codice formattato (Ctrl+Z per annullare)');
  }
  /* chiusura automatica di ( [ { " ' :
     - con del testo selezionato lo racchiude;
     - davanti a una chiusura già scritta la «scavalca» invece di raddoppiarla;
     - Backspace tra due caratteri appaiati appena aperti li toglie entrambi;
     - niente virgolette doppie dentro una parola (l'apostrofo di «l'array» nei commenti) */
  coppie(e) {
    const ta = this.ta, v = ta.value, a = ta.selectionStart, b = ta.selectionEnd;
    const APRI = { '(': ')', '[': ']', '{': '}', '"': '"', '\'': '\'' }, CHIUDI = new Set([')', ']', '}', '"', '\'']);
    const prima = v[a - 1] || '', dopo = v[b] || '';
    const riga = v.slice(v.lastIndexOf('\n', a - 1) + 1, a);
    const inCommento = /\/\//.test(riga.replace(/"(?:\\.|[^"\\])*"/g, '""'));
    if (e.key === 'Backspace' && a === b && a > 0 && APRI[prima] === dopo && !inCommento) {
      e.preventDefault(); ta.setSelectionRange(a - 1, a + 1); this.inserisci(''); return true;
    }
    if (e.key.length !== 1) return false;
    if (CHIUDI.has(e.key) && a === b && dopo === e.key && (e.key !== '"' && e.key !== '\'' || /[^\s(\[{,=]/.test(prima))) {
      e.preventDefault(); ta.setSelectionRange(a + 1, a + 1); return true;   // scavalca la chiusura
    }
    const chiusa = APRI[e.key];
    if (!chiusa || inCommento) return false;
    if (a !== b) {                                    // racchiude la selezione
      e.preventDefault(); const sel = v.slice(a, b);
      this.inserisci(e.key + sel + chiusa); ta.setSelectionRange(a + 1, a + 1 + sel.length); return true;
    }
    if ((e.key === '"' || e.key === '\'') && (/\w/.test(prima) || prima === '\\' || /\w/.test(dopo))) return false;
    if (/\w/.test(dopo)) return false;                 // davanti a una parola non si chiude nulla
    e.preventDefault(); this.inserisci(e.key + chiusa); ta.setSelectionRange(a + 1, a + 1); return true;
  }
  righeSelezionate() {
    const v = this.ta.value, a = this.ta.selectionStart, b = this.ta.selectionEnd;
    const ini = v.lastIndexOf('\n', a - 1) + 1;
    let fin = v.indexOf('\n', b - (b > a && v[b - 1] === '\n' ? 1 : 0)); if (fin < 0) fin = v.length;
    return { ini, fin, testo: v.slice(ini, fin) };
  }
  sostituisciRighe(fn) {
    const { ini, fin, testo } = this.righeSelezionate();
    const nuovo = testo.split('\n').map(fn).join('\n');
    this.ta.setSelectionRange(ini, fin); this.inserisci(nuovo);
    this.ta.setSelectionRange(ini, ini + nuovo.length);
  }
  tasto(e) {
    const ta = this.ta, ctrl = e.ctrlKey || e.metaKey;
    if ((ctrl && e.key === 'Enter') || e.key === 'F5') { e.preventDefault(); return this.onEsegui?.(); }
    if (ctrl && e.key.toLowerCase() === 's') { e.preventDefault(); return this.onSalva?.(); }
    if (e.shiftKey && e.altKey && (e.code === 'KeyF' || e.key.toLowerCase() === 'f')) { e.preventDefault(); return this.formatta(); }
    if (!ctrl && !e.altKey && this.coppie(e)) return;
    if (ctrl && (e.key === '/' || e.code === 'Slash' || e.key === '7' && e.shiftKey)) {
      e.preventDefault();
      const { testo } = this.righeSelezionate();
      const righe = testo.split('\n').filter(r => r.trim());
      const tutte = righe.length && righe.every(r => /^\s*\/\//.test(r));
      const rient = Math.min(...righe.map(r => r.match(/^\s*/)[0].length), 99);
      return this.sostituisciRighe(r => !r.trim() ? r : tutte ? r.replace(/^(\s*)\/\/ ?/, '$1') : r.slice(0, rient) + '// ' + r.slice(rient));
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      if (e.shiftKey) return this.sostituisciRighe(r => r.replace(/^ {1,4}|^\t/, ''));
      if (ta.selectionStart !== ta.selectionEnd && ta.value.slice(ta.selectionStart, ta.selectionEnd).includes('\n'))
        return this.sostituisciRighe(r => '    ' + r);
      return this.inserisci('    ');
    }
    if (e.key === 'Enter' && !ctrl && !e.shiftKey && !e.altKey) {
      e.preventDefault();
      const v = ta.value, s = ta.selectionStart;
      const ini = v.lastIndexOf('\n', s - 1) + 1;
      let rient = v.slice(ini, s).match(/^[ \t]*/)[0];
      const prima = v.slice(ini, s).trimEnd();
      if (prima.endsWith('{')) {
        if (v[ta.selectionEnd] === '}') {
          this.inserisci('\n' + rient + '    \n' + rient);
          const p = s + 1 + rient.length + 4; ta.setSelectionRange(p, p); this.rigaAttiva(); return;
        }
        rient += '    ';
      }
      return this.inserisci('\n' + rient);
    }
    if (e.key === '}' && ta.selectionStart === ta.selectionEnd) {
      const v = ta.value, s = ta.selectionStart, ini = v.lastIndexOf('\n', s - 1) + 1;
      if (/^ {4,}$/.test(v.slice(ini, s))) { e.preventDefault(); ta.setSelectionRange(s - 4, s); this.inserisci('}'); }
    }
  }
}

/* =====================================================================
   CODICE
   ===================================================================== */
const MODELLO = t => `// ${t}\n#include <iostream>\nusing namespace std;\n\nint main() {\n    \n    return 0;\n}\n`;
/* gli esercizi dell'Eserciziario hanno un codice di partenza con le firme già scritte */
const modelloDi = e => e.partenza || MODELLO(e.titolo);
const statoEs = id => { const s = S.prog.esercizi[id] || {};
  return s.fatto ? (Ripasso.scadenza(s, 'esercizi') <= oggiISO() ? 'fatto ripassa' : 'fatto') : s.iniziato ? 'iniziato' : 'nuovo'; };
const ORDINE_TIPO = { esame: 0, lab: 1, pattern: 2, es: 3 };

function renderCodice() {
  const el = $('#v-codice');
  if (!S.c.costruito) {
    el.innerHTML = `
      <div class="codice">
        <aside class="elenco-es">
          <div class="elenco-testa">
            <div class="elenco-titolo"><h2>Codice</h2>
              <button class="btn icona piccolo secondario" data-azione="elenco-riduci" title="Nascondi l'elenco degli esercizi (Ctrl+E)">${ic('pannello')}</button></div>
            <label class="cerca">${ic('cerca')}<input id="es-cerca" placeholder="Cerca un esercizio" autocomplete="off"></label>
            <div class="segmentato piccolo pieno" id="es-filtro">
              <button data-azione="es-filtro" data-f="tutti" class="attivo">Tutti</button>
              <button data-azione="es-filtro" data-f="dafare">Da fare</button>
              <button data-azione="es-filtro" data-f="fatti">Fatti</button>
            </div>
            <div id="es-livelli"></div>
          </div>
          <div class="lista-es" id="lista-es"></div>
        </aside>
        <div class="lavoro" id="lavoro"></div>
      </div>`;
    $('#es-cerca').addEventListener('input', e => { S.c.cerca = e.target.value.trim().toLowerCase(); disegnaLista(); });
    S.c.costruito = true;
    applicaPannelli();
    if (!S.c.id && S.imp.ultimo_esercizio && S.esPer[S.imp.ultimo_esercizio]) S.c.aperti.add(S.esPer[S.imp.ultimo_esercizio].modulo);
    disegnaLista();
    if (!S.c.id && S.imp.ultimo_esercizio && S.esPer[S.imp.ultimo_esercizio]) apriEsercizio(S.imp.ultimo_esercizio);
    else if (!S.c.id) disegnaVuoto();
  } else disegnaLista();
}

function disegnaVuoto() {
  $('#lavoro').innerHTML = `<div class="vuoto">
    <div class="vuoto-icona">${ic('codice')}</div>
    <h2>Scegli un esercizio</h2>
    <p class="secondario">Ogni modulo ha il pattern da riscrivere a memoria, il laboratorio a step e dieci esercizi.
    Scrivi, premi <kbd>Ctrl</kbd> <kbd>↵</kbd> per compilare con g++ come in laboratorio, poi confronta il tuo output con quello della soluzione.</p>
    <div class="azioni centro">${S.cat.problemi?.length ? `<button class="btn primario" data-azione="vai" data-vista="laboratorio">${ic('orologio')}Simulazione di laboratorio (con voto)</button>` : ''}
    <button class="btn secondario" data-azione="codice-apri" data-id="esame-lab">${ic('orologio')}Traccia d'esame della dispensa</button>
    <button class="btn secondario" data-azione="viz-apri">${ic('altro')}Stack &amp; Heap</button>
    ${(() => { const l = S.cat.esercizi.find(e => e.tipo === 'lab' && !S.prog.esercizi[e.id]?.fatto); return l ? `<button class="btn secondario" data-azione="codice-apri" data-id="${l.id}">Prossimo laboratorio</button>` : ''; })()}</div>
    ${S.gpp ? '' : bannerGpp()}
  </div>`;
}

function disegnaLista() {
  const pe = S.prog.esercizi, f = S.c.filtro, cerca = S.c.cerca;
  S.c.livelli = S.c.livelli || new Set([1, 2, 3]);
  const liv = $('#es-livelli'); if (liv) liv.innerHTML = Strumenti.filtroLivelli(S.c.livelli, 'data-azione="es-liv" data-l');
  const gruppi = S.moduli.map(m => {
    let es = S.cat.esercizi.filter(e => e.modulo === m)
      .sort((a, b) => ORDINE_TIPO[a.tipo] - ORDINE_TIPO[b.tipo] || (a.numero || 0) - (b.numero || 0));
    const tot = es.length, fatti = es.filter(e => pe[e.id]?.fatto).length;
    if (f === 'dafare') es = es.filter(e => !pe[e.id]?.fatto);
    if (f === 'fatti') es = es.filter(e => pe[e.id]?.fatto);
    if (cerca) es = es.filter(e => (e.titolo + ' ' + titoloModulo(m) + ' modulo ' + m).toLowerCase().includes(cerca));
    es = es.filter(e => S.c.livelli.has(e.liv));
    return { m, es, tot, fatti };
  }).filter(g => g.es.length);
  $('#lista-es').innerHTML = gruppi.map(({ m, es, tot, fatti }) => {
    const aperto = S.c.aperti.has(m) || !!cerca;
    return `<div class="gruppo ${aperto ? 'aperto' : ''}">
      <button class="gruppo-testa" data-azione="es-gruppo" data-m="${m}">
        ${ic('avanti', 'freccia')}<span class="gruppo-nome">${m ? `<b>M${m}</b> ${esc(titoloModulo(m))}` : `<b>${ic('orologio')}</b> Simulazione d'esame`}</span>
        <span class="gruppo-conta">${fatti}/${tot}</span></button>
      <div class="gruppo-voci">${es.map(e => {
        const st = statoEs(e.id);
        const titolo = e.tipo === 'es' ? `${e.numero}. ${e.titolo}` : e.titolo;
        return `<button class="voce-es ${e.id === S.c.id ? 'sel' : ''}" data-azione="codice-apri" data-id="${e.id}">
          <span class="stato ${st}" ${st.includes('ripassa') ? 'title="Da rifare a memoria (ripasso)"' : ''}>${st.startsWith('fatto') ? ic('check') : ''}</span>
          <span class="voce-titolo">${esc(titolo)}</span>
          ${Strumenti.sbarre(e.liv)}</button>`;
      }).join('')}</div></div>`;
  }).join('') || '<p class="secondario vuoto-lista">Nessun esercizio trovato.</p>';
}

async function apriEsercizio(id) {
  const e = S.esPer[id];
  if (!e) return;
  if (S.c.id === id) return;
  await salvaCodice();
  S.c.id = id; S.c.ultimo = null; S.c.scheda = 'output'; S.c.sporco = false; S.c.confronto = null;
  S.c.aperti.add(e.modulo);
  azzeraCrono();
  salvaImp({ ultimo_esercizio: id });
  disegnaLista();
  $('.voce-es.sel')?.scrollIntoView({ block: 'nearest' });
  const intestazione = e.tipo === 'es' ? `${nomeModulo(e.modulo)} · Esercizio ${e.numero}` : `${nomeModulo(e.modulo)} · ${ETICHETTE_TIPO[e.tipo]}`;
  const fatto = !!S.prog.esercizi[id]?.fatto;
  $('#lavoro').innerHTML = `
    <header class="lavoro-testa">
      <button class="btn icona piccolo secondario mostra-elenco" data-azione="elenco-riduci" id="mostra-elenco">${ic('pannello')}</button>
      <div class="lavoro-titoli">
        <div class="sopratitolo">${esc(intestazione)}</div>
        <h2>${esc(e.titolo)} ${Strumenti.sbarre(e.liv, true)}</h2>
      </div>
      <div class="lavoro-azioni">
        <button class="pill crono" data-azione="crono" id="crono" title="Cronometro">${ic('orologio')}<span id="crono-testo">00:00</span></button>
        <button class="btn secondario piccolo" data-azione="soluzione">${ic('libro')}Soluzione</button>
        <button class="btn piccolo ${fatto ? 'fatto' : 'secondario'}" data-azione="es-fatto" id="bottone-fatto">${ic('check')}${fatto ? 'Completato' : 'Segna come fatto'}</button>
        <button class="btn icona piccolo secondario" data-azione="ricomincia" title="Ricomincia da zero">${ic('ricomincia')}</button>
      </div>
    </header>
    <div class="traccia ${S.c.tracciaAperta ? 'aperta' : ''}" id="traccia">
      <div class="traccia-corpo testo-ricco">${e.testo}</div>
      <button class="traccia-interruttore" data-azione="traccia">${ic('giu')}<span>${S.c.tracciaAperta ? 'Riduci' : 'Mostra tutta la traccia'}</span></button>
    </div>
    <div class="editor-card">
      <div class="editor-barra">
        <span class="file">${ic('codice')}${esc(id)}.cpp<i class="pallino" id="pallino" hidden></i></span>
        <button class="ed-stato" id="ed-stato" data-azione="ed-stato"></button>
        <span class="spazio"></span>
        <button class="btn secondario piccolo" data-azione="formatta" title="Rifà i rientri del codice (Shift+Alt+F)">${ic('codice')}Formatta</button>
        <button class="btn secondario piccolo" data-azione="memoria" title="Compila con il controllo di new/delete: perdite, doppi delete, sforamenti">${ic('bersaglio')}Controlla memoria</button>
        <button class="btn secondario piccolo" data-azione="viz-apri" title="Vedi nodi e puntatori su stack e heap">${ic('altro')}Stack &amp; Heap</button>
        <button class="btn secondario piccolo" data-azione="vscode-apri" title="Apri questo esercizio in VS Code, con la consegna scritta in commento">${ic('terminale')}Apri in VS Code</button>
        <button class="btn secondario piccolo" data-azione="vscode-importa" title="Copia qui il codice che hai scritto in VS Code (Ctrl+I)">${ic('salva')}Importa da VS Code</button>
        <span class="tasti"><kbd>Ctrl</kbd><kbd>↵</kbd></span>
        <button class="btn primario piccolo" data-azione="esegui" id="bottone-esegui">${ic('play')}Esegui</button>
      </div>
      <div class="editor" id="editor"></div>
    </div>
    <div class="maniglia" id="maniglia" title="Trascina per ridimensionare"><i></i></div>
    <div class="console" id="console">
      <div class="console-barra">
        <div class="segmentato piccolo" id="console-schede">
          <button data-azione="scheda" data-s="output">Output</button>
          <button data-azione="scheda" data-s="input">Input</button>
          <button data-azione="scheda" data-s="confronto">Confronto</button>
          <button data-azione="scheda" data-s="memoria">Memoria</button>
        </div>
        <span class="spazio"></span>
        <span id="console-stato"></span>
      </div>
      <div class="console-riga"><div class="console-corpo" id="console-corpo"></div>
        <div class="bit-posto" data-posto="codice" data-layout="riga-inv" data-lato="76" data-sguardo="sx"></div></div>
    </div>`;
  evidenziaBlocchi($('#lavoro'));
  sistemaTraccia();
  S.c.editor = new Editor($('#editor'), {
    onCambio: () => {
      S.c.sporco = true; $('#pallino').hidden = false; clearTimeout(S.c.tAuto); S.c.tAuto = setTimeout(() => salvaCodice(), 900);
      S.c.editor.sbiadisciSegni(); programmaControllo();
    },
    onEsegui: () => esegui(), onSalva: () => salvaCodice(true),
  });
  const salvato = await api().leggi_codice(id);
  if (S.c.id !== id) return;
  S.c.editor.valore = salvato ?? modelloDi(e);
  S.c.input = e.soluzione.input || '';
  statoControllo(null);
  if (salvato) programmaControllo(200);
  attivaManiglia();
  disegnaConsole();
  setTimeout(() => S.c.editor?.ta.focus(), 50);
}

/* ---- controllo dal vivo: 1 secondo dopo l'ultima modifica, g++ -fsyntax-only (come la «linea rossa» di un IDE) */
function programmaControllo(ritardo = 1000) {
  clearTimeout(S.c.tControllo);
  if (S.imp.controllo_vivo === false || !S.gpp) return;
  S.c.tControllo = setTimeout(controllaOra, ritardo);
}
async function controllaOra() {
  const id = S.c.id, ed = S.c.editor;
  if (!id || !ed || S.c.inCorso) return;
  if (S.c.controllando) { S.c.ricontrolla = true; return; }   // uno alla volta
  const codice = ed.valore;
  S.c.controllando = true; statoControllo('attesa');
  let r;
  try { r = await api().controlla(id, codice); } catch (e) { r = null; }
  S.c.controllando = false;
  if (S.c.ricontrolla) { S.c.ricontrolla = false; return controllaOra(); }
  if (!r || S.c.id !== id || S.c.editor !== ed) return;
  if (ed.valore !== codice) return programmaControllo(300);   // nel frattempo hai scritto altro
  if (r.scaduto || r.errore || r.senza_compilatore) return statoControllo(null);
  ed.segnaErrori(r.diagnostica);
  statoControllo(r.diagnostica);
}
function statoControllo(diag) {
  const el = $('#ed-stato'); if (!el) return;
  if (diag === null) { el.className = 'ed-stato'; el.innerHTML = ''; return; }
  if (diag === 'attesa') { el.classList.add('controlla'); return; }
  const err = diag.filter(d => d.tipo === 'errore').length, avv = diag.length - err;
  el.className = 'ed-stato ' + (err ? 'errore' : avv ? 'avviso' : 'ok');
  el.title = err || avv ? 'Clic: vai al primo problema' : 'g++ non trova errori (controllo automatico mentre scrivi)';
  el.dataset.r = diag.length ? (diag.find(d => d.tipo === 'errore') || diag[0]).riga : '';
  el.innerHTML = err || avv ? [err && plur(err, 'errore', 'errori'), avv && plur(avv, 'avviso', 'avvisi')].filter(Boolean).join(' · ') : '✓ nessun errore';
}

function sistemaTraccia() {
  const t = $('#traccia'), c = $('.traccia-corpo', t);
  const lunga = c.scrollHeight > 170;
  t.classList.toggle('corta', !lunga);
}

async function salvaCodice(conAvviso) {
  if (!S.c.id || !S.c.editor) return;
  clearTimeout(S.c.tAuto);
  const e = S.esPer[S.c.id], codice = S.c.editor.valore;
  if (!S.c.sporco && !conAvviso) return;
  if (codice.trim() === modelloDi(e).trim() && !conAvviso) return;
  await api().salva_codice(S.c.id, codice);
  S.c.sporco = false;
  const p = $('#pallino'); if (p) p.hidden = true;
  const st = S.prog.esercizi[S.c.id] || (S.prog.esercizi[S.c.id] = {});
  if (!st.iniziato) { st.iniziato = true; salvaProgressi(); disegnaLista(); }
  if (conAvviso) avviso('Salvato', 'ok');
}

async function esegui() {
  if (!S.c.id || S.c.inCorso) return;
  const e = S.esPer[S.c.id];
  S.c.inCorso = true;
  const b = $('#bottone-esegui');
  b.disabled = true; b.innerHTML = `<span class="rotella"></span>Compilazione…`;
  $('#console-stato').innerHTML = '';
  S.c.scheda = 'output';
  $('#console-corpo').innerHTML = `<div class="console-attesa"><span class="rotella grande"></span><span>Compilo con g++ -Wall -Wextra…</span></div>`;
  segnaSchede();
  const codice = S.c.editor.valore;
  S.c.sporco = true;
  let r;
  // tempo massimo rigido (4 s, il doppio per laboratori e simulazione): poi l'albero di processi viene fermato
  try { r = await api().esegui(S.c.id, codice, S.c.input || '', (e.tipo === 'lab' || e.tipo === 'esame') ? 2 * S.tempoEsecuzione : S.tempoEsecuzione); }
  catch (err) { r = { compilato: false, diagnostica: [], messaggi: String(err) }; }
  S.c.inCorso = false; S.c.sporco = false; $('#pallino') && ($('#pallino').hidden = true);
  const st = S.prog.esercizi[S.c.id] || (S.prog.esercizi[S.c.id] = {});
  if (!st.iniziato) { st.iniziato = true; salvaProgressi(); disegnaLista(); }
  if (S.esPer[S.c.id] !== e) return;
  b.disabled = false; b.innerHTML = `${ic('play')}Esegui`;
  S.c.ultimo = r; S.c.confronto = null;
  S.c.editor.segnaErrori(r.diagnostica);
  if (!r.senza_compilatore) statoControllo(r.diagnostica || []);
  disegnaConsole();
  const reazione = Gioco.reazioneCompilazione(r);   // segfault, stack overflow, undefined reference, unused variable…
  if (reazione) S.bit?.reagisci(reazione);
}

function segnaSchede() { $$('#console-schede button').forEach(b => b.classList.toggle('attivo', b.dataset.s === S.c.scheda)); }

function disegnaConsole() {
  segnaSchede();
  const corpo = $('#console-corpo'), stato = $('#console-stato'), r = S.c.ultimo, e = S.esPer[S.c.id];
  if (!corpo) return;
  if (S.c.scheda === 'input') {
    corpo.innerHTML = `<div class="console-input"><div class="secondario piccola">Quello che scriveresti da tastiera mentre il programma gira. ${e.soluzione.input ? 'È già pronto l\'input di prova della dispensa.' : ''}</div>
      <textarea id="campo-input" spellcheck="false" placeholder="Nessun input">${esc(S.c.input || '')}</textarea></div>`;
    $('#campo-input').addEventListener('input', ev => { S.c.input = ev.target.value; });
    return;
  }
  if (S.c.scheda === 'confronto') return disegnaConfronto();
  if (S.c.scheda === 'memoria') return disegnaMemoria();
  if (!r) {
    stato.innerHTML = '';
    corpo.innerHTML = `<div class="console-attesa">${ic('terminale')}<span>Premi <b>Esegui</b> o <kbd>Ctrl</kbd><kbd>↵</kbd> per compilare con g++ ed eseguire.</span></div>`;
    return;
  }
  const errori = (r.diagnostica || []).filter(d => d.tipo === 'errore'), avvisi = (r.diagnostica || []).filter(d => d.tipo === 'avviso');
  const diagRiga = d => `<button class="diag ${d.tipo}" data-azione="vai-riga" data-r="${d.riga}"><span class="diag-riga">Riga ${d.riga}</span><span class="diag-testo">${esc(d.testo)}</span>${ic('avanti')}</button>`;
  if (!r.compilato) {
    stato.innerHTML = `<span class="pill no">${ic('x')}${r.senza_compilatore ? 'Compilatore assente' : 'Non compila'}</span>`;
    if (r.senza_compilatore) { corpo.innerHTML = bannerGpp(); return; }
    corpo.innerHTML = `
      ${errori.length ? `<div class="suggerimento">Correggi il <b>primo</b> errore e ricompila: spesso gli altri spariscono da soli.</div>
        <div class="diag-lista">${errori.slice(0, 12).map(diagRiga).join('')}</div>` : ''}
      <details ${errori.length ? '' : 'open'}><summary>Messaggio completo del compilatore</summary><pre class="uscita">${esc(r.messaggi)}</pre></details>`;
    return;
  }
  const okUscita = r.uscita === 0 && !r.nota;
  stato.innerHTML = `<span class="pill ${okUscita ? 'ok' : 'no'}">${okUscita ? ic('check') : ic('attenzione')}${okUscita ? 'Eseguito' : 'Problema in esecuzione'}</span>
    <span class="secondario piccola">compilato in ${String(r.tempo_compilazione).replace('.', ',')} s${r.tempo_esecuzione !== undefined ? ` · eseguito in ${String(r.tempo_esecuzione).replace('.', ',')} s` : ''}</span>
    ${e.soluzione.output ? `<button class="btn secondario piccolo" data-azione="scheda" data-s="confronto">${ic('confronta')}Confronta</button>` : ''}`;
  corpo.innerHTML = `
    ${r.nota ? `<div class="banner errore">${ic('attenzione')}<span>${esc(r.nota)}</span></div>` : ''}
    ${avvisi.length ? `<details class="avvisi-comp"><summary>${plur(avvisi.length, 'avviso', 'avvisi')} del compilatore (warning): leggili, spesso indicano un errore vero</summary>
      <div class="diag-lista">${avvisi.slice(0, 12).map(diagRiga).join('')}</div></details>` : ''}
    <pre class="uscita">${r.stdout ? esc(r.stdout) : '<span class="secondario">(il programma non ha stampato nulla)</span>'}</pre>
    ${r.stderr ? `<div class="etichetta-campo">Messaggi su cerr</div><pre class="uscita rosso">${esc(r.stderr)}</pre>` : ''}`;
}

async function disegnaConfronto() {
  const corpo = $('#console-corpo'), e = S.esPer[S.c.id], r = S.c.ultimo;
  if (!e.soluzione.output) { corpo.innerHTML = `<div class="console-attesa">${ic('confronta')}<span>Per questo esercizio non c'è un output di riferimento: controlla tu che il programma faccia quello che chiede la traccia.</span></div>`; return; }
  if (!r || !r.compilato) { corpo.innerHTML = `<div class="console-attesa">${ic('confronta')}<span>Prima esegui il programma, poi confronto il tuo output con quello della soluzione.</span></div>`; return; }
  if (!S.c.confronto) {
    S.c.confronto = await api().confronta(e.soluzione.output, r.stdout || '');
    S.bit?.reagisci(S.c.confronto.uguale ? 'diffOk' : 'diffNo');
    // un esercizio già fatto e da ripassare, riscritto con l'output giusto: ripasso registrato
    const st = S.prog.esercizi[S.c.id];
    if (S.c.confronto.uguale && st?.fatto && Ripasso.scadenza(st, 'esercizi') <= oggiISO()) {
      Ripasso.aggiorna(st, 2, 'esercizi'); st.data = oggiISO(); salvaProgressi(); disegnaLista();
      avviso('Ripasso riuscito: lo rivedrai fra ' + plur(Ripasso.giorniTra(oggiISO(), st.due), 'giorno', 'giorni'), 'ok');
    }
  }
  const c = S.c.confronto;
  if (S.c.scheda !== 'confronto') return;
  if (c.uguale) {
    corpo.innerHTML = `<div class="confronto-ok">${ic('check')}<div><b>Identico all'output della soluzione.</b><div class="secondario">Se l'hai scritto da solo, segna l'esercizio come fatto.</div></div>
      ${S.prog.esercizi[S.c.id]?.fatto ? '' : `<button class="btn primario piccolo" data-azione="es-fatto">Segna come fatto</button>`}</div>`;
    return;
  }
  corpo.innerHTML = `<div class="legenda-diff"><span class="leg meno">− atteso, non stampato</span><span class="leg piu">+ stampato, non atteso</span></div><div class="suggerimento">Non sempre è un errore: frasi o spazi diversi vanno bene se la traccia non li impone. Con <code>rand()</code> o <code>typeid</code> l'output può cambiare.</div>
    <div class="diff">${c.righe.map(x => `<div class="d ${x.tipo}"><span class="d-segno">${x.tipo === 'meno' ? '−' : x.tipo === 'piu' ? '+' : ''}</span><span>${esc(x.testo) || ' '}</span></div>`).join('')}</div>`;
}

function attivaManiglia() {
  const m = $('#maniglia'), lav = $('#lavoro');
  const h = S.imp.altezza_console || 240;
  lav.style.setProperty('--h-console', h + 'px');
  m.onmousedown = ev => {
    ev.preventDefault();
    const r = lav.getBoundingClientRect();
    document.body.classList.add('trascina');
    const muovi = e => { const nh = Math.max(120, Math.min(r.bottom - e.clientY - 20, r.height * 0.65)); lav.style.setProperty('--h-console', nh + 'px'); S.c._h = nh; };
    const su = () => { document.removeEventListener('mousemove', muovi); document.removeEventListener('mouseup', su); document.body.classList.remove('trascina'); if (S.c._h) salvaImp({ altezza_console: Math.round(S.c._h) }); };
    document.addEventListener('mousemove', muovi); document.addEventListener('mouseup', su);
  };
}

function azzeraCrono() { clearInterval(S.c.crono.id); S.c.crono = { inizio: null, acc: 0, id: null }; }
function crono() {
  const c = S.c.crono, b = $('#crono');
  if (c.inizio) { c.acc += (Date.now() - c.inizio) / 1000; c.inizio = null; clearInterval(c.id); b.classList.remove('attivo'); return; }
  c.inizio = Date.now(); b.classList.add('attivo');
  const tick = () => { const t = $('#crono-testo'); if (t) t.textContent = mmss(c.acc + (Date.now() - c.inizio) / 1000); };
  tick(); c.id = setInterval(tick, 500);
}
const secondiCrono = () => S.c.crono.acc + (S.c.crono.inizio ? (Date.now() - S.c.crono.inizio) / 1000 : 0);

function esFatto() {
  const st = S.prog.esercizi[S.c.id] || (S.prog.esercizi[S.c.id] = {});
  st.fatto = !st.fatto;
  if (st.fatto) {
    Ripasso.aggiorna(st, 2, 'esercizi');   // tornerà da rifare a memoria fra qualche giorno
    st.data = oggiISO(); const s = secondiCrono(); if (s > 30) st.minuti = Math.round(s / 60); avviso('Completato. Ottimo lavoro.', 'ok');
    if (!st.contato) { st.contato = true; Gioco.registra(S.prog, 'e'); }   // una volta sola, anche se lo si toglie e rimette
    const e = S.esPer[S.c.id];   // filmato: sempre per laboratori e simulazione, per gli altri se l'output coincide con la soluzione
    if (e && (e.tipo === 'lab' || e.tipo === 'esame' || S.c.confronto?.uguale)) esercizioSuperato(e, S.c.editor?.valore || '');
  }
  salvaProgressi();
  const b = $('#bottone-fatto');
  if (b) { b.className = `btn piccolo ${st.fatto ? 'fatto' : 'secondario'}`; b.innerHTML = `${ic('check')}${st.fatto ? 'Completato' : 'Segna come fatto'}`; }
  disegnaLista();
  if (S.c.scheda === 'confronto') disegnaConfronto();
}

async function ricomincia() {
  if (!await chiedi({ titolo: 'Ricominciare da zero?', testo: 'Il tuo codice per questo esercizio verrà sostituito dal modello vuoto.', ok: 'Ricomincia', annulla: 'Annulla', pericolo: true })) return;
  const e = S.esPer[S.c.id];
  S.c.editor.valore = modelloDi(e);
  S.c.sporco = true; await salvaCodice();
  S.c.ultimo = null; disegnaConsole();
}

/* --- VS Code: la consegna in un file .cpp, il codice torna qui con «Importa» --- */
const SCHELETRO = '#include<iostream>usingnamespacestd;intmain(){return0;}';
async function vscodeApri() {
  if (!S.c.id) return;
  const r = await api().apri_vscode(S.c.id);
  if (r?.errore) return avviso(r.errore, 'errore');
  avviso('Aperto in VS Code: quando hai finito torna qui e premi «Importa da VS Code»', 'ok');
}
async function vscodeImporta() {
  if (!S.c.id || !S.c.editor) return;
  const id = S.c.id, r = await api().importa_vscode(id);
  if (S.c.id !== id) return;
  if (r?.errore) return avviso(r.errore + ' Premi prima «Apri in VS Code».', 'errore');
  if (r.codice.replace(/\s+/g, '') === SCHELETRO) return avviso('Il file in VS Code è ancora vuoto: hai salvato (Ctrl+S)?', 'errore');
  const attuale = S.c.editor.valore, e = S.esPer[id];
  if (attuale.trim() === r.codice.trim()) return avviso('Il codice è già uguale a quello di VS Code', 'ok');
  if (attuale.trim() && attuale.trim() !== modelloDi(e).trim() && !await chiedi({ titolo: 'Sostituire il codice?',
    testo: 'Il codice scritto qui verrà sostituito da quello del file di VS Code.', ok: 'Importa', annulla: 'Annulla' })) return;
  S.c.editor.valore = r.codice;
  S.c.sporco = true; await salvaCodice();
  S.c.ultimo = null; disegnaConsole();
  avviso('Codice importato da VS Code: premi Esegui', 'ok');
}
async function disegnaVscodeImp() {
  const el = $('#imp-vscode'); if (!el) return;
  const st = await api().stato_vscode();
  el.innerHTML = `<div class="secondario">Un file <code>.cpp</code> per ogni esercizio, con la consegna in commento in testa. In VS Code <kbd>Ctrl</kbd><kbd>Shift</kbd><kbd>B</kbd> compila ed esegue; poi qui premi «Importa da VS Code» nell'esercizio. I file che esistono già non vengono mai sovrascritti.</div>
    <div class="secondario" style="margin-top:8px">Cartella: <code>${esc(st.cartella)}</code>${st.esiste ? '' : ' (non ancora creata)'}${st.vscode ? '' : '<br>VS Code non trovato: la cartella si può creare lo stesso.'}</div>
    <div class="azioni"><button class="btn primario piccolo" data-azione="vscode-crea">${ic('terminale')}${st.esiste ? 'Aggiorna e apri in VS Code' : 'Crea la cartella e apri VS Code'}</button>
    <button class="btn secondario piccolo" data-azione="vscode-scegli">${ic('cartella')}Cambia cartella…</button></div>`;
}

async function mostraSoluzione() {
  const e = S.esPer[S.c.id], st = S.prog.esercizi[S.c.id] || (S.prog.esercizi[S.c.id] = {});
  if (!st.visto && !await chiedi({ titolo: 'Vuoi vedere la soluzione?',
    testo: 'Bloccarsi e sbloccarsi da soli è l\'allenamento più utile per il laboratorio. Se hai provato davvero, guardala pure.',
    ok: 'Mostra la soluzione', annulla: 'Continuo a provare' })) return;
  st.visto = true; salvaProgressi();
  const sol = e.soluzione;
  const schede = sol.files.map(f => ({ nome: f.nome, testo: f.contenuto, codice: true }));
  if (sol.input) schede.push({ nome: 'Input di prova', testo: sol.input });
  if (sol.output) schede.push({ nome: 'Output atteso', testo: sol.output });
  for (const x of sol.altre_uscite || []) schede.push({ nome: x.nome, testo: x.contenuto });
  const vista = i => {
    const s = schede[i];
    const righe = s.testo.replace(/\n$/, '').split('\n');
    return `<div class="visore"><div class="visore-num">${righe.map((_, k) => k + 1).join('<br>')}</div>
      <pre class="visore-codice">${s.codice ? cpp(s.testo.replace(/\n$/, '')) : esc(s.testo.replace(/\n$/, ''))}</pre></div>`;
  };
  apriFoglio(`
    <div class="foglio-testa"><div><div class="sopratitolo">Soluzione</div><h2>${esc(e.titolo)}</h2></div>
      <button class="btn icona secondario" data-azione="chiudi-foglio" title="Chiudi">${ic('x')}</button></div>
    ${sol.commento ? `<div class="testo-ricco soluzione-commento">${sol.commento}</div>` : ''}
    <div class="segmentato piccolo" id="sol-schede">${schede.map((s, i) => `<button class="${i ? '' : 'attivo'}" data-i="${i}">${esc(s.nome)}</button>`).join('')}</div>
    <div class="sol-corpo" id="sol-corpo">${vista(0)}</div>`, 'largo');
  $('#sol-schede').onclick = ev => {
    const b = ev.target.closest('button'); if (!b) return;
    $$('#sol-schede button').forEach(x => x.classList.toggle('attivo', x === b));
    $('#sol-corpo').innerHTML = vista(+b.dataset.i);
  };
}

/* =====================================================================
   GIOCO: XP, livelli, missioni, traguardi e il compagno Bit
   (i calcoli sono in gioco.js, condiviso con il telefono)
   ===================================================================== */
function statoGioco() { return Gioco.calcola(S.prog, S.cat, { obiettivo: S.imp.obiettivo_xp || 300 }); }

/* dopo ogni salvataggio: XP guadagnati, livello nuovo, traguardi e missioni appena completati */
function aggiornaGioco() {
  const prima = S.gioco, dopo = statoGioco();
  S.gioco = dopo;
  if (prima) {
    const guadagno = dopo.xp - prima.xp;
    if (guadagno > 0) { xpVolante(guadagno); S.lettore?.effetto('xp'); setTimeout(saltaPet, 30); }
    const misPrima = prima.missioni.filter(m => m.fatto).length, misDopo = dopo.missioni.filter(m => m.fatto).length;
    if (misDopo > misPrima) {
      if (misDopo === 3 && prima.missioni.length) {   // il tris: scena a tutto schermo
        inScena(() => Cinema.missioni({ missioni: dopo.missioni.map(m => m.t), bonus: 3 * 40 + 100, audio: audioScene() }))
          .then(() => S.bit?.reagisci('missioni'));
      } else { avviso('Missione completata: +40 XP', 'ok'); S.lettore?.effetto('missione'); }
    }
    // serie: 3, 7, 14, 21, 30… giorni di fila (o un record) = falò; una volta al giorno
    if (dopo.serie > prima.serie && S.imp.serie_festa !== oggiISO()) {
      const record = dopo.serie > prima.serieMax && dopo.serie >= 3;
      if ([3, 7, 14, 21, 30, 50, 75, 100].includes(dopo.serie) || record) {
        salvaImp({ serie_festa: oggiISO() });
        const frasi = { 3: 'Tre giorni: è l\'inizio di un\'abitudine.', 7: 'Una settimana intera. Il cervello sta cambiando cablaggio.', 14: 'Due settimane: ormai è routine, e la routine passa gli esami.',
          21: 'Ventuno giorni: dicono che un\'abitudine nasca così.' };
        inScena(() => Cinema.fiamma({ giorni: dopo.serie, record, frase: frasi[dopo.serie] || 'Non spegnere il fuoco: domani si ricomincia da qui.', audio: audioScene() }));
      }
    }
    const arm = Gioco.armadio(dopo, S.prog, S.imp), nuoviArm = arm.sbloccati.filter(id => !S.armadioPrima?.has(id));
    if (nuoviArm.length) {
      const nomi = [...arm.palette, ...arm.accessori, ...arm.facce].filter(v => nuoviArm.includes(v.id)).map(v => v.nome);
      setTimeout(() => avviso(`Nuovo nell'armadio di ${nomePet()}: ${nomi.join(', ')}`, 'ok'), 2200);
    }
    S.armadioPrima = new Set(arm.sbloccati);
    const nuovi = dopo.traguardi.filter(t => t.ok && !S.traguardiVisti.has(t.id));
    if (nuovi.length) {
      nuovi.forEach(t => S.traguardiVisti.add(t.id));
      salvaImp({ traguardi_visti: [...S.traguardiVisti] });
      const [t0, ...altri] = nuovi;
      inScena(() => Cinema.traguardo({ nome: t0.nome, descr: t0.descr, icona: t0.icona, altri: altri.map(t => t.nome), audio: audioScene() }));
    }
    if (dopo.livello > prima.livello) livelloNuovo(dopo, prima);
  }
  disegnaPetMini();
  if (S.vista === 'bit') renderBit();
  S.bit?.aggiorna();
}

function xpVolante(n) {
  const el = document.createElement('div');
  el.className = 'xp-volante'; el.textContent = `+${n} XP`;
  const r = ($('.btn.primario:not([disabled])', $('#v-' + S.vista)) || $('#pet-mini')).getBoundingClientRect();
  el.style.left = Math.max(10, r.left + r.width / 2 - 30) + 'px'; el.style.top = Math.max(10, r.top - 12) + 'px';
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1500);
}

/* audio per le scene (cinema.js): rispetta muto ed effetti; la musica si ferma durante la scena e riparte dopo */
function audioScene() {
  return { attivo: !S.imp.musica_muto && S.imp.effetti !== false && !S.lettore?.bloccato, volume: S.imp.musica_volume ?? 60,
    abbassa: () => S.lettore?.abbassa(), rialza: () => S.lettore?.rialza() };
}
/* serie spezzata: Bit si arrabbia sul serio (una volta per serie persa), poi resta imbronciato finché non si studia */
function rabbiaSerie() {
  const sp = S.gioco?.seriePersa; if (!sp) return;
  salvaImp({ rabbia_vista: sp.fine });
  const pet = Gioco.pet(S.gioco, nomePet());
  const frasi = pet.indice >= 4
    ? ['Una serie di ' + sp.lunghezza + ' giorni. Gettata via. Non ho parole, e io ho sempre parole.', 'Il mio registro dice: costanza interrotta. Rimedia oggi stesso.']
    : ['Ci tenevo, sai? Oggi recuperiamo: tre missioni e facciamo pace.', 'Il mio stack di pazienza è andato in overflow! Rimettiamoci in pari, subito.'];
  return inScena(() => Cinema.rabbia({ svg: svgPet(pet.indice, 'arrabbiato', 180), serie: sp.lunghezza, frase: frasi[Math.floor(Math.random() * frasi.length)], audio: audioScene() }), 0)
    .then(() => S.bit?.reagisci?.('sbagliata'));
}
/* le scene a tutto schermo vanno in fila, mai una sopra l'altra (es. voto -> tris -> traguardo -> livello) */
function inScena(f, attesa = 700) {
  S.codaScene = (S.codaScene || Promise.resolve()).then(async () => {
    await new Promise(r => setTimeout(r, attesa));
    chiudiFinestre(); S.bit?.nascondi?.(true);
    // sentinella: se la scena sparisce senza chiudersi (tolta da fuori), la coda non resta bloccata
    let t; const sparita = new Promise(r => setTimeout(() => { t = setInterval(() => { if (!document.querySelector('.cinema')) r(); }, 800); }, 1500));
    try { await Promise.race([f(), sparita]); } catch (e) { console.error(e); }
    clearInterval(t);
    S.bit?.nascondi?.(false);
  });
  return S.codaScene;
}
/* livello nuovo (ed evoluzione): scena a tutto schermo nello stile dell'intro */
function livelloNuovo(st, prima) {
  const pet = Gioco.pet(st, nomePet()), pp = Gioco.pet(prima, nomePet()), cambio = pp.indice !== pet.indice;
  return inScena(() => Cinema.livello({ livello: st.livello, titolo: st.titolo, xp: st.xp, xpDa: st.base, xpA: st.prossimo, nomePet: pet.nome,
    svg: svgPet(pet.indice, 'euforico', 180),
    evoluzione: cambio ? { prima: svgPet(pp.indice, 'neutro', 180), dopo: svgPet(pet.indice, 'euforico', 180), stadio: pet.stadio, descr: pet.descr } : null,
    audio: audioScene() }));
}

/* Bit in pixel art (gioco.js): il colore del corpo è il colore d'accento scelto */
/* il corpo di Bit prende il colore dello stile del Terminale (le varianti hanno i loro colori), altrimenti l'accento */
const COLORE_VARIANTE = { synth: '#ff4fd8', blueprint: '#9fd3ff', gameboy: '#9bbc0f' };
const coloreBit = () => (S.imp?.tema === 'hacker' && COLORE_VARIANTE[S.imp?.variante]) || S.imp?.accento || Gioco.COLORI[0][0];
const vestitoBit = () => ({ colore: coloreBit(), ...Gioco.vestito(S.gioco || statoGioco(), S.prog, S.imp) });
const svgPet = (indice, umore, lato, classe = '') => Gioco.svgPet(indice, umore, { ...vestitoBit(), lato, classe });
/* ---------------------------------------------------------------- filmati nuovi (cinema.js) */
/* l'ultimo giorno di studio prima di oggi: { data, q, g, o, e } o null */
function ultimaPuntata() {
  const oggi = oggiISO(), giorni = Object.keys(S.prog.attivita || {}).filter(d => d < oggi).sort();
  for (let k = giorni.length - 1; k >= 0; k--) { const a = S.prog.attivita[giorni[k]] || {}; if ((a.q || 0) + (a.o || 0) + (a.e || 0) + (a.s || 0) > 0) return { data: giorni[k], ...a }; }
  return null;
}
function puntataPrecedente(demo = false) {
  const a = demo ? { q: 24, g: 19, o: 7, e: 2 } : ultimaPuntata(); if (!a) return;
  if (!demo) salvaImp({ puntata_vista: oggiISO() });
  const st = S.gioco || statoGioco(), pet = Gioco.pet(st, nomePet()), p = pianoDiOggi();
  return inScena(() => Cinema.buongiorno({ nome: (S.imp.nome || '').trim(), serie: st.serie, giorni: giorniAllEsame(),
    episodio: st.giorniStudio + (S.prog.attivita?.[oggiISO()] ? 0 : 1),
    ieri: { domande: a.q || 0, giuste: a.g || 0, orale: a.o || 0, esercizi: a.e || 0, xp: (a.g || 0) * 10 + Math.max(0, (a.q || 0) - (a.g || 0)) * 2 + (a.o || 0) * 15 + (a.e || 0) * 60 },
    oggi: p && !p.prima ? { argomento: p.argomento, obiettivo: p.obiettivo } : null, svg: svgPet(pet.indice, 'felice', 170), audio: audioScene() }), demo ? 0 : 700);
}
function filmDiBit() {
  const st = S.gioco || statoGioco(), pet = Gioco.pet(st, nomePet()), date = dateEvoluzioni(st), i = Gioco.indiceStadio(st.livello);
  const fmt = d => d ? new Date(d + 'T12:00:00').toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
  const stadi = Gioco.STADI.map((s, k) => ({ nome: s.nome, livello: s.da, raggiunto: k <= i, data: fmt(date[k]),
    svg: svgPet(k, k <= i ? 'felice' : 'neutro', 120) })).filter((s, k) => !Gioco.STADI[k].segreto || s.raggiunto);
  const fatti = Object.values(S.prog.esercizi || {}).filter(x => x.fatto).length;
  return inScena(() => Cinema.viaggio({ nome: pet.nome, studente: (S.imp.nome || '').trim() || 'te', stadi, audio: audioScene(),
    dati: [['livello raggiunto', `${st.livello} · ${st.titolo}`], ['XP totali', st.xp.toLocaleString('it-IT')], ['risposte giuste', String(st.giuste || 0)],
      ['esercizi completati', String(fatti)], ['giorni di studio', String(st.giorniStudio)], ['serie record', `${st.serieMax} giorni`]] }), 0);
}
/* il nome «vero» di un esercizio: i laboratori e i pattern hanno tutti lo stesso titolo generico,
   il nome del laboratorio è il primo paragrafo in grassetto della traccia */
function nomeEsercizio(e) {
  if (!e) return '';
  const m = e.modulo ? 'M' + e.modulo : '';
  if (e.tipo === 'lab') {
    const t = (/^<p><b>(.*?)<\/b><\/p>/.exec(e.testo || '') || [])[1];
    return `Laboratorio ${m}` + (t ? ' · ' + t.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#x27;|&#39;/g, "'") : '');
  }
  if (e.tipo === 'pattern') return `Pattern ${m} · ${titoloModulo(e.modulo)}`;
  if (e.tipo === 'es') return `${m} · Esercizio ${e.numero} · ${e.titolo}`;
  return e.titolo;
}
function esercizioSuperato(e, codice) {
  const pet = Gioco.pet(S.gioco || statoGioco(), nomePet());
  return inScena(() => Cinema.compilato({ titolo: nomeEsercizio(e), tipo: e.tipo, codice, svg: svgPet(pet.indice, 'euforico', 160), audio: audioScene() }), 300);
}
/* salvaschermo: dopo 5 minuti senza tasti né mouse, mai durante prove a tempo o scene */
function salvaschermoInAttesa() {
  let t;
  const frasi = () => [...(Gioco.CONSIGLI || []), giorniAllEsame() > 0 ? `Mancano ${giorniAllEsame()} giorni all'appello.` : '',
    `${nomePet()} ti aspetta: una missione e si riparte.`].filter(Boolean).sort(() => Math.random() - .5);
  const riarma = () => {
    clearTimeout(t);
    if (S.imp.salvaschermo === false) return;
    t = setTimeout(() => {
      const occupato = document.querySelector('.cinema, .intro, .livello-nuovo') || S.vista === 'laboratorio' || (S.q?.fase === 'sessione' && S.q?.esame) || S.tour;
      if (occupato || document.hidden) return riarma();
      const pet = Gioco.pet(S.gioco || statoGioco(), nomePet());
      Cinema.salvaschermo({ svg: svgPet(pet.indice, pet.umore === 'dorme' ? 'dorme' : 'neutro', 170), frasi: frasi(), audio: audioScene() }).then(riarma);
    }, 5 * 60000);
  };
  ['keydown', 'mousemove', 'mousedown', 'wheel'].forEach(ev => addEventListener(ev, () => { if (!document.querySelector('.cinema.schermo')) riarma(); }, { passive: true }));
  riarma();
}
/* galleria: ogni filmato con dati di prova (non tocca i progressi) */
const FILMATI = [
  ['intro', 'Intro', () => mostraIntro()],
  ['puntata', 'Nella puntata precedente', () => puntataPrecedente(true)],
  ['livello', 'Livello nuovo', () => { const st = S.gioco || statoGioco(); return livelloNuovo(st, st); }],
  ['evoluzione', 'Evoluzione', () => { const st = S.gioco || statoGioco(); return livelloNuovo({ ...st, livello: Math.max(3, st.livello) }, { ...st, livello: 1 }); }],
  ['superato', 'Esercizio superato', () => {   // l'esercizio aperto nel Codice, se c'è; altrimenti un laboratorio a caso
    const labs = S.cat.esercizi.filter(e => e.tipo === 'lab'), e = S.esPer[S.c?.id] || labs[Math.floor(Math.random() * labs.length)];
    return esercizioSuperato(e, S.c?.id === e.id && S.c.editor ? S.c.editor.valore : e.soluzione?.files?.[0]?.contenuto || ''); }],
  ['traguardo', 'Traguardo', () => inScena(() => Cinema.traguardo({ nome: 'Garbage collector', descr: 'Correggi 20 domande che avevi sbagliato.', icona: 'GC', audio: audioScene() }), 0)],
  ['tris', 'Tris di missioni', () => inScena(() => Cinema.missioni({ missioni: (S.gioco || statoGioco()).missioni.map(m => m.t), bonus: 220, audio: audioScene() }), 0)],
  ['voto', 'Voto con lode', () => inScena(() => Cinema.voto({ tipo: 'lab', valore: 30, su: 30, soglia: 18, superato: true, lode: true, nota: 'Tutti i test, zero avvisi, zero perdite di memoria.', audio: audioScene() }), 0)],
  ['fiamma', 'Serie in fiamme', () => inScena(() => Cinema.fiamma({ giorni: 7, record: true, frase: 'Una settimana intera: ora è un\'abitudine.', audio: audioScene() }), 0)],
  ['rabbia', 'Serie persa', () => { const pet = Gioco.pet(S.gioco || statoGioco(), nomePet());
    return inScena(() => Cinema.rabbia({ svg: svgPet(pet.indice, 'arrabbiato', 180), serie: 5, audio: audioScene() }), 0); }],
  ['film', `Il film di ${nomePet()}`, () => filmDiBit()],
  ['schermo', 'Salvaschermo', () => { const pet = Gioco.pet(S.gioco || statoGioco(), nomePet()); return Cinema.salvaschermo({ svg: svgPet(pet.indice, 'neutro', 170), frasi: Gioco.CONSIGLI || [], audio: audioScene() }); }],
];

/* date delle evoluzioni (solo su questo dispositivo) */
function dateEvoluzioni(st) {
  const n = Gioco.dateEvoluzioni(st.livello, S.imp.evoluzioni);
  if (n) salvaImp({ evoluzioni: n });
  return S.imp.evoluzioni || {};
}
/* palette Matrix Rain: la pioggia esadecimale anche dietro a Bit nella sua scheda */
function pioggiaBit() {
  S.fermaPioggia?.(); S.fermaPioggia = null;
  const palco = $('#v-bit .bit-palco'); if (!palco || vestitoBit().palette !== 'matrix') return;
  palco.insertAdjacentHTML('afterbegin', '<canvas class="gr-pioggia" aria-hidden="true"></canvas>');
  S.fermaPioggia = Gioco.pioggiaHex(palco.querySelector('canvas'));
}
function apriArmadio() {
  chiudiFinestre('armadio');
  Gioco.apriArmadio({ stato: S.gioco || statoGioco(), prog: S.prog, imp: S.imp, nome: nomePet(), colore: S.imp.accento || Gioco.COLORI[0][0],
    musica: { entra: () => S.lettore?.temaSpeciale(), esci: () => S.lettore?.fineTemaSpeciale() }, suono: t => S.lettore?.effetto(t),
    audio: { ...audioScene(), abbassa: null, rialza: null },
    salva: scelte => { salvaImp({ armadio: scelte }); S.bit?.aggiorna(); disegnaPetMini(); },
    chiuso: () => { if (S.vista === 'bit') renderBit(); if (S.vista === 'oggi') renderOggi(); } });
}
/* salto di gioia quando arrivano XP */
function saltaPet() {
  $$('.pet-svg').forEach(el => { el.classList.remove('salta'); void el.getBoundingClientRect(); el.classList.add('salta'); setTimeout(() => el.classList.remove('salta'), 800); });
}
function disegnaPetMini() {
  const el = $('#pet-mini'); if (!el || !S.gioco) return;
  const st = S.gioco, pet = Gioco.pet(st, nomePet());
  el.innerHTML = `<button class="pet-mini" data-azione="vai" data-vista="bit" title="${esc(pet.nome)}: ${esc(Gioco.UMORI[pet.umore])}">
    ${svgPet(pet.indice, pet.umore, 44)}
    <span class="pm-testo"><span class="pm-livello">LV ${st.livello}</span> <span class="secondario">${st.xp - st.base}/${st.prossimo - st.base} XP</span>
      <div class="xp-barra sottile" style="margin:4px 0 3px"><i style="width:${percento(st.xp - st.base, st.prossimo - st.base)}%"></i></div>
      <div class="pm-sotto">${st.serie ? `serie ${st.serie} ${st.serie === 1 ? 'giorno' : 'giorni'}` : 'nessuna serie attiva'} · oggi ${st.xpOggi} XP</div></span></button>`;
}
function missioniHTML(st) {
  return `<div class="missioni">${st.missioni.map(m => `<div class="missione ${m.fatto ? 'fatta' : ''}">
    <span class="ms-casella">${m.fatto ? '[x]' : '[ ]'}</span><span class="ms-testo">${esc(m.t)}</span><span class="ms-conta">${m.valore}/${m.n}</span></div>`).join('')}</div>`;
}

function cartaBitOggi() {
  const st = S.gioco || statoGioco(), pet = Gioco.pet(st, nomePet());
  return `<div class="card bit-oggi">
    <button class="bit-oggi-pet" data-azione="vai" data-vista="bit" title="Apri la scheda di ${esc(pet.nome)}">
      ${svgPet(pet.indice, pet.umore, 118)}</button>
    <div class="bit-oggi-dati">
      <div class="sopratitolo">${esc(pet.nome)} · ${esc(pet.stadio)} · ${esc(Gioco.UMORI[pet.umore])}</div>
      <div class="bit-oggi-livello"><b>Livello ${st.livello}</b> <span class="secondario">${esc(st.titolo)}</span></div>
      <div class="xp-barra"><i style="width:${percento(st.xp - st.base, st.prossimo - st.base)}%"></i></div>
      <div class="secondario piccola" style="margin-top:6px">${st.xp} XP · mancano ${st.prossimo - st.xp} XP al livello ${st.livello + 1} · serie: ${st.serie} ${st.serie === 1 ? 'giorno' : 'giorni'}</div>
    </div>
    <div class="bit-oggi-missioni"><div class="card-titolo">Missioni di oggi</div>${missioniHTML(st)}</div>
  </div>`;
}

function renderBit() {
  const el = $('#v-bit');
  const st = S.gioco = S.gioco || statoGioco(), pet = Gioco.pet(st, nomePet());
  const ok = st.traguardi.filter(t => t.ok).length;
  const d = st.dettaglio;
  const voci = [['Quiz', d.quiz], ['Orale', d.orale], ['Esercizi', d.esercizi], ['Simulazioni', d.simulazioni], ['Prevedi l\'output e sfide', d.prevedi], ['Pomodori', d.pomodoro || 0], ['Missioni', d.missioni]];
  el.innerHTML = `
    <header class="testata riga">
      <div><div class="sopratitolo">Il tuo compagno di studio</div><h1>${esc(pet.nome)}</h1></div>
      <div class="testata-destra"><button class="btn secondario piccolo" data-azione="film" data-f="film">${ic('play')}Guarda il film</button><button class="btn primario piccolo" data-azione="armadio">Armadio</button><button class="btn secondario piccolo" data-azione="rinomina-pet">Rinomina</button></div>
    </header>
    <div class="griglia-2">
      <div class="card bit-scheda">
        <div class="bit-palco">${svgPet(pet.indice, pet.umore, 220)}</div>
        <div class="pet-nuvola">${esc(pet.frase)}</div>
        <div class="bit-righe">
          <div><span class="secondario">Stadio</span><b>${esc(pet.stadio)}</b></div>
          <div><span class="secondario">Umore</span><b>${esc(Gioco.UMORI[pet.umore])}</b></div>
          <div><span class="secondario">Evoluzione</span><b>${pet.prossimo ? `${esc(pet.prossimo.nome)} al livello ${pet.prossimo.livello}` : 'forma finale'}</b></div>
        </div>
        <p class="secondario piccola" style="margin:10px 0 0">${esc(pet.motivo)}</p>
        <div class="etichetta-campo" style="margin-top:14px">Sazietà di oggi · ${st.xpOggi}/${st.obiettivo} XP</div>
        <div class="xp-barra cibo"><i style="width:${percento(Math.min(st.xpOggi, st.obiettivo), st.obiettivo)}%"></i></div>
        <p class="secondario piccola">${esc(pet.descr)} Umori: neutro mentre studi, felice con le tre missioni del giorno, euforico se superi una simulazione (o fai 5 giuste di fila), triste dopo un errore, affamato dopo due giorni senza studio, a riposo dopo quattro.</p>
      </div>
      <div class="card">
        <div class="card-titolo">Livello ${st.livello} · ${esc(st.titolo)}</div>
        <div class="bit-xp"><b>${st.xp}</b> XP <span class="secondario">· prossimo livello a ${st.prossimo}</span></div>
        <div class="xp-barra"><i style="width:${percento(st.xp - st.base, st.prossimo - st.base)}%"></i></div>
        <div class="bit-numeri">
          <div><b>${st.serie}</b><span>serie attuale</span></div>
          <div><b>${st.serieMax}</b><span>serie record</span></div>
          <div><b>${st.giorniStudio}</b><span>giorni di studio</span></div>
          <div><b>${ok}/${st.traguardi.length}</b><span>traguardi</span></div>
        </div>
        <div class="card-titolo" style="margin-top:18px">Missioni di oggi</div>
        ${missioniHTML(st)}
        <p class="secondario piccola" style="margin-top:10px">Ogni missione vale 40 XP, tutte e tre insieme altri 60. Cambiano a mezzanotte e sono le stesse sul telefono.</p>
        <div class="card-titolo" style="margin-top:18px">Da dove vengono i tuoi XP</div>
        <div class="bit-fonti">${voci.map(([n, v]) => `<div><span>${n}</span><i style="width:${percento(v, Math.max(1, ...voci.map(x => x[1])))}%"></i><b>${v}</b></div>`).join('')}</div>
      </div>
    </div>
    <div class="card blocco"><div class="card-titolo">Evoluzioni di ${esc(pet.nome)}</div>${Gioco.timeline(st, vestitoBit(), dateEvoluzioni(st))}</div>
    <div class="card blocco"><div class="card-titolo">Studio degli ultimi 90 giorni</div>${Gioco.heatmap(S.prog, 13)}
      <p class="secondario piccola" style="margin-top:10px">Ogni casella è un giorno: più è piena, più hai studiato (quiz, orale, esercizi, simulazioni).</p></div>
    <div class="titolo-sezione"><h2>Traguardi</h2><span class="secondario">${ok} sbloccati su ${st.traguardi.length}.</span></div>
    <div class="traguardi">${st.traguardi.map(t => `<div class="traguardo ${t.ok ? 'ok' : ''}" title="${esc(t.descr)}">
      <div class="tg-icona">${esc(t.icona)}</div><div class="tg-nome">${esc(t.nome)}</div><div class="tg-descr">${esc(t.descr)}</div>
      ${t.prog && !t.ok ? `<div class="xp-barra sottile"><i style="width:${percento(t.prog[0], t.prog[1])}%"></i></div>` : ''}</div>`).join('')}</div>
    <div class="titolo-sezione"><h2>Come si guadagnano gli XP</h2></div>
    <div class="card"><div class="tabella-xp">
      <div><span>Risposta giusta al quiz</span><b>+10</b></div><div><span>Risposta sbagliata (ci hai provato)</span><b>+2</b></div>
      <div><span>Domanda d'orale ripassata</span><b>+3 / +15 per livello</b></div><div><span>Esercizio al PC completato</span><b>+60</b></div>
      <div><span>Pattern riscritto a memoria</span><b>+50</b></div><div><span>Laboratorio a step completato</span><b>+200</b></div>
      <div><span>Laboratorio della simulazione d'esame</span><b>+400</b></div><div><span>Simulazione del quiz</span><b>+5 a risposta, +150 se superata</b></div>
      <div><span>Output indovinato (telefono)</span><b>+25</b></div><div><span>Missione del giorno</span><b>+40</b></div>
    </div><p class="secondario piccola">Ogni domanda dà XP solo per i primi cinque tentativi: ripetere all'infinito la stessa domanda non serve, studiare cose nuove sì.</p></div>`;
  pioggiaBit();
}

/* ---------------------------------------------------------------- primo avvio: configurazione guidata
   Chi scarica l'app da GitHub la trova vuota: qui imposta tutto, un passo alla volta.
   Nome e data dell'appello (o «non lo so ancora») sono obbligatori, il resto ha valori pronti. */
const PASSI_BENVENUTO = ['Chi sei', 'L\'esame', 'Aspetto', 'Il compagno', 'Suoni', 'Compilatore'];
function benvenuto(passo = 0) {
  const b = S._bv || (S._bv = { nome: S.imp.nome || '', corso: S.imp.corso || '', data: S.imp.data_esame || '', senzaData: false,
    prof: S.imp.professore || '', pet: S.imp.nome_pet || '' });
  const sn = (k, t) => `<div class="imp-riga"><div><div class="imp-nome">${t[0]}</div><div class="secondario">${t[1]}</div></div>${siNo(k)}</div>`;
  const corpo = [
    () => `<p class="secondario">Quiz a crocette, orale e laboratorio di Programmazione 2 in un'unica app, insieme alla dispensa. Due minuti per impostarla: puoi cambiare tutto quando vuoi in Impostazioni.</p>
      <div class="imp-riga"><div><div class="imp-nome">Come ti chiami? *</div><div class="secondario">Per il saluto, l'intro e i titoli di coda.</div></div>
        <input class="campo" id="bv-nome" value="${esc(b.nome)}" placeholder="Il tuo nome" maxlength="30"></div>
      <div class="imp-riga"><div><div class="imp-nome">Corso</div><div class="secondario">Se il tuo corso ha un altro nome o un canale (es. A-L).</div></div>
        <input class="campo" id="bv-corso" value="${esc(b.corso)}" placeholder="Programmazione 2"></div>`,
    () => `<div class="imp-riga"><div><div class="imp-nome">Data dell'appello *</div><div class="secondario">Da qui partono il conto alla rovescia, il piano di studio e la modalità «ultimi giorni».</div></div>
        <input type="date" class="campo" id="bv-data" value="${esc(b.data)}" ${b.senzaData ? 'disabled' : ''}></div>
      <label class="bv-spunta"><input type="checkbox" id="bv-senza" ${b.senzaData ? 'checked' : ''}> Non lo so ancora (la imposterò dopo in Impostazioni)</label>
      <div class="imp-riga"><div><div class="imp-nome">Docente</div><div class="secondario">Compare sotto il logo e nell'intro.</div></div>
        <input class="campo" id="bv-prof" value="${esc(b.prof)}" placeholder="Cognome del docente"></div>`,
    () => `<div class="imp-riga"><div><div class="imp-nome">Tema</div><div class="secondario">Terminale è lo stile dell'app. Puoi vederlo cambiare qui dietro.</div></div>
        <div class="segmentato" id="imp-tema">${[['hacker', 'Terminale'], ['auto', 'Automatico'], ['chiaro', 'Chiaro'], ['scuro', 'Scuro']].map(([k, t]) =>
          `<button data-t="${k}" class="${(S.imp.tema || 'hacker') === k ? 'attivo' : ''}">${t}</button>`).join('')}</div></div>
      <div class="imp-riga"><div><div class="imp-nome">Stile del Terminale</div><div class="secondario">Classico, Synthwave, Blueprint o Game Boy.</div></div>
        <div class="segmentato" id="imp-variante">${VARIANTI.map(([k, t]) => `<button data-v="${k}" class="${(S.imp.variante || '') === k ? 'attivo' : ''}">${t}</button>`).join('')}</div></div>
      <div class="imp-riga"><div><div class="imp-nome">Colore</div><div class="secondario">Il colore del fosforo (vale per lo stile Classico).</div></div>
        <div class="colori" id="bv-colori">${coloriHTML()}</div></div>`,
    () => `<div class="bv-compagno"><div class="bv-bit">${svgPet(1, 'felice', 150)}</div>
        <div><p class="secondario">Questo è il tuo compagno di studio. Nasce da un uovo e cresce con i tuoi XP: quiz, orale, esercizi e simulazioni lo fanno evolvere. Se smetti di studiare ha fame, e se salti un giorno si arrabbia.</p>
        <div class="imp-nome" style="margin-top:12px">Come lo chiami?</div><input class="campo" id="bv-pet" value="${esc(b.pet)}" placeholder="Bit" maxlength="16"></div></div>`,
    () => sn('musica_auto', ['Musica all\'avvio', 'Colonna sonora originale per studiare; poi puoi scegliere Spotify o YouTube.'])
      + sn('effetti', ['Effetti sonori', 'Un suono breve per XP, missioni, livelli e filmati.'])
      + sn('intro', ['Intro all\'avvio', 'L\'animazione d\'apertura del terminale.'])
      + sn('salvaschermo', ['Salvaschermo', 'Dopo 5 minuti senza toccare nulla.']),
    () => S.gpp
      ? `<div class="bv-esito ok">${ic('check')}<div><b>g++ trovato</b><div class="secondario"><code>${esc(S.gpp)}</code><br>Gli esercizi si compilano e si eseguono direttamente nell'app, come in laboratorio.</div></div></div>`
      : `<div class="bv-esito no">${ic('attenzione')}<div><b>g++ non trovato</b><div class="secondario">Quiz, orale e dispensa funzionano lo stesso; per eseguire gli esercizi serve il compilatore.
          Installa MSYS2 (msys2.org), poi nel terminale «MSYS2 UCRT64» scrivi <code>pacman -S mingw-w64-ucrt-x86_64-gcc</code> e aggiungi <code>C:\\msys64\\ucrt64\\bin</code> al Path. Le istruzioni complete sono nel capitolo «Prima di iniziare» della dispensa.</div>
          <div class="azioni"><button class="btn secondario piccolo" id="bv-gpp">${ic('ricomincia')}Verifica di nuovo</button></div></div></div>`,
  ];
  const ultimo = passo === PASSI_BENVENUTO.length - 1;
  apriFoglio(`
    <div class="foglio-testa"><div><div class="sopratitolo">Primo avvio · passo ${passo + 1} di ${PASSI_BENVENUTO.length}</div><h2>${passo ? PASSI_BENVENUTO[passo] : 'Benvenuto nell\'Allenatore'}</h2></div></div>
    <div class="bv-passi">${PASSI_BENVENUTO.map((t, k) => `<i class="${k < passo ? 'fatto' : k === passo ? 'qui' : ''}" title="${t}"></i>`).join('')}</div>
    <div class="impostazioni bv-corpo">${corpo[passo]()}</div>
    <div class="bv-errore" id="bv-errore" aria-live="polite"></div>
    <div class="azioni" style="justify-content:space-between">
      ${passo ? `<button class="btn secondario" id="bv-indietro">${ic('sinistra')}Indietro</button>` : '<span></span>'}
      <button class="btn primario" id="bv-avanti">${ultimo ? 'Iniziamo' : 'Avanti'} ${ic('destra')}</button></div>`, 'medio');
  $('#foglio').onclick = null;   // un clic fuori non deve chiudere la configurazione a metà
  // collegamenti del passo
  if ($('#bv-colori')) attivaColori('#bv-colori');
  $$('#foglio [data-sino]').forEach(seg => seg.onclick = ev => { const x = ev.target.closest('button'); if (!x) return;
    salvaImp({ [seg.dataset.sino]: x.dataset.v === 'true' }); $$('button', seg).forEach(y => y.classList.toggle('attivo', y === x)); });
  if ($('#imp-tema')) $('#imp-tema').onclick = ev => { const x = ev.target.closest('button'); if (!x) return; salvaImp({ tema: x.dataset.t });
    $$('#imp-tema button').forEach(y => y.classList.toggle('attivo', y === x)); applicaTema(); disegnaPetMini(); };
  if ($('#imp-variante')) $('#imp-variante').onclick = ev => { const x = ev.target.closest('button'); if (!x) return;
    salvaImp({ variante: x.dataset.v, ...(x.dataset.v ? { tema: 'hacker' } : {}) });
    $$('#imp-variante button').forEach(y => y.classList.toggle('attivo', y === x));
    $$('#imp-tema button').forEach(y => y.classList.toggle('attivo', y.dataset.t === S.imp.tema)); applicaTema(); disegnaPetMini(); };
  if ($('#bv-senza')) $('#bv-senza').onchange = ev => { b.senzaData = ev.target.checked; $('#bv-data').disabled = b.senzaData; };
  if ($('#bv-pet')) $('#bv-pet').oninput = ev => { b.pet = ev.target.value; };
  if ($('#bv-gpp')) $('#bv-gpp').onclick = async () => { const r = await api().verifica_gpp(); S.gpp = r.gpp; aggiornaDopoGpp(); benvenuto(passo); };
  const leggi = () => {   // salva i campi del passo corrente nello stato della procedura
    if ($('#bv-nome')) b.nome = $('#bv-nome').value.trim();
    if ($('#bv-corso')) b.corso = $('#bv-corso').value.trim();
    if ($('#bv-data')) b.data = $('#bv-data').value;
    if ($('#bv-prof')) b.prof = $('#bv-prof').value.trim();
    if ($('#bv-pet')) b.pet = $('#bv-pet').value.trim();
  };
  const errore = t => { $('#bv-errore').textContent = t; };
  $('#bv-indietro') && ($('#bv-indietro').onclick = () => { leggi(); benvenuto(passo - 1); });
  $('#bv-avanti').onclick = () => {
    leggi();
    if (passo === 0 && !b.nome) return errore('Scrivi il tuo nome per continuare.');
    if (passo === 1 && !b.senzaData && !/^\d{4}-\d{2}-\d{2}$/.test(b.data)) return errore('Scegli la data dell\'appello, oppure spunta «Non lo so ancora».');
    if (passo === 1 && !b.senzaData && new Date(b.data + 'T23:59:59') < new Date()) return errore('Questa data è già passata: scegli la data del prossimo appello.');
    if (!ultimo) return benvenuto(passo + 1);
    salvaImp({ nome: b.nome, corso: b.corso, data_esame: b.senzaData ? '' : b.data, professore: b.prof, nome_pet: b.pet, configurato: true });
    delete S._bv;
    chiudiFoglio(); disegnaMenu(); aggiornaMini(); disegnaPetMini(); vai(S.vista);
    if (S.imp.musica_auto !== false && S.lettore.sorgente === 'colonna') S.lettore.play();
    if (!S.imp.tour_visto && typeof avviaTour === 'function') setTimeout(avviaTour, 450);   // subito dopo, Bit fa fare il giro dell'app
  };
  setTimeout(() => $('#foglio input.campo:not([disabled])')?.focus(), 60);
}

function coloriHTML() {
  const att = (S.imp.accento || Gioco.COLORI[0][0]).toLowerCase();
  const preset = Gioco.COLORI.some(([c]) => c === att);
  return Gioco.COLORI.map(([c, n]) => `<button class="colore ${c === att ? 'attivo' : ''}" data-c="${c}" title="${n}" style="--c:${c}"></button>`).join('')
    + `<label class="colore libero ${preset ? '' : 'attivo'}" title="Scegli un colore" style="--c:${preset ? '#888' : att}"><input type="color" value="${preset ? '#33ff99' : att}"></label>`;
}
function attivaColori(sel) {
  const box = $(sel);
  const scegli = c => { salvaImp({ accento: c }); applicaTema(); box.innerHTML = coloriHTML(); collega(); };
  const collega = () => {
    $$('.colore[data-c]', box).forEach(b => b.onclick = () => scegli(b.dataset.c));
    const inp = $('input[type=color]', box);
    inp.oninput = ev => { Gioco.applicaAccento(ev.target.value, S.imp.tema === 'hacker'); };
    inp.onchange = ev => scegli(ev.target.value.toLowerCase());
  };
  collega();
}

async function accediSpotify() {
  avviso('Accedi nella finestra di Spotify, poi chiudila', 'ok');
  try { await api().accedi_spotify(); } catch (e) { avviso('Non riesco ad aprire la finestra di Spotify', 'errore'); }
}
/* chiamata da Python quando la finestra di accesso a Spotify si chiude */
window.dopoLoginSpotify = () => { S.lettore?.ricaricaSpotify(); avviso('Lettore Spotify aggiornato', 'ok'); };

/* =====================================================================
   FOGLI (finestre modali), CONFERME, IMPOSTAZIONI
   ===================================================================== */
/* ---------------- finestre: una alla volta. Aprirne una (o cambiare scheda) chiude le altre
   con un'animazione di 200 ms e un fruscio; il suono parte una volta sola anche se se ne chiudono tante. */
let _tSuonoFin = 0;
function suonoFinestra(tipo) {
  const ora = performance.now(); if (ora - _tSuonoFin < 120) return; _tSuonoFin = ora;
  S.lettore?.effetto(tipo);
}
function chiudiAnimato(el, poi) {
  if (!el || el.classList.contains('si-chiude')) return;
  el.classList.add('si-chiude'); suonoFinestra('chiudi');
  setTimeout(() => { el.remove(); poi?.(); }, 200);
}
function chiudiFinestre(tranne = null) {
  if (tranne !== 'foglio' && !$('#foglio').hidden) chiudiFoglio();
  if (tranne !== 'armadio') document.querySelector('.armadio-velo:not(.si-chiude) [data-arm="chiudi"]')?.click();
  if (tranne !== 'cmdk') document.querySelectorAll('.cmdk-velo').forEach(el => chiudiAnimato(el));
  if (tranne !== 'musica' && S.lettore?.dock?.classList.contains('aperto')) { S.lettore.chiudi(); _tSuonoFin = performance.now(); }
  if (tranne !== 'pomodoro') document.querySelector('.pomodoro.aperto [data-pom="riduci"]')?.click();
}
function apriFoglio(html, classe = '') {
  const f = $('#foglio');
  if (f.hidden) { chiudiFinestre('foglio'); suonoFinestra('apri'); }
  clearTimeout(S._tFoglio); f.classList.remove('si-chiude', 'chiude');
  f.innerHTML = `<div class="foglio ${classe}" role="dialog" aria-modal="true">${html}</div>`;
  f.hidden = false;
  f.onclick = ev => { if (ev.target === f) chiudiFoglio(); };
  evidenziaBlocchi(f);
}
function chiudiFoglio() {
  const f = $('#foglio');
  if (f.hidden || f.classList.contains('si-chiude')) return;
  f.classList.add('si-chiude'); suonoFinestra('chiudi');
  S._tFoglio = setTimeout(() => { f.hidden = true; f.classList.remove('si-chiude'); f.innerHTML = ''; S._risolvi?.(false); S._risolvi = null; }, 200);
}
function chiedi({ titolo, testo, ok = 'OK', annulla = 'Annulla', pericolo = false }) {
  return new Promise(risolvi => {
    S._risolvi?.(false);
    apriFoglio(`<div class="conferma"><h3>${esc(titolo)}</h3><p class="secondario">${esc(testo)}</p>
      <div class="azioni"><button class="btn secondario" data-r="0">${esc(annulla)}</button>
      <button class="btn ${pericolo ? 'pericolo' : 'primario'}" data-r="1">${esc(ok)}</button></div></div>`, 'piccolo');
    S._risolvi = risolvi;
    $$('#foglio [data-r]').forEach(b => b.onclick = () => { const v = b.dataset.r === '1'; S._risolvi = null; risolvi(v); chiudiFoglio(); });
    setTimeout(() => $('#foglio [data-r="1"]')?.focus(), 30);
  });
}

function apriImpostazioni() {
  const fonte = S.cat.fonte === 'dispensa'
    ? `Letti dalla dispensa:<br><code>${esc(S.cat.percorso)}</code>`
    : `Copia inclusa nell'app (aggiornata al ${esc((S.cat.generato || '').replace('T', ' alle '))}).`;
  apriFoglio(`
    <div class="foglio-testa"><div><h2>Impostazioni</h2></div>
      <button class="btn icona secondario" data-azione="chiudi-foglio" title="Chiudi">${ic('x')}</button></div>
    <div class="impostazioni">
      <div class="imp-gruppo">Profilo</div>
      <div class="imp-riga"><div><div class="imp-nome">Il tuo nome</div><div class="secondario">Per il saluto e per l'intro.</div></div>
        <input class="campo" data-imp="nome" value="${esc(S.imp.nome || '')}" placeholder="Facoltativo"></div>
      <div class="imp-riga"><div><div class="imp-nome">Data dell'appello</div><div class="secondario">Conto alla rovescia e piano di studio.</div></div>
        <input type="date" class="campo" id="imp-data" value="${esc(S.imp.data_esame || '')}"></div>
      <div class="imp-riga"><div><div class="imp-nome">Docente</div><div class="secondario">Compare sotto il logo e nella schermata Oggi.</div></div>
        <input class="campo" data-imp="professore" value="${esc(S.imp.professore || '')}" placeholder="Cognome del docente"></div>
      <div class="imp-riga"><div><div class="imp-nome">Corso</div><div class="secondario">Se il tuo corso ha un altro nome o un canale (es. A-L).</div></div>
        <input class="campo" data-imp="corso" value="${esc(S.imp.corso || '')}" placeholder="Programmazione 2"></div>

      <div class="imp-gruppo">Aspetto</div>
      <div class="imp-riga"><div><div class="imp-nome">Tema</div><div class="secondario">Terminale è lo stile dell'app e del telefono. Automatico segue il sistema.</div></div>
        <div class="segmentato" id="imp-tema">${[['hacker', 'Terminale'], ['auto', 'Automatico'], ['chiaro', 'Chiaro'], ['scuro', 'Scuro']].map(([k, t]) =>
          `<button data-t="${k}" class="${(S.imp.tema || 'auto') === k ? 'attivo' : ''}">${t}</button>`).join('')}</div></div>
      <div class="imp-riga"><div><div class="imp-nome">Colore</div><div class="secondario">Il colore del fosforo. L'ultimo cerchio apre la tavolozza.</div></div>
        <div class="colori" id="imp-colori">${coloriHTML()}</div></div>
      <div class="imp-riga"><div><div class="imp-nome">Stile del Terminale</div><div class="secondario">Varianti del tema Terminale con i loro colori e sfondi (il Colore qui sopra vale solo per Classico).</div></div>
        <div class="segmentato" id="imp-variante">${VARIANTI.map(([k, t]) =>
          `<button data-v="${k}" class="${(S.imp.variante || '') === k ? 'attivo' : ''}">${t}</button>`).join('')}</div></div>

      <div class="imp-gruppo">Filmati e animazioni</div>
      <div class="imp-riga colonna"><div class="imp-nome">Guarda i filmati</div><div class="secondario">Le scene che partono da sole durante lo studio, da rivedere quando vuoi (con dati di prova: i progressi non cambiano).</div>
        <div class="galleria-film">${FILMATI.map(([k, t]) => `<button class="btn secondario piccolo" data-azione="film" data-f="${k}">${ic('play')}${esc(t)}</button>`).join('')}</div></div>
      <div class="imp-riga"><div><div class="imp-nome">Nella puntata precedente</div><div class="secondario">Al primo avvio del giorno, il riassunto di quello che hai fatto l'ultima volta.</div></div>
        ${siNo('puntata')}</div>
      <div class="imp-riga"><div><div class="imp-nome">Salvaschermo</div><div class="secondario">Dopo 5 minuti senza toccare nulla: stelle, orologio e ${esc(nomePet())} che galleggia. Mai durante quiz d'esame e laboratorio.</div></div>
        ${siNo('salvaschermo')}</div>

      <div class="imp-gruppo">${esc(nomePet())} e obiettivi</div>
      <div class="imp-riga"><div><div class="imp-nome">Nome del compagno</div><div class="secondario">Il personaggio che cresce con i tuoi XP.</div></div>
        <input class="campo" data-imp="nome_pet" value="${esc(S.imp.nome_pet || '')}" placeholder="Bit"></div>
      <div class="imp-riga"><div><div class="imp-nome">${esc(nomePet())} in scena</div><div class="secondario">Sta sopra la domanda nei quiz, accanto all'output di g++ nel codice, a lato della carta all'orale, in basso a destra nella pagina Oggi. Reagisce e ti parla; un clic lo fa saltare.</div></div>
        <div class="azioni" style="margin:0"><button class="btn secondario piccolo" data-azione="armadio">Armadio</button>${siNo('compagno')}</div></div>
      <div class="imp-riga"><div><div class="imp-nome">Tour dell'app</div><div class="secondario">${esc(nomePet())} ti mostra le schede e come si usano, in un minuto. Esc lo salta.</div></div>
        <button class="btn secondario piccolo" data-azione="tour">${ic('play')}Rivedi il tour</button></div>
      <div class="imp-riga"><div><div class="imp-nome">Obiettivo giornaliero</div><div class="secondario">Gli XP che sfamano ${esc(nomePet())} ogni giorno.</div></div>
        <div class="segmentato" id="imp-obiettivo">${[150, 300, 500, 800].map(k =>
          `<button data-v="${k}" class="${(S.imp.obiettivo_xp || 300) === k ? 'attivo' : ''}">${k} XP</button>`).join('')}</div></div>

      <div class="imp-gruppo">Musica e suoni</div>
      <div class="imp-riga"><div><div class="imp-nome">Lettore musicale</div><div class="secondario">Colonna sonora originale, Spotify o YouTube. Muto: Ctrl+M.</div></div>
        <button class="btn secondario piccolo" data-azione="musica-apri">${ic('musica')}Apri il lettore</button></div>
      <div class="imp-riga"><div><div class="imp-nome">Musica all'avvio</div><div class="secondario">Fa partire la colonna sonora quando apri l'app.</div></div>
        ${siNo('musica_auto')}</div>
      <div class="imp-riga"><div><div class="imp-nome">Effetti sonori</div><div class="secondario">Un suono breve per XP, missioni e livelli.</div></div>
        ${siNo('effetti')}</div>
      <div class="imp-riga"><div><div class="imp-nome">Voce di ${esc(nomePet())}</div><div class="secondario">Il «bip bip» da videogioco a 8 bit mentre il testo del tour compare.</div></div>
        ${siNo('voce_bit')}</div>
      <div class="imp-riga"><div><div class="imp-nome">Intro all'avvio</div><div class="secondario">Animazione di accesso al terminale. Esc, Invio o un clic la saltano.</div></div>
        <div class="azioni" style="margin:0"><button class="btn secondario piccolo" data-azione="rivedi-intro">${ic('play')}Guarda</button>${siNo('intro')}</div></div>
      <div class="imp-riga"><div><div class="imp-nome">Musica dell'intro</div><div class="secondario">Sigla sintetizzata, circa 10 secondi.</div></div>
        ${siNo('musica')}</div>

      <div class="imp-gruppo">Sistema</div>
      <div class="imp-riga"><div><div class="imp-nome">Errori mentre scrivi</div><div class="secondario">Nell'editor g++ controlla il codice un secondo dopo che smetti di scrivere: onda rossa sotto l'errore e messaggio a fine riga.</div></div>
        ${siNo('controllo_vivo')}</div>
      <div class="imp-riga colonna"><div class="imp-nome">Contenuti</div><div class="secondario">${fonte}</div>
        <div class="azioni"><button class="btn secondario piccolo" data-azione="scegli-dispensa">${ic('cartella')}Scegli la cartella della dispensa…</button>
        <button class="btn secondario piccolo" data-azione="ricarica">${ic('ricomincia')}Ricarica i contenuti</button></div></div>
      <div class="imp-riga colonna"><div class="imp-nome">Compilatore</div>
        ${S.gpp ? `<div class="secondario">g++ trovato in <code>${esc(S.gpp)}</code>. Ogni programma ha al massimo ${S.tempoEsecuzione} s
          (${2 * S.tempoEsecuzione} s per laboratori e simulazione), 64 KB di output e 1 GB di memoria: poi viene fermato.</div>
          <div class="azioni"><button class="btn secondario piccolo" data-azione="verifica-gpp">${ic('ricomincia')}Cerca di nuovo</button>
          <button class="btn secondario piccolo" data-azione="scegli-gpp">${ic('cartella')}Indica g++…</button></div>` : bannerGpp()}</div>
      <div class="imp-riga colonna"><div class="imp-nome">Esercizi in VS Code</div><div id="imp-vscode"></div></div>
      <div class="imp-gruppo">Telefono</div>
      <div class="imp-riga colonna"><div class="imp-nome">Allenatore sul telefono (Android e iPhone)</div>
        ${linkTelefono() ? `<div class="iphone">
          <img src="qr-telefono.svg" alt="Codice QR della versione per telefono" class="qr" onerror="this.remove()">
          <div class="iphone-testo">
            <div class="secondario">Inquadra il codice con la fotocamera del telefono: quiz, orale e «Prevedi l'output» anche senza PC, pure offline.<br>
            <b>iPhone</b>: in Safari tocca Condividi → Aggiungi alla schermata Home.<br>
            <b>Android</b>: in Chrome tocca ⋮ → Installa app (o Aggiungi a schermata Home).</div>
            <button class="link" data-azione="apri-telefono">${esc(linkTelefono())}</button>
          </div>
        </div>` : '<div class="secondario">La versione per telefono non è ancora stata pubblicata per questa copia dell\'app.</div>'}
        <div class="secondario" style="margin-top:12px">Per scambiare i progressi: inquadra il QR con il telefono, oppure copia il codice e incollalo sul telefono (Bit → Impostazioni), oppure incolla qui il codice copiato dal telefono. Le due cronologie vengono unite: per ogni domanda vale il tentativo più recente. Il codice è compresso e ha un controllo di integrità in coda: se arriva tagliato (WhatsApp, Telegram) viene rifiutato senza toccare nulla.</div>
        <div class="azioni"><button class="btn primario piccolo" data-azione="qr-progressi">${ic('confronta')}Mostra il QR per il telefono</button>
        <button class="btn secondario piccolo" data-azione="copia-codice">Copia il codice</button></div>
        <div id="imp-qr"></div>
        <textarea class="campo area" id="imp-codice" placeholder="Incolla qui il codice copiato dal telefono (inizia con P2)" spellcheck="false"></textarea>
        <div class="azioni" style="margin-top:8px"><button class="btn secondario piccolo" data-azione="importa-codice">Unisci i progressi del telefono</button></div>
        <div class="secondario" style="margin-top:12px">File di backup: un .json con tutti i progressi, da tenere al sicuro o da aprire sul telefono (Bit → Impostazioni → Carica un backup).</div>
        <div class="azioni"><button class="btn secondario piccolo" data-azione="backup-salva">${ic('salva')}Salva un backup…</button>
        <button class="btn secondario piccolo" data-azione="backup-apri">${ic('cartella')}Apri un backup…</button></div></div>
      <div class="imp-riga colonna"><div class="imp-nome">I tuoi dati</div>
        <div class="secondario">Progressi e codice sono salvati in <code>${esc(S.cartellaDati)}</code>.</div>
        <div class="azioni"><button class="btn secondario piccolo" data-azione="apri-dati">${ic('cartella')}Apri la cartella</button>
        <button class="btn pericolo-testo piccolo" data-azione="azzera">Azzera i progressi</button></div></div>
      ${typeof creditiHTML === 'function' ? creditiHTML() : ''}
      <div class="imp-piede secondario">Allenatore Prog2 · versione ${esc(S.versione)} · ${S.cat.quiz.length} quiz, ${S.cat.orale.length} domande d'orale, ${S.cat.esercizi.length} esercizi
        <br>Un progetto di Giulio Casella
        ${window.CONFIG?.linkProgetto ? `<br><button class="link" data-azione="apri-progetto">Pagina del progetto e aggiornamenti</button>` : ''}</div>
    </div>`, 'medio');
  disegnaVscodeImp();
  attivaColori('#imp-colori');
  $$('#foglio [data-sino]').forEach(seg => seg.onclick = ev => {
    const b = ev.target.closest('button'); if (!b) return;
    salvaImp({ [seg.dataset.sino]: b.dataset.v === 'true' });
    $$('button', seg).forEach(x => x.classList.toggle('attivo', x === b));
    if (seg.dataset.sino === 'compagno') S.bit?.aggiorna();
  });
  $('#imp-obiettivo').onclick = ev => { const b = ev.target.closest('button'); if (!b) return; salvaImp({ obiettivo_xp: +b.dataset.v });
    $$('#imp-obiettivo button').forEach(x => x.classList.toggle('attivo', x === b)); S.gioco = statoGioco(); disegnaPetMini(); };
  $('#imp-variante').onclick = ev => { const b = ev.target.closest('button'); if (!b) return;
    salvaImp({ variante: b.dataset.v, ...(b.dataset.v && S.imp.tema !== 'hacker' ? { tema: 'hacker' } : {}) });   // le varianti sono del Terminale
    $$('#imp-variante button').forEach(x => x.classList.toggle('attivo', x === b));
    $$('#imp-tema button').forEach(x => x.classList.toggle('attivo', x.dataset.t === S.imp.tema)); applicaTema(); disegnaPetMini(); };
  $('#imp-tema').onclick = ev => { const b = ev.target.closest('button'); if (!b) return; salvaImp({ tema: b.dataset.t });
    $$('#imp-tema button').forEach(x => x.classList.toggle('attivo', x === b)); applicaTema(); };
  $('#imp-data').onchange = ev => { salvaImp({ data_esame: ev.target.value }); aggiornaMini(); if (S.vista === 'oggi') renderOggi(); };
  $$('#foglio [data-imp]').forEach(inp => inp.oninput = ev => {
    clearTimeout(S._tImp);
    S._tImp = setTimeout(() => { salvaImp({ [inp.dataset.imp]: ev.target.value.trim() }); disegnaMenu(); disegnaPetMini(); if (S.vista === 'oggi' || S.vista === 'bit') RENDER[S.vista](); }, 400);
  });
}
function siNo(chiave) {
  const v = S.imp[chiave] !== false;
  return `<div class="segmentato" data-sino="${chiave}">${[[true, 'Sì'], [false, 'No']].map(([k, t]) =>
    `<button data-v="${k}" class="${v === k ? 'attivo' : ''}">${t}</button>`).join('')}</div>`;
}

async function dopoRicarica(d) {
  if (!d) return;
  if (d.errore && !d.catalogo) return avviso(d.errore, 'errore');
  const id = S.c.id;
  $('.errore-avvio')?.remove();
  if (!caricaDati(d)) return;
  S.gioco = statoGioco(); disegnaPetMini();
  S.c = { ...S.c, costruito: false, id: null, editor: null };
  S.q.fase = 'scelta';
  chiudiFoglio();
  if ($('#app').hidden) { $('#app').hidden = false; applicaTema(); aggiornaMini(); }
  if (S.vista === 'codice' && id && S.esPer[id]) { renderCodice(); apriEsercizio(id); } else vai(S.vista || 'oggi');
  avviso('Contenuti aggiornati', 'ok');
}

/* =====================================================================
   AZIONI (clic) E TASTIERA
   ===================================================================== */
const AZIONI = {
  'vai': d => vai(d.vista),
  'impostazioni': () => apriImpostazioni(),
  'chiudi-foglio': () => chiudiFoglio(),
  'quiz-modo': d => { S.q.modo = d.modo; renderQuiz(); },
  'quiz-chip': d => { const m = +d.m; S.q.moduli.has(m) ? S.q.moduli.delete(m) : S.q.moduli.add(m); renderQuiz(); },
  'quiz-tutti': () => { S.q.moduli = new Set(S.moduli.filter(m => S.cat.quiz.some(q => q.modulo === m))); renderQuiz(); },
  'quiz-nessuno': () => { S.q.moduli = new Set(); renderQuiz(); },
  'quiz-num': d => { S.q.num = Math.max(5, Math.min(60, S.q.num + +d.d)); renderQuiz(); },
  'quiz-inizia': () => quizInizia(),
  'quiz-scegli': d => quizScegli(+d.k),
  'quiz-succ': () => quizSucc(),
  'quiz-prec': () => quizPrec(),
  'quiz-vai': d => { S.q.i = +d.k; renderQuiz(); },
  'quiz-consegna': () => quizConsegna(),
  'quiz-esci': async () => {
    if (S.q.finito) { S.q.fase = 'esito'; return renderQuiz(); }
    if (S.q.esame && !await chiedi({ titolo: 'Uscire dalla simulazione?', testo: 'Le risposte date finora andranno perse.', ok: 'Esci', annulla: 'Continua', pericolo: true })) return;
    clearInterval(S.q.timer); S.q.fase = 'scelta'; S.q.finito = true; renderQuiz();
  },
  'quiz-rivedi': d => { S.q.fase = 'sessione'; S.q.finito = true; S.q.i = +d.k; renderQuiz(); },
  'quiz-nuovo': () => { S.q.fase = 'scelta'; renderQuiz(); },
  'quiz-modulo': d => { S.q.moduli = new Set([+d.m]); S.q.modo = 'allenamento'; S.q.fase = 'scelta'; vai('quiz'); quizInizia(); },
  'quiz-piano': () => { const p = pianoDiOggi(); S.q.moduli = new Set(p.moduli); S.q.modo = 'allenamento'; S.q.fase = 'scelta'; vai('quiz'); quizInizia(); },
  'quiz-ripasso': () => { S.q.moduli = new Set(S.moduli); S.q.modo = 'ripasso'; S.q.num = Math.max(S.q.num, 10); S.q.fase = 'scelta'; vai('quiz'); quizInizia(); },
  'quiz-errori': () => { S.q.moduli = new Set(S.moduli); S.q.modo = 'errori'; S.q.num = Math.max(S.q.num, 10); S.q.fase = 'scelta'; vai('quiz'); quizInizia(); },
  'quiz-esame': () => { S.q.moduli = new Set(S.moduli); S.q.modo = 'esame'; S.q.fase = 'scelta'; vai('quiz'); quizInizia(); },
  'orale-modulo': d => { S.o.filtro = String(d.m); S.o.corrente = null; vai('orale'); },
  'orale-mostra': () => oraleMostra(),
  'orale-valuta': d => oraleValuta(+d.v),
  'orale-salta': () => oraleProssima(),
  'orale-timer': () => oraleTimer(),
  'codice-modulo': d => {
    const m = +d.m; S.c.aperti.add(m); vai('codice');
    const e = S.cat.esercizi.filter(x => x.modulo === m).sort((a, b) => ORDINE_TIPO[a.tipo] - ORDINE_TIPO[b.tipo] || (a.numero || 0) - (b.numero || 0))
      .find(x => !S.prog.esercizi[x.id]?.fatto && x.tipo !== 'pattern') || S.cat.esercizi.find(x => x.modulo === m);
    if (e) apriEsercizio(e.id);
  },
  'codice-apri': d => { if (S.vista !== 'codice') vai('codice'); apriEsercizio(d.id); },
  'es-gruppo': d => { const m = +d.m; S.c.aperti.has(m) ? S.c.aperti.delete(m) : S.c.aperti.add(m); disegnaLista(); },
  'es-filtro': (d, b) => { S.c.filtro = d.f; $$('#es-filtro button').forEach(x => x.classList.toggle('attivo', x === b)); disegnaLista(); },
  'esegui': () => esegui(),
  'armadio': () => { if (!$('#foglio').hidden) chiudiFoglio(); apriArmadio(); },
  'scheda': d => { S.c.scheda = d.s; disegnaConsole(); },
  'quiz-moduli': d => { S.q.moduli = new Set(String(d.ms || '').split(',').map(Number).filter(Boolean)); S.q.modo = 'allenamento'; S.q.fase = 'scelta'; vai('quiz'); quizInizia(); },
  'panico-spunta': d => spuntaPanico(d.k),
  'apri-repo': () => api().apri_link(linkRepo()),
  'vai-riga': d => S.c.editor?.vaiARiga(+d.r),
  'ed-stato': d => { if (d.r) S.c.editor?.vaiARiga(+d.r); },
  'traccia': () => { S.c.tracciaAperta = !S.c.tracciaAperta; $('#traccia').classList.toggle('aperta', S.c.tracciaAperta);
    $('.traccia-interruttore span').textContent = S.c.tracciaAperta ? 'Riduci' : 'Mostra tutta la traccia'; },
  'crono': () => crono(),
  'es-fatto': () => esFatto(),
  'ricomincia': () => ricomincia(),
  'soluzione': () => mostraSoluzione(),
  'scegli-dispensa': async () => { const d = await api().scegli_dispensa(); if (d?.errore && !d.catalogo) return avviso(d.errore, 'errore'); dopoRicarica(d); },
  'ricarica': async () => dopoRicarica(await api().ricarica()),
  'apri-dati': () => api().apri_cartella_dati(),
  'rivedi-intro': () => {
    chiudiFoglio();
    S.lettore.blocca();   // la musica dell'app si ferma e riprende solo a intro finita
    setTimeout(() => mostraIntro().then(e => setTimeout(() => S.lettore.sblocca(), e?.codaAudio || 0)), 250);
  },
  'tour': () => { chiudiFoglio(); setTimeout(avviaTour, 250); },
  'barra-riduci': () => cambiaPannello('barra_stretta'),
  'elenco-riduci': () => cambiaPannello('elenco_nascosto'),
  'vscode-apri': () => vscodeApri(),
  'vscode-importa': () => vscodeImporta(),
  'formatta': () => S.c.editor?.formatta(),
  'memoria': () => controllaMemoria(),
  'viz-apri': () => apriVisualizzatore(),
  'quiz-liv': d => { alternaLivello(S.q.livelli, +d.l); renderQuiz(); },
  'orale-liv': d => { alternaLivello(S.o.livelli, +d.l); S.o.corrente = null; oraleProssima(); },
  'es-liv': d => { alternaLivello(S.c.livelli, +d.l); disegnaLista(); },
  'quiz-debug': () => { S.q.fase = 'debug'; renderQuiz(); },
  'studio-parsons': () => { if (S.vista !== 'quiz') vai('quiz'); S.q.fase = 'parsons'; renderQuiz(); },
  'studio-cloze': () => { if (S.vista !== 'quiz') vai('quiz'); S.q.fase = 'cloze'; renderQuiz(); },
  'pomodoro': () => apriPomodoro(),
  'punti-deboli': () => apriPuntiDeboli(),
  'deboli-via': d => { chiudiFoglio(); S.q.num = Math.max(S.q.num, 15); AZIONI['quiz-moduli'](d); },
  'deboli-modulo': d => { chiudiFoglio(); AZIONI['quiz-modulo'](d); },
  'deboli-es': d => { chiudiFoglio(); if (S.vista !== 'codice') vai('codice'); apriEsercizio(d.id); },
  'debug-esci': () => { S.debug?.distruggi(); S.debug = null; S.studio?.distruggi?.(); S.studio = null; S.q.fase = 'scelta'; renderQuiz(); },
  'lab-n': d => { S.lab.n = +d.n; renderLaboratorio(); },
  'lab-minuti': d => { S.lab.minuti = +d.m; renderLaboratorio(); },
  'lab-inizia': () => labInizia(),
  'lab-scheda': d => labScheda(d.id),
  'lab-prova': () => labProva(),
  'lab-consegna': () => labConsegna(),
  'lab-esci': () => labEsci(),
  'lab-nuova': () => { S.lab = { fase: 'scelta', n: S.lab.n, minuti: S.lab.minuti }; renderLaboratorio(); },
  'lab-soluzione': d => labSoluzione(d.id),
  'appunti-apri': () => { S.pdf.appunti = !S.pdf.appunti; renderDispensa(); },
  'ripasso-stampa': () => stampaRipasso(),
  'pdf-pagina': d => mostraPagina(d.p),
  'pdf-apri-cap': d => { const i = +d.i; S.pdf.aperti.has(i) ? S.pdf.aperti.delete(i) : S.pdf.aperti.add(i); $('#pdf-voci').innerHTML = indicePdf(); },
  'pdf-esterno': () => api().apri_pdf_esterno(variantePdf(), S.pdf.pagina),
  'pdf-online': () => api().apri_link(window.CONFIG.linkPdf),
  'vscode-crea': async () => {
    const r = await api().crea_vscode(true);
    if (r?.errore) return avviso(r.errore, 'errore');
    avviso(`${r.nuovi} esercizi nuovi, ${r.esistenti} già presenti (non toccati)` + (r.senza_vscode ? ' · VS Code non trovato' : ''), r.senza_vscode ? 'errore' : 'ok');
    disegnaVscodeImp();
  },
  'vscode-scegli': async () => { if (await api().scegli_cartella_vscode()) disegnaVscodeImp(); },
  'apri-telefono': () => api().apri_link(linkTelefono()),
  'apri-progetto': () => api().apri_link(window.CONFIG?.linkProgetto || ''),
  'musica-apri': () => { chiudiFoglio(); S.lettore.apri(); },
  'film': d => { chiudiFoglio(); const f = FILMATI.find(x => x[0] === d.f); if (f) setTimeout(f[2], 250); },
  'rinomina-pet': () => {
    apriFoglio(`<div class="conferma"><h3>Come si chiama il tuo compagno?</h3>
      <input class="campo" id="nuovo-nome-pet" value="${esc(S.imp.nome_pet || '')}" placeholder="Bit" maxlength="16" style="width:100%;margin:12px 0">
      <div class="azioni"><button class="btn secondario" data-azione="chiudi-foglio">Annulla</button><button class="btn primario" id="ok-nome-pet">Salva</button></div></div>`, 'piccolo');
    const ok = () => { salvaImp({ nome_pet: $('#nuovo-nome-pet').value.trim() }); chiudiFoglio(); disegnaMenu(); disegnaPetMini(); renderBit(); };
    $('#ok-nome-pet').onclick = ok;
    $('#nuovo-nome-pet').onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); ok(); } };
    setTimeout(() => $('#nuovo-nome-pet')?.select(), 30);
  },
  'copia-codice': async () => {
    const ok = await api().copia_appunti(await codiceProgressi());
    avviso(ok ? 'Codice copiato: incollalo sul telefono' : 'Copia non riuscita', ok ? 'ok' : 'errore');
  },
  'importa-codice': async () => {
    let dati;
    try { dati = await leggiCodiceProgressi($('#imp-codice').value); }   // verificato PRIMA di toccare i progressi
    catch (e) { return avviso(e.message || 'Codice non valido', 'errore'); }
    $('#imp-codice').value = '';
    unisciDaFuori(dati, 'Progressi del telefono uniti');
  },
  'qr-progressi': async () => {
    const box = $('#imp-qr'); if (!box) return;
    const codice = await codiceProgressi(), link = Sincro.linkImporta(linkTelefono(), codice);
    const r = await api().qr_svg(link);
    if (!r || r.errore) {
      box.innerHTML = `<div class="banner">${ic('attenzione')}<span>I progressi sono troppi per un solo QR (${Math.round(link.length / 1024 * 10) / 10} KB). Usa «Copia il codice» o il file di backup.</span></div>`;
      return;
    }
    // almeno 3 px per modulo: più fitto, la fotocamera fatica a leggerlo dallo schermo
    const lato = Math.min(460, Math.max(220, (17 + 4 * r.versione + 6) * 3));
    box.innerHTML = `<div class="qr-progressi"><img alt="QR con i tuoi progressi" src="${esc(r.src)}" style="width:${lato}px">
      <div class="secondario">${linkTelefono()
        ? 'Inquadra con la fotocamera del telefono: si apre l\'Allenatore e ti chiede se unire i progressi.<br><b>iPhone con l\'app sulla schermata Home</b>: il QR si apre in Safari, che ha una memoria separata; lì tocca «Copia il codice» e incollalo nell\'app.'
        : 'Inquadra con un lettore di QR, copia il testo e incollalo nell\'Allenatore del telefono.'}
        <br>${Math.round(codice.length / 1024 * 10) / 10} KB · QR versione ${r.versione}</div></div>`;
  },
  'backup-salva': async () => {
    const r = await api().salva_backup(Sincro.backup(datiProgressi(), 'pc ' + S.versione), Sincro.nomeBackup());
    if (r?.errore) avviso(r.errore, 'errore'); else if (r) avviso('Backup salvato', 'ok');
  },
  'backup-apri': async () => {
    const f = await api().apri_backup(); if (!f) return;
    if (f.errore) return avviso(f.errore, 'errore');
    let dati;
    try { dati = pulisciDati(await Sincro.leggiBackup(f.testo)); } catch (e) { return avviso(e.message || 'Backup non valido', 'errore'); }
    unisciDaFuori(dati, 'Backup unito ai progressi');
  },
  'verifica-gpp': async () => {
    const r = await api().verifica_gpp();
    S.gpp = r.gpp;
    avviso(r.gpp ? 'Compilatore trovato: ' + (r.versione || r.gpp) : 'g++ non trovato: controlla l\'installazione', r.gpp ? 'ok' : 'errore');
    aggiornaDopoGpp();
  },
  'scegli-gpp': async () => {
    const r = await api().scegli_gpp(); if (!r) return;
    if (r.errore) return avviso(r.errore, 'errore');
    S.gpp = r.gpp; avviso('Compilatore impostato: ' + (r.versione || r.gpp), 'ok'); aggiornaDopoGpp();
  },
  'azzera': async () => {
    if (!await chiedi({ titolo: 'Azzerare tutti i progressi?', testo: 'Quiz, orale, esercizi e simulazioni ripartono da zero. Il tuo codice resta salvato.', ok: 'Azzera', annulla: 'Annulla', pericolo: true })) return;
    S.prog = await api().azzera_progressi(); S.gioco = statoGioco(); disegnaPetMini(); avviso('Progressi azzerati'); vai(S.vista);
  },
};

document.addEventListener('click', ev => {
  const t = ev.target.closest('[data-azione]');
  if (!t || t.disabled) return;
  const f = AZIONI[t.dataset.azione];
  if (f) { ev.preventDefault(); f(t.dataset, t, ev); }
});
document.addEventListener('change', ev => {
  const t = ev.target.closest('[data-cambia]');
  if (t?.dataset.cambia === 'orale-filtro') { S.o.filtro = t.value; S.o.corrente = null; renderOrale(); }
});

/* sul Mac ⌘ fa le veci di Ctrl: ⌘↵ esegue, ⌘1…5 cambia scheda, ⌘S salva, ...
   (l'evento viene ripetuto con ctrlKey; copia, incolla, annulla e chiudi restano quelli del sistema) */
const TASTI_DI_SISTEMA = new Set(['c', 'v', 'x', 'a', 'z', 'y', 'q', 'w', 'h', 'f']);
document.addEventListener('keydown', ev => {
  if (!S.mac || !ev.metaKey || ev.ctrlKey || !ev.isTrusted || TASTI_DI_SISTEMA.has(ev.key.toLowerCase())) return;
  if (['Meta', 'Shift', 'Alt'].includes(ev.key)) return;
  ev.preventDefault(); ev.stopImmediatePropagation();
  (ev.target || document).dispatchEvent(new KeyboardEvent('keydown', {
    key: ev.key, code: ev.code, shiftKey: ev.shiftKey, altKey: ev.altKey, ctrlKey: true, bubbles: true, cancelable: true }));
}, true);

document.addEventListener('keydown', ev => {
  if (ev.defaultPrevented) return;
  if (ev.key === 'Escape' && $('#musica-dock').classList.contains('aperto') && $('#foglio').hidden) { ev.preventDefault(); return S.lettore.chiudi(); }
  if (!$('#foglio').hidden) {
    if (ev.key === 'Escape') { ev.preventDefault(); chiudiFoglio(); }
    return;
  }
  const inCampo = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName);
  if (ev.ctrlKey && ev.key >= '1' && ev.key <= String(VISTE.length)) { ev.preventDefault(); return vai(VISTE[+ev.key - 1][0]); }
  if (ev.ctrlKey && !ev.shiftKey && ev.key.toLowerCase() === 'm') { ev.preventDefault(); S.lettore?.alternaMuto(); return avviso(S.lettore?.muto ? 'Audio disattivato' : 'Audio attivo'); }
  if (ev.ctrlKey && ev.key === ',') { ev.preventDefault(); return apriImpostazioni(); }
  if (ev.ctrlKey && !ev.shiftKey && ev.key.toLowerCase() === 'k') { ev.preventDefault(); return apriComandi(); }
  if (ev.ctrlKey && !ev.shiftKey && ev.key.toLowerCase() === 'b') { ev.preventDefault(); return cambiaPannello('barra_stretta'); }
  if (ev.ctrlKey && !ev.shiftKey && ev.key.toLowerCase() === 'e' && S.vista === 'codice') { ev.preventDefault(); return cambiaPannello('elenco_nascosto'); }
  if (S.vista === 'codice') {
    if ((ev.ctrlKey && ev.key === 'Enter') || ev.key === 'F5') { ev.preventDefault(); return esegui(); }
    if (ev.ctrlKey && ev.key.toLowerCase() === 's') { ev.preventDefault(); return salvaCodice(true); }
    if (ev.ctrlKey && ev.key.toLowerCase() === 'i') { ev.preventDefault(); return vscodeImporta(); }
    return;
  }
  if (inCampo) return;
  if (S.vista === 'quiz' && S.q.fase === 'sessione') {
    const k = { a: 0, b: 1, c: 2, d: 3, 1: 0, 2: 1, 3: 2, 4: 3 }[ev.key.toLowerCase()];
    if (k !== undefined) { ev.preventDefault(); return quizScegli(k); }
    if (ev.key === 'Enter' || ev.key === 'ArrowRight') { ev.preventDefault(); return quizSucc(); }
    if (ev.key === 'ArrowLeft') { ev.preventDefault(); return quizPrec(); }
  }
  if (S.vista === 'orale') {
    if (ev.key === ' ' && !S.o.mostrata) { ev.preventDefault(); return oraleMostra(); }
    if (S.o.mostrata && ['1', '2', '3'].includes(ev.key)) { ev.preventDefault(); return oraleValuta(+ev.key - 1); }
    if (ev.key === 'ArrowRight') { ev.preventDefault(); return oraleProssima(); }
  }
});
