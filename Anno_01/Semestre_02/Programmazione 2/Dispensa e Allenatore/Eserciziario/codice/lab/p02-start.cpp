// Problema P02 -- Template Insieme<T> su array dinamico
// Insieme SENZA duplicati che ricorda l'ordine di inserimento. Niente STL.
// Completa i metodi (cerca i TODO). Il main è dato: NON modificarlo.
// Formato di stampa: {1, 2, 3}   (insieme vuoto: {})
// unione: prima gli elementi di *this, poi quelli nuovi di b, nell'ordine.
#include <iostream>
#include <string>
using namespace std;

template <typename T>
class Insieme {
    T* el;
    int n, cap;
public:
    Insieme() : el(new T[4]), n(0), cap(4) {}
    Insieme(const Insieme& a) : el(new T[4]), n(0), cap(4) { (void)a; }   // TODO copia profonda
    Insieme& operator=(const Insieme& a) { (void)a; return *this; }       // TODO
    ~Insieme() { delete[] el; }

    bool contiene(const T& x) const { (void)x; return false; }   // TODO
    bool aggiungi(const T& x) { (void)x; return true; }          // TODO: false se c'era; raddoppia cap
    bool rimuovi(const T& x) { (void)x; return false; }          // TODO: mantieni l'ordine
    int dimensione() const { return n; }
    Insieme unione(const Insieme& b) const { (void)b; return Insieme(); }        // TODO
    Insieme intersezione(const Insieme& b) const { (void)b; return Insieme(); }  // TODO

    template <typename U>
    friend ostream& operator<<(ostream& os, const Insieme<U>& s);
};

template <typename T>
ostream& operator<<(ostream& os, const Insieme<T>& s) {
    (void)s;
    return os << "{}";   // TODO
}

// ---- main dato: NON modificarlo ----
int main() {
    Insieme<int> a, b;
    string cmd;
    int x;
    while (cin >> cmd) {
        if (cmd == "A+" || cmd == "B+") {
            cin >> x;
            if (!(cmd[0] == 'A' ? a : b).aggiungi(x)) cout << "gia presente " << x << endl;
        } else if (cmd == "A-" || cmd == "B-") {
            cin >> x;
            if (!(cmd[0] == 'A' ? a : b).rimuovi(x)) cout << "assente " << x << endl;
        } else if (cmd == "A?") {
            cin >> x;
            cout << (a.contiene(x) ? "si" : "no") << endl;
        } else if (cmd == "STAMPA") {
            cout << "A = " << a << " (" << a.dimensione() << ")" << endl;
            cout << "B = " << b << " (" << b.dimensione() << ")" << endl;
        } else if (cmd == "UNIONE") cout << "unione = " << a.unione(b) << endl;
        else if (cmd == "INTERSEZIONE") cout << "intersezione = " << a.intersezione(b) << endl;
        else if (cmd == "COPIA") {
            Insieme<int> c;
            c = a;
            Insieme<int> d(a);
            a.aggiungi(999);
            cout << "A = " << a << endl << "C = " << c << endl << "D = " << d << endl;
        } else if (cmd == "PAROLE") {
            int k; cin >> k;
            Insieme<string> p;
            for (int i = 0; i < k; i++) { string w; cin >> w; p.aggiungi(w); }
            cout << "parole = " << p << " (" << p.dimensione() << ")" << endl;
        }
    }
    return 0;
}
