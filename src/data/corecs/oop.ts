import type { Track } from './types';

/**
 * OOP track: lessons, interview Q&A and a quiz. Python first, with the Java and C++
 * differences interviewers ask about. Every printed output claimed in the quiz was run with python3.
 */
const TRACK: Track = {
  id: 'oop',
  name: 'Object oriented programming',
  short: 'OOP',
  blurb: "Classes, the four pillars, inheritance and the MRO, polymorphism, dunder methods, SOLID and the design patterns interviewers ask about, in Python, with the Java and C++ twists that trip people up.",
  lessons: [
    {
      id: "oop-classes",
      title: "Classes, objects and constructors",
      minutes: 10,
      body: `A class is a blueprint. An object is one thing built from it, with its own data. \`Dog\` is the class, and \`rex = Dog("Rex", 3)\` is an object (an instance). Interviewers usually open with this, then move fast to the details below.

The four pillars, one line each, because almost every OOP round starts here:
- Encapsulation: keep data and the methods that work on it together, and hide the internals behind a small public surface.
- Abstraction: expose what an object does, not how it does it.
- Inheritance: build a new class from an existing one (an is-a relationship) to reuse and extend behavior.
- Polymorphism: one interface, many forms. The same call does the right thing for each type.

\`\`\`python
class Dog:
    species = "canis familiaris"      # class attribute, shared by all dogs

    def __init__(self, name, age):
        self.name = name              # instance attributes, one copy per dog
        self.age = age

    def bark(self):
        return f"{self.name} says woof"

rex = Dog("Rex", 3)
print(rex.bark())          # Rex says woof
print(Dog.bark(rex))       # the same call, spelled out
\`\`\`

What self really is

\`rex.bark()\` is sugar for \`Dog.bark(rex)\`. Python finds \`bark\` on the class, sees a function, and binds it to \`rex\`, so the instance arrives as the first argument. That first parameter is called \`self\` by convention only. It is not a keyword. Java and C++ have the same idea but hide it: inside a method you get an implicit \`this\` (a reference in Java, a pointer in C++).

__new__ vs __init__

Building an object is two steps. \`__new__(cls, ...)\` creates and returns the new object. \`__init__(self, ...)\` fills in the object that \`__new__\` returned, and must return None. If \`__new__\` returns something that is not an instance of the class, \`__init__\` is skipped entirely.

You almost never write \`__new__\`. The real uses:
- Subclassing an immutable type like int, str or tuple. The value has to be fixed at creation, and \`__init__\` is too late.
- Controlling creation itself, like caching instances or a singleton (lesson 11).

\`\`\`python
class Celsius(float):
    def __new__(cls, degrees):
        # float is immutable, so the value must be set here, not in __init__
        return super().__new__(cls, round(degrees, 1))

print(Celsius(21.456))     # 21.5
\`\`\`

In Java and C++ the constructor has the same name as the class, has no return type, and can be overloaded with different parameter lists. If you declare no constructor at all, the compiler gives you a default one. Python has one \`__init__\` per class, so you use default arguments or classmethod alternative constructors instead (lesson 8).

Instance attributes vs class attributes

An instance attribute lives in the object's own \`__dict__\`. A class attribute lives in the class's \`__dict__\` and is shared. When you read \`rex.species\`, Python checks the instance first, then the class, then the base classes along the MRO. (One refinement: properties and other data descriptors defined on the class win even over the instance dict. That is why an instance attribute cannot shadow a property.)

Writing is different from reading. \`rex.species = "wolf"\` does not touch the class. It creates a new instance attribute that shadows the class one, for rex only.

\`\`\`python
class Counter:
    count = 0
    def __init__(self):
        self.count += 1        # reads Counter.count (0), then writes self.count = 1

a, b = Counter(), Counter()
print(a.count, b.count, Counter.count)   # 1 1 0
\`\`\`

To really count instances, write \`Counter.count += 1\` (or \`type(self).count += 1\`).

The classic trap is a mutable class attribute. Every instance shares the same list, because \`self.items.append(...)\` reads the class attribute and mutates it in place. No assignment happens, so no instance attribute is ever created.

\`\`\`python
class Bag:
    items = []                  # shared by every Bag. Bug.
    def add(self, x):
        self.items.append(x)

b1, b2 = Bag(), Bag()
b1.add("pen")
print(b2.items)                 # ['pen']

class FixedBag:
    def __init__(self):
        self.items = []         # one list per instance
\`\`\`

The same trap with a default argument

\`def __init__(self, items=[])\` builds that list once, when the function is defined, and stores it in \`__init__.__defaults__\`. Every call that skips the argument gets the same list. Use \`None\` and build the list inside.

\`\`\`python
class Cart:
    def __init__(self, items=None):
        self.items = [] if items is None else list(items)
\`\`\`

Java and C++ call class attributes static fields (static data members). They are shared by all instances and usually accessed through the class name. In C++ a static data member is declared in the class and defined once outside it, or marked \`inline\` since C++17.

Interview tip: if asked what an object is, say it has state (attributes), behavior (methods) and identity (\`id(obj)\` in Python, its address in C++). Two objects can be equal in value and still be different objects. That is the difference between \`==\` and \`is\`.`,
    },
    {
      id: "oop-encapsulation",
      title: "Encapsulation and access control",
      minutes: 9,
      body: `Encapsulation means two things that go together. First, bundling: the data and the methods that act on it live in one class. Second, hiding: outside code talks to the object through a small public interface and cannot reach in and break its rules. Those rules are called invariants, like "a balance is never negative". If anyone can write \`account.balance = -500\`, nobody can promise the invariant holds.

\`\`\`python
class Account:
    def __init__(self, owner, balance=0):
        self.owner = owner
        self._balance = balance          # internal, by convention

    def deposit(self, amount):
        if amount <= 0:
            raise ValueError("deposit must be positive")
        self._balance += amount

    def withdraw(self, amount):
        if amount > self._balance:
            raise ValueError("insufficient funds")
        self._balance -= amount

    @property
    def balance(self):                   # read only from outside
        return self._balance

acct = Account("ana", 100)
acct.withdraw(30)
print(acct.balance)                      # 70
\`\`\`

Python access control: convention plus one trick

Python has no private keyword. It has three levels by naming:
- \`name\`: public.
- \`_name\`: internal. A signal to other programmers. Nothing stops access, but \`from module import *\` skips it and linters warn.
- \`__name\` (two leading underscores, at most one trailing): name mangling. Inside class \`A\`, \`self.__name\` is rewritten at compile time to \`self._A__name\`.

\`\`\`python
class A:
    def __init__(self):
        self.__token = "abc"

a = A()
print(hasattr(a, "__token"))   # False
print(a._A__token)             # abc, still reachable
\`\`\`

Name mangling is not security. Its job is to stop a subclass from accidentally overwriting a parent's internal attribute. If \`B(A)\` also sets \`self.__token\`, that becomes \`_B__token\`, and the two never collide. Names with two underscores on both sides, like \`__init__\`, are not mangled.

@property: start with plain attributes

In Java you write getters and setters from day one, because switching a public field to methods later breaks every caller. In Python you start with a plain attribute. If you later need validation or a computed value, turn it into a property and callers keep writing \`obj.x\`. That is why idiomatic Python rarely has \`get_x()\` methods.

\`\`\`python
class Temperature:
    def __init__(self, celsius):
        self.celsius = celsius           # goes through the setter below

    @property
    def celsius(self):
        return self._celsius

    @celsius.setter
    def celsius(self, value):
        if value < -273.15:
            raise ValueError("below absolute zero")
        self._celsius = value

    @property
    def fahrenheit(self):                # computed and read only
        return self._celsius * 9 / 5 + 32

t = Temperature(25)
t.celsius = 30          # validated
print(t.fahrenheit)     # 86.0
# t.fahrenheit = 1 would raise AttributeError, there is no setter
\`\`\`

A property should feel like an attribute: cheap and free of surprising side effects. If it hits the network or takes seconds, make it a method so the cost is visible at the call site.

Java and C++ access modifiers

Java has four levels:
- \`private\`: only inside the class.
- no modifier (package private): any class in the same package.
- \`protected\`: the same package plus subclasses anywhere. People forget the package part.
- \`public\`: everyone.

C++ has three: \`private\`, \`protected\` (the class and its subclasses) and \`public\`. Members of a \`class\` are private by default and members of a \`struct\` are public by default. That default is the only real difference between the two keywords. C++ also has \`friend\`, which lets a named function or class read private members (lesson 14). Inheritance itself has an access level in C++: \`class D : public B\` keeps B's public members public, \`private\` inheritance hides them, and if you leave it out on a \`class\`, you get private inheritance.

Java and C++ check access at compile time. It still is not a security boundary (reflection in Java, pointer tricks in C++), but the compiler rejects honest mistakes, which Python leaves to linters.

Encapsulation vs abstraction

They overlap, and interviewers love asking for the difference. Abstraction is a design decision about what the outside world needs to see: a \`Car\` offers \`start()\` and \`drive()\`. Encapsulation is the implementation that protects it: the fuel level is private and only changes through methods. Short version: abstraction hides complexity, encapsulation hides data and protects invariants.`,
    },
    {
      id: "oop-inheritance",
      title: "Inheritance, super() and the MRO",
      minutes: 12,
      body: `Inheritance lets a class (child, subclass, derived class) take on the attributes and methods of another (parent, superclass, base class), then add or override. Use it for a real is-a relationship: a \`SavingsAccount\` is an \`Account\`. If you can only say has-a, use composition (lesson 6).

\`\`\`python
class Animal:
    def __init__(self, name):
        self.name = name
    def speak(self):
        return "..."

class Dog(Animal):
    def __init__(self, name, breed):
        super().__init__(name)          # let the parent set up its part
        self.breed = breed
    def speak(self):                    # override
        return "woof"

d = Dog("Rex", "lab")
print(d.name, d.speak())                # Rex woof
\`\`\`

If a child defines \`__init__\` and never calls \`super().__init__()\`, the parent's setup never runs and \`self.name\` will not exist. Python does not call parent constructors for you. Java and C++ do: the base constructor always runs first, either the one you name (\`super(name)\` as the first statement in Java, the initializer list in C++) or the default one.

The five types

- Single: \`Dog(Animal)\`.
- Multilevel: a chain, \`Puppy(Dog)\` where \`Dog(Animal)\`.
- Hierarchical: several children of one parent, \`Dog(Animal)\` and \`Cat(Animal)\`.
- Multiple: one child with several parents, \`Duck(Flyer, Swimmer)\`. Python and C++ allow it. Java allows it only through interfaces.
- Hybrid: a mix of the above, usually multiple plus multilevel. This is where the diamond shows up.

The diamond problem

\`B\` and \`C\` both inherit from \`A\`, and \`D\` inherits from both \`B\` and \`C\`. If \`B\` and \`C\` both override \`hello()\`, which one does \`D\` get? And does a \`D\` hold one copy of \`A\`'s data or two?

\`\`\`text
    A
   / \\
  B   C
   \\ /
    D
\`\`\`

How each language answers:
- Python: there is one \`A\`, and one well defined lookup order called the MRO (method resolution order), computed with C3 linearization.
- C++: by default a \`D\` really contains two \`A\` subobjects, and using an \`A\` member through a \`D\` is ambiguous and will not compile. Writing \`class B : virtual public A\` and \`class C : virtual public A\` makes them share one \`A\`. With virtual inheritance, the most derived class (\`D\`) is the one that constructs \`A\`.
- Java: no multiple inheritance of classes, so no diamond of state. A class can implement many interfaces. If two interfaces provide the same default method, the class must override it, and can pick one with \`B.super.hello()\`.

Python's MRO

The MRO is the order Python searches for an attribute. See it with \`D.__mro__\` or \`D.mro()\`.

\`\`\`python
class A:
    def hello(self): return "A"
class B(A):
    def hello(self): return "B"
class C(A):
    def hello(self): return "C"
class D(B, C):
    pass

print([k.__name__ for k in D.__mro__])   # ['D', 'B', 'C', 'A', 'object']
print(D().hello())                       # B
\`\`\`

C3 guarantees three things. A class comes before its parents. Parents keep the left to right order you wrote in the class statement. And every parent's own MRO order is respected. When those rules cannot all hold, Python refuses to create the class:

\`\`\`python
class X: pass
class Y(X): pass
try:
    class Z(X, Y): pass      # asks for X before Y, but Y must come before its parent X
except TypeError as e:
    print("TypeError:", e)
# TypeError: Cannot create a consistent method resolution order (MRO) for bases X, Y
\`\`\`

What super() really does

\`super()\` does not mean "my parent". It means "the next class after me in the MRO of the object's actual type". In a diamond that matters: inside \`B\`, \`super()\` can point to \`C\`, a class \`B\` has never heard of.

\`\`\`python
class A:
    def __init__(self):
        print("A")
class B(A):
    def __init__(self):
        print("B")
        super().__init__()
class C(A):
    def __init__(self):
        print("C")
        super().__init__()
class D(B, C):
    def __init__(self):
        print("D")
        super().__init__()

D()        # prints D, B, C, A, each exactly once
\`\`\`

This is cooperative multiple inheritance. It only works if every class in the chain calls \`super()\`. If \`B\` called \`A.__init__(self)\` directly, \`C.__init__\` would be skipped. When the signatures differ, each class takes the keyword arguments it needs and passes the rest along:

\`\`\`python
class Base:
    def __init__(self, **kwargs):
        super().__init__(**kwargs)   # object.__init__ takes nothing, so kwargs must be empty by now

class Named(Base):
    def __init__(self, name, **kwargs):
        self.name = name
        super().__init__(**kwargs)

class Aged(Base):
    def __init__(self, age, **kwargs):
        self.age = age
        super().__init__(**kwargs)

class Person(Named, Aged):
    pass

p = Person(name="Ana", age=30)
print(p.name, p.age)     # Ana 30
\`\`\`

Mixins

The common, safe use of multiple inheritance in Python is a mixin: a small class that adds one capability, holds no state of its own, and is not meant to be used alone. For example a \`JsonMixin\` with a \`to_json()\` method that dumps \`self.__dict__\`. The standard library has \`socketserver.ThreadingMixIn\`, and Django's class based views are built from mixins. Put mixins to the left of the main base class so their methods win.`,
    },
    {
      id: "oop-polymorphism",
      title: "Polymorphism: overloading, overriding, dispatch",
      minutes: 11,
      body: `Polymorphism means one interface, many forms. Code written against \`Shape.area()\` works for a circle, a square, or a shape someone adds next year. There are two kinds, and interviewers expect you to name both.

Compile time (static) polymorphism

The compiler picks which function to call before the program runs, from the types it sees.
- Method overloading: same name, different parameter lists. Java and C++ support it. The return type alone cannot tell overloads apart, because a caller can ignore the result.
- Operator overloading: \`a + b\` calls a function you wrote. C++ and Python support it. Java does not (string \`+\` is built in).
- Templates in C++ and generics in Java.

\`\`\`java
class MathUtil {
    int add(int a, int b) { return a + b; }
    double add(double a, double b) { return a + b; }
    int add(int a, int b, int c) { return a + b + c; }
}
\`\`\`

Python has no overloading. A second \`def add\` in the same class simply replaces the first, because a class body is just assigning names in a dict. You get the same effect other ways:

\`\`\`python
class MathUtil:
    def add(self, a, b, c=0):          # default argument
        return a + b + c

    def total(self, *nums):            # any number of arguments
        return sum(nums)

m = MathUtil()
print(m.add(1, 2), m.add(1, 2, 3), m.total(1, 2, 3, 4))   # 3 6 10
\`\`\`

For "different behavior per argument type", the standard library has \`functools.singledispatch\` (and \`singledispatchmethod\` for methods). It picks an implementation from the type of the first argument at run time, following the class hierarchy.

\`\`\`python
from functools import singledispatch

@singledispatch
def describe(x):
    return "something"

@describe.register
def _(x: int):
    return "an int"

@describe.register
def _(x: list):
    return f"a list of {len(x)}"

print(describe(3), describe([1, 2]), describe(2.5))   # an int a list of 2 something
\`\`\`

\`typing.overload\` also exists, but it only describes signatures to type checkers. It does not dispatch anything at run time.

Run time (dynamic) polymorphism

A subclass overrides a method, and the call is resolved by the real type of the object at run time, even when the code only knows the base type. This is dynamic dispatch.

\`\`\`python
class Shape:
    def area(self):
        raise NotImplementedError

class Circle(Shape):
    def __init__(self, r): self.r = r
    def area(self): return 3.14159 * self.r ** 2

class Square(Shape):
    def __init__(self, s): self.s = s
    def area(self): return self.s ** 2

for shape in [Circle(1), Square(2)]:
    print(round(shape.area(), 2))       # 3.14 then 4
\`\`\`

Python and Java dispatch dynamically by default. In Java every method that is not static, private or final is virtual. In C++ a call is dynamic only if the method is marked \`virtual\` and you call it through a pointer or reference. Without \`virtual\`, the static type of the pointer decides.

\`\`\`cpp
struct Base {
    void hi() { std::cout << "Base hi\\n"; }             // not virtual
    virtual void bye() { std::cout << "Base bye\\n"; }
    virtual ~Base() = default;
};
struct Derived : Base {
    void hi() { std::cout << "Derived hi\\n"; }          // hides, does not override
    void bye() override { std::cout << "Derived bye\\n"; }
};

Base* p = new Derived();
p->hi();    // Base hi      (static type decides)
p->bye();   // Derived bye  (dynamic type decides)
\`\`\`

How C++ does it: vtables

Each class with virtual functions gets one vtable, a table of function pointers built by the compiler. Each object of such a class carries a hidden pointer, the vptr, to its class's vtable. A virtual call becomes: follow the vptr, index into the table, call. The costs are one extra pointer per object, one indirection per call, and usually no inlining. The \`override\` keyword (C++11) asks the compiler to confirm you really are overriding something, which catches typos and signature mismatches.

Can you override static or private methods?

- Static methods in Java: no. A static method with the same signature in a subclass hides the parent's. Which one runs depends on the reference type, not the object. This is called method hiding.
- Private methods in Java and C++: the subclass cannot see them, so a same named method in the child is a new, unrelated method. One C++ curiosity: a private virtual function can still be overridden, because access and dispatch are separate rules. That is the basis of the non virtual interface idiom.
- \`final\` methods in Java and \`final\` virtual functions in C++11 cannot be overridden by design.
- In Python everything is attribute lookup, so a subclass can redefine anything, static methods included. Double underscore names get mangled, so a child's \`__helper\` does not replace the parent's \`__helper\`.

Overriding rules worth knowing in Java: the signature must match, the return type can be a subtype (covariant return), the access cannot get more restrictive, and checked exceptions cannot get broader. Use \`@Override\` so the compiler checks you.

Duck typing

Python does not care what class an object is, only whether it has the method you call. "If it walks like a duck and quacks like a duck, it is a duck." Any object with a \`read()\` method can be passed where a file is expected. That is polymorphism with no shared base class at all. To let a type checker verify it, \`typing.Protocol\` lists the required methods, and any class that has them matches without inheriting (structural typing).

\`\`\`python
from typing import Protocol

class Speaker(Protocol):
    def speak(self) -> str: ...

class Robot:                      # never mentions Speaker
    def speak(self) -> str:
        return "beep"

def greet(s: Speaker) -> str:
    return s.speak()

print(greet(Robot()))             # beep
\`\`\``,
    },
    {
      id: "oop-abstraction",
      title: "Abstraction: abstract classes and interfaces",
      minutes: 9,
      body: `Abstraction means showing what an object does and hiding how. You drive a car through a wheel and pedals without knowing how fuel injection works. In code, callers depend on a small, stable set of methods, and the details behind them can change freely.

The two main tools are abstract classes and interfaces.

Abstract classes in Python

An abstract class cannot be instantiated. It defines a contract that subclasses must complete, and it can also share real code and state. In Python you inherit from \`abc.ABC\` and mark methods with \`@abstractmethod\`. A subclass that leaves any abstract method unimplemented is still abstract, and creating it raises \`TypeError\`. The error comes when you try to make an instance, not when the class is defined.

\`\`\`python
from abc import ABC, abstractmethod

class PaymentMethod(ABC):
    def __init__(self, owner):          # abstract classes can have constructors and state
        self.owner = owner

    @abstractmethod
    def charge(self, amount): ...

    def receipt(self, amount):          # concrete, shared by every subclass
        return f"{self.owner} paid {amount} via {type(self).__name__}"

class Card(PaymentMethod):
    def charge(self, amount):
        return self.receipt(amount)

try:
    PaymentMethod("x")
except TypeError as e:
    print("TypeError")                  # Can't instantiate abstract class PaymentMethod ...
print(Card("Ana").charge(20))           # Ana paid 20 via Card
\`\`\`

An abstract method can still have a body, and a subclass can call it with \`super().charge(amount)\`. You can stack \`@property\` on top of \`@abstractmethod\` to require a property. Without inheriting from \`ABC\` (or using \`ABCMeta\` as the metaclass), \`@abstractmethod\` does nothing at all.

Pure virtual functions in C++

C++ has no abstract keyword. A class becomes abstract when it has at least one pure virtual function, written with \`= 0\`. You cannot create objects of it, only pointers and references to it. A derived class that does not override every pure virtual function is abstract too.

\`\`\`cpp
class Shape {
public:
    virtual double area() const = 0;   // pure virtual
    virtual ~Shape() = default;        // a polymorphic base always gets a virtual destructor
};
class Circle : public Shape {
    double r;
public:
    explicit Circle(double r) : r(r) {}
    double area() const override { return 3.14159 * r * r; }
};
\`\`\`

A pure virtual function can still have a definition, written outside the class, and derived classes can call it explicitly as \`Shape::area()\`. A pure virtual destructor must have a definition, since every derived destructor calls it.

Interfaces

An interface is a pure contract: a list of methods with no instance state. A class can implement many interfaces.
- Java has an \`interface\` keyword. Fields are implicitly \`public static final\` constants. Since Java 8, interfaces can have \`default\` and \`static\` methods with bodies, and since Java 9, private methods. They still cannot have instance fields or constructors.
- C++ has no keyword. An interface is a class with only pure virtual functions and a virtual destructor.
- Python has no keyword either. Use an ABC with only abstract methods (nominal: you must inherit it) or a \`typing.Protocol\` (structural: having the methods is enough).

Abstract class vs interface

\`\`\`text
                     abstract class               interface (Java)
instance state       yes                          no, constants only
constructors         yes                          no
method bodies        yes                          default and static only
how many per class   one (single inheritance)     many
member access        any                          public (plus private helpers)
relationship         is-a, shared core            can-do, a capability
\`\`\`

Rule of thumb: use an abstract class when subclasses share real code and state and form one family (\`Animal\`, \`PaymentMethod\`). Use an interface when unrelated classes need the same capability (\`Comparable\`, \`Runnable\`, \`AutoCloseable\`). In Java, prefer interfaces for types, because a class can implement many but extend only one. A common combination is an interface for the type plus an abstract class that implements the boring parts (like \`List\` and \`AbstractList\`).

Abstraction vs encapsulation, once more

Abstraction is the outside view: which operations exist. Encapsulation is the inside view: keeping the data private so those operations are the only way in. An interface is pure abstraction. A class with private fields and public methods is encapsulation, and usually abstraction too.`,
    },
    {
      id: "oop-composition",
      title: "Composition vs inheritance",
      minutes: 9,
      body: `Two relationships
- Is-a: inheritance. A \`Car\` is a \`Vehicle\`.
- Has-a: composition. A \`Car\` has an \`Engine\`.

Say both sentences out loud before you write \`class X(Y)\`. A \`Stack\` is not a list. It has a list.

Association, aggregation, composition

All three mean "objects that know about each other", from loosest to tightest. Interviewers ask for the difference and an example of each.
- Association: one object uses or knows another, and both live independently. A \`Doctor\` treats a \`Patient\`. Often just a method argument or a stored reference.
- Aggregation: a whole has parts, but the parts exist on their own and may be shared. A \`Department\` has \`Professor\`s. Close the department and the professors still exist. In UML it is a hollow diamond.
- Composition: a whole owns its parts, and the parts die with it. A \`House\` has \`Room\`s. Demolish the house and the rooms are gone too. In UML it is a filled diamond.

In code, the tell is usually who creates the part and who else holds it:

\`\`\`python
class Room:
    def __init__(self, name): self.name = name

class House:                          # composition: House creates and owns its rooms
    def __init__(self, room_names):
        self.rooms = [Room(n) for n in room_names]

class Professor:
    def __init__(self, name): self.name = name

class Department:                     # aggregation: professors come from outside and outlive it
    def __init__(self, name, professors):
        self.name = name
        self.professors = list(professors)

class Doctor:                         # association: uses a patient for one call
    def treat(self, patient):
        return f"treating {patient.name}"
\`\`\`

In C++ the difference shows in memory and ownership. Composition is a member object (\`Engine engine;\`) or a \`std::unique_ptr\`. Aggregation is often a raw pointer or reference to something owned elsewhere. Shared ownership is \`std::shared_ptr\`.

Why favor composition over inheritance

The Gang of Four book says "favor object composition over class inheritance", and you will be asked why.
- Inheritance couples the child to the parent's internals. Change the parent and children break in ways nobody tested. This is the fragile base class problem.
- Inheritance is fixed when you write the class. Composition lets you swap behavior at run time by handing in a different part.
- Inheritance leaks the whole parent interface. A child gets every public method, even ones that make no sense for it.
- Combining features through inheritance explodes. Loggers by destination (file, network) times format (JSON, text) need a subclass per pair. With composition you combine one destination object with one formatter object.
- Composed parts are easy to replace with fakes in tests.

A real example of inheritance gone wrong:

\`\`\`python
class Stack(list):                 # "a stack is a list"? Not really.
    def push(self, x): self.append(x)

s = Stack()
s.push(1)
s.push(2)
s.insert(0, 99)                    # allowed, and it breaks the stack rule
print(s)                           # [99, 1, 2]

class Stack2:                      # has a list, exposes only stack operations
    def __init__(self): self._items = []
    def push(self, x): self._items.append(x)
    def pop(self): return self._items.pop()
    def __len__(self): return len(self._items)
\`\`\`

The famous Java version is \`java.util.Stack extends Vector\`, which exposes \`get(i)\` and \`insertElementAt\`. Its own docs now point you to \`Deque\` instead.

The logger, built with composition:

\`\`\`python
class ConsoleSink:
    def write(self, line): print(line)

class JsonFormatter:
    def format(self, msg): return '{"msg": "' + msg + '"}'

class TextFormatter:
    def format(self, msg): return f"[log] {msg}"

class Logger:
    def __init__(self, sink, formatter):
        self.sink = sink
        self.formatter = formatter
    def log(self, msg):
        self.sink.write(self.formatter.format(msg))

Logger(ConsoleSink(), JsonFormatter()).log("started")   # {"msg": "started"}
Logger(ConsoleSink(), TextFormatter()).log("started")   # [log] started
\`\`\`

When inheritance is the right call
- A real is-a relationship where the child can stand in for the parent everywhere (Liskov, lesson 9).
- A framework built around subclassing, like \`unittest.TestCase\` or Django views.
- A fixed skeleton with small hooks (template method, lesson 13).
- Exception hierarchies: \`class InsufficientFunds(ValueError)\`.

A strong interview answer is not "never inherit". It is "inherit for true subtypes, compose for reuse and for behavior that varies".`,
    },
    {
      id: "oop-dunder",
      title: "Dunder methods that interviews ask about",
      minutes: 12,
      body: `Dunder (double underscore) methods let your class plug into Python's syntax and built ins: \`print\`, \`==\`, \`len\`, \`for\`, \`with\`, \`sorted\`, \`in\` and more. You rarely call them yourself. Python calls them for you.

__repr__ vs __str__

- \`__repr__\` is for developers: unambiguous, ideally valid code that rebuilds the object. The REPL, debuggers, logs and containers use it.
- \`__str__\` is for users: readable. \`print()\`, \`str()\` and f-strings use it.
- If you define only one, define \`__repr__\`. When \`__str__\` is missing, Python falls back to \`__repr__\`. The reverse does not happen.

\`\`\`python
class Money:
    def __init__(self, amount, cur):
        self.amount, self.cur = amount, cur
    def __repr__(self):
        return f"Money({self.amount!r}, {self.cur!r})"
    def __str__(self):
        return f"{self.amount:.2f} {self.cur}"

m = Money(5, "USD")
print(m)        # 5.00 USD
print([m])      # [Money(5, 'USD')]   containers show the repr of their items
\`\`\`

__eq__ and __hash__: the contract

By default \`==\` compares identity, and the hash comes from the object's id, so two separately built \`Point(1, 2)\` objects are not equal. Once you define \`__eq__\`, the rule to keep is:

If \`a == b\`, then \`hash(a) == hash(b)\`. Equal hashes do not have to mean equal objects (collisions are fine).

Python protects you here. Defining \`__eq__\` without \`__hash__\` sets \`__hash__\` to None, so the object becomes unhashable, and putting it in a set or using it as a dict key raises \`TypeError: unhashable type\`. To be hashable, define \`__hash__\` from the same fields \`__eq__\` compares, and make sure those fields never change. If a key's hash changes while it sits in a set, the set looks in the wrong bucket and the object is effectively lost.

\`\`\`python
class Point:
    def __init__(self, x, y):
        self._x, self._y = x, y
    def __eq__(self, other):
        if not isinstance(other, Point):
            return NotImplemented        # let Python try the other side
        return (self._x, self._y) == (other._x, other._y)
    def __hash__(self):
        return hash((self._x, self._y))

print(len({Point(1, 2), Point(1, 2)}))   # 1
print(Point(1, 2) == "nope")             # False
\`\`\`

Return \`NotImplemented\` (not \`False\`, and do not raise) for a type you do not handle. Python then tries the reflected operation on the other object, and if both decline, \`==\` falls back to identity. Java has the same contract: override \`equals\` and you must override \`hashCode\`, or \`HashMap\` and \`HashSet\` misbehave.

Ordering: __lt__ and total_ordering

\`sorted\`, \`min\`, \`max\` and \`heapq\` only need \`__lt__\`. If you want all six comparisons, define \`__eq__\` and one of \`__lt__\`, \`__le__\`, \`__gt__\`, \`__ge__\`, then decorate the class with \`functools.total_ordering\` to fill in the rest. Or use \`@dataclass(order=True)\`, which compares the fields as a tuple in order.

\`\`\`python
from functools import total_ordering

@total_ordering
class Version:
    def __init__(self, major, minor):
        self.key = (major, minor)
    def __eq__(self, other): return self.key == other.key
    def __lt__(self, other): return self.key < other.key

print(Version(1, 2) >= Version(1, 0))             # True
print(max(Version(2, 0), Version(1, 9)).key)      # (2, 0)
\`\`\`

Containers: __len__, __getitem__, __contains__, __bool__

- \`__len__\` powers \`len(x)\` and must return a non negative int.
- \`__bool__\` decides truthiness. If it is missing, Python uses \`__len__\` (zero means False). If both are missing, every object is truthy.
- \`__getitem__\` powers \`x[i]\` and slicing. A class whose \`__getitem__\` accepts 0, 1, 2 and so on is even iterable, through an old fallback.
- \`__contains__\` powers \`in\`. Without it, \`in\` falls back to iterating.

Iteration: __iter__ and __next__

An iterable has \`__iter__\`, which returns an iterator. An iterator has \`__next__\`, which returns the next item or raises \`StopIteration\`, and its own \`__iter__\` returns itself. Lists are iterables, not iterators. That is why you can loop over a list twice, while an iterator is used up after one pass. The cleanest way to make a class iterable is to write \`__iter__\` as a generator, so every loop gets a fresh iterator:

\`\`\`python
class Countdown:
    def __init__(self, start):
        self.start = start
    def __iter__(self):              # a generator: each call returns a new iterator
        n = self.start
        while n > 0:
            yield n
            n -= 1

c = Countdown(3)
print(list(c), list(c))             # [3, 2, 1] [3, 2, 1]
\`\`\`

Context managers: __enter__ and __exit__

\`with obj as x:\` calls \`obj.__enter__()\` and binds its return value to \`x\`. When the block ends, normally or through an exception, Python calls \`obj.__exit__(exc_type, exc, tb)\`. If \`__exit__\` returns a truthy value, the exception is swallowed, so normally return None or False and let errors propagate. This is how files, locks and database transactions guarantee cleanup. It is Python's version of C++ RAII, where destructors run at the end of a scope. \`contextlib.contextmanager\` lets you write one as a generator.

\`\`\`python
import time

class Timer:
    def __enter__(self):
        self.t0 = time.perf_counter()
        return self
    def __exit__(self, exc_type, exc, tb):
        self.elapsed = time.perf_counter() - self.t0
        return False                    # do not hide exceptions

with Timer() as t:
    sum(range(100_000))
print(t.elapsed > 0)                    # True
\`\`\`

__call__

Defining \`__call__\` makes instances callable like functions. It is handy for objects that keep configuration or state between calls, like a rate limiter or a model holding its weights. \`callable(obj)\` tells you whether something can be called.

\`\`\`python
class Multiplier:
    def __init__(self, k): self.k = k
    def __call__(self, x): return x * self.k

triple = Multiplier(3)
print(triple(7), callable(triple))     # 21 True
\`\`\`

Arithmetic, briefly

\`__add__\` handles \`a + b\`. If it returns \`NotImplemented\`, Python tries \`b.__radd__(a)\`. That is how \`sum()\` can work on your objects: it starts from 0, so you need \`__radd__\` to handle \`0 + obj\`. \`__iadd__\` handles \`+=\` and may change the object in place, which is why \`+=\` on a list mutates it while \`+\` builds a new list.`,
    },
    {
      id: "oop-methods",
      title: "Instance, class and static methods, dataclasses, slots",
      minutes: 9,
      body: `Three kinds of methods

- Instance method: the default. Receives the object as \`self\`. Reads and changes that object's state.
- Class method: decorated with \`@classmethod\`. Receives the class as \`cls\`. Can read class state and create instances. It inherits correctly: called on a subclass, \`cls\` is the subclass.
- Static method: decorated with \`@staticmethod\`. Receives nothing automatically. A plain function that lives in the class because it belongs there logically.

\`\`\`python
from datetime import date

class Person:
    adult_age = 18

    def __init__(self, name, born):
        self.name, self.born = name, born

    def age(self, today):                          # instance method
        had_birthday = (today.month, today.day) >= (self.born.month, self.born.day)
        return today.year - self.born.year - (0 if had_birthday else 1)

    @classmethod
    def from_string(cls, text):                    # alternative constructor
        name, iso = text.split(",")
        return cls(name.strip(), date.fromisoformat(iso.strip()))

    @staticmethod
    def is_valid_name(name):                       # no self, no cls
        return name.replace(" ", "").isalpha()

p = Person.from_string("Ana Diaz, 2000-05-17")
print(p.age(date(2026, 1, 1)), Person.is_valid_name("Ana Diaz"))   # 25 True
\`\`\`

Alternative constructors are the main reason classmethods exist. Python has one \`__init__\`, so instead of overloading constructors like Java, you add named ones: \`dict.fromkeys\`, \`datetime.fromtimestamp\`, \`int.from_bytes\`. Because they call \`cls(...)\`, a subclass gets back an instance of itself, not of the parent. A static method that hardcoded \`Person(...)\` would get that wrong.

In Java and C++, a static method is the closest match to both. It has no \`this\`, and in Java it cannot be overridden. Nothing in those languages directly matches a classmethod that receives the class object.

Dataclasses

Writing \`__init__\`, \`__repr__\` and \`__eq__\` by hand for plain data holders is boilerplate. \`@dataclass\` generates them from annotated fields.

\`\`\`python
from dataclasses import dataclass, field

@dataclass
class Order:
    id: int
    items: list[str] = field(default_factory=list)   # a bare [] here raises ValueError
    total: float = 0.0

a = Order(1)
a.items.append("pen")
print(a)                         # Order(id=1, items=['pen'], total=0.0)
print(a == Order(1, ["pen"]))    # True
\`\`\`

Options worth knowing:
- \`order=True\` adds \`<\`, \`<=\`, \`>\`, \`>=\`, comparing the fields as a tuple in declaration order.
- \`frozen=True\` makes instances read only (assignment raises \`FrozenInstanceError\`) and, with the default \`eq=True\`, generates \`__hash__\`. Frozen dataclasses can go in sets and serve as dict keys.
- With the default \`eq=True\` and no \`frozen\`, the dataclass sets \`__hash__\` to None, so instances are unhashable. It is the same rule as defining \`__eq__\` by hand.
- \`field(default_factory=list)\` is required for mutable defaults. Dataclasses refuse a bare \`[]\` default precisely to prevent the shared mutable default bug.
- \`__post_init__\` runs after the generated \`__init__\`, for validation or derived fields.
- \`slots=True\` (Python 3.10 and later) generates \`__slots__\` for you.

__slots__

Normally each instance keeps its attributes in its own \`__dict__\`. Declaring \`__slots__ = ("x", "y")\` replaces that dict with fixed slots.
- Less memory per object, which matters with millions of small objects.
- Slightly faster attribute access.
- You cannot add attributes that are not listed, which also catches typos like \`p.nmae = ...\`.

The catches: no \`__dict__\` (so no dynamic attributes), no weak references unless you list \`__weakref__\`, and every class in the hierarchy needs its own \`__slots__\`, otherwise a subclass quietly gets a \`__dict__\` back. Use it for many small objects with a fixed shape, not by default.

\`\`\`python
class Pixel:
    __slots__ = ("x", "y")
    def __init__(self, x, y):
        self.x, self.y = x, y

p = Pixel(1, 2)
try:
    p.color = "red"
except AttributeError:
    print("no new attributes on a slotted class")
\`\`\``,
    },
    {
      id: "oop-solid1",
      title: "SOLID part 1: SRP, OCP, LSP",
      minutes: 10,
      body: `SOLID is five design principles collected by Robert C. Martin. In an interview, be ready to state each in one sentence, show a small example, and name the smell it prevents. This lesson covers the first three.

S: Single Responsibility Principle

A class should have one reason to change. "Reason to change" means one actor or one concern: business rules, storage, presentation. A class that calculates payroll, saves it to the database and renders a PDF changes whenever accounting, the database team or the design team asks for something, and each change risks breaking the other two.

\`\`\`python
# Before: three reasons to change
class Report:
    def __init__(self, rows): self.rows = rows
    def total(self): return sum(r["amount"] for r in self.rows)
    def to_csv(self): ...
    def save(self, path): ...

# After: each class has one job
class Report:
    def __init__(self, rows): self.rows = rows
    def total(self): return sum(r["amount"] for r in self.rows)

class CsvFormatter:
    def format(self, report): ...

class FileStore:
    def save(self, text, path): ...
\`\`\`

Signs a class does too much: a name with "And" or "Manager", many unrelated imports, methods that touch completely different fields, and tests that need a lot of setup just to check one thing.

O: Open/Closed Principle

Software should be open for extension and closed for modification. You add new behavior by adding new code (a new class or function), not by editing code that already works. The classic smell is an if/elif chain on a type code that grows every time a new case shows up.

\`\`\`python
# Before: every new customer type means editing this function
def discount(kind, amount):
    if kind == "regular":
        return 0
    elif kind == "vip":
        return amount * 0.1
    elif kind == "employee":
        return amount * 0.3

# After: a new type is a new class, and nothing existing is edited
class Discount:
    def apply(self, amount): return 0

class VipDiscount(Discount):
    def apply(self, amount): return amount * 0.1

class EmployeeDiscount(Discount):
    def apply(self, amount): return amount * 0.3

def checkout(amount, discount: Discount):
    return amount - discount.apply(amount)

print(checkout(100, VipDiscount()))     # 90.0
\`\`\`

OCP does not mean you never edit code. It means you find the axis that keeps changing (discount types, payment methods, file formats) and put an abstraction exactly there. Strategy, decorator and plugin registries are all ways to do this. Do not add abstractions for changes that never come.

L: Liskov Substitution Principle

If \`S\` is a subtype of \`T\`, you should be able to use an \`S\` anywhere a \`T\` is expected without breaking correctness. It is about behavior, not just matching method signatures. In practice a subclass must not:
- Strengthen preconditions (accept less than the parent accepted).
- Weaken postconditions (promise less than the parent promised).
- Break invariants the parent keeps.
- Throw new kinds of exceptions that callers do not expect.

The square and rectangle example

Math says a square is a rectangle. Code disagrees once rectangles are mutable.

\`\`\`python
class Rectangle:
    def __init__(self, w, h): self.w, self.h = w, h
    def set_width(self, w): self.w = w
    def set_height(self, h): self.h = h
    def area(self): return self.w * self.h

class Square(Rectangle):
    def __init__(self, side): super().__init__(side, side)
    def set_width(self, w): self.w = self.h = w      # must keep the sides equal
    def set_height(self, h): self.w = self.h = h

def resize(r: Rectangle):
    r.set_width(5)
    r.set_height(4)
    assert r.area() == 20, r.area()     # holds for every real Rectangle

resize(Rectangle(1, 1))                 # fine
try:
    resize(Square(1))                   # area is 16
except AssertionError as e:
    print("LSP broken, area", e)        # LSP broken, area 16
\`\`\`

\`resize\` relies on a rule of rectangles: setting the width leaves the height alone. \`Square\` cannot keep that rule, so it is not a valid subtype, even though every signature matches. Fixes: make shapes immutable (then a square really is a rectangle, because nothing can be set), or drop the inheritance and have both implement a common \`Shape\` with \`area()\`.

The other classic: \`Bird\` has \`fly()\`, and \`Penguin(Bird)\` raises in \`fly()\`. Any code that loops over birds calling \`fly()\` now crashes. Fix the hierarchy instead: \`Bird\`, then \`FlyingBird(Bird)\` that adds \`fly()\`. A subclass that overrides a method only to raise \`NotImplementedError\` is almost always an LSP smell.`,
    },
    {
      id: "oop-solid2",
      title: "SOLID part 2: ISP, DIP and dependency injection",
      minutes: 10,
      body: `I: Interface Segregation Principle

Clients should not be forced to depend on methods they do not use. Prefer several small, focused interfaces over one fat one. A fat interface forces every implementer to write stub methods, and forces every client to care when an unrelated method changes.

\`\`\`python
from abc import ABC, abstractmethod

# Fat interface: a basic printer is forced to "implement" scan and fax
class Machine(ABC):
    @abstractmethod
    def print(self, doc): ...
    @abstractmethod
    def scan(self, doc): ...
    @abstractmethod
    def fax(self, doc): ...

# Segregated: one capability each
class Printer(ABC):
    @abstractmethod
    def print(self, doc): ...

class Scanner(ABC):
    @abstractmethod
    def scan(self, doc): ...

class BasicPrinter(Printer):
    def print(self, doc): return f"printing {doc}"

class OfficeMachine(Printer, Scanner):
    def print(self, doc): return f"printing {doc}"
    def scan(self, doc): return f"scanning {doc}"

print(BasicPrinter().print("cv.pdf"))   # printing cv.pdf
\`\`\`

ISP and LSP are related. Fat interfaces are what push people into stub methods that raise, and those break substitution. In Python, small \`typing.Protocol\` classes fit ISP naturally: a function that only reads should ask for "something with \`read()\`", not a whole file object. Java's standard library shows the idea: \`Runnable\`, \`Comparable\` and \`AutoCloseable\` each have a single method.

D: Dependency Inversion Principle

High level modules should not depend on low level modules. Both should depend on abstractions. And abstractions should not depend on details. Details should depend on abstractions.

"High level" is the business logic (place an order). "Low level" is the mechanism (send an email through a particular SMTP library, write to Postgres). Without DIP the order code creates the email client itself, so you cannot change how users are notified, and you cannot test orders without sending real email.

\`\`\`python
# Before: high level code is welded to a concrete class
class SmtpEmailer:
    def send(self, to, body): print(f"SMTP to {to}: {body}")

class OrderService:
    def __init__(self):
        self.notifier = SmtpEmailer()          # hard dependency
    def place(self, user, item):
        self.notifier.send(user, f"ordered {item}")
\`\`\`

\`\`\`python
from abc import ABC, abstractmethod

# After: both sides depend on an abstraction
class Notifier(ABC):
    @abstractmethod
    def send(self, to, body): ...

class SmtpEmailer(Notifier):
    def send(self, to, body): print(f"SMTP to {to}: {body}")

class SmsNotifier(Notifier):
    def send(self, to, body): print(f"SMS to {to}: {body}")

class OrderService:
    def __init__(self, notifier: Notifier):   # injected from outside
        self.notifier = notifier
    def place(self, user, item):
        self.notifier.send(user, f"ordered {item}")

OrderService(SmsNotifier()).place("ana", "book")    # SMS to ana: ordered book
\`\`\`

The "inversion" is about who owns the interface. The high level module defines what it needs (\`Notifier\`), and the low level code conforms to it. The dependency arrow now points from the detail to the abstraction, the opposite of the naive direction.

Dependency injection

DIP is the principle. Dependency injection (DI) is the technique: an object receives its dependencies from outside instead of creating them. Three common forms:
- Constructor injection: pass dependencies to \`__init__\`. The default choice, because the object is complete from the start and its needs are visible in the signature.
- Setter (property) injection: set a dependency after construction. Fine for optional dependencies, but the object can exist half configured.
- Method injection: pass the dependency only to the method that needs it.

The biggest practical win is testing. Inject a fake and check what it recorded, with no network and no patching of globals:

\`\`\`python
class FakeNotifier:
    def __init__(self): self.sent = []
    def send(self, to, body): self.sent.append((to, body))

fake = FakeNotifier()
OrderService(fake).place("ana", "book")
assert fake.sent == [("ana", "ordered book")]
print("test passed")
\`\`\`

Thanks to duck typing, the fake does not even have to inherit from \`Notifier\` to run (a type checker would want it to, or would want \`Notifier\` to be a \`Protocol\`).

Inversion of control (IoC) is the broader idea that a framework calls your code instead of you calling it. DI containers like Spring (Java), Guice, or the one built into .NET create and wire objects for you. In Python most teams pass objects in by hand, and FastAPI's \`Depends\` is a popular lightweight form. You do not need a container to do DI.

SOLID in one breath
- S: one reason to change.
- O: add behavior by adding code, not by editing working code.
- L: a subclass must work anywhere its parent works.
- I: many small interfaces beat one fat one.
- D: depend on abstractions, and inject the concrete pieces.`,
    },
    {
      id: "oop-creational",
      title: "Creational patterns: singleton, factory, builder",
      minutes: 12,
      body: `Design patterns are named, reusable answers to common design problems. The Gang of Four book (1994) grouped them into creational, structural and behavioral. Interviewers rarely want UML. They want to hear when a pattern fits, see a short sketch, and hear the trade offs. Creational patterns are about how objects get made.

Singleton

Ensure a class has only one instance and give one global point of access to it. Typical uses: configuration, a connection pool, a logger.

In Python, the simplest singleton is a module. Modules are imported once and cached in \`sys.modules\`, so an object at module level is already one of a kind. If a class must enforce it:

\`\`\`python
class Config:
    _instance = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
            cls._instance.settings = {}
        return cls._instance

a, b = Config(), Config()
a.settings["debug"] = True
print(a is b, b.settings)        # True {'debug': True}
\`\`\`

One gotcha: \`__init__\` still runs on every \`Config()\` call, even when \`__new__\` hands back the existing object. If \`__init__\` set \`self.settings = {}\`, each call would wipe the state. That is why the example sets state inside \`__new__\`. Other ways to do it: a decorator that caches the instance, a metaclass, or a \`functools.cache\` on a getter function.

Thread safety: two threads can both see \`_instance is None\` and build two objects. In Python, guard creation with a \`threading.Lock\`. In Java the standard answers are an \`enum\` singleton, the initialization on demand holder idiom (a static nested class, which the JVM loads lazily and thread safely), or double checked locking on a \`volatile\` field.

Why singleton is often a smell:
- It is global state in disguise. Any code anywhere can read and change it, so bugs are hard to trace.
- It hides dependencies. A function that calls \`Config()\` inside does not show in its signature that it needs config.
- It makes testing hard. State leaks between tests, and you cannot easily swap in a fake.
- It mixes two jobs: managing its own lifecycle plus its real work.

The usual better answer: create one instance at startup and pass it to whoever needs it (dependency injection). You still have exactly one, but nothing is forced to reach for a global.

Factory method

Define an interface for creating an object, but let subclasses decide which class to make. The base class holds the workflow and calls a creation method that subclasses override.

\`\`\`python
from abc import ABC, abstractmethod

class Notification(ABC):
    @abstractmethod
    def send(self, msg): ...

class Email(Notification):
    def send(self, msg): return f"email: {msg}"

class Push(Notification):
    def send(self, msg): return f"push: {msg}"

class Notifier(ABC):
    @abstractmethod
    def create(self) -> Notification: ...       # the factory method
    def notify(self, msg):                      # shared workflow
        return self.create().send(msg)

class EmailNotifier(Notifier):
    def create(self): return Email()

class PushNotifier(Notifier):
    def create(self): return Push()

print(PushNotifier().notify("hi"))     # push: hi
\`\`\`

In everyday Python, "factory" usually means a simple factory: one function (or classmethod) that picks a class from an argument, often through a registry dict. It is not one of the original GoF patterns, but it is what most interview questions about factories really want.

\`\`\`python
REGISTRY = {"email": Email, "push": Push}

def make_notification(kind):
    try:
        return REGISTRY[kind]()
    except KeyError:
        raise ValueError(f"unknown kind {kind!r}") from None

print(make_notification("email").send("hi"))   # email: hi
\`\`\`

Use a factory when callers should not know the concrete class, when the choice depends on config or input, or when creation is complicated. New types get registered instead of edited into every caller, which is open/closed in action.

Abstract factory

An interface for creating families of related objects without naming their concrete classes. The classic example is a UI theme: a dark factory makes a dark button and a dark checkbox, a light factory makes light ones. Swapping the factory swaps the whole family, and you can never mix a dark button with a light checkbox by accident.

\`\`\`python
class DarkButton:
    def render(self): return "dark button"
class DarkCheckbox:
    def render(self): return "dark checkbox"
class LightButton:
    def render(self): return "light button"
class LightCheckbox:
    def render(self): return "light checkbox"

class DarkFactory:
    def button(self): return DarkButton()
    def checkbox(self): return DarkCheckbox()

class LightFactory:
    def button(self): return LightButton()
    def checkbox(self): return LightCheckbox()

def build_form(factory):
    return [factory.button().render(), factory.checkbox().render()]

print(build_form(DarkFactory()))   # ['dark button', 'dark checkbox']
\`\`\`

Factory method vs abstract factory: a factory method is one method that makes one product, and it relies on inheritance (a subclass overrides it). An abstract factory is an object with several creation methods that make a matching family, and it relies on composition (you pass the factory in).

Builder

Build a complex object step by step, keeping construction separate from the finished object. It solves the telescoping constructor problem, where something like \`Pizza(size, cheese, pepperoni, mushrooms, olives, extra_sauce)\` has so many optional arguments that nobody remembers the order. A builder can also validate everything once in \`build()\` and return an immutable result.

\`\`\`python
class QueryBuilder:
    def __init__(self, table):
        self._table, self._where, self._limit = table, [], None
    def where(self, cond):
        self._where.append(cond)
        return self                     # returning self enables chaining
    def limit(self, n):
        self._limit = n
        return self
    def build(self):
        sql = f"SELECT * FROM {self._table}"
        if self._where:
            sql += " WHERE " + " AND ".join(self._where)
        if self._limit is not None:
            sql += f" LIMIT {self._limit}"
        return sql

print(QueryBuilder("users").where("age > 18").where("active").limit(10).build())
# SELECT * FROM users WHERE age > 18 AND active LIMIT 10
\`\`\`

(Real query code should pass values as parameters instead of pasting strings, to avoid SQL injection. The point here is the shape.)

Builders are everywhere in Java (\`StringBuilder\`, Lombok's \`@Builder\`, \`HttpRequest.newBuilder()\`) because Java has no keyword arguments. In Python, keyword arguments with defaults or a dataclass usually remove the need, so reach for a builder when construction has real steps, an order, or validation across fields.

Prototype, in one line: make new objects by copying a configured one (\`copy.deepcopy(template)\`), useful when building from scratch is expensive.`,
    },
    {
      id: "oop-structural",
      title: "Structural patterns: adapter, decorator, facade, proxy",
      minutes: 11,
      body: `Structural patterns are about how objects are put together. The four below all wrap something, so the interview question is usually "what is the difference". Keep each intent in mind:
- Adapter: changes the interface so something fits.
- Decorator: keeps the interface and adds behavior.
- Proxy: keeps the interface and controls access.
- Facade: offers a new, simpler interface over many classes.

Adapter

Convert the interface of a class into the one clients expect. Your code calls \`pay(cents)\`, and a third party library offers \`make_payment(dollars, currency)\`. You cannot change either side, so you write an adapter between them.

\`\`\`python
class LegacyGateway:                       # third party, cannot change
    def make_payment(self, dollars, currency):
        return f"paid {dollars:.2f} {currency}"

class PaymentAdapter:                      # what our code expects: pay(cents)
    def __init__(self, gateway):
        self.gateway = gateway
    def pay(self, cents):
        return self.gateway.make_payment(cents / 100, "USD")

print(PaymentAdapter(LegacyGateway()).pay(1999))   # paid 19.99 USD
\`\`\`

That is an object adapter (composition). A class adapter inherits from both the target and the adaptee, which C++ allows. Real examples: wrapping an old API during a migration, \`Arrays.asList\` in Java adapting an array to a \`List\`, and one uniform interface over several cloud storage SDKs.

Decorator (the pattern)

Attach extra behavior to an object at run time by wrapping it in another object with the same interface. Wrappers stack, and each one adds a single thing. It replaces a subclass for every combination.

\`\`\`python
class Coffee:
    def cost(self): return 2.0
    def desc(self): return "coffee"

class CoffeeDecorator:
    def __init__(self, inner): self.inner = inner
    def cost(self): return self.inner.cost()
    def desc(self): return self.inner.desc()

class Milk(CoffeeDecorator):
    def cost(self): return self.inner.cost() + 0.5
    def desc(self): return self.inner.desc() + " + milk"

class Sugar(CoffeeDecorator):
    def cost(self): return self.inner.cost() + 0.25
    def desc(self): return self.inner.desc() + " + sugar"

order = Sugar(Milk(Coffee()))
print(order.desc(), order.cost())     # coffee + milk + sugar 2.75
\`\`\`

Java I/O is the famous real example: \`new BufferedReader(new InputStreamReader(new FileInputStream(f)))\`. Every layer is a reader, and each adds buffering or decoding.

Python decorators vs the decorator pattern

Python's \`@decorator\` syntax is a language feature: a function that takes a function (or class) and returns a replacement, applied once when the code is defined. \`@functools.lru_cache\`, \`@login_required\` and \`@retry\` are examples. The idea is shared (wrap something and add behavior without changing it), but:
- The pattern wraps objects, usually at run time and per instance.
- Python decorators wrap functions or classes, once at definition time, so every call is affected.
- The pattern keeps a whole interface with many methods. A function decorator wraps one callable.

You can build the pattern without \`@\`, and \`@\` is also used for things that are not the pattern at all, like \`@property\` or registering a web route.

\`\`\`python
import functools

def log_calls(fn):
    @functools.wraps(fn)              # keeps the original name and docstring
    def wrapper(*args, **kwargs):
        print(f"calling {fn.__name__}")
        return fn(*args, **kwargs)
    return wrapper

@log_calls
def add(a, b): return a + b

print(add(2, 3))      # prints "calling add", then 5
\`\`\`

Facade

Provide one simple interface to a complicated subsystem. A facade does not lock the subsystem away (power users can still reach it). It just gives the common case a front door.

\`\`\`python
class Inventory:
    def reserve(self, item): return True
class Payments:
    def charge(self, user, amount): return "txn-42"
class Shipping:
    def schedule(self, user, item): return "ships tomorrow"

class CheckoutFacade:
    def __init__(self):
        self.inventory, self.payments, self.shipping = Inventory(), Payments(), Shipping()
    def buy(self, user, item, amount):
        if not self.inventory.reserve(item):
            return "out of stock"
        self.payments.charge(user, amount)
        return self.shipping.schedule(user, item)

print(CheckoutFacade().buy("ana", "book", 12))    # ships tomorrow
\`\`\`

\`requests.get(url)\` is a facade over sockets, connection pools, TLS and HTTP parsing.

Proxy

A stand in with the same interface as the real object, which controls access to it. The kinds you can name:
- Virtual proxy: lazy loading. Create the expensive object only on first use.
- Caching proxy: remember results of expensive calls.
- Protection proxy: check permissions before forwarding a call.
- Remote proxy: a local object that forwards calls over the network (RPC and gRPC client stubs).

\`\`\`python
class RealImage:
    def __init__(self, path):
        print(f"loading {path}")          # expensive
        self.path = path
    def show(self): return f"showing {self.path}"

class LazyImage:
    def __init__(self, path):
        self.path, self._real = path, None
    def show(self):
        if self._real is None:
            self._real = RealImage(self.path)
        return self._real.show()

img = LazyImage("cat.png")                 # nothing loaded yet
print(img.show())                          # loading cat.png, then showing cat.png
print(img.show())                          # just showing cat.png
\`\`\`

Proxy vs decorator: the code can look identical. The intent differs. A decorator adds features, and the client usually builds the stack. A proxy controls access to the real object and often manages its lifecycle itself, so the client may not know a proxy exists at all. ORM lazy loading of related rows is a proxy in practice.

Composite, in one line: treat a group like a single object, so a \`Folder\` and a \`File\` both have \`size()\`, and a folder's size is the sum of its children. File systems and UI widget trees use it.`,
    },
    {
      id: "oop-behavioral",
      title: "Behavioral patterns: strategy, observer, command, state, iterator, template method",
      minutes: 12,
      body: `Behavioral patterns are about how objects split work and talk to each other. These six cover nearly every new grad interview. For each, know the intent, a real use, and how it differs from its look alike.

Strategy

Define a family of algorithms, put each behind the same interface, and make them swappable at run time. The context holds a strategy and delegates to it. It replaces if/elif chains over "which algorithm" and is the textbook way to follow open/closed.

\`\`\`python
class Checkout:
    def __init__(self, pricing):
        self.pricing = pricing               # the strategy, swappable
    def total(self, amount):
        return self.pricing(amount)

def regular(amt): return amt
def black_friday(amt): return amt * 0.7
def bulk(amt): return amt - 10 if amt > 100 else amt

cart = Checkout(regular)
print(cart.total(200))          # 200
cart.pricing = black_friday
print(cart.total(200))          # 140.0
cart.pricing = bulk
print(cart.total(200))          # 190
\`\`\`

In Python a strategy is often just a function, since functions are first class objects. \`sorted(key=...)\` is the strategy pattern in one argument. In Java you define an interface, or pass a lambda for a functional interface like \`Comparator\`. Uses: pricing rules, comparators, compression formats, route planning (fastest, shortest, no tolls), retry policies.

Observer

A subject keeps a list of observers and notifies them when its state changes. Observers subscribe and unsubscribe without the subject knowing their concrete types. It is the core of event systems, GUIs, pub/sub and reactive code.

\`\`\`python
class StockTicker:
    def __init__(self):
        self._subs = []
    def subscribe(self, fn):
        self._subs.append(fn)
        return lambda: self._subs.remove(fn)     # an unsubscribe handle
    def publish(self, symbol, price):
        for fn in list(self._subs):              # copy, in case a callback unsubscribes
            fn(symbol, price)

log = []
ticker = StockTicker()
unsubscribe = ticker.subscribe(lambda s, p: log.append(f"{s}={p}"))
ticker.subscribe(lambda s, p: p > 200 and log.append(f"alert {s}"))
ticker.publish("NVDA", 210)
unsubscribe()
ticker.publish("NVDA", 220)
print(log)      # ['NVDA=210', 'alert NVDA', 'alert NVDA']
\`\`\`

Points worth saying out loud. The subject holds references to its observers, so forgotten subscriptions keep objects alive (the lapsed listener problem). Fix it with explicit unsubscribe or \`weakref\`. Notification order is usually not guaranteed. One slow or failing observer can block or break the rest, so real systems often notify through a queue. Pub/sub puts a broker in the middle so publishers and subscribers do not know about each other at all (Kafka, Redis pub/sub).

Command

Turn a request into an object with an \`execute()\` method, and often \`undo()\`. Because the request is now data, you can queue it, log it, retry it, send it to another machine, or undo it. Uses: undo and redo in editors, job queues, transaction logs, macros, GUI buttons bound to actions.

\`\`\`python
class AddText:
    def __init__(self, doc, text):
        self.doc, self.text = doc, text
    def execute(self):
        self.doc.append(self.text)
    def undo(self):
        self.doc.pop()

class Editor:
    def __init__(self):
        self.doc, self.history, self.redo_stack = [], [], []
    def run(self, cmd):
        cmd.execute()
        self.history.append(cmd)
        self.redo_stack.clear()           # a new action makes old redos invalid
    def undo(self):
        if self.history:
            cmd = self.history.pop()
            cmd.undo()
            self.redo_stack.append(cmd)
    def redo(self):
        if self.redo_stack:
            cmd = self.redo_stack.pop()
            cmd.execute()
            self.history.append(cmd)

e = Editor()
e.run(AddText(e.doc, "hello"))
e.run(AddText(e.doc, "world"))
e.undo()
print(e.doc)          # ['hello']
e.redo()
print(e.doc)          # ['hello', 'world']
\`\`\`

State

Let an object change its behavior when its internal state changes, as if it changed class. Each state is a class with the same methods, and the context delegates to its current state object. It replaces big \`if self.state == ...\` blocks repeated across many methods. Classic interview machines: vending machine, traffic light, order lifecycle, elevator, TCP connection.

\`\`\`python
class Draft:
    def next(self, doc): doc.state = Review()
    def name(self): return "draft"

class Review:
    def next(self, doc): doc.state = Published()
    def name(self): return "review"

class Published:
    def next(self, doc): pass                # final state, nothing happens
    def name(self): return "published"

class Document:
    def __init__(self): self.state = Draft()
    def advance(self): self.state.next(self)

d = Document()
seen = [d.state.name()]
for _ in range(3):
    d.advance()
    seen.append(d.state.name())
print(seen)      # ['draft', 'review', 'published', 'published']
\`\`\`

State vs strategy: the structure is the same (a context delegating to a swappable object). The difference is who swaps it. With strategy, the client picks the algorithm and it usually stays put. With state, the state objects trigger the transitions themselves, and states know about each other.

Iterator

Walk through a collection without exposing how it is stored. Python builds this into the language (\`__iter__\` and \`__next__\`, lesson 7), and generators make writing one easy. Java has \`Iterator\` with \`hasNext()\` and \`next()\`, plus \`Iterable\` for the for each loop. Interview angle: a tree can offer several traversals (in order, level order) without callers ever touching nodes.

\`\`\`python
class Tree:
    def __init__(self, val, left=None, right=None):
        self.val, self.left, self.right = val, left, right
    def __iter__(self):                          # in order traversal
        if self.left:
            yield from self.left
        yield self.val
        if self.right:
            yield from self.right

t = Tree(2, Tree(1), Tree(3))
print(list(t))     # [1, 2, 3]
\`\`\`

Template method

The base class defines the skeleton of an algorithm in one method and leaves some steps for subclasses. The order of steps is fixed, and the details vary. Hooks are optional steps with a default.

\`\`\`python
from abc import ABC, abstractmethod

class DataPipeline(ABC):
    def run(self):                    # the template method: fixed order
        data = self.extract()
        data = self.transform(data)
        self.load(data)
        return data

    @abstractmethod
    def extract(self): ...
    def transform(self, data):        # hook with a default
        return data
    @abstractmethod
    def load(self, data): ...

class CsvToList(DataPipeline):
    def extract(self): return ["3", "1", "2"]
    def transform(self, data): return sorted(int(x) for x in data)
    def load(self, data): self.out = data

print(CsvToList().run())     # [1, 2, 3]
\`\`\`

Template method vs strategy: template method uses inheritance and varies parts of an algorithm. Strategy uses composition and swaps the whole algorithm. Strategy is more flexible, while template method is simpler when the skeleton never changes. Real examples: \`unittest.TestCase\` (\`setUp\`, the test, \`tearDown\`), overriding \`threading.Thread.run\`, and Java's \`AbstractList\`.

Chain of responsibility, in one line: pass a request along a chain of handlers until one deals with it. Web framework middleware and logging handlers work this way.`,
    },
    {
      id: "oop-cpp-java",
      title: "C++ and Java OOP questions you will get",
      minutes: 12,
      body: `Even when you code in Python, many OOP rounds (and most quant and systems teams) ask C++ and Java specifics. These come up again and again.

Virtual destructor

If you delete a derived object through a base pointer and the base destructor is not virtual, the behavior is undefined. In practice only the base destructor runs, so the derived part never gets cleaned up and its resources leak.

\`\`\`cpp
struct Base {
    ~Base() { std::cout << "~Base\\n"; }            // NOT virtual: bug
};
struct Derived : Base {
    int* buf = new int[100];
    ~Derived() { delete[] buf; std::cout << "~Derived\\n"; }
};

Base* p = new Derived();
delete p;    // undefined behavior. Typically prints only ~Base, and buf leaks.
\`\`\`

Rule: any class meant to be used polymorphically (it has any virtual function) gets \`virtual ~Base() = default;\`. Then \`delete p\` runs \`~Derived\` and then \`~Base\`. If a class is not meant to be a base at all, mark it \`final\`. Java and Python have garbage collection and no destructors in this sense, so the question does not come up there.

Object slicing

Assigning or passing a derived object by value to a base type copies only the base part. The derived fields are sliced off, and the copy really is a base object, so virtual calls go to the base versions.

\`\`\`cpp
struct Animal {
    virtual std::string speak() const { return "..."; }
    virtual ~Animal() = default;
};
struct Dog : Animal {
    std::string speak() const override { return "woof"; }
};

void byValue(Animal a)      { std::cout << a.speak() << "\\n"; }   // sliced: prints ...
void byRef(const Animal& a) { std::cout << a.speak() << "\\n"; }   // polymorphic: prints woof

Dog d;
byValue(d);
byRef(d);
std::vector<Animal> zoo{d};   // sliced again. Use std::vector<std::unique_ptr<Animal>>
\`\`\`

Fix: pass polymorphic objects by reference or pointer, store them through smart pointers, and consider deleting the base class copy operations so slicing will not compile. Java and Python cannot slice, because variables always hold references to objects, never the objects themselves.

Copy constructor, shallow vs deep copy

A copy constructor builds a new object from an existing one: \`Widget(const Widget& other)\`. If you do not write one, C++ generates a memberwise copy. For a raw pointer member, that copies the address, not the data. That is a shallow copy: two objects share one buffer, and both destructors free it (a double free).

\`\`\`cpp
class Buffer {
    size_t n;
    int* data;
public:
    explicit Buffer(size_t n) : n(n), data(new int[n]{}) {}
    Buffer(const Buffer& o) : n(o.n), data(new int[o.n]) {      // deep copy
        std::copy(o.data, o.data + n, data);
    }
    Buffer& operator=(Buffer o) {                                // copy and swap
        std::swap(n, o.n);
        std::swap(data, o.data);
        return *this;
    }
    ~Buffer() { delete[] data; }
};
\`\`\`

Rule of three: if you need a custom destructor, copy constructor or copy assignment, you almost certainly need all three. Rule of five (C++11) adds the move constructor and move assignment. Rule of zero is better still: hold resources in \`std::vector\`, \`std::string\` or smart pointers so the generated defaults are already correct.

Java has no automatic copy constructor. You write one by hand, or use \`clone()\`, which is shallow by default and widely considered awkward.

Python's copy module:
- Assignment \`b = a\` copies nothing. Both names point to the same object.
- \`copy.copy(a)\` is shallow: a new outer object whose contents are the same objects. \`list(a)\`, \`a[:]\`, \`dict(d)\` and \`d.copy()\` are shallow too.
- \`copy.deepcopy(a)\` copies recursively, and keeps a memo dict so shared and cyclic references are copied only once.
- A class can customize this with \`__copy__\` and \`__deepcopy__(self, memo)\`.

\`\`\`python
import copy

a = {"name": "cfg", "tags": ["x"]}
shallow = copy.copy(a)
deep = copy.deepcopy(a)
a["tags"].append("y")
print(shallow["tags"], deep["tags"])     # ['x', 'y'] ['x']
\`\`\`

Is Python pass by reference?

Neither pass by value nor pass by reference in the C++ sense. Python passes object references by value, usually called call by sharing or pass by object reference. The function gets a new name bound to the same object. Mutating that object is visible to the caller. Rebinding the name inside the function is not.

\`\`\`python
def f(items, n):
    items.append(4)      # mutates the shared list, the caller sees it
    items = [0]          # rebinds the local name only
    n += 1               # ints are immutable, so this rebinds too

nums, count = [1, 2, 3], 10
f(nums, count)
print(nums, count)       # [1, 2, 3, 4] 10
\`\`\`

Java works the same way for objects (it passes the reference by value, which is why you cannot write a swap function) and passes primitives by value. C++ passes by value by default and offers real pass by reference with \`&\`.

final and sealed

- Java \`final\` on a variable: assigned once. On a method: cannot be overridden. On a class: cannot be extended (\`String\` is final, partly so its immutability cannot be broken by a subclass).
- C++11 \`final\`: on a virtual function, no further overrides. On a class, no derived classes.
- Java 17 \`sealed\` classes: \`sealed interface Shape permits Circle, Square\` allows only the listed subtypes, which enables exhaustive pattern matching in a switch. In C#, \`sealed\` on a class means what \`final\` means in Java.
- Python has \`typing.final\`, but only type checkers enforce it.

The this pointer

Inside a C++ member function, \`this\` is a pointer to the object the function was called on (\`this->x\`). In Java it is a reference (\`this.x\`). It is passed implicitly, which is exactly what Python makes explicit with \`self\`. Uses: resolving a clash between a field and a parameter, returning \`*this\` for chaining, passing the current object to another function. Static member functions have no \`this\`.

Static members

A static data member is shared by all instances (one copy per class, like a Python class attribute). A static member function has no \`this\`, so it can only touch static members directly. You call it as \`Counter::count()\` in C++ or \`Counter.count()\` in Java. Java static methods are hidden, not overridden, by a subclass.

friend (C++)

A \`friend\` function or class may access the private and protected members of the class that declares the friendship. Friendship is granted, not taken, and it is neither inherited nor transitive. The common legitimate use is operator overloading, like \`friend std::ostream& operator<<(std::ostream&, const Point&)\`, because the left operand is the stream, not your class. Java has no friend. Package private access is the closest thing.

Construction and destruction order

In C++:
- Construction: base classes first (virtual bases before all others, then direct bases in declaration order), then member objects in the order they are declared in the class (not the order of the initializer list), then the body of the constructor.
- Destruction: exactly reversed. The destructor body, then members in reverse declaration order, then bases.

\`\`\`cpp
struct M { M() { std::cout << "M "; } ~M() { std::cout << "~M "; } };
struct B { B() { std::cout << "B "; } virtual ~B() { std::cout << "~B "; } };
struct D : B { M m; D() { std::cout << "D "; } ~D() { std::cout << "~D "; } };

int main() { { D d; } }     // prints: B M D ~D ~M ~B
\`\`\`

Java also runs the superclass constructor first (an implicit \`super()\` if you write none), then field initializers and instance initializer blocks in source order, then the rest of the constructor body. Python runs only the first \`__init__\` it finds on the MRO, and parents run only if you call \`super().__init__()\`.

Calling a virtual function from a constructor is a classic trick question:
- C++: while the base constructor runs, the object is still a base object, so the call goes to the base version, not the override. Calling a pure virtual function there is undefined behavior.
- Java: the call goes to the subclass override, even though the subclass fields are not initialized yet, so it can see null or zero values.
- Python: it also goes to the subclass override, since \`self\` already is the subclass instance.

\`\`\`python
class Base:
    def __init__(self):
        self.setup()
    def setup(self):
        print("Base.setup")

class Child(Base):
    def __init__(self):
        super().__init__()
        self.ready = True
    def setup(self):
        print("Child.setup, ready yet?", hasattr(self, "ready"))

Child()      # Child.setup, ready yet? False
\`\`\`

Python's \`__del__\` is not a destructor you can rely on. In CPython it runs when the reference count reaches zero, but it may not run at interpreter exit, and objects caught in reference cycles wait for the cycle collector. Use \`with\` and context managers for cleanup instead.`,
    },
  ],
  qa: [
    {
      id: "oop-qa-pillars",
      lesson: "oop-classes",
      level: 1,
      q: "What are the four pillars of OOP?",
      a: "Encapsulation, abstraction, inheritance and polymorphism. Encapsulation bundles data with the methods that use it and hides the internals, like a bank account whose balance only changes through deposit and withdraw. Abstraction exposes what an object does and hides how, like a `Shape` with an `area()` method. Inheritance lets a class reuse and extend another through an is-a relationship, and polymorphism lets one call, like `shape.area()`, do the right thing for each concrete type.",
      follow: { q: "Is Python a purely object oriented language?", a: "Everything in Python is an object, including ints, functions and classes, but the language does not force OOP. You can write procedural or functional code, and it has no enforced access control, only conventions like the underscore prefix." },
    },
    {
      id: "oop-qa-new-init",
      lesson: "oop-classes",
      level: 2,
      q: "What is the difference between __new__ and __init__?",
      a: "`__new__` creates the object. It receives the class, allocates the instance and returns it. `__init__` then initializes that already created object and must return None. If `__new__` returns something that is not an instance of the class, `__init__` is not called at all. In practice you only override `__new__` when subclassing an immutable type like int, str or tuple, or when you need to control creation, like caching or a singleton.",
      follow: { q: "Why can you not set the value of an int subclass in __init__?", a: "Because ints are immutable. By the time `__init__` runs, the object already exists with its value fixed, so the value must be passed to `super().__new__(cls, value)`." },
    },
    {
      id: "oop-qa-class-vs-instance-attr",
      lesson: "oop-classes",
      level: 1,
      q: "What is the difference between a class attribute and an instance attribute?",
      a: "A class attribute is defined in the class body and shared by every instance. It lives in the class's `__dict__`. An instance attribute is usually set on `self` in `__init__` and lives in that one object's `__dict__`. Reading `obj.x` checks the instance first and then the class, but assigning `obj.x = ...` always creates or updates an instance attribute, which shadows the class one for that object only.",
      follow: { q: "What happens with self.count += 1 when count is a class attribute?", a: "It reads the class value, adds one, and writes the result as a new instance attribute. The class attribute never changes, so every new object starts from the class value again. To update the shared value you write `type(self).count += 1`." },
    },
    {
      id: "oop-qa-mutable-class-attr",
      lesson: "oop-classes",
      level: 2,
      q: "Two instances of a class seem to share the same list. Why might that happen?",
      a: "Most likely the list is a class attribute, like `items = []` in the class body, and the code calls `self.items.append(x)`. Appending mutates the one shared list and never creates an instance attribute, so every instance sees the change. The other common cause is a mutable default argument, `def __init__(self, items=[])`, where the default list is built once at function definition. The fix in both cases is to create a fresh list per instance inside `__init__`, using `None` as the default.",
      follow: { q: "Why are default arguments evaluated only once?", a: "A `def` statement is executed once, and its default values are evaluated right then and stored on the function object in `__defaults__`. Every call reuses those same objects." },
    },
    {
      id: "oop-qa-self",
      lesson: "oop-classes",
      level: 1,
      q: "What is self, and why does Python make it explicit?",
      a: "`self` is the instance a method was called on. `obj.method(x)` is really `Class.method(obj, x)`, and Python passes the object as the first argument. It is explicit because of Python's design choice that explicit is better than implicit: it makes instance attributes obvious (`self.x` vs a local `x`) and shows that methods are just functions stored on the class. Java and C++ pass the same thing implicitly as `this`.",
      follow: { q: "Is self a keyword?", a: "No. It is only a convention, and any name works, but every Python programmer and linter expects `self` (and `cls` for class methods)." },
    },
    {
      id: "oop-qa-abs-vs-enc",
      lesson: "oop-encapsulation",
      level: 2,
      q: "What is the difference between abstraction and encapsulation?",
      a: "Abstraction is about design: deciding what an object exposes, so callers think in terms of what it does. Encapsulation is about implementation: hiding the internal data and making sure it only changes through methods that keep it valid. For a `Car`, offering `start()` and `brake()` instead of fuel injector controls is abstraction. Making `fuel_level` private so only `refuel()` and `drive()` can change it is encapsulation. Short version: abstraction hides complexity, encapsulation hides data.",
      follow: { q: "Can you have one without the other?", a: "Yes. An interface is abstraction with no data to encapsulate, and a class with private fields but a confusing, leaky set of public methods is encapsulated but poorly abstracted." },
    },
    {
      id: "oop-qa-python-private",
      lesson: "oop-encapsulation",
      level: 2,
      q: "Does Python have private members?",
      a: "Not in the enforced sense. A single underscore, like `_balance`, is a convention that means internal, and tools respect it. A double underscore, like `__balance`, triggers name mangling: inside class `Account` it becomes `_Account__balance`, so it is harder to reach by accident but still reachable. Python trusts programmers, and the phrase people quote is that we are all consenting adults here.",
      follow: { q: "If it is not real privacy, why does name mangling exist?", a: "To avoid name clashes in inheritance. If a parent and a child both use `self.__cache`, mangling gives them `_Parent__cache` and `_Child__cache`, so the child cannot accidentally overwrite the parent's internal state." },
    },
    {
      id: "oop-qa-property",
      lesson: "oop-encapsulation",
      level: 2,
      q: "Why do Python programmers use @property instead of getters and setters?",
      a: "Because you can start with a plain public attribute and later turn it into a property without changing a single caller, since `obj.x` keeps working. In Java, moving from a public field to a getter breaks every caller, which is why Java writes getters from day one. With a property you can add validation in the setter, make an attribute read only by giving no setter, or compute it on the fly, like `fahrenheit` derived from `celsius`.",
      follow: { q: "When should something not be a property?", a: "When it is slow or has side effects, like a network call or heavy computation. Callers expect attribute access to be cheap, so make it a method and the cost is visible." },
    },
    {
      id: "oop-qa-java-access",
      lesson: "oop-encapsulation",
      level: 1,
      q: "Explain the access modifiers in Java and C++.",
      a: "Java has four: `private` (the class only), package private with no keyword (the same package), `protected` (the same package plus subclasses) and `public` (everyone). C++ has three: `private`, `protected` (the class and its subclasses) and `public`, plus `friend` to grant access to a specific function or class. In C++, members of a `class` default to private and members of a `struct` default to public, which is the only difference between the two keywords.",
      follow: { q: "How does protected differ between Java and C++?", a: "In Java, protected also opens access to every class in the same package, not just subclasses. In C++ it means only the class itself, its friends and its derived classes." },
    },
    {
      id: "oop-qa-inheritance-types",
      lesson: "oop-inheritance",
      level: 1,
      q: "What are the types of inheritance?",
      a: "Single, where a class has one parent. Multilevel, a chain like `Puppy` from `Dog` from `Animal`. Hierarchical, where several classes share one parent, like `Dog` and `Cat` from `Animal`. Multiple, where one class has several parents, like `Duck(Flyer, Swimmer)`. And hybrid, a mix of these, which is how the diamond shape appears. Python and C++ support all of them, while Java supports multiple inheritance only through interfaces.",
      follow: { q: "Why did Java leave out multiple inheritance of classes?", a: "To avoid the diamond problem with state and the ambiguity of which parent's implementation wins. Interfaces give most of the benefit, and since default methods appeared, Java makes you resolve any conflict explicitly by overriding." },
    },
    {
      id: "oop-qa-diamond",
      lesson: "oop-inheritance",
      level: 2,
      q: "Why is multiple inheritance considered tricky? What is the diamond problem?",
      a: "When `B` and `C` both inherit from `A`, and `D` inherits from both, two questions come up. If `B` and `C` both override a method, which one does `D` use? And does `D` hold one copy of `A`'s data or two? Different languages answer differently, and multiple parents also make code harder to reason about, because the behavior you get depends on the order of base classes. Python resolves it with a deterministic MRO, and C++ needs virtual inheritance to share one `A`.",
      follow: { q: "How does C++ handle the diamond?", a: "By default `D` contains two `A` subobjects and any access to an `A` member through `D` is ambiguous. Declaring `B` and `C` with `virtual public A` makes them share one `A`, and then the most derived class, `D`, is responsible for constructing it." },
    },
    {
      id: "oop-qa-super-multiple",
      lesson: "oop-inheritance",
      level: 3,
      q: "What does super() do in multiple inheritance?",
      a: "It does not call the parent. It calls the next class after the current one in the MRO of the actual object's type. So in a diamond `D(B, C)` with MRO D, B, C, A, a `super().__init__()` inside `B` calls `C.__init__`, even though `B` does not inherit from `C`. That is what makes cooperative multiple inheritance work: if every class calls `super()`, each `__init__` in the hierarchy runs exactly once, in MRO order.",
      follow: { q: "What breaks if one class calls its parent directly instead of using super()?", a: "The chain is cut. If `B` calls `A.__init__(self)` directly, `C.__init__` is skipped entirely. That is also why cooperative classes accept `**kwargs` and pass the leftovers on, since they do not know who comes next." },
    },
    {
      id: "oop-qa-mro",
      lesson: "oop-inheritance",
      level: 3,
      q: "How does Python decide the method resolution order?",
      a: "It uses C3 linearization. The MRO lists a class first, then merges the MROs of its parents in a way that keeps three rules: a child comes before its parents, the parents keep the left to right order from the class statement, and each parent's own MRO order is preserved. For `class D(B, C)` where both inherit `A`, that gives D, B, C, A, object. You can print it with `D.__mro__` or `D.mro()`.",
      follow: { q: "When does Python refuse to create a class because of the MRO?", a: "When the rules contradict each other. For example `class Z(X, Y)` where `Y` already inherits from `X` asks for X before Y, but Y must come before its parent X, so Python raises `TypeError: Cannot create a consistent method resolution order`." },
    },
    {
      id: "oop-qa-overload-override",
      lesson: "oop-polymorphism",
      level: 1,
      q: "What is the difference between overloading and overriding?",
      a: "Overloading is several methods with the same name but different parameter lists in the same class, and the compiler picks one at compile time based on the arguments. Overriding is a subclass redefining a method it inherited with the same signature, and the choice happens at run time based on the object's real type. So overloading is compile time polymorphism and overriding is run time polymorphism. For example `add(int, int)` and `add(double, double)` are overloads, while `Dog.speak()` replacing `Animal.speak()` is an override.",
      follow: { q: "Can you overload methods by return type only?", a: "No, in both Java and C++. A caller can ignore the return value, so the compiler would have no way to choose. The parameter list must differ." },
    },
    {
      id: "oop-qa-python-overload",
      lesson: "oop-polymorphism",
      level: 2,
      q: "Does Python support method overloading?",
      a: "Not in the Java sense. If you define `add` twice in a class, the second definition just replaces the first, because the class body is assigning names in a dictionary. You get the same effect with default arguments, `*args` and `**kwargs`, or with `functools.singledispatch` and `singledispatchmethod`, which choose an implementation from the type of the first argument at run time.",
      follow: { q: "What is typing.overload for, then?", a: "It only tells type checkers about multiple valid signatures. At run time the overload stubs are replaced by the one real implementation, so nothing is dispatched." },
    },
    {
      id: "oop-qa-override-static-private",
      lesson: "oop-polymorphism",
      level: 2,
      q: "Can you override a static method or a private method?",
      a: "In Java, no to both. A static method with the same signature in a subclass hides the parent's method instead of overriding it, so the reference type decides which one runs, not the object. A private method is invisible to the subclass, so a method with the same name there is a brand new method. In C++, static member functions cannot be virtual, but a private virtual function can actually be overridden, because access control and dispatch are separate. In Python everything is overridable, though double underscore names get mangled.",
      follow: { q: "What is method hiding?", a: "It is what happens with static methods in Java: `Parent p = new Child(); p.staticMethod()` calls the parent's version, because static calls are resolved from the declared type at compile time." },
    },
    {
      id: "oop-qa-vtable",
      lesson: "oop-polymorphism",
      level: 3,
      q: "How do virtual functions work under the hood in C++?",
      a: "Each class that has virtual functions gets a vtable, a compiler generated table of pointers to its virtual function implementations. Each object of that class holds a hidden vptr pointing to its class's vtable, set by the constructor. A virtual call through a pointer or reference loads the vptr, looks up the slot for that function, and calls through it. That is how a `Base*` pointing at a `Derived` ends up calling `Derived::draw()`.",
      follow: { q: "What does that cost?", a: "One pointer of memory per object, one extra indirection per call, and the compiler usually cannot inline a virtual call. That is why C++ makes `virtual` opt in, unlike Java." },
    },
    {
      id: "oop-qa-duck-typing",
      lesson: "oop-polymorphism",
      level: 1,
      q: "What is duck typing?",
      a: "It means Python cares whether an object has the methods you call, not what class it is. If it walks like a duck and quacks like a duck, treat it as a duck. For example any object with a `read()` method works with code that expects a file, with no shared base class. It is polymorphism without inheritance, and it is why Python code rarely checks `isinstance`.",
      follow: { q: "How do you get type checking with duck typing?", a: "Use `typing.Protocol`. You list the methods you need, and any class that has them matches structurally, without inheriting from the protocol." },
    },
    {
      id: "oop-qa-interface-vs-abstract",
      lesson: "oop-abstraction",
      level: 2,
      q: "What is the difference between an interface and an abstract class?",
      a: "An abstract class can hold instance state, constructors and concrete methods, and a class can extend only one in Java. An interface is a contract with no instance state, and a class can implement many. Use an abstract class for a family of related types that share code, like `Animal`, and an interface for a capability that unrelated classes share, like `Comparable` or `Runnable`. In C++ both are just classes with pure virtual functions, and in Python both are usually ABCs or Protocols.",
      follow: { q: "Java 8 added default methods to interfaces. So what is still different?", a: "Interfaces still cannot have instance fields or constructors, and a class can implement many interfaces but extend only one class. So abstract classes are for shared state and core logic, interfaces for types and capabilities." },
    },
    {
      id: "oop-qa-pure-virtual",
      lesson: "oop-abstraction",
      level: 2,
      q: "What is a pure virtual function?",
      a: "It is a virtual function declared with `= 0`, like `virtual double area() const = 0;`. It means the class provides no implementation that counts, and derived classes must override it. A class with at least one pure virtual function is abstract, so you cannot create objects of it, only pointers and references. A derived class that does not override all of them is abstract too.",
      follow: { q: "Can a pure virtual function have a body?", a: "Yes. You can define it outside the class and derived classes can call it explicitly, like `Shape::area()`. A pure virtual destructor must have a body, because every derived destructor calls it." },
    },
    {
      id: "oop-qa-favor-composition",
      lesson: "oop-composition",
      level: 2,
      q: "Why should you prefer composition over inheritance?",
      a: "Inheritance ties a child tightly to its parent's implementation, so a change in the parent can break children (the fragile base class problem). It also exposes the whole parent interface, even methods that make no sense for the child, and it is fixed at write time. Composition keeps the parts behind their own small interfaces, lets you swap them at run time, and avoids an explosion of subclasses for every combination. For example a `Logger` that has a sink and a formatter covers every pair with no new classes.",
      follow: { q: "So when is inheritance the right choice?", a: "When there is a true is-a relationship where the child can be used anywhere the parent is, like exception hierarchies, or when a framework is designed around subclassing, like `unittest.TestCase`." },
    },
    {
      id: "oop-qa-assoc-agg-comp",
      lesson: "oop-composition",
      level: 2,
      q: "What is the difference between association, aggregation and composition?",
      a: "Association is the loosest: one object uses another and both live independently, like a `Doctor` treating a `Patient`. Aggregation is a has-a where the parts can exist without the whole and may be shared, like a `Department` with `Professor`s. Composition is a has-a with ownership, where the parts are created and destroyed with the whole, like a `House` and its `Room`s. In UML aggregation is a hollow diamond and composition is a filled one.",
      follow: { q: "How does that show up in code?", a: "In composition the whole usually creates its parts internally, and in C++ holds them as members or `unique_ptr`. In aggregation the parts are passed in from outside, often as references, raw pointers or `shared_ptr`." },
    },
    {
      id: "oop-qa-bad-inheritance",
      lesson: "oop-composition",
      level: 3,
      q: "Give an example where inheritance was the wrong choice.",
      a: "`java.util.Stack` extends `Vector`, so a stack exposes `get(i)` and `insertElementAt`, which let callers break last in first out. The same thing happens if you write `class Stack(list)` in Python: callers can `insert(0, x)` or sort it. A stack has a list, it is not a list. The fix is composition: keep a private list and expose only `push`, `pop`, `peek` and `__len__`.",
      follow: { q: "What does Java recommend instead of Stack?", a: "`Deque`, usually `ArrayDeque`, which offers `push` and `pop` and is not synchronized like the old `Vector` based class." },
    },
    {
      id: "oop-qa-str-repr",
      lesson: "oop-dunder",
      level: 1,
      q: "What is the difference between __str__ and __repr__?",
      a: "`__repr__` is the developer view: unambiguous and ideally valid Python that recreates the object, like `Money(5, 'USD')`. `__str__` is the user view: readable, like `5.00 USD`. `print()`, `str()` and f-strings use `__str__`, and the REPL, debuggers and containers use `__repr__`. If you implement only one, implement `__repr__`, because `__str__` falls back to it.",
      follow: { q: "What does print([obj]) show?", a: "The repr of each element. A list's own `__str__` is built from the `repr` of its items, so you see `[Money(5, 'USD')]` even when the class defines `__str__`." },
    },
    {
      id: "oop-qa-eq-hash",
      lesson: "oop-dunder",
      level: 3,
      q: "What happens if you define __eq__ but not __hash__?",
      a: "Python sets `__hash__` to None, so instances become unhashable, and putting one in a set or using it as a dict key raises `TypeError: unhashable type`. Python does that on purpose to protect the contract that equal objects must have equal hashes. If it kept the default id based hash, two equal objects would land in different buckets and a set could hold both. The fix is to define `__hash__` from the same fields `__eq__` compares, usually `hash((self.x, self.y))`.",
      follow: { q: "Why should those fields be immutable?", a: "If a field changes while the object sits in a set or dict, its hash changes, the container looks in the wrong bucket, and the object can no longer be found or removed. That is why frozen dataclasses get a `__hash__` and regular ones do not." },
    },
    {
      id: "oop-qa-context-manager",
      lesson: "oop-dunder",
      level: 2,
      q: "How does a context manager work?",
      a: "`with obj as x:` calls `obj.__enter__()` and binds what it returns to `x`. When the block exits, normally or because of an exception, Python calls `obj.__exit__(exc_type, exc_value, traceback)`, with all three None if there was no exception. That guarantees cleanup like closing a file or releasing a lock, the same job destructors do in C++ RAII. You can also write one as a generator with `contextlib.contextmanager`, where the code before `yield` is setup and the code after is teardown.",
      follow: { q: "What happens if __exit__ returns True?", a: "The exception is suppressed and execution continues after the with block. That is rarely what you want, so most `__exit__` methods return None or False." },
    },
    {
      id: "oop-qa-iter",
      lesson: "oop-dunder",
      level: 2,
      q: "What is the difference between an iterable and an iterator?",
      a: "An iterable is anything you can loop over. It has `__iter__`, which returns an iterator. An iterator is the object that does the walking: it has `__next__`, which returns the next value or raises `StopIteration`, and its `__iter__` returns itself. A list is iterable but not an iterator, so you can loop over it many times. An iterator, like a generator or a file object, is used up after one pass.",
      follow: { q: "How would you make your own class iterable?", a: "The easiest way is to write `__iter__` as a generator function with `yield`. Each `for` loop calls it again and gets a fresh iterator, so the class can be looped over repeatedly." },
    },
    {
      id: "oop-qa-method-kinds",
      lesson: "oop-methods",
      level: 1,
      q: "What is the difference between an instance method, a classmethod and a staticmethod?",
      a: "An instance method receives the object as `self` and works with its state. A classmethod receives the class as `cls`, so it can create instances and read class level data, and it does the right thing for subclasses. A staticmethod receives nothing automatically. It is a plain function grouped inside the class because it belongs there logically, like a validation helper.",
      follow: { q: "Give a real use for a classmethod.", a: "Alternative constructors, like `Date.from_string('2026-01-01')` or `dict.fromkeys`. Because it calls `cls(...)`, calling it on a subclass returns an instance of that subclass." },
    },
    {
      id: "oop-qa-dataclass",
      lesson: "oop-methods",
      level: 2,
      q: "What does @dataclass give you?",
      a: "It generates `__init__`, `__repr__` and `__eq__` from the annotated fields, which removes a lot of boilerplate for classes that mostly hold data. Options add more: `order=True` for comparisons, `frozen=True` for read only instances, and `slots=True` for `__slots__`. You use `field(default_factory=list)` for mutable defaults, and `__post_init__` for validation after the generated `__init__` runs.",
      follow: { q: "Are dataclass instances hashable?", a: "Not by default. With `eq=True` and no `frozen`, the dataclass sets `__hash__` to None. With `frozen=True` it generates a hash from the fields, so instances work in sets and as dict keys." },
    },
    {
      id: "oop-qa-slots",
      lesson: "oop-methods",
      level: 3,
      q: "What is __slots__ and when would you use it?",
      a: "`__slots__` declares a fixed set of attribute names, and Python stores them in compact slots instead of a per instance `__dict__`. That saves a lot of memory when you have millions of small objects, makes attribute access slightly faster, and blocks typos because you cannot add unlisted attributes. I would use it for something like a point or a graph node class created in huge numbers.",
      follow: { q: "What are the downsides?", a: "No dynamic attributes, no weak references unless you add `__weakref__` to the slots, and each subclass must declare its own `__slots__` or it gets a `__dict__` back. It also makes multiple inheritance between slotted classes awkward." },
    },
    {
      id: "oop-qa-solid-all",
      lesson: "oop-solid1",
      level: 2,
      q: "Explain each SOLID principle with an example.",
      a: "Single responsibility: a class has one reason to change, so a `Report` computes totals while separate classes format and save it. Open/closed: add behavior by adding code, like a new `Discount` subclass instead of another `elif`. Liskov substitution: a subclass must work anywhere its parent does, which a mutable `Square` extending `Rectangle` breaks. Interface segregation: small interfaces like `Printer` and `Scanner` instead of one fat `Machine`. Dependency inversion: `OrderService` depends on a `Notifier` abstraction that is injected, not on a concrete `SmtpEmailer`.",
      follow: { q: "Which one do you think matters most day to day?", a: "Single responsibility and dependency inversion, because they keep classes small and testable. The rest mostly follow when classes are focused and depend on abstractions." },
    },
    {
      id: "oop-qa-ocp",
      lesson: "oop-solid1",
      level: 2,
      q: "What is the Open/Closed Principle?",
      a: "Modules should be open for extension and closed for modification: you add new behavior by writing new code, not by editing code that already works and is tested. The classic smell is an if/elif chain on a type that grows with every new case. Replacing it with polymorphism, say a `PaymentMethod` interface with one class per method, means a new payment type is one new class and nothing else changes.",
      follow: { q: "Does that mean you never edit existing code?", a: "No. It means you identify the parts that change often and put an abstraction there. Adding abstractions for changes that never happen just adds complexity." },
    },
    {
      id: "oop-qa-lsp",
      lesson: "oop-solid1",
      level: 3,
      q: "Explain the Liskov Substitution Principle with the square and rectangle example.",
      a: "LSP says a subtype must be usable anywhere its base type is, without breaking correctness. If `Square` extends a mutable `Rectangle`, setting the width of a square must also change its height to stay square. Code that does `r.set_width(5)` then `r.set_height(4)` and expects an area of 20 gets 16 for a square. So `Square` breaks a promise of `Rectangle`, even though every method signature matches. LSP is about behavior, not signatures.",
      follow: { q: "How would you fix the design?", a: "Make shapes immutable, so a square really is a special rectangle, or drop the inheritance and have both implement a common `Shape` interface with `area()`." },
    },
    {
      id: "oop-qa-isp",
      lesson: "oop-solid2",
      level: 2,
      q: "What is the Interface Segregation Principle?",
      a: "No client should be forced to depend on methods it does not use. Instead of one fat `Machine` interface with print, scan and fax, have small `Printer`, `Scanner` and `Fax` interfaces, so a basic printer implements only `Printer` and does not need stub methods that raise. It also means a change to fax support does not ripple into code that only prints.",
      follow: { q: "How do you apply ISP in Python?", a: "Ask for the smallest thing you need. A function that only reads should accept any object with `read()`, described by a small `typing.Protocol`, not a whole file class." },
    },
    {
      id: "oop-qa-dip-di",
      lesson: "oop-solid2",
      level: 3,
      q: "What is the difference between dependency inversion, dependency injection and inversion of control?",
      a: "Dependency inversion is a principle: high level code and low level code should both depend on abstractions, like `OrderService` depending on a `Notifier` interface instead of `SmtpEmailer`. Dependency injection is the technique that makes it practical: the object receives its dependencies from outside, usually through the constructor, instead of creating them. Inversion of control is the broader idea that something else, like a framework or container, calls your code and wires your objects together. Spring is an IoC container that does DI, which supports DIP.",
      follow: { q: "How does this help testing?", a: "Because the dependency is passed in, a test can hand in a fake notifier that just records messages and then assert on what it recorded, with no network and no monkeypatching." },
    },
    {
      id: "oop-qa-singleton",
      lesson: "oop-creational",
      level: 2,
      q: "When would you use a singleton, and why is it often called an anti pattern?",
      a: "A singleton fits when there must be exactly one of something, like a configuration object, a connection pool or a hardware device handle. It gets criticized because it is global state: any code can change it, dependencies become hidden, tests leak state into each other, and you cannot easily substitute a fake. The usual better option is to create one instance at startup and inject it where needed. In Python the idiomatic singleton is just a module level object, since modules are imported once.",
      follow: { q: "How do you make a singleton thread safe in Java?", a: "Use an `enum` with a single value, or the initialization on demand holder idiom, a private static nested class holding the instance, which the JVM initializes lazily and safely. Double checked locking also works, but the field must be `volatile`." },
    },
    {
      id: "oop-qa-factory",
      lesson: "oop-creational",
      level: 2,
      q: "What is the difference between a simple factory, the factory method pattern and an abstract factory?",
      a: "A simple factory is one function that picks a class from an argument, like `make_shape('circle')`, often using a registry dict. The factory method pattern puts a creation method in a base class and lets subclasses override it to decide which class is created, so the base class workflow stays the same. An abstract factory is an object with several creation methods that produce a family of related objects, like a dark theme factory making matching dark buttons and dark checkboxes. Factory method uses inheritance, abstract factory uses composition.",
      follow: { q: "When would you use a factory at all?", a: "When the caller should not know the concrete class, when the choice comes from config or input, or when construction is complex. New types can then be added without editing every caller." },
    },
    {
      id: "oop-qa-builder",
      lesson: "oop-creational",
      level: 2,
      q: "What problem does the builder pattern solve?",
      a: "It handles objects with many optional parts, where a constructor with ten parameters becomes unreadable and error prone (the telescoping constructor problem). A builder sets parts step by step with named, chainable methods, then `build()` validates everything once and returns the finished, often immutable, object. Java's `StringBuilder` and `HttpRequest.newBuilder()` are everyday examples.",
      follow: { q: "Do you need builders in Python?", a: "Less often, because keyword arguments with defaults and dataclasses already solve most of the readability problem. A builder still helps when construction has real steps, ordering rules or validation across several fields." },
    },
    {
      id: "oop-qa-wrappers",
      lesson: "oop-structural",
      level: 3,
      q: "Adapter, decorator, proxy and facade all wrap something. How do they differ?",
      a: "Intent is the difference. An adapter changes an interface so an existing class fits what the client expects, like wrapping a legacy gateway's `make_payment` behind `pay`. A decorator keeps the same interface and adds behavior, and decorators can be stacked, like milk and sugar on coffee or buffering on a Java stream. A proxy keeps the same interface and controls access to the real object, for lazy loading, caching, permissions or remote calls. A facade gives a new, simpler interface over a whole subsystem, like one `checkout()` call over inventory, payments and shipping.",
      follow: { q: "Proxy and decorator code can look identical. How do you tell them apart?", a: "A decorator adds features and the client typically builds the chain itself. A proxy controls access and usually manages the real object's lifecycle, often without the client knowing it is there." },
    },
    {
      id: "oop-qa-py-decorator",
      lesson: "oop-structural",
      level: 2,
      q: "Is a Python decorator the same as the decorator design pattern?",
      a: "They share the idea of wrapping something to add behavior without changing it, but they are not the same. The pattern wraps an object with another object that has the same interface, usually at run time and per instance, and can wrap many methods. A Python `@decorator` is syntax for a function that takes a function or class and returns a replacement, applied once at definition time, like `@lru_cache` or `@retry`. You can implement the pattern without `@`, and many `@` uses, like `@property`, are not the pattern.",
      follow: { q: "Why use functools.wraps in a decorator?", a: "It copies the wrapped function's name, docstring and other metadata onto the wrapper, so debugging, logging and introspection still show the original function." },
    },
    {
      id: "oop-qa-strategy",
      lesson: "oop-behavioral",
      level: 1,
      q: "When would you use the strategy pattern?",
      a: "When there are several interchangeable ways to do one thing and you want to pick one at run time without if/elif chains. For example pricing rules at checkout, sort comparators, compression formats or route planning options. The context holds a strategy and delegates to it, and adding a new strategy means adding one class or function. In Python a strategy is often just a function, like the `key` argument to `sorted`.",
      follow: { q: "What is the difference between strategy and state?", a: "They have the same structure. With strategy, the client chooses the algorithm and it usually stays fixed. With state, the state objects themselves switch the context to the next state as things happen." },
    },
    {
      id: "oop-qa-observer",
      lesson: "oop-behavioral",
      level: 2,
      q: "Explain the observer pattern and a pitfall to watch for.",
      a: "A subject keeps a list of observers and notifies each one when something changes, so observers can react without the subject knowing their concrete types. Examples are GUI event listeners, a price feed notifying trading components, and model updates in MVC. The classic pitfall is the lapsed listener: the subject holds references to observers, so if they never unsubscribe they are never garbage collected. Other concerns are notification order, and a slow or failing observer blocking the rest.",
      follow: { q: "How is pub/sub different from observer?", a: "Observer has the subject call its observers directly. Pub/sub puts a broker or channel in between, like Kafka, so publishers and subscribers do not know about each other and can even run on different machines." },
    },
    {
      id: "oop-qa-command",
      lesson: "oop-behavioral",
      level: 2,
      q: "How would you implement undo and redo?",
      a: "With the command pattern. Each action becomes an object with `execute()` and `undo()`. The editor runs a command and pushes it onto a history stack. Undo pops it, calls `undo()` and pushes it onto a redo stack. Redo pops from the redo stack, executes again and pushes back onto history, and any new command clears the redo stack.",
      follow: { q: "What else is the command pattern good for?", a: "Anything where a request should be treated as data: job queues, retries, logging and replaying operations, macros, and binding GUI buttons or keyboard shortcuts to actions." },
    },
    {
      id: "oop-qa-template-vs-strategy",
      lesson: "oop-behavioral",
      level: 3,
      q: "What is the template method pattern, and how is it different from strategy?",
      a: "Template method puts the skeleton of an algorithm in a base class method that calls steps in a fixed order, and subclasses override some of those steps. For example a `DataPipeline.run()` that calls extract, transform and load, where each subclass supplies its own extract and load. Strategy instead swaps the whole algorithm by composition, handing a different object to the context. Template method is simpler when the skeleton never changes, while strategy is more flexible and can change at run time.",
      follow: { q: "Where have you seen template method in real code?", a: "`unittest.TestCase` calls `setUp`, the test method and `tearDown` in a fixed order, and `threading.Thread.start()` ends up calling the `run()` you override." },
    },
    {
      id: "oop-qa-virtual-dtor",
      lesson: "oop-cpp-java",
      level: 2,
      q: "Why do we need a virtual destructor in C++?",
      a: "If you delete a derived object through a base class pointer and the base destructor is not virtual, the behavior is undefined, and in practice only the base destructor runs. The derived destructor never runs, so whatever the derived class owns, memory, files, locks, leaks. Making the base destructor virtual makes `delete` dispatch to the derived destructor first, then the base one. The rule is: if a class has any virtual function, give it a virtual destructor.",
      follow: { q: "When do you not need one?", a: "When the class is never deleted polymorphically, for example a class that is not meant to be a base, which you can mark `final`, or a base with a protected non virtual destructor so nobody can delete through it." },
    },
    {
      id: "oop-qa-slicing",
      lesson: "oop-cpp-java",
      level: 3,
      q: "What is object slicing?",
      a: "In C++, when you copy a derived object into a base object by value, only the base part is copied and the derived members are cut off. The copy truly is a base object, so virtual calls on it run the base versions. It happens when you pass by value, like `void f(Animal a)` called with a `Dog`, or store derived objects in a `std::vector<Animal>`. Java and Python cannot slice, because their variables hold references, not objects.",
      follow: { q: "How do you avoid it?", a: "Pass polymorphic objects by reference or pointer, store them through smart pointers like `std::vector<std::unique_ptr<Animal>>`, and consider deleting the base class copy operations so accidental slicing fails to compile." },
    },
    {
      id: "oop-qa-deep-shallow",
      lesson: "oop-cpp-java",
      level: 1,
      q: "What is the difference between a deep copy and a shallow copy?",
      a: "A shallow copy makes a new outer object but shares the inner objects with the original, so changing a nested list through one shows up in the other. A deep copy recursively copies everything, so the two are fully independent. In Python, `copy.copy` and slicing are shallow and `copy.deepcopy` is deep. In C++, the default copy constructor copies members one by one, which is shallow for raw pointers, so a class that owns a pointer needs a custom copy constructor to deep copy.",
      follow: { q: "How does deepcopy handle an object that refers to itself?", a: "It keeps a memo dict of objects already copied, keyed by id, so each object is copied once and cycles point to the new copies instead of recursing forever. Classes can hook in with `__deepcopy__(self, memo)`." },
    },
    {
      id: "oop-qa-pass-by-ref",
      lesson: "oop-cpp-java",
      level: 2,
      q: "Is Python pass by value or pass by reference?",
      a: "Neither, strictly. Python passes references to objects by value, which is called call by sharing. The parameter is a new name bound to the same object, so mutating it, like `lst.append(1)`, is visible to the caller, but rebinding it, like `lst = []`, only changes the local name. For immutable objects like ints and strings this looks like pass by value, because every change is a rebind.",
      follow: { q: "Why does x += [1] inside a function change the caller's list but x = x + [1] does not?", a: "For lists, `+=` calls `__iadd__`, which extends the same list in place and then rebinds the local name to that same object. `x + [1]` builds a brand new list and binds only the local name to it." },
    },
    {
      id: "oop-qa-ctor-order",
      lesson: "oop-cpp-java",
      level: 2,
      q: "In what order do constructors and destructors run in an inheritance hierarchy?",
      a: "In C++, construction goes base classes first, then the derived class's member objects in the order they are declared, then the derived constructor body. Destruction is the exact reverse: derived destructor body, members in reverse order, then the base. Java also runs the superclass constructor first, then field initializers, then the rest of the constructor. Python only runs the `__init__` it finds first, and parents run only if you call `super().__init__()`.",
      follow: { q: "What happens if you call a virtual function inside a base class constructor?", a: "In C++ the base version runs, because the derived part does not exist yet. In Java and Python the override runs, even though the subclass has not initialized its fields, which is a common source of bugs." },
    },
    {
      id: "oop-qa-final",
      lesson: "oop-cpp-java",
      level: 1,
      q: "What does final mean in Java, and is there an equivalent in C++ and Python?",
      a: "In Java, a `final` variable can be assigned only once, a `final` method cannot be overridden, and a `final` class cannot be extended, like `String`. C++11 added `final` for virtual functions and classes with the same meaning, and `const` covers the variable case. Python has `typing.final`, but only type checkers enforce it.",
      follow: { q: "What are sealed classes?", a: "Java 17 lets a class or interface list exactly which classes may extend it, with `sealed` and `permits`. That gives you a closed hierarchy, so a switch over the subtypes can be checked for completeness." },
    },
    {
      id: "oop-qa-this-static-friend",
      lesson: "oop-cpp-java",
      level: 1,
      q: "What are the this pointer, static members and friend in C++?",
      a: "`this` is a pointer to the object a member function was called on, passed implicitly, which is what Python makes explicit as `self`. A static data member is shared by every instance of the class, and a static member function has no `this`, so it can only use static members directly. A `friend` function or class is granted access to the private members of the class that names it, commonly used for `operator<<`. Friendship is not inherited and not transitive.",
      follow: { q: "Does friend break encapsulation?", a: "A little, but in a controlled way, since the class itself decides who is a friend. It is often cleaner than adding public getters just so one operator can work." },
    },
  ],
  quiz: [
    {
      id: "oop-mcq-shadow",
      lesson: "oop-classes",
      q: "What does this print?",
      code: `class A:
    x = 1

a, b = A(), A()
a.x = 5
A.x = 10
print(a.x, b.x)`,
      options: [
        "5 10",
        "5 5",
        "10 10",
        "1 10",
      ],
      correct: 0,
      why: "`a.x = 5` creates an instance attribute on `a` that shadows the class attribute. `A.x = 10` changes the class attribute, which `b` still reads because `b` has no instance attribute of its own. The tempting answer 5 5 assumes changing `a.x` changed the class.",
    },
    {
      id: "oop-mcq-shared-list",
      lesson: "oop-classes",
      q: "What does this print?",
      code: `class Bag:
    items = []
    def add(self, x):
        self.items.append(x)

b1, b2 = Bag(), Bag()
b1.add(1)
b2.add(2)
print(b1.items, len(Bag.items))`,
      options: [
        "[1] 1",
        "[1] 2",
        "[1, 2] 2",
        "[2] 2",
      ],
      correct: 2,
      why: "`items` is a class attribute, so both bags append to the same list. `self.items.append` mutates it in place and never creates an instance attribute. Answering [1] 1 assumes each instance has its own list, which only happens if you assign `self.items = []` in `__init__`.",
    },
    {
      id: "oop-mcq-counter",
      lesson: "oop-classes",
      q: "What does this print?",
      code: `class Counter:
    count = 0
    def __init__(self):
        self.count += 1

a, b = Counter(), Counter()
print(a.count, b.count, Counter.count)`,
      options: [
        "1 2 2",
        "2 2 2",
        "1 1 0",
        "1 2 0",
      ],
      correct: 2,
      why: "`self.count += 1` reads the class value 0, adds one, and stores 1 as a new instance attribute on each object. The class attribute stays 0. People expect 1 2 2 because they think `+=` updates the shared counter.",
    },
    {
      id: "oop-mcq-default-arg",
      lesson: "oop-classes",
      q: "What does this print?",
      code: `class Cart:
    def __init__(self, items=[]):
        self.items = items

a = Cart()
b = Cart()
a.items.append("apple")
print(b.items)`,
      options: [
        "[]",
        "['apple']",
        "None",
        "TypeError",
      ],
      correct: 1,
      why: "The default list is created once, when `__init__` is defined, and both carts share it. Appending through `a` is visible through `b`. The expected answer [] would need `items=None` and a new list built inside `__init__`.",
    },
    {
      id: "oop-mcq-new-returns-other",
      lesson: "oop-classes",
      q: "What does this print?",
      code: `class Weird:
    def __new__(cls):
        return 42
    def __init__(self):
        print("init")

print(Weird())`,
      options: [
        "init then 42",
        "init",
        "TypeError",
        "42",
      ],
      correct: 3,
      why: "When `__new__` returns an object that is not an instance of the class, Python skips `__init__`, so nothing extra is printed and the call evaluates to 42. Many people expect init to print because they think `__init__` always runs after `__new__`.",
    },
    {
      id: "oop-mcq-mangle",
      lesson: "oop-encapsulation",
      q: "What does this print?",
      code: `class A:
    def __init__(self):
        self.__secret = 42

a = A()
print(hasattr(a, "__secret"), a._A__secret)`,
      options: [
        "True 42",
        "False 42",
        "False AttributeError",
        "True AttributeError",
      ],
      correct: 1,
      why: "Inside the class, `self.__secret` is name mangled to `_A__secret`, so there is no attribute literally called `__secret`, and `a._A__secret` reads the value. Thinking it raises AttributeError treats double underscores as real privacy, which Python does not have.",
    },
    {
      id: "oop-mcq-mangle-sub",
      lesson: "oop-encapsulation",
      q: "What does this print?",
      code: `class A:
    def __init__(self):
        self.__v = "A"
    def get(self):
        return self.__v

class B(A):
    def __init__(self):
        super().__init__()
        self.__v = "B"

b = B()
print(b.get(), sorted(vars(b)))`,
      options: [
        "B ['_A__v', '_B__v']",
        "B ['__v']",
        "A ['_A__v', '_B__v']",
        "A ['__v']",
      ],
      correct: 2,
      why: "Each class mangles `__v` with its own name, so the object holds both `_A__v` and `_B__v`. The method `get` was written in `A`, so its `self.__v` means `_A__v` and returns A. This is exactly why mangling exists: a subclass cannot accidentally clobber the parent's internal attribute.",
    },
    {
      id: "oop-mcq-java-protected",
      lesson: "oop-encapsulation",
      q: "In Java, who can access a protected member?",
      options: [
        "The class, classes in the same package, and subclasses in any package",
        "Only the class and its subclasses",
        "Only classes in the same package",
        "Only the class itself and inner classes",
      ],
      correct: 0,
      why: "Java's protected is wider than people expect: it includes package access plus subclasses anywhere. Only the class and its subclasses is the C++ meaning of protected, which is the usual trap.",
    },
    {
      id: "oop-mcq-struct-class",
      lesson: "oop-encapsulation",
      q: "In C++, what is the only language difference between struct and class?",
      options: [
        "The default access: struct members and bases are public, class members and bases are private",
        "A struct cannot have methods",
        "A struct cannot use inheritance or virtual functions",
        "A struct is allocated on the stack and a class on the heap",
      ],
      correct: 0,
      why: "In C++ a struct can do everything a class can, including methods, inheritance and virtual functions. The only difference is the default access level for members and base classes. The stack versus heap idea comes from C#, where struct really is a value type.",
    },
    {
      id: "oop-mcq-mro-super-chain",
      lesson: "oop-inheritance",
      q: "What does this print?",
      code: `class A:
    def who(self): return "A"
class B(A):
    def who(self): return "B" + super().who()
class C(A):
    def who(self): return "C" + super().who()
class D(B, C):
    def who(self): return "D" + super().who()

print(D().who())`,
      options: [
        "DBA",
        "DCBA",
        "DBACA",
        "DBCA",
      ],
      correct: 3,
      why: "The MRO of D is D, B, C, A, object. Each `super()` moves to the next class in that order, so B's `super()` goes to C, not straight to A, and A appears once. DBA is the answer you get if you think `super()` always means the parent class.",
    },
    {
      id: "oop-mcq-mro-list",
      lesson: "oop-inheritance",
      q: "What does this print?",
      code: `class X: pass
class Y: pass
class A(X, Y): pass
class B(Y): pass
class C(A, B): pass

print([k.__name__ for k in C.__mro__])`,
      options: [
        "['C', 'A', 'X', 'B', 'Y', 'object']",
        "['C', 'A', 'X', 'Y', 'B', 'object']",
        "['C', 'A', 'B', 'X', 'Y', 'object']",
        "['C', 'B', 'A', 'X', 'Y', 'object']",
      ],
      correct: 0,
      why: "C3 merges the parent MROs (A X Y object) and (B Y object) with the base list (A, B). After C, A and X, the next head Y cannot be taken because it still appears in the tail of B's MRO, so B comes first and Y after it. A plain depth first search would wrongly put Y before B.",
    },
    {
      id: "oop-mcq-direct-call-breaks",
      lesson: "oop-inheritance",
      q: "What does this print?",
      code: `out = []
class A:
    def __init__(self): out.append("A")
class B(A):
    def __init__(self):
        out.append("B")
        A.__init__(self)
class C(A):
    def __init__(self):
        out.append("C")
        super().__init__()
class D(B, C):
    def __init__(self):
        out.append("D")
        super().__init__()

D()
print("".join(out))`,
      options: [
        "DBCA",
        "DBAC",
        "DA",
        "DBA",
      ],
      correct: 3,
      why: "D calls `super().__init__()`, which reaches B. But B calls `A.__init__(self)` directly instead of `super()`, so the cooperative chain is cut and C is never called. With `super()` everywhere it would print DBCA.",
    },
    {
      id: "oop-mcq-no-super-init",
      lesson: "oop-inheritance",
      q: "What does this print?",
      code: `class Animal:
    def __init__(self, name):
        self.name = name

class Dog(Animal):
    def __init__(self, name):
        self.tricks = []

try:
    print(Dog("Rex").name)
except AttributeError:
    print("AttributeError")`,
      options: [
        "AttributeError",
        "Rex",
        "None",
        "TypeError",
      ],
      correct: 0,
      why: "Python does not call the parent constructor automatically. Dog defines its own `__init__` and never calls `super().__init__(name)`, so `self.name` was never set and reading it raises AttributeError. In Java and C++ the base constructor always runs first, which is where the wrong intuition comes from.",
    },
    {
      id: "oop-mcq-cpp-diamond",
      lesson: "oop-inheritance",
      q: "In C++, B and C both inherit from A, and D inherits from B and C. How do you make D contain a single A?",
      options: [
        "Mark the methods of A as virtual",
        "Declare B and C with virtual inheritance from A",
        "Make A an abstract class",
        "Inherit D from A directly as well",
      ],
      correct: 1,
      why: "Virtual inheritance (`class B : virtual public A`) makes B and C share one A subobject, and D then constructs it. Virtual methods are about dynamic dispatch and do nothing about duplicate subobjects, which is the common mix up.",
    },
    {
      id: "oop-mcq-py-overload",
      lesson: "oop-polymorphism",
      q: "What does this print?",
      code: `class M:
    def add(self, a, b):
        return a + b
    def add(self, a, b, c):
        return a + b + c

try:
    print(M().add(1, 2))
except TypeError:
    print("TypeError")`,
      options: [
        "TypeError",
        "3",
        "None",
        "6",
      ],
      correct: 0,
      why: "Python has no method overloading. The second `def add` replaces the first, so `add` now requires three arguments and the call with two raises TypeError. Expecting 3 assumes Java style overload resolution.",
    },
    {
      id: "oop-mcq-dispatch",
      lesson: "oop-polymorphism",
      q: "What does this print?",
      code: `class Base:
    def run(self):
        return self.step()
    def step(self):
        return "base"

class Child(Base):
    def step(self):
        return "child"

print(Base().run(), Child().run())`,
      options: [
        "base base",
        "child child",
        "base child",
        "child base",
      ],
      correct: 2,
      why: "`self.step()` is looked up on the actual object every time. For a Child, that finds Child.step even though `run` was written in Base. This dynamic dispatch is the heart of run time polymorphism and of the template method pattern.",
    },
    {
      id: "oop-mcq-singledispatch",
      lesson: "oop-polymorphism",
      q: "What does this print?",
      code: `from functools import singledispatch

@singledispatch
def show(x):
    return "object"

@show.register
def _(x: int):
    return "int"

print(show(1), show(True), show("a"))`,
      options: [
        "int object object",
        "int int object",
        "int bool object",
        "object object object",
      ],
      correct: 1,
      why: "`singledispatch` picks the implementation from the type of the first argument, following inheritance. `bool` is a subclass of `int`, so `True` uses the int version. The string has no registered type, so it falls back to the base function.",
    },
    {
      id: "oop-mcq-cpp-nonvirtual",
      lesson: "oop-polymorphism",
      q: "In C++, Base has a non virtual method hi() and Derived defines its own hi(). What does `Base* p = new Derived(); p->hi();` call?",
      options: [
        "Base::hi, because without virtual the pointer's static type decides",
        "Derived::hi, because the object is a Derived",
        "It does not compile because hi is ambiguous",
        "It is undefined behavior",
      ],
      correct: 0,
      why: "Without `virtual`, C++ binds the call at compile time using the static type `Base*`. Derived::hi only hides Base::hi. Java and Python developers often pick Derived::hi because in those languages methods dispatch dynamically by default.",
    },
    {
      id: "oop-mcq-vtable",
      lesson: "oop-polymorphism",
      q: "Which describes how C++ implements virtual functions in typical compilers?",
      options: [
        "One vtable per object, created when the object is constructed",
        "The compiler copies every override into each call site",
        "One vtable per class with virtual functions, and a hidden vptr in each object",
        "A hash map from method names to functions, searched at each call",
      ],
      correct: 2,
      why: "The vtable is shared per class, and each object stores only a pointer to its class's table. A virtual call loads the vptr, indexes the slot and calls through it. A per object table would waste memory, and name lookup in a hash map is closer to how dynamic languages work.",
    },
    {
      id: "oop-mcq-abc-missing",
      lesson: "oop-abstraction",
      q: "What does this print?",
      code: `from abc import ABC, abstractmethod

class Shape(ABC):
    @abstractmethod
    def area(self): ...

class Square(Shape):
    def __init__(self, s):
        self.s = s

try:
    Square(2)
    print("ok")
except TypeError:
    print("TypeError")`,
      options: [
        "TypeError",
        "ok",
        "NotImplementedError",
        "AttributeError",
      ],
      correct: 0,
      why: "Square inherits from an ABC but never implements `area`, so it is still abstract, and creating an instance raises TypeError. The error appears at instantiation, not when the class is defined, which is why the class statement itself succeeds.",
    },
    {
      id: "oop-mcq-pure-virtual",
      lesson: "oop-abstraction",
      q: "What makes a C++ class abstract?",
      options: [
        "It is marked with the abstract keyword",
        "All of its methods are virtual",
        "It declares at least one pure virtual function, written with = 0",
        "It has no constructor",
      ],
      correct: 2,
      why: "C++ has no abstract keyword. A single pure virtual function makes the class abstract, and a derived class stays abstract until it overrides every pure virtual function. Having virtual functions alone only enables dynamic dispatch.",
    },
    {
      id: "oop-mcq-abs-vs-iface",
      lesson: "oop-abstraction",
      q: "Which is true of a Java abstract class but not a Java interface?",
      options: [
        "It can contain methods with bodies",
        "A class can implement several of them",
        "It can declare constants",
        "It can have instance fields and constructors",
      ],
      correct: 3,
      why: "Since Java 8 interfaces can have default and static method bodies, and they can always declare constants, so those are not the difference. What interfaces still cannot have is instance state or constructors, and a class can implement many interfaces but extend only one class.",
    },
    {
      id: "oop-mcq-composition-example",
      lesson: "oop-composition",
      q: "Which pair is the best example of composition rather than aggregation?",
      options: [
        "A House and its Rooms",
        "A Department and its Professors",
        "A Playlist and its Songs",
        "A Team and its Players",
      ],
      correct: 0,
      why: "In composition the parts are owned by the whole and do not exist without it, so rooms go when the house goes. Professors, songs and players all exist independently and can belong to other groups, which makes those aggregation.",
    },
    {
      id: "oop-mcq-favor-composition",
      lesson: "oop-composition",
      q: "Which is the strongest reason to favor composition over inheritance?",
      options: [
        "Composition always runs faster than inheritance",
        "Inheritance is not supported in Python",
        "Composition removes the need for interfaces",
        "Parts can be swapped at run time and the class is not tied to a parent's internals",
      ],
      correct: 3,
      why: "Composition gives looser coupling and run time flexibility, and avoids the fragile base class problem. Speed is not the point, and composition usually works best together with interfaces, not instead of them.",
    },
    {
      id: "oop-mcq-stack-list",
      lesson: "oop-composition",
      q: "What does this print?",
      code: `class Stack(list):
    def push(self, x):
        self.append(x)

s = Stack()
s.push(1)
s.push(2)
s.insert(0, 99)
print(s)`,
      options: [
        "[1, 2, 99]",
        "AttributeError",
        "[1, 2]",
        "[99, 1, 2]",
      ],
      correct: 3,
      why: "Because Stack inherits from list, it exposes every list method, including `insert`, which puts 99 at the front and breaks last in first out. This is the classic case where has-a (a private list) is better than is-a.",
    },
    {
      id: "oop-mcq-eq-no-hash",
      lesson: "oop-dunder",
      q: "What does this print?",
      code: `class P:
    def __init__(self, x):
        self.x = x
    def __eq__(self, other):
        return self.x == other.x

try:
    print(len({P(1), P(1)}))
except TypeError:
    print("TypeError")`,
      options: [
        "1",
        "2",
        "0",
        "TypeError",
      ],
      correct: 3,
      why: "Defining `__eq__` without `__hash__` sets `__hash__` to None, so instances are unhashable and building a set raises TypeError. People guess 1 because they expect equal points to collapse into one element.",
    },
    {
      id: "oop-mcq-default-eq",
      lesson: "oop-dunder",
      q: "What does this print?",
      code: `class P:
    def __init__(self, x):
        self.x = x

print(len({P(1), P(1)}), P(1) == P(1))`,
      options: [
        "1 True",
        "1 False",
        "2 False",
        "2 True",
      ],
      correct: 2,
      why: "With neither `__eq__` nor `__hash__` defined, objects compare and hash by identity. Two separate P(1) objects are different, so the set holds both and `==` is False.",
    },
    {
      id: "oop-mcq-eq-hash-set",
      lesson: "oop-dunder",
      q: "What does this print?",
      code: `class P:
    def __init__(self, x):
        self.x = x
    def __eq__(self, other):
        return isinstance(other, P) and self.x == other.x
    def __hash__(self):
        return hash(self.x)

s = {P(1), P(1)}
print(len(s), P(1) in s)`,
      options: [
        "2 True",
        "1 False",
        "1 True",
        "TypeError",
      ],
      correct: 2,
      why: "Both `__eq__` and `__hash__` are defined from the same field, so the two points are equal with equal hashes and the set keeps one. The `in` check works for the same reason.",
    },
    {
      id: "oop-mcq-hash-contract",
      lesson: "oop-dunder",
      q: "Which rule must __eq__ and __hash__ follow?",
      options: [
        "If hash(a) == hash(b) then a == b",
        "If a == b then hash(a) == hash(b)",
        "hash(a) must be unique for every object",
        "__hash__ must return the same value as id(a)",
      ],
      correct: 1,
      why: "Equal objects must have equal hashes, otherwise sets and dicts look in the wrong bucket. The reverse is not required, because collisions between unequal objects are normal and handled by comparing with `__eq__`.",
    },
    {
      id: "oop-mcq-str-repr",
      lesson: "oop-dunder",
      q: "What does this print?",
      code: `class P:
    def __repr__(self):
        return "repr"
    def __str__(self):
        return "str"

print(P(), [P()])`,
      options: [
        "str [str]",
        "str [repr]",
        "repr [repr]",
        "repr [str]",
      ],
      correct: 1,
      why: "`print(obj)` uses `__str__`, but a list builds its text from the `__repr__` of each element. So the same object shows differently on its own and inside a container.",
    },
    {
      id: "oop-mcq-iterator-once",
      lesson: "oop-dunder",
      q: "What does this print?",
      code: `class Countdown:
    def __init__(self, n):
        self.n = n
    def __iter__(self):
        return self
    def __next__(self):
        if self.n == 0:
            raise StopIteration
        self.n -= 1
        return self.n + 1

c = Countdown(3)
print(list(c), list(c))`,
      options: [
        "[3, 2, 1] [3, 2, 1]",
        "[3, 2, 1, 0] []",
        "[2, 1, 0] []",
        "[3, 2, 1] []",
      ],
      correct: 3,
      why: "`__iter__` returns self, so the object is its own iterator. The first `list` drains it, and the second call gets the same exhausted iterator. Writing `__iter__` as a generator would give a fresh iterator each time.",
    },
    {
      id: "oop-mcq-exit-true",
      lesson: "oop-dunder",
      q: "What does this print?",
      code: `class Quiet:
    def __enter__(self):
        return self
    def __exit__(self, exc_type, exc, tb):
        return True

with Quiet():
    raise ValueError("boom")
print("after")`,
      options: [
        "ValueError: boom",
        "after",
        "after, then the traceback",
        "Nothing, the program stops",
      ],
      correct: 1,
      why: "When `__exit__` returns a truthy value, Python treats the exception as handled and continues after the with block. That is why most `__exit__` methods return None or False, so errors are not silently swallowed.",
    },
    {
      id: "oop-mcq-classmethod-sub",
      lesson: "oop-methods",
      q: "What does this print?",
      code: `class Shape:
    @classmethod
    def make(cls):
        return cls()

class Circle(Shape):
    pass

print(type(Circle.make()).__name__)`,
      options: [
        "Shape",
        "type",
        "Circle",
        "TypeError",
      ],
      correct: 2,
      why: "A classmethod receives the class it was called on as `cls`, so `Circle.make()` builds a Circle. That is why alternative constructors are classmethods: they work correctly for subclasses, while a hardcoded `Shape()` would not.",
    },
    {
      id: "oop-mcq-dataclass-hash",
      lesson: "oop-methods",
      q: "What does this print?",
      code: `from dataclasses import dataclass

@dataclass
class P:
    x: int

print(P(1) == P(1), P.__hash__ is None)`,
      options: [
        "False True",
        "True False",
        "True True",
        "False False",
      ],
      correct: 2,
      why: "A dataclass generates `__eq__` that compares fields, so equal values compare equal. With the default `eq=True` and no `frozen=True`, it also sets `__hash__` to None, which makes instances unhashable.",
    },
    {
      id: "oop-mcq-frozen-set",
      lesson: "oop-methods",
      q: "What does this print?",
      code: `from dataclasses import dataclass

@dataclass(frozen=True)
class P:
    x: int
    y: int

print(len({P(1, 2), P(1, 2)}))`,
      options: [
        "2",
        "TypeError",
        "1",
        "0",
      ],
      correct: 2,
      why: "`frozen=True` together with the default `eq=True` makes the dataclass generate a `__hash__` from its fields. Two equal frozen points have equal hashes, so the set keeps one.",
    },
    {
      id: "oop-mcq-slots",
      lesson: "oop-methods",
      q: "What does this print?",
      code: `class P:
    __slots__ = ("x",)
    def __init__(self):
        self.x = 1

p = P()
try:
    p.y = 2
    print(p.y)
except AttributeError:
    print("AttributeError")`,
      options: [
        "2",
        "None",
        "1",
        "AttributeError",
      ],
      correct: 3,
      why: "A class with `__slots__` has no per instance `__dict__`, so you cannot add attributes that are not listed. Assigning `p.y` raises AttributeError. That restriction is the trade for lower memory use.",
    },
    {
      id: "oop-mcq-lsp-code",
      lesson: "oop-solid1",
      q: "What does this print, and what does it show?",
      code: `class Rect:
    def __init__(self, w, h):
        self.w, self.h = w, h
    def set_w(self, w):
        self.w = w
    def area(self):
        return self.w * self.h

class Square(Rect):
    def __init__(self, s):
        super().__init__(s, s)
    def set_w(self, w):
        self.w = self.h = w

def stretch(r):
    r.set_w(5)
    return r.area()

print(stretch(Rect(2, 3)), stretch(Square(3)))`,
      options: [
        "15 25, so Square breaks the Liskov substitution principle",
        "15 15, so Square is a valid subtype",
        "15 25, so Rectangle breaks the open closed principle",
        "6 9, so nothing was resized",
      ],
      correct: 0,
      why: "For a rectangle, setting the width to 5 leaves the height at 3, so the area is 15. For a square the setter also changes the height, so the area is 25. Code written for rectangles gets a surprise from a subclass, which is exactly a Liskov violation.",
    },
    {
      id: "oop-mcq-ocp",
      lesson: "oop-solid1",
      q: "A function has an if/elif chain on payment type and grows every time a new payment type is added. Which principle does that most directly violate?",
      options: [
        "Interface segregation",
        "Open/closed",
        "Dependency inversion",
        "Liskov substitution",
      ],
      correct: 1,
      why: "Each new type forces you to modify existing, tested code, which is what open/closed warns against. The usual fix is polymorphism: one class per payment type behind a shared interface.",
    },
    {
      id: "oop-mcq-lsp-penguin",
      lesson: "oop-solid1",
      q: "Penguin extends Bird and overrides fly() to raise an exception. Which principle is broken?",
      options: [
        "Liskov substitution",
        "Single responsibility",
        "Open/closed",
        "Dependency inversion",
      ],
      correct: 0,
      why: "Code that works with any Bird and calls `fly()` now fails when handed a Penguin, so the subtype cannot stand in for its parent. A better hierarchy moves `fly()` into a FlyingBird subclass.",
    },
    {
      id: "oop-mcq-dip",
      lesson: "oop-solid2",
      q: "Which change applies the Dependency Inversion Principle to an OrderService that creates SmtpEmailer() inside its constructor?",
      options: [
        "Make SmtpEmailer a subclass of OrderService",
        "Move the email code into OrderService itself",
        "Make SmtpEmailer a singleton",
        "Have OrderService accept a Notifier abstraction in its constructor",
      ],
      correct: 3,
      why: "DIP wants the high level service to depend on an abstraction and receive the concrete notifier from outside. A singleton still hard wires the dependency, it only makes it global.",
    },
    {
      id: "oop-mcq-isp",
      lesson: "oop-solid2",
      q: "A Machine interface forces BasicPrinter to implement scan() and fax() as stubs that raise. Which principle fixes this?",
      options: [
        "Single responsibility",
        "Interface segregation",
        "Open/closed",
        "Dependency inversion",
      ],
      correct: 1,
      why: "ISP says clients should not depend on methods they do not use. Splitting Machine into Printer, Scanner and Fax lets each class implement only what it supports.",
    },
    {
      id: "oop-mcq-di-best",
      lesson: "oop-solid2",
      q: "Why is constructor injection usually preferred over setter injection?",
      options: [
        "It is the only form of injection that works in Python",
        "It avoids the need for any abstraction",
        "It makes the dependency a global singleton",
        "The object is complete and valid right after construction, and its dependencies are visible",
      ],
      correct: 3,
      why: "With constructor injection you cannot create the object without its dependencies, so there is no half configured state, and the signature documents what it needs. Setter injection still has a place for optional dependencies.",
    },
    {
      id: "oop-mcq-singleton-init",
      lesson: "oop-creational",
      q: "What does this print?",
      code: `class S:
    _inst = None
    def __new__(cls, *args):
        if cls._inst is None:
            cls._inst = super().__new__(cls)
        return cls._inst
    def __init__(self, v):
        self.v = v

a = S(1)
b = S(2)
print(a is b, a.v)`,
      options: [
        "True 1",
        "False 2",
        "False 1",
        "True 2",
      ],
      correct: 3,
      why: "`__new__` returns the same object both times, so `a is b` is True. But `__init__` still runs on every call, so the second call overwrites `v` with 2. This is the classic gotcha when building a singleton with `__new__`.",
    },
    {
      id: "oop-mcq-singleton-smell",
      lesson: "oop-creational",
      q: "Why is the singleton pattern often called a code smell?",
      options: [
        "It always uses more memory than a normal class",
        "It cannot be implemented in Python",
        "It is hidden global state, which makes dependencies unclear and tests hard to isolate",
        "It forces every method to be static",
      ],
      correct: 2,
      why: "The trouble is design, not performance. Any code can reach the instance, state leaks between tests, and fakes are hard to swap in. Creating one instance and injecting it keeps the benefit without the global.",
    },
    {
      id: "oop-mcq-abstract-factory",
      lesson: "oop-creational",
      q: "Which situation calls for an abstract factory rather than a factory method?",
      options: [
        "You need exactly one instance of a class",
        "You want to build one object with many optional parts step by step",
        "You need to adapt an old API to a new interface",
        "You must create families of related objects that have to match, like a full UI theme",
      ],
      correct: 3,
      why: "Abstract factory groups several creation methods so the products always match, such as dark buttons with dark checkboxes. One instance is singleton, step by step construction is builder, and adapting interfaces is adapter.",
    },
    {
      id: "oop-mcq-builder",
      lesson: "oop-creational",
      q: "Which problem does the builder pattern mainly solve?",
      options: [
        "Making sure only one instance exists",
        "Constructors with many optional parameters that are hard to read and easy to misorder",
        "Notifying many objects when state changes",
        "Choosing an algorithm at run time",
      ],
      correct: 1,
      why: "Builder replaces telescoping constructors with named, chainable steps and a final `build()` that can validate everything. The other options describe singleton, observer and strategy.",
    },
    {
      id: "oop-mcq-adapter",
      lesson: "oop-structural",
      q: "Your code calls pay(cents). A third party library offers make_payment(dollars, currency). Which pattern connects them?",
      options: [
        "Decorator",
        "Facade",
        "Adapter",
        "Proxy",
      ],
      correct: 2,
      why: "An adapter converts one interface into the one the client expects. Decorator and proxy keep the same interface as the wrapped object, and a facade simplifies a whole subsystem rather than translating one class.",
    },
    {
      id: "oop-mcq-decorator-pattern",
      lesson: "oop-structural",
      q: "What does this print?",
      code: `class Coffee:
    def cost(self): return 2.0
    def desc(self): return "coffee"

class Milk:
    def __init__(self, inner): self.inner = inner
    def cost(self): return self.inner.cost() + 0.5
    def desc(self): return self.inner.desc() + " + milk"

class Sugar:
    def __init__(self, inner): self.inner = inner
    def cost(self): return self.inner.cost() + 0.25
    def desc(self): return self.inner.desc() + " + sugar"

order = Sugar(Milk(Coffee()))
print(order.desc(), order.cost())`,
      options: [
        "coffee + sugar + milk 2.75",
        "coffee + milk + sugar 2.75",
        "coffee 2.0",
        "coffee + sugar 2.25",
      ],
      correct: 1,
      why: "Each wrapper calls the object it wraps and adds its own part. Milk wraps Coffee and Sugar wraps Milk, so descriptions are added from the inside out and the costs add up to 2.75. This stacking is the point of the decorator pattern.",
    },
    {
      id: "oop-mcq-proxy",
      lesson: "oop-structural",
      q: "An object stands in for an expensive image, has the same show() method, and only loads the real image on the first call. Which pattern is this?",
      options: [
        "Proxy",
        "Adapter",
        "Facade",
        "Builder",
      ],
      correct: 0,
      why: "A virtual proxy keeps the real object's interface and controls access to it, here by lazy loading. An adapter would change the interface, and a facade would simplify many classes.",
    },
    {
      id: "oop-mcq-strategy-vs-state",
      lesson: "oop-behavioral",
      q: "What is the key difference between the strategy and state patterns?",
      options: [
        "With state, the state objects switch the context to the next state themselves",
        "Strategy uses inheritance and state uses composition",
        "State can only be used for exactly two states",
        "Strategy objects must be singletons",
      ],
      correct: 0,
      why: "Their structure is the same, a context delegating to a swappable object. In strategy the client picks the algorithm, and in state the states trigger transitions as events happen. Both use composition.",
    },
    {
      id: "oop-mcq-undo",
      lesson: "oop-behavioral",
      q: "Which pattern is the standard way to implement undo and redo?",
      options: [
        "Observer",
        "Command",
        "Iterator",
        "Facade",
      ],
      correct: 1,
      why: "Command turns each action into an object with `execute()` and `undo()`, so actions can be stored on a history stack and reversed. Observer is for notifications, not for reversing actions.",
    },
    {
      id: "oop-mcq-observer-leak",
      lesson: "oop-behavioral",
      q: "What is the lapsed listener problem in the observer pattern?",
      options: [
        "Observers receive notifications in random order",
        "The subject notifies observers before its state changes",
        "Observers cannot be added after the first notification",
        "Observers that never unsubscribe stay referenced by the subject and are never freed",
      ],
      correct: 3,
      why: "The subject holds strong references to its observers, so a forgotten subscription keeps an otherwise dead object alive. Explicit unsubscribe or weak references fix it.",
    },
    {
      id: "oop-mcq-template",
      lesson: "oop-behavioral",
      q: "unittest.TestCase calls setUp, then your test method, then tearDown, in a fixed order you cannot change. Which pattern is that?",
      options: [
        "Strategy",
        "Command",
        "Template method",
        "Observer",
      ],
      correct: 2,
      why: "The base class owns the skeleton and order, and subclasses fill in steps by overriding methods. That is template method, which uses inheritance. Strategy would swap the whole algorithm through composition.",
    },
    {
      id: "oop-mcq-state-code",
      lesson: "oop-behavioral",
      q: "What does this print?",
      code: `class Red:
    name = "red"
    def next(self, light): light.state = Green()
class Green:
    name = "green"
    def next(self, light): light.state = Yellow()
class Yellow:
    name = "yellow"
    def next(self, light): light.state = Red()

class Light:
    def __init__(self):
        self.state = Red()
    def advance(self):
        self.state.next(self)

light = Light()
seen = [light.state.name]
for _ in range(3):
    light.advance()
    seen.append(light.state.name)
print(seen)`,
      options: [
        "['red', 'green', 'yellow']",
        "['red', 'red', 'red', 'red']",
        "['red', 'green', 'yellow', 'red']",
        "['green', 'yellow', 'red', 'green']",
      ],
      correct: 2,
      why: "Each state object knows the next one and sets it on the light. Starting from red, three advances go to green, yellow and back to red, and the starting state is recorded first.",
    },
    {
      id: "oop-mcq-copy",
      lesson: "oop-cpp-java",
      q: "What does this print?",
      code: `import copy

a = [[1, 2], [3]]
b = copy.copy(a)
c = copy.deepcopy(a)
a[0].append(9)
print(b[0], c[0])`,
      options: [
        "[1, 2, 9] [1, 2]",
        "[1, 2] [1, 2]",
        "[1, 2, 9] [1, 2, 9]",
        "[1, 2] [1, 2, 9]",
      ],
      correct: 0,
      why: "`copy.copy` builds a new outer list but shares the inner lists, so the append through `a` shows up in `b`. `copy.deepcopy` copied the inner lists too, so `c` is unaffected.",
    },
    {
      id: "oop-mcq-pass-by",
      lesson: "oop-cpp-java",
      q: "What does this print?",
      code: `def f(lst, n):
    lst.append(1)
    lst = [0]
    n += 1

x, y = [], 5
f(x, y)
print(x, y)`,
      options: [
        "[1] 5",
        "[0] 6",
        "[] 5",
        "[0] 5",
      ],
      correct: 0,
      why: "Python passes object references by value. `append` mutates the caller's list, but `lst = [0]` only rebinds the local name, and `n += 1` rebinds a local int. So the caller sees the appended 1 and an unchanged 5.",
    },
    {
      id: "oop-mcq-ctor-virtual-py",
      lesson: "oop-cpp-java",
      q: "What does this print?",
      code: `class Base:
    def __init__(self):
        self.setup()
    def setup(self):
        print("Base", False)

class Child(Base):
    def __init__(self):
        super().__init__()
        self.ready = True
    def setup(self):
        print("Child", hasattr(self, "ready"))

Child()`,
      options: [
        "Base False",
        "Child True",
        "Base True",
        "Child False",
      ],
      correct: 3,
      why: "In Python, `self` is already a Child while `Base.__init__` runs, so `self.setup()` calls the Child override. Child has not set `ready` yet at that point, so it reports False. In C++ the base version would run instead.",
    },
    {
      id: "oop-mcq-virtual-dtor",
      lesson: "oop-cpp-java",
      q: "In C++, you delete a Derived object through a Base* and Base's destructor is not virtual. What happens?",
      options: [
        "Both destructors run, Derived first",
        "Undefined behavior, in practice the Derived destructor usually never runs",
        "Only the Derived destructor runs",
        "It fails to compile",
      ],
      correct: 1,
      why: "Without a virtual destructor, `delete` through a base pointer is undefined behavior and typically calls only `~Base`, leaking whatever Derived owns. It compiles fine, which is why the bug is easy to miss.",
    },
    {
      id: "oop-mcq-slicing",
      lesson: "oop-cpp-java",
      q: "A C++ function takes Animal a by value and you pass a Dog. Inside, a.speak() is virtual. What runs?",
      options: [
        "Dog::speak, because speak is virtual",
        "Animal::speak, because the Dog was sliced into a plain Animal",
        "It does not compile",
        "Both, Dog::speak then Animal::speak",
      ],
      correct: 1,
      why: "Passing by value copies only the Animal part into a real Animal object, so dynamic dispatch finds Animal's version. Passing by reference or pointer would keep the Dog and call Dog::speak.",
    },
    {
      id: "oop-mcq-ctor-order",
      lesson: "oop-cpp-java",
      q: "In C++, class D derives from B and has a member object m of type M. What is the order of construction?",
      options: [
        "m, then B, then the body of D's constructor",
        "B, then m, then the body of D's constructor",
        "The body of D's constructor, then B, then m",
        "B, then the body of D's constructor, then m",
      ],
      correct: 1,
      why: "Base classes are constructed first, then members in declaration order, then the constructor body. Destruction runs in exactly the reverse order: D's body, then m, then B.",
    },
    {
      id: "oop-mcq-ctor-virtual-cpp",
      lesson: "oop-cpp-java",
      q: "In C++, Base's constructor calls a virtual function that Derived overrides. When you construct a Derived, which version runs during Base's constructor?",
      options: [
        "Base's version, because the Derived part does not exist yet",
        "Derived's version, because the object is a Derived",
        "Neither, virtual calls are ignored in constructors",
        "It does not compile",
      ],
      correct: 0,
      why: "While the Base constructor runs, the object's dynamic type is still Base, so the call resolves to Base's version. Java and Python behave the opposite way and call the override, which is why this is a favorite trick question.",
    },
  ],
};

export default TRACK;
