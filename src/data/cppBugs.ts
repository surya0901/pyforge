import type { BugExercise } from '../types';

/**
 * C and C++ bug hunter programs. The bugs interviewers at HRT, Citadel, Nvidia and other systems teams
 * expect you to spot on sight: lifetimes, ownership, undefined behavior, overflow and data races.
 * Line numbers count from 1. The first option is the correct fix.
 */
type B = Omit<BugExercise, 'kind' | 'lang'>;
const b = (x: B): BugExercise => ({ kind: 'bug', lang: 'cpp', ...x });
const SYS = ['hrt', 'citadel', 'nvidia', 'janestreet', 'apple', 'microsoft'] as BugExercise['companies'];

export const CPP_BUGS: BugExercise[] = [
  b({
    id: 'cbug-dangling-ref', title: 'Longest word (C++)', pattern: 'arrays', difficulty: 'easy', companies: SYS,
    prompt: 'Return the longest string in the list.',
    code: `#include <string>
#include <vector>

const std::string& longest(const std::vector<std::string>& words) {
    std::string best = "";
    for (const std::string& w : words) {
        if (w.size() > best.size()) best = w;
    }
    return best;
}`,
    bugs: [
      { line: 4, options: ['std::string longest(const std::vector<std::string>& words) {', 'std::string& longest(const std::vector<std::string>& words) {', 'const std::string* longest(const std::vector<std::string>& words) {'],
        explanation: 'best is a local variable that dies when the function returns, so the caller gets a dangling reference (undefined behavior). Return by value: the compiler moves it out for free.' },
    ],
  }),
  b({
    id: 'cbug-size-wrap', title: 'Largest gap (C++)', pattern: 'arrays', difficulty: 'easy', companies: SYS,
    prompt: 'Return the largest difference between neighbors, 0 for fewer than 2 values.',
    code: `#include <algorithm>
#include <vector>

int max_gap(const std::vector<int>& v) {
    int best = 0;
    for (size_t i = 0; i < v.size() - 1; i++) {
        best = std::max(best, v[i + 1] - v[i]);
    }
    return best;
}`,
    bugs: [
      { line: 6, options: ['    for (size_t i = 0; i + 1 < v.size(); i++) {', '    for (int i = 0; i < v.size() - 1; i++) {', '    for (size_t i = 1; i < v.size() - 1; i++) {'],
        explanation: 'size() is unsigned. For an empty vector, v.size() - 1 wraps around to about 18 quintillion, so the loop reads far past the end. Write the bound as i + 1 < v.size() so nothing underflows.' },
    ],
  }),
  b({
    id: 'cbug-virtual-dtor', title: 'Shapes through a base pointer (C++)', pattern: 'ds-scratch', difficulty: 'medium', companies: SYS,
    prompt: 'Polygons are owned through a pointer to Shape and must be cleaned up fully.',
    code: `#include <memory>
#include <vector>

struct Shape {
    ~Shape() = default;
    virtual double area() const = 0;
};

struct Polygon : Shape {
    std::vector<double> sides;
    double area() const override { return 0.0; }
};

int main() {
    std::unique_ptr<Shape> s = std::make_unique<Polygon>();
    return 0;
}`,
    bugs: [
      { line: 5, options: ['    virtual ~Shape() = default;', '    ~Shape() override = default;', '    ~Shape() { delete this; }'],
        explanation: 'Deleting a Polygon through a Shape pointer without a virtual destructor is undefined behavior: Polygon\'s destructor never runs, so its vector leaks. Any class meant to be used through a base pointer needs a virtual destructor.' },
    ],
  }),
  b({
    id: 'cbug-use-after-move', title: 'Log a message (C++)', pattern: 'ds-scratch', difficulty: 'medium', companies: SYS,
    prompt: 'Store the message, and add a marker line when it is longer than 80 characters.',
    code: `#include <string>
#include <utility>
#include <vector>

std::vector<std::string> log_lines;

void record(std::string msg) {
    log_lines.push_back(std::move(msg));
    if (msg.size() > 80) {
        log_lines.push_back("(long message)");
    }
}`,
    bugs: [
      { line: 9, options: ['    if (log_lines.back().size() > 80) {', '    if (std::move(msg).size() > 80) {', '    if (msg.length() > 80) {'],
        explanation: 'After std::move(msg) the string is in a valid but unspecified state, usually empty, so the check never fires. Read the stored copy instead, or check before moving.' },
    ],
  }),
  b({
    id: 'cbug-shallow-copy', title: 'Buffer copy (C++)', pattern: 'ds-scratch', difficulty: 'medium', companies: SYS,
    prompt: 'A Buffer owns a heap array. Copies must be independent.',
    code: `#include <cstddef>
#include <cstring>

class Buffer {
public:
    explicit Buffer(std::size_t n) : size_(n), data_(new char[n]) {}
    ~Buffer() { delete[] data_; }
    Buffer(const Buffer& other) : size_(other.size_), data_(other.data_) {}
private:
    std::size_t size_;
    char* data_;
};`,
    bugs: [
      { line: 8, options: ['    Buffer(const Buffer& other) : size_(other.size_), data_(new char[other.size_]) { std::memcpy(data_, other.data_, size_); }', '    Buffer(const Buffer& other) = default;', '    Buffer(const Buffer& other) : size_(other.size_), data_(other.data_) { other.data_ = nullptr; }'],
        explanation: 'Copying the pointer means two Buffers own the same array, and both destructors delete it: a double free. A deep copy fixes it (and the rule of three says you also need copy assignment). In real code, use std::vector<char> and let it handle all of this.' },
    ],
  }),
  b({
    id: 'cbug-new-delete', title: 'Count array (C++)', pattern: 'arrays', difficulty: 'easy', companies: SYS,
    prompt: 'Make an array of n zero counts, bump the first, then free it.',
    code: `int* make_counts(int n) {
    int* counts = new int[n];
    for (int i = 0; i <= n; i++) counts[i] = 0;
    return counts;
}

void use(int n) {
    int* c = make_counts(n);
    c[0] += 1;
    delete c;
}`,
    bugs: [
      { line: 3, options: ['    for (int i = 0; i < n; i++) counts[i] = 0;', '    for (int i = 1; i <= n; i++) counts[i] = 0;', '    for (int i = 0; i <= n - 1; i++) counts[i + 1] = 0;'],
        explanation: '<= n writes one element past the end of the array: a buffer overflow that may corrupt the heap silently.' },
      { line: 10, options: ['    delete[] c;', '    free(c);', '    delete &c;'],
        explanation: 'Memory from new[] must be freed with delete[]. Plain delete on it is undefined behavior. Better still, use std::vector<int> and never write delete.' },
    ],
  }),
  b({
    id: 'cbug-int-overflow', title: 'Total traded volume (C++)', pattern: 'math', difficulty: 'easy', companies: SYS,
    prompt: 'Sum the quantities of a day\'s trades. A busy day can pass 3 billion shares.',
    code: `#include <vector>

long long total_volume(const std::vector<int>& qty) {
    int sum = 0;
    for (int q : qty) sum += q;
    return sum;
}`,
    bugs: [
      { line: 4, options: ['    long long sum = 0;', '    unsigned sum = 0;', '    int sum = 0LL;'],
        explanation: 'int tops out near 2.1 billion. Signed overflow is undefined behavior in C++, and in practice it wraps to a negative number. Accumulate in a 64 bit type.' },
    ],
  }),
  b({
    id: 'cbug-vector-realloc', title: 'Order pointers (C++)', pattern: 'arrays', difficulty: 'hard', companies: SYS,
    prompt: 'Add an order, then reduce the first resting order by one.',
    code: `#include <vector>

struct Order { int id; int qty; };

std::vector<Order> book;

Order* add_order(int id, int qty) {
    book.push_back({id, qty});
    return &book.back();
}

void fill(int id) {
    Order* first = &book[0];
    add_order(id, 5);
    first->qty -= 1;
}`,
    bugs: [
      { line: 15, options: ['    book[0].qty -= 1;', '    (*first).qty -= 1;', '    first[0].qty -= 1;'],
        explanation: 'push_back may reallocate the vector, moving every element. first now points at freed memory. Never hold pointers, references or iterators into a vector across an insert. Re-index after it, or store orders somewhere stable.' },
    ],
  }),
  b({
    id: 'cbug-data-race', title: 'Shared counter (C++)', pattern: 'ds-scratch', difficulty: 'medium', companies: SYS,
    prompt: 'Four threads each add 100,000. The result must be 400,000 every time.',
    code: `#include <atomic>
#include <thread>
#include <vector>

int counter = 0;

void work() {
    for (int i = 0; i < 100000; i++) counter++;
}

int main() {
    std::vector<std::thread> ts;
    for (int i = 0; i < 4; i++) ts.emplace_back(work);
    for (auto& t : ts) t.join();
    return counter == 400000 ? 0 : 1;
}`,
    bugs: [
      { line: 5, options: ['std::atomic<int> counter = 0;', 'volatile int counter = 0;', 'static int counter = 0;'],
        explanation: 'counter++ is a read, add and write. Threads interleave and lose updates, and an unsynchronized write is a data race (undefined behavior). volatile does not help. Use std::atomic or a mutex.' },
    ],
  }),
  b({
    id: 'cbug-range-copy', title: 'Close every position (C++)', pattern: 'arrays', difficulty: 'easy', companies: SYS,
    prompt: 'Set the quantity of every position to zero.',
    code: `#include <vector>

struct Position { int qty; double price; };

void close_all(std::vector<Position>& positions) {
    for (auto p : positions) {
        p.qty = 0;
    }
}`,
    bugs: [
      { line: 6, options: ['    for (auto& p : positions) {', '    for (const auto& p : positions) {', '    for (auto* p : positions) {'],
        explanation: 'auto p makes a copy of each element, so the vector never changes. Use auto& to modify in place, and const auto& when you only read (it also skips the copy).' },
    ],
  }),
  b({
    id: 'cbug-map-insert', title: 'Price lookup (C++)', pattern: 'arrays', difficulty: 'medium', companies: SYS,
    prompt: 'Return the price for a symbol, or -1 when the symbol is unknown. Must not change the map.',
    code: `#include <map>
#include <string>

int price_of(std::map<std::string, int>& prices, const std::string& sym) {
    if (prices[sym] == 0) return -1;
    return prices[sym];
}`,
    bugs: [
      { line: 5, options: ['    auto it = prices.find(sym); if (it == prices.end()) return -1;', '    if (prices.at(sym) == 0) return -1;', '    if (!prices.count(sym)) prices[sym] = -1;'],
        explanation: 'operator[] inserts a default value (0) for a missing key, so every lookup of an unknown symbol grows the map, and a real price of 0 is reported as unknown. Use find, which never inserts.' },
      { line: 6, options: ['    return it->second;', '    return prices[sym];', '    return *it;'],
        explanation: 'Reuse the iterator from find instead of a second lookup that could insert again.' },
    ],
  }),
  b({
    id: 'cbug-c-strcmp', title: 'Admin check (C)', pattern: 'arrays', difficulty: 'medium', companies: SYS,
    prompt: 'Return 1 when the user name is "admin". Names can be any length.',
    code: `#include <stdio.h>
#include <string.h>

int is_admin(const char* user) {
    char buf[8];
    strcpy(buf, user);
    return buf == "admin";
}`,
    bugs: [
      { line: 6, options: ['    snprintf(buf, sizeof buf, "%s", user);', '    strcpy(buf, user, 8);', '    buf = user;'],
        explanation: 'strcpy copies until the terminator with no bound, so a long name overflows buf on the stack, the classic security hole. snprintf (or strncpy plus a terminator) limits the copy.' },
      { line: 7, options: ['    return strcmp(buf, "admin") == 0;', '    return *buf == *"admin";', '    return buf.equals("admin");'],
        explanation: 'In C, == on two arrays compares their addresses, never the characters, so this is always false. Compare contents with strcmp.' },
    ],
  }),
  b({
    id: 'cbug-c-malloc', title: 'Copy a string (C)', pattern: 'arrays', difficulty: 'easy', companies: SYS,
    prompt: 'Return a heap copy of s that the caller will free.',
    code: `#include <stdlib.h>
#include <string.h>

char* copy_string(const char* s) {
    char* out = malloc(strlen(s));
    strcpy(out, s);
    return out;
}`,
    bugs: [
      { line: 5, options: ['    char* out = malloc(strlen(s) + 1);', '    char* out = malloc(sizeof(s));', '    char* out = malloc(strlen(s) - 1);'],
        explanation: 'strlen does not count the \\0 terminator, but strcpy writes it, one byte past the allocation. sizeof(s) is just the size of a pointer. Allocate strlen(s) + 1 (and check for NULL in real code).' },
    ],
  }),
  b({
    id: 'cbug-c-return-local', title: 'Format a ticker (C)', pattern: 'arrays', difficulty: 'medium', companies: SYS,
    prompt: 'Return the label "SYM:PRICE" for printing.',
    code: `#include <stdio.h>

const char* label(const char* sym, int price) {
    char out[32];
    snprintf(out, sizeof out, "%s:%d", sym, price);
    return out;
}`,
    bugs: [
      { line: 4, options: ['    static char out[32];', '    char* out[32];', '    const char out[32];'],
        explanation: 'out lives on the stack and is gone when the function returns, so the caller gets a dangling pointer. A static buffer works for simple use (not thread safe). Taking a caller supplied buffer is the cleaner fix.' },
    ],
  }),
];
