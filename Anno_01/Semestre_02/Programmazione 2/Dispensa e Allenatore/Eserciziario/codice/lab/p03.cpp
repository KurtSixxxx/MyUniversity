// Problema P03 -- Lista concatenata semplice di interi (soluzione di riferimento)
// Comandi da tastiera, uno per riga, fino alla fine dell'input:
//   T x     inserisce x in testa          C x     inserisce x in coda
//   DEL x   toglie TUTTE le occorrenze di x e stampa quante ne ha tolte
//   INV     inverte la lista in loco      DUP     toglie i duplicati (resta la prima occorrenza)
//   STAMPA  stampa la lista               LUNG    stampa la lunghezza
//   COPIA   crea una copia, aggiunge 99 in testa all'ORIGINALE e stampa entrambe
#include <iostream>
#include <string>
using namespace std;

struct Nodo {
    int val;
    Nodo* succ;
};

class Lista {
    Nodo* testa;
    Nodo* coda;
    int n;

    void svuota() {                       // libera tutti i nodi
        while (testa) {
            Nodo* p = testa;
            testa = testa->succ;
            delete p;
        }
        coda = nullptr;
        n = 0;
    }
    void copiaDa(const Lista& altra) {    // copia PROFONDA, nodo per nodo
        for (Nodo* p = altra.testa; p; p = p->succ) inserisciCoda(p->val);
    }

public:
    Lista() : testa(nullptr), coda(nullptr), n(0) {}
    Lista(const Lista& altra) : testa(nullptr), coda(nullptr), n(0) { copiaDa(altra); }
    Lista& operator=(const Lista& altra) {
        if (this != &altra) { svuota(); copiaDa(altra); }
        return *this;
    }
    ~Lista() { svuota(); }

    void inserisciTesta(int x) {
        testa = new Nodo{x, testa};
        if (!coda) coda = testa;
        n++;
    }
    void inserisciCoda(int x) {
        Nodo* nuovo = new Nodo{x, nullptr};
        if (coda) coda->succ = nuovo; else testa = nuovo;
        coda = nuovo;
        n++;
    }
    int rimuoviTutti(int x) {             // puntatore al puntatore: nessun caso speciale per la testa
        int tolti = 0;
        Nodo** pp = &testa;
        coda = nullptr;
        while (*pp) {
            if ((*pp)->val == x) {
                Nodo* via = *pp;
                *pp = via->succ;
                delete via;
                tolti++;
            } else {
                coda = *pp;
                pp = &(*pp)->succ;
            }
        }
        n -= tolti;
        return tolti;
    }
    void inverti() {
        Nodo* prec = nullptr;
        Nodo* p = testa;
        coda = testa;
        while (p) {
            Nodo* dopo = p->succ;         // prima si salva il successivo...
            p->succ = prec;               // ...poi si gira la freccia
            prec = p;
            p = dopo;
        }
        testa = prec;
    }
    void togliDuplicati() {
        for (Nodo* p = testa; p; p = p->succ) {
            Nodo* q = p;                  // q scorre il resto e stacca i doppioni di p->val
            while (q->succ) {
                if (q->succ->val == p->val) {
                    Nodo* via = q->succ;
                    q->succ = via->succ;
                    delete via;
                    n--;
                } else q = q->succ;
            }
        }
        coda = testa;
        while (coda && coda->succ) coda = coda->succ;
    }
    int lunghezza() const { return n; }
    void stampa() const {
        cout << "[";
        for (Nodo* p = testa; p; p = p->succ) cout << p->val << (p->succ ? " -> " : "");
        cout << "]" << endl;
    }
};

// ---- main dato: NON modificarlo ----
int main() {
    Lista l;
    string cmd;
    int x;
    while (cin >> cmd) {
        if (cmd == "T") { cin >> x; l.inserisciTesta(x); }
        else if (cmd == "C") { cin >> x; l.inserisciCoda(x); }
        else if (cmd == "DEL") { cin >> x; cout << "tolti " << l.rimuoviTutti(x) << endl; }
        else if (cmd == "INV") l.inverti();
        else if (cmd == "DUP") l.togliDuplicati();
        else if (cmd == "STAMPA") l.stampa();
        else if (cmd == "LUNG") cout << "lunghezza " << l.lunghezza() << endl;
        else if (cmd == "COPIA") {
            Lista copia(l);
            l.inserisciTesta(99);
            cout << "originale "; l.stampa();
            cout << "copia     "; copia.stampa();
            Lista altra;
            altra = copia;
            cout << "assegnata "; altra.stampa();
        }
    }
    return 0;
}
