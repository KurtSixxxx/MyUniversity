#!/usr/bin/env python3
"""Scrive gli INPUT dei test della simulazione di laboratorio (codice/lab/test/<id>/NN.txt).
Gli output attesi NON si scrivono a mano: li produce verifica.py eseguendo la soluzione.
Il test 01 è l'esempio visibile durante la prova; gli altri sono nascosti.
Uso: python genera_test.py"""
import os
import random

QUI = os.path.dirname(os.path.abspath(__file__))
TEST = {}

# ---------------------------------------------------------------- P01 garage polimorfico
TEST['p01'] = [
    "3\nA AB123CD 2015 1400\nM MO001ZZ 2020 600\nA XY987KL 2008 1000\nELENCO\nTOTALE\nMAX\nCONTA\n",
    "4\nA AA111AA 2005 1600\nA BB222BB 2018 0\nM CC333CC 2019 -5\nM DD444DD 2012 1200\nELENCO\nCONTA\n"
    "RIMUOVI ZZ999ZZ\nRIMUOVI AA111AA\nELENCO\nTOTALE\n",
    "0\nELENCO\nTOTALE\nMAX\nCONTA\nRIMUOVI AB123CD\n",
    "6\nA A1 2010 1000\nM M1 2001 2000\nA A2 2009 750\nA A3 2021 1000\nM M2 2015 125\nA A4 1999 2000\n"
    "MAX\nRIMUOVI A2\nRIMUOVI M2\nELENCO\nCONTA\nTOTALE\nMAX\n",
    "2\nM X1 2000 1000\nM X2 2000 1000\nMAX\nRIMUOVI X1\nRIMUOVI X2\nMAX\nTOTALE\nCONTA\nELENCO\n",
]

# ---------------------------------------------------------------- P02 template Insieme
r = random.Random(2)
grande = []
for _ in range(120):
    c = r.choice(['A+', 'A+', 'B+', 'B+', 'A-', 'B-', 'A?'])
    grande.append('%s %d' % (c, r.randint(1, 30)))
grande += ['STAMPA', 'UNIONE', 'INTERSEZIONE', 'COPIA', 'STAMPA']
TEST['p02'] = [
    "A+ 1\nA+ 2\nB+ 2\nB+ 3\nSTAMPA\nUNIONE\nINTERSEZIONE\n",
    "A+ 5\nA+ 5\nA- 7\nA? 5\nA? 7\nA- 5\nA? 5\nSTAMPA\nB- 1\nUNIONE\nINTERSEZIONE\n",
    "A+ 1\nA+ 2\nA+ 3\nCOPIA\nCOPIA\nSTAMPA\n",
    "PAROLE 7 lista pila coda pila albero lista grafo\nPAROLE 0\nPAROLE 3 x x x\n",
    '\n'.join(grande) + '\n',
]

# ---------------------------------------------------------------- P03 lista concatenata
r = random.Random(3)
ops = []
for _ in range(300):
    c = r.choices(['T', 'C', 'DEL', 'INV', 'DUP', 'STAMPA', 'LUNG'], [6, 6, 3, 1, 1, 2, 1])[0]
    ops.append('%s %d' % (c, r.randint(0, 9)) if c in ('T', 'C', 'DEL') else c)
ops += ['STAMPA', 'COPIA', 'LUNG']
TEST['p03'] = [
    "C 1\nC 2\nT 0\nSTAMPA\nLUNG\nDEL 2\nSTAMPA\n",
    "STAMPA\nLUNG\nINV\nSTAMPA\nDUP\nSTAMPA\nDEL 5\nCOPIA\n",
    "C 3\nC 1\nC 3\nC 2\nC 1\nC 3\nSTAMPA\nDUP\nSTAMPA\nLUNG\nINV\nSTAMPA\n",
    # togliere testa e coda: dopo DEL 5 la coda deve essere aggiornata (C 7 va in fondo)
    "C 5\nC 5\nC 1\nC 5\nDEL 5\nSTAMPA\nC 7\nSTAMPA\nINV\nSTAMPA\nC 8\nSTAMPA\nDEL 1\nDEL 7\nDEL 8\nC 4\nSTAMPA\nLUNG\n",
    "C 1\nC 2\nCOPIA\nSTAMPA\nINV\nC 3\nSTAMPA\n",
    '\n'.join(ops) + '\n',
]

# ---------------------------------------------------------------- P04 BST
r = random.Random(4)
ops = []
for _ in range(250):
    c = r.choices(['INS', 'DEL', 'IN', 'H', 'MIN', 'MAX', 'RANGE', 'FOGLIE', 'PRE'], [10, 5, 1, 1, 1, 1, 1, 1, 1])[0]
    if c in ('INS', 'DEL'):
        ops.append('%s %d' % (c, r.randint(1, 60)))
    elif c == 'RANGE':
        a = r.randint(1, 60)
        ops.append('RANGE %d %d' % (a, a + r.randint(0, 25)))
    else:
        ops.append(c)
ops += ['IN', 'PRE', 'POST', 'H', 'FOGLIE']
TEST['p04'] = [
    "INS 50\nINS 30\nINS 70\nINS 20\nINS 40\nIN\nPRE\nPOST\nH\nMIN\nMAX\n",
    "IN\nH\nMIN\nMAX\nRANGE 1 5\nFOGLIE\nDEL 3\n",
    "INS 50\nINS 30\nINS 70\nINS 20\nINS 40\nINS 60\nINS 80\nDEL 20\nIN\nDEL 30\nIN\nDEL 50\nPRE\nDEL 99\nH\nFOGLIE\n"
    "DEL 70\nPRE\nDEL 60\nDEL 80\nDEL 40\nIN\nH\nMIN\n",
    "INS 1\nINS 2\nINS 3\nINS 4\nINS 5\nINS 6\nINS 7\nINS 8\nH\nDEL 1\nPRE\nRANGE 3 6\nINS 5\nFOGLIE\n",
    '\n'.join(ops) + '\n',
]

for pid, casi in TEST.items():
    d = os.path.join(QUI, 'codice', 'lab', 'test', pid)
    os.makedirs(d, exist_ok=True)
    for i, testo in enumerate(casi, 1):
        with open(os.path.join(d, '%02d.txt' % i), 'w', encoding='utf-8', newline='\n') as f:
            f.write(testo)
    print(pid, len(casi), 'test')
