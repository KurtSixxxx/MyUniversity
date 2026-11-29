#include <iostream>
using namespace std;

int main() {
    int n;
    cin >> n;
    double* voti = new double[n];
    for (int i = 0; i < n; i++)
        voti[i] = 18 + i;
    cout << "primo: " << voti[0] << endl;
    delete voti;
    return 0;
}
