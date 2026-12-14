import type { Track } from './types';

/**
 * Operating systems track: processes, threads, scheduling, synchronization, deadlock,
 * memory, virtual memory, IPC, file systems and practical concurrency in Python.
 * Every computed answer (schedules, page faults, Banker's, fork counts) was checked with a script.
 */
const TRACK: Track = {
  id: 'os',
  name: 'Operating systems',
  short: 'OS',
  blurb: 'Processes, threads, scheduling, locks, deadlock and memory, explained the way interviewers ask about them, with worked numbers and Python concurrency code.',
  lessons: [
    {
      id: 'os-intro',
      title: 'What an OS does: kernel mode, system calls, interrupts',
      minutes: 12,
      body: `An operating system is the software layer between programs and hardware. It has three jobs. It shares the hardware between many programs (CPU time, memory, disk, network). It protects programs from each other, and the hardware from programs. And it gives programs clean abstractions, so you work with files, processes and sockets instead of disk sectors, registers and network cards.

The kernel is the core of the OS. It is always in memory and runs with full privileges. Everything else (your shell, your browser, Python itself) is a user program.

Kernel mode vs user mode

The CPU enforces the split in hardware. A mode bit (privilege rings on x86, ring 0 for the kernel and ring 3 for user code) says what the running code is allowed to do.
- User mode: cannot run privileged instructions (talk to devices directly, change page tables, disable interrupts, halt the CPU). Can only touch memory mapped into its own address space.
- Kernel mode: can do anything. A bug here can crash or compromise the whole machine.

If user code tries a privileged instruction or touches memory it does not own, the CPU raises an exception and the kernel takes over, usually killing the program (that is your segmentation fault). This is why one buggy program cannot take down the OS.

System calls

A system call is how a user program asks the kernel to do something privileged, like read a file, allocate memory or create a process. You rarely make one by hand. You call a library function (\`read\` in C, \`open()\` in Python) and the library makes the system call for you.

What actually happens on \`read(fd, buf, n)\` on x86-64 Linux:
- The libc wrapper puts the system call number in the \`rax\` register and the arguments in other registers.
- It executes the \`syscall\` instruction. The CPU switches to kernel mode and jumps to a fixed kernel entry point.
- The kernel saves the user registers, looks up the handler in the system call table, validates the arguments (does \`buf\` really belong to this process?), and does the work.
- It puts the return value in \`rax\` and drops back to user mode at the instruction after \`syscall\`.

A system call is not a context switch by itself. The same process keeps running, just in kernel mode. A context switch only happens if the call blocks (say, waiting for the disk) and the scheduler picks someone else. System calls still cost far more than a normal function call, which is why buffered I/O batches many small writes into one \`write\`.

Names worth knowing: \`fork\`, \`exec\`, \`wait\`, \`exit\`, \`open\`, \`read\`, \`write\`, \`close\`, \`mmap\`, \`brk\`, \`pipe\`, \`kill\`, \`socket\`. On Linux you can watch a program make them with \`strace python3 -c "print(1)"\`.

Interrupts, traps and exceptions

These are the ways control enters the kernel.
- Interrupt: asynchronous, from hardware. The timer ticks, a network packet arrives, a disk read completes. It has nothing to do with the instruction that happened to be running.
- Trap: synchronous and deliberate. The program runs an instruction whose whole purpose is to enter the kernel, like \`syscall\` (older Linux used the software interrupt \`int 0x80\`).
- Exception or fault: synchronous and accidental. Divide by zero, invalid opcode, a page fault. Some are recoverable and the instruction is retried (a page fault on a page that is just out on disk). Others kill the program.

In every case the CPU saves enough state to resume later, switches to kernel mode, and jumps to a handler listed in the interrupt vector table. The timer interrupt is the one interviewers care about. It lets the OS take the CPU back from a program that never makes a system call (think \`while True: pass\`), and that is the basis of preemptive scheduling.

Monolithic vs microkernel
- Monolithic kernel: the whole OS (scheduler, memory manager, file systems, drivers, network stack) runs in kernel mode in one address space. Parts call each other with plain function calls, so it is fast. The cost is that a bug in any driver can crash or compromise everything. Linux is monolithic, with loadable modules so drivers can be added at runtime.
- Microkernel: the kernel keeps only the minimum (address spaces, threads, scheduling, IPC). File systems and drivers run as user mode servers that talk by message passing. A crashed driver can be restarted, and the trusted code is small (seL4 is small enough to be formally verified). The cost is IPC overhead on every request. Examples: QNX (cars, embedded), MINIX 3, seL4.
- Hybrid: Windows NT and macOS (XNU, which combines the Mach microkernel with BSD code) are called hybrids, but in practice they run most services in kernel mode for speed.

The one line version: a monolithic kernel trades isolation for speed, a microkernel trades speed for isolation and reliability.`,
    },
    {
      id: 'os-process',
      title: 'Processes: memory layout, PCB, states, context switch',
      minutes: 13,
      body: `A program is a file on disk. A process is a program in execution: the code plus everything the OS tracks while it runs (memory, open files, registers, state). Run \`python3\` in two terminals and you get two processes from one program.

Memory layout of a process

Each process sees its own virtual address space. From high addresses down to low:
\`\`\`text
high  +--------------------+
      |  kernel space      |   not accessible from user mode
      +--------------------+
      |  stack             |   grows down: frames, locals, return addresses
      |        v           |
      |                    |
      |  mmap region       |   shared libraries, mapped files
      |                    |
      |        ^           |
      |  heap              |   grows up: malloc, new, every Python object
      +--------------------+
      |  bss               |   uninitialized globals (zeroed at load)
      |  data              |   initialized globals and statics
      |  text              |   machine code, read only
low   +--------------------+
\`\`\`
- Text: the compiled instructions. Read only and shareable, so ten running copies of bash share one copy of the code in RAM.
- Data: globals and statics with an initial value, like \`int limit = 5;\` at file scope in C.
- BSS: globals with no initial value. They take no space in the executable file, the loader just zeroes them.
- Heap: dynamic allocations, grown with \`brk\` or \`mmap\`. Every Python object lives here.
- Stack: one frame per active function call. Deep recursion overflows it. Python guards against that with a recursion limit (1000 by default) and raises \`RecursionError\` before the C stack blows up.

A classic follow up: in \`int g = 1; int main() { int x; int *p = malloc(4); }\`, \`g\` is in data, \`x\` is on the stack, the pointer \`p\` is on the stack, and the 4 bytes it points to are on the heap.

The process control block (PCB)

The kernel keeps one PCB per process (Linux calls it \`task_struct\`). It holds:
- Process id, parent process id, user id.
- State (ready, running, waiting and so on).
- Saved CPU context: program counter, stack pointer, general registers. These are only meaningful while the process is not running.
- Scheduling info: priority, CPU time used, pointers into scheduler queues.
- Memory info: a pointer to its page table and its list of memory regions.
- Open file descriptor table and current directory.
- Signal handlers, pending signals, accounting info, exit status.

Process states
- New: being created.
- Ready: able to run, waiting for a CPU. Sits in the ready queue.
- Running: on a CPU right now. One process per core at a time.
- Waiting (blocked): waiting for an event, like disk I/O, a lock, or a child to exit. It cannot use the CPU even if one is idle.
- Terminated: finished, waiting for its parent to collect the exit status.

The legal transitions:
\`\`\`text
new      -> ready        admitted
ready    -> running      scheduler dispatch
running  -> ready        timer interrupt (slice used up) or preempted by higher priority
running  -> waiting      blocking call, like read() on an empty pipe
waiting  -> ready        the event happened, like disk I/O completing
running  -> terminated   exit()
\`\`\`
Trick question: can a process go from waiting straight to running? No. When its event arrives it moves to ready and waits for the scheduler like everyone else. Can it go from ready to waiting? No, only a running process can make the call that blocks.

Context switch

A context switch is the kernel taking the CPU away from one process (or thread) and giving it to another. The steps:
- Enter the kernel, through a timer interrupt or because the process blocked in a system call.
- Save the current registers, program counter and stack pointer into its PCB. Mark it ready or waiting.
- Run the scheduler to pick the next process.
- Switch the address space by loading the new page table base (the CR3 register on x86). This can flush the TLB, unless entries are tagged with an address space id (PCID on x86, ASID on ARM).
- Restore the new process's registers from its PCB and return to user mode. It resumes exactly where it left off.

The direct cost is small, on the order of a microsecond or a few. The bigger cost is indirect: the incoming process finds the caches and TLB full of someone else's data and runs slowly until they warm up. No useful work happens during a switch, so it is pure overhead. That is why a switch between two threads of the same process is cheaper: same address space, so no page table switch and no TLB flush.`,
    },
    {
      id: 'os-fork',
      title: 'fork, exec, wait, zombies and orphans',
      minutes: 11,
      body: `On Unix every process is created by another process. Three calls to know cold:
- \`fork()\`: clones the calling process. The child gets a copy of the parent's address space, registers and open file descriptors. It returns twice: 0 in the child, the child's pid in the parent, and -1 in the parent if it failed (no child created).
- \`exec\` (the family: \`execv\`, \`execvp\`, \`execve\` and friends): replaces the current process image with a new program. Same pid, same open files (unless marked close on exec), but new code, data, heap and stack. On success it never returns, because the code that called it is gone.
- \`wait\` and \`waitpid\`: the parent blocks until a child exits, then collects its exit status. This is called reaping.

Copy on write is what makes fork cheap. The kernel does not copy memory at fork time. Parent and child share the same physical pages, marked read only. The first time either one writes to a page, it faults and the kernel copies just that page. So the common pattern of fork followed right away by exec copies almost nothing.

How a shell runs \`ls -l\`:
\`\`\`python
import os

pid = os.fork()
if pid == 0:
    # child: turn into ls
    os.execvp("ls", ["ls", "-l"])
    os._exit(127)          # only reached if exec failed
else:
    # parent: wait like a shell does
    _, status = os.waitpid(pid, 0)
    print("exit code", os.waitstatus_to_exitcode(status))
\`\`\`
Why split creation into two calls? Because the child can set things up between fork and exec: redirect stdout to a file, close descriptors, change directory, hook up a pipe. That gap is how \`ls > out.txt\` and \`ls | grep py\` work. Windows went the other way with a single \`CreateProcess\` call that takes many parameters.

Counting forks

Every \`fork()\` doubles the number of processes running the code after it. So n forks in a row give 2^n processes (2^n minus 1 of them new children), and a print after them runs 2^n times.
\`\`\`python
import os
os.fork()
os.fork()
os.fork()
print("hi")      # prints 8 times
\`\`\`
If the print sits inside the loop, count per iteration:
\`\`\`python
for i in range(3):
    os.fork()
    print("hi")  # 2 + 4 + 8 = 14 prints
\`\`\`
Short circuit operators are the classic trap. In C, \`fork() && fork()\` only runs the second fork in the parent (the child got 0, which is false), so you get 3 processes. \`fork() || fork()\` runs the second fork only in the child, also 3. \`fork() && fork() || fork()\` gives 5. Do not guess. Draw the tree: at each fork, write a parent branch (got a pid, true) and a child branch (got 0, false) and evaluate the rest of the expression on each.

A second trap is buffering. In C, \`printf("hi")\` with no newline followed by \`fork()\` prints "hi" twice, because the unflushed stdio buffer is copied into the child and both flush it at exit. The same thing happens with a newline when stdout is a pipe or file (fully buffered instead of line buffered). Python's \`print\` behaves the same way when output is redirected. Flush before you fork.

Zombie processes

When a child exits, the kernel frees its memory and files but keeps a tiny entry (pid, exit status, resource usage) so the parent can read it with \`wait\`. Until the parent does, the dead child is a zombie (state Z in \`ps\`, shown as \`<defunct>\`).
- A few zombies are harmless. Thousands are a real problem, because each holds a pid and the pid space is finite, so eventually \`fork\` fails.
- You cannot kill a zombie. It is already dead, so even \`kill -9\` does nothing. You fix the parent: make it call \`wait\`, reap children in a \`SIGCHLD\` handler, set \`SIGCHLD\` to ignored so the kernel reaps automatically, or kill the parent so the zombie is adopted and reaped by init.

Orphan processes

If a parent exits before its child, the child becomes an orphan. It keeps running normally. The kernel re-parents it to init (pid 1, usually systemd) or to a designated subreaper, which calls \`wait\` on it when it exits. So orphans do not turn into permanent zombies. Classic daemons are made this way on purpose: fork, let the parent exit, and the child carries on detached from the terminal.

The one breath version: a zombie is dead but not yet reaped. An orphan is alive but lost its parent.`,
    },
    {
      id: 'os-threads',
      title: 'Threads, the GIL, and threading vs multiprocessing vs asyncio',
      minutes: 13,
      body: `A thread is one flow of execution inside a process. A process starts with one thread and can create more. All threads of a process share one address space, so they see the same globals and the same heap.

What threads share and what each one owns:
- Shared: code, globals, heap, open file descriptors, current directory, signal handlers, the pid.
- Per thread: thread id, program counter, registers, stack, thread local storage, signal mask, scheduling state.

The private stack is why local variables are naturally safe and globals are not. That is only a convention though. A thread can hand a pointer to its stack variable to another thread.

Threads vs processes
- Cost: threads are cheaper to create and to switch between. No new address space, no page table switch, no TLB flush.
- Communication: threads just share memory. Processes need IPC (pipes, sockets, shared memory).
- Isolation: a process that crashes does not take down other processes. A thread that segfaults kills its whole process, every thread with it.
- Safety: shared memory is fast but opens the door to race conditions, so you need locks.

A good real example of picking processes on purpose: Chrome puts sites in separate processes so a crash or exploit in one tab stays contained.

User level vs kernel level threads
- User level threads (green threads) are managed by a library in user space, and the kernel sees a single thread. Switching is very fast because no system call is needed. But if one thread makes a blocking system call, the whole process blocks, and the threads can never run on two cores at once. This is the many to one model.
- Kernel level threads are created and scheduled by the kernel. A blocking call blocks only that thread, and threads run truly in parallel on different cores. Creating and switching them costs a trip into the kernel. Linux (NPTL) and Windows use one to one: every user thread is a kernel thread. On Linux a thread is just a task created with \`clone()\` that shares memory with its creator.
- Many to many: many user threads multiplexed onto a smaller pool of kernel threads. Go's goroutines work roughly like this, which is why a Go program can run a hundred thousand of them.

Python and the GIL

CPython has a global interpreter lock. Only one thread can execute Python bytecode at a time, even on a 16 core machine. Python threads are still real OS threads, the GIL just serializes their bytecode.
- The GIL is released while a thread waits on I/O (sockets, files, \`time.sleep\`) and inside many C extensions (NumPy, hashlib and zlib on large inputs). So I/O bound work scales fine with threads.
- CPU bound pure Python code gets no speedup from threads and can even get slower from lock handoffs. Use processes for that.
- The GIL does not make your code thread safe. It protects the interpreter's internals, not your logic. \`counter += 1\` compiles to several bytecodes (load, add, store) and a thread switch can land between them. By default CPython asks the running thread to give up the GIL every 5 ms (\`sys.getswitchinterval()\`).
- Python 3.13 added an optional free threaded build with no GIL (PEP 703). It became officially supported in 3.14, but the default build still has the GIL.

Choosing threading, multiprocessing or asyncio
- \`threading\` or \`ThreadPoolExecutor\`: I/O bound work with a moderate number of tasks, like calling 50 APIs or reading many files. Easy to bolt onto existing blocking code.
- \`multiprocessing\` or \`ProcessPoolExecutor\`: CPU bound work like parsing, image processing or number crunching in pure Python. Each process has its own interpreter and its own GIL, so you get real parallelism. The costs are process startup and pickling arguments and results across the process boundary.
- \`asyncio\`: a very large number of concurrent I/O tasks (thousands of sockets) on a single thread. Tasks switch only at \`await\`, so there are fewer surprise interleavings, and each task is far lighter than a thread. The cost is that everything must be async aware. One blocking call like \`time.sleep\` or \`requests.get\` freezes the whole event loop.

\`\`\`python
import asyncio
from concurrent.futures import ThreadPoolExecutor, ProcessPoolExecutor

def cpu_work(n):
    return sum(i * i for i in range(n))

async def fetch(i):
    await asyncio.sleep(0.1)      # stands in for a network call
    return i

async def main():
    return await asyncio.gather(*(fetch(i) for i in range(100)))

if __name__ == "__main__":
    # CPU bound: threads take turns holding the GIL, so no speedup
    with ThreadPoolExecutor(4) as ex:
        list(ex.map(cpu_work, [2_000_000] * 4))
    # processes each have their own GIL, several times faster on 4 cores
    with ProcessPoolExecutor(4) as ex:
        list(ex.map(cpu_work, [2_000_000] * 4))
    # 100 waits overlap on one thread: about 0.1 s total, not 10 s
    asyncio.run(main())
\`\`\`
A sentence that lands well in interviews: threads for waiting, processes for computing, asyncio for waiting on a huge number of things at once.`,
    },
    {
      id: 'os-sched',
      title: 'CPU scheduling with a worked Gantt example',
      minutes: 15,
      body: `The scheduler decides which ready process gets the CPU next. First the vocabulary, because every scheduling question uses it.
- Arrival time: when the process enters the ready queue.
- Burst time: how much CPU time it needs.
- Completion time: when it finishes.
- Turnaround time: completion minus arrival. Total time in the system.
- Waiting time: turnaround minus burst. Total time spent sitting in the ready queue.
- Response time: first time it gets the CPU minus arrival. What an interactive user feels.

The goals pull against each other: high CPU utilization and throughput, low turnaround, waiting and response time, and fairness. Batch systems care about throughput. Interactive systems care about response time.

A non-preemptive scheduler lets a process run until it blocks or finishes. A preemptive one can take the CPU away, on a timer interrupt or when a better process arrives.

The algorithms
- FCFS (first come, first served): a FIFO queue, non-preemptive. Simple, but it suffers the convoy effect: one long CPU bound job holds up a crowd of short jobs behind it, like a truck on a one lane road. Order matters a lot. Bursts of 24, 3 and 3 arriving together in that order give an average wait of (0 + 24 + 27) / 3 = 17. Put the short ones first and it drops to (0 + 3 + 6) / 3 = 3.
- SJF (shortest job first): pick the ready job with the smallest burst, non-preemptive. It provably minimizes average waiting time for a set of jobs that are all available. Two catches: you do not know burst lengths ahead of time (real systems predict them with an exponential average of past bursts), and long jobs can starve if short ones keep arriving.
- SRTF (shortest remaining time first): the preemptive version of SJF. If a new job arrives with less remaining time than the running job, it takes over. Lowest average waiting time of all, at the price of more context switches and even worse starvation for long jobs.
- Priority scheduling: always run the highest priority ready job, preemptive or not. SJF is just priority scheduling where priority is burst length. Low priority jobs can starve forever. The fix is aging: raise a job's priority gradually the longer it waits, so it eventually gets to run.
- Round robin (RR): FCFS with a time quantum q. Each job runs for at most q, then goes to the back of the queue. Preemptive, no starvation, good response time. With n jobs, nobody waits more than (n minus 1) times q for their next turn.
- Multilevel queue: separate queues (say system, interactive, batch), each with its own algorithm, and fixed priority between the queues.
- Multilevel feedback queue (MLFQ): several queues of decreasing priority, and jobs move between them based on how they behave. A new job starts at the top. If it burns its whole quantum it looks CPU bound and drops a level (lower levels usually get longer quanta). If it gives up the CPU early to wait for I/O, it stays high. Every so often all jobs get boosted back to the top so CPU bound jobs do not starve, and the scheduler counts total time used at a level so a job cannot game it by yielding just before its quantum ends. The effect approximates SJF without knowing burst times: interactive jobs stay snappy and batch jobs sink.

Choosing the quantum
- Too large and RR degrades into FCFS, with poor response time.
- Too small and the CPU spends its life context switching. With a 1 ms quantum and a 0.1 ms switch, about 9 percent of all time is overhead.
- Rule of thumb: longer than most CPU bursts (the textbook guideline is about 80 percent of bursts should finish within one quantum) and much longer than the switch cost. Typical values are 10 to 100 ms.

Worked example

\`\`\`text
Process  Arrival  Burst
P1       0        8
P2       1        4
P3       2        9
P4       3        5
\`\`\`

FCFS runs them in arrival order.
\`\`\`text
| P1       | P2   | P3        | P4    |
0          8      12          21      26

waiting = start - arrival (no preemption)
P1 = 0   P2 = 8-1 = 7   P3 = 12-2 = 10   P4 = 21-3 = 18
average waiting    = 35 / 4 = 8.75
turnaround         = 8, 11, 19, 23   average 15.25
\`\`\`

SJF, non-preemptive. At time 0 only P1 has arrived, so it runs to 8 even though shorter jobs show up during it. At time 8 the queue holds P2 (4), P3 (9), P4 (5), so shortest first: P2, P4, P3.
\`\`\`text
| P1       | P2   | P4    | P3        |
0          8      12      17          26

P1 = 0   P2 = 8-1 = 7   P4 = 12-3 = 9   P3 = 17-2 = 15
average waiting    = 31 / 4 = 7.75
turnaround         = 8, 11, 14, 24   average 14.25
\`\`\`

SRTF, preemptive. At time 1, P2 arrives needing 4 while P1 still needs 7, so P2 preempts. At time 5, P2 is done and the remaining times are P1 7, P3 9, P4 5, so P4 runs. Then P1, then P3.
\`\`\`text
| P1 | P2   | P4    | P1       | P3        |
0    1      5       10         17          26

waiting = completion - arrival - burst
P1 = 17-0-8 = 9   P2 = 5-1-4 = 0   P3 = 26-2-9 = 15   P4 = 10-3-5 = 2
average waiting    = 26 / 4 = 6.5
turnaround         = 17, 4, 24, 7   average 13
\`\`\`

Round robin with q = 4. By time 4, P2, P3 and P4 have all arrived and are queued ahead of P1, which goes to the back. When a new arrival and a preempted job hit the queue at the same moment, the usual convention puts the new arrival first.
\`\`\`text
| P1   | P2   | P3   | P4   | P1   | P3   |P4| P3 |
0      4      8      12     16     20     24 25   26

P1 = 20-0-8 = 12   P2 = 8-1-4 = 3   P3 = 26-2-9 = 15   P4 = 25-3-5 = 17
average waiting    = 47 / 4 = 11.75
turnaround         = 20, 7, 24, 22   average 18.25
\`\`\`

The ranking for average waiting time here is SRTF (6.5), then SJF (7.75), then FCFS (8.75), then RR (11.75). RR loses on waiting time but every job got the CPU within 9 time units of arriving, and with many short interactive jobs that responsiveness is what users notice.

Starvation vs convoy effect: starvation means a job may never run (low priority, or long jobs under SJF or SRTF). The convoy effect means everyone runs eventually but short jobs wait behind a long one. FCFS and RR never starve anyone.

Real systems: Linux used CFS (the completely fair scheduler, which always runs the task with the least virtual runtime, kept in a red black tree) from 2.6.23, and replaced it with EEVDF in 6.6. Windows uses a priority based preemptive scheduler with priority boosts for interactive threads.`,
    },
    {
      id: 'os-sync',
      title: 'Race conditions, mutexes, spinlocks, semaphores, condition variables',
      minutes: 15,
      body: `A race condition happens when two or more threads access shared data at the same time, at least one of them writes, and the result depends on the exact timing of the interleaving.

The classic example is \`counter += 1\`. It looks like one step but it is three: read counter, add one, write it back. If two threads both read 5, both compute 6, and both write 6, one increment is lost.

\`\`\`python
import threading, time

counter = 0

def bump():
    global counter
    for _ in range(1000):
        v = counter          # read
        time.sleep(0)        # invite a thread switch right here
        counter = v + 1      # write

threads = [threading.Thread(target=bump) for _ in range(4)]
for t in threads: t.start()
for t in threads: t.join()
print(counter)   # should be 4000, typically far less
\`\`\`
On recent CPython a plain \`counter += 1\` loop may happen to give the right answer most of the time, because of where the interpreter checks for thread switches. That is luck, not a guarantee, and it will break under the free threaded build or a different workload. Never rely on it.

The critical section problem

A critical section is code that touches shared state. A correct solution must give:
- Mutual exclusion: at most one thread in the critical section at a time.
- Progress: if nobody is inside and some threads want in, one of them must get in. The choice cannot be postponed forever, and threads not trying to enter cannot block the others.
- Bounded waiting: after a thread asks to enter, there is a limit on how many times others can go ahead of it. This is what rules out starvation.

Peterson's algorithm solves it for two threads with just two shared variables. It is worth knowing by name, and also why it is not used: modern CPUs and compilers reorder memory operations, so it breaks without memory barriers. Real locks are built on atomic hardware instructions like test and set or compare and swap (CAS).

Mutex

A mutex (mutual exclusion lock) has two operations, \`acquire\` and \`release\`. If the lock is taken, the caller is put to sleep and woken up when it is free. A mutex has ownership: the thread that locked it is the one that must unlock it.
\`\`\`python
lock = threading.Lock()

def bump():
    global counter
    for _ in range(1000):
        with lock:               # acquire on entry, release on exit, even on exceptions
            counter += 1
\`\`\`
\`threading.RLock\` is a reentrant mutex: the owning thread can acquire it again without deadlocking itself, which helps when a locked method calls another locked method.

Spinlock

A spinlock busy waits: it loops on an atomic instruction until the lock frees up, instead of sleeping.
- Good when the critical section is tiny and you are on a multicore machine. The holder is running on another core and will release in a few hundred nanoseconds, cheaper than a sleep and a wakeup (two context switches).
- Bad when the hold time is long, or on a single core, where spinning just burns the time slice the holder needs to finish.
- The kernel uses spinlocks where sleeping is not allowed, such as inside interrupt handlers.
- Real mutexes are often hybrids (Linux futexes, adaptive mutexes): spin briefly, then sleep.

Semaphore

A semaphore is an integer counter with two atomic operations.
- \`wait\` (also called P, down, or \`acquire\`): decrement. If the result would go below zero, block.
- \`signal\` (also called V, up, or \`release\`): increment, and wake a blocked thread if any.

A counting semaphore starts at N and limits concurrency to N, perfect for a pool of N database connections. A binary semaphore takes only 0 or 1.
\`\`\`python
pool = threading.Semaphore(3)    # at most 3 threads inside at once

def use_connection():
    with pool:
        ...                      # talk to the database
\`\`\`

Mutex vs binary semaphore is a favorite question. A mutex is about locking and has an owner, only the locker may unlock it, and many implementations add priority inheritance and deadlock detection because they know the owner. A semaphore is about signaling and has no owner. Any thread can call \`signal\`, so one thread can wake another ("the data is ready"). Using a semaphore as a lock works, but you lose those owner based protections.

Monitors and condition variables

A monitor is a higher level construct: an object whose methods run with mutual exclusion automatically, plus condition variables for waiting until some state is true. Java's \`synchronized\` with \`wait\` and \`notify\` is a monitor. In Python you build one from a lock plus \`threading.Condition\`.

A condition variable lets a thread sleep until another thread says something changed. The rules:
- You must hold the lock to call \`wait\`.
- \`wait\` atomically releases the lock and sleeps. On wakeup it reacquires the lock before returning. Without that atomicity a signal could slip in between unlock and sleep and be lost forever.
- Always wait in a \`while\` loop that rechecks the condition, never an \`if\`. Wakeups can be spurious, and with the usual (Mesa style) semantics another thread can grab the lock and change the state between the signal and your wakeup.
- \`notify\` wakes one waiter, \`notify_all\` wakes them all. Use \`notify_all\` when waiters wait for different conditions.

\`\`\`python
cond = threading.Condition()
ready = False

def waiter():
    with cond:
        while not ready:         # while, not if
            cond.wait()
        print("go")

def setter():
    global ready
    with cond:
        ready = True
        cond.notify_all()
\`\`\`

Priority inversion

A high priority task H waits for a lock held by a low priority task L. A medium priority task M, which does not need the lock, preempts L. Now H is effectively stuck behind M, though H has the highest priority. This really happened on the Mars Pathfinder lander in 1997 and caused repeated system resets. The fix is priority inheritance: while L holds a lock that H wants, L temporarily runs at H's priority, so M cannot preempt it. NASA fixed Pathfinder by turning priority inheritance on with a remote patch.`,
    },
    {
      id: 'os-sync-classic',
      title: 'Classic problems: producer consumer, readers writers, dining philosophers',
      minutes: 13,
      body: `These three problems show up again and again, both as theory questions and as "write it in Python" questions.

Producer consumer (bounded buffer)

Producers put items into a buffer of fixed size N, consumers take them out. Producers must block when the buffer is full, consumers must block when it is empty, and the buffer itself must not be corrupted.

The textbook semaphore solution uses three semaphores: \`empty\` counts free slots (starts at N), \`full\` counts filled slots (starts at 0), and a mutex protects the buffer.
\`\`\`python
import threading
from collections import deque

N = 5
buf = deque()
empty = threading.Semaphore(N)   # free slots
full = threading.Semaphore(0)    # filled slots
mutex = threading.Lock()

def producer(items):
    for item in items:
        empty.acquire()          # wait for a free slot
        with mutex:
            buf.append(item)
        full.release()           # one more filled slot

def consumer(count, out):
    for _ in range(count):
        full.acquire()           # wait for an item
        with mutex:
            item = buf.popleft()
        empty.release()          # one more free slot
        out.append(item)
\`\`\`
The order matters. If a producer took the mutex first and then waited on \`empty\` while the buffer was full, it would sleep while holding the mutex, no consumer could get in to free a slot, and everything would deadlock. Always wait on the counting semaphore first, then take the mutex.

In real Python code you would just use \`queue.Queue(maxsize=N)\`, which is a thread safe bounded blocking queue already. Interviewers still want to see you build one (see the concurrency in practice lesson for the condition variable version).

Readers writers

Many threads read shared data and some write it. Any number of readers can be inside together, but a writer needs exclusive access. The first readers writers solution counts readers: the first reader in locks out writers, the last reader out lets them back in.
\`\`\`python
class RWLock:
    def __init__(self):
        self.readers = 0
        self.count_lock = threading.Lock()   # protects the counter
        self.write_lock = threading.Lock()   # held by a writer, or by the group of readers

    def acquire_read(self):
        with self.count_lock:
            self.readers += 1
            if self.readers == 1:            # first reader blocks writers
                self.write_lock.acquire()

    def release_read(self):
        with self.count_lock:
            self.readers -= 1
            if self.readers == 0:            # last reader lets writers in
                self.write_lock.release()

    def acquire_write(self):
        self.write_lock.acquire()

    def release_write(self):
        self.write_lock.release()
\`\`\`
The catch is that this is reader preferring. As long as readers keep arriving, the count never reaches zero and writers starve. The writer preferring variant makes new readers wait once a writer is queued (then readers can starve). A fair version uses a turnstile lock that every thread passes through in arrival order. Notice that a plain \`threading.Lock\` can be released by a thread that did not acquire it, which this code relies on (the last reader may not be the first). In Python that is allowed. An owning mutex would not permit it.

Dining philosophers

Five philosophers sit at a round table with one fork between each pair. To eat, a philosopher needs both the left and right fork. If every philosopher picks up the left fork at the same moment, each waits forever for the right one. That is a deadlock with a perfect circular wait.

Fixes, each breaking one deadlock condition:
- Resource ordering: number the forks and always pick up the lower numbered one first. Philosopher 4 needs forks 4 and 0, so it reaches for 0 first, and the cycle cannot form. This is the standard answer.
- Limit the table: allow at most 4 philosophers to try at once (a semaphore initialized to 4). At least one of them can always get both forks.
- Take both or neither: pick up forks only inside a single lock, or release the left fork if the right one is busy and retry (careful, naive retry can turn into livelock).
- Asymmetry: odd philosophers pick left first, even ones pick right first.
\`\`\`python
forks = [threading.Lock() for _ in range(5)]

def philosopher(i, meals):
    left, right = i, (i + 1) % 5
    first, second = min(left, right), max(left, right)   # global order breaks the cycle
    for _ in range(meals):
        with forks[first]:
            with forks[second]:
                pass   # eat
\`\`\`
Deadlock freedom is not the whole story. A correct solution should also avoid starvation, so no philosopher is passed over forever.`,
    },
    {
      id: 'os-deadlock',
      title: 'Deadlock: Coffman conditions, prevention, Banker\'s algorithm, detection',
      minutes: 15,
      body: `A deadlock is a set of processes where each one is waiting for a resource held by another process in the set, so none of them can ever proceed. Two threads, two locks: thread 1 holds A and wants B, thread 2 holds B and wants A.

The four Coffman conditions

A deadlock can only happen if all four hold at the same time.
- Mutual exclusion: the resource can be held by only one process at a time.
- Hold and wait: a process holds at least one resource while waiting for another.
- No preemption: a resource cannot be taken away, only released voluntarily.
- Circular wait: there is a cycle P0 waits for P1, P1 waits for P2, and so on back to P0.

They are necessary conditions. Break any one and deadlock is impossible.

Resource allocation graph

Draw processes as circles and resources as boxes, with dots for instances. An edge from a process to a resource is a request. An edge from a resource to a process is an assignment.
- No cycle means no deadlock.
- A cycle with only single instance resources means deadlock.
- A cycle with multi instance resources means maybe. Another process outside the cycle might release an instance and break it. For single instance resources you can collapse the graph into a wait for graph (process to process) and look for a cycle.

Four ways to handle deadlock

Prevention: design so one condition can never hold.
- Mutual exclusion: make resources shareable where possible (read only files). Usually not possible for locks.
- Hold and wait: request everything up front, or release everything before asking for more. Wastes resources and can starve.
- No preemption: if a request cannot be granted, release what you hold and retry later (\`lock.acquire(timeout=...)\` and back off). Works for things with savable state like CPU registers, not for printers.
- Circular wait: impose a global order on resources and always acquire in that order. This is the practical one. Lock accounts by account id, lock forks by number.

Avoidance: let the system look ahead and refuse any request that could lead to deadlock. Each process declares its maximum need up front, and the system only grants requests that keep it in a safe state. The algorithm is Banker's.

Detection and recovery: let deadlocks happen, detect them by finding a cycle in the wait for graph (or with a Banker's style detection algorithm for multi instance resources), then recover by killing processes (all in the cycle, or one at a time until it breaks), preempting resources, or rolling back to a checkpoint. Databases do exactly this: they detect a cycle among transactions and abort one as the victim.

Ignore it: the ostrich algorithm. Most general purpose OSes do not prevent deadlock among user processes. They assume it is rare and leave it to the programmer. That is a fair answer to "what does Linux do".

Banker's algorithm, worked

A safe state is one where there is at least one order (a safe sequence) in which every process can get its maximum need, finish, and return everything. Unsafe does not mean deadlocked, it means deadlock is possible if processes ask for their maximum.

Five processes, three resource types with 10 A, 5 B and 7 C in total.
\`\`\`text
        Allocation   Max       Need = Max - Allocation
        A  B  C      A  B  C   A  B  C
P0      0  1  0      7  5  3   7  4  3
P1      2  0  0      3  2  2   1  2  2
P2      3  0  2      9  0  2   6  0  0
P3      2  1  1      2  2  2   0  1  1
P4      0  0  2      4  3  3   4  3  1

Available = Total - sum(Allocation) = (10,5,7) - (7,2,5) = (3,3,2)
\`\`\`
Safety check: start with Work = Available. Repeatedly find a process whose Need fits in Work, pretend it runs to completion, and add its Allocation back to Work.
\`\`\`text
Work (3,3,2)   P0 needs (7,4,3)  no     P1 needs (1,2,2)  yes  -> Work (5,3,2)
Work (5,3,2)   P2 needs (6,0,0)  no     P3 needs (0,1,1)  yes  -> Work (7,4,3)
Work (7,4,3)   P4 needs (4,3,1)  yes                           -> Work (7,4,5)
Work (7,4,5)   P0 needs (7,4,3)  yes                           -> Work (7,5,5)
Work (7,5,5)   P2 needs (6,0,0)  yes                           -> Work (10,5,7)
\`\`\`
Every process finished, so the state is safe and one safe sequence is P1, P3, P4, P0, P2. Safe sequences are not unique (P3, P1, P4, P2, P0 also works). Work always ends at the total, which is a nice check on your arithmetic.

Handling a request. Suppose P1 asks for (1,0,2).
- Check request is at most Need: (1,0,2) is within (1,2,2). Otherwise it is an error, the process lied about its max.
- Check request is at most Available: (1,0,2) is within (3,3,2). Otherwise P1 must wait.
- Pretend to grant it: Available becomes (2,3,0), P1's Allocation (3,0,2), P1's Need (0,2,0). Run the safety check. P1, P3, P4, P0, P2 still works, so grant it.

Now P0 asks for (0,2,0). It fits in Available (2,3,0), but pretending to grant it leaves Available at (2,1,0), and no process's Need fits in that (P1 needs 2 B, P3 needs 1 C). The state would be unsafe, so P0 must wait even though the resources physically exist. That is the key idea of avoidance.

The downside is why Banker's is rare in practice: processes must declare maximum needs ahead of time, the number of processes must be fixed, and each request costs O(m times n squared) for m resource types and n processes.

Livelock and starvation
- Livelock: threads are not blocked, they keep running and reacting to each other, but no one makes progress. Two people in a hallway who both step aside the same way, forever. In code: two threads that each grab a lock, see the other lock is taken, release, and retry in perfect sync. Fix with randomized backoff.
- Starvation: one process waits indefinitely while others keep making progress (a low priority job, a writer behind endless readers). Fix with aging or fair queuing.
- Deadlock: nobody in the set makes progress, and everyone is blocked.`,
    },
    {
      id: 'os-memory',
      title: 'Memory management: fragmentation, paging, page tables, TLB, segmentation',
      minutes: 14,
      body: `Programs use logical (virtual) addresses. The hardware memory management unit (MMU) translates every one into a physical address on the fly. That indirection is what lets the OS put a process anywhere in RAM, protect processes from each other, and give each one the illusion of its own memory.

Contiguous allocation

The simplest scheme gives each process one contiguous block of physical memory, checked by a base register (where it starts) and a limit register (how big it is). To place a new process in the free holes:
- First fit: take the first hole big enough. Fast and works well in practice.
- Best fit: take the smallest hole big enough. Leaves tiny useless slivers.
- Worst fit: take the largest hole. Usually the worst of the three.

The problem is fragmentation.
- External fragmentation: enough free memory exists in total, but it is scattered in holes too small to use. Say 30 MB is free in three 10 MB holes and you need 15 MB. Compaction (sliding processes together) fixes it but is expensive. With first fit, the textbook 50 percent rule says about another half as many blocks are lost to fragmentation as are allocated.
- Internal fragmentation: memory wasted inside an allocated block because allocations come in fixed sizes. Ask for 13 KB from an allocator that hands out 16 KB chunks and 3 KB is wasted inside your chunk.

Paging

Paging removes external fragmentation completely. Split virtual memory into fixed size pages and physical memory into frames of the same size (commonly 4 KB). Any page can go in any free frame, so a process's memory no longer needs to be contiguous.

A virtual address splits into a page number and an offset. With 4 KB pages the offset is the low 12 bits (2^12 = 4096). The MMU looks up the page number in the page table, gets the frame number, and glues the same offset onto it.
\`\`\`text
virtual address 0x3A7F, page size 4 KB (0x1000)
page   = 0x3A7F // 0x1000 = 0x3
offset = 0x3A7F %  0x1000 = 0xA7F
page table says page 3 -> frame 7
physical = 7 * 0x1000 + 0xA7F = 0x7A7F
\`\`\`
A page table entry holds the frame number plus bits: valid (is it in memory), protection (read, write, execute), user or kernel only, dirty (written since loaded), and referenced or accessed (touched recently, used by page replacement).

Paging still has internal fragmentation, on average half a page per memory region, because the last page is rarely full.

Page table size and multi level tables

A flat page table gets huge. With 32 bit addresses and 4 KB pages there are 2^20 pages, and at 4 bytes per entry that is 4 MB of page table per process, almost all of it describing unused addresses. With 64 bit addresses a flat table is impossible.

A multi level page table pages the page table itself. Classic 32 bit x86 splits the address 10 / 10 / 12: the top 10 bits index a page directory, the next 10 index a page table, and 12 bits are the offset. Inner tables only exist for regions actually in use, so a small process needs a few KB of tables instead of 4 MB. x86-64 uses four levels (9 / 9 / 9 / 9 / 12 for 48 bit addresses) and newer chips support five. The cost: a lookup now needs several memory reads, one per level. Other designs include inverted page tables (one entry per physical frame, searched by hash) and hashed page tables.

TLB

Walking a page table on every access would make every memory access several times slower. The translation lookaside buffer (TLB) is a small, very fast cache inside the MMU that holds recent page to frame translations, typically tens to a few thousand entries. Because programs have locality, hit rates are often above 99 percent.

Effective access time, a common calculation:
\`\`\`text
memory access = 100 ns, TLB lookup time negligible, one level page table
hit:  100 ns (one access for the data)
miss: 200 ns (one for the page table entry, one for the data)

80% hit rate: 0.80 * 100 + 0.20 * 200 = 120 ns
99% hit rate: 0.99 * 100 + 0.01 * 200 = 101 ns
\`\`\`
On a context switch the TLB entries belong to the old address space. Either the TLB is flushed (and the new process starts with misses), or each entry is tagged with an address space id so entries from different processes can coexist. That is part of why process switches cost more than thread switches. Huge pages (2 MB or 1 GB) help big programs by covering more memory per TLB entry.

Segmentation

Segmentation divides memory by meaning instead of fixed size: a code segment, a data segment, a stack segment, a heap segment, each of variable length. An address is a segment number plus an offset, checked against that segment's base and limit in a segment table.
- Pros: matches how programmers think, and protection and sharing are natural per segment (code read only and shared, stack not executable).
- Cons: variable sized segments bring back external fragmentation.
- Segmentation with paging combines them: segments for logical structure, each paged underneath. Old x86 did this. Modern x86-64 mostly uses a flat model where segmentation is vestigial (the FS and GS registers survive for thread local storage), and protection is done with page bits.

Paging vs segmentation in one line: paging uses fixed size chunks invisible to the programmer and has no external fragmentation, segmentation uses variable size logical chunks visible to the programmer and suffers external fragmentation.`,
    },
    {
      id: 'os-vm',
      title: 'Virtual memory: page faults, replacement, Belady, thrashing',
      minutes: 15,
      body: `Virtual memory separates the memory a program sees from the physical RAM behind it. Each process gets a large private address space, and the OS keeps only the pages actually in use in RAM, with the rest on disk or not allocated at all.

Why it is worth the complexity:
- Programs can be bigger than physical memory, and more programs fit in RAM at once.
- Isolation: a process can only reach pages mapped in its own table.
- Every process can use the same layout (code at the same address), which keeps compilers and linkers simple.
- Sharing: one physical copy of libc mapped into every process.
- Tricks: copy on write fork, memory mapped files, lazy allocation (a 1 GB \`malloc\` costs nothing until you touch the pages).

Demand paging

Pages are loaded only when first touched, not when the program starts. A page not in memory has its valid bit cleared in the page table.

A page fault, step by step:
- The program touches an address. The MMU finds the page table entry invalid and raises a page fault exception. The CPU switches to the kernel.
- The kernel checks whether the address is legal, meaning inside one of the process's memory regions with the right permission. If not, it is a real bug and the process gets \`SIGSEGV\`.
- If legal, find a free frame. If none is free, pick a victim page with the replacement algorithm. If the victim is dirty, write it back to disk first. Update the victim's page table entry to invalid.
- Schedule a disk read of the needed page into the frame. The process blocks, and the CPU runs someone else meanwhile.
- When the read completes, update the page table entry with the frame number and set the valid bit.
- Return from the fault and restart the instruction that faulted. This time it succeeds, and the program never knows anything happened.

A minor (soft) fault is one where the page is already in RAM and just needs mapping (a shared library page another process loaded, or the first touch of a fresh zeroed page). A major (hard) fault needs disk I/O and is thousands of times slower.

Why the fault rate must be tiny:
\`\`\`text
memory access 200 ns, page fault service time 8 ms = 8,000,000 ns
EAT = (1 - p) * 200 + p * 8,000,000

p = 1 / 1000:  0.999 * 200 + 8000 = 8199.8 ns, about 8.2 microseconds
\`\`\`
One fault per thousand accesses makes memory about 40 times slower. To stay within 10 percent of RAM speed you need fewer than about one fault per 400,000 accesses.

Page replacement

When memory is full, which page do we evict? The goal is the fewest faults.
- FIFO: evict the page that has been in memory longest. Simple, but it can throw out a heavily used page just because it is old.
- Optimal (Belady's MIN, OPT): evict the page that will not be used for the longest time in the future. Provably the fewest faults, but impossible in practice since it needs to see the future. Used as the yardstick.
- LRU: evict the page that has gone unused the longest. Uses the recent past as a guess about the future, and works well because of locality. Exact LRU needs a timestamp or list update on every memory access, too expensive in hardware.
- Clock (second chance): the practical LRU approximation. Frames sit in a circle with a reference bit the hardware sets on access. The clock hand sweeps: if the bit is 1, clear it and move on (a second chance), if 0, evict. Enhanced versions also prefer clean pages over dirty ones, since a dirty victim needs a write.

Worked example: reference string 7 0 1 2 0 3 0 4 2 3 with 3 frames. F means fault.
\`\`\`text
FIFO (evict oldest)         LRU (evict least recent)    OPT (evict used furthest)
7  [7]        F             7  [7]        F             7  [7]        F
0  [7 0]      F             0  [7 0]      F             0  [7 0]      F
1  [7 0 1]    F             1  [7 0 1]    F             1  [7 0 1]    F
2  [2 0 1]    F  out 7      2  [2 0 1]    F  out 7      2  [2 0 1]    F  out 7
0  [2 0 1]    hit           0  [2 0 1]    hit           0  [2 0 1]    hit
3  [2 3 1]    F  out 0      3  [2 0 3]    F  out 1      3  [2 0 3]    F  out 1
0  [2 3 0]    F  out 1      0  [2 0 3]    hit           0  [2 0 3]    hit
4  [4 3 0]    F  out 2      4  [4 0 3]    F  out 2      4  [2 4 3]    F  out 0
2  [4 2 0]    F  out 3      2  [4 0 2]    F  out 3      2  [2 4 3]    hit
3  [4 2 3]    F  out 0      3  [4 3 2]    F  out 0      3  [2 4 3]    hit
faults: 9                   faults: 8                   faults: 6
\`\`\`
Look at the reference to 3 in the sixth step. FIFO evicts 0 because it arrived before 1, even though 0 was just used, and pays for it on the very next reference. LRU evicts 1 because 1 is the least recently used. At the reference to 4, OPT looks ahead: 2 and 3 are needed soon and 0 never again in this string, so 0 goes.

On the textbook string 7 0 1 2 0 3 0 4 2 3 0 3 2 1 2 0 1 7 0 1 with 3 frames the counts are FIFO 15, LRU 12, OPT 9. Worth remembering as a sanity check.

Belady's anomaly

You would expect more frames to mean fewer faults. With FIFO that is not always true. The reference string 1 2 3 4 1 2 5 1 2 3 4 5 gives 9 faults with 3 frames but 10 faults with 4 frames.

LRU and OPT never show the anomaly. They are stack algorithms: the set of pages kept with n frames is always a subset of the pages kept with n plus 1 frames, so adding a frame can only remove faults. FIFO does not have that property.

Thrashing

Thrashing is when a system spends more time paging than doing work. Processes do not have enough frames for the pages they are actively using, so every fault evicts a page that is needed again almost immediately, which causes another fault, and so on. CPU utilization collapses because everyone is waiting on the disk. Old schedulers made it worse: they saw low CPU use and admitted more processes, which took more frames away.

The working set of a process is the set of pages it referenced in the last Δ references (a window). It approximates the pages it needs right now. If the sum of all working sets exceeds physical memory, the system will thrash.

How to fix or prevent it:
- Working set model: only run a process if its whole working set fits. Otherwise suspend (swap out) some process entirely.
- Page fault frequency control: if a process faults too often, give it more frames. If it faults rarely, take some away. If no frames are free, suspend a process.
- Lower the degree of multiprogramming, add RAM, or fix the program's locality (for example, iterate a 2D array in row order, not column order).`,
    },
    {
      id: 'os-ipc',
      title: 'Interprocess communication: pipes, queues, shared memory, sockets, signals',
      minutes: 11,
      body: `Processes have separate address spaces, so they cannot just share variables. IPC is the set of ways the OS lets them talk. There are two basic models: message passing (the kernel copies data from one process to another) and shared memory (the kernel maps the same physical pages into both, then gets out of the way).

Pipes
- An anonymous pipe is a one way byte stream with a read end and a write end, created with \`pipe()\`. It only works between related processes, because the child inherits the descriptors across \`fork\`. The shell's \`ls | grep py\` is a pipe.
- The kernel buffers data (64 KB by default on Linux). A writer blocks when the buffer is full, a reader blocks when it is empty. When all writers close, the reader sees end of file.
- For two way traffic you need two pipes.
- A named pipe (FIFO), made with \`mkfifo\`, has a name in the file system, so unrelated processes can open it.
- It is a byte stream, so message boundaries are not preserved. Two writes of 10 bytes can be read as one 20 byte read.

Message queues
- The kernel keeps a queue of discrete messages (POSIX \`mq_open\`, or the older System V queues). Boundaries are preserved, messages can have priorities, and sender and receiver do not need to be related or running at the same time.
- Each message is copied into the kernel and out again, so it is slower than shared memory for bulk data.

Shared memory
- Two processes map the same physical memory (POSIX \`shm_open\` plus \`mmap\`, or \`multiprocessing.shared_memory\` in Python). After setup, reads and writes are plain memory accesses with no system calls and no copying, which makes it the fastest IPC.
- The catch is that the OS gives you no synchronization. You must add it yourself, with a semaphore or a lock that lives in the shared region, or you get races between processes just like between threads.

Sockets
- The general purpose option. Unix domain sockets connect processes on the same machine through a file system path and are faster than TCP over localhost. TCP and UDP sockets work across machines too.
- Bidirectional and works between unrelated processes. This is how a web app talks to its database and how Docker's CLI talks to its daemon.

Signals
- A signal is a small asynchronous notification sent to a process, just a number with no payload. The process can run a handler, ignore it, or take the default action (often terminate).
- Ones to know: \`SIGINT\` (Ctrl C), \`SIGTERM\` (polite request to exit, what \`kill\` sends by default), \`SIGKILL\` (kill -9, cannot be caught, blocked or ignored), \`SIGSTOP\` (pause, also uncatchable), \`SIGCHLD\` (a child changed state, used to reap zombies), \`SIGSEGV\` (invalid memory access), \`SIGPIPE\` (wrote to a pipe with no reader), \`SIGHUP\` (terminal closed, often reused for "reload your config").
- Handlers run at unpredictable moments, so they should only call async signal safe functions and usually just set a flag. In Python, handlers always run in the main thread, between bytecodes.
- Graceful shutdown pattern: catch \`SIGTERM\`, finish the current work, close resources, exit. Orchestrators like Kubernetes send \`SIGTERM\`, wait a grace period, then send \`SIGKILL\`.

Also worth a mention: memory mapped files (\`mmap\` a file into two processes and both see changes) and higher level tools built on these, like Python's \`multiprocessing.Queue\`, which pickles objects and sends them through a pipe.

\`\`\`python
from multiprocessing import Process, Pipe

def worker(conn):
    conn.send(sum(range(10)))    # pickled and written to the pipe
    conn.close()

if __name__ == "__main__":
    parent_end, child_end = Pipe()
    p = Process(target=worker, args=(child_end,))
    p.start()
    print(parent_end.recv())     # 45
    p.join()
\`\`\`
Picking one: pipes for a simple parent child stream, message queues for discrete messages between unrelated processes, shared memory for large data where speed matters, sockets when it might need to cross machines, signals for simple event notifications like "stop" or "reload".`,
    },
    {
      id: 'os-fs',
      title: 'File systems and I/O: inodes, links, buffering, DMA, disk scheduling',
      minutes: 12,
      body: `Files, directories and inodes

On Unix style file systems (ext4, XFS and friends), each file is described by an inode. The inode holds everything about the file except its name:
- Type, permissions, owner, group.
- Size and timestamps (modified, accessed, changed).
- Link count: how many directory entries point to it.
- Pointers to the data blocks. Classic ext2 and ext3 use 12 direct pointers, then a single indirect, a double indirect and a triple indirect block, so small files are fast and huge files are still possible. ext4 uses extents (start block plus length) instead.

A directory is just a special file that maps names to inode numbers. Opening \`/home/me/notes.txt\` means reading the root directory to find \`home\`, reading that to find \`me\`, and so on, one lookup per path component.

Hard links vs soft links
- A hard link is a second directory entry pointing to the same inode (\`ln a b\`). Both names are equally real. The link count goes to 2. Deleting one name (\`rm\` actually calls \`unlink\`) just lowers the count. The data is freed only when the count hits 0 and no process still has the file open. Hard links cannot cross file systems (inode numbers are per file system), and you usually cannot hard link directories (it could create cycles).
- A soft (symbolic) link is a separate small file whose content is a path (\`ln -s a b\`). It has its own inode. It can point across file systems and to directories. If the target is deleted or moved, the link dangles and opening it fails.

A neat consequence: a process can keep reading a file after you \`rm\` it, because its open descriptor still references the inode. This is why disk space sometimes does not come back after deleting a huge log file until the process writing it restarts.

File descriptors

Each process has a file descriptor table (0 is stdin, 1 is stdout, 2 is stderr). Each entry points to a system wide open file entry that holds the current offset and mode, which points to the inode. After \`fork\`, parent and child share open file entries, so they share the offset. That is why two processes writing to an inherited descriptor do not overwrite each other.

Buffering and caching
- User space buffering: \`stdio\` in C and Python's \`io\` module collect small writes in a buffer and issue one \`write\` system call when it fills. Terminals are usually line buffered, files and pipes fully buffered.
- The page cache: the kernel keeps recently used file data in RAM. Reads that hit the cache never touch the disk. Writes usually just dirty pages in the cache and return (write back), and the kernel flushes them later.
- So \`write\` returning does not mean the data is on disk. Call \`fsync(fd)\` (Python \`os.fsync\`) when durability matters, as databases do before acknowledging a commit.
- Journaling file systems (ext4, NTFS) write a log of metadata changes before applying them, so a crash mid update can be recovered quickly instead of needing a full disk scan.

How devices transfer data
- Programmed I/O (polling): the CPU loops checking a status register and moves each word itself. Wastes CPU.
- Interrupt driven I/O: the device interrupts when it is ready. Better, but an interrupt per byte or word is still costly for fast devices.
- DMA (direct memory access): the CPU tells the DMA controller "copy this block between the device and this memory buffer" and goes off to do other work. The controller moves the whole block over the bus by itself and raises one interrupt when it is done. Disks, network cards and GPUs all use DMA.

Blocking, non-blocking and multiplexed I/O
- Blocking I/O: the call sleeps until data is ready. Simple, one thread per connection.
- Non-blocking I/O: the call returns right away with "would block" if nothing is ready.
- Multiplexing with \`select\`, \`poll\` or \`epoll\` (Linux) or \`kqueue\` (BSD and macOS): one thread asks the kernel "tell me which of these 10,000 sockets is ready". This is what asyncio's event loop sits on, and how nginx handles huge numbers of connections.

Disk scheduling, briefly

On a spinning disk, moving the head (seek time) dominates, so the order of requests matters. Example: head at cylinder 53, queue 98, 183, 37, 122, 14, 124, 65, 67, cylinders 0 to 199.
- FCFS: serve in order. 640 cylinders of movement.
- SSTF (shortest seek time first): always go to the nearest request. 236 cylinders, but far requests can starve.
- SCAN (elevator): sweep in one direction to the end, then reverse. Heading toward 0 first: 236 cylinders. LOOK is the same but turns around at the last request instead of the disk edge (208 here).
- C-SCAN: sweep in one direction only, then jump back to the start. More uniform wait times. C-LOOK is its turn at the last request version.

On SSDs there is no seek, so Linux usually uses a simple scheduler (\`none\` or \`mq-deadline\`) and the drive's own controller reorders internally.`,
    },
    {
      id: 'os-practice',
      title: 'Concurrency in practice for coding interviews',
      minutes: 14,
      body: `Interviewers at places like Amazon, Bloomberg and trading firms like to ask you to write concurrent code, not just define terms. LeetCode has a concurrency section too (Print in Order, Print FooBar Alternately, Building H2O, The Dining Philosophers). The same four or five patterns cover nearly all of it.

General habits that interviewers look for:
- Name the shared state, then name the lock that protects it.
- Keep critical sections short. Never do I/O or call unknown code while holding a lock.
- Use \`with lock:\` so the lock is released even when an exception is thrown.
- Wait on condition variables in a \`while\` loop.
- If you take more than one lock, say your lock order out loud.
- Reach for \`queue.Queue\`, \`concurrent.futures\` and \`threading.Event\` in real code, and say so, even if they ask you to build the primitive yourself.

Thread safe counter
\`\`\`python
import threading

class SafeCounter:
    def __init__(self):
        self._value = 0
        self._lock = threading.Lock()

    def increment(self):
        with self._lock:
            self._value += 1

    @property
    def value(self):
        with self._lock:
            return self._value

c = SafeCounter()
threads = [threading.Thread(target=lambda: [c.increment() for _ in range(100_000)])
           for _ in range(4)]
for t in threads: t.start()
for t in threads: t.join()
assert c.value == 400_000
\`\`\`
Follow ups: why lock the read too? So a reader never sees a value in the middle of an update and so the code stays correct on a free threaded Python or another language where reads of a large value are not atomic. For a hot counter under heavy contention, give each thread its own local count and sum at the end, so threads stop fighting over one lock.

Bounded blocking queue

A classic (LeetCode 1188, and a common Amazon and Bloomberg question). \`put\` blocks when full, \`take\` blocks when empty. Two condition variables share one lock, so producers and consumers wake only the side that can make progress.
\`\`\`python
import threading
from collections import deque

class BoundedBlockingQueue:
    def __init__(self, capacity):
        self.capacity = capacity
        self.items = deque()
        self.lock = threading.Lock()
        self.not_full = threading.Condition(self.lock)
        self.not_empty = threading.Condition(self.lock)

    def put(self, item):
        with self.not_full:
            while len(self.items) >= self.capacity:
                self.not_full.wait()
            self.items.append(item)
            self.not_empty.notify()

    def take(self):
        with self.not_empty:
            while not self.items:
                self.not_empty.wait()
            item = self.items.popleft()
            self.not_full.notify()
            return item

    def size(self):
        with self.lock:
            return len(self.items)
\`\`\`
Points to make: a \`deque\` gives O(1) pops from the left (a list's \`pop(0)\` is O(n)). The \`while\` loop handles spurious wakeups and the case where another consumer grabbed the item first. Follow ups you should be ready for: add a timeout (pass \`timeout\` to \`wait\` and track the deadline), add \`close()\` so blocked consumers wake up and exit, or say what changes with multiple producers (nothing, the code already supports them).

Deadlock free lock ordering

Transfer money between two accounts, each with its own lock. The naive version locks \`src\` then \`dst\`. If thread 1 transfers A to B while thread 2 transfers B to A, each grabs its first lock and waits forever for the second. Fix it by always locking in a global order, such as by account id.
\`\`\`python
class Account:
    def __init__(self, id, balance):
        self.id = id
        self.balance = balance
        self.lock = threading.Lock()

def transfer(src, dst, amount):
    if src is dst:
        return False
    first, second = (src, dst) if src.id < dst.id else (dst, src)
    with first.lock:
        with second.lock:
            if src.balance < amount:
                return False
            src.balance -= amount
            dst.balance += amount
            return True
\`\`\`
This breaks the circular wait condition. Two alternatives worth mentioning: try locks with timeout and back off (breaks no preemption, but watch for livelock), or a single global lock (simple and correct, but kills parallelism).

Ordering threads with events

"Three threads call first, second and third in any order. Make them print in order." An \`Event\` is a one shot flag that threads can wait on.
\`\`\`python
class Foo:
    def __init__(self):
        self.first_done = threading.Event()
        self.second_done = threading.Event()

    def first(self, print_first):
        print_first()
        self.first_done.set()

    def second(self, print_second):
        self.first_done.wait()
        print_second()
        self.second_done.set()

    def third(self, print_third):
        self.second_done.wait()
        print_third()
\`\`\`
For alternation (FooBar, odd and even printers), use two semaphores that hand a turn back and forth: one starts at 1, the other at 0, and each thread acquires its own and releases the other's.

How to test concurrent code: run it many times with many threads, add \`time.sleep(0)\` at suspicious points to force interleavings, assert invariants (total money is constant, every item is consumed exactly once), and always \`join\` with a timeout so a deadlock shows up as a failure instead of a hang.`,
    },
  ],
  qa: [
    {
      id: 'os-qa-what-os',
      lesson: 'os-intro',
      level: 1,
      q: 'What does an operating system actually do?',
      a: 'It does three things. It manages and shares hardware between programs (CPU time through scheduling, memory through virtual memory, disks and network through drivers). It protects programs from each other and the hardware from programs, using user and kernel mode and separate address spaces. And it provides abstractions like processes, files and sockets so programs never deal with raw hardware. A good short phrase is resource manager plus protection plus abstraction.',
    },
    {
      id: 'os-qa-user-kernel',
      lesson: 'os-intro',
      level: 1,
      q: 'What is the difference between user mode and kernel mode, and why have both?',
      a: 'The CPU has a mode bit. In kernel mode code can run any instruction and touch any memory, in user mode it cannot run privileged instructions like talking to devices, changing page tables or disabling interrupts. The kernel runs in kernel mode and every application runs in user mode. The point is protection: a buggy or malicious program can only hurt itself, because any attempt at a privileged action traps into the kernel, which can refuse it or kill the program.',
      follow: { q: 'How does a user program get into kernel mode legitimately?', a: 'Only through controlled entry points: a system call (the `syscall` instruction), an exception like a page fault, or a hardware interrupt. Each jumps to a kernel handler chosen by the kernel, so user code can never pick where in the kernel it lands.' },
    },
    {
      id: 'os-qa-syscall',
      lesson: 'os-intro',
      level: 2,
      q: 'What is a system call? Walk me through what happens when a program calls read().',
      a: 'A system call is the interface for asking the kernel to do something privileged. The program calls the libc wrapper `read`, which puts the system call number and arguments in registers and executes the `syscall` instruction. The CPU switches to kernel mode and jumps to the kernel entry point, which saves registers, dispatches through the system call table, validates that the buffer belongs to the process, and does the read (from the page cache, or by starting disk I/O and blocking the process). The result goes in a register and the CPU returns to user mode right after the instruction.',
      follow: { q: 'Is a system call the same as a context switch?', a: 'No. A system call is a mode switch, the same process keeps running but in kernel mode. A context switch only happens if the call blocks or the scheduler decides to run someone else on the way out.' },
    },
    {
      id: 'os-qa-interrupt-trap',
      lesson: 'os-intro',
      level: 2,
      q: 'What is the difference between an interrupt, a trap and an exception?',
      a: 'An interrupt is asynchronous and comes from hardware, like the timer, a disk finishing a read or a packet arriving, and is unrelated to the current instruction. A trap is synchronous and intentional, the program executes an instruction like `syscall` to request a kernel service. An exception is synchronous and accidental, like divide by zero or a page fault, caused by the instruction that just ran. All three save state, switch to kernel mode and jump to a handler from the interrupt vector table, and the timer interrupt in particular is what makes preemptive scheduling possible.',
    },
    {
      id: 'os-qa-mono-micro',
      lesson: 'os-intro',
      level: 2,
      q: 'Monolithic kernel vs microkernel?',
      a: 'In a monolithic kernel, everything (scheduler, memory, file systems, drivers, networking) runs in kernel mode in one address space, so internal calls are fast function calls but any driver bug can crash the whole system. A microkernel keeps only the essentials like IPC, scheduling and address spaces in the kernel and runs drivers and file systems as user space servers that communicate by messages. That gives isolation, restartable drivers and a small trusted core, at the cost of IPC overhead. QNX and seL4 are microkernels.',
      follow: { q: 'Which one is Linux, and what about Windows and macOS?', a: 'Linux is monolithic with loadable kernel modules. Windows NT and macOS XNU are usually called hybrid, designed with microkernel ideas but running most services in kernel mode for performance.' },
    },
    {
      id: 'os-qa-program-process',
      lesson: 'os-process',
      level: 1,
      q: 'What is the difference between a program and a process?',
      a: 'A program is passive, an executable file sitting on disk. A process is a program in execution, an active thing with its own address space (text, data, heap, stack), registers and program counter, open files and a PCB in the kernel. One program can be running as many processes at once, like several terminals each running bash, and they share the read only code pages but have separate data.',
    },
    {
      id: 'os-qa-layout',
      lesson: 'os-process',
      level: 1,
      q: 'Describe the memory layout of a process.',
      a: 'From low addresses to high: the text segment with read only machine code, the data segment with initialized globals and statics, BSS with uninitialized globals that get zeroed, then the heap which grows upward for dynamic allocation. Near the top is the stack, which grows downward with one frame per function call holding locals and return addresses, and between heap and stack sits the mmap region for shared libraries and mapped files. Kernel memory is mapped above all of that but is inaccessible from user mode.',
      follow: { q: 'In C, where do a global, a local variable, and the memory returned by malloc live?', a: 'An initialized global is in data (uninitialized in BSS), a local variable is on the stack, and malloc memory is on the heap, while the pointer variable holding it is wherever that variable was declared, usually the stack.' },
    },
    {
      id: 'os-qa-pcb',
      lesson: 'os-process',
      level: 1,
      q: 'What is a PCB and what does it contain?',
      a: 'The process control block is the kernel data structure that represents a process (Linux calls it `task_struct`). It holds the pid and parent pid, the process state, the saved CPU context (program counter, stack pointer, registers) used when the process is switched out, scheduling information like priority, memory management info like the page table pointer, the open file descriptor table, and signal and accounting information. On a context switch the kernel saves into one PCB and restores from another.',
    },
    {
      id: 'os-qa-states',
      lesson: 'os-process',
      level: 2,
      q: 'What are the process states and the transitions between them?',
      a: 'New, ready, running, waiting (blocked) and terminated. New goes to ready when admitted, ready goes to running when the scheduler dispatches it, running goes back to ready on a timer interrupt or preemption, running goes to waiting when it makes a blocking call like reading from disk, waiting goes to ready when that event completes, and running goes to terminated on exit. A process in waiting cannot use the CPU even if a core is idle.',
      follow: { q: 'Can a process go directly from waiting to running?', a: 'No. When the I/O completes it becomes ready and has to be picked by the scheduler. Similarly, ready to waiting is impossible because only a running process can make the call that blocks.' },
    },
    {
      id: 'os-qa-context-switch',
      lesson: 'os-process',
      level: 2,
      q: 'What happens during a context switch?',
      a: 'The kernel is entered, either by a timer interrupt or because the current process blocked. It saves the running process\'s registers, program counter and stack pointer into its PCB and updates its state. The scheduler picks the next process, the kernel switches the address space by loading that process\'s page table base register (which may flush the TLB), restores its registers from its PCB and returns to user mode where it resumes. The direct cost is a few microseconds at most, but the indirect cost of cold caches and TLB is often bigger, and no useful work happens during the switch.',
      follow: { q: 'Why is switching between threads of the same process cheaper?', a: 'Threads share the address space, so there is no page table switch and no TLB flush, and the caches still hold useful shared data. Only the registers and stack pointer change.' },
    },
    {
      id: 'os-qa-fork',
      lesson: 'os-fork',
      level: 2,
      q: 'How does fork() work?',
      a: 'fork creates a new child process that is a near exact copy of the parent: same code, a copy of the address space, the same open file descriptors and the same position in the program. It returns twice, 0 in the child and the child\'s pid in the parent (or -1 on failure), which is how each side knows which one it is. Modern kernels use copy on write, so parent and child share physical pages marked read only and a page is only copied when one of them writes to it. Usually the child then calls exec to load a different program, while the parent calls wait to collect its exit status.',
      follow: { q: 'What is copy on write and why does it matter for fork?', a: 'Instead of copying all memory at fork time, pages are shared and marked read only, and the first write to a page triggers a fault that copies just that page. Since most forks are followed by exec, which throws the memory away, this avoids copying almost everything.' },
    },
    {
      id: 'os-qa-fork-exec',
      lesson: 'os-fork',
      level: 2,
      q: 'What is the difference between fork and exec, and why are they separate?',
      a: 'fork creates a new process that runs the same program, exec replaces the program running in the current process with a new one, keeping the pid and open file descriptors. exec does not return on success because the calling code is gone. They are separate so the child can set up its environment in between, like redirecting stdout to a file, closing descriptors or wiring up a pipe, and that is exactly how the shell implements `cmd > file` and `a | b`.',
    },
    {
      id: 'os-qa-zombie',
      lesson: 'os-fork',
      level: 2,
      q: 'What is a zombie process? What is an orphan?',
      a: 'A zombie is a process that has exited but whose parent has not yet called wait to read its exit status. The kernel has freed its memory but keeps a small process table entry with the pid and status, so it shows as Z or defunct in ps. An orphan is the opposite, a process still running whose parent has exited, and it gets re-parented to init (pid 1) or a subreaper, which will reap it when it finishes. A few zombies are harmless, but a parent that never reaps can leak thousands and exhaust the pid space.',
      follow: { q: 'How do you get rid of a zombie?', a: 'You cannot kill it, since it is already dead and kill -9 does nothing. Fix or signal the parent so it calls wait (often in a SIGCHLD handler), or kill the parent so init adopts the zombie and reaps it immediately.' },
    },
    {
      id: 'os-qa-run-program',
      lesson: 'os-fork',
      level: 3,
      q: 'What happens, end to end, when you type ./a.out in a shell and press Enter?',
      a: 'The shell reads and parses the line, then calls fork to create a child. The child calls exec, and the kernel checks permissions, reads the ELF header, sets up a new address space by mapping the text and data segments, sets up the stack with argc, argv and the environment, and if the binary is dynamically linked starts the dynamic loader, which maps shared libraries like libc. Execution begins at `_start`, which initializes the C runtime and calls `main`, and pages are loaded lazily through page faults as code and data are touched. When main returns, exit flushes stdio buffers and the kernel frees the process\'s resources, leaving a zombie until the shell, which was blocked in waitpid, reaps it and prints the next prompt.',
      follow: { q: 'Where do system calls and the scheduler show up in that story?', a: 'fork, execve, mmap, read and write and exit_group are all system calls along the way, and the shell is in the waiting state during waitpid while the scheduler runs the child and others in between.' },
    },
    {
      id: 'os-qa-process-thread',
      lesson: 'os-threads',
      level: 1,
      q: 'What is the difference between a process and a thread?',
      a: 'A process is an independent program in execution with its own address space and resources. A thread is a unit of execution within a process, and threads of the same process share code, heap, globals and open files, while each has its own stack, registers and program counter. Threads are cheaper to create and switch and can communicate through shared memory, but that sharing brings race conditions, and one thread crashing kills the whole process. Processes are isolated, so a crash stays contained, but they need IPC to talk.',
      follow: { q: 'When would you choose processes over threads?', a: 'When isolation matters (Chrome tabs, a worker that might crash), when you need security boundaries, or in Python when the work is CPU bound and the GIL would serialize threads.' },
    },
    {
      id: 'os-qa-thread-share',
      lesson: 'os-threads',
      level: 1,
      q: 'What do threads in the same process share, and what is private to each thread?',
      a: 'They share the address space, so the code, global variables and the heap, plus open file descriptors, the current directory, signal handlers and the pid. Each thread has its own thread id, program counter, register set, stack and thread local storage, and its own signal mask. Because the stack is private, local variables are safe by default, while anything on the heap or global needs synchronization when shared.',
    },
    {
      id: 'os-qa-user-kernel-threads',
      lesson: 'os-threads',
      level: 2,
      q: 'User level threads vs kernel level threads?',
      a: 'User level threads are managed by a runtime library and the kernel only sees one thread, so creating and switching them is very fast, but a blocking system call blocks every thread and they cannot run on multiple cores. Kernel threads are known to the kernel, so they can run in parallel and a blocking call only blocks that one thread, but every create and switch goes through the kernel. Linux and Windows map each user thread to a kernel thread (one to one), while runtimes like Go multiplex many goroutines onto a few OS threads (many to many).',
    },
    {
      id: 'os-qa-gil',
      lesson: 'os-threads',
      level: 2,
      q: 'What is the GIL in Python and how does it affect concurrency?',
      a: 'The global interpreter lock is a mutex in CPython that lets only one thread execute Python bytecode at a time. It simplifies memory management (reference counting) inside the interpreter. As a result, CPU bound pure Python code does not speed up with threads, but I/O bound code does, because the GIL is released while a thread blocks on I/O and in many C extensions like NumPy. So use threads for I/O, multiprocessing for CPU bound work, and note that Python 3.13 introduced an optional free threaded build without the GIL.',
      follow: { q: 'Does the GIL make Python code thread safe?', a: 'No. It protects the interpreter\'s internals, not your invariants. `x += 1` is several bytecodes and a switch can happen between the read and the write, so you still need locks around shared state.' },
    },
    {
      id: 'os-qa-thread-mp-async',
      lesson: 'os-threads',
      level: 2,
      q: 'When would you use threading vs multiprocessing vs asyncio in Python?',
      a: 'Threading is for I/O bound work with a moderate number of tasks, like downloading 50 files with a thread pool, and it works with ordinary blocking libraries. Multiprocessing is for CPU bound work, because each process has its own interpreter and GIL, at the cost of process startup and pickling data between processes. Asyncio is for very high numbers of concurrent I/O operations, like thousands of open sockets, on one thread with cooperative switching at each await. The catch with asyncio is that one blocking call stalls the whole event loop, so every library in the path must be async.',
    },
    {
      id: 'os-qa-sched-compare',
      lesson: 'os-sched',
      level: 2,
      q: 'Compare FCFS, SJF, SRTF, priority and round robin scheduling.',
      a: 'FCFS runs jobs in arrival order, is simple and starvation free, but suffers the convoy effect where short jobs wait behind a long one. SJF picks the shortest burst and gives optimal average waiting time among non-preemptive schedules, and SRTF is its preemptive version and optimal overall, but both need burst estimates and can starve long jobs. Priority scheduling runs the most important job first and can starve low priority jobs unless you add aging. Round robin gives each job a time slice in turn, so response time is good and no one starves, but average turnaround is often worse and it depends on picking a sensible quantum.',
      follow: { q: 'Why is SJF hard to use in practice?', a: 'The scheduler does not know how long the next CPU burst will be. Systems estimate it with an exponential average of previous bursts, and in practice MLFQ gets similar behavior without explicit estimates.' },
    },
    {
      id: 'os-qa-convoy',
      lesson: 'os-sched',
      level: 2,
      q: 'What is the convoy effect?',
      a: 'It is when one long CPU bound process holds the CPU under FCFS while many short or I/O bound processes pile up behind it. The short jobs\' waiting time explodes and the I/O devices sit idle, since the I/O bound processes cannot get the CPU to issue their next request. With bursts of 24, 3 and 3 arriving in that order the average wait is 17, but running the two short jobs first gives 3. Preemptive schedulers like round robin or SJF style ordering avoid it.',
    },
    {
      id: 'os-qa-quantum',
      lesson: 'os-sched',
      level: 2,
      q: 'How do you choose the time quantum for round robin?',
      a: 'It is a trade off. A very large quantum turns round robin into FCFS, so response time suffers. A very small one means a big fraction of CPU time goes to context switches, for example a 1 ms quantum with 0.1 ms switch cost wastes about 9 percent. The usual guideline is to make it longer than most CPU bursts (around 80 percent should finish within one slice) and much larger than the switch cost, which in practice means somewhere around 10 to 100 ms.',
    },
    {
      id: 'os-qa-mlfq',
      lesson: 'os-sched',
      level: 3,
      q: 'How does a multilevel feedback queue scheduler work, and why is it popular?',
      a: 'It has several ready queues at different priorities, often with longer quanta at lower levels. New jobs start at the top, a job that uses its full quantum is moved down because it looks CPU bound, and a job that blocks for I/O before its quantum ends stays at its level. To prevent starvation, all jobs are periodically boosted back to the top, and time used at a level is accounted in total so a job cannot game the scheduler by yielding just before the slice ends. It is popular because it approximates shortest job first and gives interactive jobs fast response without knowing burst times in advance.',
    },
    {
      id: 'os-qa-race',
      lesson: 'os-sync',
      level: 1,
      q: 'What is a race condition and how do you fix one?',
      a: 'A race condition is when multiple threads access shared data concurrently, at least one writes, and the result depends on the timing of the interleaving. The classic case is two threads doing `count += 1`, which is a read, an add and a write, so both can read the same old value and one update is lost. You fix it by making the critical section atomic, usually with a mutex around the read modify write, or by using an atomic operation or a thread safe structure like `queue.Queue`, or by not sharing the data at all (each thread keeps a local count and you combine at the end).',
      follow: { q: 'Is counter += 1 atomic in Python because of the GIL?', a: 'No. It compiles to separate load, add and store bytecodes, and the interpreter can switch threads between them. You may not see it fail often on recent CPython, but it is not guaranteed, so use a lock.' },
    },
    {
      id: 'os-qa-cs-reqs',
      lesson: 'os-sync',
      level: 2,
      q: 'What are the requirements for a correct solution to the critical section problem?',
      a: 'Mutual exclusion, meaning at most one thread is in the critical section at a time. Progress, meaning if no one is inside and some threads want in, one of them gets in without indefinite postponement, and threads outside cannot block the decision. Bounded waiting, meaning once a thread requests entry there is a limit on how many times other threads can enter before it, which rules out starvation. And the solution should not assume anything about relative thread speeds or the number of CPUs.',
    },
    {
      id: 'os-qa-mutex-sem',
      lesson: 'os-sync',
      level: 2,
      q: 'What is the difference between a mutex and a semaphore?',
      a: 'A mutex is a lock with ownership: one thread acquires it, does its critical section, and that same thread releases it. A semaphore is an integer counter with wait and signal, which can allow up to N threads in at once (a counting semaphore) and has no owner, so any thread can signal it. Use a mutex to protect shared data, and a semaphore to limit concurrency, like a pool of 10 database connections, or to signal between threads, like a producer telling a consumer an item is ready.',
      follow: { q: 'Then what is the difference between a mutex and a binary semaphore?', a: 'Both allow one holder, but the mutex has an owner and the binary semaphore does not. Ownership lets mutexes do priority inheritance, detect recursive locking and refuse unlocks from the wrong thread, while a binary semaphore can be released by a different thread, which makes it a signaling tool.' },
    },
    {
      id: 'os-qa-spin-mutex',
      lesson: 'os-sync',
      level: 2,
      q: 'Spinlock vs mutex, when would you use each?',
      a: 'A spinlock busy waits in a loop until the lock is free, while a blocking mutex puts the waiting thread to sleep and wakes it later. Spinning avoids two context switches, so it wins when the critical section is very short and the holder is running on another core. It is wasteful when locks are held long, and on a single core it is pointless since the holder cannot run while you spin. Kernels use spinlocks in places that cannot sleep, like interrupt handlers, and most real mutexes are adaptive, spinning briefly before sleeping.',
    },
    {
      id: 'os-qa-condvar',
      lesson: 'os-sync',
      level: 3,
      q: 'What is a condition variable, and why do you wait on it in a while loop?',
      a: 'A condition variable lets a thread sleep until some condition on shared state becomes true, always used together with a lock. Calling wait atomically releases the lock and puts the thread to sleep, and on wakeup it reacquires the lock before returning, and another thread changes the state and calls notify. You must recheck the condition in a while loop because wakeups can be spurious and because with Mesa semantics the signal is just a hint, another thread may get the lock first and consume the item. So the pattern is `with cond: while not ready: cond.wait()`.',
      follow: { q: 'Why must the release and sleep in wait be atomic?', a: 'If you unlocked and then slept as two steps, a notify could happen in the gap, the thread would miss it and sleep forever. Doing both atomically closes that lost wakeup window.' },
    },
    {
      id: 'os-qa-prio-inversion',
      lesson: 'os-sync',
      level: 3,
      q: 'What is priority inversion?',
      a: 'Priority inversion is when a high priority task waits on a lock held by a low priority task, and a medium priority task that does not need the lock preempts the low one. The high priority task is now effectively blocked by the medium one, which inverts the intended priorities, and the wait can be unbounded. The standard fix is priority inheritance: while the low task holds a lock the high task needs, it temporarily inherits the high priority, so the medium task cannot preempt it. Another fix is the priority ceiling protocol, where a lock raises its holder to a preset ceiling priority.',
      follow: { q: 'Do you know a real example?', a: 'The Mars Pathfinder lander in 1997 kept resetting because a low priority meteorological task held a bus mutex needed by a high priority task while medium tasks ran. Engineers enabled priority inheritance in VxWorks with a patch sent from Earth.' },
    },
    {
      id: 'os-qa-prodcons',
      lesson: 'os-sync-classic',
      level: 2,
      q: 'How do you solve the producer consumer problem?',
      a: 'Use a bounded buffer plus three synchronization objects: a counting semaphore `empty` starting at N for free slots, a counting semaphore `full` starting at 0 for filled slots, and a mutex for the buffer itself. The producer waits on empty, locks, adds the item, unlocks and signals full, and the consumer waits on full, locks, removes, unlocks and signals empty. The order matters, you must wait on the counting semaphore before taking the mutex, or a producer can sleep on a full buffer while holding the mutex and deadlock everyone. In Python, `queue.Queue(maxsize=N)` already does all of this.',
    },
    {
      id: 'os-qa-rw',
      lesson: 'os-sync-classic',
      level: 3,
      q: 'Explain the readers writers problem and its starvation issue.',
      a: 'Many readers can safely read shared data at once, but a writer needs exclusive access. The first solution keeps a reader count protected by a small lock, the first reader to arrive acquires the write lock on behalf of all readers, and the last reader to leave releases it, while writers just take the write lock. That is reader preferring, so a steady stream of readers keeps the count above zero and writers starve. Writer preferring versions block new readers once a writer is waiting, which can starve readers instead, and fair versions queue everyone in arrival order.',
    },
    {
      id: 'os-qa-dining',
      lesson: 'os-sync-classic',
      level: 2,
      q: 'How do the dining philosophers deadlock, and how do you fix it?',
      a: 'Five philosophers share five forks, each needing the left and right fork to eat. If everyone grabs their left fork at the same time, each holds one and waits for the other, which is a circular wait and a deadlock. The cleanest fix is resource ordering: number the forks and have everyone pick up the lower numbered fork first, so the last philosopher reaches for fork 0 first and the cycle cannot form. Other fixes are allowing at most four philosophers at the table with a semaphore, picking up both forks atomically, or having odd and even philosophers grab in opposite orders.',
    },
    {
      id: 'os-qa-deadlock',
      lesson: 'os-deadlock',
      level: 1,
      q: 'What is a deadlock? What conditions are required?',
      a: 'A deadlock is when a set of processes are each waiting for a resource held by another process in the set, so none of them can ever continue. Four conditions must all hold: mutual exclusion (the resource cannot be shared), hold and wait (holding one resource while requesting another), no preemption (resources cannot be forcibly taken), and circular wait (a cycle of processes each waiting on the next). A simple example is two threads where one holds lock A and wants B while the other holds B and wants A.',
    },
    {
      id: 'os-qa-deadlock-prevent',
      lesson: 'os-deadlock',
      level: 2,
      q: 'How do you prevent deadlock?',
      a: 'Break one of the four conditions. The most practical is circular wait: define a global order on locks and always acquire them in that order, for example lock two bank accounts in order of account id. You can break hold and wait by acquiring all locks at once or releasing everything before requesting more, and break no preemption with try locks that time out and release what you hold. Beyond prevention, there is avoidance with Banker\'s algorithm, detection with a wait for graph plus recovery by killing or rolling back, or simply ignoring it, which is what most OSes do for user programs.',
      follow: { q: 'What do databases do?', a: 'Most detect deadlocks by finding cycles in the transaction wait for graph and abort one transaction as the victim, which the application then retries. Some also use lock timeouts.' },
    },
    {
      id: 'os-qa-bankers',
      lesson: 'os-deadlock',
      level: 3,
      q: 'What is the difference between deadlock prevention and avoidance, and how does Banker\'s algorithm work?',
      a: 'Prevention makes deadlock structurally impossible by ruling out a Coffman condition. Avoidance allows all four conditions but checks each request at runtime and only grants it if the system stays in a safe state, one where some ordering lets every process obtain its declared maximum and finish. Banker\'s algorithm keeps Available, Max, Allocation and Need, and to grant a request it pretends to allocate, then runs a safety check: repeatedly find a process whose Need fits in Work, add its Allocation back to Work, and if every process can finish the state is safe. If not, the request waits even though the resources are free, and the downsides are that processes must declare maximum needs up front and the check costs O(m times n squared).',
      follow: { q: 'Does unsafe mean deadlocked?', a: 'No. Unsafe means deadlock is possible if processes request their maximums. Deadlocked is a subset of unsafe.' },
    },
    {
      id: 'os-qa-starve-dead',
      lesson: 'os-deadlock',
      level: 2,
      q: 'What is the difference between deadlock, starvation and livelock?',
      a: 'In a deadlock, a set of processes are all blocked waiting on each other and none makes progress, ever. In starvation, a process waits indefinitely while others keep running fine, like a low priority job under strict priority scheduling or a writer behind endless readers. In livelock, processes are not blocked, they keep actively changing state in response to each other but still make no progress, like two threads that keep backing off and retrying in lockstep. Deadlock is fixed by breaking a Coffman condition, starvation by aging or fair queues, and livelock usually by randomized backoff.',
    },
    {
      id: 'os-qa-paging-seg',
      lesson: 'os-memory',
      level: 2,
      q: 'What is the difference between paging and segmentation?',
      a: 'Paging splits memory into fixed size pages and frames (often 4 KB), and any page can go in any frame through a page table. That eliminates external fragmentation, but there is a little internal fragmentation in the last page and the split is invisible to the programmer. Segmentation splits memory into variable size logical units like code, stack and heap, each with a base and limit, which makes protection and sharing natural but brings back external fragmentation. Many systems combined them, segments paged underneath, while modern x86-64 relies almost entirely on paging.',
    },
    {
      id: 'os-qa-frag',
      lesson: 'os-memory',
      level: 1,
      q: 'What is the difference between internal and external fragmentation?',
      a: 'Internal fragmentation is wasted space inside an allocated block, because memory is handed out in fixed size units larger than what was asked for, like a 13 KB request getting a 16 KB block, or the unused tail of a process\'s last page. External fragmentation is free memory split into small non contiguous holes, so the total is enough but no single hole fits the request. Paging removes external fragmentation and causes some internal, while contiguous allocation and segmentation suffer external fragmentation, fixed by compaction.',
    },
    {
      id: 'os-qa-tlb',
      lesson: 'os-memory',
      level: 2,
      q: 'What is a TLB and why is it needed?',
      a: 'With paging, every memory access needs a translation from virtual to physical address, and walking a page table in memory would add one or more memory reads per access. The translation lookaside buffer is a small fast cache in the MMU holding recent page to frame translations, and because of locality the hit rate is usually above 99 percent. For example, with 100 ns memory, a single level table and an 80 percent hit rate, the effective access time is 0.8 times 100 plus 0.2 times 200, which is 120 ns.',
      follow: { q: 'What happens to the TLB on a context switch?', a: 'The old entries belong to another address space, so they are either flushed, or the TLB tags entries with an address space id (PCID or ASID) so entries from different processes can coexist and the flush is avoided.' },
    },
    {
      id: 'os-qa-multilevel-pt',
      lesson: 'os-memory',
      level: 3,
      q: 'Why do we use multi level page tables?',
      a: 'A single flat page table must have an entry for every virtual page, even unused ones. With 32 bit addresses and 4 KB pages that is 2^20 entries, around 4 MB per process, and with 64 bit addresses it is impossible. A multi level table pages the page table, so the top level points to second level tables that only exist for regions actually in use, and a sparse address space needs only a few small tables. The cost is that a TLB miss now requires one memory read per level (four on x86-64), which is why the TLB matters so much.',
    },
    {
      id: 'os-qa-vm',
      lesson: 'os-vm',
      level: 1,
      q: 'What is virtual memory and why do we use it?',
      a: 'Virtual memory gives each process its own large private address space that the hardware maps onto physical memory page by page, with pages that are not needed right now kept on disk or not allocated at all. It lets programs be larger than RAM and lets more programs run at once. It isolates processes, since one cannot even name another\'s memory. It also enables sharing of libraries, copy on write fork, memory mapped files and lazy allocation, and it gives every process the same simple layout.',
    },
    {
      id: 'os-qa-page-fault',
      lesson: 'os-vm',
      level: 2,
      q: 'What is a page fault? Walk through how it is handled.',
      a: 'A page fault is the exception raised when a process accesses a page whose page table entry is not valid, typically because it is not in memory yet. The kernel checks that the address is legal for the process, and if not it sends SIGSEGV. Otherwise it finds a free frame, evicting a victim with the replacement policy and writing it back if dirty, then starts a disk read and blocks the process while other work runs. When the read completes it updates the page table entry with the frame and valid bit and restarts the faulting instruction, which now succeeds.',
      follow: { q: 'What is the difference between a minor and a major page fault?', a: 'A minor fault is resolved without disk I/O, the page is already in memory (like a shared library page) or just needs a zero page. A major fault has to read from disk and costs milliseconds instead of microseconds.' },
    },
    {
      id: 'os-qa-replacement',
      lesson: 'os-vm',
      level: 2,
      q: 'Compare FIFO, LRU and Optimal page replacement. Why don\'t real systems use exact LRU?',
      a: 'FIFO evicts the oldest loaded page, simple but blind to usage, and it suffers Belady\'s anomaly. Optimal evicts the page that will not be used for the longest time, giving the minimum number of faults, but it needs to know the future so it is only a benchmark. LRU evicts the page unused the longest, which works well thanks to locality, and on the textbook 20 reference string with 3 frames the counts are FIFO 15, LRU 12 and Optimal 9. Exact LRU would require updating a timestamp or a list on every memory access, so real systems approximate it with the clock or second chance algorithm, which uses a hardware reference bit.',
    },
    {
      id: 'os-qa-belady',
      lesson: 'os-vm',
      level: 3,
      q: 'What is Belady\'s anomaly?',
      a: 'It is the counterintuitive case where giving a process more page frames causes more page faults. It happens with FIFO, for example the reference string 1 2 3 4 1 2 5 1 2 3 4 5 has 9 faults with 3 frames and 10 faults with 4. LRU and Optimal are immune because they are stack algorithms, where the set of pages in memory with n frames is always a subset of the set with n plus 1 frames, so adding frames can only help.',
    },
    {
      id: 'os-qa-thrashing',
      lesson: 'os-vm',
      level: 2,
      q: 'What is thrashing?',
      a: 'Thrashing is when the system spends most of its time swapping pages in and out instead of doing useful work. It happens when processes do not have enough frames to hold their working sets, the pages they are actively using, so each fault evicts a page that will be needed again almost immediately. CPU utilization collapses because everyone is waiting on disk, and a naive scheduler that responds by admitting more processes makes it worse.',
      follow: { q: 'How do you fix it?', a: 'Reduce the degree of multiprogramming by suspending processes until the remaining working sets fit, use working set or page fault frequency based frame allocation, add RAM, or improve program locality.' },
    },
    {
      id: 'os-qa-ipc',
      lesson: 'os-ipc',
      level: 2,
      q: 'What IPC mechanisms do you know and when would you use each?',
      a: 'Pipes are one way byte streams, ideal for parent to child data like shell pipelines, and named pipes let unrelated processes use them. Message queues pass discrete messages with boundaries and priorities through the kernel. Shared memory maps the same physical pages into multiple processes and is the fastest because there is no copying after setup, but you must add your own synchronization. Sockets are the most general and work across machines, Unix domain sockets being the fast local version, and signals are tiny asynchronous notifications like SIGTERM, good for events but not for data.',
      follow: { q: 'Which is fastest and why?', a: 'Shared memory, since after the mapping is set up data moves with ordinary loads and stores, no system calls and no copy into and out of the kernel.' },
    },
    {
      id: 'os-qa-signals',
      lesson: 'os-ipc',
      level: 2,
      q: 'What is a signal? What is the difference between SIGTERM and SIGKILL?',
      a: 'A signal is an asynchronous notification the kernel delivers to a process, just a number, and the process can handle it with a function, ignore it, or take the default action. SIGTERM is the polite request to terminate, it can be caught, so a program can clean up, flush data and exit gracefully. SIGKILL (kill -9) cannot be caught, blocked or ignored, and the kernel just ends the process with no cleanup. The right practice is to send SIGTERM first, wait, and only then SIGKILL, which is what Kubernetes and systemd do.',
    },
    {
      id: 'os-qa-links',
      lesson: 'os-fs',
      level: 2,
      q: 'What is the difference between a hard link and a soft link?',
      a: 'A hard link is another directory entry pointing to the same inode, so both names refer to the same file and the inode\'s link count goes up. Deleting one name just decrements the count, and the data is only freed when the count reaches zero and no process has it open. A soft (symbolic) link is a separate file whose content is a path, so it can cross file systems and point to directories, but it breaks (dangles) if the target is moved or deleted. Hard links cannot span file systems and usually cannot point to directories.',
    },
    {
      id: 'os-qa-inode',
      lesson: 'os-fs',
      level: 2,
      q: 'What is an inode?',
      a: 'An inode is the on disk structure describing a file in Unix file systems. It stores the type, permissions, owner, size, timestamps, link count and pointers to the data blocks, in ext2 and ext3 12 direct pointers plus single, double and triple indirect blocks, or extents in ext4. It does not store the file name, names live in directories, which map names to inode numbers. That separation is what makes hard links possible.',
    },
    {
      id: 'os-qa-dma',
      lesson: 'os-fs',
      level: 2,
      q: 'What is DMA and why is it useful?',
      a: 'Direct memory access lets a device controller transfer a block of data straight between the device and main memory without the CPU copying each byte. The CPU sets up the transfer (buffer address, size, direction), goes on doing other work, and gets a single interrupt when the whole block is done. Without it, the CPU would have to poll the device or take an interrupt per word, which wastes huge amounts of CPU time for disks and network cards.',
    },
    {
      id: 'os-qa-bounded-queue',
      lesson: 'os-practice',
      level: 3,
      q: 'Design a thread safe bounded blocking queue. What are the key points?',
      a: 'I would use a deque, one lock, and two condition variables on that lock, `not_full` and `not_empty`. `put` takes the lock, waits on not_full in a while loop while the queue is at capacity, appends, and notifies not_empty. `take` waits on not_empty in a while loop while the queue is empty, pops from the left, and notifies not_full. The while loops handle spurious wakeups and competing consumers, and using two conditions avoids waking threads that cannot make progress.',
      follow: { q: 'How would you add a timeout to take?', a: 'Compute a deadline, and in the loop wait with the remaining time, returning or raising when the time runs out and the queue is still empty. `Condition.wait_for(predicate, timeout)` does exactly this in Python.' },
    },
    {
      id: 'os-qa-transfer',
      lesson: 'os-practice',
      level: 3,
      q: 'Two threads transfer money between the same two accounts in opposite directions and the program hangs. Why, and how do you fix it?',
      a: 'Each transfer locks the source then the destination, so thread 1 holds A waiting for B and thread 2 holds B waiting for A, a circular wait and therefore a deadlock. The fix is to always acquire locks in a consistent global order, for example by account id, regardless of which is source and which is destination. That breaks the circular wait condition so a cycle can never form. Alternatives are a try lock with timeout and backoff, or one global lock if throughput does not matter.',
    },
  ],
  quiz: [
    {
      id: 'os-m-privileged',
      lesson: 'os-intro',
      q: 'A user program tries to execute an instruction that disables interrupts. What happens?',
      options: [
        'Interrupts are disabled until the program re-enables them',
        'The CPU raises an exception, the kernel takes over and usually kills the program',
        'The instruction is silently ignored and the program continues',
        'The OS reboots to protect the hardware',
      ],
      correct: 1,
      why: 'Privileged instructions in user mode cause a trap into the kernel, which handles it, typically by terminating the process. If user code could really disable interrupts it could hog the CPU forever, which is exactly what the mode bit prevents.',
    },
    {
      id: 'os-m-syscall-switch',
      lesson: 'os-intro',
      q: 'A process calls getpid(), which returns immediately without blocking. Which statement is true?',
      options: [
        'A full context switch to another process happens twice',
        'The process switches to kernel mode and back, but no context switch to another process is required',
        'No mode switch happens because getpid is a library function only',
        'The scheduler must run before the call can return',
      ],
      correct: 1,
      why: 'A system call is a mode switch: the same process runs kernel code and returns. A context switch only happens if the call blocks or the scheduler chooses another process. The tempting answer confuses mode switch with context switch.',
    },
    {
      id: 'os-m-timer',
      lesson: 'os-intro',
      q: 'What lets a preemptive OS regain the CPU from a program stuck in `while True: pass`?',
      options: [
        'The program eventually makes a system call',
        'The garbage collector pauses it',
        'The MMU detects the loop',
        'The timer interrupt',
      ],
      correct: 3,
      why: 'The hardware timer fires periodically and forces entry into the kernel, where the scheduler can switch to another process. A loop with no system calls would otherwise never give the kernel a chance to run.',
    },
    {
      id: 'os-m-micro',
      lesson: 'os-intro',
      q: 'What is the main drawback of a microkernel compared to a monolithic kernel?',
      options: [
        'Extra IPC overhead because services run as user space processes and talk by messages',
        'A driver bug is more likely to crash the whole system',
        'It cannot support virtual memory',
        'It cannot run on multicore CPUs',
      ],
      correct: 0,
      why: 'Moving drivers and file systems out of the kernel means requests cross address spaces with message passing, which costs performance. Better fault isolation is the advantage of a microkernel, so the second option has it backwards.',
    },
    {
      id: 'os-m-layout',
      lesson: 'os-process',
      q: 'In a C program, where does the memory returned by `malloc` live?',
      options: [
        'Stack',
        'Heap',
        'Data segment',
        'Text segment',
      ],
      correct: 1,
      why: 'Dynamic allocations come from the heap. The pointer variable holding the address may well be on the stack, which is the usual trap, but the allocated bytes themselves are on the heap.',
    },
    {
      id: 'os-m-transition',
      lesson: 'os-process',
      q: 'Which process state transition is impossible?',
      options: [
        'Running to waiting',
        'Waiting to ready',
        'Running to ready',
        'Waiting to running',
      ],
      correct: 3,
      why: 'When a waiting process\'s event completes it moves to ready and must be dispatched by the scheduler. It never jumps straight to running. Running to ready (preemption) is legal and is the common distractor.',
    },
    {
      id: 'os-m-cs-cost',
      lesson: 'os-process',
      q: 'Why is a context switch between two threads of the same process usually cheaper than between two processes?',
      options: [
        'Threads skip the scheduler entirely',
        'Threads do not have registers to save',
        'No page table switch, so the TLB does not need flushing and caches stay useful',
        'The kernel is not involved in thread switches',
      ],
      correct: 2,
      why: 'Threads share an address space, so the page table base does not change. Registers still have to be saved and restored, and kernel threads are switched by the kernel scheduler, so the other options are wrong.',
    },
    {
      id: 'os-m-fork3',
      lesson: 'os-fork',
      q: 'How many times does this print "hi"?',
      code: `import os
os.fork()
os.fork()
os.fork()
print("hi")`,
      options: [
        '3',
        '6',
        '8',
        '4',
      ],
      correct: 2,
      why: 'Each fork doubles the number of processes running the code after it: 2, then 4, then 8. All 8 reach the print. 3 is the count of fork calls, not of processes.',
    },
    {
      id: 'os-m-fork-loop',
      lesson: 'os-fork',
      q: 'How many times does this print "hi"?',
      code: `import os
for i in range(3):
    os.fork()
    print("hi")`,
      options: [
        '8',
        '14',
        '6',
        '7',
      ],
      correct: 1,
      why: 'Count per iteration. After the first fork 2 processes print, after the second 4 print, after the third 8 print, so 2 + 4 + 8 = 14. 8 is the answer if the print were after the loop.',
    },
    {
      id: 'os-m-fork-andor',
      lesson: 'os-fork',
      q: 'In C, how many processes exist in total (including the original) after this statement runs?',
      code: `fork() && fork() || fork();`,
      options: [
        '8',
        '4',
        '6',
        '5',
      ],
      correct: 3,
      why: 'Trace it. The first fork gives the original (true) and child C1 (false). C1 short circuits the `&&`. The original runs the second fork: it stays true and skips the third fork, while the new child C2 gets 0, so its `&&` is false. C1 and C2 are the false branches, and each runs the third fork, adding C3 and C4. The original, C1, C2, C3 and C4 make 5. 8 assumes all three forks always run.',
    },
    {
      id: 'os-m-fork-children',
      lesson: 'os-fork',
      q: 'A process calls fork() 4 times in a row (every process continues to the next call). How many new child processes are created?',
      options: [
        '15',
        '16',
        '4',
        '8',
      ],
      correct: 0,
      why: 'The total number of processes is 2^4 = 16, and one of them is the original, so 15 are new. 16 is the tempting answer if you forget to exclude the original.',
    },
    {
      id: 'os-m-zombie-kill',
      lesson: 'os-fork',
      q: 'You run `kill -9` on a zombie process. What happens?',
      options: [
        'It is removed from the process table',
        'Its parent is killed instead',
        'It is restarted',
        'Nothing, the zombie is already dead and only its parent calling wait (or the parent dying) removes it',
      ],
      correct: 3,
      why: 'A zombie has already exited, only its process table entry remains until it is reaped. Signals do nothing to it. Making the parent call wait, or killing the parent so init adopts and reaps it, is the fix.',
    },
    {
      id: 'os-m-thread-share',
      lesson: 'os-threads',
      q: 'Which of these is NOT shared between threads of the same process?',
      options: [
        'The heap',
        'Global variables',
        'Open file descriptors',
        'The stack',
      ],
      correct: 3,
      why: 'Each thread has its own stack (and registers and program counter). The heap, globals and file descriptors belong to the process and are shared, which is why they need synchronization.',
    },
    {
      id: 'os-m-gil-cpu',
      lesson: 'os-threads',
      q: 'On standard CPython, a pure Python CPU bound function runs in 4 s. Roughly how long do 4 calls take on 4 threads on a 4 core machine?',
      options: [
        'About 1 s',
        'About 2 s',
        'About 16 s or a bit more',
        'It depends only on the switch interval',
      ],
      correct: 2,
      why: 'The GIL lets only one thread run bytecode at a time, so 4 calls of 4 s each take about 16 s, sometimes more from lock handoffs. About 1 s is what you would get with 4 processes.',
    },
    {
      id: 'os-m-asyncio',
      lesson: 'os-threads',
      q: 'An asyncio server suddenly stops responding to every client while one request is processed. What is the most likely cause?',
      options: [
        'The GIL is held by another thread',
        'The handler made a blocking call like time.sleep or a synchronous HTTP request instead of awaiting',
        'asyncio can only handle one coroutine at a time',
        'The event loop ran out of threads',
      ],
      correct: 1,
      why: 'asyncio runs all coroutines on one thread and switches only at await points. A blocking call stops the loop for everyone. asyncio handles many coroutines concurrently, so the third option is wrong.',
    },
    {
      id: 'os-m-fcfs-avg',
      lesson: 'os-sched',
      q: 'P1, P2 and P3 arrive at time 0 in that order with bursts 24, 3 and 3. What is the average waiting time under FCFS?',
      options: [
        '3',
        '27',
        '10',
        '17',
      ],
      correct: 3,
      why: 'P1 waits 0, P2 waits 24, P3 waits 27, so (0 + 24 + 27) / 3 = 17. 3 is the average if the short jobs ran first, which shows the convoy effect. 27 is the average turnaround time.',
    },
    {
      id: 'os-m-sjf-avg',
      lesson: 'os-sched',
      q: 'Four jobs arrive at time 0 with bursts 6, 8, 7 and 3. What is the average waiting time under non-preemptive SJF?',
      options: [
        '7',
        '10.25',
        '13',
        '6',
      ],
      correct: 0,
      why: 'Order 3, 6, 7, 8 gives waits 0, 3, 9 and 16, so 28 / 4 = 7. 10.25 is FCFS in the given order and 13 is the SJF average turnaround time.',
    },
    {
      id: 'os-m-rr-avg',
      lesson: 'os-sched',
      q: 'Same jobs as before: bursts 24, 3, 3 arriving at time 0 in order P1, P2, P3. Round robin with quantum 4. What is the average waiting time?',
      options: [
        '17',
        'About 5.67',
        '4',
        'About 7.33',
      ],
      correct: 1,
      why: 'Gantt: P1 0 to 4, P2 4 to 7, P3 7 to 10, then P1 runs to 30. Waits: P1 waits 10 minus 4 = 6, P2 waits 4, P3 waits 7. Total 17, average 17 / 3, about 5.67. 17 is the FCFS average, which is the trap.',
    },
    {
      id: 'os-m-srtf-avg',
      lesson: 'os-sched',
      q: 'Under SRTF (preemptive SJF), what is the average waiting time for these jobs?',
      code: `Process  Arrival  Burst
P1       0        7
P2       2        4
P3       4        1
P4       5        4`,
      options: [
        '4',
        '4.75',
        '3',
        '2.5',
      ],
      correct: 2,
      why: 'Gantt: P1 0 to 2, P2 2 to 4, P3 4 to 5, P2 5 to 7, P4 7 to 11, P1 11 to 16. Waits (completion minus arrival minus burst): P1 9, P2 1, P3 0, P4 2, total 12, average 3. Non-preemptive SJF gives 4 and FCFS gives 4.75.',
    },
    {
      id: 'os-m-prio-avg',
      lesson: 'os-sched',
      q: 'Non-preemptive priority scheduling, lower number means higher priority, all jobs arrive at time 0. What is the average waiting time?',
      code: `Process  Burst  Priority
P1       10     3
P2       1      1
P3       2      4
P4       1      5
P5       5      2`,
      options: [
        '8.2',
        '12',
        '6.2',
        '9.6',
      ],
      correct: 0,
      why: 'Order by priority: P2 (0 to 1), P5 (1 to 6), P1 (6 to 16), P3 (16 to 18), P4 (18 to 19). Waits are 0, 1, 6, 16 and 18, total 41, average 8.2. 12 is the average turnaround time.',
    },
    {
      id: 'os-m-aging',
      lesson: 'os-sched',
      q: 'What problem does aging solve?',
      options: [
        'Convoy effect in FCFS',
        'Starvation of low priority processes',
        'Thrashing',
        'Priority inversion',
      ],
      correct: 1,
      why: 'Aging gradually raises the priority of a process the longer it waits, so it eventually runs. Priority inversion is a different problem, a high priority task blocked by a lower one holding a lock, solved by priority inheritance.',
    },
    {
      id: 'os-m-mlfq',
      lesson: 'os-sched',
      q: 'In a multilevel feedback queue, a job uses its entire time slice at the top level. What typically happens?',
      options: [
        'It is moved to a lower priority queue',
        'It is moved to a higher priority queue',
        'It is terminated for using too much CPU',
        'It stays at the same level forever',
      ],
      correct: 0,
      why: 'Using the full quantum suggests a CPU bound job, so MLFQ demotes it, keeping the top levels for interactive jobs that give up the CPU early. Periodic priority boosts prevent the demoted jobs from starving.',
    },
    {
      id: 'os-m-race-fix',
      lesson: 'os-sync',
      q: 'Four threads each run `counter += 1` 100,000 times on a shared global in Python with no lock. Which statement is correct?',
      options: [
        'The result is always exactly 400,000 because of the GIL',
        'The result can be less than 400,000, because the increment is a separate read, add and write',
        'The program raises an exception',
        'The result can be more than 400,000',
      ],
      correct: 1,
      why: 'The GIL only guarantees one bytecode at a time, and the increment is several bytecodes, so updates can be lost. You may get 400,000 on some runs, but it is not guaranteed. Lost updates only ever make it smaller, never larger.',
    },
    {
      id: 'os-m-mutex-sem',
      lesson: 'os-sync',
      q: 'What is the key difference between a mutex and a binary semaphore?',
      options: [
        'A mutex has an owner and must be released by the thread that acquired it, a semaphore has no owner',
        'A binary semaphore can hold values above 1',
        'Mutexes busy wait while semaphores sleep',
        'Semaphores only work between processes',
      ],
      correct: 0,
      why: 'Ownership is the difference, and it is what enables priority inheritance and error checking on mutexes. A binary semaphore can be signaled by any thread, which makes it useful for signaling. Both can sleep instead of spin.',
    },
    {
      id: 'os-m-semaphore-pool',
      lesson: 'os-sync',
      q: 'You want at most 10 threads to use a database connection pool at once. What should you use?',
      options: [
        'A mutex',
        'A spinlock',
        'A condition variable alone',
        'A counting semaphore initialized to 10',
      ],
      correct: 3,
      why: 'A counting semaphore lets up to N holders in at once and blocks the N plus 1th. A mutex allows only one. A condition variable needs a lock and a counter around it, which is what a semaphore already packages up.',
    },
    {
      id: 'os-m-spinlock',
      lesson: 'os-sync',
      q: 'When is a spinlock a better choice than a blocking mutex?',
      options: [
        'When the critical section is very short and the lock holder is running on another core',
        'When the lock is held during disk I/O',
        'On a single core machine',
        'When many threads wait for a long time',
      ],
      correct: 0,
      why: 'Spinning briefly beats paying for a sleep and a wakeup when the wait is shorter than two context switches. On a single core, spinning wastes the time slice the holder needs to finish, so it never helps.',
    },
    {
      id: 'os-m-condvar-while',
      lesson: 'os-sync',
      q: 'Why should `cond.wait()` be called inside a `while` loop that rechecks the condition?',
      options: [
        'Because wait returns immediately the first time',
        'To keep the lock held while sleeping',
        'Because wakeups can be spurious and another thread may change the state before the woken thread reacquires the lock',
        'Because notify always wakes every waiting thread',
      ],
      correct: 2,
      why: 'Under Mesa semantics a notify is only a hint. The woken thread competes for the lock and the condition may be false again by the time it runs, and spurious wakeups are allowed. wait actually releases the lock while sleeping, so the second option is wrong.',
    },
    {
      id: 'os-m-prio-inv',
      lesson: 'os-sync',
      q: 'A high priority task waits on a lock held by a low priority task, while a medium priority task keeps running. What is this and what is the standard fix?',
      options: [
        'Starvation, fixed by aging',
        'Priority inversion, fixed by priority inheritance',
        'Deadlock, fixed by lock ordering',
        'Convoy effect, fixed by round robin',
      ],
      correct: 1,
      why: 'This is priority inversion. Priority inheritance temporarily raises the lock holder to the waiter\'s priority so the medium task cannot preempt it. It is not a deadlock, because the low task would release the lock if it ever got to run.',
    },
    {
      id: 'os-m-pc-order',
      lesson: 'os-sync-classic',
      q: 'In the semaphore producer consumer solution, a producer acquires the buffer mutex first and only then waits on the empty semaphore. What can happen?',
      options: [
        'Nothing, the order does not matter',
        'The consumer reads stale data',
        'Items are produced twice',
        'Deadlock, the producer sleeps on a full buffer while holding the mutex the consumer needs',
      ],
      correct: 3,
      why: 'With the buffer full, the producer blocks on empty while holding the mutex, and the consumer cannot get the mutex to remove an item and signal empty. Always wait on the counting semaphore first, then take the mutex.',
    },
    {
      id: 'os-m-dining',
      lesson: 'os-sync-classic',
      q: 'Which change guarantees the dining philosophers cannot deadlock?',
      options: [
        'Every philosopher picks up the left fork first',
        'Every philosopher picks up the lower numbered fork first',
        'Philosophers eat faster',
        'Add a sleep before picking up each fork',
      ],
      correct: 1,
      why: 'A global order on forks breaks the circular wait condition. Everyone picking the left fork first is exactly what causes the deadlock, and sleeps only change timing, which makes it rarer but still possible.',
    },
    {
      id: 'os-m-coffman',
      lesson: 'os-deadlock',
      q: 'Which of these is NOT one of the four necessary conditions for deadlock?',
      options: [
        'Hold and wait',
        'Circular wait',
        'Starvation',
        'No preemption',
      ],
      correct: 2,
      why: 'The four Coffman conditions are mutual exclusion, hold and wait, no preemption and circular wait. Starvation is a separate liveness problem where one process waits indefinitely while others progress.',
    },
    {
      id: 'os-m-rag',
      lesson: 'os-deadlock',
      q: 'A resource allocation graph has a cycle, and some resources in the cycle have multiple instances. What can you conclude?',
      options: [
        'The system is definitely deadlocked',
        'The system is definitely not deadlocked',
        'The graph is invalid',
        'A deadlock may or may not exist',
      ],
      correct: 3,
      why: 'With multiple instances, a process outside the cycle may release an instance and break it, so a cycle is necessary but not sufficient. With only single instance resources a cycle does mean deadlock.',
    },
    {
      id: 'os-m-bankers-seq',
      lesson: 'os-deadlock',
      q: 'Using Banker\'s algorithm on this state, which is a safe sequence?',
      code: `        Allocation   Max       Available
        A B C        A B C     A B C
P0      0 1 0        7 5 3     3 3 2
P1      2 0 0        3 2 2
P2      3 0 2        9 0 2
P3      2 1 1        2 2 2
P4      0 0 2        4 3 3`,
      options: [
        'P1, P3, P4, P0, P2',
        'P0, P1, P2, P3, P4',
        'P4, P3, P1, P0, P2',
        'P1, P0, P3, P4, P2',
      ],
      correct: 0,
      why: 'Need = Max minus Allocation: P0 (7,4,3), P1 (1,2,2), P2 (6,0,0), P3 (0,1,1), P4 (4,3,1). From Available (3,3,2): P1 fits, Work becomes (5,3,2). P3 fits, (7,4,3). P4 fits, (7,4,5). P0 fits, (7,5,5). P2 fits, (10,5,7). Starting with P0 or P4 fails at once, since (7,4,3) and (4,3,1) do not fit in (3,3,2). P1 then P0 fails because P0 needs 7 A with only 5 available. Safe sequences are not unique, but only one option here works.',
    },
    {
      id: 'os-m-bankers-single',
      lesson: 'os-deadlock',
      q: 'A system has 12 tape drives. Current state below. Is it safe?',
      code: `Process  Max  Allocated
P0       10   5
P1       4    2
P2       9    2`,
      options: [
        'Yes, safe sequence P1, P0, P2',
        'No, the state is unsafe',
        'Yes, safe sequence P0, P1, P2',
        'It is already deadlocked',
      ],
      correct: 0,
      why: 'Allocated total is 9, so 3 are free. P1 needs 2 more and fits, finishes, and returns 4, giving 5 free. P0 needs 5, fits, returns 10, giving 10 free. P2 needs 7 and fits. P0 first fails because it needs 5 with only 3 free.',
    },
    {
      id: 'os-m-bankers-request',
      lesson: 'os-deadlock',
      q: 'Same 12 drive system (P0 holds 5 of max 10, P1 holds 2 of max 4, P2 holds 2 of max 9, 3 free). P2 requests 1 more drive. What should Banker\'s algorithm do?',
      options: [
        'Grant it, because a drive is free',
        'Grant it, because P2 is still under its maximum',
        'Refuse it and make P2 wait, because the resulting state is unsafe',
        'Kill P2 to avoid deadlock',
      ],
      correct: 2,
      why: 'After granting, 2 drives are free. P1 needs 2, finishes, and returns 4, leaving 4 free. P0 needs 5 and P2 needs 6, neither fits, so the state is unsafe. Avoidance refuses requests that lead to unsafe states even when the resource is physically available.',
    },
    {
      id: 'os-m-lock-order',
      lesson: 'os-deadlock',
      q: 'Always acquiring locks in increasing order of their id prevents deadlock by breaking which condition?',
      options: [
        'Mutual exclusion',
        'Hold and wait',
        'Circular wait',
        'No preemption',
      ],
      correct: 2,
      why: 'If everyone acquires in the same global order, no cycle of waiting can form. Threads still hold one lock while waiting for another, so hold and wait is still present.',
    },
    {
      id: 'os-m-translate',
      lesson: 'os-memory',
      q: 'Page size is 4 KB. Virtual page 3 maps to physical frame 7. What physical address does virtual address 0x3A7F translate to?',
      options: [
        '0x3A77',
        '0x7A7F',
        '0xA7F7',
        '0x7000',
      ],
      correct: 1,
      why: 'Page = 0x3A7F div 0x1000 = 3, offset = 0xA7F. Frame 7 gives 7 times 0x1000 plus 0xA7F = 0x7A7F. The offset is copied unchanged, so dropping it (0x7000) is the common error.',
    },
    {
      id: 'os-m-pt-size',
      lesson: 'os-memory',
      q: 'A 32 bit system uses 4 KB pages and 4 byte page table entries with a single level page table. How big is one process\'s page table?',
      options: [
        '4 KB',
        '1 MB',
        '4 MB',
        '4 GB',
      ],
      correct: 2,
      why: '2^32 / 2^12 = 2^20 pages, times 4 bytes per entry = 4 MB. 1 MB counts entries without multiplying by their size. This size is why multi level page tables exist.',
    },
    {
      id: 'os-m-tlb-eat',
      lesson: 'os-memory',
      q: 'A memory access takes 100 ns and TLB lookup time is negligible. With a single level page table and an 80 percent TLB hit rate, what is the effective access time?',
      options: [
        '100 ns',
        '180 ns',
        '200 ns',
        '120 ns',
      ],
      correct: 3,
      why: 'A hit costs one memory access (100 ns) and a miss costs two (page table entry plus data, 200 ns). 0.8 times 100 plus 0.2 times 200 = 120 ns.',
    },
    {
      id: 'os-m-pf-eat',
      lesson: 'os-vm',
      q: 'Memory access is 200 ns and servicing a page fault takes 8 ms. If 1 in 1000 accesses faults, what is the effective access time, roughly?',
      options: [
        'About 8.2 microseconds',
        'About 208 ns',
        'About 400 ns',
        'About 8 ms',
      ],
      correct: 0,
      why: '0.999 times 200 plus 0.001 times 8,000,000 = 199.8 + 8000 = 8199.8 ns, about 8.2 microseconds, a 40x slowdown. Forgetting that 8 ms is 8,000,000 ns leads to the tiny answers.',
    },
    {
      id: 'os-m-fifo-faults',
      lesson: 'os-vm',
      q: 'Reference string 7 0 1 2 0 3 0 4 2 3 0 3 2 1 2 0 1 7 0 1 with 3 frames, initially empty. How many page faults does FIFO cause?',
      options: [
        '12',
        '9',
        '15',
        '10',
      ],
      correct: 2,
      why: 'FIFO gives 15 faults on this classic string. 12 is the LRU count and 9 is the Optimal count, so they are good checks if you remember the trio 15, 12, 9.',
    },
    {
      id: 'os-m-lru-faults',
      lesson: 'os-vm',
      q: 'Same string, 7 0 1 2 0 3 0 4 2 3 0 3 2 1 2 0 1 7 0 1, with 3 frames. How many page faults does LRU cause?',
      options: [
        '15',
        '9',
        '11',
        '12',
      ],
      correct: 3,
      why: 'LRU gives 12. It does better than FIFO (15) because it keeps the frequently used page 0, and worse than Optimal (9), which uses knowledge of the future.',
    },
    {
      id: 'os-m-opt-faults',
      lesson: 'os-vm',
      q: 'Same string, 7 0 1 2 0 3 0 4 2 3 0 3 2 1 2 0 1 7 0 1, with 3 frames. How many page faults does Optimal replacement cause?',
      options: [
        '9',
        '12',
        '6',
        '8',
      ],
      correct: 0,
      why: 'Optimal evicts the page whose next use is furthest away and gives 9 faults, the minimum possible. Every algorithm pays at least the 3 compulsory faults for the first distinct pages.',
    },
    {
      id: 'os-m-short-string',
      lesson: 'os-vm',
      q: 'Reference string 1 3 0 3 5 6 3 with 3 frames. How many faults do FIFO and LRU cause?',
      options: [
        'FIFO 5, LRU 6',
        'FIFO 6, LRU 5',
        'Both 6',
        'Both 5',
      ],
      correct: 1,
      why: 'FIFO: 1, 3, 0 fault, 3 hits, 5 evicts 1, 6 evicts 3, then 3 faults again and evicts 0, so 6. LRU: the hit on 3 refreshes it, so 5 evicts 1, 6 evicts 0, and 3 is still in memory, so 5.',
    },
    {
      id: 'os-m-lru4',
      lesson: 'os-vm',
      q: 'Reference string 1 2 3 4 2 1 5 6 2 1 2 3 7 6 3 2 1 2 3 6 with 4 frames. How many faults does LRU cause?',
      options: [
        '14',
        '8',
        '10',
        '15',
      ],
      correct: 2,
      why: 'Tracing LRU with 4 frames gives 10 faults. FIFO gives 14 and Optimal gives 8 on the same string with 4 frames, and 15 is LRU with only 3 frames.',
    },
    {
      id: 'os-m-belady',
      lesson: 'os-vm',
      q: 'Reference string 1 2 3 4 1 2 5 1 2 3 4 5 under FIFO. What happens when you go from 3 frames to 4 frames?',
      options: [
        'Faults drop from 10 to 9',
        'Faults stay the same',
        'Faults drop from 9 to 6',
        'Faults rise from 9 to 10',
      ],
      correct: 3,
      why: 'This is Belady\'s anomaly: FIFO gives 9 faults with 3 frames and 10 with 4. LRU and Optimal are stack algorithms and never get worse with more frames.',
    },
    {
      id: 'os-m-thrashing',
      lesson: 'os-vm',
      q: 'CPU utilization drops sharply while the disk is busy all the time with paging. What is the root cause?',
      options: [
        'The sum of the processes\' working sets exceeds physical memory',
        'The time quantum is too small',
        'The TLB is too large',
        'Too few processes are running',
      ],
      correct: 0,
      why: 'That is thrashing: processes cannot keep their working sets in RAM, so they fault constantly. Adding more processes makes it worse. The cure is fewer processes or more memory.',
    },
    {
      id: 'os-m-fastest-ipc',
      lesson: 'os-ipc',
      q: 'Which IPC mechanism is generally fastest for moving large amounts of data between processes on one machine?',
      options: [
        'Pipes',
        'Message queues',
        'Signals',
        'Shared memory',
      ],
      correct: 3,
      why: 'After setup, shared memory uses ordinary memory accesses with no system calls and no copying through the kernel. Pipes and message queues copy every byte in and out of the kernel. Signals carry no data.',
    },
    {
      id: 'os-m-sigkill',
      lesson: 'os-ipc',
      q: 'Which signal cannot be caught, blocked or ignored?',
      options: [
        'SIGTERM',
        'SIGINT',
        'SIGKILL',
        'SIGHUP',
      ],
      correct: 2,
      why: 'SIGKILL (and SIGSTOP) always take effect. SIGTERM is the catchable request to exit, which is why you send it first so the program can clean up.',
    },
    {
      id: 'os-m-hardlink',
      lesson: 'os-fs',
      q: 'File `a.txt` has a hard link `b.txt`. You delete `a.txt`. What happens?',
      options: [
        'b.txt becomes a dangling link',
        'The data stays and is still reachable through b.txt',
        'Both names are removed',
        'b.txt becomes a copy of the data on a new inode',
      ],
      correct: 1,
      why: 'Both names point to the same inode, and removing one only decrements the link count from 2 to 1. Dangling happens with soft links, whose content is just a path.',
    },
    {
      id: 'os-m-sstf',
      lesson: 'os-fs',
      q: 'Disk head at cylinder 53, queue 98, 183, 37, 122, 14, 124, 65, 67. What is the total head movement under SSTF?',
      options: [
        '640',
        '208',
        '236',
        '322',
      ],
      correct: 2,
      why: 'SSTF visits 65, 67, 37, 14, 98, 122, 124, 183: 12 + 2 + 30 + 23 + 84 + 24 + 2 + 59 = 236. 640 is FCFS, 208 is LOOK heading toward 0 first, and 322 is C-LOOK counting the jump back.',
    },
    {
      id: 'os-m-transfer-deadlock',
      lesson: 'os-practice',
      q: 'Transfers lock `src.lock` then `dst.lock`. Thread 1 runs transfer(A, B) while thread 2 runs transfer(B, A). Which change prevents deadlock?',
      options: [
        'Lock the two accounts in order of account id, whichever is the source',
        'Use RLock instead of Lock',
        'Add time.sleep(0) between the two acquires',
        'Release the first lock before acquiring the second, then check the balance',
      ],
      correct: 0,
      why: 'A consistent global order makes a cycle impossible. RLock only helps a thread reacquire a lock it already owns, and releasing between acquires removes the deadlock but also the atomicity, so the balance check races.',
    },
  ],
};

export default TRACK;
