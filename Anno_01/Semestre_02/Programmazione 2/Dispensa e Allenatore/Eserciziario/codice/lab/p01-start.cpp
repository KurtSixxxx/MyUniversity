// Problema P01 -- Garage polimorfico
// Scrivi le classi Veicolo (astratta), Auto, Moto e completa Garage (cerca i TODO).
// Il main è dato: NON modificarlo. Formato di stampa di un veicolo:
//   Auto AB123CD 2015 bollo=196.80        (2 decimali)
// Bollo:  Auto = cilindrata * 0.12 + 50 se anno < 2010      Moto = cc * 0.05 + 20
// Se cilindrata/cc <= 0 il costruttore lancia invalid_argument con il messaggio
//   "cilindrata non valida per <targa>"   oppure   "cc non validi per <targa>"
#include <iostream>
#include <iomanip>
#include <string>
#include <stdexcept>
using namespace std;

class Veicolo {
    // TODO: targa, anno, costruttore, distruttore VIRTUALE,
    //       metodi virtuali puri bollo() e tipo(), getTarga(), stampa()
public:
    virtual ~Veicolo() {}
    virtual double bollo() const = 0;
    virtual string tipo() const = 0;
    string getTarga() const { return ""; }   // TODO
    void stampa() const {}                    // TODO
};

class Auto : public Veicolo {
public:
    Auto(const string& t, int a, int c) { (void)t; (void)a; (void)c; }   // TODO
    double bollo() const override { return 0; }                         // TODO
    string tipo() const override { return "Auto"; }
};

class Moto : public Veicolo {
public:
    Moto(const string& t, int a, int c) { (void)t; (void)a; (void)c; }   // TODO
    double bollo() const override { return 0; }                         // TODO
    string tipo() const override { return "Moto"; }
};

class Garage {
    Veicolo** v;   // array dinamico di puntatori: il garage è proprietario dei veicoli
    int n, cap;
public:
    Garage() : v(new Veicolo*[2]), n(0), cap(2) {}
    Garage(const Garage&) = delete;
    Garage& operator=(const Garage&) = delete;
    ~Garage() { delete[] v; }                                  // TODO: e i veicoli?
    void aggiungi(Veicolo* x) { (void)x; }                     // TODO: raddoppia cap quando serve
    void elenco() const {}                                     // TODO
    double totale() const { return 0; }                        // TODO
    string massimo() const { return "nessuno"; }               // TODO: a parità il primo
    void conta(int& a, int& m) const { a = m = 0; }            // TODO con dynamic_cast
    bool rimuovi(const string& t) { (void)t; return false; }   // TODO: mantieni l'ordine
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
