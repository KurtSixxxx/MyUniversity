// Problema P03 -- Lista concatenata semplice di interi
// Completa i metodi della classe Lista (cerca i TODO). Il main è dato: NON modificarlo.
// Niente STL: solo nodi allocati con new e liberati con delete.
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

public:
    Lista() : testa(nullptr), coda(nullptr), n(0) {}
    Lista(const Lista& altra);              // TODO copia profonda
    Lista& operator=(const Lista& altra);   // TODO Regola dei Tre
    ~Lista();                               // TODO libera tutti i nodi

    void inserisciTesta(int x);
    void inserisciCoda(int x);
    int rimuoviTutti(int x);                // restituisce quanti nodi ha tolto
    void inverti();                         // in loco, senza allocare nodi nuovi
    void togliDuplicati();                  // resta la prima occorrenza di ogni valore
    int lunghezza() const { return n; }
    void stampa() const;                    // formato: [1 -> 2 -> 3]   oppure   []
};

Lista::Lista(const Lista& altra) : testa(nullptr), coda(nullptr), n(0) {
    (void)altra;   // TODO
}
Lista& Lista::operator=(const Lista& altra) {
    (void)altra;   // TODO
    return *this;
}
Lista::~Lista() {
    // TODO
}
void Lista::inserisciTesta(int x) {
    (void)x;   // TODO
}
void Lista::inserisciCoda(int x) {
    (void)x;   // TODO
}
int Lista::rimuoviTutti(int x) {
    (void)x;   // TODO
    return 0;
}
void Lista::inverti() {
    // TODO
}
void Lista::togliDuplicati() {
    // TODO
}
void Lista::stampa() const {
    cout << "[]" << endl;   // TODO
}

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
