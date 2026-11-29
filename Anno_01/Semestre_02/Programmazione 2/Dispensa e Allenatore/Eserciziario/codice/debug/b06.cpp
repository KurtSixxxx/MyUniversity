#include <iostream>
using namespace std;

int fattoriale(int n) {
    if (n == 1) return 1;
    return n * fattoriale(n - 1);
}

int main() {
    for (int i = 0; i <= 5; i++)
        cout << i << "! = " << fattoriale(i) << endl;
}
