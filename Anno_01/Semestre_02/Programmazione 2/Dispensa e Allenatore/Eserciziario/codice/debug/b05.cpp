#include <iostream>
using namespace std;

struct Nodo { int val; Nodo* sx; Nodo* dx; };

void inserisci(Nodo* r, int x) {
    if (!r) { r = new Nodo{x, nullptr, nullptr}; return; }
    if (x < r->val) inserisci(r->sx, x);
    else inserisci(r->dx, x);
}

int main() {
    Nodo* radice = nullptr;
    inserisci(radice, 50);
    inserisci(radice, 30);
    cout << (radice ? "albero ok" : "albero vuoto!") << endl;
}
