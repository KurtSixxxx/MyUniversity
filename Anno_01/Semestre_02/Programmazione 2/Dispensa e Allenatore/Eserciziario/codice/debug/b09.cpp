#include <iostream>
using namespace std;

struct Nodo { int val; Nodo* succ; };

class Coda {
    Nodo* testa = nullptr;
    Nodo* fondo = nullptr;
public:
    void enqueue(int x) {
        Nodo* nuovo = new Nodo{x, nullptr};
        if (!testa) testa = nuovo;
        fondo->succ = nuovo;
        fondo = nuovo;
    }
};

int main() {
    Coda c;
    c.enqueue(1);
    c.enqueue(2);
    cout << "ok" << endl;
}
