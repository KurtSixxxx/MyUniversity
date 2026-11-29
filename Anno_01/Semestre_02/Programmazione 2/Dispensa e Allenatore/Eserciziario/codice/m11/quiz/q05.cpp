#include <iostream>
using namespace std;

struct Nodo { int val; Nodo* succ; };

int ultimo(Nodo* testa) {
    Nodo* p = testa;
    while (p->succ)
        p = p->succ;
    return p->val;
}

int main() {
    Nodo* l = nullptr;
    cout << ultimo(l) << endl;
}
