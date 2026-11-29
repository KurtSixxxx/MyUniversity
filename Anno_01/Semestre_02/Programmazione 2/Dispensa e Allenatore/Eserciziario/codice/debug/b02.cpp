#include <iostream>
using namespace std;

int main() {
    int n = 5;
    int* v = new int[n];
    for (int i = 0; i <= n; i++)
        v[i] = i * i;
    for (int i = 0; i < n; i++)
        cout << v[i] << " ";
    cout << endl;
    delete[] v;
}
