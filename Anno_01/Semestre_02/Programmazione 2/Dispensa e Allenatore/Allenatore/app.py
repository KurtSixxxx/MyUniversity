#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Allenatore Prog2 - app desktop per allenarsi all'esame di Programmazione 2.

Interfaccia: HTML/CSS/JS (cartella web/) in una finestra pywebview
(WebView2 su Windows, WebKit sul Mac).
Logica: motore.py (lettura della dispensa, compilazione con g++, progressi).

Sviluppo:      .ambiente\\Scripts\\python app.py
Eseguibile:    crea_app.bat
"""
import atexit
import json
import os
import sys
import threading

import webview

import motore as M


class Api:
    """Metodi chiamabili dal JavaScript come window.pywebview.api.<nome>(...)."""

    def __init__(self):
        self._finestra = None
        self._blocco = threading.Lock()
        M.migra_vecchi_dati()
        self._imp = M.carica_impostazioni()
        M.pulisci_esecuzioni()              # eseguibili rimasti da un avvio precedente
        self._gpp = None
        self._cerca_gpp()
        self._catalogo = None
        self._errore = None
        self._carica()

    def _carica(self):
        try:
            self._catalogo = M.carica_catalogo(self._imp.get('dispensa', ''))
            self._errore = None
        except Exception as e:  # mostrato nell'interfaccia
            self._catalogo, self._errore = None, str(e)

    def _cerca_gpp(self):
        """g++ salvato nelle impostazioni (se funziona ancora) o il primo trovato; il percorso
        trovato si salva, così al prossimo avvio non si cerca di nuovo dappertutto."""
        self._gpp = M.trova_gpp(self._imp.get('gpp', ''))
        if (self._gpp or '') != self._imp.get('gpp', ''):
            self._imp['gpp'] = self._gpp or ''
            M.salva_impostazioni(self._imp)
        return self._gpp

    def chiusura(self):
        """Alla chiusura: si fermano i programmi ancora accesi e si cancellano gli eseguibili."""
        M.termina_tutti()
        M.pulisci_esecuzioni()

    # ---------------------------------------------------------------- avvio
    def avvio(self):
        if os.environ.get('ALLENATORE_COLLAUDO'):   # collaudo automatico: l'interfaccia è partita
            with open(os.path.join(M.DATI_UTENTE, 'collaudo.txt'), 'a', encoding='utf-8') as f:
                f.write('avvio %s\n' % M.APP_VERSIONE)
        return {'catalogo': self._catalogo, 'errore': self._errore,
                'progressi': M.carica_progressi(), 'impostazioni': self._imp,
                'gpp': self._gpp, 'versione': M.APP_VERSIONE, 'cartella_dati': M.DATI_UTENTE,
                'sistema': M.SISTEMA, 'tempo_esecuzione': M.TEMPO_ESECUZIONE}

    def ricarica(self):
        self._carica()
        return self.avvio()

    # ---------------------------------------------------------------- salvataggi
    def salva_progressi(self, progressi):
        with self._blocco:
            M.salva_progressi(progressi)
        return True

    def salva_impostazioni(self, impostazioni):
        with self._blocco:
            self._imp.update(impostazioni or {})
            M.salva_impostazioni(self._imp)
        return True

    def azzera_progressi(self):
        with self._blocco:
            M.salva_progressi({'quiz': {}, 'orale': {}, 'esercizi': {}, 'simulazioni': []})
        return M.carica_progressi()

    # ---------------------------------------------------------------- codice
    def leggi_codice(self, id_):
        return M.leggi_lavoro(id_)

    def salva_codice(self, id_, codice):
        M.salva_lavoro(id_, codice)
        return True

    def esegui(self, id_, codice, ingresso, tempo_max=None):
        if not self._gpp or not os.path.isfile(self._gpp):
            self._cerca_gpp()
        if not self._gpp:
            return {'compilato': False, 'senza_compilatore': True, 'diagnostica': [],
                    'messaggi': ('Non trovo il compilatore. Apri il Terminale, scrivi xcode-select --install '
                                 'e conferma; poi premi «Verifica di nuovo».') if M.MAC else
                                ('Non trovo il compilatore. Installa g++ (sudo apt install g++), poi premi '
                                 '«Verifica di nuovo».') if M.LINUX else
                                ('Non trovo il compilatore g++. Installa MSYS2/MinGW, poi premi «Verifica di nuovo» '
                                 '(lo cerco anche in C:\\msys64 e C:\\MinGW: non serve toccare il PATH).')}
        try:
            tempo = max(1, min(int(tempo_max or M.TEMPO_ESECUZIONE), 30))
            return M.esegui_codice(self._gpp, id_, codice, str(ingresso or ''), tempo)
        except Exception as e:
            return {'compilato': False, 'diagnostica': [], 'messaggi': 'Errore interno: %s' % e}

    def controlla_memoria(self, id_, codice, ingresso=''):
        """«Controlla memoria»: bilancio di new/delete, sforamenti, doppi delete (traccia_memoria.h)."""
        if not self._gpp or not os.path.isfile(self._gpp):
            self._cerca_gpp()
        if not self._gpp:
            return {'compilato': False, 'senza_compilatore': True, 'diagnostica': [], 'messaggi': ''}
        try:
            return M.controlla_memoria(self._gpp, id_, str(codice or ''), str(ingresso or ''))
        except Exception as e:
            return {'compilato': False, 'diagnostica': [], 'messaggi': 'Errore interno: %s' % e}

    def valuta_laboratorio(self, consegne):
        """Consegna della simulazione di laboratorio: test nascosti e voto in trentesimi."""
        if not self._gpp or not os.path.isfile(self._gpp):
            self._cerca_gpp()
        if not self._gpp:
            return {'errore': 'Compilatore non trovato.'}
        try:
            return M.valuta_laboratorio(self._gpp, list(consegne or [])[:3])
        except Exception as e:
            return {'errore': 'Errore interno: %s' % e}

    def controlla(self, id_, codice):
        """Errori mentre si scrive (g++ -fsyntax-only), senza compilare né eseguire."""
        if not self._gpp:
            return {'ok': False, 'diagnostica': [], 'senza_compilatore': True}
        try:
            return M.controlla_sintassi(self._gpp, id_, str(codice or ''))
        except Exception as e:
            return {'ok': False, 'diagnostica': [], 'errore': str(e)}

    def confronta(self, atteso, ottenuto):
        return M.confronta_output(atteso, ottenuto)

    # ---------------------------------------------------------------- compilatore
    def _stato_gpp(self):
        return {'gpp': self._gpp, 'versione': M.versione_gpp(self._gpp) if self._gpp else None}

    def verifica_gpp(self):
        """Pulsante «Verifica di nuovo»: si rifà la ricerca (dopo aver installato g++)."""
        self._imp['gpp'] = ''
        self._cerca_gpp()
        return self._stato_gpp()

    def scegli_gpp(self):
        """Il g++ indicato a mano (installazione in un posto insolito)."""
        if not self._finestra:
            return None
        scelta = self._finestra.create_file_dialog(webview.FileDialog.OPEN)
        if not scelta:
            return None
        percorso = scelta[0] if isinstance(scelta, (list, tuple)) else scelta
        if not M.versione_gpp(percorso):
            return {'errore': 'Questo file non risponde come un compilatore g++.'}
        self._imp['gpp'] = percorso
        M.salva_impostazioni(self._imp)
        self._gpp = percorso
        return self._stato_gpp()

    # ---------------------------------------------------------------- sistema
    def scegli_dispensa(self):
        scelta = self._finestra.create_file_dialog(webview.FileDialog.FOLDER) if self._finestra else None
        if not scelta:
            return None
        cartella = scelta[0] if isinstance(scelta, (list, tuple)) else scelta
        if not M.e_dispensa(cartella):
            return {'errore': 'In questa cartella non c\'è la dispensa (manca modulo01.tex o codice/).'}
        self._imp['dispensa'] = cartella
        M.salva_impostazioni(self._imp)
        return self.ricarica()

    def copia_appunti(self, testo):
        """Copia testo ASCII (il codice dei progressi) negli appunti (clip su Windows, pbcopy sul Mac,
        wl-copy/xclip/xsel su Linux)."""
        import subprocess
        comandi = ([['pbcopy']] if M.MAC else [['clip']] if os.name == 'nt' else
                   [['wl-copy'], ['xclip', '-selection', 'clipboard'], ['xsel', '--clipboard', '--input']])
        for cmd in comandi:
            try:
                subprocess.run(cmd, input=str(testo).encode('ascii', 'ignore'), check=True, timeout=10,
                               creationflags=0x08000000 if os.name == 'nt' else 0)
                return True
            except Exception:
                continue
        return False

    # ---------------------------------------------------------------- backup e QR
    def salva_backup(self, testo, nome='allenatore-prog2-backup.json'):
        """Salva il file di backup (JSON preparato dal JavaScript) dove sceglie lo studente."""
        if not self._finestra or not isinstance(testo, str) or len(testo) > 20 * 1024 * 1024:
            return {'errore': 'Backup non valido.'}
        scelta = self._finestra.create_file_dialog(webview.FileDialog.SAVE,
                                                   save_filename=os.path.basename(str(nome)),
                                                   file_types=('Backup JSON (*.json)',))
        if not scelta:
            return None
        percorso = scelta[0] if isinstance(scelta, (list, tuple)) else scelta
        if not percorso.lower().endswith('.json'):
            percorso += '.json'
        try:
            with open(percorso, 'w', encoding='utf-8', newline='\n') as f:
                f.write(testo)
        except OSError as e:
            return {'errore': 'Non riesco a scrivere il file: %s' % e}
        return {'percorso': percorso}

    def apri_backup(self):
        """Legge un file di backup scelto dallo studente; la verifica (checksum) la fa il JavaScript."""
        if not self._finestra:
            return None
        scelta = self._finestra.create_file_dialog(webview.FileDialog.OPEN,
                                                   file_types=('Backup (*.json;*.txt)', 'Tutti i file (*.*)'))
        if not scelta:
            return None
        percorso = scelta[0] if isinstance(scelta, (list, tuple)) else scelta
        try:
            if os.path.getsize(percorso) > 20 * 1024 * 1024:
                return {'errore': 'Il file è troppo grande per essere un backup dell\'Allenatore.'}
            with open(percorso, encoding='utf-8-sig', errors='replace') as f:
                return {'testo': f.read(), 'nome': os.path.basename(percorso)}
        except OSError as e:
            return {'errore': 'Non riesco a leggere il file: %s' % e}

    def qr_svg(self, testo):
        """Codice QR generato in locale (segno, nessun servizio esterno) come data URI SVG."""
        try:
            import segno
            q = segno.make(str(testo), error='l', micro=False)
            return {'src': q.svg_data_uri(scale=4, border=3, dark='#000000', light='#ffffff'),
                    'versione': q.version}
        except Exception as e:   # DataOverflowError: troppi dati per un solo QR
            return {'errore': str(e) or e.__class__.__name__}

    # ---------------------------------------------------------------- dispensa in PDF
    def pdf_dispensa(self, variante='light'):
        """Il PDF della dispensa in base64: il JavaScript ne fa un blob e lo mostra nel
        visualizzatore PDF integrato (WebView2/WebKit), con ricerca e segnalibri.
        Il server locale di pywebview serve solo la cartella web/, la dispensa sta fuori."""
        if not self._catalogo or self._catalogo.get('fonte') != 'dispensa':
            return {'errore': 'senza_dispensa'}
        f = M.file_pdf(variante) or M.file_pdf('light') or M.file_pdf('dark')
        if not f:
            return {'errore': 'senza_pdf'}
        if os.path.getsize(f) > 60 * 1024 * 1024:
            return {'errore': 'PDF troppo grande'}
        import base64
        with open(f, 'rb') as h:
            return {'dati': base64.b64encode(h.read()).decode('ascii'), 'nome': os.path.basename(f)}

    def apri_pdf_esterno(self, variante='light', pagina=1):
        """Apre il PDF nel lettore di sistema (Acrobat, Anteprima, il browser…)."""
        f = M.file_pdf(variante) or M.file_pdf('light') or M.file_pdf('dark')
        if not f:
            return False
        import subprocess
        if M.MAC:
            subprocess.Popen(['open', f])
        elif M.LINUX:
            subprocess.Popen(['xdg-open', f])
        else:
            os.startfile(f)
        return True

    def apri_link(self, url):
        import webbrowser
        if isinstance(url, str) and url.startswith('https://'):
            webbrowser.open(url)
        return True

    def accedi_spotify(self):
        """Finestra di accesso a Spotify. Condivide i cookie con l'app (stesso profilo
        WebView2), quindi dopo l'accesso il lettore incorporato suona i brani interi."""
        # Serve solo l'autorizzazione: appena Spotify lascia la pagina di accesso
        # (accesso fatto, o già fatto in passato) la finestra si chiude da sola,
        # invece di restare aperta sul lettore web.
        f = webview.create_window(
            'Accedi a Spotify', 'https://accounts.spotify.com/it/login?continue=https%3A%2F%2Fwww.spotify.com%2Fit%2Faccount%2Foverview%2F',
            width=480, height=720, background_color='#000000')

        def caricata():
            try:
                url = f.get_current_url() or ''
            except Exception:
                return
            from urllib.parse import urlparse
            host = (urlparse(url).hostname or '').lower()
            # accesso con Google/Apple/Facebook passa da altri siti: si chiude solo al ritorno su spotify.com
            if host in ('www.spotify.com', 'open.spotify.com', 'spotify.com'):
                try:
                    f.destroy()
                except Exception:
                    pass
        f.events.loaded += caricata

        def chiusa():
            try:
                self._finestra.evaluate_js('window.dopoLoginSpotify && window.dopoLoginSpotify()')
            except Exception:
                pass
        f.events.closed += chiusa
        return True

    # ---------------------------------------------------------------- YouTube in finestra
    #  I video che il proprietario non lascia incorporare (errore 150) su YouTube stesso
    #  si sentono: la playlist suona in una finestra di YouTube Music (il sito vero, con le
    #  sue regole e le sue pubblicità), che l'app comanda da fuori. Stesso profilo
    #  dell'app: consenso ai cookie e accesso a Google restano tra un avvio e l'altro.
    _YT_STATO = """(() => {
      const v = document.querySelector('video'), q = s => document.querySelector(s);
      const titolo = (q('ytmusic-player-bar .title') || {}).textContent || '';
      const autore = ((q('ytmusic-player-bar .byline') || {}).textContent || '').split('\\u2022')[0];
      return { video: !!v, pausa: v ? v.paused : true, titolo: titolo.trim(), autore: autore.trim(),
        consenso: location.hostname.indexOf('consent.') === 0,
        pubblicita: !!q('.ad-showing, ytmusic-player-bar[player-ui-state*="AD"]') };
    })()"""
    _YT_COMANDI = {
        # sull'elemento audio/video direttamente: il pulsante di YouTube Music non sempre risponde ai clic simulati
        'play': "(() => { const v = document.querySelector('video'); if (v && v.paused) v.play(); })()",
        'pausa': "(() => { const v = document.querySelector('video'); if (v && !v.paused) v.pause(); })()",
        'succ': "(() => { const b = document.querySelector('ytmusic-player-bar .next-button'); b && b.click(); })()",
        'prec': "(() => { const b = document.querySelector('ytmusic-player-bar .previous-button'); b && b.click(); })()",
        'muto': "(() => { const v = document.querySelector('video'); if (v) v.muted = true; })()",
        'audio': "(() => { const v = document.querySelector('video'); if (v) v.muted = false; })()",
    }

    def youtube_apri(self, url):
        from urllib.parse import urlparse
        u = urlparse(url if isinstance(url, str) else '')
        if u.scheme != 'https' or u.hostname != 'music.youtube.com':
            return False
        f = getattr(self, '_yt', None)
        if f:
            try:
                f.load_url(url); f.restore(); f.show()
                return True
            except Exception:
                self._yt = None
        f = webview.create_window('YouTube Music · Allenatore Prog2', url, width=460, height=720,
                                  min_size=(360, 420), background_color='#000000')
        self._yt, self._yt_ridotta = f, False

        def chiusa():
            if getattr(self, '_yt', None) is f:
                self._yt = None
        f.events.closed += chiusa
        return True

    def youtube_stato(self):
        f = getattr(self, '_yt', None)
        if not f:
            return {'aperta': False}
        try:
            s = f.evaluate_js(self._YT_STATO) or {}
        except Exception:
            return {'aperta': True, 'pausa': True}
        s['aperta'] = True
        # quando la musica parte la prima volta la finestra si riduce a icona da sola
        if s.get('video') and not s.get('pausa') and not s.get('pubblicita') and not self._yt_ridotta:
            self._yt_ridotta = True
            try:
                f.minimize()
            except Exception:
                pass
        return s

    def youtube_comando(self, comando):
        f = getattr(self, '_yt', None)
        if not f or comando not in self._YT_COMANDI:
            return self.youtube_stato()
        try:
            f.evaluate_js(self._YT_COMANDI[comando])
        except Exception:
            pass
        return self.youtube_stato()

    def youtube_mostra(self):
        f = getattr(self, '_yt', None)
        if f:
            try:
                f.restore(); f.show()
            except Exception:
                pass
        return bool(f)

    # ---------------------------------------------------------------- VS Code
    def _cartella_vscode(self):
        return self._imp.get('cartella_vscode') or M.cartella_vscode_predefinita(self._catalogo or {})

    def stato_vscode(self):
        c = self._cartella_vscode()
        return {'cartella': c, 'esiste': os.path.isfile(os.path.join(c, '.vscode', 'tasks.json')),
                'vscode': bool(M.trova_vscode())}

    def crea_vscode(self, apri=False):
        if not self._catalogo:
            return {'errore': 'Contenuti non caricati.'}
        try:
            r = M.crea_cartella_vscode(self._catalogo, self._cartella_vscode(), self._gpp)
        except OSError as e:
            return {'errore': 'Non riesco a scrivere la cartella: %s' % e}
        if apri and not M.apri_in_vscode(r['cartella']):
            r['senza_vscode'] = True
        return r

    def scegli_cartella_vscode(self):
        scelta = self._finestra.create_file_dialog(webview.FileDialog.FOLDER) if self._finestra else None
        if not scelta:
            return None
        cartella = scelta[0] if isinstance(scelta, (list, tuple)) else scelta
        if os.listdir(cartella) and not os.path.isfile(os.path.join(cartella, '.vscode', 'tasks.json')):
            cartella = os.path.join(cartella, 'Esercizi VS Code')   # non sporcare una cartella piena
        self._imp['cartella_vscode'] = cartella
        M.salva_impostazioni(self._imp)
        return self.stato_vscode()

    def apri_vscode(self, id_):
        """Apre l'esercizio in VS Code (crea la cartella o il file se mancano)."""
        c = self._cartella_vscode()
        f = M.trova_file_vscode(c, id_)
        if not f:
            r = self.crea_vscode()
            if r.get('errore'):
                return r
            f = M.trova_file_vscode(c, id_)
        if not M.apri_in_vscode(c, f):
            return {'errore': 'Non trovo VS Code. Il file è qui: %s' % (f or c)}
        return {'file': f}

    def importa_vscode(self, id_):
        f = M.trova_file_vscode(self._cartella_vscode(), id_)
        if not f:
            return {'errore': 'Questo esercizio non c\'è ancora nella cartella di VS Code.'}
        with open(f, encoding='utf-8', errors='replace') as h:
            codice = h.read().replace('\r\n', '\n')
        return {'file': f, 'codice': M.togli_consegna(codice)}

    def apri_cartella_dati(self):
        os.makedirs(M.DATI_UTENTE, exist_ok=True)
        if M.MAC or M.LINUX:
            import subprocess
            subprocess.Popen(['open' if M.MAC else 'xdg-open', M.DATI_UTENTE])
        else:
            os.startfile(M.DATI_UTENTE)
        return True

    def barra_titolo(self, scuro, colore):
        """Colora la barra del titolo di Windows 11 come lo sfondo dell'app."""
        if os.name != 'nt' or not self._finestra:
            return False
        try:
            import ctypes
            from ctypes import wintypes
            hwnd = ctypes.windll.user32.FindWindowW(None, self._finestra.title)
            if not hwnd:
                return False
            dwm = ctypes.windll.dwmapi.DwmSetWindowAttribute
            valore = ctypes.c_int(1 if scuro else 0)
            dwm(wintypes.HWND(hwnd), 20, ctypes.byref(valore), 4)            # modalità scura
            c = colore.lstrip('#')
            rgb = int(c[4:6] + c[2:4] + c[0:2], 16)                         # COLORREF = 0x00BBGGRR
            dwm(wintypes.HWND(hwnd), 35, ctypes.byref(ctypes.c_int(rgb)), 4)  # colore della barra
            testo = 0xF5F5F5 if scuro else 0x1F1D1D
            dwm(wintypes.HWND(hwnd), 36, ctypes.byref(ctypes.c_int(testo)), 4)
            return True
        except Exception:
            return False


