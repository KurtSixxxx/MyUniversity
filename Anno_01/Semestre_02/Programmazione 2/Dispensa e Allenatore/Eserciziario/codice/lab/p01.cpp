// Problema P01 -- Garage polimorfico (soluzione di riferimento)
// Input: N, poi N righe   A targa anno cilindrata   oppure   M targa anno cc
//        (cilindrata/cc <= 0: il costruttore lancia invalid_argument; il main stampa l'errore e salta il veicolo)
// Poi comandi fino alla fine:
//   ELENCO          un veicolo per riga:  Auto AB123CD 2015 bollo=196.80
//   TOTALE          totale=...      MAX   max=<targa del bollo più alto; a parità il primo>
//   CONTA           auto=<n> moto=<m>   (con dynamic_cast)
//   RIMUOVI targa   rimosso <targa>   oppure   non trovato <targa>
// Bollo:  Auto = cilindrata * 0.12 + 50 se anno < 2010      Moto = cc * 0.05 + 20
#include <iostream>
#include <iomanip>
#include <string>
#include <stdexcept>
using namespace std;

class Veicolo {                               // classe ASTRATTA
protected:
    string targa;
    int anno;
public:
    Veicolo(const string& t, int a) : targa(t), anno(a) {}
    virtual ~Veicolo() {}                     // virtuale: delete tramite Veicolo* chiama quello giusto
    virtual double bollo() const = 0;
    virtual string tipo() const = 0;
    string getTarga() const { return targa; }
    void stampa() const {
        cout << tipo() << " " << targa << " " << anno << " bollo=" << fixed << setprecision(2) << bollo() << endl;
    }
};

class Auto : public Veicolo {
    int cilindrata;
public:
    Auto(const string& t, int a, int c) : Veicolo(t, a), cilindrata(c) {
        if (c <= 0) throw invalid_argument("cilindrata non valida per " + t);
    }
    double bollo() const override { return cilindrata * 0.12 + (anno < 2010 ? 50 : 0); }
    string tipo() const override { return "Auto"; }
};

class Moto : public Veicolo {
    int cc;
public:
    Moto(const string& t, int a, int c) : Veicolo(t, a), cc(c) {
        if (c <= 0) throw invalid_argument("cc non validi per " + t);
    }
    double bollo() const override { return cc * 0.05 + 20; }
    string tipo() const override { return "Moto"; }
};

class Garage {                                // array dinamico di Veicolo* (il garage ne è proprietario)
    Veicolo** v;
    int n, cap;
    void cresci() {
        cap *= 2;
        Veicolo** nuovo = new Veicolo*[cap];
        for (int i = 0; i < n; i++) nuovo[i] = v[i];
        delete[] v;                           // si libera l'array dei puntatori, NON i veicoli
        v = nuovo;
    }
public:
    Garage() : v(new Veicolo*[2]), n(0), cap(2) {}
    Garage(const Garage&) = delete;
    Garage& operator=(const Garage&) = delete;
    ~Garage() {
        for (int i = 0; i < n; i++) delete v[i];
        delete[] v;
    }
    void aggiungi(Veicolo* x) { if (n == cap) cresci(); v[n++] = x; }
    void elenco() const { for (int i = 0; i < n; i++) v[i]->stampa(); }
    double totale() const { double t = 0; for (int i = 0; i < n; i++) t += v[i]->bollo(); return t; }
    string massimo() const {
        if (n == 0) return "nessuno";
        int k = 0;
        for (int i = 1; i < n; i++) if (v[i]->bollo() > v[k]->bollo()) k = i;
        return v[k]->getTarga();
    }
    void conta(int& a, int& m) const {
        a = m = 0;
        for (int i = 0; i < n; i++) {
            if (dynamic_cast<Auto*>(v[i])) a++;
            else if (dynamic_cast<Moto*>(v[i])) m++;
        }
    }
    bool rimuovi(const string& t) {
        for (int i = 0; i < n; i++)
            if (v[i]->getTarga() == t) {
                delete v[i];
                for (int j = i; j < n - 1; j++) v[j] = v[j + 1];   // si mantiene l'ordine
                n--;
                return true;
            }
        return false;
    }
};

// ---- main dato: NON modificarlo ----
int main() {
    Garage g;
    int n;
    cin >> n;
    for (int i = 0; i < n; i++) {
        char t; string targa; int anno, c;
        cin >> t >> targa >> anno >> c;
        try {
            if (t == 'A') g.aggiungi(new Auto(targa, anno, c));
            else g.aggiungi(new Moto(targa, anno, c));
        } catch (const invalid_argument& e) {
            cout << "errore: " << e.what() << endl;
        }
    }
    string cmd;
    while (cin >> cmd) {
        if (cmd == "ELENCO") g.elenco();
        else if (cmd == "TOTALE") cout << "totale=" << fixed << setprecision(2) << g.totale() << endl;
        else if (cmd == "MAX") cout << "max=" << g.massimo() << endl;
        else if (cmd == "CONTA") { int a, m; g.conta(a, m); cout << "auto=" << a << " moto=" << m << endl; }
        else if (cmd == "RIMUOVI") {
            string t; cin >> t;
            cout << (g.rimuovi(t) ? "rimosso " : "non trovato ") << t << endl;
        }
    }
    return 0;
}
