#include <iostream>
using namespace std;

int cerca(const int v[], int n, int x) {
    int lo = 0, hi = n - 1;
    while (lo < hi) {
        int m = (lo + hi) / 2;
        if (v[m] == x) return m;
        if (v[m] < x) lo = m + 1;
        else hi = m - 1;
    }
    return -1;
}

int main() {
    int v[] = {2, 4, 6, 8, 10};
    cout << cerca(v, 5, 10) << endl;
}
