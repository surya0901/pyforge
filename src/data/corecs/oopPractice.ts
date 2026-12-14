/**
 * OOP practice: Python code drills (each builds one OOP idea and is checked by asserts)
 * and low level design (machine coding) problems with a runnable sketch of the core classes.
 */
import type { Design, Drill } from './types';

export const OOP_DRILLS: Drill[] = [
  {
    id: "oop-dr-bank-account",
    title: "Encapsulated BankAccount",
    level: 1,
    concept: "encapsulation with @property and validation",
    prompt: `Build a bank account that protects its own balance. Code outside the class should never set the balance directly. Every change goes through a method that checks it first.

- \`class InsufficientFunds(Exception)\` for overdrafts.
- \`BankAccount(owner, balance=0)\`. Raise \`ValueError\` if \`owner\` is not a non empty string or if \`balance\` is negative.
- \`owner\` and \`balance\` are read only properties. Assigning to either raises \`AttributeError\` (a property with no setter does this for you).
- \`deposit(amount)\` adds money and returns the new balance. Raise \`ValueError\` if \`amount\` is not a positive number.
- \`withdraw(amount)\` takes money out and returns the new balance. Raise \`ValueError\` for a non positive amount and \`InsufficientFunds\` if \`amount\` is more than the balance. A failed call must change nothing.
- \`transactions\` is a read only property that returns a tuple of \`(kind, amount)\` pairs such as \`("deposit", 50)\`, oldest first. Only successful calls are recorded.`,
    starter: `class InsufficientFunds(Exception):
    pass


class BankAccount:
    def __init__(self, owner, balance=0):
        # keep state in underscore attributes like self._balance
        raise NotImplementedError

    @property
    def balance(self):
        raise NotImplementedError

    def deposit(self, amount):
        raise NotImplementedError

    def withdraw(self, amount):
        raise NotImplementedError`,
    checks: [
      {
        label: "deposit and withdraw move the balance",
        code: `a = BankAccount("Ada", 100)
assert a.deposit(50) == 150
assert a.withdraw(30) == 120
assert a.balance == 120`,
      },
      {
        label: "balance cannot be assigned from outside",
        code: `a = BankAccount("Ada", 100)
try:
    a.balance = 10**6
    raised = False
except AttributeError:
    raised = True
assert raised, "balance should be a property with no setter"
assert a.balance == 100`,
      },
      {
        label: "zero and negative amounts raise ValueError",
        code: `a = BankAccount("Ada", 100)
for method in (a.deposit, a.withdraw):
    for bad in (0, -5):
        try:
            method(bad)
            assert False, f"{method.__name__}({bad}) should raise"
        except ValueError:
            pass
assert a.balance == 100`,
      },
      {
        label: "overdraft raises InsufficientFunds and changes nothing",
        code: `a = BankAccount("Ada", 40)
try:
    a.withdraw(41)
    assert False, "should raise InsufficientFunds"
except InsufficientFunds:
    pass
assert a.balance == 40
assert issubclass(InsufficientFunds, Exception)`,
      },
      {
        label: "bad constructor arguments raise ValueError",
        code: `for args in (("Ada", -1), ("", 10)):
    try:
        BankAccount(*args)
        assert False, f"BankAccount{args} should raise"
    except ValueError:
        pass
assert BankAccount("Bo").balance == 0`,
      },
      {
        label: "transactions is a tuple snapshot of successful calls",
        code: `a = BankAccount("Ada", 0)
a.deposit(10)
a.withdraw(5)
try:
    a.withdraw(1000)
except InsufficientFunds:
    pass
t = a.transactions
assert isinstance(t, tuple)
assert t == (("deposit", 10), ("withdraw", 5)), t`,
      },
      {
        label: "owner is readable but read only",
        code: `a = BankAccount("Ada", 1)
assert a.owner == "Ada"
try:
    a.owner = "Eve"
    assert False, "owner should be read only"
except AttributeError:
    pass`,
      },
    ],
    solution: `class InsufficientFunds(Exception):
    """Raised when a withdrawal is larger than the balance."""


class BankAccount:
    def __init__(self, owner, balance=0):
        if not isinstance(owner, str) or not owner.strip():
            raise ValueError("owner must be a non empty string")
        if balance < 0:
            raise ValueError("opening balance cannot be negative")
        self._owner = owner
        self._balance = balance
        self._transactions = []

    @property
    def owner(self):
        return self._owner

    @property
    def balance(self):
        return self._balance

    @property
    def transactions(self):
        # a copy, so callers cannot append fake history
        return tuple(self._transactions)

    @staticmethod
    def _check_amount(amount):
        if isinstance(amount, bool) or not isinstance(amount, (int, float)) or amount <= 0:
            raise ValueError("amount must be a positive number")

    def deposit(self, amount):
        self._check_amount(amount)
        self._balance += amount
        self._transactions.append(("deposit", amount))
        return self._balance

    def withdraw(self, amount):
        self._check_amount(amount)
        if amount > self._balance:
            raise InsufficientFunds(f"balance {self._balance} is less than {amount}")
        self._balance -= amount
        self._transactions.append(("withdraw", amount))
        return self._balance`,
    why: "State lives in underscore attributes and is only exposed through properties, so the only way to change the balance is through methods that guard the invariant (never negative). Validating before mutating means a failed call leaves the object exactly as it was. Returning a tuple copy from `transactions` matters too, because handing out the internal list would let any caller rewrite history. Python has no truly private fields, so in an interview say that encapsulation here means a small public API plus validation, and the underscore is a contract, not a lock.",
  },
  {
    id: "oop-dr-shapes-abc",
    title: "Shape hierarchy with abc",
    level: 1,
    concept: "abstraction, inheritance and polymorphism",
    prompt: `Build a small shape hierarchy where the base class defines the contract and cannot be created on its own.

- \`Shape(ABC)\` with abstract methods \`area()\` and \`perimeter()\`. It also has a concrete method \`describe()\` that returns \`"<ClassName> with area <area to 2 decimals>"\`, for example \`"Square with area 16.00"\`. Write \`describe\` once, in \`Shape\`.
- \`Circle(radius)\`, \`Rectangle(width, height)\` and \`Square(side)\`. \`Square\` must be a subclass of \`Rectangle\`.
- Every constructor raises \`ValueError\` if any dimension is zero or negative.
- A module level function \`total_area(shapes)\` returns the sum of the areas of any iterable of shapes.
- \`Shape()\` must raise \`TypeError\`, and so must any subclass that forgets one of the abstract methods.`,
    starter: `import math
from abc import ABC, abstractmethod


class Shape:
    # make this abstract
    def describe(self):
        pass


class Circle(Shape):
    def __init__(self, radius):
        self.radius = radius


class Rectangle(Shape):
    def __init__(self, width, height):
        self.width = width
        self.height = height


class Square(Rectangle):
    pass


def total_area(shapes):
    pass`,
    checks: [
      {
        label: "Shape itself cannot be instantiated",
        code: `try:
    Shape()
    assert False, "Shape() should raise TypeError"
except TypeError:
    pass`,
      },
      {
        label: "Circle area and perimeter",
        code: `import math
c = Circle(2)
assert math.isclose(c.area(), math.pi * 4)
assert math.isclose(c.perimeter(), 4 * math.pi)`,
      },
      {
        label: "Rectangle area and perimeter",
        code: `r = Rectangle(2, 3)
assert r.area() == 6
assert r.perimeter() == 10`,
      },
      {
        label: "Square is a Rectangle and reuses its math",
        code: `s = Square(4)
assert isinstance(s, Rectangle) and isinstance(s, Shape)
assert s.area() == 16 and s.perimeter() == 16`,
      },
      {
        label: "describe is written once in Shape and uses the real class name",
        code: `assert Square(4).describe() == "Square with area 16.00"
assert Rectangle(1, 2).describe() == "Rectangle with area 2.00"
assert "describe" not in Square.__dict__ and "describe" not in Circle.__dict__`,
      },
      {
        label: "a subclass missing perimeter cannot be created",
        code: `class Blob(Shape):
    def area(self):
        return 1
try:
    Blob()
    assert False, "Blob() should raise TypeError"
except TypeError:
    pass`,
      },
      {
        label: "bad dimensions raise ValueError",
        code: `for make in (lambda: Circle(0), lambda: Rectangle(2, -1), lambda: Square(0)):
    try:
        make()
        assert False, "should raise ValueError"
    except ValueError:
        pass`,
      },
      {
        label: "total_area works on a mixed list",
        code: `import math
assert math.isclose(total_area([Square(2), Rectangle(1, 3), Circle(1)]), 7 + math.pi)
assert total_area([]) == 0`,
      },
    ],
    solution: `import math
from abc import ABC, abstractmethod


class Shape(ABC):
    @abstractmethod
    def area(self):
        ...

    @abstractmethod
    def perimeter(self):
        ...

    def describe(self):
        return f"{type(self).__name__} with area {self.area():.2f}"


def _require_positive(*values):
    for v in values:
        if v <= 0:
            raise ValueError("dimensions must be positive")


class Circle(Shape):
    def __init__(self, radius):
        _require_positive(radius)
        self.radius = radius

    def area(self):
        return math.pi * self.radius ** 2

    def perimeter(self):
        return 2 * math.pi * self.radius


class Rectangle(Shape):
    def __init__(self, width, height):
        _require_positive(width, height)
        self.width = width
        self.height = height

    def area(self):
        return self.width * self.height

    def perimeter(self):
        return 2 * (self.width + self.height)


class Square(Rectangle):
    def __init__(self, side):
        super().__init__(side, side)


def total_area(shapes):
    return sum(s.area() for s in shapes)`,
    why: "The ABC turns \"every shape has an area\" from a hope into a rule: Python refuses to build any class that still has an abstract method. `describe` lives in the base and calls `self.area()`, so each subclass plugs in its own math and the caller never checks types (that is polymorphism). `type(self).__name__` reports the real subclass. Interviewers love the follow up that `Square(Rectangle)` breaks Liskov substitution if width and height are mutable, because setting the width of a square changes its height. Here nothing mutates a shape after construction, so it is safe in practice, and read only properties would make it airtight.",
  },
  {
    id: "oop-dr-point-dunders",
    title: "Point that works in sets and dicts",
    level: 1,
    concept: "__eq__, __hash__, __repr__ and immutability",
    prompt: `Build an immutable 2D \`Point\` that behaves like a value, so two points with the same coordinates are interchangeable as set members and dict keys.

- \`Point(x, y)\` with read only properties \`x\` and \`y\`. Assigning \`p.x = 5\` raises \`AttributeError\`. Use \`__slots__\` so \`p.z = 1\` also raises \`AttributeError\`.
- \`__eq__\`: equal when both coordinates match. When the other object is not a \`Point\`, return \`NotImplemented\` (do not return \`False\` and do not raise).
- \`__hash__\` consistent with \`__eq__\`.
- \`__repr__\` returns exactly \`Point(1, 2)\` style text, so \`eval(repr(p)) == p\`.
- \`__add__\` returns a new \`Point\` with the coordinates added.`,
    starter: `class Point:
    def __init__(self, x, y):
        self.x = x
        self.y = y`,
    checks: [
      {
        label: "equal coordinates means equal points",
        code: `assert Point(1, 2) == Point(1, 2)
assert Point(1, 2) != Point(2, 1)`,
      },
      {
        label: "a set keeps one copy of equal points",
        code: `s = {Point(1, 2), Point(1, 2), Point(3, 4)}
assert len(s) == 2
assert Point(3, 4) in s`,
      },
      {
        label: "a fresh equal point finds the dict entry",
        code: `d = {Point(0, 0): "origin"}
assert d[Point(0, 0)] == "origin"
assert hash(Point(5, 6)) == hash(Point(5, 6))`,
      },
      {
        label: "repr round trips through eval",
        code: `p = Point(1, 2)
assert repr(p) == "Point(1, 2)", repr(p)
assert eval(repr(p)) == p`,
      },
      {
        label: "comparing with a tuple returns NotImplemented, not True",
        code: `p = Point(1, 2)
assert p.__eq__((1, 2)) is NotImplemented
assert p != (1, 2)`,
      },
      {
        label: "points are immutable and slotted",
        code: `p = Point(1, 2)
for attr in ("x", "z"):
    try:
        setattr(p, attr, 9)
        assert False, f"setting {attr} should raise"
    except AttributeError:
        pass
assert p.x == 1`,
      },
      {
        label: "adding points returns a new point",
        code: `a, b = Point(1, 2), Point(10, 20)
c = a + b
assert c == Point(11, 22)
assert a == Point(1, 2)`,
      },
    ],
    solution: `class Point:
    __slots__ = ("_x", "_y")

    def __init__(self, x, y):
        self._x = x
        self._y = y

    @property
    def x(self):
        return self._x

    @property
    def y(self):
        return self._y

    def __repr__(self):
        return f"Point({self._x!r}, {self._y!r})"

    def __eq__(self, other):
        if not isinstance(other, Point):
            return NotImplemented
        return (self._x, self._y) == (other._x, other._y)

    def __hash__(self):
        return hash((self._x, self._y))

    def __add__(self, other):
        if not isinstance(other, Point):
            return NotImplemented
        return Point(self._x + other._x, self._y + other._y)`,
    why: "The rule is that objects which compare equal must have equal hashes, so both are built from the same tuple. If you define `__eq__` without `__hash__`, Python sets `__hash__` to `None` and the class becomes unhashable, which is a classic gotcha. Hashing is only safe for immutable objects (mutate a key after inserting it and the dict can no longer find it), which is why the coordinates are read only. Returning `NotImplemented` lets Python try the other operand and then fall back to identity, instead of crashing or lying. In real code `@dataclass(frozen=True)` writes all of this for you, and saying so earns points.",
  },
  {
    id: "oop-dr-version-ordering",
    title: "Version numbers with total_ordering",
    level: 2,
    concept: "rich comparisons and functools.total_ordering",
    prompt: `Build a \`Version\` class that compares semantic style version strings numerically, so \`"1.2.10"\` is greater than \`"1.2.9"\` (plain string comparison gets this wrong).

- \`Version(text)\` parses dot separated non negative integers into a tuple \`parts\`. Raise \`ValueError\` for anything else: empty string, empty parts like \`"1..2"\` or \`"1.2."\`, letters like \`"1.a"\` or \`"v1"\`.
- Trailing zeros do not matter: \`Version("1.2") == Version("1.2.0")\`, and their hashes must match.
- Write only \`__eq__\` and \`__lt__\` and decorate the class with \`@functools.total_ordering\` to get \`<=\`, \`>\` and \`>=\`.
- Comparing with a non \`Version\` returns \`NotImplemented\` from both methods, so \`Version("1.0") < "2.0"\` raises \`TypeError\` and \`Version("1.0") == "1.0"\` is \`False\`.
- \`repr(Version("1.2.10"))\` is \`Version('1.2.10')\` and \`str()\` gives back the original text.`,
    starter: `from functools import total_ordering


class Version:
    def __init__(self, text):
        self.text = text

    def __lt__(self, other):
        return self.text < other.text`,
    checks: [
      {
        label: "1.2.10 is greater than 1.2.9",
        code: `assert Version("1.2.10") > Version("1.2.9")
assert Version("1.10") > Version("1.9.9")
assert Version("2") > Version("1.99.99")`,
      },
      {
        label: "sorting uses numeric order",
        code: `vs = [Version(s) for s in ["1.10.0", "1.2.9", "1.2.10", "0.9", "1.2"]]
assert [str(v) for v in sorted(vs)] == ["0.9", "1.2", "1.2.9", "1.2.10", "1.10.0"]
assert str(max(vs)) == "1.10.0"`,
      },
      {
        label: "trailing zeros are equal and hash the same",
        code: `assert Version("1.2") == Version("1.2.0") == Version("1.2.0.0")
assert hash(Version("1.2")) == hash(Version("1.2.0"))
assert len({Version("1.2"), Version("1.2.0")}) == 1
assert Version("1.2") < Version("1.2.1")`,
      },
      {
        label: "malformed strings raise ValueError",
        code: `for bad in ["", "1..2", "1.2.", "1.a", "v1.2", ".1", "1.-2"]:
    try:
        Version(bad)
        assert False, f"{bad!r} should raise"
    except ValueError:
        pass`,
      },
      {
        label: "total_ordering fills in <= and >=",
        code: `a, b = Version("1.0.1"), Version("1.0.2")
assert a <= b and b >= a and a <= Version("1.0.1")
assert not (a >= b)`,
      },
      {
        label: "comparing with a str is not silently allowed",
        code: `assert (Version("1.0") == "1.0") is False
try:
    Version("1.0") < "2.0"
    assert False, "should raise TypeError"
except TypeError:
    pass`,
      },
      {
        label: "repr and str",
        code: `v = Version("1.2.10")
assert repr(v) == "Version('1.2.10')"
assert str(v) == "1.2.10"
assert v.parts == (1, 2, 10)`,
      },
    ],
    solution: `from functools import total_ordering


@total_ordering
class Version:
    def __init__(self, text):
        if not isinstance(text, str) or not text:
            raise ValueError("version must be a non empty string")
        pieces = text.split(".")
        if not all(p.isascii() and p.isdigit() for p in pieces):
            raise ValueError(f"bad version: {text!r}")
        self._text = text
        self.parts = tuple(int(p) for p in pieces)

    def _key(self):
        parts = list(self.parts)
        while len(parts) > 1 and parts[-1] == 0:
            parts.pop()
        return tuple(parts)

    def __eq__(self, other):
        if not isinstance(other, Version):
            return NotImplemented
        return self._key() == other._key()

    def __lt__(self, other):
        if not isinstance(other, Version):
            return NotImplemented
        return self._key() < other._key()

    def __hash__(self):
        return hash(self._key())

    def __repr__(self):
        return f"Version({self._text!r})"

    def __str__(self):
        return self._text`,
    why: "Tuples of ints already compare lexicographically and numerically, so the whole class is \"parse once, compare tuples\". Normalizing away trailing zeros in one `_key` method and using it for equality, ordering and hashing keeps all three consistent, which is the real lesson. `total_ordering` derives the other operators from `__eq__` and `__lt__`, and returning `NotImplemented` (not `False`) lets Python raise a proper `TypeError` for nonsense comparisons. `isdigit` alone accepts characters like superscript two, so `isascii` is added.",
  },
  {
    id: "oop-dr-custom-iterator",
    title: "Custom iterable and iterator",
    level: 2,
    concept: "the iterator protocol, __iter__ and __next__",
    prompt: `Rebuild a simplified \`range\` to learn the difference between an iterable (can be looped over many times) and an iterator (a one pass cursor).

- \`MyRange(start, stop, step=1)\`. Raise \`ValueError\` if \`step\` is 0. Negative steps count down, like \`range\`.
- \`MyRange.__iter__\` returns a brand new \`MyRangeIterator\` every time, so the same \`MyRange\` can be looped over twice and two loops over it do not interfere.
- \`MyRangeIterator\` has \`__iter__\` that returns \`self\` and \`__next__\` that returns the next value or raises \`StopIteration\`. Once exhausted it keeps raising \`StopIteration\`.
- \`len(MyRange(...))\` matches \`len(range(...))\` for the same arguments, computed with arithmetic (do not loop).
- Do not use \`range\`, generators or \`yield\` anywhere. The point is to write the protocol by hand.`,
    starter: `class MyRange:
    def __init__(self, start, stop, step=1):
        self.start, self.stop, self.step = start, stop, step

    def __iter__(self):
        raise NotImplementedError

    def __len__(self):
        raise NotImplementedError


class MyRangeIterator:
    def __init__(self, current, stop, step):
        raise NotImplementedError

    def __iter__(self):
        raise NotImplementedError

    def __next__(self):
        raise NotImplementedError`,
    checks: [
      {
        label: "counts up like range",
        code: `assert list(MyRange(0, 5)) == [0, 1, 2, 3, 4]
assert list(MyRange(2, 11, 3)) == [2, 5, 8]
assert list(MyRange(5, 5)) == []`,
      },
      {
        label: "negative step counts down",
        code: `assert list(MyRange(5, 0, -2)) == [5, 3, 1]
assert list(MyRange(0, 5, -1)) == []`,
      },
      {
        label: "the same MyRange can be looped twice",
        code: `r = MyRange(0, 3)
assert list(r) == [0, 1, 2]
assert list(r) == [0, 1, 2]
assert [(a, b) for a in r for b in r][:4] == [(0, 0), (0, 1), (0, 2), (1, 0)]`,
      },
      {
        label: "the iterator is its own iterator and is one pass",
        code: `it = iter(MyRange(0, 2))
assert isinstance(it, MyRangeIterator)
assert iter(it) is it
assert next(it) == 0 and next(it) == 1
for _ in range(3):
    try:
        next(it)
        assert False, "should raise StopIteration"
    except StopIteration:
        pass`,
      },
      {
        label: "step 0 raises ValueError",
        code: `try:
    MyRange(0, 10, 0)
    assert False, "should raise ValueError"
except ValueError:
    pass`,
      },
      {
        label: "len matches the built in range",
        code: `for args in [(0, 10), (0, 10, 3), (10, 0, -3), (5, 5), (5, 0), (0, 5, -1), (-7, 8, 4)]:
    assert len(MyRange(*args)) == len(range(*args)), args`,
      },
      {
        label: "the iterable is not itself an iterator",
        code: `r = MyRange(0, 3)
assert not hasattr(r, "__next__"), "MyRange should hand out iterators, not be one"
a, b = iter(r), iter(r)
assert a is not b
assert next(a) == 0 and next(a) == 1 and next(b) == 0`,
      },
    ],
    solution: `class MyRange:
    def __init__(self, start, stop, step=1):
        if step == 0:
            raise ValueError("step must not be zero")
        self.start, self.stop, self.step = start, stop, step

    def __iter__(self):
        # a fresh cursor each time, so loops never share state
        return MyRangeIterator(self.start, self.stop, self.step)

    def __len__(self):
        if self.step > 0:
            n = (self.stop - self.start + self.step - 1) // self.step
        else:
            n = (self.start - self.stop - self.step - 1) // (-self.step)
        return max(0, n)


class MyRangeIterator:
    def __init__(self, current, stop, step):
        self._current = current
        self._stop = stop
        self._step = step

    def __iter__(self):
        return self

    def __next__(self):
        done = self._current >= self._stop if self._step > 0 else self._current <= self._stop
        if done:
            raise StopIteration
        value = self._current
        self._current += self._step
        return value`,
    why: "A `for` loop calls `iter()` once and then `next()` until `StopIteration`. Keeping the cursor in a separate iterator object is what lets one `MyRange` be looped many times and nested, while the iterator itself is deliberately single use (that is why `iter(it) is it`). If `MyRange` returned `self` from `__iter__` and kept the position on itself, the nested loop check would break, which is the common bug. In everyday Python you would write `__iter__` as a generator with `yield`, and the generator object is exactly this iterator class written for you.",
  },
  {
    id: "oop-dr-context-manager",
    title: "Context manager that tracks open and close",
    level: 2,
    concept: "__enter__, __exit__ and exception suppression",
    prompt: `Build a \`Session\` context manager that always cleans up, records what happened and times itself.

- \`Session(name, log, suppress=())\`. \`log\` is a list you append strings to. \`suppress\` is a tuple of exception types to swallow.
- \`__enter__\` appends \`"open <name>"\`, starts a timer and returns the session itself. Entering a session a second time raises \`RuntimeError\` (sessions are single use).
- \`__exit__\` always appends \`"close <name>"\` and sets \`self.elapsed\` to the seconds spent inside (a float from \`time.perf_counter\`). If the block raised, first append \`"error <ExceptionClassName>"\` and store the exception class in \`self.error\`.
- The exception is swallowed only if it is an instance of one of the \`suppress\` types (subclasses count). Everything else propagates.`,
    starter: `import time


class Session:
    def __init__(self, name, log, suppress=()):
        self.name = name
        self.log = log

    def __enter__(self):
        pass

    def __exit__(self, exc_type, exc, tb):
        pass`,
    checks: [
      {
        label: "enter returns the session and logs open then close",
        code: `log = []
with Session("db", log) as s:
    assert isinstance(s, Session)
    assert log == ["open db"]
assert log == ["open db", "close db"]
assert s.error is None`,
      },
      {
        label: "an error still closes and then propagates",
        code: `log = []
try:
    with Session("db", log):
        raise KeyError("x")
    assert False, "KeyError should propagate"
except KeyError:
    pass
assert log == ["open db", "error KeyError", "close db"]`,
      },
      {
        label: "listed exceptions are suppressed",
        code: `log = []
with Session("job", log, suppress=(ValueError,)) as s:
    raise ValueError("bad")
assert s.error is ValueError
assert log[-1] == "close job"`,
      },
      {
        label: "subclasses are suppressed, unrelated types are not",
        code: `with Session("a", [], suppress=(LookupError,)):
    raise KeyError("k")
try:
    with Session("b", [], suppress=(LookupError,)):
        raise TypeError("t")
    assert False, "TypeError should propagate"
except TypeError:
    pass`,
      },
      {
        label: "nested sessions close in reverse order",
        code: `log = []
with Session("outer", log):
    with Session("inner", log):
        pass
assert log == ["open outer", "open inner", "close inner", "close outer"]`,
      },
      {
        label: "a session cannot be entered twice",
        code: `s = Session("once", [])
with s:
    pass
try:
    with s:
        pass
    assert False, "second enter should raise RuntimeError"
except RuntimeError:
    pass`,
      },
      {
        label: "elapsed is measured in seconds",
        code: `import time
with Session("t", []) as s:
    time.sleep(0.02)
assert isinstance(s.elapsed, float)
assert 0.015 <= s.elapsed < 1.0, s.elapsed`,
      },
    ],
    solution: `import time


class Session:
    def __init__(self, name, log, suppress=()):
        self.name = name
        self.log = log
        self.suppress = tuple(suppress)
        self.elapsed = None
        self.error = None
        self._used = False
        self._start = None

    def __enter__(self):
        if self._used:
            raise RuntimeError("a Session can only be entered once")
        self._used = True
        self.log.append(f"open {self.name}")
        self._start = time.perf_counter()
        return self

    def __exit__(self, exc_type, exc, tb):
        self.elapsed = time.perf_counter() - self._start
        if exc_type is not None:
            self.error = exc_type
            self.log.append(f"error {exc_type.__name__}")
        self.log.append(f"close {self.name}")
        # a truthy return value tells Python to swallow the exception
        return exc_type is not None and issubclass(exc_type, self.suppress)`,
    why: "`with` guarantees `__exit__` runs whether the block finishes or raises, which is why cleanup belongs there and not after the block. The return value of `__exit__` is the suppression switch: truthy swallows the exception, falsy lets it propagate, so returning `None` by accident is safe but returning `True` by accident hides bugs. `issubclass(exc_type, self.suppress)` with a tuple handles subclasses for free, and an empty tuple simply returns `False`. The single use guard is a real design choice for resources like connections. `contextlib.contextmanager` can build the same thing from a generator.",
  },
  {
    id: "oop-dr-classmethod-constructors",
    title: "Alternative constructors with @classmethod",
    level: 1,
    concept: "classmethod, staticmethod and class attributes",
    prompt: `Build an \`Employee\` class with alternative constructors that also work for subclasses.

- \`Employee(name, salary)\`. Raise \`ValueError\` if the name is invalid (see below) or the salary is negative.
- Class attribute \`raise_pct = 0.05\`. \`apply_raise()\` multiplies the salary by \`1 + raise_pct\`, rounds to an int, stores it and returns it. It must read the rate through \`self\` so a subclass can override it.
- \`@classmethod from_string(cls, text)\` parses \`"Ada, 120000"\` (spaces around parts allowed). Raise \`ValueError\` if there are not exactly two parts or the salary is not an integer.
- \`@classmethod from_dict(cls, data)\` builds from \`{"name": ..., "salary": ...}\`.
- \`@staticmethod is_valid_name(name)\` returns \`True\` for a non blank string with no digits.
- \`class Manager(Employee)\` only sets \`raise_pct = 0.10\`. \`Manager.from_string(...)\` must return a \`Manager\`.
- \`__repr__\` returns \`Employee('Ada', 120000)\` style text using the real class name.`,
    starter: `class Employee:
    raise_pct = 0.05

    def __init__(self, name, salary):
        self.name = name
        self.salary = salary

    @classmethod
    def from_string(cls, text):
        name, salary = text.split(",")
        return Employee(name, int(salary))


class Manager(Employee):
    raise_pct = 0.10`,
    checks: [
      {
        label: "from_string trims and converts",
        code: `e = Employee.from_string("  Ada ,  120000 ")
assert e.name == "Ada" and e.salary == 120000
assert type(e) is Employee`,
      },
      {
        label: "subclass constructors return the subclass",
        code: `m = Manager.from_string("Bo,200")
assert type(m) is Manager, type(m)
assert type(Manager.from_dict({"name": "Cy", "salary": 10})) is Manager`,
      },
      {
        label: "malformed strings raise ValueError",
        code: `for bad in ["Ada", "Ada,abc", "Ada,1,2", "4da,100", " ,100"]:
    try:
        Employee.from_string(bad)
        assert False, f"{bad!r} should raise"
    except ValueError:
        pass`,
      },
      {
        label: "is_valid_name works on the class and on instances",
        code: `assert Employee.is_valid_name("Grace") is True
assert Employee.is_valid_name("R2D2") is False
assert Employee.is_valid_name("   ") is False
assert Employee("Ada", 1).is_valid_name("Linus") is True`,
      },
      {
        label: "apply_raise uses the subclass rate",
        code: `assert Employee("Ada", 100000).apply_raise() == 105000
m = Manager("Bo", 100000)
assert m.apply_raise() == 110000 and m.salary == 110000`,
      },
      {
        label: "repr uses the real class name",
        code: `assert repr(Employee("Ada", 5)) == "Employee('Ada', 5)"
assert repr(Manager("Bo", 200)) == "Manager('Bo', 200)"`,
      },
      {
        label: "constructor validates",
        code: `for args in (("Ada", -1), ("", 10)):
    try:
        Employee(*args)
        assert False, f"{args} should raise"
    except ValueError:
        pass`,
      },
    ],
    solution: `class Employee:
    raise_pct = 0.05

    def __init__(self, name, salary):
        if not self.is_valid_name(name):
            raise ValueError(f"invalid name: {name!r}")
        if salary < 0:
            raise ValueError("salary cannot be negative")
        self.name = name
        self.salary = salary

    @classmethod
    def from_string(cls, text):
        parts = [p.strip() for p in text.split(",")]
        if len(parts) != 2:
            raise ValueError(f"expected 'name, salary', got {text!r}")
        name, raw_salary = parts
        try:
            salary = int(raw_salary)
        except ValueError:
            raise ValueError(f"salary must be an integer, got {raw_salary!r}") from None
        return cls(name, salary)

    @classmethod
    def from_dict(cls, data):
        return cls(data["name"], int(data["salary"]))

    @staticmethod
    def is_valid_name(name):
        return isinstance(name, str) and name.strip() != "" and not any(c.isdigit() for c in name)

    def apply_raise(self):
        self.salary = round(self.salary * (1 + self.raise_pct))
        return self.salary

    def __repr__(self):
        return f"{type(self).__name__}({self.name!r}, {self.salary})"


class Manager(Employee):
    raise_pct = 0.10`,
    why: "A classmethod receives the class it was called on, so `return cls(...)` builds a `Manager` when called as `Manager.from_string`. Hardcoding `Employee(...)` is the bug the starter shows. A staticmethod is just a function that lives in the class namespace because it belongs to the concept, and it needs neither `self` nor `cls`. Reading `self.raise_pct` finds the subclass attribute first through normal attribute lookup, which is how class level configuration gets overridden without touching methods. Python has no constructor overloading, so named classmethod constructors are the idiom (`dict.fromkeys` and `datetime.fromtimestamp` are real examples).",
  },
  {
    id: "oop-dr-stack-queue-abc",
    title: "Stack and Queue behind one interface",
    level: 1,
    concept: "interfaces with ABC and coding to an abstraction",
    prompt: `Define one container interface and two implementations, then write a function that works with either one without knowing which it got.

- \`class EmptyError(Exception)\`.
- \`Container(ABC)\` with abstract \`push(item)\`, \`pop()\`, \`peek()\` and \`__len__()\`, plus a concrete \`is_empty()\` written once in \`Container\` using \`len(self)\`.
- \`Stack(Container)\` is last in first out, backed by a list.
- \`Queue(Container)\` is first in first out, backed by \`collections.deque\` so both ends are O(1).
- \`pop()\` and \`peek()\` on an empty container raise \`EmptyError\`. \`peek()\` never removes anything.
- \`drain(container)\` pops until empty and returns the popped items as a list.`,
    starter: `from abc import ABC, abstractmethod
from collections import deque


class EmptyError(Exception):
    pass


class Container(ABC):
    pass


class Stack(Container):
    pass


class Queue(Container):
    pass


def drain(container):
    pass`,
    checks: [
      {
        label: "stack is last in first out",
        code: `s = Stack()
for x in (1, 2, 3):
    s.push(x)
assert s.peek() == 3 and len(s) == 3
assert s.pop() == 3 and s.pop() == 2 and len(s) == 1`,
      },
      {
        label: "queue is first in first out",
        code: `q = Queue()
for x in "abc":
    q.push(x)
assert q.peek() == "a" and len(q) == 3
assert q.pop() == "a" and q.pop() == "b"`,
      },
      {
        label: "empty pop and peek raise EmptyError",
        code: `for c in (Stack(), Queue()):
    for op in (c.pop, c.peek):
        try:
            op()
            assert False, "should raise EmptyError"
        except EmptyError:
            pass`,
      },
      {
        label: "is_empty is inherited from Container",
        code: `s = Stack()
assert s.is_empty()
s.push(1)
assert not s.is_empty()
assert "is_empty" not in Stack.__dict__ and "is_empty" not in Queue.__dict__`,
      },
      {
        label: "Container is abstract and both are Containers",
        code: `try:
    Container()
    assert False, "Container() should raise TypeError"
except TypeError:
    pass
assert isinstance(Stack(), Container) and isinstance(Queue(), Container)`,
      },
      {
        label: "drain works for either implementation",
        code: `s, q = Stack(), Queue()
for x in (1, 2, 3):
    s.push(x)
    q.push(x)
assert drain(s) == [3, 2, 1]
assert drain(q) == [1, 2, 3]
assert s.is_empty() and q.is_empty()`,
      },
      {
        label: "a half built subclass cannot be created",
        code: `class Broken(Container):
    def push(self, item):
        pass
try:
    Broken()
    assert False, "should raise TypeError"
except TypeError:
    pass`,
      },
    ],
    solution: `from abc import ABC, abstractmethod
from collections import deque


class EmptyError(Exception):
    pass


class Container(ABC):
    @abstractmethod
    def push(self, item):
        ...

    @abstractmethod
    def pop(self):
        ...

    @abstractmethod
    def peek(self):
        ...

    @abstractmethod
    def __len__(self):
        ...

    def is_empty(self):
        return len(self) == 0


class Stack(Container):
    def __init__(self):
        self._items = []

    def push(self, item):
        self._items.append(item)

    def pop(self):
        if not self._items:
            raise EmptyError("pop from empty stack")
        return self._items.pop()

    def peek(self):
        if not self._items:
            raise EmptyError("peek at empty stack")
        return self._items[-1]

    def __len__(self):
        return len(self._items)


class Queue(Container):
    def __init__(self):
        self._items = deque()

    def push(self, item):
        self._items.append(item)

    def pop(self):
        if not self._items:
            raise EmptyError("pop from empty queue")
        return self._items.popleft()

    def peek(self):
        if not self._items:
            raise EmptyError("peek at empty queue")
        return self._items[0]

    def __len__(self):
        return len(self._items)


def drain(container):
    out = []
    while not container.is_empty():
        out.append(container.pop())
    return out`,
    why: "`drain` depends only on the `Container` interface, so it works with any implementation, including ones written later (that is dependency inversion in miniature). Shared behavior like `is_empty` goes in the base class once, and the ABC refuses half finished subclasses at construction time instead of failing later. The queue uses `deque` because `list.pop(0)` shifts every element and is O(n), a detail interviewers ask about. Defining `__len__` also makes the containers falsy when empty, so `if not stack:` just works.",
  },
  {
    id: "oop-dr-strategy-discounts",
    title: "Strategy pattern for discounts",
    level: 2,
    concept: "strategy pattern and the open closed principle",
    prompt: `Build a checkout whose discount rule is a pluggable object, so new promotions never require editing \`Checkout\`.

- \`DiscountStrategy(ABC)\` with abstract \`apply(subtotal)\` that returns the discounted subtotal.
- \`NoDiscount()\` returns the subtotal unchanged.
- \`PercentOff(pct)\` takes \`pct\` percent off. Raise \`ValueError\` unless \`0 < pct <= 100\`.
- \`FlatOff(amount)\` subtracts a fixed amount but never goes below 0. Raise \`ValueError\` if \`amount <= 0\`.
- \`Checkout(strategy=None)\` defaults to \`NoDiscount()\`. It has \`add(name, price, qty=1)\` (raise \`ValueError\` for a negative price or \`qty < 1\`), \`subtotal()\`, \`total()\` (the strategy applied to the subtotal, rounded to 2 decimals) and \`set_strategy(strategy)\` to swap rules at runtime.
- Both the constructor and \`set_strategy\` raise \`TypeError\` if given something that is not a \`DiscountStrategy\`.`,
    starter: `from abc import ABC, abstractmethod


class Checkout:
    def __init__(self, discount_type="none", value=0):
        self.discount_type = discount_type
        self.value = value
        self.lines = []

    def add(self, name, price, qty=1):
        self.lines.append((name, price, qty))

    def total(self):
        subtotal = sum(p * q for _, p, q in self.lines)
        # adding a new promotion means editing this if chain
        if self.discount_type == "percent":
            return subtotal * (1 - self.value / 100)
        return subtotal`,
    checks: [
      {
        label: "default is no discount",
        code: `c = Checkout()
c.add("book", 20, 2)
c.add("pen", 5, 2)
assert c.subtotal() == 50 and c.total() == 50`,
      },
      {
        label: "PercentOff and FlatOff",
        code: `c = Checkout(PercentOff(20))
c.add("book", 20, 2)
c.add("pen", 5, 2)
assert c.total() == 40.0
c.set_strategy(FlatOff(15))
assert c.total() == 35`,
      },
      {
        label: "FlatOff never goes negative",
        code: `c = Checkout(FlatOff(80))
c.add("pen", 5, 2)
assert c.total() == 0`,
      },
      {
        label: "total rounds to 2 decimals",
        code: `c = Checkout(PercentOff(10))
c.add("thing", 19.99, 3)
assert c.total() == 53.97, c.total()`,
      },
      {
        label: "a brand new strategy works without editing Checkout",
        code: `class BulkDiscount(DiscountStrategy):
    def apply(self, subtotal):
        return subtotal * 0.9 if subtotal >= 100 else subtotal
c = Checkout(BulkDiscount())
c.add("chair", 50, 2)
assert c.total() == 90.0`,
      },
      {
        label: "bad strategies and bad settings are rejected",
        code: `for bad in (lambda: PercentOff(0), lambda: PercentOff(150), lambda: FlatOff(0)):
    try:
        bad()
        assert False, "should raise ValueError"
    except ValueError:
        pass
for make in (lambda: Checkout("percent"), lambda: Checkout().set_strategy(0.2)):
    try:
        make()
        assert False, "should raise TypeError"
    except TypeError:
        pass`,
      },
      {
        label: "add validates price and quantity",
        code: `c = Checkout()
for args in (("x", -1, 1), ("x", 5, 0)):
    try:
        c.add(*args)
        assert False, f"{args} should raise"
    except ValueError:
        pass
assert c.subtotal() == 0`,
      },
    ],
    solution: `from abc import ABC, abstractmethod


class DiscountStrategy(ABC):
    @abstractmethod
    def apply(self, subtotal):
        """Return the discounted subtotal."""


class NoDiscount(DiscountStrategy):
    def apply(self, subtotal):
        return subtotal


class PercentOff(DiscountStrategy):
    def __init__(self, pct):
        if not 0 < pct <= 100:
            raise ValueError("pct must be in (0, 100]")
        self.pct = pct

    def apply(self, subtotal):
        return subtotal * (1 - self.pct / 100)


class FlatOff(DiscountStrategy):
    def __init__(self, amount):
        if amount <= 0:
            raise ValueError("amount must be positive")
        self.amount = amount

    def apply(self, subtotal):
        return max(0, subtotal - self.amount)


class Checkout:
    def __init__(self, strategy=None):
        self._lines = []
        self.set_strategy(NoDiscount() if strategy is None else strategy)

    def set_strategy(self, strategy):
        if not isinstance(strategy, DiscountStrategy):
            raise TypeError("strategy must be a DiscountStrategy")
        self._strategy = strategy

    def add(self, name, price, qty=1):
        if price < 0 or qty < 1:
            raise ValueError("price must be >= 0 and qty >= 1")
        self._lines.append((name, price, qty))

    def subtotal(self):
        return sum(price * qty for _, price, qty in self._lines)

    def total(self):
        return round(self._strategy.apply(self.subtotal()), 2)`,
    why: "The starter's if chain grows every time marketing invents a promotion, so `Checkout` is never closed for modification. With Strategy, `Checkout` depends on one small interface and each rule is its own class that can be tested alone and swapped at runtime (composition over inheritance). Note `strategy is None` rather than `strategy or NoDiscount()`, because any object that defines `__len__` or `__bool__` could be falsy. In Python a strategy can also just be a function, and saying that shows you know the pattern is about the idea, not the class ceremony. Real money code would use integer cents or `Decimal`.",
  },
  {
    id: "oop-dr-observer-event-bus",
    title: "Observer with an event bus",
    level: 2,
    concept: "observer pattern and loose coupling",
    prompt: `Build an in process event bus where publishers and subscribers never import each other.

- \`EventBus()\` with a public list \`errors\`.
- \`subscribe(event, handler)\` registers a callable for an event name and returns an \`unsubscribe\` function that removes it again. Raise \`TypeError\` if \`handler\` is not callable. Subscribing the same handler to the same event twice registers it once.
- \`unsubscribe(event, handler)\` returns \`True\` if it removed something and \`False\` otherwise (never raises).
- \`publish(event, payload=None)\` calls every handler for that event with \`payload\`, in subscription order, and returns how many handlers it called.
- A handler that raises must not stop the others. Append \`(event, exception)\` to \`errors\` and keep going.
- Handlers may subscribe or unsubscribe while a publish is running. Changes take effect from the next publish, and no handler in the current publish may be skipped.`,
    starter: `class EventBus:
    def __init__(self):
        self._handlers = {}
        self.errors = []

    def subscribe(self, event, handler):
        self._handlers.setdefault(event, []).append(handler)

    def unsubscribe(self, event, handler):
        self._handlers[event].remove(handler)

    def publish(self, event, payload=None):
        for handler in self._handlers.get(event, []):
            handler(payload)`,
    checks: [
      {
        label: "handlers get the payload in subscription order",
        code: `bus, seen = EventBus(), []
bus.subscribe("order", lambda p: seen.append(("a", p)))
bus.subscribe("order", lambda p: seen.append(("b", p)))
assert bus.publish("order", 42) == 2
assert seen == [("a", 42), ("b", 42)]`,
      },
      {
        label: "events are isolated and empty events return 0",
        code: `bus, seen = EventBus(), []
bus.subscribe("a", seen.append)
assert bus.publish("b", 1) == 0
assert seen == []`,
      },
      {
        label: "unsubscribe and the returned function both work",
        code: `bus, seen = EventBus(), []
h1 = lambda p: seen.append(1)
h2 = lambda p: seen.append(2)
bus.subscribe("e", h1)
undo = bus.subscribe("e", h2)
assert bus.unsubscribe("e", h1) is True
undo()
assert bus.publish("e") == 0 and seen == []
assert bus.unsubscribe("e", h1) is False
assert bus.unsubscribe("never", h1) is False`,
      },
      {
        label: "the same handler is registered once",
        code: `bus, seen = EventBus(), []
bus.subscribe("e", seen.append)
bus.subscribe("e", seen.append)
assert bus.publish("e", "x") == 1 and seen == ["x"]`,
      },
      {
        label: "a failing handler does not stop the others",
        code: `bus, seen = EventBus(), []
def boom(p):
    raise RuntimeError("handler broke")
bus.subscribe("e", boom)
bus.subscribe("e", seen.append)
assert bus.publish("e", 7) == 2
assert seen == [7]
assert len(bus.errors) == 1 and bus.errors[0][0] == "e"
assert isinstance(bus.errors[0][1], RuntimeError)`,
      },
      {
        label: "unsubscribing during publish skips nobody",
        code: `bus, seen = EventBus(), []
def once(p):
    seen.append("once")
    bus.unsubscribe("e", once)
bus.subscribe("e", once)
bus.subscribe("e", lambda p: seen.append("after"))
bus.publish("e")
assert seen == ["once", "after"], seen
bus.publish("e")
assert seen == ["once", "after", "after"], seen`,
      },
      {
        label: "non callables are rejected",
        code: `try:
    EventBus().subscribe("e", "not a function")
    assert False, "should raise TypeError"
except TypeError:
    pass`,
      },
    ],
    solution: `class EventBus:
    def __init__(self):
        self._handlers = {}
        self.errors = []

    def subscribe(self, event, handler):
        if not callable(handler):
            raise TypeError("handler must be callable")
        handlers = self._handlers.setdefault(event, [])
        if handler not in handlers:
            handlers.append(handler)
        return lambda: self.unsubscribe(event, handler)

    def unsubscribe(self, event, handler):
        handlers = self._handlers.get(event)
        if handlers and handler in handlers:
            handlers.remove(handler)
            return True
        return False

    def publish(self, event, payload=None):
        called = 0
        # iterate over a snapshot so handlers can change subscriptions safely
        for handler in list(self._handlers.get(event, ())):
            try:
                handler(payload)
            except Exception as exc:
                self.errors.append((event, exc))
            called += 1
        return called`,
    why: "The bus is the only thing both sides know about, so you can add a new listener (send an email when an order is placed) without touching the publisher. Iterating over a snapshot is the key detail, because removing an item from a list while looping over it makes the loop skip the next element, which is exactly the bug the starter has. Catching per handler keeps one broken subscriber from taking down the rest. In an interview mention the tradeoffs: synchronous handlers block the publisher, strong references can leak memory (`weakref` helps), and across processes this becomes a message queue like Kafka or SNS.",
  },
  {
    id: "oop-dr-decorator-notifier",
    title: "Decorator pattern for notifications",
    level: 2,
    concept: "decorator pattern and composition over inheritance",
    prompt: `Build notifiers that you can stack at runtime instead of writing a subclass for every combination (EmailAndSms, EmailAndSlack, EmailAndSmsAndSlack and so on).

- \`Notifier(ABC)\` with abstract \`send(message)\` that returns a list of delivery records (strings).
- \`EmailNotifier(address)\`: \`send("hi")\` returns \`["email:<address>:hi"]\`.
- \`NotifierDecorator(wrapped)\` is a \`Notifier\` that holds another \`Notifier\` and by default just delegates \`send\` to it. Raise \`TypeError\` if \`wrapped\` is not a \`Notifier\`.
- \`SMSDecorator(wrapped, phone)\` returns the wrapped records plus \`"sms:<phone>:<message>"\`.
- \`SlackDecorator(wrapped, channel)\` returns the wrapped records plus \`"slack:<channel>:<message>"\`.
- \`PrefixDecorator(wrapped, prefix)\` adds nothing itself but passes \`prefix + message\` down to the wrapped notifier.
- Order matters: the innermost notifier's records come first.`,
    starter: `from abc import ABC, abstractmethod


class Notifier(ABC):
    @abstractmethod
    def send(self, message):
        ...


class EmailNotifier(Notifier):
    def __init__(self, address):
        self.address = address

    def send(self, message):
        return [f"email:{self.address}:{message}"]


class NotifierDecorator(Notifier):
    def __init__(self, wrapped):
        raise NotImplementedError

    def send(self, message):
        raise NotImplementedError


class SMSDecorator(NotifierDecorator):
    pass


class SlackDecorator(NotifierDecorator):
    pass


class PrefixDecorator(NotifierDecorator):
    pass`,
    checks: [
      {
        label: "email alone",
        code: `assert EmailNotifier("a@x.com").send("hi") == ["email:a@x.com:hi"]`,
      },
      {
        label: "SMS adds a record after the wrapped one",
        code: `n = SMSDecorator(EmailNotifier("a@x.com"), "555")
assert n.send("hi") == ["email:a@x.com:hi", "sms:555:hi"]`,
      },
      {
        label: "decorators stack in any combination",
        code: `n = SlackDecorator(SMSDecorator(EmailNotifier("a@x.com"), "555"), "#ops")
assert n.send("down") == ["email:a@x.com:down", "sms:555:down", "slack:#ops:down"]
n2 = SMSDecorator(SlackDecorator(EmailNotifier("a@x.com"), "#ops"), "555")
assert n2.send("up") == ["email:a@x.com:up", "slack:#ops:up", "sms:555:up"]`,
      },
      {
        label: "a prefix on the outside reaches every layer",
        code: `n = PrefixDecorator(SMSDecorator(EmailNotifier("a@x.com"), "555"), "[URGENT] ")
assert n.send("db") == ["email:a@x.com:[URGENT] db", "sms:555:[URGENT] db"]`,
      },
      {
        label: "a prefix on the inside only changes what is below it",
        code: `n = SMSDecorator(PrefixDecorator(EmailNotifier("a@x.com"), "[U] "), "555")
assert n.send("db") == ["email:a@x.com:[U] db", "sms:555:db"]`,
      },
      {
        label: "every decorator is itself a Notifier",
        code: `n = SMSDecorator(EmailNotifier("a@x.com"), "555")
assert isinstance(n, Notifier) and isinstance(n, NotifierDecorator)
assert NotifierDecorator(EmailNotifier("b@x.com")).send("x") == ["email:b@x.com:x"]`,
      },
      {
        label: "wrapping something that is not a Notifier fails fast",
        code: `try:
    SMSDecorator("a@x.com", "555")
    assert False, "should raise TypeError"
except TypeError:
    pass`,
      },
    ],
    solution: `from abc import ABC, abstractmethod


class Notifier(ABC):
    @abstractmethod
    def send(self, message):
        """Deliver message and return a list of delivery records."""


class EmailNotifier(Notifier):
    def __init__(self, address):
        self.address = address

    def send(self, message):
        return [f"email:{self.address}:{message}"]


class NotifierDecorator(Notifier):
    def __init__(self, wrapped):
        if not isinstance(wrapped, Notifier):
            raise TypeError("wrapped must be a Notifier")
        self._wrapped = wrapped

    def send(self, message):
        return self._wrapped.send(message)


class SMSDecorator(NotifierDecorator):
    def __init__(self, wrapped, phone):
        super().__init__(wrapped)
        self.phone = phone

    def send(self, message):
        return super().send(message) + [f"sms:{self.phone}:{message}"]


class SlackDecorator(NotifierDecorator):
    def __init__(self, wrapped, channel):
        super().__init__(wrapped)
        self.channel = channel

    def send(self, message):
        return super().send(message) + [f"slack:{self.channel}:{message}"]


class PrefixDecorator(NotifierDecorator):
    def __init__(self, wrapped, prefix):
        super().__init__(wrapped)
        self.prefix = prefix

    def send(self, message):
        return super().send(self.prefix + message)`,
    why: "A decorator has the same interface as the thing it wraps and holds a reference to it, so callers cannot tell the difference and you can nest as deep as you like. With three channels, subclassing needs a class for each combination (seven of them), while decorators need one class per channel. The base `NotifierDecorator` holds the delegation so each concrete decorator only writes what it adds. Do not confuse this with Python's `@decorator` syntax, which wraps functions. They share an idea but interviewers want to hear that you know the difference.",
  },
  {
    id: "oop-dr-factory-registry",
    title: "Factory that registers classes by name",
    level: 2,
    concept: "factory pattern with a self registering registry",
    prompt: `Build an exporter factory where new formats register themselves with a class decorator, so the factory never needs an if chain or an edit when a format is added.

- \`class Exporter\` base with \`export(rows)\` that raises \`NotImplementedError\`. \`rows\` is a list of dicts.
- \`ExporterFactory\` with a class level dict registry and three classmethods:
- \`register(name)\` returns a class decorator. It stores the class under \`name.lower()\` and returns the class unchanged. Raise \`ValueError\` if the name is taken and \`TypeError\` if the decorated thing is not a subclass of \`Exporter\`.
- \`create(name, **kwargs)\` looks up the name case insensitively and returns \`cls(**kwargs)\`. Unknown names raise \`ValueError\` with the available names in the message.
- \`available()\` returns the sorted list of registered names.
- Register \`JsonExporter(indent=None)\` as \`"json"\`. \`export\` returns \`json.dumps(rows, sort_keys=True, indent=indent)\`.
- Register \`CsvExporter(sep=",")\` as \`"csv"\`. \`export\` returns a header line from the keys of the first row, then one line per row, joined with \`"\\n"\`. Empty rows give \`""\`.`,
    starter: `import json


class Exporter:
    def export(self, rows):
        raise NotImplementedError


class JsonExporter(Exporter):
    def export(self, rows):
        return json.dumps(rows, sort_keys=True)


def create(name):
    if name == "json":
        return JsonExporter()
    raise ValueError(name)`,
    checks: [
      {
        label: "create json",
        code: `e = ExporterFactory.create("json")
assert isinstance(e, JsonExporter)
assert e.export([{"b": 2, "a": 1}]) == '[{"a": 1, "b": 2}]'`,
      },
      {
        label: "create csv with kwargs and any case",
        code: `rows = [{"a": 1, "b": 2}, {"a": 3, "b": 4}]
assert ExporterFactory.create("csv").export(rows) == "a,b\\n1,2\\n3,4"
assert ExporterFactory.create("CSV", sep=";").export(rows) == "a;b\\n1;2\\n3;4"
assert ExporterFactory.create("csv").export([]) == ""`,
      },
      {
        label: "unknown names raise ValueError listing what exists",
        code: `try:
    ExporterFactory.create("pdf")
    assert False, "should raise ValueError"
except ValueError as e:
    assert "json" in str(e) and "csv" in str(e)`,
      },
      {
        label: "a new format plugs in without editing the factory",
        code: `@ExporterFactory.register("Upper")
class UpperExporter(Exporter):
    def export(self, rows):
        return str(rows).upper()
assert UpperExporter.__name__ == "UpperExporter"
assert ExporterFactory.create("upper").export([{"a": "x"}]) == "[{'A': 'X'}]"
assert "upper" in ExporterFactory.available()`,
      },
      {
        label: "duplicate names raise ValueError",
        code: `try:
    @ExporterFactory.register("JSON")
    class Another(Exporter):
        pass
    assert False, "should raise ValueError"
except ValueError:
    pass
assert isinstance(ExporterFactory.create("json"), JsonExporter)`,
      },
      {
        label: "only Exporter subclasses can register",
        code: `try:
    @ExporterFactory.register("plain_tsv")
    class NotAnExporter:
        pass
    assert False, "should raise TypeError"
except TypeError:
    pass
assert "plain_tsv" not in ExporterFactory.available()`,
      },
      {
        label: "available is sorted",
        code: `names = ExporterFactory.available()
assert names == sorted(names)
assert {"json", "csv"} <= set(names)`,
      },
    ],
    solution: `import json


class Exporter:
    def export(self, rows):
        raise NotImplementedError


class ExporterFactory:
    _registry = {}

    @classmethod
    def register(cls, name):
        key = name.lower()

        def decorator(exporter_cls):
            if not (isinstance(exporter_cls, type) and issubclass(exporter_cls, Exporter)):
                raise TypeError("only Exporter subclasses can be registered")
            if key in cls._registry:
                raise ValueError(f"exporter {key!r} is already registered")
            cls._registry[key] = exporter_cls
            return exporter_cls

        return decorator

    @classmethod
    def create(cls, name, **kwargs):
        try:
            exporter_cls = cls._registry[name.lower()]
        except KeyError:
            raise ValueError(f"unknown exporter {name!r}, choose from {cls.available()}") from None
        return exporter_cls(**kwargs)

    @classmethod
    def available(cls):
        return sorted(cls._registry)


@ExporterFactory.register("json")
class JsonExporter(Exporter):
    def __init__(self, indent=None):
        self.indent = indent

    def export(self, rows):
        return json.dumps(rows, sort_keys=True, indent=self.indent)


@ExporterFactory.register("csv")
class CsvExporter(Exporter):
    def __init__(self, sep=","):
        self.sep = sep

    def export(self, rows):
        if not rows:
            return ""
        headers = list(rows[0])
        lines = [self.sep.join(headers)]
        for row in rows:
            lines.append(self.sep.join(str(row[h]) for h in headers))
        return "\\n".join(lines)`,
    why: "The factory hides which concrete class gets built, so callers depend on a name and the `Exporter` interface only. A registry plus a class decorator means adding a format is one new class in one place, which is the open closed principle and how plugin systems (and Django or Flask style registries) work. The decorator must return the class, or the module level name ends up bound to `None`. Validate early, at registration time, so mistakes show up at import rather than in production. A dict lookup also replaces the if chain with O(1) dispatch.",
  },
  {
    id: "oop-dr-singleton",
    title: "Singleton done right",
    level: 2,
    concept: "singleton with __new__, thread safety and its tradeoffs",
    prompt: `Build a process wide \`Config\` object so every part of the app reads the same settings.

- \`Config()\` always returns the same instance, even when many threads call it at the same moment. Use \`__new__\` with a class level \`threading.Lock\` and a double checked \`_instance\`.
- Calling \`Config()\` again must not wipe existing settings. Python runs \`__init__\` on every call even when \`__new__\` returns the old object, so do the one time setup inside \`__new__\` (or guard \`__init__\`).
- \`set(key, value)\` and \`get(key, default=None)\`.
- \`@classmethod reset_for_tests()\` drops the instance so the next \`Config()\` is fresh and empty.`,
    starter: `import threading


class Config:
    def __init__(self):
        self._settings = {}

    def get(self, key, default=None):
        return self._settings.get(key, default)

    def set(self, key, value):
        self._settings[key] = value

    @classmethod
    def reset_for_tests(cls):
        pass`,
    checks: [
      {
        label: "every call returns the same object",
        code: `Config.reset_for_tests()
assert Config() is Config()`,
      },
      {
        label: "settings are shared",
        code: `Config.reset_for_tests()
a, b = Config(), Config()
a.set("region", "us-east-1")
assert b.get("region") == "us-east-1"`,
      },
      {
        label: "calling Config() again does not wipe settings",
        code: `Config.reset_for_tests()
c = Config()
c.set("debug", True)
Config()
assert c.get("debug") is True`,
      },
      {
        label: "get returns the default for missing keys",
        code: `Config.reset_for_tests()
assert Config().get("missing") is None
assert Config().get("missing", 3) == 3`,
      },
      {
        label: "reset_for_tests gives a fresh empty instance",
        code: `Config.reset_for_tests()
old = Config()
old.set("k", 1)
Config.reset_for_tests()
new = Config()
assert new is not old and new.get("k") is None`,
      },
      {
        label: "creation is guarded by a class level lock (Python here can't start threads, so this checks the lock exists)",
        code: `import threading
lock_type = type(threading.Lock())
assert any(isinstance(v, lock_type) for v in vars(Config).values()), "add a class level threading.Lock and take it in __new__"`,
      },
    ],
    solution: `import threading


class Config:
    _instance = None
    _lock = threading.Lock()

    def __new__(cls):
        if cls._instance is None:          # fast path, no lock once created
            with cls._lock:
                if cls._instance is None:  # second check inside the lock
                    instance = super().__new__(cls)
                    instance._settings = {}
                    cls._instance = instance
        return cls._instance

    # no __init__ on purpose: it would run on every Config() call

    def get(self, key, default=None):
        return self._settings.get(key, default)

    def set(self, key, value):
        self._settings[key] = value

    @classmethod
    def reset_for_tests(cls):
        with cls._lock:
            cls._instance = None`,
    why: "The double check avoids taking the lock on every call while still making creation atomic, and doing setup in `__new__` dodges the trap where `__init__` resets state on each `Config()`. The honest tradeoff to say out loud: a singleton is global mutable state, it hides dependencies, and it makes tests leak into each other (hence `reset_for_tests`). In Python the simplest correct singleton is a module level instance (`config = Config()` in `config.py`), because modules are imported once and that import is already thread safe. Many teams prefer creating one instance at startup and passing it in, which is dependency injection and keeps tests clean.",
  },
  {
    id: "oop-dr-state-vending",
    title: "State pattern for a vending machine",
    level: 3,
    concept: "state pattern instead of flag checking",
    prompt: `Build a vending machine whose behavior depends on its current state object, not on if checks of flags scattered across methods.

- \`class VendingError(Exception)\`.
- \`State(ABC)\` takes the machine in \`__init__\`, has a class attribute \`name\` and abstract \`insert(cents)\`, \`select(item)\` and \`cancel()\`.
- \`IdleState\` (name \`"idle"\`): insert adds to \`machine.balance\` and moves to has money. select raises \`VendingError\`. cancel returns 0.
- \`HasMoneyState\` (name \`"has_money"\`): insert adds more. \`select(item)\` raises \`VendingError\` for an unknown item, an item with count 0, or not enough money (the money stays in). On success it decrements the count, returns \`(item, change)\`, resets the balance to 0 and moves to idle, or to sold out if every count is now 0. cancel refunds the balance, sets it to 0 and moves to idle.
- \`SoldOutState\` (name \`"sold_out"\`): insert and select raise \`VendingError\`. cancel returns 0.
- \`VendingMachine(stock)\` where stock maps item to \`(price_cents, count)\`. It starts idle, or sold out if every count is 0. It has \`balance\`, \`state\`, \`state_name\`, and \`insert\`, \`select\`, \`cancel\` that delegate to the state. \`insert\` raises \`ValueError\` for non positive cents before any state logic.
- \`restock(item, price, count)\` adds \`count\` (raise \`ValueError\` if \`count < 1\`) and sets the price. A sold out machine becomes idle.`,
    starter: `class VendingError(Exception):
    pass


class VendingMachine:
    def __init__(self, stock):
        self.stock = dict(stock)
        self.balance = 0
        self.has_money = False
        self.sold_out = False

    def insert(self, cents):
        if self.sold_out:
            raise VendingError("sold out")
        self.balance += cents
        self.has_money = True

    def select(self, item):
        # every new rule adds another flag check here
        raise NotImplementedError`,
    checks: [
      {
        label: "starts idle, or sold out with no stock",
        code: `assert VendingMachine({"cola": (150, 2)}).state_name == "idle"
assert VendingMachine({"cola": (150, 0)}).state_name == "sold_out"`,
      },
      {
        label: "a purchase returns the item and change",
        code: `vm = VendingMachine({"cola": (150, 2)})
vm.insert(100)
assert vm.state_name == "has_money"
vm.insert(100)
assert vm.select("cola") == ("cola", 50)
assert vm.balance == 0 and vm.state_name == "idle"
assert vm.stock["cola"] == (150, 1)`,
      },
      {
        label: "not enough money keeps the money in",
        code: `vm = VendingMachine({"chips": (125, 1), "cola": (150, 1)})
vm.insert(100)
try:
    vm.select("chips")
    assert False, "should raise VendingError"
except VendingError:
    pass
assert vm.balance == 100 and vm.state_name == "has_money"
vm.insert(25)
assert vm.select("chips") == ("chips", 0)`,
      },
      {
        label: "cancel refunds and returns to idle",
        code: `vm = VendingMachine({"cola": (150, 1)})
assert vm.cancel() == 0
vm.insert(75)
assert vm.cancel() == 75
assert vm.balance == 0 and vm.state_name == "idle"`,
      },
      {
        label: "wrong actions raise VendingError",
        code: `vm = VendingMachine({"cola": (150, 1), "gum": (50, 0)})
try:
    vm.select("cola")
    assert False, "select with no money should raise"
except VendingError:
    pass
vm.insert(200)
for item in ("water", "gum"):
    try:
        vm.select(item)
        assert False, f"selecting {item} should raise"
    except VendingError:
        pass
try:
    vm.insert(0)
    assert False, "insert(0) should raise ValueError"
except ValueError:
    pass`,
      },
      {
        label: "selling the last item moves to sold out, restock moves back",
        code: `vm = VendingMachine({"cola": (150, 1)})
vm.insert(150)
vm.select("cola")
assert vm.state_name == "sold_out"
try:
    vm.insert(100)
    assert False, "sold out machine should reject money"
except VendingError:
    pass
vm.restock("cola", 175, 3)
assert vm.state_name == "idle" and vm.stock["cola"] == (175, 3)`,
      },
      {
        label: "states are real State objects",
        code: `vm = VendingMachine({"cola": (150, 1)})
assert isinstance(vm.state, IdleState) and isinstance(vm.state, State)
vm.insert(10)
assert isinstance(vm.state, HasMoneyState)
try:
    State(vm)
    assert False, "State should be abstract"
except TypeError:
    pass`,
      },
    ],
    solution: `from abc import ABC, abstractmethod


class VendingError(Exception):
    pass


class State(ABC):
    name = "state"

    def __init__(self, machine):
        self.machine = machine

    @abstractmethod
    def insert(self, cents):
        ...

    @abstractmethod
    def select(self, item):
        ...

    @abstractmethod
    def cancel(self):
        ...


class IdleState(State):
    name = "idle"

    def insert(self, cents):
        self.machine.balance += cents
        self.machine.set_state(HasMoneyState(self.machine))

    def select(self, item):
        raise VendingError("insert money first")

    def cancel(self):
        return 0


class HasMoneyState(State):
    name = "has_money"

    def insert(self, cents):
        self.machine.balance += cents

    def select(self, item):
        m = self.machine
        if item not in m.stock:
            raise VendingError(f"unknown item {item!r}")
        price, count = m.stock[item]
        if count == 0:
            raise VendingError(f"{item} is sold out")
        if m.balance < price:
            raise VendingError(f"insert {price - m.balance} more cents")
        m.stock[item] = (price, count - 1)
        change, m.balance = m.balance - price, 0
        m.set_state(SoldOutState(m) if m.is_empty() else IdleState(m))
        return item, change

    def cancel(self):
        refund, self.machine.balance = self.machine.balance, 0
        self.machine.set_state(IdleState(self.machine))
        return refund


class SoldOutState(State):
    name = "sold_out"

    def insert(self, cents):
        raise VendingError("machine is sold out")

    def select(self, item):
        raise VendingError("machine is sold out")

    def cancel(self):
        return 0


class VendingMachine:
    def __init__(self, stock):
        self.stock = dict(stock)
        self.balance = 0
        self.state = SoldOutState(self) if self.is_empty() else IdleState(self)

    def is_empty(self):
        return all(count == 0 for _, count in self.stock.values())

    def set_state(self, state):
        self.state = state

    @property
    def state_name(self):
        return self.state.name

    def insert(self, cents):
        if cents <= 0:
            raise ValueError("cents must be positive")
        self.state.insert(cents)

    def select(self, item):
        return self.state.select(item)

    def cancel(self):
        return self.state.cancel()

    def restock(self, item, price, count):
        if count < 1:
            raise ValueError("count must be at least 1")
        _, current = self.stock.get(item, (price, 0))
        self.stock[item] = (price, current + count)
        if isinstance(self.state, SoldOutState):
            self.set_state(IdleState(self))`,
    why: "Each state class answers \"what does insert, select and cancel mean right now\", so the rules for one state live together and adding a state (say maintenance mode) means one new class instead of editing every method. The machine is the context: it owns the data and forwards calls, and states trigger their own transitions through `set_state`. The flag version in the starter works for two flags and turns into a bug farm at five, because nothing stops impossible combinations like `has_money and sold_out`. Compare with Strategy: same shape in code, but a strategy is chosen by the client while states swap themselves as the object's situation changes.",
  },
  {
    id: "oop-dr-command-undo",
    title: "Command pattern with undo and redo",
    level: 3,
    concept: "command pattern, undo stacks and redo invalidation",
    prompt: `Build a tiny text editor where every edit is a command object that knows how to undo itself.

- \`TextEditor(text="")\` with \`text\`, \`insert(pos, s)\` and \`delete(pos, length)\`. Both raise \`IndexError\` if \`pos\` is outside \`0..len(text)\`, and delete also if \`length < 0\`. \`delete\` removes up to \`length\` characters (it clamps at the end) and returns the removed string.
- \`Command(ABC)\` with abstract \`execute()\` and \`undo()\`.
- \`InsertCommand(editor, pos, s)\` and \`DeleteCommand(editor, pos, length)\`. The delete command must remember what it removed so undo can put it back.
- \`History()\` with \`run(command)\`, \`undo()\` and \`redo()\`. \`run\` executes and records the command and clears the redo stack. \`undo\` and \`redo\` return \`True\` if they did something and \`False\` if there was nothing to do.
- If a command raises during \`run\`, nothing is recorded.`,
    starter: `from abc import ABC, abstractmethod


class TextEditor:
    def __init__(self, text=""):
        self.text = text

    def insert(self, pos, s):
        self.text = self.text[:pos] + s + self.text[pos:]

    def delete(self, pos, length):
        removed = self.text[pos:pos + length]
        self.text = self.text[:pos] + self.text[pos + length:]
        return removed


class Command(ABC):
    @abstractmethod
    def execute(self):
        ...

    @abstractmethod
    def undo(self):
        ...


class History:
    def run(self, command):
        command.execute()

    def undo(self):
        return False

    def redo(self):
        return False`,
    checks: [
      {
        label: "insert and delete commands change the text",
        code: `ed, h = TextEditor("hello"), History()
h.run(InsertCommand(ed, 5, " world"))
assert ed.text == "hello world"
h.run(DeleteCommand(ed, 0, 6))
assert ed.text == "world"`,
      },
      {
        label: "undo walks back in reverse order",
        code: `ed, h = TextEditor("abc"), History()
h.run(InsertCommand(ed, 3, "d"))
h.run(DeleteCommand(ed, 0, 1))
assert ed.text == "bcd"
assert h.undo() and ed.text == "abcd"
assert h.undo() and ed.text == "abc"
assert h.undo() is False`,
      },
      {
        label: "redo reapplies undone commands",
        code: `ed, h = TextEditor(""), History()
h.run(InsertCommand(ed, 0, "hi"))
h.undo()
assert ed.text == ""
assert h.redo() and ed.text == "hi"
assert h.redo() is False`,
      },
      {
        label: "a new command clears the redo stack",
        code: `ed, h = TextEditor("x"), History()
h.run(InsertCommand(ed, 1, "y"))
h.undo()
h.run(InsertCommand(ed, 1, "z"))
assert ed.text == "xz"
assert h.redo() is False`,
      },
      {
        label: "delete clamps at the end and undo restores exactly",
        code: `ed, h = TextEditor("hello"), History()
h.run(DeleteCommand(ed, 3, 100))
assert ed.text == "hel"
h.undo()
assert ed.text == "hello"`,
      },
      {
        label: "bad positions raise IndexError and are not recorded",
        code: `ed, h = TextEditor("abc"), History()
for cmd in (InsertCommand(ed, 4, "x"), DeleteCommand(ed, -1, 1), DeleteCommand(ed, 0, -2)):
    try:
        h.run(cmd)
        assert False, "should raise IndexError"
    except IndexError:
        pass
assert ed.text == "abc" and h.undo() is False`,
      },
      {
        label: "commands are Command objects",
        code: `ed = TextEditor()
assert isinstance(InsertCommand(ed, 0, "a"), Command)
assert isinstance(DeleteCommand(ed, 0, 0), Command)`,
      },
    ],
    solution: `from abc import ABC, abstractmethod


class TextEditor:
    def __init__(self, text=""):
        self.text = text

    def _check(self, pos):
        if not 0 <= pos <= len(self.text):
            raise IndexError(f"position {pos} out of range")

    def insert(self, pos, s):
        self._check(pos)
        self.text = self.text[:pos] + s + self.text[pos:]

    def delete(self, pos, length):
        self._check(pos)
        if length < 0:
            raise IndexError("length cannot be negative")
        removed = self.text[pos:pos + length]
        self.text = self.text[:pos] + self.text[pos + length:]
        return removed


class Command(ABC):
    @abstractmethod
    def execute(self):
        ...

    @abstractmethod
    def undo(self):
        ...


class InsertCommand(Command):
    def __init__(self, editor, pos, s):
        self.editor, self.pos, self.s = editor, pos, s

    def execute(self):
        self.editor.insert(self.pos, self.s)

    def undo(self):
        self.editor.delete(self.pos, len(self.s))


class DeleteCommand(Command):
    def __init__(self, editor, pos, length):
        self.editor, self.pos, self.length = editor, pos, length
        self._removed = ""

    def execute(self):
        # remember what was actually removed, which may be shorter than length
        self._removed = self.editor.delete(self.pos, self.length)

    def undo(self):
        self.editor.insert(self.pos, self._removed)


class History:
    def __init__(self):
        self._undo = []
        self._redo = []

    def run(self, command):
        command.execute()          # if this raises, nothing below runs
        self._undo.append(command)
        self._redo.clear()

    def undo(self):
        if not self._undo:
            return False
        command = self._undo.pop()
        command.undo()
        self._redo.append(command)
        return True

    def redo(self):
        if not self._redo:
            return False
        command = self._redo.pop()
        command.execute()
        self._undo.append(command)
        return True`,
    why: "Turning each edit into an object gives you something you can store, replay and reverse, and the `History` (the invoker) does not care what kind of command it holds. Two stacks model undo and redo, and running a new command must clear redo because those futures no longer follow from the current text. The delete command stores what it really removed rather than recomputing, since undo needs the exact characters and the clamp can make them shorter than `length`. The alternative is the Memento pattern (store snapshots), which is simpler but costs memory proportional to the document on every edit.",
  },
  {
    id: "oop-dr-lru-cache",
    title: "LRU cache with O(1) get and put",
    level: 3,
    concept: "hash map plus doubly linked list",
    prompt: `Build the LeetCode 146 style LRU cache by hand, with a dict and a doubly linked list. Do not use \`OrderedDict\` or \`functools.lru_cache\` (interviewers usually forbid them).

- \`LRUCache(capacity)\`. Raise \`ValueError\` if \`capacity < 1\`.
- \`get(key)\` returns the value, or \`-1\` if missing. A hit makes that key the most recently used.
- \`put(key, value)\` inserts or updates and makes the key most recently used. When inserting a new key into a full cache, first evict the least recently used key. Updating an existing key never evicts.
- \`len(cache)\` is the number of keys stored.
- \`keys()\` returns the keys from most to least recently used, so the order can be tested.
- Both \`get\` and \`put\` must be O(1).`,
    starter: `class LRUCache:
    def __init__(self, capacity):
        self.capacity = capacity
        self.order = []   # O(n) remove, not good enough
        self.data = {}

    def get(self, key):
        raise NotImplementedError

    def put(self, key, value):
        raise NotImplementedError`,
    checks: [
      {
        label: "the LeetCode example",
        code: `c = LRUCache(2)
c.put(1, 1)
c.put(2, 2)
assert c.get(1) == 1
c.put(3, 3)
assert c.get(2) == -1
c.put(4, 4)
assert c.get(1) == -1 and c.get(3) == 3 and c.get(4) == 4`,
      },
      {
        label: "updating a key refreshes it and does not evict",
        code: `c = LRUCache(2)
c.put("a", 1)
c.put("b", 2)
c.put("a", 10)
assert len(c) == 2
c.put("c", 3)
assert c.get("b") == -1 and c.get("a") == 10`,
      },
      {
        label: "keys are ordered most recent first",
        code: `c = LRUCache(3)
for k in "xyz":
    c.put(k, k)
assert c.keys() == ["z", "y", "x"]
c.get("x")
assert c.keys() == ["x", "z", "y"]`,
      },
      {
        label: "capacity 1 always holds the latest key",
        code: `c = LRUCache(1)
c.put(1, "a")
c.put(2, "b")
assert c.get(1) == -1 and c.get(2) == "b" and len(c) == 1`,
      },
      {
        label: "invalid capacity raises ValueError",
        code: `for bad in (0, -3):
    try:
        LRUCache(bad)
        assert False, f"capacity {bad} should raise"
    except ValueError:
        pass`,
      },
      {
        label: "matches a reference model over random operations",
        code: `import random
from collections import OrderedDict
rng = random.Random(7)
c, ref = LRUCache(5), OrderedDict()
for _ in range(3000):
    k = rng.randrange(12)
    if rng.random() < 0.5:
        want = ref[k] if k in ref else -1
        if k in ref:
            ref.move_to_end(k)
        assert c.get(k) == want
    else:
        v = rng.randrange(100)
        if k in ref:
            ref.move_to_end(k)
        elif len(ref) == 5:
            ref.popitem(last=False)
        ref[k] = v
        c.put(k, v)
    assert len(c) == len(ref)
assert c.keys() == list(reversed(ref))`,
      },
    ],
    solution: `class _Node:
    __slots__ = ("key", "value", "prev", "next")

    def __init__(self, key=None, value=None):
        self.key = key
        self.value = value
        self.prev = None
        self.next = None


class LRUCache:
    def __init__(self, capacity):
        if capacity < 1:
            raise ValueError("capacity must be at least 1")
        self.capacity = capacity
        self._map = {}
        # sentinels remove every "is this the head or tail" special case
        self._head = _Node()   # most recent side
        self._tail = _Node()   # least recent side
        self._head.next = self._tail
        self._tail.prev = self._head

    def _unlink(self, node):
        node.prev.next = node.next
        node.next.prev = node.prev

    def _push_front(self, node):
        node.prev = self._head
        node.next = self._head.next
        self._head.next.prev = node
        self._head.next = node

    def get(self, key):
        node = self._map.get(key)
        if node is None:
            return -1
        self._unlink(node)
        self._push_front(node)
        return node.value

    def put(self, key, value):
        node = self._map.get(key)
        if node is not None:
            node.value = value
            self._unlink(node)
            self._push_front(node)
            return
        if len(self._map) == self.capacity:
            lru = self._tail.prev
            self._unlink(lru)
            del self._map[lru.key]   # this is why nodes store their key
        node = _Node(key, value)
        self._map[key] = node
        self._push_front(node)

    def __len__(self):
        return len(self._map)

    def keys(self):
        out, node = [], self._head.next
        while node is not self._tail:
            out.append(node.key)
            node = node.next
        return out`,
    why: "The dict gives O(1) lookup of a node, and the doubly linked list gives O(1) move to front and O(1) removal from the back, because each node knows both neighbors. Sentinel head and tail nodes mean you never special case an empty list. Nodes store their key so that when you evict the tail you can also delete it from the dict, a detail people forget. In Python production code `OrderedDict` with `move_to_end` and `popitem(last=False)` does all of this in five lines, and saying that after writing the manual version shows judgment. For thread safety you would guard both methods with one lock, since every `get` mutates the list.",
  },
  {
    id: "oop-dr-dependency-injection",
    title: "Dependency injection with a fake repository",
    level: 2,
    concept: "dependency inversion and testing with fakes",
    prompt: `Build a user service that depends on abstractions passed in from outside, so it can be tested with fakes and no database.

- \`class DuplicateUser(Exception)\`.
- \`UserRepository(ABC)\` with abstract \`get(user_id)\` (returns a dict or \`None\`) and \`save(user)\` (stores a dict keyed by \`user["id"]\`).
- \`InMemoryUserRepository(UserRepository)\`. \`get\` returns a copy so callers cannot change stored data by mutating the result.
- \`UserService(repo, mailer)\`. \`mailer\` is any object with \`send(to, subject)\`. The service must never create its own repository or mailer.
- \`register(user_id, email)\`: raise \`ValueError\` if \`email\` has no \`"@"\`, raise \`DuplicateUser\` if the id exists. Otherwise save \`{"id": user_id, "email": email, "active": True}\`, call \`mailer.send(email, "Welcome!")\` and return the user dict. Validation failures must not save or send anything.
- \`deactivate(user_id)\`: raise \`KeyError\` if missing. Otherwise set \`active\` to \`False\`, save it through the repository and return the user.`,
    starter: `from abc import ABC, abstractmethod


class DuplicateUser(Exception):
    pass


class UserService:
    def __init__(self):
        # hardwired dependencies make this impossible to test in isolation
        self._users = {}

    def register(self, user_id, email):
        self._users[user_id] = {"id": user_id, "email": email, "active": True}
        print(f"sending email to {email}")
        return self._users[user_id]`,
    checks: [
      {
        label: "register saves through the injected repo and sends one welcome",
        code: `class FakeMailer:
    def __init__(self):
        self.sent = []
    def send(self, to, subject):
        self.sent.append((to, subject))
repo, mailer = InMemoryUserRepository(), FakeMailer()
user = UserService(repo, mailer).register("u1", "ada@x.com")
assert user == {"id": "u1", "email": "ada@x.com", "active": True}
assert repo.get("u1") == user
assert mailer.sent == [("ada@x.com", "Welcome!")]`,
      },
      {
        label: "duplicates raise and send no second email",
        code: `class FakeMailer:
    def __init__(self):
        self.sent = []
    def send(self, to, subject):
        self.sent.append(to)
mailer = FakeMailer()
svc = UserService(InMemoryUserRepository(), mailer)
svc.register("u1", "a@x.com")
try:
    svc.register("u1", "b@x.com")
    assert False, "should raise DuplicateUser"
except DuplicateUser:
    pass
assert mailer.sent == ["a@x.com"]`,
      },
      {
        label: "an invalid email saves and sends nothing",
        code: `class FakeMailer:
    def __init__(self):
        self.sent = []
    def send(self, to, subject):
        self.sent.append(to)
repo, mailer = InMemoryUserRepository(), FakeMailer()
try:
    UserService(repo, mailer).register("u1", "not-an-email")
    assert False, "should raise ValueError"
except ValueError:
    pass
assert repo.get("u1") is None and mailer.sent == []`,
      },
      {
        label: "deactivate persists through repo.save",
        code: `class SpyRepo(InMemoryUserRepository):
    def __init__(self):
        super().__init__()
        self.saves = 0
    def save(self, user):
        self.saves += 1
        super().save(user)
class NullMailer:
    def send(self, to, subject):
        pass
repo = SpyRepo()
svc = UserService(repo, NullMailer())
svc.register("u1", "a@x.com")
assert svc.deactivate("u1")["active"] is False
assert repo.get("u1")["active"] is False and repo.saves == 2`,
      },
      {
        label: "deactivating a missing user raises KeyError",
        code: `class NullMailer:
    def send(self, to, subject):
        pass
try:
    UserService(InMemoryUserRepository(), NullMailer()).deactivate("ghost")
    assert False, "should raise KeyError"
except KeyError:
    pass`,
      },
      {
        label: "any repository implementation can be swapped in",
        code: `class AlwaysTaken(UserRepository):
    def get(self, user_id):
        return {"id": user_id}
    def save(self, user):
        raise AssertionError("should never save")
class NullMailer:
    def send(self, to, subject):
        pass
try:
    UserService(AlwaysTaken(), NullMailer()).register("u9", "a@x.com")
    assert False, "should raise DuplicateUser"
except DuplicateUser:
    pass`,
      },
      {
        label: "the in memory repo hands out copies",
        code: `repo = InMemoryUserRepository()
assert isinstance(repo, UserRepository)
repo.save({"id": "u1", "email": "a@x.com", "active": True})
got = repo.get("u1")
got["email"] = "hacked"
assert repo.get("u1")["email"] == "a@x.com"`,
      },
    ],
    solution: `from abc import ABC, abstractmethod


class DuplicateUser(Exception):
    pass


class UserRepository(ABC):
    @abstractmethod
    def get(self, user_id):
        """Return the user dict or None."""

    @abstractmethod
    def save(self, user):
        """Insert or replace the user keyed by user['id']."""


class InMemoryUserRepository(UserRepository):
    def __init__(self):
        self._rows = {}

    def get(self, user_id):
        row = self._rows.get(user_id)
        return dict(row) if row is not None else None

    def save(self, user):
        self._rows[user["id"]] = dict(user)


class UserService:
    def __init__(self, repo, mailer):
        self._repo = repo
        self._mailer = mailer

    def register(self, user_id, email):
        if "@" not in email:
            raise ValueError(f"invalid email {email!r}")
        if self._repo.get(user_id) is not None:
            raise DuplicateUser(user_id)
        user = {"id": user_id, "email": email, "active": True}
        self._repo.save(user)
        self._mailer.send(email, "Welcome!")
        return user

    def deactivate(self, user_id):
        user = self._repo.get(user_id)
        if user is None:
            raise KeyError(user_id)
        user["active"] = False
        self._repo.save(user)
        return user`,
    why: "The service holds business rules and nothing else. Storage and email arrive through the constructor, so production passes a Postgres repository and an SMTP mailer while tests pass fakes that record calls. That is the D in SOLID: high level code depends on an interface (`UserRepository`), not on a concrete database. Constructor injection is the plain Python way to do it, no framework needed. The repository returning copies is the same encapsulation idea as earlier drills, because otherwise mutating a returned dict would silently skip `save` and hide bugs that a real database would expose.",
  },
];

