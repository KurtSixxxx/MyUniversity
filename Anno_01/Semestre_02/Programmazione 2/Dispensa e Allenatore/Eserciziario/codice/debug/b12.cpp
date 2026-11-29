#include <iostream>
using namespace std;

struct Nodo { int val; Nodo* succ; };

Nodo* inverti(Nodo* testa) {
    Nodo* prec = nullptr;
    Nodo* p = testa;
    while (p) {
        p->succ = prec;
        prec = p;
        p = p->succ;
    }
    return prec;
}

int main() {
    Nodo* l = new Nodo{1, new Nodo{2, new Nodo{3, nullptr}}};
    l = inverti(l);
    for (Nodo* p = l; p; p = p->succ) cout << p->val << " ";
    cout << endl;
}
