#!/usr/bin/env python3
"""Verifica TUTTO il codice dell'Eserciziario (compilato con g++ -Wall -Wextra ed eseguito):
  codice/mNN/esKK.cpp      soluzioni: output reale in codice/mNN/output/esKK.txt
                           (input da codice/mNN/input/esKK.txt se esiste)
  codice/mNN/start/*.cpp   codici di partenza: devono compilare
  codice/mNN/quiz/*.cpp    frammenti dei quiz: compilati ed eseguiti, output in quiz/output/
  codice/lab/pNN.cpp       soluzioni di laboratorio: output atteso di ogni test in test/pNN/NN.out
  codice/lab/pNN-start.cpp devono compilare e NON superare tutti i test
  codice/debug/bNN.cpp     sfide di debug: devono compilare (tranne quelle con «// NON COMPILA» in testa)
Uso: python verifica.py [m11 lab debug ...]"""
import os
import re
import subprocess
import sys
import tempfile

QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(QUI, '..', 'Allenatore'))
try:
    import motore as M
    GPP = M.trova_gpp()
except Exception:
    M, GPP = None, 'g++'
TMP = tempfile.mkdtemp(prefix='eserciziario-')
problemi = 0


def pulisci(t):
    return '\n'.join(r.rstrip().expandtabs(8) for r in t.replace('\r\n', '\n').split('\n')).rstrip('\n') + '\n'


def compila(sorgente, nome):
    exe = os.path.join(TMP, nome + '.exe')
    r = subprocess.run([GPP, '-Wall', '-Wextra', '-std=c++17', '-g', sorgente, '-o', exe],
                       capture_output=True, text=True, encoding='utf-8', errors='replace')
    return (exe if r.returncode == 0 else None), (r.stdout + r.stderr).strip()


def esegui(exe, ingresso=''):
    r = subprocess.run([exe], input=ingresso, capture_output=True, text=True, encoding='utf-8',
                       errors='replace', timeout=10)
    return r.returncode, pulisci(r.stdout + r.stderr)


def segnala(msg):
    global problemi
    problemi += 1
    print('PROBLEMA:', msg)


def modulo(m):
    base = os.path.join(QUI, 'codice', m)
    os.makedirs(os.path.join(base, 'output'), exist_ok=True)
    for f in sorted(os.listdir(base)):
        if not re.match(r'es\d+\.cpp$', f):
            continue
        nome = f[:-4]
        exe, msg = compila(os.path.join(base, f), m + nome)
        if not exe:
            segnala('%s/%s non compila\n%s' % (m, f, msg)); continue
        if msg:
            segnala('%s/%s avvisi\n%s' % (m, f, msg))
        inp = os.path.join(base, 'input', nome + '.txt')
        rc, out = esegui(exe, open(inp, encoding='utf-8').read() if os.path.isfile(inp) else '')
        open(os.path.join(base, 'output', nome + '.txt'), 'w', encoding='utf-8', newline='\n').write(out)
        print('ok  %s/%s%s' % (m, f, '' if rc == 0 else '  (uscita %d)' % rc))
    st = os.path.join(base, 'start')
    for f in sorted(os.listdir(st)) if os.path.isdir(st) else []:
        exe, msg = compila(os.path.join(st, f), m + 'start' + f[:-4])
        if not exe:
            segnala('%s/start/%s non compila\n%s' % (m, f, msg))
        else:
            print('ok  %s/start/%s compila%s' % (m, f, ' (con avvisi)' if msg else ''))
    qz = os.path.join(base, 'quiz')
    if os.path.isdir(qz):
        os.makedirs(os.path.join(qz, 'output'), exist_ok=True)
        for f in sorted(x for x in os.listdir(qz) if x.endswith('.cpp')):
            testa = open(os.path.join(qz, f), encoding='utf-8').readline()
            if 'NON COMPILA' in testa:
                exe, msg = compila(os.path.join(qz, f), m + 'q' + f[:-4])
                if exe:
                    segnala('%s/quiz/%s doveva NON compilare' % (m, f))
                else:
                    print('ok  %s/quiz/%s non compila, come previsto' % (m, f))
                continue
            if 'SOLO FRAMMENTO' in testa:
                continue
            exe, msg = compila(os.path.join(qz, f), m + 'q' + f[:-4])
            if not exe:
                segnala('%s/quiz/%s non compila\n%s' % (m, f, msg)); continue
            rc, out = esegui(exe)
            open(os.path.join(qz, 'output', f[:-4] + '.txt'), 'w', encoding='utf-8', newline='\n').write(out)
            print('ok  %s/quiz/%s -> %s' % (m, f, out.strip().replace('\n', ' | ')[:70]))


def laboratorio():
    base = os.path.join(QUI, 'codice', 'lab')
    for f in sorted(x for x in os.listdir(base) if re.match(r'p\d+\.cpp$', x)):
        pid = f[:-4]
        exe, msg = compila(os.path.join(base, f), pid)
        if not exe or msg:
            segnala('lab/%s: %s' % (f, msg or 'non compila')); continue
        dt = os.path.join(base, 'test', pid)
        casi = sorted(x for x in os.listdir(dt) if x.endswith('.txt'))
        for c in casi:
            rc, out = esegui(exe, open(os.path.join(dt, c), encoding='utf-8').read())
            if rc != 0:
                segnala('lab/%s test %s: uscita %d' % (pid, c, rc))
            open(os.path.join(dt, c[:-4] + '.out'), 'w', encoding='utf-8', newline='\n').write(out)
        start = os.path.join(base, pid + '-start.cpp')
        exe2, msg2 = compila(start, pid + 'start')
        if not exe2:
            segnala('lab/%s-start non compila\n%s' % (pid, msg2)); continue
        superati = 0
        for c in casi:
            try:
                _, out = esegui(exe2, open(os.path.join(dt, c), encoding='utf-8').read())
            except subprocess.TimeoutExpired:
                out = ''
            superati += out == open(os.path.join(dt, c[:-4] + '.out'), encoding='utf-8').read()
        print('ok  lab/%s: %d test, codice di partenza %s, ne supera %d' % (pid, len(casi), 'con avvisi' if msg2 else 'pulito', superati))
        if superati == len(casi):
            segnala('lab/%s: il codice di partenza supera già tutti i test' % pid)


def debug():
    base = os.path.join(QUI, 'codice', 'debug')
    for f in sorted(x for x in os.listdir(base) if x.endswith('.cpp')):
        testa = open(os.path.join(base, f), encoding='utf-8').readline()
        exe, msg = compila(os.path.join(base, f), 'dbg' + f[:-4])
        if 'NON COMPILA' in testa:
            if exe:
                segnala('debug/%s doveva NON compilare' % f)
            else:
                print('ok  debug/%s non compila, come previsto' % f)
        elif not exe:
            segnala('debug/%s non compila\n%s' % (f, msg))
        else:
            print('ok  debug/%s compila%s' % (f, ' (avvisi: %s)' % msg.splitlines()[0][:80] if msg else ''))


scelti = sys.argv[1:] or sorted(d for d in os.listdir(os.path.join(QUI, 'codice')) if re.match(r'm\d\d$', d)) + ['lab', 'debug']
print('Compilatore:', GPP)
for s in scelti:
    if s == 'lab':
        laboratorio()
    elif s == 'debug':
        debug()
    else:
        modulo(s)
print('Problemi:', problemi)
sys.exit(1 if problemi else 0)
