#include <iostream>
using namespace std;

struct Nodo { int val; Nodo* succ; };

void distruggi(Nodo* testa) {
    Nodo* p = testa;
    while (p) {
        delete p;
        p = p->succ;
    }
}

int main() {
    Nodo* l = new Nodo{1, new Nodo{2, nullptr}};
    distruggi(l);
    cout << "lista distrutta" << endl;
}
