#include <iostream>
using namespace std;

struct Nodo { int val; Nodo* succ; };

void inserisciTesta(Nodo* testa, int x) {
    testa = new Nodo{x, testa};
}

int main() {
    Nodo* l = nullptr;
    inserisciTesta(l, 5);
    inserisciTesta(l, 7);
    cout << (l ? l->val : -1) << endl;
}
