#include <iostream>
using namespace std;

const int N = 4;
int adiacenza[N][N] = {{0,1,1,0}, {1,0,0,1}, {1,0,0,1}, {0,1,1,0}};
bool visitato[N];

void dfs(int u) {
    visitato[u] = false;
    cout << u << " ";
    for (int v = 0; v < N; v++)
        if (adiacenza[u][v] && !visitato[v])
            dfs(v);
}

int main() {
    dfs(0);
    cout << endl;
}
