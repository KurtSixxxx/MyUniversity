#include <iostream>
using namespace std;

struct Nodo { int val; Nodo* succ; };

int main() {
    Nodo* l = nullptr;
    for (int i = 1; i <= 3; i++)
        l = new Nodo{i, l};
    for (Nodo* p = l; p; p = p->succ)
        cout << p->val << " ";
    cout << endl;
}
