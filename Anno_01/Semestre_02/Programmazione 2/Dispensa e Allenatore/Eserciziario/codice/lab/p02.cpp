// Problema P02 -- Template Insieme<T> su array dinamico (soluzione di riferimento)
// Insieme senza duplicati che ricorda l'ordine di inserimento; T deve avere == e <<.
// Comandi (due insiemi di interi, A e B):
//   A+ x / B+ x     aggiunge (se c'era già stampa: gia presente x)
//   A- x / B- x     toglie   (se non c'era stampa: assente x)
//   A? x            appartiene? -> si / no
//   STAMPA          A = {1, 2, 3}  e sotto  B = {...}
//   UNIONE / INTERSEZIONE    stampano il risultato (prima gli elementi di A, poi quelli nuovi di B)
//   COPIA           C = A; poi A+ 999; stampa A e C (C NON deve cambiare: copia profonda)
//   PAROLE k w1 ... wk    Insieme<string> con le parole distinte, nell'ordine
#include <iostream>
#include <string>
using namespace std;

template <typename T>
class Insieme {
    T* el;
    int n, cap;
    int posizione(const T& x) const {
        for (int i = 0; i < n; i++) if (el[i] == x) return i;
        return -1;
    }
public:
    Insieme() : el(new T[4]), n(0), cap(4) {}
    Insieme(const Insieme& a) : el(new T[a.cap]), n(a.n), cap(a.cap) {
        for (int i = 0; i < n; i++) el[i] = a.el[i];
    }
    Insieme& operator=(const Insieme& a) {
        if (this != &a) {
            T* nuovo = new T[a.cap];               // prima si alloca: se new fallisce, *this resta intatto
            for (int i = 0; i < a.n; i++) nuovo[i] = a.el[i];
            delete[] el;
            el = nuovo; n = a.n; cap = a.cap;
        }
        return *this;
    }
    ~Insieme() { delete[] el; }

    bool contiene(const T& x) const { return posizione(x) >= 0; }
    bool aggiungi(const T& x) {
        if (contiene(x)) return false;
        if (n == cap) {
            cap *= 2;
            T* nuovo = new T[cap];
            for (int i = 0; i < n; i++) nuovo[i] = el[i];
            delete[] el;
            el = nuovo;
        }
        el[n++] = x;
        return true;
    }
    bool rimuovi(const T& x) {
        int k = posizione(x);
        if (k < 0) return false;
        for (int i = k; i < n - 1; i++) el[i] = el[i + 1];
        n--;
        return true;
    }
    int dimensione() const { return n; }
    Insieme unione(const Insieme& b) const {
        Insieme r(*this);
        for (int i = 0; i < b.n; i++) r.aggiungi(b.el[i]);
        return r;
    }
    Insieme intersezione(const Insieme& b) const {
        Insieme r;
        for (int i = 0; i < n; i++) if (b.contiene(el[i])) r.aggiungi(el[i]);
        return r;
    }
    template <typename U>
    friend ostream& operator<<(ostream& os, const Insieme<U>& s);
};

template <typename T>
ostream& operator<<(ostream& os, const Insieme<T>& s) {
    os << "{";
    for (int i = 0; i < s.n; i++) os << (i ? ", " : "") << s.el[i];
    return os << "}";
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
