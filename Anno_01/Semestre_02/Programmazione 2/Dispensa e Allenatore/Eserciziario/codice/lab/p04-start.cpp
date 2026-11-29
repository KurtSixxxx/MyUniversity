// Problema P04 -- Albero binario di ricerca (BST) di interi
// Completa i metodi (cerca i TODO). Il main è dato: NON modificarlo.
// Suggerimento: per inserire e cancellare usa funzioni ricorsive che ricevono Nodo*&.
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
    // TODO: aggiungi qui le funzioni ricorsive di supporto (private)

public:
    BST() : radice(nullptr) {}
    BST(const BST&) = delete;
    BST& operator=(const BST&) = delete;
    ~BST();                          // TODO libera tutti i nodi

    bool inserisci(int x);           // false se x c'era già
    bool cancella(int x);            // false se x non c'è; con 2 figli: minimo del sottoalbero destro
    void inOrder() const;            // valori separati da uno spazio, poi a capo
    void preOrder() const;
    void postOrder() const;
    int altezza() const;             // vuoto: -1, solo radice: 0
    bool vuoto() const { return radice == nullptr; }
    int minimo() const;              // chiamato solo se l'albero non è vuoto
    int massimo() const;
    int quantiTra(int a, int b) const;   // quanti valori in [a, b]
    int foglie() const;
};

BST::~BST() { /* TODO */ }
bool BST::inserisci(int x) { (void)x; return true; /* TODO */ }
bool BST::cancella(int x) { (void)x; return false; /* TODO */ }
void BST::inOrder() const { cout << endl; /* TODO */ }
void BST::preOrder() const { cout << endl; /* TODO */ }
void BST::postOrder() const { cout << endl; /* TODO */ }
int BST::altezza() const { return -1; /* TODO */ }
int BST::minimo() const { return 0; /* TODO */ }
int BST::massimo() const { return 0; /* TODO */ }
int BST::quantiTra(int a, int b) const { (void)a; (void)b; return 0; /* TODO */ }
int BST::foglie() const { return 0; /* TODO */ }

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
