// NON COMPILA
#include <iostream>
using namespace std;

struct Punto { double x, y; };

ostream operator<<(ostream& os, const Punto& p) {
    os << "(" << p.x << ", " << p.y << ")";
    return os;
}

int main() {
    Punto a{1, 2};
    cout << a << endl;
}
