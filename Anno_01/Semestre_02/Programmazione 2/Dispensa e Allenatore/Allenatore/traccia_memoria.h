// =====================================================================
//  Allenatore Prog2 -- tracciamento della memoria per «Controlla memoria»
//  Viene inserito nel programma dello studente DOPO gli #include (poi #line
//  rimette a posto i numeri di riga). Sostituisce new/delete globali:
//   - conta allocazioni e liberazioni dei new SCRITTI NEL PROGRAMMA (quelli della
//     libreria standard non si contano: la macro new segna la riga solo nel tuo codice);
//   - 8 byte sentinella dopo ogni blocco: chi scrive oltre la fine si scopre;
//   - i blocchi liberati si riempiono di 0xDD e restano in quarantena: chi ci scrive
//     dopo il delete si scopre; un secondo delete dello stesso blocco pure;
//   - new[] liberato con delete (o il contrario) viene segnalato.
//  Il resoconto esce su stderr, righe che iniziano con @@MEM@@ (le legge motore.py).
// =====================================================================
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <new>

namespace allenatore_mem {
struct Voce { void* p; std::size_t n; int riga; unsigned char stato; unsigned char array; };   // stato 1 vivo, 2 liberato
static Voce* tab = nullptr;
static std::size_t cap = 0, occupate = 0;
static long long allocazioni = 0, liberazioni = 0, vivi = 0, picco = 0, in_quarantena = 0;
static int riga = 0;   // riga dell'ultimo new del programma (la imposta la macro)
static const unsigned char SENTINELLA = 0xFD, LIBERATO = 0xDD;
static const std::size_t EXTRA = 8;

static std::size_t posto(void* p) {
    std::size_t h = (reinterpret_cast<std::size_t>(p) >> 4) * 2654435761u;
    std::size_t i = h & (cap - 1);
    while (tab[i].p && tab[i].p != p) i = (i + 1) & (cap - 1);
    return i;
}
static void cresci() {
    std::size_t vecchio = cap;
    Voce* v = tab;
    cap = cap ? cap * 2 : 1024;
    tab = static_cast<Voce*>(std::calloc(cap, sizeof(Voce)));
    if (!tab) std::abort();
    occupate = 0;
    for (std::size_t i = 0; i < vecchio; i++)
        if (v[i].p) { tab[posto(v[i].p)] = v[i]; occupate++; }
    std::free(v);
}
static void errore(const char* tipo, int r) { std::fprintf(stderr, "@@MEM@@ errore %s %d\n", tipo, r); }

static void* prendi(std::size_t n, bool array) {
    int r = riga;
    riga = 0;
    unsigned char* p = static_cast<unsigned char*>(std::malloc(n + EXTRA));
    if (!p) throw std::bad_alloc();
    if (!r) return p;                       // new della libreria: non si traccia
    std::memset(p + n, SENTINELLA, EXTRA);
    if ((occupate + 1) * 2 > cap) cresci();
    std::size_t i = posto(p);
    if (!tab[i].p) occupate++;
    tab[i].p = p; tab[i].n = n; tab[i].riga = r; tab[i].stato = 1; tab[i].array = array;
    allocazioni++;
    vivi += static_cast<long long>(n);
    if (vivi > picco) picco = vivi;
    return p;
}
static bool sentinella_ok(const Voce& v) {
    const unsigned char* q = static_cast<const unsigned char*>(v.p) + v.n;
    for (std::size_t k = 0; k < EXTRA; k++) if (q[k] != SENTINELLA) return false;
    return true;
}
static void libera(void* p, bool array) {
    if (!p) return;
    if (cap) {
        std::size_t i = posto(p);
        Voce& v = tab[i];
        if (v.p == p && v.stato == 2) { errore("doppio_delete", v.riga); return; }
        if (v.p == p && v.stato == 1) {
            if (v.array != array) errore(v.array ? "delete_senza_quadre" : "delete_quadre_su_new", v.riga);
            if (!sentinella_ok(v)) errore("oltre_la_fine", v.riga);
            v.stato = 2;
            liberazioni++;
            vivi -= static_cast<long long>(v.n);
            if (in_quarantena + static_cast<long long>(v.n) < 64LL * 1024 * 1024) {
                std::memset(p, LIBERATO, v.n);    // quarantena: il blocco non torna a malloc
                in_quarantena += static_cast<long long>(v.n);
                return;
            }
            v.stato = 3;   // quarantena piena: si libera davvero e la voce si dimentica
        }                  // (malloc potrà ridare quell'indirizzo anche alla libreria)
    }
    std::free(p);
}
static void resoconto() {
    long long persi = 0, blocchi = 0;
    for (std::size_t i = 0; i < cap; i++) {
        const Voce& v = tab[i];
        if (!v.p) continue;
        if (v.stato == 1) {
            persi += static_cast<long long>(v.n); blocchi++;
            if (!sentinella_ok(v)) errore("oltre_la_fine", v.riga);
            std::fprintf(stderr, "@@MEM@@ perso %lld %d %d\n", static_cast<long long>(v.n), v.riga, v.array);
        } else if (v.stato == 2) {
            const unsigned char* q = static_cast<const unsigned char*>(v.p);
            bool toccato = false;
            if (in_quarantena) for (std::size_t k = 0; k < v.n && !toccato; k++) toccato = q[k] != LIBERATO;
            if (toccato) errore("scritto_dopo_delete", v.riga);
        }
    }
    std::fprintf(stderr, "@@MEM@@ bilancio %lld %lld %lld %lld %lld\n", allocazioni, liberazioni, persi, blocchi, picco);
}
struct Avvio { Avvio() { std::atexit(resoconto); } };
static Avvio avvio;
}   // namespace allenatore_mem

void* operator new(std::size_t n) { return allenatore_mem::prendi(n, false); }
void* operator new[](std::size_t n) { return allenatore_mem::prendi(n, true); }
void operator delete(void* p) noexcept { allenatore_mem::libera(p, false); }
void operator delete[](void* p) noexcept { allenatore_mem::libera(p, true); }
void operator delete(void* p, std::size_t) noexcept { allenatore_mem::libera(p, false); }
void operator delete[](void* p, std::size_t) noexcept { allenatore_mem::libera(p, true); }

// ogni new del programma segna la propria riga (dopo gli #include: la libreria non è toccata)
#define new (allenatore_mem::riga = __LINE__, false) ? nullptr : new