def avvia(dopo_avvio=None):
    api = Api()
    tema = api._imp.get('tema', 'auto') if api._imp.get('tema_terminale_proposto') else 'hacker'
    scuro = tema in ('scuro', 'hacker') or (tema == 'auto' and sistema_scuro())
    # il tema salvato, letto da index.html prima del primo disegno (niente lampo di colore)
    # (non nell'app per Mac: il pacchetto .app firmato non va modificato)
    try:
        if M.MAC and M.CONGELATO:
            raise OSError
        with open(os.path.join(M.RISORSE, 'web', 'tema-iniziale.js'), 'w', encoding='utf-8') as f:
            # json, non repr: una stringa Python non è sempre JavaScript valido
            f.write('window.TEMA_INIZIALE = %s;\n' % json.dumps(str(tema)))
    except OSError:
        pass
    # musica dell'intro senza dover prima premere un tasto
    os.environ['WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS'] = (
        # (niente --allow-file-access-from-files: l'interfaccia è servita da http://127.0.0.1,
        #  e quel permesso farebbe leggere a una pagina file:// qualunque altro file del disco)
        '--disable-features=ElasticOverscroll --autoplay-policy=no-user-gesture-required')
    larg, alt, x, y, ingrandita = 1440, 900, None, None, False
    if os.name == 'nt':
        try:
            import ctypes
            from ctypes import wintypes
            # area di lavoro (senza barra delle applicazioni) in pixel logici:
            # il processo qui non ha ancora dichiarato la consapevolezza DPI
            # (lo fa pywebview all'avvio), quindi Windows restituisce misure logiche
            area = wintypes.RECT()
            ctypes.windll.user32.SystemParametersInfoW(0x0030, 0, ctypes.byref(area), 0)
            lw, lh = area.right - area.left, area.bottom - area.top
            # schermo da portatile: si apre a tutto schermo, come le app di sistema
            ingrandita = lw < larg + 80 or lh < alt + 80
            larg, alt = min(larg, lw - 40), min(alt, lh - 40)
            x, y = area.left + (lw - larg) // 2, area.top + (lh - alt) // 2
        except Exception:
            pass
    elif M.MAC:
        try:
            from AppKit import NSScreen   # arriva con pywebview (pyobjc)
            area = NSScreen.mainScreen().visibleFrame()
            lw, lh = int(area.size.width), int(area.size.height)
            larg, alt = min(larg, lw - 40), min(alt, lh - 40)
        except Exception:
            larg, alt = 1280, 800
    finestra = webview.create_window(
        M.APP_NOME, url=os.path.join(M.RISORSE, 'web', 'index.html'), js_api=api,
        width=larg, height=alt, x=x, y=y, maximized=ingrandita,
        min_size=(min(1100, larg), min(660, alt)),
        background_color='#000000' if scuro else '#F5F5F7', text_select=True)
    api._finestra = finestra
    # chiusura (anche con la X o se l'app va in errore): niente programmi orfani né .exe rimasti
    finestra.events.closed += api.chiusura
    atexit.register(api.chiusura)
    icona = os.path.join(M.RISORSE, 'icona.ico')
    if not os.path.isfile(icona):
        icona = os.path.join(M.QUI, 'risorse', 'icona.ico')
    opzioni = {'icon': icona} if os.path.isfile(icona) else {}
    # server locale (http://127.0.0.1): YouTube non suona da file://
    # profilo persistente: l'accesso a Spotify resta valido tra un avvio e l'altro
    opzioni.update(http_server=True, private_mode=False, storage_path=os.path.join(M.DATI_UTENTE, 'webview'))
    if dopo_avvio:
        webview.start(dopo_avvio, finestra, **opzioni)
    else:
        webview.start(**opzioni)


def sistema_scuro():
    """True se il sistema (Windows o macOS) usa il tema scuro per le app."""
    if M.MAC:
        try:
            import subprocess
            r = subprocess.run(['defaults', 'read', '-g', 'AppleInterfaceStyle'], capture_output=True, text=True, timeout=5)
            return r.stdout.strip().lower() == 'dark'
        except Exception:
            return False
    try:
        import winreg
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER,
                            r'Software\Microsoft\Windows\CurrentVersion\Themes\Personalize') as k:
            return winreg.QueryValueEx(k, 'AppsUseLightTheme')[0] == 0
    except Exception:
        return False


if __name__ == '__main__':
    avvia()
