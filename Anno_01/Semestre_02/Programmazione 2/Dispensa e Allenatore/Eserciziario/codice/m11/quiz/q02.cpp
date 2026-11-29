#include <iostream>
using namespace std;

struct Nodo { int val; Nodo* succ; };

void togliTesta(Nodo*& testa) {
    if (!testa) return;
    testa = testa->succ;
}

int main() {
    Nodo* l = new Nodo{1, new Nodo{2, nullptr}};
    togliTesta(l);
    cout << l->val << endl;
}
