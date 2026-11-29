#include <iostream>
using namespace std;

class Stringa {
    char* s;
    int n;
public:
    Stringa(const char* t) : n(0) { while (t[n]) n++; s = new char[n + 1];
                                    for (int i = 0; i <= n; i++) s[i] = t[i]; }
    ~Stringa() { delete[] s; }
    Stringa& operator=(const Stringa& a) {
        delete[] s;
        n = a.n;
        s = new char[n + 1];
        for (int i = 0; i <= n; i++) s[i] = a.s[i];
        return *this;
    }
    const char* c_str() const { return s; }
};

int main() {
    Stringa a("ciao");
    a = a;
    cout << a.c_str() << endl;
}
