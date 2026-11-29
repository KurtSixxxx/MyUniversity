// Esercizio 11.11 -- Fondere due liste ordinate senza creare nodi nuovi
#include <iostream>
using namespace std;

struct Nodo { int val; Nodo* succ; };

// Restituisce la testa della lista fusa, ordinata, riusando i nodi di a e b.
Nodo* fondi(Nodo* a, Nodo* b) {
    Nodo sentinella{0, nullptr};      // nodo finto sullo stack: evita il caso speciale della testa
    Nodo* ultimo = &sentinella;
    while (a && b) {
        if (a->val <= b->val) { ultimo->succ = a; a = a->succ; }   // <= : a parità prima quello di a
        else { ultimo->succ = b; b = b->succ; }
        ultimo = ultimo->succ;
    }
    ultimo->succ = a ? a : b;         // il resto di una delle due è già ordinato
    return sentinella.succ;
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
    cout << "]" << endl;
}
void distruggi(Nodo* p) {
    while (p) { Nodo* dopo = p->succ; delete p; p = dopo; }
}

int main() {
    int a1[] = {1, 4, 7, 10}, b1[] = {2, 3, 8};
    Nodo* f = fondi(daArray(a1, 4), daArray(b1, 3));
    stampa(f); distruggi(f);

    int a2[] = {5, 5, 6};
    f = fondi(daArray(a2, 3), nullptr);
    stampa(f); distruggi(f);

    f = fondi(nullptr, nullptr);
    stampa(f);

    int a3[] = {1, 2}, b3[] = {1, 2, 3, 4};
    f = fondi(daArray(a3, 2), daArray(b3, 4));
    stampa(f); distruggi(f);
    return 0;
}
