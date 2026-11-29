#include <iostream>
using namespace std;

class Vettore {
    int* dati;
    int n;
public:
    Vettore(int k) : dati(new int[k]), n(k) {}
    Vettore(const Vettore& a) : dati(a.dati), n(a.n) {}
    ~Vettore() { delete[] dati; }
    int& operator[](int i) { return dati[i]; }
};

int main() {
    Vettore a(3);
    a[0] = 7;
    Vettore b(a);
    b[0] = 9;
    cout << a[0] << endl;
}
