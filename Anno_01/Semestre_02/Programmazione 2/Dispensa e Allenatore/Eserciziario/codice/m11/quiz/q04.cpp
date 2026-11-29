// SOLO FRAMMENTO
int coppieUguali(Nodo* testa) {
    int n = 0;
    for (Nodo* p = testa; p; p = p->succ)
        for (Nodo* q = p->succ; q; q = q->succ)
            if (p->val == q->val) n++;
    return n;
}
