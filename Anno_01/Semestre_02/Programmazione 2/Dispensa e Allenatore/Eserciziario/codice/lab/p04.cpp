// Problema P04 -- Albero binario di ricerca (BST) di interi (soluzione di riferimento)
// Comandi, uno per riga:
//   INS x        inserisce x (i duplicati si ignorano e si stampa: duplicato x)
//   DEL x        cancella x (0, 1 o 2 figli; con 2 figli prende il posto il minimo del sottoalbero destro)
//                se x non c'è stampa: assente x
//   IN / PRE / POST   visite in-order, pre-order, post-order su una riga
//   H            altezza (albero vuoto: -1, solo radice: 0)
//   MIN / MAX    minimo e massimo (albero vuoto: vuoto)
//   RANGE a b    quanti valori stanno in [a, b]
//   FOGLIE       numero di foglie
#include <iostream>
#include <string>
using namespace std;

struct Nodo {
    int val;
    Nodo* sx;
    Nodo* dx;
};

class BST {
    Nodo* radice;

    // Nodo*& : la funzione può cambiare il puntatore del padre (o la radice)
    static bool inserisci(Nodo*& r, int x) {
        if (!r) { r = new Nodo{x, nullptr, nullptr}; return true; }
        if (x == r->val) return false;
        return inserisci(x < r->val ? r->sx : r->dx, x);
    }
    static bool cancella(Nodo*& r, int x) {
        if (!r) return false;
        if (x < r->val) return cancella(r->sx, x);
        if (x > r->val) return cancella(r->dx, x);
        if (r->sx && r->dx) {                 // due figli: il minimo del sottoalbero destro
            Nodo* m = r->dx;
            while (m->sx) m = m->sx;
            r->val = m->val;
            return cancella(r->dx, m->val);
        }
        Nodo* via = r;                        // zero o un figlio: il figlio prende il posto
        r = r->sx ? r->sx : r->dx;
        delete via;
        return true;
    }
    static void distruggi(Nodo* r) {          // post-order: prima i figli, poi il nodo
        if (!r) return;
        distruggi(r->sx);
        distruggi(r->dx);
        delete r;
    }
    static void inOrder(Nodo* r)   { if (r) { inOrder(r->sx); cout << r->val << " "; inOrder(r->dx); } }
    static void preOrder(Nodo* r)  { if (r) { cout << r->val << " "; preOrder(r->sx); preOrder(r->dx); } }
    static void postOrder(Nodo* r) { if (r) { postOrder(r->sx); postOrder(r->dx); cout << r->val << " "; } }
    static int altezza(Nodo* r) {
        if (!r) return -1;
        int a = altezza(r->sx), b = altezza(r->dx);
        return 1 + (a > b ? a : b);
    }
    static int quantiTra(Nodo* r, int a, int b) {
        if (!r) return 0;
        if (r->val < a) return quantiTra(r->dx, a, b);    // a sinistra sono tutti più piccoli
        if (r->val > b) return quantiTra(r->sx, a, b);
        return 1 + quantiTra(r->sx, a, b) + quantiTra(r->dx, a, b);
    }
    static int foglie(Nodo* r) {
        if (!r) return 0;
        if (!r->sx && !r->dx) return 1;
        return foglie(r->sx) + foglie(r->dx);
    }

public:
    BST() : radice(nullptr) {}
    BST(const BST&) = delete;                 // non serve copiarlo: si vieta
    BST& operator=(const BST&) = delete;
    ~BST() { distruggi(radice); }

    bool inserisci(int x) { return inserisci(radice, x); }
    bool cancella(int x) { return cancella(radice, x); }
    void inOrder() const { inOrder(radice); cout << endl; }
    void preOrder() const { preOrder(radice); cout << endl; }
    void postOrder() const { postOrder(radice); cout << endl; }
    int altezza() const { return altezza(radice); }
    bool vuoto() const { return radice == nullptr; }
    int minimo() const { Nodo* p = radice; while (p->sx) p = p->sx; return p->val; }
    int massimo() const { Nodo* p = radice; while (p->dx) p = p->dx; return p->val; }
    int quantiTra(int a, int b) const { return quantiTra(radice, a, b); }
    int foglie() const { return foglie(radice); }
};

// ---- main dato: NON modificarlo ----
int main() {
    BST t;
    string cmd;
    int x, y;
    while (cin >> cmd) {
        if (cmd == "INS") { cin >> x; if (!t.inserisci(x)) cout << "duplicato " << x << endl; }
        else if (cmd == "DEL") { cin >> x; if (!t.cancella(x)) cout << "assente " << x << endl; }
        else if (cmd == "IN") { cout << "in: "; t.inOrder(); }
        else if (cmd == "PRE") { cout << "pre: "; t.preOrder(); }
        else if (cmd == "POST") { cout << "post: "; t.postOrder(); }
        else if (cmd == "H") cout << "altezza " << t.altezza() << endl;
        else if (cmd == "MIN") { if (t.vuoto()) cout << "vuoto" << endl; else cout << "min " << t.minimo() << endl; }
        else if (cmd == "MAX") { if (t.vuoto()) cout << "vuoto" << endl; else cout << "max " << t.massimo() << endl; }
        else if (cmd == "RANGE") { cin >> x >> y; cout << "in [" << x << "," << y << "]: " << t.quantiTra(x, y) << endl; }
        else if (cmd == "FOGLIE") cout << "foglie " << t.foglie() << endl;
    }
    return 0;
}
