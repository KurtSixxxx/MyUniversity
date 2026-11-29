#include <iostream>
using namespace std;

int* creaContatore() {
    int contatore = 0;
    return &contatore;
}

int main() {
    int* c = creaContatore();
    *c = 5;
    cout << *c << endl;
}
