#include <iostream>
using namespace std;

class Base {
public:
    ~Base() { cout << "~Base" << endl; }
};

class Buffer : public Base {
    char* memoria;
public:
    Buffer() : memoria(new char[1024]) {}
    ~Buffer() { delete[] memoria; cout << "~Buffer" << endl; }
};

int main() {
    Base* p = new Buffer();
    delete p;
}