export const OOP_DESIGNS: Design[] = [
  {
    id: "oop-lld-parking-lot",
    title: "Parking lot",
    level: 2,
    seen: "The most common LLD warm up. Amazon, Microsoft, Uber and most machine coding rounds ask it or a close cousin.",
    requirements: [
      "Multiple levels, each with spots of different sizes (small for motorcycles, medium for cars, large for buses or trucks).",
      "Park a vehicle in the best fitting free spot and issue a ticket. Reject it cleanly when the lot is full for that size.",
      "Unpark with a ticket, compute the fee from time parked and free the spot.",
      "Pricing rules differ by vehicle size and can change (hourly, flat weekend rate, first hour free).",
      "Show how many free spots of each size are left.",
      "Two cars arriving at two gates at the same moment must never get the same spot.",
    ],
    clarify: [
      "Can a smaller vehicle take a bigger spot (car in a large spot) when its own size is full? Can a bus take several adjacent spots?",
      "How many entry and exit gates, and do they run concurrently?",
      "How is the fee computed: per started hour, per minute, daily cap, lost ticket penalty?",
      "Do we need reservations, EV charging spots or handicapped spots now, or only later?",
      "Is payment in scope, or just computing the amount?",
    ],
    classes: [
      { name: "Vehicle", role: "Plate number and size. Subclasses are optional since only size drives behavior." },
      { name: "Spot", role: "One parking space with a size, its level and the vehicle in it, if any. Knows whether a vehicle fits." },
      { name: "Ticket", role: "Issued on entry. Holds the vehicle, the spot, entry and exit times and the final fee." },
      { name: "SpotFinder", role: "Strategy interface that picks a spot for a vehicle. FirstFitFinder takes the smallest fitting spot on the lowest level." },
      { name: "PricingStrategy", role: "Strategy interface that turns a ticket and an exit time into a fee. HourlyPricing is one implementation." },
      { name: "ParkingLot", role: "Facade that owns levels, active tickets and the lock. Exposes park, leave and free_spots." },
    ],
    patterns: [
      "Strategy for pricing and for spot selection, so a new rule is a new class and ParkingLot does not change.",
      "Facade: ParkingLot is the single entry point that gates and the display board call.",
      "Observer (extension) so the display board updates when a spot is taken or freed instead of polling.",
      "Factory (optional) to build vehicles or spots from config.",
    ],
    checklist: [
      "Entities are separate from policy: Spot and Ticket hold state, strategies hold rules (single responsibility).",
      "Adding a new vehicle size or pricing rule needs no edit to ParkingLot (open closed).",
      "Finding a spot and claiming it happen in one critical section, so two gates cannot both claim the same spot.",
      "Unknown, reused or already paid tickets fail clearly instead of freeing the wrong spot.",
      "Fee rounding is explicit (per started hour, minimum one hour) and money avoids floating point surprises in real code.",
      "Clock is injected so pricing can be tested without sleeping.",
      "free_spots is correct after park and leave, and the O(n) scan is called out with the counter based fix.",
    ],
    sketch: `import math
import threading
import time
import uuid
from abc import ABC, abstractmethod
from enum import Enum


class Size(Enum):
    SMALL = 1    # motorcycle
    MEDIUM = 2   # car
    LARGE = 3    # bus or truck


class Vehicle:
    def __init__(self, plate, size):
        self.plate = plate
        self.size = size


class Spot:
    def __init__(self, spot_id, size, level):
        self.spot_id, self.size, self.level = spot_id, size, level
        self.vehicle = None

    def fits(self, vehicle):
        return self.vehicle is None and self.size.value >= vehicle.size.value


class Ticket:
    def __init__(self, vehicle, spot, entry_time):
        self.ticket_id = uuid.uuid4().hex[:8]
        self.vehicle, self.spot, self.entry_time = vehicle, spot, entry_time
        self.exit_time = None
        self.fee = None


class PricingStrategy(ABC):
    @abstractmethod
    def fee(self, ticket, exit_time): ...


class HourlyPricing(PricingStrategy):
    RATES = {Size.SMALL: 1.0, Size.MEDIUM: 2.5, Size.LARGE: 5.0}

    def fee(self, ticket, exit_time):
        hours = max(1, math.ceil((exit_time - ticket.entry_time) / 3600))
        return hours * self.RATES[ticket.vehicle.size]


class SpotFinder(ABC):
    @abstractmethod
    def find(self, levels, vehicle): ...


class FirstFitFinder(SpotFinder):
    """Smallest spot that fits, lowest level first, so big spots stay free for big vehicles."""

    def find(self, levels, vehicle):
        for level in levels:
            fitting = [s for s in level if s.fits(vehicle)]
            if fitting:
                return min(fitting, key=lambda s: s.size.value)
        return None


class ParkingFullError(Exception):
    pass


class ParkingLot:
    def __init__(self, levels, pricing=None, finder=None, clock=time.time):
        self.levels = levels                  # list of lists of Spot
        self.pricing = pricing or HourlyPricing()
        self.finder = finder or FirstFitFinder()
        self.clock = clock
        self.active = {}                      # ticket_id -> Ticket
        self._lock = threading.Lock()

    def park(self, vehicle):
        with self._lock:                      # find and claim as one atomic step
            spot = self.finder.find(self.levels, vehicle)
            if spot is None:
                raise ParkingFullError(vehicle.plate)
            spot.vehicle = vehicle
            ticket = Ticket(vehicle, spot, self.clock())
            self.active[ticket.ticket_id] = ticket
            return ticket

    def leave(self, ticket_id):
        with self._lock:
            ticket = self.active.pop(ticket_id)   # KeyError for unknown or reused tickets
            ticket.exit_time = self.clock()
            ticket.fee = self.pricing.fee(ticket, ticket.exit_time)
            ticket.spot.vehicle = None
            return ticket.fee

    def free_spots(self):
        counts = {size: 0 for size in Size}
        for level in self.levels:
            for spot in level:
                if spot.vehicle is None:
                    counts[spot.size] += 1
        return counts`,
    extensions: [
      {
        q: "Make finding a spot O(1) instead of scanning every spot.",
        a: "Keep a free list per size (a deque or a min heap of spot ids ordered by level) and pop from the smallest size list that is not empty. Leaving pushes the spot back. The free counts for the display board fall out of the list lengths for free.",
      },
      {
        q: "Add EV spots that also charge by kWh.",
        a: "Add a spot type or a capability flag, let a new SpotFinder prefer EV spots for EV vehicles, and compose pricing (parking fee plus a ChargingFee strategy). ParkingLot itself does not change, which is the payoff of the strategies.",
      },
      {
        q: "The lot gets ten gates and one global lock becomes a bottleneck. What now?",
        a: "Lock per level (or per size pool) and have each gate try levels in a different order so they rarely contend. In a distributed setup, claim a spot with an atomic compare and set in the database (update spot set vehicle = ? where id = ? and vehicle is null) and retry on failure.",
      },
    ],
  },
  {
    id: "oop-lld-lru-cache",
    title: "LRU cache (thread safe, pluggable eviction)",
    level: 2,
    seen: "Asked as coding at almost every big tech company (LeetCode 146) and as LLD at Amazon, Microsoft and Uber with a twist like thread safety or LFU.",
    requirements: [
      "get(key) and put(key, value) in O(1).",
      "Fixed capacity. When full, inserting a new key evicts one entry chosen by the eviction policy.",
      "Eviction policy is swappable: LRU today, LFU tomorrow.",
      "Safe to use from many threads at once.",
      "Optional callback when an entry is evicted, and hit and miss counters for monitoring.",
    ],
    clarify: [
      "What should get return on a miss: None, a sentinel, or raise?",
      "Is capacity counted in entries or in bytes?",
      "Read heavy or write heavy? That decides whether a single lock is good enough.",
      "Do entries also expire by time (TTL), or only by eviction?",
      "Does the eviction callback need to run before the next put returns?",
    ],
    classes: [
      { name: "Cache", role: "Public API. Owns the data dict, capacity, lock and stats, and asks the policy what to evict." },
      { name: "EvictionPolicy", role: "Interface with touch, remove and victim. Knows ordering only, never values." },
      { name: "LRUPolicy", role: "Tracks recency with an OrderedDict (or a hand written doubly linked list)." },
      { name: "LFUPolicy", role: "Tracks frequency with buckets of OrderedDicts and a min frequency pointer, ties broken by recency." },
    ],
    patterns: [
      "Strategy for the eviction policy, so Cache never changes when the policy does.",
      "Observer style callback (on_evict) for write back or metrics.",
      "Hash map plus doubly linked list as the core data structure for O(1) LRU.",
    ],
    checklist: [
      "get and put are O(1), and you can explain why a list or heap would not be.",
      "Updating an existing key never evicts and does refresh its position.",
      "Policy and storage stay in sync on every path: put, get, delete and evict.",
      "One lock covers both the dict and the policy, because a get also mutates order (so a read lock is not enough).",
      "Callbacks run outside the lock so slow user code cannot block every reader.",
      "Capacity zero or negative is rejected, capacity one works.",
      "You mention OrderedDict and functools.lru_cache, and why the interviewer wants the manual version.",
    ],
    sketch: `import threading
from abc import ABC, abstractmethod
from collections import OrderedDict, defaultdict


class EvictionPolicy(ABC):
    @abstractmethod
    def touch(self, key): ...      # key was read or written

    @abstractmethod
    def remove(self, key): ...

    @abstractmethod
    def victim(self): ...          # key to evict next


class LRUPolicy(EvictionPolicy):
    def __init__(self):
        self._order = OrderedDict()

    def touch(self, key):
        self._order[key] = None
        self._order.move_to_end(key)

    def remove(self, key):
        self._order.pop(key, None)

    def victim(self):
        return next(iter(self._order))


class LFUPolicy(EvictionPolicy):
    """Least frequently used, ties broken by least recently used. Every operation O(1) amortized."""

    def __init__(self):
        self._freq = {}
        self._buckets = defaultdict(OrderedDict)   # freq -> keys in recency order
        self._min = 0

    def touch(self, key):
        f = self._freq.get(key, 0)
        if f:
            del self._buckets[f][key]
            if not self._buckets[f] and self._min == f:
                self._min = f + 1
        else:
            self._min = 1
        self._freq[key] = f + 1
        self._buckets[f + 1][key] = None

    def remove(self, key):
        f = self._freq.pop(key)
        del self._buckets[f][key]

    def victim(self):
        while not self._buckets[self._min]:   # a delete may have emptied the min bucket
            self._min += 1
        return next(iter(self._buckets[self._min]))


class Cache:
    def __init__(self, capacity, policy=None, on_evict=None):
        if capacity <= 0:
            raise ValueError("capacity must be positive")
        self.capacity = capacity
        self.policy = policy or LRUPolicy()
        self.on_evict = on_evict
        self._data = {}
        self._lock = threading.Lock()
        self.hits = self.misses = 0

    def get(self, key, default=None):
        with self._lock:
            if key not in self._data:
                self.misses += 1
                return default
            self.hits += 1
            self.policy.touch(key)
            return self._data[key]

    def put(self, key, value):
        evicted = None
        with self._lock:
            if key not in self._data and len(self._data) >= self.capacity:
                old = self.policy.victim()
                self.policy.remove(old)
                evicted = (old, self._data.pop(old))
            self._data[key] = value
            self.policy.touch(key)
        if evicted and self.on_evict:
            self.on_evict(*evicted)   # outside the lock so a slow callback cannot block readers

    def delete(self, key):
        with self._lock:
            if key not in self._data:
                return False
            del self._data[key]
            self.policy.remove(key)
            return True`,
    extensions: [
      {
        q: "Reads dominate and the single lock is the bottleneck. How do you scale it?",
        a: "Shard the cache: N independent caches, each with its own lock, chosen by hash(key) % N. Each shard is LRU within itself, which is approximately LRU overall and good enough in practice. Some systems go further and record accesses in a buffer and apply them in batches (that is what Caffeine in Java does).",
      },
      {
        q: "Add a TTL so entries also expire after a fixed time.",
        a: "Store an expiry timestamp next to each value and treat an expired entry as a miss on get (lazy expiry). To reclaim memory without reads, keep a min heap of (expires_at, key) and pop due entries during put or in a background sweeper, skipping heap entries that were overwritten.",
      },
      {
        q: "Turn it into a read through cache in front of a slow database.",
        a: "Inject a loader function. On a miss, call loader(key), put the result and return it. To stop a stampede where a hundred threads miss the same key at once, keep a per key future or lock so only one thread loads and the rest wait for its result.",
      },
    ],
  },
  {
    id: "oop-lld-library",
    title: "Library management system",
    level: 1,
    seen: "A classic OOP modelling question in new grad interviews and campus rounds. Good for showing clean entities and relationships.",
    requirements: [
      "Catalog of books, each with one or more physical copies.",
      "Search the catalog by words in the title or author.",
      "Members borrow a copy for 14 days, with a limit of 5 active loans and no borrowing while fines are unpaid.",
      "Returning late adds a fine, with a per day rate and a cap.",
      "A member can place a hold on a book with no free copy. When a copy comes back it is held for the first person in line and they are notified.",
    ],
    clarify: [
      "Is a book the same as a copy, or can one title have many copies? (Almost always many, and saying so early is a good signal.)",
      "Different member types with different limits, like students and faculty?",
      "How are fines paid, and can a member renew a loan?",
      "How long is a held copy kept before it goes to the next person?",
      "Is this one branch or many?",
    ],
    classes: [
      { name: "Book", role: "Title level data: ISBN, title, author." },
      { name: "BookCopy", role: "A physical copy with its own id and a status (available, loaned or on hold)." },
      { name: "Member", role: "Who borrows. Tracks active loans and unpaid fines and decides whether they can borrow." },
      { name: "Loan", role: "Links a copy to a member with start and due dates." },
      { name: "FinePolicy", role: "Strategy that computes the fine for a returned loan. PerDayFine is one implementation." },
      { name: "Catalog", role: "Owns books and copies and an inverted index from words to ISBNs for search." },
      { name: "Library", role: "Service layer: checkout, return, place hold. Coordinates the others and sends notifications." },
    ],
    patterns: [
      "Strategy for fines (and later for loan length by member type).",
      "Observer or an injected notifier for hold notifications, so Library does not know about email or SMS.",
      "Repository style Catalog that hides how books are stored and indexed.",
    ],
    checklist: [
      "Book and BookCopy are separate, because status belongs to a copy, not a title.",
      "Business rules (limits, fines) live in Member and FinePolicy, not scattered in the service.",
      "Holds are a FIFO queue per ISBN and a returned copy goes to the next person in line before anyone else.",
      "A copy held for one member cannot be checked out by another.",
      "Search uses an index rather than scanning every book.",
      "Dates come in as parameters so the logic is testable without the real clock.",
      "Enums for statuses instead of magic strings.",
    ],
    sketch: `from abc import ABC, abstractmethod
from collections import defaultdict, deque
from datetime import timedelta
from enum import Enum


class CopyStatus(Enum):
    AVAILABLE = "available"
    LOANED = "loaned"
    ON_HOLD = "on_hold"


class Book:
    def __init__(self, isbn, title, author):
        self.isbn, self.title, self.author = isbn, title, author


class BookCopy:
    def __init__(self, copy_id, book):
        self.copy_id, self.book = copy_id, book
        self.status = CopyStatus.AVAILABLE
        self.held_for = None


class Member:
    MAX_LOANS = 5

    def __init__(self, member_id, name):
        self.member_id, self.name = member_id, name
        self.loans = {}          # copy_id -> Loan
        self.fines_cents = 0

    def can_borrow(self):
        return len(self.loans) < self.MAX_LOANS and self.fines_cents == 0


class Loan:
    def __init__(self, copy, member, start, days=14):
        self.copy, self.member, self.start = copy, member, start
        self.due = start + timedelta(days=days)


class FinePolicy(ABC):
    @abstractmethod
    def fine(self, loan, returned_on): ...


class PerDayFine(FinePolicy):
    def __init__(self, cents_per_day=25, cap_cents=1000):
        self.cents_per_day, self.cap_cents = cents_per_day, cap_cents

    def fine(self, loan, returned_on):
        late_days = max(0, (returned_on - loan.due).days)
        return min(late_days * self.cents_per_day, self.cap_cents)


class Catalog:
    def __init__(self):
        self.books = {}
        self.copies = defaultdict(list)    # isbn -> [BookCopy]
        self._index = defaultdict(set)     # word -> isbns

    def add_copy(self, copy):
        book = copy.book
        self.books[book.isbn] = book
        self.copies[book.isbn].append(copy)
        for word in f"{book.title} {book.author}".lower().split():
            self._index[word].add(book.isbn)

    def search(self, query):
        words = query.lower().split()
        if not words:
            return []
        hits = set.intersection(*(self._index.get(w, set()) for w in words))
        return [self.books[i] for i in sorted(hits)]


class LibraryError(Exception):
    pass


class Library:
    def __init__(self, catalog, fines=None, notify=print):
        self.catalog = catalog
        self.fines = fines or PerDayFine()
        self.notify = notify
        self.holds = defaultdict(deque)    # isbn -> members waiting, first come first served

    def _copy_for(self, member, isbn):
        copies = self.catalog.copies[isbn]
        held = [c for c in copies if c.status is CopyStatus.ON_HOLD and c.held_for is member]
        free = [c for c in copies if c.status is CopyStatus.AVAILABLE]
        return (held or free or [None])[0]

    def checkout(self, member, isbn, today):
        if not member.can_borrow():
            raise LibraryError("loan limit reached or fines unpaid")
        copy = self._copy_for(member, isbn)
        if copy is None:
            raise LibraryError("no copy available, place a hold")
        copy.status, copy.held_for = CopyStatus.LOANED, None
        loan = Loan(copy, member, today)
        member.loans[copy.copy_id] = loan
        return loan

    def place_hold(self, member, isbn):
        if member not in self.holds[isbn]:
            self.holds[isbn].append(member)

    def return_copy(self, member, copy_id, today):
        loan = member.loans.pop(copy_id)
        member.fines_cents += self.fines.fine(loan, today)
        copy, waiting = loan.copy, self.holds[loan.copy.book.isbn]
        if waiting:
            nxt = waiting.popleft()
            copy.status, copy.held_for = CopyStatus.ON_HOLD, nxt
            self.notify(f"{nxt.name}, your hold on {copy.book.title} is ready")
        else:
            copy.status = CopyStatus.AVAILABLE
        return member.fines_cents`,
    extensions: [
      {
        q: "Students can borrow 5 books for 14 days but faculty can borrow 20 for 90 days.",
        a: "Move limits into a MembershipPlan object (max_loans, loan_days, fine policy) that each Member holds. Member.can_borrow and Library.checkout read from the plan, so a new member type is a new plan instance rather than a subclass and an if.",
      },
      {
        q: "A held copy should be released if the member does not pick it up in 3 days.",
        a: "Store held_until on the copy when it goes on hold. A daily job (or a check on every checkout) finds expired holds and passes the copy to the next person in the queue, or makes it available. Inject the clock so this is testable.",
      },
      {
        q: "Two librarians check out the last copy to two people at the same moment.",
        a: "Make claiming the copy atomic. In memory that is a lock around find and mark loaned. In a database it is a conditional update (set status to loaned where id is this copy and status is available) and checking that exactly one row changed, then retrying with another copy if not.",
      },
    ],
  },
  {
    id: "oop-lld-elevator",
    title: "Elevator system",
    level: 3,
    seen: "A favorite at Microsoft, Amazon, Uber and Bloomberg style rounds. Tests state, scheduling and simulation thinking.",
    requirements: [
      "A building with N floors and M elevator cars.",
      "Hall calls: someone on a floor presses up or down. Car calls: someone inside presses a floor number.",
      "A dispatcher assigns each hall call to one car.",
      "Each car serves stops in its current direction before reversing (the LOOK or elevator algorithm), so nobody starves.",
      "The system runs in ticks so it can be simulated and tested. Each tick a car moves one floor and opens its doors if that floor is a stop.",
      "Dispatch strategy should be swappable.",
    ],
    clarify: [
      "Do we model capacity and weight limits, door timing, or emergency stop?",
      "Should we optimize for average wait time, energy, or fairness?",
      "Can a hall call be reassigned to another car later if a better one frees up?",
      "Are there express cars that skip floors, or floors some cars cannot reach?",
      "Is this a simulation with ticks, or real time with threads?",
    ],
    classes: [
      { name: "Direction", role: "Enum UP, DOWN, IDLE." },
      { name: "Elevator", role: "One car. Current floor, direction, and two heaps of pending stops (above and below). step moves it one tick." },
      { name: "Request", role: "A hall call: floor and direction wanted." },
      { name: "DispatchStrategy", role: "Interface that chooses a car for a hall call. NearestCarStrategy is one implementation." },
      { name: "Controller", role: "Owns all cars, routes hall calls through the strategy, forwards car calls, and advances time with tick." },
    ],
    patterns: [
      "Strategy for dispatch (nearest car, least busy, zoning by floor range).",
      "State, implicitly, in the car's direction. A full State pattern (Idle, MovingUp, MovingDown, DoorsOpen, Maintenance) is a good extension.",
      "Command style request objects that can be queued, logged and replayed.",
    ],
    checklist: [
      "Up stops and down stops are kept separately, so a car finishes its sweep before reversing (no starvation, no ping pong).",
      "A min heap for stops above and a max heap for stops below give the next stop in O(log n).",
      "A request for the car's current floor opens the doors instead of being lost.",
      "Dispatcher cost prefers idle cars and cars already heading toward the caller in the same direction.",
      "The controller does not know scheduling details. It only calls the strategy.",
      "Time is a tick, so the whole thing is deterministic and testable.",
      "Invalid floors are rejected.",
    ],
    sketch: `import heapq
from abc import ABC, abstractmethod
from enum import Enum


class Direction(Enum):
    UP = 1
    DOWN = -1
    IDLE = 0


class Elevator:
    def __init__(self, eid, floors):
        self.eid, self.floors = eid, floors
        self.floor = 0
        self.direction = Direction.IDLE
        self._up = []      # min heap of stops above the car
        self._down = []    # max heap (negated) of stops below the car
        self.log = []

    def pending(self):
        return len(self._up) + len(self._down)

    def add_stop(self, floor):
        if not 0 <= floor < self.floors:
            raise ValueError(f"no floor {floor}")
        if floor == self.floor:
            self.log.append(("open", floor))
        elif floor > self.floor and floor not in self._up:
            heapq.heappush(self._up, floor)
        elif floor < self.floor and -floor not in self._down:
            heapq.heappush(self._down, -floor)

    def step(self):
        """One tick of the LOOK algorithm: keep going while stops remain ahead, then reverse."""
        if self.direction is not Direction.DOWN and self._up:
            self.direction = Direction.UP
        elif self.direction is not Direction.UP and self._down:
            self.direction = Direction.DOWN
        elif self._up:
            self.direction = Direction.UP
        elif self._down:
            self.direction = Direction.DOWN
        else:
            self.direction = Direction.IDLE
            return
        self.floor += self.direction.value
        heap = self._up if self.direction is Direction.UP else self._down
        if abs(heap[0]) == self.floor:
            heapq.heappop(heap)
            self.log.append(("open", self.floor))
            if not self.pending():
                self.direction = Direction.IDLE


class Request:
    def __init__(self, floor, direction):
        self.floor, self.direction = floor, direction


class DispatchStrategy(ABC):
    @abstractmethod
    def choose(self, elevators, request): ...


class NearestCarStrategy(DispatchStrategy):
    """Idle cars and cars already heading to the caller in the caller's direction are cheapest."""

    def choose(self, elevators, request):
        def cost(car):
            distance = abs(car.floor - request.floor)
            if car.direction is Direction.IDLE:
                return distance
            on_the_way = (request.floor - car.floor) * car.direction.value >= 0
            if on_the_way and car.direction is request.direction:
                return distance
            return distance + 2 * car.floors   # it has to finish its sweep first
        return min(elevators, key=lambda car: (cost(car), car.pending(), car.eid))


class Controller:
    def __init__(self, n_cars, floors, strategy=None):
        self.cars = [Elevator(i, floors) for i in range(n_cars)]
        self.strategy = strategy or NearestCarStrategy()

    def hall_call(self, floor, direction):
        car = self.strategy.choose(self.cars, Request(floor, direction))
        car.add_stop(floor)
        return car.eid

    def car_call(self, eid, floor):
        self.cars[eid].add_stop(floor)

    def tick(self):
        for car in self.cars:
            car.step()`,
    extensions: [
      {
        q: "Add a maintenance mode and doors that stay open for two ticks.",
        a: "Promote the direction enum to a real State pattern: Idle, Moving, DoorsOpen and Maintenance classes, each with its own step and add_stop. DoorsOpen counts down ticks before returning to Moving. Maintenance rejects new stops and the dispatcher skips cars in that state, which is one check in the strategy.",
      },
      {
        q: "Morning rush: everyone goes from the lobby up. How do you improve wait times?",
        a: "Swap in a zoning strategy that sends idle cars back to the lobby and assigns each car a band of floors (car 0 serves 1 to 10, car 1 serves 11 to 20). Because dispatch is a strategy, this is a new class and a config change, not a rewrite.",
      },
      {
        q: "Make it real time with one thread per car.",
        a: "Each car runs a loop that waits on a condition variable for new stops, and add_stop acquires the car's lock, pushes to the heap and notifies. The controller only touches cars through that locked method, so heaps are never read while being modified. The tick based core stays the same and is still what you unit test.",
      },
    ],
  },
  {
    id: "oop-lld-vending-machine",
    title: "Vending machine",
    level: 2,
    seen: "Very common in machine coding rounds (Amazon, Flipkart, Walmart and others) as the textbook State pattern problem.",
    requirements: [
      "Products sit in coded slots (A1, B2) with a price and a count.",
      "Accept coins (nickel, dime, quarter, dollar), let the user select a product and dispense it with change.",
      "Cancel returns exactly the coins that were inserted.",
      "If the machine cannot make change for a purchase, refuse the sale and refund instead of overcharging.",
      "An operator can restock products, refill coins and put the machine in maintenance mode.",
    ],
    clarify: [
      "Which coins and notes are accepted? Card payments?",
      "Should the user select first and then pay, or pay first and then select?",
      "What happens on a partial payment when the user walks away? Timeout and refund?",
      "Is change making required to be optimal (fewest coins)?",
      "Do we need an audit log of sales for the operator?",
    ],
    classes: [
      { name: "Coin", role: "Enum of accepted coins with their value in cents." },
      { name: "Product", role: "Code, name and price in cents." },
      { name: "Inventory", role: "Maps slot codes to product and count." },
      { name: "CoinBox", role: "Coins the machine holds. Adds, removes and plans change." },
      { name: "State", role: "Base class whose methods raise by default. Idle, HasMoney and Maintenance override what is allowed in each." },
      { name: "VendingMachine", role: "Context that holds inventory, coin box, inserted coins and the current state, and forwards user actions to the state." },
    ],
    patterns: [
      "State pattern for Idle, HasMoney and Maintenance, so each state only implements what is legal in it.",
      "Strategy (extension) for the change making algorithm.",
      "Singleton is sometimes suggested for the machine. Better to say it is just one instance created at startup and injected.",
    ],
    checklist: [
      "No flag soup: illegal actions are rejected by the state object, not by if checks in every method.",
      "Money is integer cents, never floats.",
      "Coins are added to the box before planning change, so the inserted coins can be part of the change.",
      "A failed change plan rolls back completely and refunds the exact inserted coins.",
      "Inventory is only decremented after payment and change both succeed (no lost products on error).",
      "Knows that greedy change works for US coins but not for every coin set or with limited coin counts.",
      "Operator actions are separated from customer actions.",
    ],
    sketch: `from enum import Enum


class Coin(Enum):
    NICKEL = 5
    DIME = 10
    QUARTER = 25
    DOLLAR = 100


class Product:
    def __init__(self, code, name, price):
        self.code, self.name, self.price = code, name, price


class VendingError(Exception):
    pass


class CoinBox:
    def __init__(self):
        self.counts = {c: 0 for c in Coin}

    def add(self, coins, sign=1):
        for c in coins:
            self.counts[c] += sign

    def plan_change(self, amount):
        """Greedy, largest coin first. Fine for US coins, see the extension for the general case."""
        out = []
        for coin in sorted(Coin, key=lambda c: -c.value):
            n = min(amount // coin.value, self.counts[coin])
            out += [coin] * n
            amount -= n * coin.value
        return out if amount == 0 else None


class State:
    def __init__(self, machine):
        self.m = machine

    def insert(self, coin):
        raise VendingError(f"cannot insert coins while {type(self).__name__}")

    def select(self, code):
        raise VendingError(f"cannot select while {type(self).__name__}")

    def cancel(self):
        return []


class Idle(State):
    def insert(self, coin):
        self.m.inserted.append(coin)
        self.m.state = HasMoney(self.m)


class HasMoney(State):
    def insert(self, coin):
        self.m.inserted.append(coin)

    def select(self, code):
        m = self.m
        product, count = m.inventory.get(code, (None, 0))
        if product is None or count == 0:
            raise VendingError("unknown code or sold out")
        paid = sum(c.value for c in m.inserted)
        if paid < product.price:
            raise VendingError(f"insert {product.price - paid} more cents")
        m.coins.add(m.inserted)
        change = m.coins.plan_change(paid - product.price)
        if change is None:                       # roll back and refund
            m.coins.add(m.inserted, -1)
            error = VendingError("exact change only, coins refunded")
            error.refund = self.cancel()
            raise error
        m.coins.add(change, -1)
        m.inventory[code] = (product, count - 1)
        m.inserted = []
        m.state = Idle(m)
        return product, change

    def cancel(self):
        refund, self.m.inserted = self.m.inserted, []
        self.m.state = Idle(self.m)
        return refund


class Maintenance(State):
    pass


class VendingMachine:
    def __init__(self):
        self.inventory = {}        # code -> (Product, count)
        self.coins = CoinBox()
        self.inserted = []
        self.state = Idle(self)

    def insert(self, coin):
        self.state.insert(coin)

    def select(self, code):
        return self.state.select(code)

    def cancel(self):
        return self.state.cancel()

    def restock(self, product, count):
        _, have = self.inventory.get(product.code, (product, 0))
        self.inventory[product.code] = (product, have + count)

    def set_maintenance(self, on):
        if on:
            refund = self.state.cancel()
            self.state = Maintenance(self)
            return refund
        self.state = Idle(self)
        return []`,
    extensions: [
      {
        q: "The machine now uses coins of 1, 3 and 4 cents, or has only dimes and quarters left. Greedy fails. Fix it.",
        a: "Make change planning a strategy and add a bounded coin change DP: for each amount up to the target, track the fewest coins using at most the available count of each coin, then walk back to build the plan. Greedy for 6 cents with coins 1, 3 and 4 gives 4 plus 1 plus 1, the DP gives 3 plus 3. With 30 cents owed and only quarters and dimes, greedy takes a quarter and gets stuck, the DP finds three dimes.",
      },
      {
        q: "Add card payments.",
        a: "Introduce a PaymentMethod interface (CoinPayment, CardPayment) with authorize, capture and refund. HasMoney becomes PaymentPending and talks to the interface, so the states do not care how money arrived. Capture the card only after the product is confirmed in stock.",
      },
      {
        q: "The user inserts coins and walks away.",
        a: "Record the time money first arrived. A timer or the next user action checks whether the timeout passed and, if so, calls cancel to refund and return to Idle. Keep the clock injected so the timeout is testable.",
      },
    ],
  },
  {
    id: "oop-lld-rate-limiter",
    title: "Rate limiter (token bucket and sliding window)",
    level: 2,
    seen: "Asked at Google, Amazon, Stripe, Uber, Atlassian and many fintech and trading firms, often as LLD with a follow up on distributed limits.",
    requirements: [
      "allow(key) returns whether a request from that client (user id, API key or IP) may go through now.",
      "Support several algorithms behind one interface: token bucket, sliding window log and sliding window counter.",
      "Limits are per key and keys are independent.",
      "Thread safe, because many request threads call it at once.",
      "Deterministic tests with an injected clock.",
    ],
    clarify: [
      "Hard limit or is a small burst acceptable? (Token bucket allows bursts, sliding log never exceeds.)",
      "What is the limit and window, for example 100 per minute, and does it differ per endpoint or per plan?",
      "Single server or many servers sharing one limit?",
      "On rejection do we return 429 with a Retry-After header, queue the request, or drop it?",
      "How many distinct keys? That decides whether memory per key matters.",
    ],
    classes: [
      { name: "RateLimiter", role: "Interface with allow(key)." },
      { name: "TokenBucket", role: "Per key tokens refilled continuously at a rate, capped at capacity. Each request spends a token." },
      { name: "SlidingWindowLog", role: "Per key deque of accepted timestamps. Exact, memory grows with the limit." },
      { name: "SlidingWindowCounter", role: "Per key counts for the current and previous fixed windows, previous one weighted by overlap. Approximate, O(1) memory." },
      { name: "RateLimitMiddleware", role: "Extracts the key from a request and turns a rejection into a 429 response." },
    ],
    patterns: [
      "Strategy: the algorithm is chosen per route or per plan behind the RateLimiter interface.",
      "Dependency injection of the clock for testing.",
      "Decorator or middleware to apply limiting to handlers without changing them.",
    ],
    checklist: [
      "Explains the tradeoffs: token bucket (bursty, O(1)), sliding log (exact, O(limit) memory), sliding counter (approximate, O(1)), fixed window (simple but allows double the limit at a boundary).",
      "Refill is computed lazily from elapsed time, no background thread per key.",
      "Uses a monotonic clock, because wall clock time can jump backwards.",
      "Check and update happen under one lock, so two threads cannot both take the last token.",
      "Memory for idle keys is reclaimed (TTL or LRU on the per key state).",
      "Rejections tell the client when to retry.",
      "Can describe the distributed version with Redis and an atomic script.",
    ],
    sketch: `import threading
import time
from abc import ABC, abstractmethod
from collections import deque


class RateLimiter(ABC):
    @abstractmethod
    def allow(self, key): ...


class TokenBucket(RateLimiter):
    """Up to capacity tokens, refilled at rate tokens per second. Allows bursts up to capacity."""

    def __init__(self, capacity, rate, clock=time.monotonic):
        self.capacity, self.rate, self.clock = capacity, rate, clock
        self._state = {}               # key -> (tokens, last_refill_time)
        self._lock = threading.Lock()

    def allow(self, key, cost=1):
        with self._lock:
            now = self.clock()
            tokens, last = self._state.get(key, (self.capacity, now))
            tokens = min(self.capacity, tokens + (now - last) * self.rate)   # lazy refill
            allowed = tokens >= cost
            if allowed:
                tokens -= cost
            self._state[key] = (tokens, now)
            return allowed


class SlidingWindowLog(RateLimiter):
    """Exact: at most limit accepted requests in any window seconds. Memory O(limit) per key."""

    def __init__(self, limit, window, clock=time.monotonic):
        self.limit, self.window, self.clock = limit, window, clock
        self._logs = {}
        self._lock = threading.Lock()

    def allow(self, key):
        with self._lock:
            now = self.clock()
            log = self._logs.setdefault(key, deque())
            while log and log[0] <= now - self.window:
                log.popleft()
            if len(log) < self.limit:
                log.append(now)
                return True
            return False


class SlidingWindowCounter(RateLimiter):
    """Approximate: previous window's count weighted by how much of it still overlaps. O(1) per key."""

    def __init__(self, limit, window, clock=time.monotonic):
        self.limit, self.window, self.clock = limit, window, clock
        self._state = {}               # key -> (window_index, current_count, previous_count)
        self._lock = threading.Lock()

    def allow(self, key):
        with self._lock:
            now = self.clock()
            idx = int(now // self.window)
            w, cur, prev = self._state.get(key, (idx, 0, 0))
            if idx != w:
                prev = cur if idx == w + 1 else 0
                cur, w = 0, idx
            elapsed_fraction = (now - idx * self.window) / self.window
            estimate = prev * (1 - elapsed_fraction) + cur
            allowed = estimate + 1 <= self.limit
            self._state[key] = (w, cur + 1 if allowed else cur, prev)
            return allowed


class RateLimitMiddleware:
    def __init__(self, handler, limiter, key_fn=lambda req: req["client_id"]):
        self.handler, self.limiter, self.key_fn = handler, limiter, key_fn

    def __call__(self, request):
        if not self.limiter.allow(self.key_fn(request)):
            return {"status": 429, "body": "too many requests"}
        return self.handler(request)`,
    extensions: [
      {
        q: "Now the API runs on 20 servers and the limit is global per user.",
        a: "Move the per key state to Redis and make check and update atomic with a Lua script (or a sorted set per key for the sliding log: remove old scores, count, add if under limit, all in one script). Local limiters on each server can absorb most traffic with a share of the limit and sync periodically if the extra Redis round trip is too slow.",
      },
      {
        q: "Different plans: free users get 10 per minute, paid users 1000, and some endpoints cost more.",
        a: "Keep a plan lookup that maps a key to its limiter config and create limiters lazily per plan. Use the cost argument of the token bucket for expensive endpoints. The middleware does not change, it just asks a LimiterRegistry for the right limiter.",
      },
      {
        q: "Memory keeps growing because of millions of one time IPs.",
        a: "Expire idle per key state: store the last seen time and evict keys idle longer than the window (a periodic sweep or an LRU bounded dict). For a token bucket an evicted key just restarts with a full bucket, which is the same answer you would have computed anyway after enough idle time.",
      },
    ],
  },
  {
    id: "oop-lld-tic-tac-toe",
    title: "Tic tac toe (and how it grows into chess)",
    level: 1,
    seen: "Common machine coding warm up at Amazon, Microsoft and startups, often followed by \"now make it N by N\" or \"now design chess\".",
    requirements: [
      "Two players take turns placing X and O on an N by N board (3 by 3 by default).",
      "Reject moves off the board, on a taken cell, or after the game is over.",
      "Detect a win (a full row, column or either diagonal) or a draw after every move.",
      "Keep a move history.",
      "Players can be humans or bots without changing the game class.",
    ],
    clarify: [
      "Fixed 3 by 3, or general N by N? Is the win length always N?",
      "Do we need undo, replay or saving a game?",
      "Human versus human only, or a computer player too? How smart?",
      "Console only, or should the game logic be independent of any UI? (It should be.)",
    ],
    classes: [
      { name: "Mark", role: "Enum X and O." },
      { name: "Player", role: "Name and mark. A BotPlayer subclass can choose its own moves." },
      { name: "Board", role: "Grid of cells, validates and places marks, knows when it is full." },
      { name: "WinTracker", role: "Counts per row, column and diagonal so each move is checked for a win in O(1)." },
      { name: "GameState", role: "Enum IN_PROGRESS, X_WON, O_WON, DRAW." },
      { name: "Game", role: "Owns board, tracker, players, turn and history. play(row, col) is the only way to move." },
    ],
    patterns: [
      "Separation of model and view: the game never prints, a UI layer renders the board.",
      "Strategy for bot players (random, minimax) behind a choose_move method.",
      "Command or memento (extension) for undo.",
    ],
    checklist: [
      "Board, rules and game flow are separate classes with one job each.",
      "Win detection is O(1) per move with counters instead of rescanning the board (O(N) per move if scanning only the touched lines, O(N squared) if scanning everything).",
      "Turn only switches after a valid move, and invalid moves leave state untouched.",
      "Game over is a state that blocks further moves.",
      "N by N works without code changes.",
      "No UI code inside the model.",
    ],
    sketch: `from enum import Enum


class Mark(Enum):
    X = "X"
    O = "O"


class GameState(Enum):
    IN_PROGRESS = "in_progress"
    X_WON = "x_won"
    O_WON = "o_won"
    DRAW = "draw"


class Player:
    def __init__(self, name, mark):
        self.name, self.mark = name, mark


class MoveError(Exception):
    pass


class Board:
    def __init__(self, n=3):
        self.n = n
        self.cells = [[None] * n for _ in range(n)]
        self.filled = 0

    def place(self, row, col, mark):
        if not (0 <= row < self.n and 0 <= col < self.n):
            raise MoveError("off the board")
        if self.cells[row][col] is not None:
            raise MoveError("cell already taken")
        self.cells[row][col] = mark
        self.filled += 1

    def full(self):
        return self.filled == self.n * self.n


class WinTracker:
    """+1 for X and -1 for O on every line a move touches. A line hits plus or minus n only when one player owns it."""

    def __init__(self, n):
        self.n = n
        self.rows = [0] * n
        self.cols = [0] * n
        self.diag = 0
        self.anti = 0

    def record(self, row, col, mark):
        d = 1 if mark is Mark.X else -1
        self.rows[row] += d
        self.cols[col] += d
        if row == col:
            self.diag += d
        if row + col == self.n - 1:
            self.anti += d
        return d * self.n in (self.rows[row], self.cols[col], self.diag, self.anti)


class Game:
    def __init__(self, p1, p2, n=3):
        if p1.mark is p2.mark:
            raise ValueError("players need different marks")
        self.board = Board(n)
        self.tracker = WinTracker(n)
        self.players = [p1, p2]
        self.turn = 0
        self.state = GameState.IN_PROGRESS
        self.history = []

    @property
    def current(self):
        return self.players[self.turn]

    def play(self, row, col):
        if self.state is not GameState.IN_PROGRESS:
            raise MoveError("game is over")
        player = self.current
        self.board.place(row, col, player.mark)      # raises before any state changes
        self.history.append((player.name, row, col))
        if self.tracker.record(row, col, player.mark):
            self.state = GameState.X_WON if player.mark is Mark.X else GameState.O_WON
        elif self.board.full():
            self.state = GameState.DRAW
        else:
            self.turn = 1 - self.turn
        return self.state


def render(board):
    """View code lives outside the model."""
    return "\\n".join(" ".join(c.value if c else "." for c in row) for row in board.cells)`,
    extensions: [
      {
        q: "Support undo of the last move.",
        a: "History already stores each move. Undo pops the last one, clears that cell, decrements filled, applies the opposite delta in WinTracker (record with the negative sign) and sets the turn back and the state to in progress. Making record reversible is why counters beat a boolean won flag.",
      },
      {
        q: "Win needs K in a row on an N by N board (Gomoku: 5 in a row on 15 by 15).",
        a: "Counters no longer work because a line can contain a K run without being full. After each move, walk outward from the placed cell in the four directions (horizontal, vertical, two diagonals) and count consecutive same marks. That is O(K) per move and only touches the new cell's neighborhood.",
      },
      {
        q: "Now design chess with the same structure.",
        a: "Keep Game, Board, Player and a move history, and make Piece an abstract class with a legal_moves(board, position) method that King, Queen, Rook, Bishop, Knight and Pawn implement (polymorphism instead of a switch on piece type). Rules that need history (castling, en passant, the fifty move rule) read the move log, and check detection asks whether any opposing piece's legal moves hit the king. Moves become Command objects so undo is natural.",
      },
    ],
  },
  {
    id: "oop-lld-splitwise",
    title: "Splitwise expense sharing",
    level: 3,
    seen: "A popular machine coding round at Flipkart, Swiggy, PhonePe and fintech companies, and a favorite LLD question in general.",
    requirements: [
      "Users add expenses paid by one person and shared by several.",
      "Split types: equal, exact amounts and percentages. Splits must add up to the total exactly.",
      "Show who owes whom and each user's net balance.",
      "Record a settle up payment between two users.",
      "Simplify debts so the group settles with few payments.",
    ],
    clarify: [
      "Can more than one person pay for a single expense?",
      "Which currency, and is it always the same within a group?",
      "Are groups required, or just individual expenses between friends?",
      "How should rounding work when 100 does not split evenly three ways?",
      "Can expenses be edited or deleted later? (That decides whether we store derived balances or recompute them.)",
    ],
    classes: [
      { name: "User", role: "Id and name." },
      { name: "SplitStrategy", role: "Interface that turns an amount, participants and optional values into exact per user shares in cents." },
      { name: "EqualSplit, ExactSplit, PercentSplit", role: "The three split rules, each validating its own input." },
      { name: "Expense", role: "Immutable record: who paid, the amount and the computed shares." },
      { name: "Ledger", role: "Stores expenses and pairwise balances, applies settlements, computes net positions and simplifies debts." },
    ],
    patterns: [
      "Strategy for split types, so adding shares by ratio is a new class.",
      "Factory (optional) that maps a split type name from the API to a strategy.",
      "Greedy matching of biggest creditor with biggest debtor for simplification.",
    ],
    checklist: [
      "Money is stored as integer cents. Floats would make 0.1 plus 0.2 a bug in a finance interview.",
      "Rounding leftovers are assigned deterministically so shares always sum to the total.",
      "Each split strategy validates its own input (exact amounts sum to the total, percentages sum to 100).",
      "Balances stay antisymmetric: if A owes B 5, then B is owed 5 by A, updated in one place.",
      "Payer's own share does not create a self debt.",
      "Knows that the minimum number of transactions is NP hard, and the greedy gives at most n minus 1 payments.",
      "Ledger is the only writer of balances, so the invariant has one owner.",
    ],
    sketch: `import heapq
from abc import ABC, abstractmethod
from collections import defaultdict


class SplitStrategy(ABC):
    @abstractmethod
    def shares(self, amount, participants, values=None):
        """Return {user_id: cents}. Must sum to amount exactly."""


class EqualSplit(SplitStrategy):
    def shares(self, amount, participants, values=None):
        base, extra = divmod(amount, len(participants))
        return {u: base + (1 if i < extra else 0) for i, u in enumerate(participants)}


class ExactSplit(SplitStrategy):
    def shares(self, amount, participants, values=None):
        if values is None or len(values) != len(participants) or sum(values) != amount:
            raise ValueError("exact amounts must add up to the total")
        return dict(zip(participants, values))


class PercentSplit(SplitStrategy):
    def shares(self, amount, participants, values=None):
        if values is None or len(values) != len(participants) or sum(values) != 100:
            raise ValueError("percentages must add up to 100")
        result = {u: amount * p // 100 for u, p in zip(participants, values)}
        for u in participants[: amount - sum(result.values())]:   # hand out leftover cents
            result[u] += 1
        return result


class Expense:
    def __init__(self, expense_id, paid_by, amount, shares, note=""):
        self.expense_id, self.paid_by, self.amount = expense_id, paid_by, amount
        self.shares, self.note = dict(shares), note


class Ledger:
    """balances[a][b] > 0 means a owes b that many cents. Always kept antisymmetric."""

    def __init__(self):
        self.balances = defaultdict(lambda: defaultdict(int))
        self.expenses = []

    def _move(self, debtor, creditor, cents):
        self.balances[debtor][creditor] += cents
        self.balances[creditor][debtor] -= cents

    def add_expense(self, expense_id, paid_by, amount, participants, strategy, values=None, note=""):
        if amount <= 0:
            raise ValueError("amount must be positive cents")
        shares = strategy.shares(amount, participants, values)
        expense = Expense(expense_id, paid_by, amount, shares, note)
        self.expenses.append(expense)
        for user, owed in shares.items():
            if user != paid_by:
                self._move(user, paid_by, owed)
        return expense

    def settle(self, payer, payee, cents):
        self._move(payee, payer, cents)      # payer's debt to payee goes down

    def owes(self, a, b):
        return self.balances[a][b]

    def net(self):
        """Positive means the user should receive money."""
        return {u: -sum(row.values()) for u, row in self.balances.items()}

    def simplify(self):
        """Greedy: biggest debtor pays biggest creditor. At most n minus 1 payments."""
        creditors = [(-v, u) for u, v in self.net().items() if v > 0]
        debtors = [(v, u) for u, v in self.net().items() if v < 0]
        heapq.heapify(creditors)
        heapq.heapify(debtors)
        payments = []
        while creditors and debtors:
            credit, c = heapq.heappop(creditors)
            debt, d = heapq.heappop(debtors)
            pay = min(-credit, -debt)
            payments.append((d, c, pay))
            if -credit > pay:
                heapq.heappush(creditors, (credit + pay, c))
            if -debt > pay:
                heapq.heappush(debtors, (debt + pay, d))
        return payments`,
    extensions: [
      {
        q: "Users want to edit or delete an expense after it was added.",
        a: "Keep expenses as the source of truth and treat balances as derived. Deleting applies the reverse of the original shares (or rebuilds balances from the remaining expenses), and editing is delete plus add with the same id. Store an audit trail so the group can see what changed.",
      },
      {
        q: "Add groups, and show balances only within a group.",
        a: "Add a Group with members and its own Ledger. A user's overall balance with a friend is the sum across shared groups plus non group expenses, which is a read time aggregation. The split strategies are reused unchanged.",
      },
      {
        q: "Support multiple currencies.",
        a: "Store each expense in its original currency with integer minor units and keep balances per currency (balances[currency][a][b]). Only convert at display or settle up time using a rate that is recorded with the settlement, so history never silently changes when rates move.",
      },
    ],
  },
  {
    id: "oop-lld-movie-booking",
    title: "Movie ticket booking (BookMyShow) with seat locking",
    level: 3,
    seen: "One of the most asked LLD problems in India based and global big tech loops (Amazon, Microsoft, Uber, Flipkart). The real test is concurrency on seats.",
    requirements: [
      "Cities have theatres, theatres have screens, screens run shows of movies at set times.",
      "Users see the seat map for a show and pick several seats.",
      "Picked seats are locked for that user for a few minutes while they pay. Nobody else can take them.",
      "On successful payment the seats become booked. If payment fails or the lock expires, the seats are released.",
      "Two users trying to book the same seat at the same moment: exactly one wins.",
      "Users can cancel a confirmed booking under a refund policy.",
    ],
    clarify: [
      "How long is a seat lock held? Can the user extend it?",
      "Must a multi seat selection be all or nothing? (Usually yes.)",
      "Different prices per seat tier or per show time?",
      "One server or many? That decides between in memory locks and database or Redis locks.",
      "What happens if payment succeeds just after the lock expired?",
    ],
    classes: [
      { name: "Movie, Theatre, Screen", role: "Catalog entities. Mostly data, managed by admin flows." },
      { name: "Seat", role: "A physical seat with row, number and price tier." },
      { name: "Show", role: "A movie on a screen at a time. Owns per seat status, current locks and its own mutex." },
      { name: "Booking", role: "A user's attempt for some seats of a show, with amount, status (pending, confirmed, cancelled, expired) and lock expiry." },
      { name: "PaymentGateway", role: "Interface for charge and refund with an idempotency key." },
      { name: "BookingService", role: "Holds seats, confirms after payment, releases expired locks and handles cancellation." },
    ],
    patterns: [
      "Strategy for pricing and for the payment gateway.",
      "State machine for Booking status (pending to confirmed, expired or cancelled).",
      "Observer for notifications (ticket email, seat released for a waitlist).",
      "Facade: BookingService is the one entry point the API calls.",
    ],
    checklist: [
      "Lock granularity is per show, not one global lock, so different shows never block each other.",
      "Hold is all or nothing: check every requested seat first, then lock them all in the same critical section.",
      "Locks expire, and expired locks are released lazily on the next access (plus a sweeper in production).",
      "Payment, which is slow, happens outside the lock, and the service rechecks ownership before marking seats booked.",
      "If the hold expired during payment, the charge is refunded rather than double selling the seat.",
      "Payment calls use an idempotency key so retries never charge twice.",
      "Explains the distributed version: a unique constraint on (show, seat) or SET NX with TTL in Redis, or optimistic locking with a version column.",
    ],
    sketch: `import threading
import time
import uuid
from abc import ABC, abstractmethod
from enum import Enum


class SeatStatus(Enum):
    AVAILABLE = "available"
    LOCKED = "locked"
    BOOKED = "booked"


class BookingStatus(Enum):
    PENDING = "pending"
    CONFIRMED = "confirmed"
    EXPIRED = "expired"
    CANCELLED = "cancelled"


class Seat:
    def __init__(self, seat_id, price):
        self.seat_id, self.price = seat_id, price


class Show:
    def __init__(self, show_id, movie, start_time, seats):
        self.show_id, self.movie, self.start_time = show_id, movie, start_time
        self.seats = {s.seat_id: s for s in seats}
        self.status = {s.seat_id: SeatStatus.AVAILABLE for s in seats}
        self.locks = {}                 # seat_id -> booking_id
        self.mutex = threading.Lock()   # one lock per show


class Booking:
    def __init__(self, user, show, seat_ids, amount, expires_at):
        self.booking_id = uuid.uuid4().hex
        self.user, self.show, self.seat_ids = user, show, list(seat_ids)
        self.amount, self.expires_at = amount, expires_at
        self.status = BookingStatus.PENDING


class PaymentGateway(ABC):
    @abstractmethod
    def charge(self, user, amount, idempotency_key): ...

    @abstractmethod
    def refund(self, user, amount, idempotency_key): ...


class SeatUnavailable(Exception):
    pass


class BookingService:
    HOLD_SECONDS = 300

    def __init__(self, payments, clock=time.time):
        self.payments, self.clock = payments, clock
        self.bookings = {}

    def _release_expired(self, show):
        now = self.clock()
        for seat_id, booking_id in list(show.locks.items()):
            booking = self.bookings[booking_id]
            if booking.expires_at <= now:
                del show.locks[seat_id]
                show.status[seat_id] = SeatStatus.AVAILABLE
                booking.status = BookingStatus.EXPIRED

    def hold(self, user, show, seat_ids):
        with show.mutex:
            self._release_expired(show)
            taken = [s for s in seat_ids if show.status.get(s) is not SeatStatus.AVAILABLE]
            if taken or not seat_ids:
                raise SeatUnavailable(taken)
            amount = sum(show.seats[s].price for s in seat_ids)
            booking = Booking(user, show, seat_ids, amount, self.clock() + self.HOLD_SECONDS)
            for s in seat_ids:                       # all or nothing
                show.status[s] = SeatStatus.LOCKED
                show.locks[s] = booking.booking_id
            self.bookings[booking.booking_id] = booking
            return booking

    def confirm(self, booking_id):
        booking = self.bookings[booking_id]
        show = booking.show
        with show.mutex:
            self._release_expired(show)
            if booking.status is not BookingStatus.PENDING:
                raise SeatUnavailable("hold expired or already used")
        # slow network call, so never hold the show lock here
        self.payments.charge(booking.user, booking.amount, idempotency_key=booking_id)
        with show.mutex:
            self._release_expired(show)
            if booking.status is not BookingStatus.PENDING:   # expired while paying
                self.payments.refund(booking.user, booking.amount, idempotency_key=booking_id)
                raise SeatUnavailable("hold expired during payment, refunded")
            for s in booking.seat_ids:
                show.status[s] = SeatStatus.BOOKED
                del show.locks[s]
            booking.status = BookingStatus.CONFIRMED
            return booking

    def cancel(self, booking_id):
        booking = self.bookings[booking_id]
        with booking.show.mutex:
            if booking.status is not BookingStatus.CONFIRMED:
                raise ValueError("only confirmed bookings can be cancelled")
            for s in booking.seat_ids:
                booking.show.status[s] = SeatStatus.AVAILABLE
            booking.status = BookingStatus.CANCELLED
        self.payments.refund(booking.user, booking.amount, idempotency_key="cancel-" + booking_id)`,
    extensions: [
      {
        q: "Run it on many servers. In memory locks no longer work.",
        a: "Make the database the arbiter. Either insert a row into a show_seat_lock table with a unique key on (show_id, seat_id) and an expiry (the insert fails for the loser), or use Redis SET key value NX PX 300000 per seat, taking all seats in one Lua script for all or nothing. Confirm with a conditional update (set status booked where locked_by is this booking) and check the row count.",
      },
      {
        q: "Thousands of users hit a blockbuster's first show at 10 AM.",
        a: "Put a virtual waiting room in front so only N users at a time reach seat selection, cache the read heavy seat map with short TTLs, and keep the write path (locking seats) on a per show partition so one hot show does not slow the rest. Optimistic locking works well here because conflicts are per seat.",
      },
      {
        q: "Payment succeeded but our server crashed before marking the seats booked.",
        a: "Record the booking as pending before charging and use the booking id as the payment idempotency key. A reconciliation job reads payment gateway webhooks or polls status, and for each successful charge either confirms the booking if the seats are still held for it or refunds. Never assume the happy path finished.",
      },
    ],
  },
  {
    id: "oop-lld-logger",
    title: "Logging framework (and the notification service variant)",
    level: 2,
    seen: "A classic machine coding problem (Microsoft, Amazon, Atlassian, Flipkart). Notification service is the same shape and is asked just as often.",
    requirements: [
      "Log messages at levels DEBUG, INFO, WARNING and ERROR. Messages below the configured level are dropped cheaply.",
      "Send each record to one or more sinks (console, file, in memory for tests), each with its own minimum level and format.",
      "Text and JSON formats, with structured context fields like request_id.",
      "Named loggers in a hierarchy: app.db passes records up to app and then to root, like Python's logging module.",
      "Safe to call from many threads. Lines from two threads must never interleave.",
    ],
    clarify: [
      "Is logging allowed to block the caller, or must it be asynchronous?",
      "What should happen if a sink fails (disk full)? Drop, retry, or fall back to stderr?",
      "Do we need log rotation by size or by day?",
      "Is configuration in code only, or loaded from a file at startup?",
      "Do we need sampling or rate limiting of noisy messages?",
    ],
    classes: [
      { name: "Level", role: "IntEnum so levels compare with < and >=." },
      { name: "Record", role: "One log event: level, message, logger name, timestamp and context." },
      { name: "Formatter", role: "Strategy that turns a Record into a string. TextFormatter and JsonFormatter." },
      { name: "Sink", role: "Base class with a level threshold, a formatter and a lock. Subclasses implement write. ConsoleSink, FileSink, MemorySink." },
      { name: "Logger", role: "Named logger with an optional level (inherited from its parent when unset), its own sinks and a parent. Creates records and passes them up the chain." },
      { name: "LogManager", role: "Registry that hands out one Logger per name and wires parents from dotted names." },
    ],
    patterns: [
      "Chain of responsibility: a record travels from a logger up through its parents.",
      "Strategy for formatters, so a new output format is a new class.",
      "Observer: sinks are subscribers attached to loggers.",
      "Singleton style registry in LogManager (one logger per name), which is fine here because logging really is process wide.",
    ],
    checklist: [
      "The level check happens before building the record or formatting, so disabled debug logs cost almost nothing.",
      "Formatting and writing are separated (a sink can change format without changing destination).",
      "Each sink writes under its own lock so lines never interleave.",
      "The registry uses an RLock (or avoids recursion under the lock), since getting app.db creates app first.",
      "A failing sink does not crash the application or stop other sinks.",
      "New sinks (Kafka, HTTP) and formats need no change to Logger.",
      "Mentions async logging with a queue and a background thread for low latency paths.",
    ],
    sketch: `import json
import sys
import threading
import time
from abc import ABC, abstractmethod
from enum import IntEnum


class Level(IntEnum):
    DEBUG = 10
    INFO = 20
    WARNING = 30
    ERROR = 40


class Record:
    __slots__ = ("level", "message", "logger", "ts", "context")

    def __init__(self, level, message, logger, ts, context):
        self.level, self.message, self.logger, self.ts, self.context = level, message, logger, ts, context


class Formatter(ABC):
    @abstractmethod
    def format(self, record): ...


class TextFormatter(Formatter):
    def format(self, r):
        stamp = time.strftime("%Y-%m-%d %H:%M:%S", time.localtime(r.ts))
        extra = " ".join(f"{k}={v}" for k, v in sorted(r.context.items()))
        return f"{stamp} {r.level.name} {r.logger}: {r.message} {extra}".rstrip()


class JsonFormatter(Formatter):
    def format(self, r):
        return json.dumps({"ts": r.ts, "level": r.level.name, "logger": r.logger,
                           "msg": r.message, **r.context}, default=str)


class Sink(ABC):
    def __init__(self, level=Level.DEBUG, formatter=None):
        self.level = level
        self.formatter = formatter or TextFormatter()
        self._lock = threading.Lock()

    def handle(self, record):
        if record.level < self.level:
            return
        line = self.formatter.format(record)
        with self._lock:                    # whole lines only, never interleaved
            self.write(line)

    @abstractmethod
    def write(self, line): ...


class ConsoleSink(Sink):
    def write(self, line):
        print(line, file=sys.stderr)


class MemorySink(Sink):
    def __init__(self, **kw):
        super().__init__(**kw)
        self.lines = []

    def write(self, line):
        self.lines.append(line)


class Logger:
    def __init__(self, name, level=None, parent=None):
        self.name, self.level, self.parent = name, level, parent   # level None means inherit
        self.sinks = []
        self.propagate = True

    def effective_level(self):
        node = self
        while node.level is None:
            node = node.parent
        return node.level

    def log(self, level, message, **context):
        if level < self.effective_level():     # cheap early exit
            return
        record = Record(level, message, self.name, time.time(), context)
        node = self
        while node is not None:                # chain of responsibility up the tree
            for sink in node.sinks:
                try:
                    sink.handle(record)
                except Exception as exc:       # a broken sink must not break the app
                    print(f"log sink failed: {exc!r}", file=sys.stderr)
            node = node.parent if node.propagate else None

    def debug(self, msg, **kw):
        self.log(Level.DEBUG, msg, **kw)

    def info(self, msg, **kw):
        self.log(Level.INFO, msg, **kw)

    def error(self, msg, **kw):
        self.log(Level.ERROR, msg, **kw)


class LogManager:
    _lock = threading.RLock()                  # reentrant: get("a.b") calls get("a")
    _loggers = {}
    root = Logger("root", Level.WARNING)

    @classmethod
    def get(cls, name):
        with cls._lock:
            if name not in cls._loggers:
                parent_name = name.rpartition(".")[0]
                parent = cls.get(parent_name) if parent_name else cls.root
                cls._loggers[name] = Logger(name, None, parent)
            return cls._loggers[name]`,
    extensions: [
      {
        q: "Logging is slowing down the request path. Make it asynchronous.",
        a: "Add an AsyncSink that wraps another sink: handle puts the record on a bounded queue.Queue and a background thread drains it into the real sink. Decide the overflow policy up front (block, drop newest, or drop DEBUG first) and flush the queue at shutdown with atexit so the last lines are not lost.",
      },
      {
        q: "Turn this into a notification service that sends email, SMS and push.",
        a: "Same skeleton: a Notification record (user, template, data, priority) replaces Record, channels replace sinks, templates replace formatters, and a user preferences lookup decides which channels fire. Add a retry queue with exponential backoff and an idempotency key per notification, since external providers fail and retry.",
      },
      {
        q: "Rotate the log file every 100 MB and keep the last 5 files.",
        a: "A RotatingFileSink tracks bytes written. When the next line would cross the limit it closes the file, renames app.log.4 to app.log.5 down to app.log to app.log.1, deletes the oldest and opens a fresh app.log, all under the sink's lock so no thread writes during the rename.",
      },
    ],
  },
  {
    id: "oop-lld-kv-store-ttl",
    title: "In memory key value store with TTL",
    level: 2,
    seen: "Asked at Google, Amazon, Stripe, Databricks and trading firms as \"build a mini Redis\". Often extended with transactions.",
    requirements: [
      "set(key, value, ttl=None), get(key), delete(key).",
      "Keys with a TTL disappear after that many seconds. Reads never return an expired value.",
      "ttl(key) returns seconds left, minus 1 if the key never expires and minus 2 if it does not exist (Redis semantics).",
      "expire(key, ttl) changes the expiry of an existing key.",
      "Expired keys are also cleaned up without being read, so memory does not grow forever.",
      "Thread safe, with an injected clock for tests.",
    ],
    clarify: [
      "Are values arbitrary objects, or bytes with a size limit?",
      "Is there a memory cap, and if so which keys get evicted when it is hit?",
      "Do we need persistence (snapshots, append only log) or replication?",
      "Do we need transactions (begin, commit, rollback) or compare and set?",
      "Is TTL precision in seconds or milliseconds?",
    ],
    classes: [
      { name: "Entry", role: "The value, its absolute expiry time (or None) and a version number." },
      { name: "KVStore", role: "Public API. Holds the dict, an expiry min heap, a lock and the clock." },
      { name: "Sweeper", role: "Background loop (here a method that starts a thread) that removes due keys in small batches." },
    ],
    patterns: [
      "Lazy expiry on read plus active expiry from a min heap, the same two pronged approach Redis uses.",
      "Versioned heap entries (tombstone skipping) instead of deleting from the middle of a heap.",
      "Dependency injection of the clock.",
      "Command objects (extension) for transactions and an append only log.",
    ],
    checklist: [
      "get never returns an expired value, even if the sweeper has not run yet.",
      "Overwriting a key or changing its TTL does not leave the old heap entry able to delete the new value (versions solve this).",
      "Heap tuples are (expires_at, version, key), so keys are never compared and unorderable keys still work.",
      "The sweeper removes a bounded batch per run so it never holds the lock for long.",
      "A monotonic clock is used for TTLs, since wall clock time can jump.",
      "TTL of zero or negative is rejected (or defined as delete, but stated explicitly).",
      "Big O stated: get, set and delete O(1) plus O(log n) for the heap push when a TTL is set.",
    ],
    sketch: `import heapq
import threading
import time


class Entry:
    __slots__ = ("value", "expires_at", "version")

    def __init__(self, value, expires_at, version):
        self.value, self.expires_at, self.version = value, expires_at, version


class KVStore:
    def __init__(self, clock=time.monotonic):
        self.clock = clock
        self._data = {}
        self._heap = []                 # (expires_at, version, key)
        self._version = 0
        self._lock = threading.RLock()

    def _live(self, key, now):
        entry = self._data.get(key)
        if entry is None:
            return None
        if entry.expires_at is not None and entry.expires_at <= now:
            del self._data[key]         # lazy expiry on access
            return None
        return entry

    def _store(self, key, value, ttl):
        if ttl is not None and ttl <= 0:
            raise ValueError("ttl must be positive")
        self._version += 1
        expires_at = None if ttl is None else self.clock() + ttl
        self._data[key] = Entry(value, expires_at, self._version)
        if expires_at is not None:
            heapq.heappush(self._heap, (expires_at, self._version, key))

    def set(self, key, value, ttl=None):
        with self._lock:
            self._store(key, value, ttl)

    def get(self, key, default=None):
        with self._lock:
            entry = self._live(key, self.clock())
            return default if entry is None else entry.value

    def delete(self, key):
        with self._lock:
            if self._live(key, self.clock()) is None:
                return False
            del self._data[key]
            return True

    def expire(self, key, ttl):
        with self._lock:
            entry = self._live(key, self.clock())
            if entry is None:
                return False
            self._store(key, entry.value, ttl)   # new version, old heap entry becomes stale
            return True

    def ttl(self, key):
        with self._lock:
            now = self.clock()
            entry = self._live(key, now)
            if entry is None:
                return -2
            if entry.expires_at is None:
                return -1
            return entry.expires_at - now

    def sweep(self, max_items=100):
        """Active expiry. Skips heap entries whose key was overwritten since."""
        removed = 0
        with self._lock:
            now = self.clock()
            while self._heap and self._heap[0][0] <= now and removed < max_items:
                _, version, key = heapq.heappop(self._heap)
                entry = self._data.get(key)
                if entry is not None and entry.version == version:
                    del self._data[key]
                    removed += 1
        return removed

    def start_sweeper(self, interval=1.0):
        stop = threading.Event()

        def loop():
            while not stop.wait(interval):
                self.sweep()

        threading.Thread(target=loop, daemon=True).start()
        return stop                     # call stop.set() to end the thread`,
    extensions: [
      {
        q: "Add begin, commit and rollback, with nested transactions.",
        a: "Keep a stack of undo logs. In a transaction, before every write record the key's previous entry (or a marker that it did not exist) in the top log. Rollback replays the top log in reverse and pops it. Commit pops the top log and, if there is an outer transaction, merges its entries into the outer log so the outer rollback can still undo them.",
      },
      {
        q: "Cap memory at 1 GB and evict when full.",
        a: "Track an approximate size per entry and a running total. On set, while over the cap, evict with a policy: Redis offers LRU, LFU or random eviction, over all keys or only keys that have a TTL. An exact LRU needs the dict plus linked list from the LRU problem, and an approximate one samples a handful of keys and evicts the oldest, which is what Redis actually does to save memory.",
      },
      {
        q: "Make it survive a restart.",
        a: "Append every write as a command (set, delete, expire with an absolute timestamp) to a log file and fsync on a policy (every write, every second, or never). On startup replay the log, skipping entries that have already expired. Periodically write a snapshot and truncate the log so replay stays fast.",
      },
    ],
  },
];

export default { drills: OOP_DRILLS, designs: OOP_DESIGNS };
