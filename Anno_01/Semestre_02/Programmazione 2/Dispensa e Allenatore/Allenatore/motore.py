#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Motore dell'Allenatore Prog2: lettura della dispensa, compilazione, progressi.

Legge i contenuti direttamente dai sorgenti LaTeX della dispensa:
  - quiz a crocette con risposte commentate (moduli + simulazione d'esame)
  - domande d'orale con risposta modello
  - esercizi al PC, laboratori a step, pattern e laboratorio della simulazione,
    con compilazione g++, esecuzione e confronto con l'output atteso.
Se la dispensa non si trova, usa la copia dei contenuti inclusa nell'app (contenuti.json).

Verifica senza interfaccia:  python motore.py --test
Copia dei contenuti per l'eseguibile:  python motore.py --copia contenuti.json
"""
import datetime
import difflib
import glob
import html
import io
import json
import os
import random
import re
import shutil
import subprocess
import sys
import tempfile
import threading
import time

APP_NOME = 'Allenatore Prog2'
APP_VERSIONE = '3.8'
CONGELATO = getattr(sys, 'frozen', False)
# Tutti i percorsi partono dal file del programma, MAI dalla cartella corrente (cwd):
# l'app può essere avviata da un collegamento, da un terminale qualsiasi o dal Finder.
QUI = os.path.dirname(os.path.abspath(__file__))
RISORSE = getattr(sys, '_MEIPASS', QUI)                       # file inclusi nell'app
CARTELLA_EXE = os.path.dirname(os.path.abspath(sys.executable)) if CONGELATO else QUI
MAC = sys.platform == 'darwin'
LINUX = sys.platform.startswith('linux')
SISTEMA = 'mac' if MAC else 'linux' if LINUX else 'windows'


def _cartella_dati():
    """Dati dello studente: %APPDATA% su Windows, ~/Library/Application Support sul Mac,
    $XDG_DATA_HOME (~/.local/share) su Linux."""
    if os.environ.get('ALLENATORE_DATI'):
        return os.environ['ALLENATORE_DATI']
    casa = os.path.expanduser('~')
    if MAC:
        return os.path.join(casa, 'Library', 'Application Support', APP_NOME)
    if LINUX:
        vecchia = os.path.join(casa, APP_NOME)   # posto usato dalle versioni ≤ 3.5: si continua a usarlo
        if os.path.isdir(vecchia):
            return vecchia
        return os.path.join(os.environ.get('XDG_DATA_HOME') or os.path.join(casa, '.local', 'share'), APP_NOME)
    return os.path.join(os.environ.get('APPDATA') or casa, APP_NOME)


def _cartella_cache():
    """File usa e getta (eseguibili compilati): cache locale, mai nella cartella che si
    sincronizza (su Windows Roaming non va bene per gli .exe temporanei)."""
    if os.environ.get('ALLENATORE_DATI'):
        return os.path.join(os.environ['ALLENATORE_DATI'], 'cache')
    casa = os.path.expanduser('~')
    if MAC:
        base = os.path.join(casa, 'Library', 'Caches')
    elif LINUX:
        base = os.environ.get('XDG_CACHE_HOME') or os.path.join(casa, '.cache')
    else:
        base = os.environ.get('LOCALAPPDATA') or tempfile.gettempdir()
    return os.path.join(base, APP_NOME)


DATI_UTENTE = _cartella_dati()
CACHE = _cartella_cache()
ESECUZIONI = os.path.join(CACHE, 'esecuzioni')   # una sottocartella per ogni compilazione, poi cancellata
DISPENSA = os.path.normpath(os.path.join(QUI, '..', 'Dispensa'))
LAVORI = os.path.join(DATI_UTENTE, 'lavori')
FILE_PROGRESSI = os.path.join(DATI_UTENTE, 'progressi.json')
FILE_IMPOSTAZIONI = os.path.join(DATI_UTENTE, 'impostazioni.json')
DATA_ESAME_PREDEFINITA = ''   # ognuno imposta il suo appello al primo avvio

# =====================================================================
#  1. CONVERSIONE LaTeX -> testo con marcatori di stile
# =====================================================================
B_S, B_E = '\x01', '\x02'      # grassetto
C_S, C_E = '\x03', '\x04'      # codice in linea
K_S, K_E = '\x05', '\x06'      # blocco di codice
I_S, I_E = '\x0e', '\x0f'      # corsivo
APERTURE = {B_S: 'b', C_S: 'code', K_S: 'blocco', I_S: 'i'}
CHIUSURE = {B_E, C_E, K_E, I_E}
NL, PAR, RIENTRO = '\x15', '\x16', '\x18'
GRAFFA_A, GRAFFA_C, DOLLARO, BACKSLASH = '\x12', '\x13', '\x14', '\x17'

SIMBOLI = {
    'ldots': '…', 'dots': '…', 'textquotedbl': '"', 'quad': '  ', 'qquad': '    ',
    'S': '§', 'euro': '€', 'times': '×', 'textasciitilde': '~', 'checkmark': '✓',
    'textasciicircum': '^', 'textless': '<', 'textgreater': '>', 'textbar': '|',
    'square': '☐', 'LaTeX': 'LaTeX', 'TeX': 'TeX', 'newline': NL, 'linebreak': NL,
    'par': PAR, 'Rightarrow': '⇒', 'rightarrow': '→', 'to': '→', 'leftarrow': '←',
}
MATE = {
    'log': 'log', 'Theta': 'Θ', 'Omega': 'Ω', 'theta': 'θ', 'omega': 'ω', 'leq': '≤',
    'le': '≤', 'geq': '≥', 'ge': '≥', 'cdot': '·', 'times': '×', 'to': '→',
    'rightarrow': '→', 'Rightarrow': '⇒', 'leftarrow': '←', 'infty': '∞', 'ldots': '…',
    'dots': '…', 'cdots': '…', 'neq': '≠', 'ne': '≠', 'approx': '≈', 'lfloor': '⌊',
    'rfloor': '⌋', 'lceil': '⌈', 'rceil': '⌉', 'alpha': 'α', 'beta': 'β', 'gamma': 'γ',
    'delta': 'δ', 'Delta': 'Δ', 'sum': 'Σ', 'pi': 'π', 'in': '∈', 'pm': '±', 'max': 'max',
    'min': 'min', 'ln': 'ln', 'lg': 'lg', 'square': '☐', 'mid': '|', 'quad': '  ',
    'emptyset': '∅', 'equiv': '≡', 'll': '≪', 'gg': '≫', 'sim': '~', 'subseteq': '⊆',
}
APICE = dict(zip('0123456789n+-()ik', '⁰¹²³⁴⁵⁶⁷⁸⁹ⁿ⁺⁻⁽⁾ⁱᵏ'))
PEDICE = dict(zip('0123456789+-()', '₀₁₂₃₄₅₆₇₈₉₊₋₍₎'))
CMD_STILE = {'textbf': (B_S, B_E), 'emph': (I_S, I_E), 'textit': (I_S, I_E),
             'texttt': (C_S, C_E), 'underline': (B_S, B_E), 'textsl': (I_S, I_E)}
CMD_VIA = {'label', 'ref', 'pageref', 'hspace', 'vspace', 'setcounter', 'index',
           'codice', 'uscita', 'ingresso', 'includegraphics', 'addtocounter', 'phantom',
           'cite', 'lstinputlisting', 'input', 'livello', 'hypersetup', 'color',
           'definecolor', 'pagecolor', 'hyperref'}


def _trasforma(testo, tabella, prefisso):
    if testo and all(c in tabella for c in testo):
        return ''.join(tabella[c] for c in testo)
    return prefisso + (testo if len(testo) == 1 else '(' + testo + ')')


def _mate(m):
    t = m.group(1)
    t = re.sub(r'\\frac\{([^{}]*)\}\{([^{}]*)\}', r'\1/\2', t)
    t = re.sub(r'\\sqrt\{([^{}]*)\}', r'√\1', t)
    t = re.sub(r'\\([a-zA-Z]+)', lambda x: MATE.get(x.group(1), ''), t)
    t = re.sub(r'\\[,;!: ]', ' ', t)
    t = re.sub(r'\^\{([^{}]*)\}', lambda x: _trasforma(x.group(1), APICE, '^'), t)
    t = re.sub(r'\^(\w)', lambda x: _trasforma(x.group(1), APICE, '^'), t)
    t = re.sub(r'_\{([^{}]*)\}', lambda x: _trasforma(x.group(1), PEDICE, '_'), t)
    t = re.sub(r'_(\w)', lambda x: _trasforma(x.group(1), PEDICE, '_'), t)
    t = t.replace('{', '').replace('}', '')
    return t


_RE_LISTA = re.compile(
    r'\\begin\{(itemize|enumerate|description)\}(\[[^\]]*\])?'
    r'((?:(?!\\begin\{(?:itemize|enumerate|description)\}).)*?)\\end\{\1\}', re.S)


def _lista(m):
    tipo, opz, corpo = m.group(1), m.group(2) or '', m.group(3)
    pezzi = re.split(r'\\item\b', corpo)[1:]
    righe = []
    for n, p in enumerate(pezzi, 1):
        etichetta = None
        mm = re.match(r'\s*\[([^\]]*)\]', p)
        if mm:
            etichetta, p = mm.group(1), p[mm.end():]
        if etichetta is None:
            if tipo == 'enumerate':
                if 'Alph' in opz:
                    etichetta = chr(64 + n) + '.'
                elif 'alph' in opz:
                    etichetta = chr(96 + n) + ')'
                else:
                    etichetta = '%d.' % n
            else:
                etichetta = '•'
        righe.append(etichetta + ' ' + p.strip().replace(NL, NL + RIENTRO))
    return NL + NL.join(righe) + NL


_RE_CMD = re.compile(r'\\([a-zA-Z]+)\*?(?:\[[^\[\]{}]*\])?\{([^{}]*)\}')


def _cmd(m):
    nome, arg = m.group(1), m.group(2)
    if nome == 'q':
        return '“' + arg + '”'
    if nome in CMD_VIA or nome in ('begin', 'end'):
        return ''
    a, b = CMD_STILE.get(nome, ('', ''))
    return a + arg + b


def latex_a_testo(s):
    """Converte un frammento LaTeX della dispensa in testo leggibile con marcatori."""
    if not s:
        return ''
    salvati = []

    def salva(contenuto, blocco):
        salvati.append((contenuto, blocco))
        return '\x10%d\x11' % (len(salvati) - 1)

    # 1. parti letterali: codice, disegni
    s = re.sub(r'\\begin\{lstlisting\}(\[[^\]]*\])?\n?(.*?)\\end\{lstlisting\}',
               lambda m: salva(m.group(2).rstrip(), True), s, flags=re.S)
    s = re.sub(r'\\begin\{tikzpicture\}.*?\\end\{tikzpicture\}',
               lambda m: I_S + '[figura: vedi la dispensa]' + I_E, s, flags=re.S)
    s = re.sub(r'\\(?:cc|lstinline|verb)(?:\[[^\]]*\])?([^a-zA-Z\s{])(.*?)\1',
               lambda m: salva(m.group(2), False), s, flags=re.S)
    s = re.sub(r'\\nl(?![a-zA-Z])', lambda m: salva('\\n', False), s)
    # 2. commenti e caratteri protetti
    s = re.sub(r'(?<!\\)%[^\n]*', '', s)
    s = s.replace('\\textbackslash{}', BACKSLASH).replace('\\textbackslash', BACKSLASH)
    s = (s.replace('\\{', GRAFFA_A).replace('\\}', GRAFFA_C).replace('\\$', DOLLARO)
          .replace('\\%', '%').replace('\\&', '\x19').replace('\\_', '_')
          .replace('\\#', '#'))
    s = re.sub(r'\\\\(\[[^\]]*\])?', NL, s)
    # 3. matematica, tabelle, liste
    s = re.sub(r'\$([^$]*)\$', _mate, s)
    s = re.sub(r'\\begin\{tabular\*?\}(\{[^{}]*\})?\{(?:[^{}]|\{[^{}]*\})*\}', NL, s)
    s = s.replace('&', ' | ')
    while True:
        s2 = _RE_LISTA.sub(_lista, s)
        if s2 == s:
            break
        s = s2
    # 4. tipografia
    s = s.replace('``', '“').replace("''", '”').replace('---', '—').replace('--', '–')
    s = s.replace('~', '\u00a0')
    # 5. comandi con argomento (dall'interno verso l'esterno), poi senza argomento
    while True:
        s2 = _RE_CMD.sub(_cmd, s)
        if s2 == s:
            break
        s = s2
    s = re.sub(r'\\([a-zA-Z]+)\*?', lambda m: SIMBOLI.get(m.group(1), ''), s)
    s = re.sub(r'\\[,;:! ]', ' ', s)
    s = re.sub(r'\\(.)', r'\1', s)
    s = s.replace('{', '').replace('}', '')
    # 6. spazi: a capo singolo = spazio, riga vuota = paragrafo
    s = re.sub(r'\n[ \t]*\n\s*', PAR, s)
    s = s.replace('\n', ' ')
    s = re.sub(r'[ \t]+', ' ', s)
    s = s.replace(PAR, '\n\n').replace(NL, '\n')
    s = re.sub(r' *\n *', '\n', s)
    s = re.sub(r'\n{3,}', '\n\n', s)
    s = s.replace(RIENTRO, '    ')
    s = (s.replace(GRAFFA_A, '{').replace(GRAFFA_C, '}').replace(DOLLARO, '$')
          .replace(BACKSLASH, '\\').replace('\x19', '&'))

    def ripristina(m):
        contenuto, blocco = salvati[int(m.group(1))]
        if blocco:
            righe = contenuto.split('\n')
            rientri = [len(r) - len(r.lstrip()) for r in righe if r.strip()]
            togli = min(rientri) if rientri else 0
            contenuto = '\n'.join(r[togli:] for r in righe)
            return '\n' + K_S + contenuto + K_E + '\n'
        return C_S + contenuto + C_E

    s = re.sub(r'\x10(\d+)\x11', ripristina, s)
    s = re.sub(r'\n{3,}', '\n\n', s)
    return s.strip()


def senza_marcatori(s):
    for c in list(APERTURE) + list(CHIUSURE):
        s = s.replace(c, '')
    return s


# =====================================================================
#  2. LETTURA DELLA DISPENSA
# =====================================================================
def leggi(nome):
    with io.open(os.path.join(DISPENSA, nome), encoding='utf-8') as f:
        return f.read().replace('\r\n', '\n')


def gruppo(s, i, apri='{', chiudi='}'):
    """s[i...] inizia (dopo eventuali spazi) con 'apri': restituisce (contenuto, fine)."""
    while i < len(s) and s[i].isspace():
        i += 1
    if i >= len(s) or s[i] != apri:
        raise ValueError('atteso %r alla posizione %d' % (apri, i))
    prof, j = 0, i
    while j < len(s):
        c = s[j]
        if c == '\\':
            j += 2
            continue
        if c == apri:
            prof += 1
        elif c == chiudi:
            prof -= 1
            if prof == 0:
                return s[i + 1:j], j + 1
        j += 1
    raise ValueError('gruppo non chiuso')


def ambienti(s, nome, nargs=0):
    """Tutti gli ambienti \\begin{nome}[opz]{arg}...\\end{nome}: lista di (opz, args, corpo)."""
    risultato, pos = [], 0
    inizio, fine = '\\begin{%s}' % nome, '\\end{%s}' % nome
    while True:
        i = s.find(inizio, pos)
        if i < 0:
            break
        j = i + len(inizio)
        opz = None
        k = j
        while k < len(s) and s[k] in ' \t':
            k += 1
        if k < len(s) and s[k] == '[':
            opz, j = gruppo(s, k, '[', ']')
        args = []
        for _ in range(nargs):
            a, j = gruppo(s, j)
            args.append(a)
        e = s.find(fine, j)
        risultato.append((opz, args, s[j:e]))
        pos = e + len(fine)
    return risultato


def sezione(s, titolo, comando='\\section{'):
    i = s.find(comando + titolo)
    if i < 0:
        return ''
    j = s.find(comando, i + 1)
    return s[i:j if j >= 0 else len(s)]


def dividi_item(corpo):
    """Divide un corpo di lista nei suoi \\item di primo livello."""
    inizi, prof = [], 0
    for m in re.finditer(r'\\begin\{(?:itemize|enumerate|description)\}|'
                         r'\\end\{(?:itemize|enumerate|description)\}|\\item\b', corpo):
        t = m.group(0)
        if t.startswith('\\begin'):
            prof += 1
        elif t.startswith('\\end'):
            prof -= 1
        elif prof == 0:
            inizi.append(m)
    pezzi = []
    for a, b in zip(inizi, inizi[1:] + [None]):
        pezzi.append(corpo[a.end(): b.start() if b else len(corpo)])
    return pezzi


def risposte_soluzione(blocco):
    """Dal corpo di un box soluzione: lista di (lettera, etichetta, commento)."""
    a = blocco.find('\\begin{enumerate}')
    j = a + len('\\begin{enumerate}')
    if blocco[j:j + 1] == '[':
        _, j = gruppo(blocco, j, '[', ']')
    b = blocco.rfind('\\end{enumerate}')
    risposte = []
    for item in dividi_item(blocco[j:b]):
        m = re.match(r'\s*\\textbf\{([A-D])\}\s*(\(M\d+\))?\s*\.?\s*(.*)', item, re.S)
        if m:
            risposte.append((m.group(1), (m.group(2) or '').strip('()'), m.group(3)))
        else:
            risposte.append((None, '', item))
    return risposte


def file_se_esiste(rel):
    return rel if rel and os.path.exists(os.path.join(DISPENSA, rel)) else None


class Dati:
    """Tutti i contenuti letti dalla dispensa."""

    def __init__(self):
        self.moduli = {}          # numero -> titolo
        self.quiz = []
        self.orale = []
        self.esercizi = []        # esercizi, laboratori, pattern, laboratorio d'esame
        self.calendario = []      # (giorno, argomento, obiettivo)
        self.avvisi = []
        for n in range(1, 15):
            try:
                self._modulo(n)
            except Exception as e:  # un modulo difettoso non blocca gli altri
                self.avvisi.append('Modulo %d: %s' % (n, e))
        try:
            self._simulazione()
        except Exception as e:
            self.avvisi.append('Simulazione d\'esame: %s' % e)
        try:
            self._calendario()
        except Exception as e:
            self.avvisi.append('Calendario: %s' % e)

    # --- un modulo ---------------------------------------------------
    def _modulo(self, n):
        nome = 'modulo%02d.tex' % n
        if not os.path.exists(os.path.join(DISPENSA, nome)):
            return
        s = leggi(nome)
        titolo, _ = gruppo(s, s.find('\\chapter') + len('\\chapter'))
        titolo = re.sub(r'^Modulo\s+\d+\s*--\s*', '', titolo)
        self.moduli[n] = senza_marcatori(latex_a_testo(titolo))

        # quiz + soluzioni
        sez = sezione(s, 'Quiz')
        quiz = ambienti(sez, 'quiz', 1)
        sol = ambienti(sez, 'soluzione', 0)
        risposte = risposte_soluzione(sol[0][2]) if sol else []
        for k, (_, args, corpo) in enumerate(quiz):
            opzioni = [latex_a_testo(x) for x in dividi_item(corpo)]
            lettera, _, commento = risposte[k] if k < len(risposte) else (None, '', '')
            if lettera is None or len(opzioni) < 2:
                self.avvisi.append('M%d quiz %d senza risposta' % (n, k + 1))
                continue
            self.quiz.append({
                'id': 'm%02d-q%02d' % (n, k + 1), 'modulo': n, 'numero': k + 1,
                'domanda': latex_a_testo(args[0]), 'opzioni': opzioni,
                'giusta': ord(lettera) - 65, 'commento': latex_a_testo(commento)})

        # orale
        for k, (opz, _, corpo) in enumerate(ambienti(s, 'orale', 0)):
            domanda = re.sub(r'^\s*D\d+\.\s*', '', opz or '')
            self.orale.append({'id': 'm%02d-o%02d' % (n, k + 1), 'modulo': n,
                               'domanda': latex_a_testo(domanda),
                               'risposta': latex_a_testo(corpo)})

        cartella = 'codice/m%02d' % n

        # pattern da riscrivere a memoria
        for nomefile in sorted(os.listdir(os.path.join(DISPENSA, cartella))):
            if re.match(r'pattern\w*\.cpp$', nomefile):
                base = nomefile[:-4]
                self.esercizi.append({
                    'id': 'm%02d-%s' % (n, base), 'modulo': n, 'tipo': 'pattern',
                    'titolo': 'Pattern da riscrivere a memoria' +
                              ('' if base == 'pattern' else ' (%s)' % base),
                    'difficolta': 'kit',
                    'testo': (B_S + 'Obiettivo: ' + B_E + 'riscrivere da zero, senza guardare, '
                              'il codice della sezione “Pattern di Codice di Laboratorio” del '
                              'Modulo %d (%s).\n\n' % (n, self.moduli[n]) +
                              '1. Rileggi il pattern nella dispensa e capisci ogni riga.\n'
                              '2. Chiudi la dispensa e riscrivilo qui, con il cronometro avviato.\n'
                              '3. Compila ed esegui, poi confronta con l\'output atteso.\n'
                              '4. Se hai dovuto guardare, rifallo domani.\n\n'
                              'È il “kit da sapere a memoria” del capitolo “Superare l\'esame”.'),
                    'soluzione': {'commento': 'Il pattern della dispensa.',
                                  'files': [cartella + '/' + nomefile],
                                  'input': file_se_esiste('%s/input/%s.txt' % (cartella, base)),
                                  'output': file_se_esiste('%s/output/%s.txt' % (cartella, base))}})

        # laboratorio a step
        sez = sezione(s, 'Laboratorio')
        if sez:
            parti = []
            for opz, _, corpo in ambienti(sez, 'traccia', 0):
                if opz:
                    t = latex_a_testo(opz.lstrip(': '))
                    parti.append(B_S + t[:1].upper() + t[1:] + B_E)
                parti.append(latex_a_testo(corpo))
            for k, (_, args, corpo) in enumerate(ambienti(sez, 'step', 1), 1):
                parti.append(B_S + 'Step %d – %s' % (k, senza_marcatori(latex_a_testo(args[0])))
                             + B_E + '\n' + latex_a_testo(corpo))
            self.esercizi.append({
                'id': 'm%02d-lab' % n, 'modulo': n, 'tipo': 'lab',
                'titolo': 'Laboratorio a step', 'difficolta': 'esame',
                'testo': '\n\n'.join(parti) + '\n\nScrivi un solo file e fallo compilare '
                         'alla fine di ogni step, come in laboratorio.',
                'soluzione': {'commento': 'La soluzione è divisa in blocchi '
                                          + C_S + '// ===== STEP n =====' + C_E + '.',
                              'files': [cartella + '/lab.cpp'],
                              'input': file_se_esiste(cartella + '/input/lab.txt'),
                              'output': file_se_esiste(cartella + '/output/lab.txt')}})

        # esercizi + soluzioni dal volume Soluzioni
        soluzioni = {}
        nome_sol = 'soluzioni%02d.tex' % n
        if os.path.exists(os.path.join(DISPENSA, nome_sol)):
            parti = re.split(r'\\textbf\{Esercizio\s+(\d+)\.(\d+)\}', leggi(nome_sol))
            for i in range(1, len(parti) - 2, 3):
                pezzo = parti[i + 2]
                fine_commento = pezzo.find('\\codice')
                commento = latex_a_testo(pezzo[:fine_commento if fine_commento >= 0 else len(pezzo)])
                commento = commento.lstrip('—–- \n')
                ingressi = re.findall(r'\\ingresso\{([^}]*)\}', pezzo)
                uscite = re.findall(r'\\uscita\{([^}]*)\}', pezzo)
                soluzioni[int(parti[i + 1])] = {
                    'commento': commento,
                    'files': re.findall(r'\\codice\{([^}]*)\}', pezzo),
                    'input': ingressi[0] if ingressi else None,
                    'output': uscite[0] if uscite else None,
                    'altre_uscite': uscite[1:]}
        for k, (_, args, corpo) in enumerate(ambienti(s, 'esercizio', 2), 1):
            sol = soluzioni.get(k, {'commento': 'Soluzione non trovata.',
                                    'files': [], 'input': None, 'output': None})
            testo = latex_a_testo(corpo)
            if len(sol['files']) > 1:
                cpp = [os.path.basename(f) for f in sol['files'] if f.endswith('.cpp')]
                testo += ('\n\n' + B_S + 'Nota: esercizio su più file.' + B_E + ' Qui nell\'editor '
                          'scrivi tutto in un unico file, nell\'ordine: contenuto dell\'header, '
                          'definizioni, main. Per provare la compilazione separata vera crea i '
                          'file in una cartella e compila da terminale con ' + C_S +
                          'g++ -Wall ' + ' '.join(cpp) + ' -o prog' + C_E + '.')
            self.esercizi.append({
                'id': 'm%02d-e%02d' % (n, k), 'modulo': n, 'tipo': 'es', 'numero': k,
                'titolo': senza_marcatori(latex_a_testo(args[0])),
                'difficolta': senza_marcatori(latex_a_testo(args[1])).strip(),
                'testo': testo, 'soluzione': sol})

    # --- simulazione d'esame -----------------------------------------
    def _simulazione(self):
        s = leggi('verso-esame.tex')
        i, j = s.find('Prova 1'), s.find('Prova 2')
        quiz = ambienti(s[i:j], 'quiz', 1)
        sol = ambienti(leggi('soluzioni-esame.tex'), 'soluzione', 0)
        risposte = risposte_soluzione(sol[0][2]) if sol else []
        for k, (_, args, corpo) in enumerate(quiz):
            if k >= len(risposte) or risposte[k][0] is None:
                continue
            lettera, etichetta, commento = risposte[k]
            m = re.match(r'M(\d+)', etichetta or '')
            self.quiz.append({
                'id': 'esame-q%02d' % (k + 1), 'modulo': 0, 'numero': k + 1,
                'modulo_rif': int(m.group(1)) if m else None,
                'domanda': latex_a_testo(args[0]),
                'opzioni': [latex_a_testo(x) for x in dividi_item(corpo)],
                'giusta': ord(lettera) - 65, 'commento': latex_a_testo(commento)})
        k = s.find('Prova 3')
        tracce = ambienti(s[j:k], 'traccia', 0)
        if tracce:
            opz, _, corpo = tracce[0]
            self.esercizi.append({
                'id': 'esame-lab', 'modulo': 0, 'tipo': 'esame',
                'titolo': 'Laboratorio: ' + senza_marcatori(latex_a_testo((opz or '').lstrip(': '))),
                'difficolta': 'esame',
                'testo': (B_S + 'Simulazione d\'esame – 2 ore di orologio.' + B_E +
                          ' Avvia il cronometro, stacca Internet, non guardare la soluzione '
                          'prima della fine.\n\n' + latex_a_testo(corpo)),
                'soluzione': {'commento': 'Una soluzione completa, punto per punto. Non è '
                                          'l\'unica possibile: conta che ogni punto funzioni.',
                              'files': ['codice/esame/lab.cpp'], 'input': None,
                              'output': file_se_esiste('codice/esame/output/lab.txt')}})
        self.moduli[0] = 'Simulazione d\'esame'

    def _calendario(self):
        s = leggi('verso-esame.tex')
        sez = s[s.find('Il calendario'):]
        sez = sez[:sez.find('\\end{tabular}')]
        for m in re.finditer(r'^\s*(\d+)\s*&(.*?)&(.*?)\\\\', sez, re.M):
            self.calendario.append((int(m.group(1)), senza_marcatori(latex_a_testo(m.group(2))),
                                    senza_marcatori(latex_a_testo(m.group(3)))))


# =====================================================================
#  3. COMPILAZIONE ED ESECUZIONE
# =====================================================================
NO_FINESTRA = 0x08000000 if os.name == 'nt' else 0
TEMPO_ESECUZIONE = 4          # secondi: oltre, il programma viene fermato (ciclo infinito?)
TEMPO_COMPILAZIONE = 60       # g++ su Windows a freddo (antivirus) può metterci più di 10 s
LIMITE_OUTPUT = 64 * 1024     # byte di stdout (e di stderr) tenuti: il resto si butta
LIMITE_MEMORIA = 1024 ** 3    # 1 GB per il programma dello studente (new in un ciclo senza delete)


def _numero_versione(percorso):
    m = re.search(r'g\+\+-(\d+)$', percorso)
    return int(m.group(1)) if m else 0


def candidati_gpp():
    """Dove si cerca g++, in ordine: PATH, poi i posti di installazione più comuni."""
    lista = [shutil.which('g++')]
    if os.name == 'nt':
        locale = os.environ.get('LOCALAPPDATA', '')
        lista += [r'C:\msys64\ucrt64\bin\g++.exe', r'C:\msys64\mingw64\bin\g++.exe',
                  r'C:\msys64\clang64\bin\g++.exe', r'C:\MinGW\bin\g++.exe', r'C:\mingw64\bin\g++.exe',
                  r'C:\ProgramData\chocolatey\bin\g++.exe',
                  r'C:\Program Files\CodeBlocks\MinGW\bin\g++.exe',
                  r'C:\Program Files (x86)\CodeBlocks\MinGW\bin\g++.exe',
                  r'C:\Program Files (x86)\Dev-Cpp\MinGW64\bin\g++.exe']
        if locale:   # WinLibs installato con winget
            lista += glob.glob(os.path.join(locale, 'Microsoft', 'WinGet', 'Packages', 'BrechtSanders.WinLibs*',
                                            'mingw64', 'bin', 'g++.exe'))
    else:
        lista += ['/opt/homebrew/bin/g++', '/usr/local/bin/g++', '/usr/bin/g++']
        # GCC di Homebrew si chiama g++-14, g++-13…: prima la versione più nuova
        for base in ('/opt/homebrew/bin', '/usr/local/bin'):
            lista += sorted(glob.glob(base + '/g++-[0-9]*'), key=_numero_versione, reverse=True)
    visti, fuori = set(), []
    for c in lista:
        if c and os.path.normcase(c) not in visti:
            visti.add(os.path.normcase(c))
            fuori.append(c)
    return fuori


def _strumenti_apple():
    try:
        return subprocess.run(['xcode-select', '-p'], capture_output=True, timeout=10).returncode == 0
    except (OSError, subprocess.SubprocessError):
        return False


def versione_gpp(percorso):
    """Prima riga di «g++ --version», oppure None se quel g++ non funziona."""
    if not percorso or not os.path.isfile(percorso):
        return None
    # /usr/bin/g++ sul Mac c'è sempre, ma senza gli strumenti di sviluppo di Apple è solo
    # un segnaposto che apre la finestra di installazione: prima si chiede a xcode-select
    if MAC and os.path.realpath(percorso).startswith('/usr/bin/') and not _strumenti_apple():
        return None
    r = esegui_limitato([percorso, '--version'], tempo_max=20, env=ambiente_gpp(percorso))
    if r['codice'] != 0:
        return None
    return (r['out'].strip().splitlines() or ['g++'])[0]


def trova_gpp(preferito=''):
    """Il g++ salvato nelle impostazioni se funziona ancora, altrimenti il primo che funziona."""
    for c in ([preferito] if preferito else []) + candidati_gpp():
        if versione_gpp(c):
            return c
    return None


# ---------------------------------------------------------------- esecuzione «in gabbia»
#  Il codice dello studente può contenere while(true), ricorsioni infinite, cout in un
#  ciclo o new senza delete. Ogni processo (g++ compreso: cc1plus e ld sono suoi figli)
#  parte in un gruppo a sé, con un tempo massimo e un tetto all'output; allo scadere si
#  ferma l'INTERO albero di processi. Su Windows il programma sta anche in un Job Object
#  con tetto di memoria e «uccidi alla chiusura»: se l'app si chiude, i figli muoiono.
_ATTIVI = set()
_ATTIVI_BLOCCO = threading.Lock()


class _Lavoro:
    """Job Object di Windows (ctypes, nessuna dipendenza). Su altri sistemi non fa nulla."""

    def __init__(self, memoria=None):
        self.h = None
        if os.name != 'nt':
            return
        try:
            import ctypes
            from ctypes import wintypes
            k32 = ctypes.WinDLL('kernel32', use_last_error=True)

            class IO(ctypes.Structure):
                _fields_ = [(n, ctypes.c_ulonglong) for n in ('a', 'b', 'c', 'd', 'e', 'f')]

            class BASE(ctypes.Structure):
                _fields_ = [('PerProcessUserTimeLimit', ctypes.c_longlong), ('PerJobUserTimeLimit', ctypes.c_longlong),
                            ('LimitFlags', wintypes.DWORD), ('MinimumWorkingSetSize', ctypes.c_size_t),
                            ('MaximumWorkingSetSize', ctypes.c_size_t), ('ActiveProcessLimit', wintypes.DWORD),
                            ('Affinity', ctypes.c_size_t), ('PriorityClass', wintypes.DWORD),
                            ('SchedulingClass', wintypes.DWORD)]

            class ESTESA(ctypes.Structure):
                _fields_ = [('Base', BASE), ('Io', IO), ('ProcessMemoryLimit', ctypes.c_size_t),
                            ('JobMemoryLimit', ctypes.c_size_t), ('PeakProcessMemoryUsed', ctypes.c_size_t),
                            ('PeakJobMemoryUsed', ctypes.c_size_t)]
            k32.CreateJobObjectW.restype = wintypes.HANDLE
            k32.OpenProcess.restype = wintypes.HANDLE
            h = k32.CreateJobObjectW(None, None)
            if not h:
                return
            info = ESTESA()
            info.Base.LimitFlags = 0x2000                      # KILL_ON_JOB_CLOSE
            if memoria:
                info.Base.LimitFlags |= 0x100                  # PROCESS_MEMORY
                info.ProcessMemoryLimit = memoria
            if not k32.SetInformationJobObject(wintypes.HANDLE(h), 9, ctypes.byref(info), ctypes.sizeof(info)):
                k32.CloseHandle(wintypes.HANDLE(h))
                return
            self.h, self.k32, self.ESTESA, self.wt, self.ct = h, k32, ESTESA, wintypes, ctypes
        except Exception:
            self.h = None

    def aggiungi(self, pid):
        if not self.h:
            return
        hp = self.k32.OpenProcess(0x0001 | 0x0100, False, pid)   # PROCESS_TERMINATE | SET_QUOTA
        if hp:
            self.k32.AssignProcessToJobObject(self.wt.HANDLE(self.h), self.wt.HANDLE(hp))
            self.k32.CloseHandle(self.wt.HANDLE(hp))

    def picco_memoria(self):
        if not self.h:
            return 0
        info = self.ESTESA()
        ok = self.k32.QueryInformationJobObject(self.wt.HANDLE(self.h), 9, self.ct.byref(info),
                                                self.ct.sizeof(info), None)
        return info.PeakProcessMemoryUsed if ok else 0

    def chiudi(self):   # con KILL_ON_JOB_CLOSE chiudere l'handle termina ciò che resta
        if self.h:
            self.k32.CloseHandle(self.wt.HANDLE(self.h))
            self.h = None


def _limiti_posix(memoria):
    def imposta():
        try:
            import resource
            if memoria:
                resource.setrlimit(resource.RLIMIT_AS, (memoria, memoria))
        except Exception:   # macOS non sempre accetta RLIMIT_AS: si va avanti senza
            pass
    return imposta


def termina_albero(p):
    """Ferma il processo e TUTTI i suoi figli (system(), fork, cc1plus di g++…)."""
    if os.name == 'nt':
        try:
            subprocess.run(['taskkill', '/F', '/T', '/PID', str(p.pid)], capture_output=True,
                           timeout=10, creationflags=NO_FINESTRA)
        except (OSError, subprocess.SubprocessError):
            pass
    else:
        import signal
        try:
            os.killpg(p.pid, signal.SIGKILL)   # start_new_session: il gruppo ha l'id del processo
        except (OSError, ProcessLookupError):
            pass
    try:
        p.kill()
    except OSError:
        pass


def termina_tutti():
    """Alla chiusura dell'app: nessun programma dello studente resta acceso."""
    with _ATTIVI_BLOCCO:
        attivi = list(_ATTIVI)
    for p in attivi:
        termina_albero(p)


def esegui_limitato(argomenti, ingresso=None, tempo_max=TEMPO_ESECUZIONE, limite=LIMITE_OUTPUT,
                    cwd=None, env=None, memoria=None):
    """Lancia un processo con tempo massimo, tetto all'output e (opzionale) alla memoria.
    Restituisce {codice, out, err, scaduto, troncato, memoria_esaurita, errore}."""
    ris = {'codice': None, 'out': '', 'err': '', 'scaduto': False, 'troncato': False,
           'memoria_esaurita': False, 'errore': None}
    kw = dict(stdin=subprocess.PIPE if ingresso is not None else subprocess.DEVNULL,
              stdout=subprocess.PIPE, stderr=subprocess.PIPE, cwd=cwd, env=env)
    lavoro = _Lavoro(memoria) if os.name == 'nt' else None
    if os.name == 'nt':
        kw['creationflags'] = NO_FINESTRA | 0x00000200           # CREATE_NEW_PROCESS_GROUP
    else:
        kw['start_new_session'] = True                           # gruppo nuovo = si uccide tutto insieme
        if memoria:
            kw['preexec_fn'] = _limiti_posix(memoria)
    try:
        p = subprocess.Popen(argomenti, **kw)
    except PermissionError as e:
        ris['errore'] = 'permesso'
        ris['err'] = str(e)
        if lavoro:
            lavoro.chiudi()
        return ris
    except OSError as e:
        ris['errore'] = str(e)
        if lavoro:
            lavoro.chiudi()
        return ris
    if lavoro:
        lavoro.aggiungi(p.pid)
    with _ATTIVI_BLOCCO:
        _ATTIVI.add(p)
    buffer = {'out': bytearray(), 'err': bytearray()}
    troppo = threading.Event()

    def leggi(flusso, chiave):
        b = buffer[chiave]
        try:
            while True:
                pezzo = flusso.read1(65536)
                if not pezzo:
                    break
                if len(b) <= limite:
                    b.extend(pezzo[:limite + 1 - len(b)])
                if len(b) > limite:        # stampa senza fine: inutile aspettare la scadenza
                    troppo.set()
        except (OSError, ValueError):
            pass

    def scrivi():
        try:
            p.stdin.write((ingresso or '').encode('utf-8'))
        except (OSError, ValueError):     # il programma non legge l'input o è già finito
            pass
        try:
            p.stdin.close()
        except (OSError, ValueError):
            pass

    fili = [threading.Thread(target=leggi, args=(p.stdout, 'out'), daemon=True),
            threading.Thread(target=leggi, args=(p.stderr, 'err'), daemon=True)]
    if ingresso is not None:
        fili.append(threading.Thread(target=scrivi, daemon=True))
    for f in fili:
        f.start()
    scadenza = time.monotonic() + tempo_max
    try:
        while p.poll() is None:
            if troppo.is_set():
                ris['troncato'] = True
                break
            if time.monotonic() >= scadenza:
                ris['scaduto'] = True
                break
            try:
                p.wait(timeout=0.05)
            except subprocess.TimeoutExpired:
                pass
        if p.poll() is None:
            termina_albero(p)
        try:
            p.wait(timeout=5)
        except subprocess.TimeoutExpired:
            pass
        for f in fili:
            f.join(timeout=2)
        if not ris['scaduto'] and not ris['troncato']:
            ris['codice'] = p.returncode
        if any(len(b) > limite for b in buffer.values()):
            ris['troncato'] = True
        if lavoro and memoria and lavoro.picco_memoria() >= memoria * 0.85:
            ris['memoria_esaurita'] = True
    finally:
        with _ATTIVI_BLOCCO:
            _ATTIVI.discard(p)
        for flusso in (p.stdout, p.stderr):
            try:
                flusso.close()
            except OSError:
                pass
        if lavoro:
            lavoro.chiudi()                # uccide anche eventuali nipoti rimasti
    ris['out'] = bytes(buffer['out'][:limite]).decode('utf-8', 'replace')
    ris['err'] = bytes(buffer['err'][:limite]).decode('utf-8', 'replace')
    return ris


def nuova_cartella_esecuzione():
    os.makedirs(ESECUZIONI, exist_ok=True)
    return tempfile.mkdtemp(prefix='run-', dir=ESECUZIONI)


def rimuovi_cartella(c):
    """Su Windows l'.exe appena terminato resta bloccato qualche istante: si riprova."""
    for _ in range(20):
        try:
            shutil.rmtree(c)
            return True
        except FileNotFoundError:
            return True
        except OSError:
            time.sleep(0.1)
    shutil.rmtree(c, ignore_errors=True)
    return not os.path.exists(c)


def pulisci_esecuzioni():
    """All'avvio e alla chiusura: via gli eseguibili rimasti (anche quelli delle vecchie
    versioni, che stavano in lavori/build)."""
    for c in (ESECUZIONI, os.path.join(LAVORI, 'build')):
        if os.path.isdir(c):
            for nome in os.listdir(c):
                p = os.path.join(c, nome)
                if os.path.isdir(p):
                    shutil.rmtree(p, ignore_errors=True)
                else:
                    try:
                        os.remove(p)
                    except OSError:
                        pass
CODICI_USCITA = {
    3221225477: 'accesso a memoria non valida (segmentation fault): un puntatore nullo '
                'o già cancellato? un indice fuori dall\'array?',
    3221225725: 'stack overflow: probabilmente una ricorsione senza caso base.',
    3221225620: 'divisione intera per zero.',
    3221226505: 'errore grave del programma (spesso un delete fatto due volte o su un '
                'puntatore non valido).',
    3: 'il programma si è fermato con abort(): spesso un\'eccezione non catturata.',
    -11: 'segmentation fault: un puntatore nullo o già cancellato? un indice fuori dall\'array? '
         '(anche una ricorsione senza caso base finisce così).',
    -6: 'il programma si è fermato con abort(): spesso un\'eccezione non catturata, '
        'o un delete fatto due volte.',
    -8: 'divisione intera per zero.',
    -10: 'accesso a memoria non valida (bus error): un puntatore non inizializzato?',
}


def ambiente_gpp(gpp):
    env = dict(os.environ)
    env['PATH'] = os.path.dirname(gpp) + os.pathsep + env.get('PATH', '')
    return env


def compila(gpp, sorgente, eseguibile):
    """Restituisce (ok, messaggi)."""
    r = esegui_limitato([gpp, '-Wall', '-Wextra', '-std=c++17', '-o', eseguibile, sorgente],
                        tempo_max=TEMPO_COMPILAZIONE, limite=4 * LIMITE_OUTPUT,
                        cwd=os.path.dirname(eseguibile), env=ambiente_gpp(gpp))
    if r['scaduto']:
        return False, 'La compilazione ha superato i %d secondi ed è stata interrotta.' % TEMPO_COMPILAZIONE
    if r['errore']:
        return False, 'Impossibile avviare g++: %s' % (r['err'] or r['errore'])
    msg = (r['out'] + r['err']).strip()
    if r['troncato']:
        msg += '\n\n[… messaggi del compilatore troncati: correggi i primi errori, gli altri spesso ne sono la conseguenza]'
    return r['codice'] == 0, msg


AVVISO_TEMPO = ('Tempo limite di esecuzione superato (%d s): possibile ciclo infinito o ricorsione '
                'senza fine. Il programma è stato fermato. Se legge da tastiera, scrivi i dati nel riquadro “Input”.')
AVVISO_TRONCATO = ('Output troncato a %d KB: il programma stampava senza fermarsi (un ciclo infinito '
                   'con cout?) ed è stato fermato.' % (LIMITE_OUTPUT // 1024))


def esegui(gpp, eseguibile, ingresso, tempo_max=TEMPO_ESECUZIONE):
    """Restituisce (codice, stdout, stderr, nota)."""
    r = esegui_limitato([eseguibile], ingresso=ingresso or '', tempo_max=tempo_max,
                        cwd=os.path.dirname(eseguibile), env=ambiente_gpp(gpp), memoria=LIMITE_MEMORIA)
    if r['errore'] == 'permesso':
        if MAC:
            return None, '', '', 'macOS non permette di eseguire il programma (Permission denied).'
        return None, '', '', ('Windows ha bloccato l\'eseguibile (Permission denied). Di solito '
                              'è l\'antivirus che lo scambia per un virus: modifica un po\' il '
                              'codice e ricompila.')
    if r['errore']:
        return None, '', '', 'Impossibile eseguire il programma: %s' % r['errore']
    note = []
    if r['scaduto']:
        note.append(AVVISO_TEMPO % tempo_max)
    if r['troncato']:
        note.append(AVVISO_TRONCATO)
    if r['memoria_esaurita']:
        note.append('Il programma ha superato il limite di %d MB di memoria: new in un ciclo senza delete, '
                    'o un array enorme?' % (LIMITE_MEMORIA // 1024 ** 2))
    codice = r['codice']
    if codice not in (None, 0):
        nota = 'Il programma è terminato con codice %d' % codice
        if codice in CODICI_USCITA:
            nota += ': ' + CODICI_USCITA[codice]
        note.append(nota)
    return codice, r['out'], r['err'], ' '.join(note)


def normalizza_output(t):
    righe = [r.rstrip() for r in t.replace('\r\n', '\n').split('\n')]
    while righe and not righe[-1]:
        righe.pop()
    return righe


# =====================================================================
#  4. PROGRESSI, IMPOSTAZIONI, VECCHI DATI
# =====================================================================
def _leggi_json(percorso, base):
    try:
        with io.open(percorso, encoding='utf-8') as f:
            dati = json.load(f)
        if isinstance(dati, dict):
            base.update(dati)
    except (OSError, ValueError):
        pass
    return base


def _scrivi_json(percorso, dati):
    os.makedirs(os.path.dirname(percorso), exist_ok=True)
    tmp = percorso + '.tmp'
    with io.open(tmp, 'w', encoding='utf-8') as f:
        json.dump(dati, f, ensure_ascii=False, indent=1)
    os.replace(tmp, percorso)


def carica_progressi():
    return _leggi_json(FILE_PROGRESSI, {'quiz': {}, 'orale': {}, 'esercizi': {}, 'simulazioni': []})


def salva_progressi(p):
    _scrivi_json(FILE_PROGRESSI, p)


def carica_impostazioni():
    return _leggi_json(FILE_IMPOSTAZIONI, {
        'tema': 'auto', 'data_esame': DATA_ESAME_PREDEFINITA, 'nome': '', 'dispensa': '',
        'vista': 'oggi', 'ultimo_esercizio': None, 'durata_lab': 120})


def salva_impostazioni(i):
    _scrivi_json(FILE_IMPOSTAZIONI, i)


def migra_vecchi_dati():
    """Importa progressi e codice della prima versione (Allenatore/progressi.json, lavori/)."""
    if os.path.exists(FILE_PROGRESSI):
        return False
    for base in (QUI, os.path.join(CARTELLA_EXE, 'Allenatore'), CARTELLA_EXE):
        vecchio = os.path.join(base, 'progressi.json')
        if not os.path.isfile(vecchio):
            continue
        p = _leggi_json(vecchio, {})
        imp = carica_impostazioni()
        if p.get('data_esame'):
            imp['data_esame'] = p['data_esame']
        salva_impostazioni(imp)
        salva_progressi({k: p.get(k, v) for k, v in
                         {'quiz': {}, 'orale': {}, 'esercizi': {}, 'simulazioni': []}.items()})
        vecchi = os.path.join(base, 'lavori')
        if os.path.isdir(vecchi):
            os.makedirs(LAVORI, exist_ok=True)
            for nome in os.listdir(vecchi):
                if nome.endswith('.cpp') and not os.path.exists(os.path.join(LAVORI, nome)):
                    shutil.copy2(os.path.join(vecchi, nome), os.path.join(LAVORI, nome))
        return True
    return False


def campione_pesato(lista, pesi, k):
    """k elementi senza ripetizione, con probabilità proporzionale al peso."""
    chiavi = [(random.random() ** (1.0 / max(p, 1e-6)), i) for i, p in enumerate(pesi)]
    chiavi.sort(reverse=True)
    return [lista[i] for _, i in chiavi[:k]]


# =====================================================================
#  5. CATALOGO DEI CONTENUTI (per l'interfaccia)
# =====================================================================
def e_dispensa(c):
    return bool(c) and os.path.isfile(os.path.join(c, 'modulo01.tex')) \
        and os.path.isdir(os.path.join(c, 'codice'))


def _antenati(cartella, livelli=4):
    c = os.path.abspath(cartella)
    for _ in range(livelli + 1):
        yield c
        su = os.path.dirname(c)
        if su == c:
            break
        c = su


def candidati_dispensa(preferita=''):
    """Dove cercare la dispensa, senza mai dipendere dalla cartella corrente: accanto
    all'eseguibile (sys.executable, anche dentro un .app del Mac: Contents/MacOS è 3 livelli
    sotto) o accanto ai sorgenti (__file__), salendo di qualche cartella."""
    lista = [preferita, os.environ.get('ALLENATORE_DISPENSA', '')]
    for base in ([CARTELLA_EXE] if CONGELATO else []) + [QUI]:
        for c in _antenati(base):
            lista += [os.path.join(c, 'Dispensa'), os.path.join(c, 'Dispensa e Allenatore', 'Dispensa'), c]
    return lista


def trova_dispensa(preferita=''):
    for c in candidati_dispensa(preferita):
        if c and e_dispensa(c):
            return os.path.normpath(os.path.abspath(c))
    return None


_RE_VOCE = re.compile(r'^(\s*)(•|\d+\.|[A-Za-z][.)])\s+(.*)$')
_TAG = ((B_S, '<b>'), (B_E, '</b>'), (I_S, '<i>'), (I_E, '</i>'), (C_S, '<code>'), (C_E, '</code>'))


def html_in_linea(t):
    t = html.escape(t or '', quote=False)
    for a, b in _TAG:
        t = t.replace(a, b)
    return t.replace(K_S, '<code>').replace(K_E, '</code>').replace('\n', '<br>')


def a_html(testo):
    """Testo con marcatori -> HTML (paragrafi, elenchi, codice)."""
    if not testo:
        return ''
    out = []
    pezzi = re.split(K_S + '(.*?)' + K_E, testo, flags=re.S)
    for i, p in enumerate(pezzi):
        if i % 2:
            out.append('<pre class="cpp">' + html.escape(p, quote=False) + '</pre>')
            continue
        for par in re.split(r'\n\s*\n', p):
            par = par.strip('\n')
            if not par.strip():
                continue
            righe = par.split('\n')
            if any(_RE_VOCE.match(r) for r in righe):
                voci = []
                for r in righe:
                    m = _RE_VOCE.match(r)
                    if m:
                        voci.append(['<div class="voce" style="--l:%d"><span class="segno">%s</span><span>'
                                     % (len(m.group(1)) // 4, html.escape(m.group(2))), html_in_linea(m.group(3))])
                    elif voci:
                        voci[-1][1] += ' ' + html_in_linea(r.strip())
                    else:
                        voci.append(['<p>', html_in_linea(r), '</p>'])
                out.append('<div class="elenco">' + ''.join(
                    v[0] + v[1] + (v[2] if len(v) > 2 else '</span></div>') for v in voci) + '</div>')
            else:
                out.append('<p>' + '<br>'.join(html_in_linea(r) for r in righe) + '</p>')
    return ''.join(out)


def _leggi_rel(rel):
    if not rel:
        return None
    try:
        with io.open(os.path.join(DISPENSA, rel), encoding='utf-8') as f:
            return f.read().replace('\r\n', '\n')
    except (OSError, UnicodeDecodeError):
        return None


# ---------------------------------------------------------------- l'Eserciziario (volume a parte)
#  Cartella «Eserciziario» accanto alla dispensa (stesso livello), con il formato descritto in
#  Eserciziario/estensioni.tex. I percorsi dei file si scrivono come '../Eserciziario/...',
#  relativi alla dispensa, così _leggi_rel e file_se_esiste funzionano senza modifiche.
_TEST_COPIA = {}
LIV_ETICHETTA = {'facile': 1, 'medio': 2, 'difficile': 3, 'esame': 3, 'kit': 2}


def cartella_eserciziario():
    c = os.path.normpath(os.path.join(DISPENSA, '..', 'Eserciziario'))
    return c if os.path.isfile(os.path.join(c, 'estensioni.tex')) else None


def _leggi_es(nome):
    """Un .tex dell'Eserciziario, SENZA i commenti LaTeX (in testa ai file ci sono esempi
    come «\\begin{problema}{id}…» che il parser non deve prendere per veri)."""
    with io.open(os.path.join(cartella_eserciziario(), nome), encoding='utf-8') as f:
        return re.sub(r'(?<!\\)%.*', '', f.read().replace('\r\n', '\n'))


def _rel_es(rel):
    return '../Eserciziario/' + rel.strip() if rel and rel.strip() else None


_RE_PARTENZA = re.compile(r'\\partenza\{([^}]*)\}')
_RE_SBARRE = re.compile(r'\\sbarre\{\d\}\s*')


def _livello(x, base=2):
    try:
        return max(1, min(3, int(str(x).strip())))
    except ValueError:
        return base


def _codice_blocco(rel):
    t = _leggi_rel(_rel_es(rel)) if rel else None
    if not t:
        return ''
    t = re.sub(r'^//\s*(SOLO FRAMMENTO|NON COMPILA)\s*\n', '', t)   # marcatori per verifica.py
    return '\n' + K_S + t.rstrip('\n') + K_E + '\n'


def leggi_eserciziario(d):
    """Aggiunge a d (Dati) quiz, orale ed esercizi dell'Eserciziario; restituisce problemi e sfide."""
    base = cartella_eserciziario()
    problemi, sfide = [], []
    if not base:
        return problemi, sfide
    for n in range(1, 15):
        nome = 'm%02d.tex' % n
        if not os.path.isfile(os.path.join(base, nome)):
            continue
        try:
            s = _leggi_es(nome)
            # quiz con il codice
            sez = sezione(s, 'Quiz')
            quiz = ambienti(sez, 'quizc', 3)
            sol = ambienti(sez, 'soluzione', 0)
            risposte = risposte_soluzione(sol[0][2]) if sol else []
            for k, (_, args, corpo) in enumerate(quiz):
                lettera, _, commento = risposte[k] if k < len(risposte) else (None, '', '')
                opzioni = [latex_a_testo(x) for x in dividi_item(corpo)]
                if lettera is None or len(opzioni) < 2:
                    d.avvisi.append('Eserciziario M%d quiz %d senza risposta' % (n, k + 1))
                    continue
                d.quiz.append({'id': 'm%02d-x%02d' % (n, k + 1), 'modulo': n, 'numero': 100 + k + 1,
                               'liv': _livello(args[0]),
                               'domanda': latex_a_testo(args[1]) + _codice_blocco(args[2]),
                               'opzioni': opzioni, 'giusta': ord(lettera) - 65,
                               'commento': latex_a_testo(commento)})
            # orale con risposta modello
            for k, (_, args, corpo) in enumerate(ambienti(s, 'oraled', 2)):
                d.orale.append({'id': 'm%02d-y%02d' % (n, k + 1), 'modulo': n, 'liv': _livello(args[0]),
                                'domanda': latex_a_testo(args[1]), 'risposta': latex_a_testo(corpo)})
            # esercizi dall'11 in poi + soluzioni
            soluzioni = {}
            nome_sol = 'soluzioni%02d.tex' % n
            if os.path.isfile(os.path.join(base, nome_sol)):
                parti = re.split(r'\\textbf\{Esercizio\s+(\d+)\.(\d+)\}', _leggi_es(nome_sol))
                for i in range(1, len(parti) - 2, 3):
                    pezzo = parti[i + 2]
                    fine = pezzo.find('\\codice')
                    uscite = re.findall(r'\\uscita\{([^}]*)\}', pezzo)
                    ingressi = re.findall(r'\\ingresso\{([^}]*)\}', pezzo)
                    soluzioni[int(parti[i + 1])] = {
                        'commento': latex_a_testo(pezzo[:fine if fine >= 0 else len(pezzo)]).lstrip('—–- \n'),
                        'files': [_rel_es(x) for x in re.findall(r'\\codice\{([^}]*)\}', pezzo)],
                        'input': _rel_es(ingressi[0]) if ingressi else None,
                        'output': _rel_es(uscite[0]) if uscite else None, 'altre_uscite': []}
            for k, (_, args, corpo) in enumerate(ambienti(s, 'eserciziod', 2), 11):
                partenza = _RE_PARTENZA.search(corpo)
                sol = soluzioni.get(k, {'commento': 'Soluzione non trovata.', 'files': [], 'input': None, 'output': None})
                d.esercizi.append({
                    'id': 'm%02d-e%02d' % (n, k), 'modulo': n, 'tipo': 'es', 'numero': k,
                    'titolo': senza_marcatori(latex_a_testo(args[0])), 'liv': _livello(args[1]),
                    'difficolta': {1: 'facile', 2: 'medio', 3: 'difficile'}[_livello(args[1])],
                    'testo': latex_a_testo(_RE_PARTENZA.sub('', corpo)),
                    'partenza': _rel_es(partenza.group(1)) if partenza else None,
                    'soluzione': sol})
        except Exception as e:   # un modulo difettoso non blocca il resto
            d.avvisi.append('Eserciziario modulo %d: %s' % (n, e))
    # simulazione di laboratorio
    if os.path.isfile(os.path.join(base, 'laboratorio.tex')):
        try:
            for _, args, corpo in ambienti(_leggi_es('laboratorio.tex'), 'problema', 3):
                pid = args[0].strip().lower()
                cartella_test = os.path.join(base, 'codice', 'lab', 'test', pid)
                test = sorted(x[:-4] for x in os.listdir(cartella_test) if x.endswith('.txt')) if os.path.isdir(cartella_test) else []
                partenza = _RE_PARTENZA.search(corpo)
                testo = re.sub(r'\\(ingresso|uscita)\{[^}]*\}', '', _RE_PARTENZA.sub('', corpo))
                testo = re.sub(r'Esempio di input e output:\s*$', '', testo.strip())
                problemi.append({'id': pid, 'titolo': senza_marcatori(latex_a_testo(args[1])),
                                 'categoria': 'oop' if args[2].strip() == 'oop' else 'strutture',
                                 'testo': latex_a_testo(testo),
                                 'partenza': _rel_es(partenza.group(1)) if partenza else None,
                                 'soluzione': _rel_es('codice/lab/%s.cpp' % pid),
                                 'test': [{'nome': t, 'input': _rel_es('codice/lab/test/%s/%s.txt' % (pid, t)),
                                           'output': _rel_es('codice/lab/test/%s/%s.out' % (pid, t))} for t in test]})
        except Exception as e:
            d.avvisi.append('Eserciziario, laboratorio: %s' % e)
    # debug in 60 secondi
    if os.path.isfile(os.path.join(base, 'debug.tex')):
        try:
            spieg = {}
            if os.path.isfile(os.path.join(base, 'soluzioni-debug.tex')):
                parti = re.split(r'\\textbf\{Bug\s+(\d+)\}', _leggi_es('soluzioni-debug.tex'))
                for i in range(1, len(parti) - 1, 2):
                    m = re.match(r'\s*\\riga\{([\d,\s]+)\}', parti[i + 1])
                    righe = [int(x) for x in m.group(1).split(',')] if m else []
                    spieg[int(parti[i])] = (righe, latex_a_testo(parti[i + 1][m.end() if m else 0:]).lstrip('—–- \n'))
            for k, (_, args, corpo) in enumerate(ambienti(_leggi_es('debug.tex'), 'bug', 3), 1):
                righe, spiegazione = spieg.get(k, ([], ''))
                codice = _leggi_rel(_rel_es(args[2])) or ''
                codice = re.sub(r'^//\s*NON COMPILA\s*\n', '', codice)
                spost = 1 if (_leggi_rel(_rel_es(args[2])) or '').startswith('// NON COMPILA') else 0
                if not righe:
                    d.avvisi.append('Debug %d senza riga giusta' % k)
                    continue
                sfide.append({'id': 'bug%02d' % k, 'liv': _livello(args[0]),
                              'titolo': senza_marcatori(latex_a_testo(args[1])),
                              'domanda': latex_a_testo(corpo), 'codice': codice.rstrip('\n'),
                              'righe': [r - spost for r in righe], 'spiegazione': spiegazione})
        except Exception as e:
            d.avvisi.append('Eserciziario, debug: %s' % e)
    return problemi, sfide


def difficolta_dispensa():
    base = cartella_eserciziario()
    try:
        with io.open(os.path.join(base, 'difficolta.json'), encoding='utf-8') as f:
            return json.load(f).get('voci', {})
    except (OSError, ValueError, TypeError):
        return {}


def costruisci_catalogo():
    d = Dati()
    problemi, sfide = leggi_eserciziario(d)
    livelli = difficolta_dispensa()
    cat = {'versione_app': APP_VERSIONE,
           'generato': datetime.datetime.now().isoformat(timespec='minutes'),
           'moduli': {str(k): v for k, v in d.moduli.items()},
           'calendario': [{'giorno': g, 'argomento': a, 'obiettivo': o} for g, a, o in d.calendario],
           'avvisi': d.avvisi, 'quiz': [], 'orale': [], 'esercizi': [], 'problemi': [], 'debug': [],
           'eserciziario': bool(cartella_eserciziario())}
    # difficoltà 1..3 su ogni voce: dall'Eserciziario (nel .tex), da difficolta.json o dall'etichetta
    for q in d.quiz:
        cat['quiz'].append({'id': q['id'], 'modulo': q['modulo'], 'rif': q.get('modulo_rif'),
                            'liv': q.get('liv') or livelli.get(q['id'], 2),
                            'domanda': a_html(q['domanda']),
                            'opzioni': [html_in_linea(o) for o in q['opzioni']],
                            'giusta': q['giusta'], 'commento': a_html(q['commento'])})
    for o in d.orale:
        cat['orale'].append({'id': o['id'], 'modulo': o['modulo'], 'liv': o.get('liv') or livelli.get(o['id'], 2),
                             'domanda': html_in_linea(o['domanda']), 'risposta': a_html(o['risposta'])})
    for e in d.esercizi:
        sol = e['soluzione']
        files = [{'nome': f.split('/', 2)[-1] if len(sol.get('files', [])) > 1 else os.path.basename(f),
                  'contenuto': _leggi_rel(f) or ''} for f in sol.get('files', [])]
        cat['esercizi'].append({
            'id': e['id'], 'modulo': e['modulo'], 'tipo': e['tipo'], 'numero': e.get('numero'),
            'titolo': e['titolo'], 'difficolta': e['difficolta'], 'testo': a_html(e['testo']),
            'liv': e.get('liv') or (3 if e['tipo'] in ('lab', 'esame') else LIV_ETICHETTA.get(e['difficolta'], 2)),
            'partenza': _leggi_rel(e.get('partenza')),
            'soluzione': {'commento': a_html(sol.get('commento', '')), 'files': files,
                          'input': _leggi_rel(sol.get('input')), 'output': _leggi_rel(sol.get('output')),
                          'altre_uscite': [{'nome': os.path.basename(x), 'contenuto': _leggi_rel(x) or ''}
                                           for x in sol.get('altre_uscite', [])]}})
    for p in problemi:
        cat['problemi'].append({
            'id': p['id'], 'titolo': p['titolo'], 'categoria': p['categoria'], 'testo': a_html(p['testo']),
            'partenza': _leggi_rel(p['partenza']) or '', 'soluzione': _leggi_rel(p['soluzione']) or '',
            'esempio': next(({'input': _leggi_rel(t['input']), 'output': _leggi_rel(t['output'])}
                             for t in p['test'][:1]), None),
            'n_test': len(p['test'])})
    for b in sfide:
        cat['debug'].append({**b, 'domanda': html_in_linea(b['domanda']), 'spiegazione': a_html(b['spiegazione'])})
    return cat


def test_problema(pid):
    """I test (nascosti) di un problema di laboratorio: [(nome, input, output atteso)].
    Si leggono al momento della correzione: non stanno nel catalogo che arriva al JavaScript."""
    if not re.match(r'^p\d{2}$', pid or ''):
        return []
    if not cartella_eserciziario():
        return [tuple(t) for t in _TEST_COPIA.get(pid, [])]
    d = os.path.join(cartella_eserciziario(), 'codice', 'lab', 'test', pid)
    out = []
    for f in sorted(os.listdir(d)) if os.path.isdir(d) else []:
        if f.endswith('.txt') and os.path.isfile(os.path.join(d, f[:-4] + '.out')):
            with io.open(os.path.join(d, f), encoding='utf-8') as a, io.open(os.path.join(d, f[:-4] + '.out'), encoding='utf-8') as b:
                out.append((f[:-4], a.read(), b.read()))
    return out


# ---------------------------------------------------------------- la dispensa in PDF
PDF_VARIANTI = ('light', 'dark')


def file_pdf(variante, cartella=None):
    """dispensa-light.pdf / dispensa-dark.pdf della dispensa in uso, se esiste."""
    if variante not in PDF_VARIANTI:
        return None
    f = os.path.join(cartella or DISPENSA, 'dispensa-%s.pdf' % variante)
    return f if os.path.isfile(f) else None


def _indice_copia():
    try:
        with io.open(os.path.join(RISORSE, 'contenuti.json'), encoding='utf-8') as f:
            return (json.load(f).get('pdf') or {}).get('indice') or []
    except (OSError, ValueError):
        return []


def indice_pdf(cartella=None):
    """Segnalibri del PDF: [[livello, titolo, pagina], …] (capitoli = moduli, sezioni = le 8 parti).
    Si leggono con PyMuPDF quando c'è (sviluppo, costruzione dell'app) e si tengono in cache;
    l'eseguibile, che PyMuPDF non lo include, usa la cache o l'indice salvato nella copia dei contenuti."""
    pdf = file_pdf('light', cartella) or file_pdf('dark', cartella)
    if not pdf:
        return _indice_copia()
    chiave = '%s|%d|%d' % (os.path.abspath(pdf), os.path.getsize(pdf), int(os.path.getmtime(pdf)))
    cache = os.path.join(CACHE, 'indice-pdf.json')
    try:
        with io.open(cache, encoding='utf-8') as f:
            c = json.load(f)
        if c.get('chiave') == chiave:
            return c['indice']
    except (OSError, ValueError, KeyError):
        pass
    try:
        try:
            import pymupdf as mu
        except ImportError:
            import fitz as mu
        with mu.open(pdf) as d:
            indice = [[int(l), re.sub(r'\s+', ' ', str(t)).strip(), int(p)] for l, t, p, *_ in d.get_toc() if p > 0]
    except Exception:
        return _indice_copia()
    try:
        os.makedirs(CACHE, exist_ok=True)
        with io.open(cache, 'w', encoding='utf-8') as f:
            json.dump({'chiave': chiave, 'indice': indice}, f, ensure_ascii=False)
    except OSError:
        pass
    return indice


def info_pdf(cartella=None):
    return {'indice': indice_pdf(cartella), 'varianti': [v for v in PDF_VARIANTI if file_pdf(v, cartella)]}


def carica_catalogo(preferita=''):
    """Contenuti dalla dispensa se c'è, altrimenti dalla copia inclusa nell'app."""
    global DISPENSA
    trovata = trova_dispensa(preferita)
    errore = None
    if trovata:
        DISPENSA = trovata
        try:
            cat = costruisci_catalogo()
            cat['fonte'] = 'dispensa'
            cat['percorso'] = trovata
            cat['pdf'] = info_pdf(trovata)
            return cat
        except Exception as e:  # dispensa illeggibile: si usa la copia
            errore = str(e)
    copia = os.path.join(RISORSE, 'contenuti.json')
    if os.path.isfile(copia):
        with io.open(copia, encoding='utf-8') as f:
            cat = json.load(f)
        cat['fonte'] = 'copia'
        cat['percorso'] = None
        global _TEST_COPIA
        _TEST_COPIA = cat.pop('test_lab', None) or {}    # i test nascosti non vanno al JavaScript
        cat['pdf'] = {'indice': (cat.get('pdf') or {}).get('indice') or [], 'varianti': []}
        if errore:
            cat.setdefault('avvisi', []).append('Dispensa non leggibile: ' + errore)
        return cat
    raise RuntimeError('Non trovo né la dispensa né la copia dei contenuti.')


# =====================================================================
#  6. COMPILAZIONE PER L'INTERFACCIA
# =====================================================================
_RE_DIAG = re.compile(r'^(?:[A-Za-z]:)?[^:\n]*?\.(?:cpp|h|hpp|cc):(\d+):(\d+):\s*'
                      r'(fatal error|error|warning):\s*(.*)$', re.M)
_RE_ID = re.compile(r'^[A-Za-z0-9_-]{1,40}$')


def percorso_lavoro(id_):
    if not _RE_ID.match(id_ or ''):
        raise ValueError('identificativo non valido')
    return os.path.join(LAVORI, id_ + '.cpp')


def leggi_lavoro(id_):
    p = percorso_lavoro(id_)
    if not os.path.isfile(p):
        return None
    with io.open(p, encoding='utf-8', errors='replace') as f:
        return f.read()


def salva_lavoro(id_, codice):
    p = percorso_lavoro(id_)
    os.makedirs(LAVORI, exist_ok=True)
    with io.open(p, 'w', encoding='utf-8', newline='\n') as f:
        f.write(codice)


def esegui_codice(gpp, id_, codice, ingresso='', tempo_max=TEMPO_ESECUZIONE):
    """Compila ed esegue in una cartella usa e getta (cache dell'app), cancellata subito dopo."""
    salva_lavoro(id_, codice)
    cartella = nuova_cartella_esecuzione()
    try:
        return _esegui_codice(gpp, id_, ingresso, tempo_max, cartella)
    finally:
        rimuovi_cartella(cartella)


def _esegui_codice(gpp, id_, ingresso, tempo_max, cartella):
    sorgente = percorso_lavoro(id_)
    eseguibile = os.path.join(cartella, id_ + ('.exe' if os.name == 'nt' else '.out'))
    t0 = time.time()
    ok, msg = compila(gpp, sorgente, eseguibile)
    msg = msg.replace(os.path.join(LAVORI, ''), '').replace(LAVORI.replace('\\', '/') + '/', '')
    diag = []
    for m in _RE_DIAG.finditer(msg):
        diag.append({'riga': int(m.group(1)), 'colonna': int(m.group(2)),
                     'tipo': 'errore' if 'error' in m.group(3) else 'avviso', 'testo': m.group(4).strip()})
    ris = {'compilato': ok, 'messaggi': msg, 'diagnostica': diag[:60],
           'tempo_compilazione': round(time.time() - t0, 2)}
    if not ok:
        return ris
    if ingresso and not ingresso.endswith('\n'):
        ingresso += '\n'
    t0 = time.time()
    codice_uscita, out, err, nota = esegui(gpp, eseguibile, ingresso, tempo_max)
    ris.update({'uscita': codice_uscita, 'stdout': out or '', 'stderr': err or '',
                'nota': nota, 'tempo_esecuzione': round(time.time() - t0, 2), 'tempo_max': tempo_max})
    return ris


# ---------------------------------------------------------------- «Controlla memoria»
SPIEGA_MEMORIA = {
    'doppio_delete': 'lo stesso blocco è stato liberato due volte (doppio delete)',
    'delete_senza_quadre': 'blocco creato con new[] ma liberato con delete (servono le quadre: delete[])',
    'delete_quadre_su_new': 'blocco creato con new ma liberato con delete[]',
    'oltre_la_fine': 'qualcuno ha scritto oltre la fine del blocco (indice fuori dall\'array? un <= al posto di <?)',
    'scritto_dopo_delete': 'il blocco è stato modificato DOPO il delete (puntatore pendente usato ancora)',
}


def _sorgente_tracciato(codice):
    """Il codice dello studente con traccia_memoria.h inserito dopo l'ultimo #include;
    #line rimette i numeri di riga originali (errori e perdite indicano la riga vera)."""
    with io.open(os.path.join(RISORSE if os.path.isfile(os.path.join(RISORSE, 'traccia_memoria.h')) else QUI,
                              'traccia_memoria.h'), encoding='utf-8') as f:
        traccia = f.read()
    righe = codice.split('\n')
    ultimo = max([i for i, r in enumerate(righe) if r.lstrip().startswith('#include')], default=-1)
    prima, dopo = righe[:ultimo + 1], righe[ultimo + 1:]
    return '\n'.join(prima + [traccia, '#line %d "esercizio.cpp"' % (ultimo + 2)] + dopo)


def controlla_memoria(gpp, id_, codice, ingresso='', tempo_max=TEMPO_ESECUZIONE):
    """Compila con il tracciamento di new/delete (e, su Mac e Linux, AddressSanitizer +
    UndefinedBehaviorSanitizer), esegue e restituisce il bilancio della memoria."""
    percorso_lavoro(id_)                                   # valida l'identificativo
    cartella = nuova_cartella_esecuzione()
    try:
        sorgente = os.path.join(cartella, 'esercizio.cpp')
        with io.open(sorgente, 'w', encoding='utf-8', newline='\n') as f:
            f.write(_sorgente_tracciato(codice))
        eseguibile = os.path.join(cartella, 'esercizio' + ('.exe' if os.name == 'nt' else '.out'))
        base = [gpp, '-Wall', '-Wextra', '-std=c++17', '-g', '-O0', '-o', eseguibile, sorgente]
        sanitizer = []
        if os.name != 'nt':
            sanitizer = ['-fsanitize=address,undefined', '-fno-omit-frame-pointer']
        r = esegui_limitato(base[:1] + sanitizer + base[1:], tempo_max=TEMPO_COMPILAZIONE, limite=4 * LIMITE_OUTPUT,
                            cwd=cartella, env=ambiente_gpp(gpp))
        if sanitizer and r['codice'] != 0:                 # sanitizer non installati: si va senza
            sanitizer = []
            r = esegui_limitato(base, tempo_max=TEMPO_COMPILAZIONE, limite=4 * LIMITE_OUTPUT,
                                cwd=cartella, env=ambiente_gpp(gpp))
        msg = (r['out'] + r['err']).strip().replace(os.path.join(cartella, ''), '')
        ris = {'compilato': r['codice'] == 0, 'messaggi': msg, 'sanitizer': bool(sanitizer),
               'diagnostica': [{'riga': int(m.group(1)), 'colonna': int(m.group(2)),
                                'tipo': 'errore' if 'error' in m.group(3) else 'avviso', 'testo': m.group(4).strip()}
                               for m in _RE_DIAG.finditer(msg)][:60]}
        if not ris['compilato']:
            return ris
        env = ambiente_gpp(gpp)
        env['ASAN_OPTIONS'] = 'detect_leaks=0:abort_on_error=0'   # le perdite le conta il tracciamento
        if ingresso and not ingresso.endswith('\n'):
            ingresso += '\n'
        e = esegui_limitato([eseguibile], ingresso=ingresso, tempo_max=tempo_max, cwd=cartella, env=env,
                            memoria=None if sanitizer else LIMITE_MEMORIA)
        perdite, errori, bilancio, altro = {}, [], None, []
        for riga in (e['err'] or '').split('\n'):
            m = re.match(r'@@MEM@@ (\w+) (.*)$', riga.strip())
            if not m:
                altro.append(riga)
                continue
            parti = m.group(2).split()
            if m.group(1) == 'perso':
                b, rr, arr = int(parti[0]), int(parti[1]), parti[2] == '1'
                v = perdite.setdefault(rr, {'riga': rr, 'blocchi': 0, 'byte': 0, 'array': arr})
                v['blocchi'] += 1
                v['byte'] += b
            elif m.group(1) == 'errore':
                voce = {'tipo': parti[0], 'riga': int(parti[1]), 'testo': SPIEGA_MEMORIA.get(parti[0], parti[0])}
                if voce not in errori:
                    errori.append(voce)
            elif m.group(1) == 'bilancio':
                a, l, pb, pn, pi = (int(x) for x in parti[:5])
                bilancio = {'allocazioni': a, 'liberazioni': l, 'persi_byte': pb, 'persi_blocchi': pn, 'picco': pi}
        stderr = '\n'.join(altro).strip()
        asan = ''
        if 'Sanitizer' in stderr or 'runtime error' in stderr:
            righe = [x for x in stderr.split('\n') if 'ERROR' in x or 'runtime error' in x or 'esercizio.cpp' in x]
            asan = '\n'.join(righe[:12])
        nota = ''
        if e['scaduto']:
            nota = AVVISO_TEMPO % tempo_max
        elif bilancio is None:
            nota = ('Il programma si è interrotto prima della fine (crash): il bilancio della memoria '
                    'non è completo.' + (' ' + CODICI_USCITA.get(e['codice'], '') if e['codice'] in CODICI_USCITA else ''))
        ris.update({'uscita': e['codice'], 'stdout': e['out'], 'stderr': stderr, 'nota': nota, 'asan': asan,
                    'bilancio': bilancio, 'perdite': sorted(perdite.values(), key=lambda v: v['riga']),
                    'errori': errori})
        return ris
    finally:
        rimuovi_cartella(cartella)


# ---------------------------------------------------------------- simulazione di laboratorio
def valuta_laboratorio(gpp, consegne, tempo_max=TEMPO_ESECUZIONE):
    """consegne: [{'id': 'p03', 'codice': '...'}]. Ogni problema vale 30/numero problemi;
    i punti di un problema sono proporzionali ai test superati (il 01 è l'esempio visibile,
    gli altri erano nascosti). Lode: tutti i test, nessun avviso, nessuna perdita di memoria."""
    if not consegne:
        return {'errore': 'Nessun problema consegnato.'}
    peso = 30.0 / len(consegne)
    risultati, totale, perfetti = [], 0.0, True
    for c in consegne:
        pid = str(c.get('id', ''))
        test = test_problema(pid)
        codice = str(c.get('codice') or '')
        salva_lavoro('lab-' + pid, codice)
        voce = {'id': pid, 'peso': round(peso, 2), 'test': [], 'superati': 0, 'totale': len(test)}
        cartella = nuova_cartella_esecuzione()
        try:
            sorgente = os.path.join(cartella, 'esercizio.cpp')
            with io.open(sorgente, 'w', encoding='utf-8', newline='\n') as f:
                f.write(codice)
            exe = os.path.join(cartella, 'esercizio' + ('.exe' if os.name == 'nt' else '.out'))
            ok, msg = compila(gpp, sorgente, exe)
            msg = msg.replace(os.path.join(cartella, ''), '')
            voce['compilato'] = ok
            voce['messaggi'] = msg
            voce['avvisi'] = len(re.findall(r':\d+:\d+:\s*warning:', msg))
            if ok:
                for nome, ingresso, atteso in test:
                    codice_uscita, out, err, nota = esegui(gpp, exe, ingresso, tempo_max)
                    giusto = codice_uscita == 0 and normalizza_output(out) == normalizza_output(atteso)
                    voce['superati'] += giusto
                    voce['test'].append({'nome': nome, 'ok': giusto, 'visibile': nome == '01',
                                         'input': ingresso[:3000], 'atteso': atteso[:3000],
                                         'ottenuto': (out or '')[:3000], 'nota': nota})
        finally:
            rimuovi_cartella(cartella)
        if voce['compilato'] and test:
            m = controlla_memoria(gpp, 'lab-' + pid, codice, test[0][1], tempo_max)
            voce['memoria'] = {'bilancio': m.get('bilancio'), 'perdite': m.get('perdite', []),
                               'errori': m.get('errori', [])}
        punti = peso * voce['superati'] / voce['totale'] if voce['totale'] and voce.get('compilato') else 0.0
        voce['punti'] = round(punti, 1)
        totale += punti
        mem = voce.get('memoria') or {}
        if not (voce.get('compilato') and voce['superati'] == voce['totale'] and voce['avvisi'] == 0
                and not mem.get('perdite') and not mem.get('errori')):
            perfetti = False
        risultati.append(voce)
    voto = int(round(totale))
    return {'problemi': risultati, 'punti': round(totale, 1), 'voto': voto,
            'lode': perfetti and voto >= 30, 'superato': voto >= 18}


_RE_DIAG_FILE = re.compile(r'^(.*?):(\d+):(\d+):\s*(fatal error|error|warning):\s*(.*)$', re.M)


def controlla_sintassi(gpp, id_, codice):
    """Controllo «dal vivo» mentre si scrive: g++ -fsyntax-only (niente eseguibile, niente
    esecuzione). Su una copia a parte, così non tocca il file salvato. Restituisce solo
    i messaggi che riguardano il file dell'esercizio (non quelli dentro le librerie)."""
    percorso_lavoro(id_)                        # valida l'identificativo
    cartella = os.path.join(CACHE, 'controllo')
    os.makedirs(cartella, exist_ok=True)
    sorgente = os.path.join(cartella, id_ + '.cpp')
    with io.open(sorgente, 'w', encoding='utf-8', newline='\n') as f:
        f.write(codice)
    r = esegui_limitato([gpp, '-fsyntax-only', '-Wall', '-Wextra', '-std=c++17', '-fmax-errors=30', sorgente],
                        tempo_max=20, limite=4 * LIMITE_OUTPUT, env=ambiente_gpp(gpp), cwd=cartella)
    if r['scaduto'] or r['errore']:
        return {'ok': False, 'diagnostica': [], 'scaduto': True}
    diag, nome = [], os.path.normcase(os.path.abspath(sorgente))
    for m in _RE_DIAG_FILE.finditer(r['err'] or ''):
        if os.path.normcase(os.path.abspath(os.path.join(cartella, m.group(1)))) != nome:
            continue
        diag.append({'riga': int(m.group(2)), 'colonna': int(m.group(3)),
                     'tipo': 'errore' if 'error' in m.group(4) else 'avviso', 'testo': m.group(5).strip()})
    return {'ok': r['codice'] == 0, 'diagnostica': diag[:60]}


def confronta_output(atteso, ottenuto):
    a, b = normalizza_output(atteso or ''), normalizza_output(ottenuto or '')
    if a == b:
        return {'uguale': True, 'righe': []}
    righe = []
    for r in list(difflib.unified_diff(a, b, 'atteso', 'tuo', lineterm='', n=2))[2:500]:
        if r.startswith('@@'):
            m = re.match(r'@@ -(\d+)', r)
            righe.append({'tipo': 'sezione', 'testo': 'Dalla riga %s dell\'output atteso' % (m.group(1) if m else '?')})
        else:
            righe.append({'tipo': {'-': 'meno', '+': 'piu'}.get(r[:1], 'uguale'), 'testo': r[1:]})
    return {'uguale': False, 'righe': righe}


# =====================================================================
#  7. CARTELLA DI ESERCIZI PER VS CODE
# =====================================================================
#  Un file .cpp per esercizio, con la consegna in commento in testa, più
#  .vscode/tasks.json (Ctrl+Shift+B = compila con g++ -Wall -Wextra ed esegui).
#  I .cpp già esistenti NON vengono mai sovrascritti: dentro c'è il lavoro.
INIZIO_CONSEGNA = '// ======================== CONSEGNA ========================'
FINE_CONSEGNA = '// ===================== FINE DELLA CONSEGNA ====================='
LARGHEZZA = 92


def html_a_testo(h):
    """HTML della traccia -> testo semplice (codice e elenchi conservati)."""
    blocchi = []

    def salva(m):
        blocchi.append(html.unescape(re.sub(r'<[^>]+>', '', m.group(1))))
        return '\n\n\x05%d\x05\n\n' % (len(blocchi) - 1)
    t = re.sub(r'<pre[^>]*>(.*?)</pre>', salva, h or '', flags=re.S)
    t = re.sub(r'<div class="voce" style="--l:(\d+)"><span class="segno">(.*?)</span><span>(.*?)</span></div>',
               lambda m: '\x07' + '\x06' * int(m.group(1)) + m.group(2) + ' ' + m.group(3) + '\n', t, flags=re.S)
    t = re.sub(r'<br\s*/?>', '\n', t)
    t = re.sub(r'</p>|</div>', '\n\n', t)
    t = html.unescape(re.sub(r'<[^>]+>', '', t))
    return t, blocchi


def consegna_in_commento(e):
    import textwrap
    testo, blocchi = html_a_testo(e['testo'])
    righe = []
    for par in re.split(r'\n\s*\n', testo):
        par = par.strip('\n')
        if not par.strip():
            continue
        m = re.fullmatch(r'\s*\x05(\d+)\x05\s*', par)
        if m:
            righe += ['    ' + r if r.strip() else '' for r in blocchi[int(m.group(1))].rstrip('\n').split('\n')]
        else:
            for r in par.split('\n'):
                rientro = '    ' * r.count('\x06')
                e_voce = '\x07' in r
                r = re.sub(r'\s+', ' ', r.replace('\x06', '').replace('\x07', '')).strip()
                if not r:
                    continue
                voce = re.match(r'(\S{1,4}) ', r) if e_voce else None
                seguito = rientro + (' ' * (len(voce.group(1)) + 1) if voce else '')
                righe += textwrap.wrap(r, LARGHEZZA, initial_indent=rientro, subsequent_indent=seguito,
                                       break_long_words=False, break_on_hyphens=False) or ['']
        righe.append('')
    return righe


def _ascii(t):
    """Senza accenti né simboli: i nomi dei file devono piacere a g++ e a Code Runner."""
    import unicodedata
    t = unicodedata.normalize('NFKD', t).encode('ascii', 'ignore').decode('ascii')
    return re.sub(r'\s+', ' ', re.sub(r'[^A-Za-z0-9\- ]+', ' ', t)).strip()


def nome_file_vscode(e):
    # NIENTE SPAZI: Code Runner non mette tra virgolette $fileName e il comando si spezza
    titolo = _ascii(e['titolo'])
    if len(titolo) > 48:
        titolo = titolo[:48].rsplit(' ', 1)[0]
    titolo = titolo.replace(' ', '_')
    return '%s_%s.cpp' % (e['id'], titolo) if titolo else e['id'] + '.cpp'


def nome_cartella_modulo(cat, n):
    if n == 0 or str(n) not in cat['moduli']:
        return 'M15 Simulazione d esame'
    t = _ascii(cat['moduli'][str(n)])
    if len(t) > 50:
        t = t[:50].rsplit(' ', 1)[0]
    return 'M%02d %s' % (n, t)



# ---------------------------------------------------------------- consegne spiegate (file di VS Code)
# Ogni voce: (espressione regolare cercata nella traccia, spiegazione del TERMINE).
# Spiegano cosa la traccia chiede che esista, mai come si scrive: niente passi logici.
GLOSSARIO = [
    (r'\bclass[ei]?\b|\bclasse\b', 'classe', 'un tipo nuovo che metti insieme tu: dati (attributi) più le funzioni che li usano (metodi). Nel main ne crei degli oggetti.'),
    (r'\battribut', 'attributo', 'una variabile che sta DENTRO ogni oggetto della classe (ogni oggetto ha la sua copia). Se la traccia dice «privati», vanno sotto private:.'),
    (r'\bpriva', 'private / privato', 'accessibile solo dai metodi della classe stessa: il main non può leggerli né scriverli direttamente (darebbe errore di compilazione).'),
    (r'\bmetod', 'metodo', 'una funzione che appartiene alla classe e si chiama su un oggetto: oggetto.metodo(...).'),
    (r'\bcostruttor', 'costruttore', 'il metodo speciale con lo stesso nome della classe, senza tipo di ritorno, che parte da solo quando l\'oggetto nasce. «Con due parametri» = i valori arrivano tra le parentesi quando crei l\'oggetto.'),
    (r'costruttore di copia|copy constructor', 'costruttore di copia', 'il costruttore che riceve un oggetto dello stesso tipo (const Classe&) e ne crea uno nuovo uguale ma indipendente.'),
    (r'\bdistruttor', 'distruttore', 'il metodo ~NomeClasse() che parte da solo quando l\'oggetto muore: è lì che si restituisce la memoria presa con new.'),
    (r'\bsetter\b|\bset[A-Z]', 'setter', 'un metodo che CAMBIA un attributo privato dall\'esterno (setX(valore)); spesso controlla che il valore sia accettabile.'),
    (r'\bgetter\b|\bget[A-Z]', 'getter', 'un metodo che RESTITUISCE il valore di un attributo privato senza modificarlo (di solito è const).'),
    (r'\bconst\b', 'const', 'sul parametro: la funzione promette di non modificarlo; dopo le parentesi di un metodo: il metodo non modifica l\'oggetto.'),
    (r'\bstatic', 'static', 'su un attributo: una sola copia condivisa da tutti gli oggetti; su un metodo: si chiama sulla classe (Classe::metodo()) senza bisogno di un oggetto.'),
    (r'lista di inizializzazione|nella lista', 'lista di inizializzazione', 'la parte del costruttore dopo i due punti, prima del corpo: Classe(...) : a(..), b(..) { }. Gli attributi vengono inizializzati lì.'),
    (r'\boverloading|sovraccaric', 'overloading', 'più funzioni con lo STESSO nome ma parametri diversi: il compilatore sceglie quale chiamare guardando gli argomenti.'),
    (r'operator\s*<<|operatore di stampa', 'operator<<', 'serve a poter scrivere cout << oggetto; deve restituire lo stream (ostream&) così si possono concatenare più <<.'),
    (r'operator\s*\[\]', 'operator[]', 'fa funzionare la sintassi oggetto[i] sulla tua classe, come su un array.'),
    (r'operator\s*=(?!=)|operatore di assegnamento', 'operator=', 'l\'assegnamento a = b tra due oggetti GIÀ esistenti (diverso dal costruttore di copia, che crea un oggetto nuovo).'),
    (r'operator\s*==', 'operator==', 'definisce quando due oggetti della tua classe sono da considerare «uguali».'),
    (r'regola dei tre', 'Regola dei Tre', 'se la classe possiede memoria presa con new, servono insieme distruttore, costruttore di copia e operator=.'),
    (r'copia profonda|deep copy', 'copia profonda', 'la copia ha la SUA memoria con gli stessi valori: modificare la copia non tocca l\'originale.'),
    (r'\btemplate', 'template', 'codice scritto una volta per un tipo generico T: il compilatore lo ricrea per ogni tipo con cui lo usi (Lista<int>, Lista<string>...).'),
    (r'\bnew\b|dinamic', 'allocazione dinamica (new)', 'memoria chiesta durante l\'esecuzione, nello heap: resta finché non la restituisci tu con delete (delete[] per gli array).'),
    (r'\bpuntator', 'puntatore', 'una variabile che contiene un indirizzo di memoria; *p è la cosa puntata, p->campo il campo della cosa puntata.'),
    (r'\breference\b|riferimento|[A-Za-z>]&[ )]', 'reference (&)', 'un secondo nome per una variabile già esistente: passare per reference permette alla funzione di modificare l\'originale (o di non copiarlo, se const).'),
    (r'\barray\b|\bvettore\b', 'array', 'una fila di elementi dello stesso tipo, uno dopo l\'altro, indici da 0 a n-1.'),
    (r'\bnodo\b|\bnodi\b|\bNodo\b', 'nodo', 'il «vagone» di una struttura collegata: contiene un valore e uno o più puntatori ai nodi vicini.'),
    (r'lista concatenata|\bLista\b|\bnodi\b|liste? (doppi|semplic|circolar)', 'lista concatenata', 'una catena di nodi in cui ognuno conosce il successivo; la lista ricorda almeno la testa (il primo nodo).'),
    (r'\btesta\b', 'testa', 'il primo nodo della lista (o il puntatore a esso). Lista vuota = testa nulla (nullptr).'),
    (r'\bcoda\b|\bCoda\b', 'coda', 'in una lista: l\'ultimo nodo. Come struttura dati (queue): si inserisce da un lato e si estrae dall\'altro, il primo entrato è il primo a uscire (FIFO).'),
    (r'\bpila\b|\bPila\b|\bstack\b|\bpush\b|\bpop\b', 'pila (stack)', 'struttura in cui si aggiunge (push) e si toglie (pop) sempre dalla cima: l\'ultimo entrato è il primo a uscire (LIFO). top = guardare la cima senza togliere.'),
    (r'\bBST\b|albero binario di ricerca', 'BST', 'albero binario in cui, per ogni nodo, i valori a sinistra sono minori e quelli a destra maggiori (o uguali, se la traccia lo dice).'),
    (r'\balber', 'albero binario', 'struttura di nodi in cui ognuno ha al più due figli (sinistro e destro); la radice è il nodo in cima.'),
    (r'in-?order|simmetric', 'visita in-order', 'visita: sottoalbero sinistro, nodo, sottoalbero destro. In un BST stampa i valori in ordine crescente.'),
    (r'pre-?order|anticipat', 'visita pre-order', 'visita: prima il nodo, poi sinistro, poi destro.'),
    (r'post-?order|posticipat', 'visita post-order', 'visita: prima sinistro e destro, il nodo per ultimo.'),
    (r'\baltezza\b', 'altezza', 'il numero di livelli dell\'albero lungo il cammino più lungo dalla radice a una foglia (controlla nella traccia se l\'albero vuoto o la sola radice contano 0 o 1).'),
    (r'\bfoglia|\bfoglie', 'foglia', 'un nodo senza figli.'),
    (r'\bgraf', 'grafo', 'un insieme di nodi (vertici) collegati da archi; gli archi possono avere una direzione (grafo orientato) o un peso.'),
    (r'matrice di adiacenza', 'matrice di adiacenza', 'tabella n×n in cui la casella [i][j] dice se c\'è un arco dal vertice i al vertice j.'),
    (r'liste? di adiacenza', 'liste di adiacenza', 'per ogni vertice, la lista dei vertici raggiungibili con un arco.'),
    (r'\bBFS\b|in ampiezza', 'BFS', 'visita in ampiezza: prima i vicini diretti, poi i vicini dei vicini, livello per livello.'),
    (r'\bDFS\b|in profondità', 'DFS', 'visita in profondità: si va avanti finché si può, poi si torna indietro.'),
    (r'ricors', 'funzione ricorsiva', 'una funzione che chiama se stessa su un problema più piccolo; deve avere un caso base in cui si ferma.'),
    (r'eredit|deriv|sottoclass', 'ereditarietà', 'una classe derivata (class B : public A) riceve gli attributi e i metodi della classe base e può aggiungerne o ridefinirne.'),
    (r'\bvirtual|virtuale', 'metodo virtuale', 'un metodo che le derivate possono ridefinire; chiamato tramite un puntatore alla base, esegue la versione dell\'oggetto vero.'),
    (r'virtuale pur|astratt|= ?0', 'classe astratta', 'una classe con almeno un metodo virtuale puro (= 0): non se ne possono creare oggetti, serve da modello per le derivate.'),
    (r'polimorf', 'polimorfismo', 'usare oggetti di classi diverse attraverso lo stesso puntatore (o reference) alla classe base, ognuno con il proprio comportamento.'),
    (r'dynamic_cast', 'dynamic_cast', 'conversione controllata da puntatore alla base a puntatore a una derivata: se l\'oggetto non è di quel tipo, il risultato è nullptr.'),
    (r'typeid', 'typeid', 'dà il tipo reale di un oggetto durante l\'esecuzione (si confronta con typeid(Classe)).'),
    (r'eccezion|\bthrow\b|\btry\b|\bcatch\b', 'eccezione', 'un errore che si «lancia» con throw e si «cattura» con try { } catch (...) { }; se nessuno la cattura il programma termina.'),
    (r'\bsrand\b|\brand\b|casual', 'numeri casuali (rand)', 'rand() dà un intero pseudo-casuale; srand(seme) fissa da dove parte la sequenza: con lo stesso seme esce sempre la stessa sequenza.'),
    (r'ordin', 'ordinare', 'mettere gli elementi in ordine (crescente se non è detto altro); controlla nella traccia rispetto a quale campo.'),
    (r'ricerca binaria|dicotom', 'ricerca binaria', 'cerca in un array GIÀ ordinato guardando il centro e scartando metà ogni volta.'),
    (r'\bcomplessit|\bO\(', 'complessità', 'quanti passi fa l\'algoritmo al crescere dei dati (O(n), O(n²), ...). Se la traccia la chiede, va rispettata, non basta che il risultato sia giusto.'),
    (r'namespace', 'namespace', 'un «cognome» per i nomi: nomeSpazio::funzione distingue due funzioni con lo stesso nome.'),
    (r'getline', 'getline', 'legge un\'intera riga di testo (spazi compresi), a differenza di cin >> che si ferma al primo spazio.'),
    (r'stringstream', 'stringstream', 'uno stream che legge da (o scrive su) una string invece che da tastiera o schermo.'),
    (r'\bstampa|\bstampare|\bstampi\b', 'stampare', 'scrivere sullo schermo con cout. Se la traccia mostra un formato (parentesi, virgole, a capo), va riprodotto uguale.'),
    (r'\blegge|\bleggere|da tastiera|da input', 'leggere da input', 'il programma riceve i dati con cin; per provarlo usa il task «con l\'input di prova» (Ctrl+Shift+P → Run Task).'),
    (r'restituisc|ritorna', 'restituire', 'il valore che la funzione dà indietro con return (il tipo è quello scritto prima del nome della funzione); è diverso da stamparlo.'),
    (r'\[\s*\w+\s*,\s*\w+\s*\]', 'intervallo [a, b]', 'tutti i valori x con a <= x <= b: gli estremi sono COMPRESI (a meno che la traccia dica diversamente).'),
    (r'k-esim', 'k-esimo', 'l\'elemento in posizione k contando da 1 (il 1-esimo è il primo, il più piccolo se si parla di ordine): controlla nell\'output d\'esempio.'),
    (r'sottoalber', 'sottoalbero', 'un nodo con tutti i suoi discendenti: è a sua volta un albero (può anche essere vuoto).'),
    (r'in loco|in-place|in place', 'in loco', 'senza copiare la struttura e senza creare nodi nuovi: si cambiano solo i collegamenti (o i valori) che ci sono già.'),
    (r'O\(1\)', 'O(1)', 'tempo costante: il numero di passi non deve dipendere da quanti elementi ci sono (quindi niente scorrimento di tutta la struttura).'),
    (r'= ?delete', '= delete', 'dichiara una funzione «vietata»: chi prova a usarla ottiene un errore di compilazione.'),
    (r'puntatore a funzione|\(\*\w+\)\(', 'puntatore a funzione', 'un parametro che riceve una funzione da chiamare: si passa il nome della funzione senza parentesi.'),
]


def _frasi(testo):
    """Divide un paragrafo in frasi, senza spezzare numeri (2.5), chiamate (p.x) o abbreviazioni."""
    pezzi = re.split(r'(?<=[.;!?])\s+(?=[A-ZÀ-ÚÈÉ«(\"])', testo)
    return [p.strip() for p in pezzi if p.strip()]


def spiegazione_consegna(e):
    """Righe (senza //) che spiegano la consegna: richieste numerate, nomi da usare, glossario,
    output atteso. Mai il procedimento: solo cosa si chiede."""
    import textwrap
    testo, blocchi = html_a_testo(e['testo'])
    w = lambda r, rientro='    ', seguito='       ': textwrap.wrap(r, LARGHEZZA, initial_indent=rientro, subsequent_indent=seguito,
                                                                break_long_words=False, break_on_hyphens=False)
    out = ['-' * 30 + ' LA CONSEGNA SPIEGATA ' + '-' * 30, '']

    # 1. richieste numerate (solo il testo, i blocchi di codice restano nella consegna sopra)
    richieste = []
    for par in re.split(r'\n\s*\n', testo):
        par = re.sub(r'\s+', ' ', par.replace('\x06', '').replace('\x07', '')).strip()
        if not par or re.fullmatch(r'\x05\d+\x05', par):
            continue
        par = re.sub(r'\x05\d+\x05', '(vedi il codice sopra)', par)
        richieste += _frasi(par)
    if richieste:
        out += ['COSA TI CHIEDE, UNA COSA ALLA VOLTA (spunta ogni punto quando il tuo programma lo fa):']
        for i, r in enumerate(richieste, 1):
            out += w('[%2d] %s' % (i, r), '    ', '         ')
        out += ['']

    # 2. nomi che compaiono in codice nella traccia: vanno scritti identici
    nomi = []
    for n in re.findall(r'<code>(.*?)</code>', e['testo'] or '', flags=re.S):
        n = html.unescape(re.sub(r'<[^>]+>', '', n)).strip()
        if n and n not in nomi and len(n) <= 60:
            nomi.append(n)
    if nomi:
        out += ['NOMI DA USARE IDENTICI (maiuscole, parametri e tipi compresi):']
        out += w(', '.join(nomi))
        out += ['    Se un nome è scritto con i parametri, la firma del tuo metodo deve essere quella.', '']

    # 3. glossario: solo i termini presenti in questa traccia
    sorgente = testo + ' ' + ' '.join(blocchi) + ' ' + e.get('titolo', '')
    visti, gloss = set(), []
    for rx, nome, spiega in GLOSSARIO:
        if nome not in visti and re.search(rx, sorgente, flags=re.I if not re.search(r'[A-Z]', rx.replace('\\b', '')) else 0):
            visti.add(nome)
            gloss.append((nome, spiega))
    if gloss:
        out += ['PAROLE DELLA TRACCIA, SPIEGATE (cosa significano, non come si fanno):']
        for nome, spiega in gloss[:12]:
            out += w('- %s: %s' % (nome, spiega), '    ', '      ')
        out += ['']

    # 4. che cosa deve succedere: input e output della soluzione
    sol = e.get('soluzione') or {}
    if sol.get('output'):
        uscita = sol['output'].rstrip('\n').split('\n')
        out += ['COME CAPISCI DI AVERE FINITO: con ' + ('l\'input di prova' if sol.get('input') else 'il main che scrivi tu')
                + ', il programma della soluzione stampa questo:']
        out += ['    | ' + r for r in uscita[:22]]
        if len(uscita) > 22:
            out += ['    | ... (altre %d righe: le vedi nella scheda «Confronto» dell\'app)' % (len(uscita) - 22)]
        out += w('Le frasi e gli spazi possono essere diversi se la traccia non li impone; i VALORI devono tornare. '
                 'Se usi rand() o typeid i numeri e i nomi possono cambiare.', '    ', '    ') + ['']
    elif not sol.get('input'):
        out += ['COME CAPISCI DI AVERE FINITO: la traccia non ha un output fisso. Scrivi nel main delle prove',
                'che mostrino ogni richiesta qui sopra funzionante (stampa prima e dopo ogni operazione).', '']

    # 5. avvertenze legate al tipo di esercizio
    avvisi = []
    if e.get('tipo') == 'lab' or e.get('tipo') == 'esame':
        avvisi.append('È un laboratorio: gli step vanno fatti in ordine e il programma deve compilare alla fine di OGNI step.')
    if e.get('tipo') == 'pattern':
        avvisi.append('È un pattern: l\'obiettivo è riscriverlo a memoria, senza guardare la dispensa.')
    if (e.get('modulo') or 0) >= 11 or e.get('tipo') in ('lab', 'esame'):
        avvisi.append('Niente STL (vector, list, stack, queue, algorithm): le strutture si scrivono da zero con new e delete.')
    avvisi.append('Compila spesso (Ctrl+Shift+B) e leggi anche gli avvisi (warning): spesso indicano un errore vero.')
    out += ['ATTENZIONE:'] + [r for a in avvisi for r in w('- ' + a, '    ', '      ')] + ['']
    return out


def contenuto_file_vscode(cat, e):
    sol = e['soluzione']
    tipo = {'lab': 'Laboratorio a step', 'pattern': 'Pattern da riscrivere a memoria',
            'esame': 'Simulazione d\'esame'}.get(e['tipo'], 'Esercizio %s' % (e.get('numero') or ''))
    modulo = 'Modulo %d - %s' % (e['modulo'], cat['moduli'].get(str(e['modulo']), '')) if e['modulo'] else 'Esame'
    c = [INIZIO_CONSEGNA, '', modulo, '%s  |  difficoltà: %s' % (tipo.strip(), e['difficolta']), '',
         e['titolo'].upper(), '']
    c += consegna_in_commento(e)
    if sol.get('input'):
        c += ['INPUT DI PROVA (da tastiera; il task «con l\'input di prova» lo inserisce da solo):']
        c += ['    ' + r for r in sol['input'].rstrip('\n').split('\n')] + ['']
    c += spiegazione_consegna(e)
    c += ['COME CONSEGNARE: Ctrl+Shift+B compila ed esegue. Quando funziona, nell\'Allenatore',
          'apri questo esercizio e premi «Importa da VS Code» (oppure Ctrl+A, Ctrl+C e incolla).',
          'L\'output atteso è nella scheda «Confronto» dell\'app.']
    righe = [('// ' + r).rstrip() for r in c[1:]]
    if e.get('partenza'):   # esercizi dell'Eserciziario: si parte dal codice con le firme già scritte
        return '\n'.join([INIZIO_CONSEGNA] + righe + [FINE_CONSEGNA, '']) + e['partenza']
    return '\n'.join([INIZIO_CONSEGNA] + righe + [FINE_CONSEGNA, '',
                     '#include <iostream>', 'using namespace std;', '', 'int main() {', '    ',
                     '    return 0;', '}', ''])


def togli_consegna(codice):
    """Toglie il blocco della consegna (se c'è) dal codice importato da VS Code."""
    i, j = codice.find(INIZIO_CONSEGNA), codice.find(FINE_CONSEGNA)
    if i < 0 or j < i:
        return codice
    return (codice[:i] + codice[j + len(FINE_CONSEGNA):]).lstrip('\r\n')


def cartella_vscode_predefinita(cat):
    if cat.get('fonte') == 'dispensa' and cat.get('percorso'):
        return os.path.join(os.path.dirname(os.path.normpath(cat['percorso'])), 'Esercizi VS Code')
    return os.path.join(os.path.expanduser('~'), 'Documents', 'Esercizi Prog2 VS Code')


def _tasks_vscode_mac(gpp):
    exe = "${workspaceFolder}/.build/${fileBasenameNoExtension}"
    inp = "${workspaceFolder}/.input/${fileBasenameNoExtension}.txt"
    presenta = {'echo': False, 'reveal': 'always', 'focus': True, 'panel': 'shared',
                'clear': True, 'showReuseMessage': False}
    opzioni = {'cwd': '${fileDirname}'}
    return {'version': '2.0.0', 'tasks': [
        {'label': 'Compila', 'type': 'process', 'command': gpp or 'g++',
         'args': ['-Wall', '-Wextra', '-std=c++17', '-g', '${file}', '-o', exe],
         'options': opzioni, 'problemMatcher': ['$gcc'], 'presentation': dict(presenta, focus=False)},
        {'label': 'Compila ed esegui', 'type': 'shell', 'dependsOn': 'Compila',
         'command': '"%s"' % exe, 'options': opzioni, 'problemMatcher': [],
         'group': {'kind': 'build', 'isDefault': True}, 'presentation': presenta},
        {'label': 'Compila ed esegui con l\'input di prova', 'type': 'shell', 'dependsOn': 'Compila',
         'command': 'if [ -f "%s" ]; then "%s" < "%s"; else echo "Questo esercizio non ha un input di prova."; "%s"; fi'
                    % (inp, exe, inp, exe),
         'options': opzioni, 'problemMatcher': [], 'group': 'build', 'presentation': presenta}]}


def _tasks_vscode(gpp):
    if MAC:
        return _tasks_vscode_mac(gpp)
    gpp = gpp or 'g++'
    bin_ = os.path.dirname(gpp) if os.path.isabs(gpp) else ''
    exe = "${workspaceFolder}\\.build\\${fileBasenameNoExtension}.exe"
    inp = "${workspaceFolder}\\.input\\${fileBasenameNoExtension}.txt"
    utf8 = '[Console]::OutputEncoding = [Text.Encoding]::UTF8; '
    shell = {'executable': 'powershell.exe', 'args': ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command']}
    opzioni = {'cwd': '${fileDirname}', 'shell': shell}
    if bin_:
        opzioni['env'] = {'PATH': bin_ + ';${env:PATH}'}
    presenta = {'echo': False, 'reveal': 'always', 'focus': True, 'panel': 'shared',
                'clear': True, 'showReuseMessage': False}
    return {'version': '2.0.0', 'tasks': [
        {'label': 'Compila', 'type': 'process', 'command': gpp,
         'args': ['-Wall', '-Wextra', '-std=c++17', '-g', '${file}', '-o', exe],
         'options': {k: v for k, v in opzioni.items() if k != 'shell'},
         'problemMatcher': ['$gcc'], 'presentation': dict(presenta, focus=False)},
        {'label': 'Compila ed esegui', 'type': 'shell', 'dependsOn': 'Compila',
         'command': utf8 + "& '%s'" % exe, 'options': opzioni, 'problemMatcher': [],
         'group': {'kind': 'build', 'isDefault': True}, 'presentation': presenta},
        {'label': 'Compila ed esegui con l\'input di prova', 'type': 'shell', 'dependsOn': 'Compila',
         'command': utf8 + "if (Test-Path -LiteralPath '%s') { Get-Content -LiteralPath '%s' | & '%s' } "
                           "else { Write-Host 'Questo esercizio non ha un input di prova.'; & '%s' }"
                           % (inp, inp, exe, exe),
         'options': opzioni, 'problemMatcher': [], 'group': 'build', 'presentation': presenta}]}


LEGGIMI_VSCODE = """ESERCIZI DELL'ALLENATORE PROG2 PER VS CODE
==========================================

Ogni cartella è un modulo, ogni file .cpp un esercizio: la consegna è scritta
nel commento in testa al file. Scrivi la soluzione sotto il commento.

  ▷ (Code Runner) compila con g++ -Wall -Wextra ed esegue nel terminale, come sempre.
                 I nomi dei file non hanno spazi apposta: Code Runner non li sopporta.
  Ctrl+Shift+B   compila (g++ -Wall -Wextra -std=c++17) ed esegue il file aperto.
                 Gli errori compaiono nel pannello «Problemi» (Ctrl+Shift+M).
  Terminale > Esegui attività… > «Compila ed esegui con l'input di prova»
                 esegue il programma dandogli in ingresso l'input di prova.

Per consegnare: nell'Allenatore apri lo stesso esercizio e premi «Importa da
VS Code» (oppure copia tutto il file e incollalo nell'editor dell'app). Poi
Esegui e guarda la scheda «Confronto».

Il numero davanti al nome del file (es. m11-e03) è lo stesso dell'app.
Rigenerare la cartella dall'app non tocca i file che esistono già: per
ricominciare un esercizio da zero cancella il suo file e rigenera.
"""


def crea_cartella_vscode(cat, cartella, gpp=None):
    """Crea (o completa) la cartella. Restituisce {'cartella', 'nuovi', 'esistenti'}."""
    nuovi = esistenti = 0
    os.makedirs(os.path.join(cartella, '.vscode'), exist_ok=True)
    os.makedirs(os.path.join(cartella, '.build'), exist_ok=True)
    os.makedirs(os.path.join(cartella, '.input'), exist_ok=True)

    def scrivi(rel, testo):
        with io.open(os.path.join(cartella, rel), 'w', encoding='utf-8', newline='\n') as f:
            f.write(testo)
    scrivi('.vscode/tasks.json', json.dumps(_tasks_vscode(gpp), ensure_ascii=False, indent=2))
    impostazioni = {'files.encoding': 'utf8', 'files.eol': '\n',
                    'files.exclude': {'.build': True, '.input': True, '**/*.exe': True},
                    'C_Cpp.default.cppStandard': 'c++17',
                    'C_Cpp.default.intelliSenseMode': 'macos-clang-arm64' if MAC else 'windows-gcc-x64',
                    'editor.rulers': [LARGHEZZA + 3],
                    # Code Runner (il ▷ in alto): stesso schema del suo comando predefinito, così
                    # funziona sia in PowerShell sia nel Prompt; in più gli avvisi come all'esame
                    'code-runner.executorMap': {'cpp': 'cd $dir && g++ -Wall -Wextra -std=c++17 $fileName '
                                                       '-o $fileNameWithoutExt && $dir$fileNameWithoutExt'},
                    'code-runner.runInTerminal': True, 'code-runner.saveFileBeforeRun': True,
                    'code-runner.clearPreviousOutput': True, 'code-runner.ignoreSelection': True}
    if gpp:
        impostazioni['C_Cpp.default.compilerPath'] = gpp
    scrivi('.vscode/settings.json', json.dumps(impostazioni, ensure_ascii=False, indent=2))
    scrivi('.vscode/extensions.json', json.dumps({'recommendations': ['ms-vscode.cpptools']}, indent=2))
    scrivi('LEGGIMI.txt', LEGGIMI_VSCODE)
    for f in os.listdir(os.path.join(cartella, '.input')):      # gli input si riscrivono sempre
        os.remove(os.path.join(cartella, '.input', f))
    for e in cat['esercizi']:
        rel = os.path.join(nome_cartella_modulo(cat, e['modulo']), nome_file_vscode(e))
        dest = os.path.join(cartella, rel)
        base = os.path.splitext(os.path.basename(rel))[0]
        if e['soluzione'].get('input'):
            scrivi(os.path.join('.input', base + '.txt'), e['soluzione']['input'])
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        vecchio = trova_file_vscode(cartella, e['id'])
        if vecchio:
            esistenti += 1
            if os.path.normcase(vecchio) != os.path.normcase(dest) and not os.path.exists(dest):
                os.replace(vecchio, dest)        # vecchio nome (con spazi/accenti): si sposta, il lavoro resta
                vecchio_exe = os.path.splitext(vecchio)[0] + '.exe'
                if os.path.isfile(vecchio_exe):
                    os.remove(vecchio_exe)
            continue
        scrivi(rel, contenuto_file_vscode(cat, e))
        nuovi += 1
    for sotto in os.listdir(cartella):                          # cartelle dei vecchi nomi rimaste vuote
        p = os.path.join(cartella, sotto)
        # SICUREZZA: si toccano solo le cartelle dei moduli (M01 ..), mai altre cartelle dell'utente
        if sotto.startswith('.') or not os.path.isdir(p) or not re.match(r'^M\d\d ', sotto):
            continue
        contenuto = os.listdir(p)
        if all(x.lower().endswith('.exe') and os.path.isfile(os.path.join(p, x)) for x in contenuto):
            for x in contenuto:
                os.remove(os.path.join(p, x))
            os.rmdir(p)
    return {'cartella': cartella, 'nuovi': nuovi, 'esistenti': esistenti}


def trova_file_vscode(cartella, id_):
    """Il file dell'esercizio, cercato per prefisso (il titolo può cambiare)."""
    if not _RE_ID.match(id_ or '') or not os.path.isdir(cartella):
        return None
    for sotto in sorted(os.listdir(cartella)):
        p = os.path.join(cartella, sotto)
        if sotto.startswith('.') or not os.path.isdir(p):
            continue
        for f in sorted(os.listdir(p)):
            if f.endswith('.cpp') and (f == id_ + '.cpp' or f.startswith(id_ + '_') or f.startswith(id_ + ' ')):
                return os.path.join(p, f)
    return None


def trova_vscode():
    if MAC:
        for app in ('/Applications', os.path.expanduser('~/Applications')):
            c = os.path.join(app, 'Visual Studio Code.app', 'Contents', 'Resources', 'app', 'bin', 'code')
            if os.path.isfile(c):
                return c
    for c in (shutil.which('code'),
              os.path.join(os.environ.get('LOCALAPPDATA', ''), 'Programs', 'Microsoft VS Code', 'bin', 'code.cmd'),
              r'C:\Program Files\Microsoft VS Code\bin\code.cmd'):
        if c and os.path.isfile(c):
            return c
    return None


def apri_in_vscode(cartella, file=None):
    code = trova_vscode()
    if not code:
        return False
    # SICUREZZA: code.cmd passerebbe da cmd.exe (shell=True), dove un percorso con & o %
    # diventerebbe un comando: si lancia direttamente Code.exe, che sta due cartelle sopra
    if code.lower().endswith('.cmd'):
        exe = os.path.normpath(os.path.join(os.path.dirname(code), '..', 'Code.exe'))
        if not os.path.isfile(exe):
            return False
        code = exe
    argomenti = [code, cartella] + ([file] if file else [])
    subprocess.Popen(argomenti, creationflags=NO_FINESTRA)
    return True


# =====================================================================
#  8. VERIFICA DA RIGA DI COMANDO
# =====================================================================
def _verifica():
    cat = carica_catalogo()
    print('Fonte:', cat['fonte'], cat.get('percorso'))
    print('Moduli:', len([k for k in cat['moduli'] if k != '0']), '| quiz:', len(cat['quiz']),
          '| orale:', len(cat['orale']), '| esercizi:', len(cat['esercizi']),
          '| giorni del piano:', len(cat['calendario']))
    for a in cat['avvisi']:
        print('AVVISO:', a)
    residui = 0
    testi = []
    for q in cat['quiz']:
        testi += [(q['id'], q['domanda']), (q['id'], q['commento'])] + [(q['id'], o) for o in q['opzioni']]
    testi += [(o['id'], o['risposta']) for o in cat['orale']]
    testi += [(e['id'], e['testo']) for e in cat['esercizi']]
    for id_, t in testi:
        t = re.sub(r'<pre.*?</pre>', '', t, flags=re.S)
        if re.search(r'\\(?!n)[a-zA-Z]{2,}|[\x00-\x08\x0e-\x1f]', t):
            residui += 1
            print('Residuo in', id_, ':', t[:100])
    senza = [e['id'] for e in cat['esercizi'] if not e['soluzione']['files']
             or not all(f['contenuto'] for f in e['soluzione']['files'])]
    print('Esercizi senza soluzione:', senza or 'nessuno')
    print('Testi con residui:', residui)
    return residui


if __name__ == '__main__':
    if '--copia' in sys.argv:
        destinazione = sys.argv[sys.argv.index('--copia') + 1]
        cat = carica_catalogo()
        if cat['fonte'] != 'dispensa':
            sys.exit('Dispensa non trovata: copia non creata.')
        for k in ('fonte', 'percorso'):
            cat.pop(k, None)
        with io.open(destinazione, 'w', encoding='utf-8') as f:
            json.dump(cat, f, ensure_ascii=False, separators=(',', ':'))
        print('Copia dei contenuti scritta in', destinazione, '(%d KB)' % (os.path.getsize(destinazione) // 1024))
    else:
        sys.exit(1 if _verifica() else 0)
