// Esercizio 11.12 -- Dividere una lista a metà con il puntatore lento e quello veloce
#include <iostream>
using namespace std;

struct Nodo { int val; Nodo* succ; };

// Stacca la lista in due: prima ha i primi ceil(n/2) nodi, seconda il resto.
void dividi(Nodo* l, Nodo*& prima, Nodo*& seconda) {
    prima = l;
    seconda = nullptr;
    if (!l) return;
    Nodo* lento = l;
    Nodo* veloce = l->succ;
    while (veloce && veloce->succ) {  // veloce fa due passi, lento uno
        lento = lento->succ;
        veloce = veloce->succ->succ;
    }
    seconda = lento->succ;            // lento è l'ultimo nodo della prima metà
    lento->succ = nullptr;
}

// ---- funzioni di supporto e main dati ----
Nodo* daArray(const int v[], int n) {
    Nodo* testa = nullptr;
    for (int i = n - 1; i >= 0; i--) testa = new Nodo{v[i], testa};
    return testa;
}
void stampa(const Nodo* p) {
    cout << "[";
    for (; p; p = p->succ) cout << p->val << (p->succ ? " " : "");
    cout << "]";
}
void distruggi(Nodo* p) {
    while (p) { Nodo* dopo = p->succ; delete p; p = dopo; }
}

int main() {
    int v[] = {1, 2, 3, 4, 5, 6, 7};
    for (int n = 0; n <= 7; n++) {
        Nodo *a, *b;
        dividi(daArray(v, n), a, b);
        cout << "n=" << n << ": ";
        stampa(a); cout << " + "; stampa(b); cout << endl;
        distruggi(a); distruggi(b);
    }
    return 0;
}
