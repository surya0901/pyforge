import type { Mode } from '../types';

/**
 * Follow-up depth. Interviewers rarely stop at the first answer: each follow-up goes one level
 * deeper, and that is where a memorized answer runs out. Six topics, each as a ladder from the
 * answer everyone gives to the answer that gets the offer, plus a free PDF that answers it in full.
 * Topics and resources come from a LinkedIn post Surya saved (Dec 9, 2026). Answers here are our own.
 */
export interface Rung { q: string; a: string }
export interface FollowUpTopic {
  id: string;
  n: number;
  title: string;
  /** The first answer most candidates give. */
  from: string;
  /** Where the follow-ups push you. */
  to: string;
  ladder: Rung[];
  /** The same idea in Python, since Pyforge interviews are in Python. */
  python: string;
  /** Heading for the python note when it is not about Python. */
  noteLabel?: string;
  /** Pages here to practice it. */
  practice: { label: string; mode: Mode; focus?: string; deck?: string }[];
  /** Free resources from the post (public Google Drive PDFs). */
  links: { label: string; url: string }[];
}

export const FOLLOW_UPS: FollowUpTopic[] = [
  {
    id: 'fu-dsa', n: 1, title: 'DSA: top K',
    from: 'Spotting the pattern ("this is a heap problem").',
    to: 'Saying why a heap beats sorting for top K, and what changes when the input does not fit in memory.',
    ladder: [
      { q: 'Why a heap and not just sort?', a: 'Sorting is O(n log n) and orders all n items when you only need k of them. A min-heap capped at size k is O(n log k) time and O(k) memory: push each item, pop the smallest once the heap holds k+1, and the root is the k-th largest. When k is close to n the gain disappears and sorting is simpler.' },
      { q: 'Can you beat O(n log k)?', a: 'Quickselect finds the k-th largest in O(n) on average (O(n^2) worst case, made unlikely by a random pivot), then one pass collects everything at least that big. It rearranges the array and needs it all in memory. If the values are small integers, bucket or counting sort gives O(n + range).' },
      { q: 'The input does not fit in memory. Now what?', a: 'Top K values: stream it. The size k heap only ever holds k items, so read chunk by chunk and keep the heap, O(k) memory. Top K most frequent: the counts may not fit either, so split the data into m files by hash(key) % m (every copy of a key lands in the same file), count each file in memory, keep a top k per file, then merge the m short lists with a heap.' },
      { q: 'And across many machines?', a: 'Top K values: each machine sends its local top k and you merge them. Top K frequent is the trap: merging local top k counts is wrong, because a key just under the cut on every machine can win overall. Partition by key first (the shuffle in MapReduce) so each key is counted in one place. If approximate is fine, a Count-Min Sketch plus a heap finds heavy hitters in fixed memory.' },
    ],
    python: 'heapq.nlargest(k, iterable) is the size k heap for you and works on a generator, so it streams. heapq is a min-heap: push (count, word) tuples and pop when len(heap) > k.',
    practice: [
      { label: 'Lesson: top K with heaps', mode: 'learn', focus: 'top-k' },
      { label: 'Pattern finder', mode: 'pattern' },
    ],
    links: [{ label: 'Answered in full (PDF)', url: 'https://drive.google.com/file/d/18XUpwrTs22G7IsJwZsl8rmUNYR5nDJBg/view' }],
  },
  {
    id: 'fu-hashmap', n: 2, title: 'Core Java: HashMap past O(1)',
    from: '"HashMap is O(1)."',
    to: 'What a collision costs, when the table resizes, and why a key you change after put() loses its entry.',
    ladder: [
      { q: 'What does a collision cost?', a: 'HashMap is an array of buckets. The bucket is (hash ^ (hash >>> 16)) & (capacity - 1). Keys that land in the same bucket sit in a linked list that get() walks with equals(), so a lookup costs O(bucket size). Since Java 8 a bucket with more than 8 entries (in a table of at least 64) becomes a red-black tree, so the worst case is O(log n), not O(n). A bad hashCode, like one that returns a constant, puts everything in one bucket.' },
      { q: 'When does the table resize, and what does it cost?', a: 'Default capacity 16, load factor 0.75: once size passes capacity x 0.75 (the 13th entry at 16) it doubles and moves every entry. That one put is O(n), but spread over all puts it is still O(1) amortized. Because capacity is a power of two, each entry either stays at index i or moves to i + old capacity. If you know the size, presize it so it never resizes.' },
      { q: 'Why does a key you change after put() lose its entry?', a: 'The bucket was chosen from the key\'s hashCode at put() time. Change a field that hashCode uses, and get() computes a different hash, looks in a different bucket and returns null. The entry is still in the map, unreachable, which is a memory leak too. Use immutable keys (String, records, final fields), or remove, change, then put again.' },
      { q: 'What is the equals and hashCode contract?', a: 'Equal objects must have equal hash codes. Override equals without hashCode and two equal keys can land in different buckets, so the map holds both. Unequal objects may share a hash code; that is just a collision.' },
      { q: 'Is HashMap thread safe?', a: 'No. Two threads putting at once can lose entries, and a resize during a put can corrupt the table. Use ConcurrentHashMap, which locks or CASes per bucket instead of the whole map, and does not allow null keys or values.' },
    ],
    python: 'A dict is open addressing (probing, no linked lists) and resizes at about two thirds full. Lists cannot be dict keys for exactly the mutated key reason. A class that defines __eq__ without __hash__ becomes unhashable.',
    practice: [
      { label: 'Card: how a dict works inside', mode: 'cards', deck: 'python' },
      { label: 'Lesson: hash maps and counting', mode: 'learn', focus: 'hashing' },
    ],
    links: [{ label: 'Answered in full (PDF)', url: 'https://drive.google.com/file/d/16260_ir25EoCSAPHNwLJj56m9atBfflv/view' }],
  },
  {
    id: 'fu-concurrency', n: 3, title: 'Concurrency: atomic is not enough',
    from: '"I\'ll use synchronized."',
    to: 'Why two atomic calls in a row can still race, and how compareAndSet closes the gap.',
    ladder: [
      { q: 'Each call on an AtomicInteger or ConcurrentHashMap is atomic. How can two of them in a row race?', a: 'Atomic covers one call, not the gap between two. if (!map.containsKey(k)) map.put(k, v): two threads both see the key missing and both put, so one write is lost. Same with int x = counter.get(); counter.set(x + 1). It is check then act, or read modify write, split across two calls.' },
      { q: 'How does compareAndSet close the gap?', a: 'compareAndSet(expected, next) writes only if the value still equals what you read, in one hardware instruction (CAS). You loop: read, compute, CAS, and if it fails someone changed it, so read again and retry. No lock and no thread ever blocks. Often a built-in does the loop for you: incrementAndGet, putIfAbsent, computeIfAbsent, merge.' },
      { q: 'When is CAS a bad fit?', a: 'Under heavy contention many threads keep failing and retrying, burning CPU; LongAdder spreads a counter over cells to avoid that. And the ABA problem: the value goes A to B and back to A, and CAS cannot tell anything happened. AtomicStampedReference adds a version number.' },
      { q: 'synchronized vs ReentrantLock vs atomics vs volatile?', a: 'synchronized is the simplest lock, released automatically at the end of the block. ReentrantLock adds tryLock with a timeout, fairness and several conditions. Atomics are for one variable without a lock. volatile only guarantees visibility, so count++ on a volatile field still races.' },
    ],
    python: 'The GIL does not make counter += 1 safe: it is a read, an add and a write, and a thread switch can land in between. Use threading.Lock. Pure Python has no CAS, so the lock is the answer there.',
    practice: [
      { label: 'Build lab: threads and the GIL, measured', mode: 'lab', focus: 'lab-concurrency' },
      { label: 'CS fundamentals cards (race, mutex)', mode: 'cards', deck: 'fundamentals' },
    ],
    links: [{ label: 'Answered in full (PDF)', url: 'https://drive.google.com/file/d/1XZLLMq0x2f0ANzwlTXitAfBZ_MDXeWcP/view' }],
  },
  {
    id: 'fu-db', n: 4, title: 'Databases: past "add an index"',
    from: '"Add an index."',
    to: 'Reading the EXPLAIN plan, and knowing what that index costs every write.',
    ladder: [
      { q: 'How do you know the index is actually used?', a: 'Run EXPLAIN (in Postgres, EXPLAIN ANALYZE runs the query and shows real times and row counts). Look for Seq Scan vs Index Scan, Index Only Scan or Bitmap Heap Scan, compare estimated rows to actual rows (a big gap means stale statistics, so run ANALYZE), and find the step that takes the time, often a sort or a nested loop over a big table. In MySQL, type ALL means a full scan and key shows the index chosen.' },
      { q: 'Why would the planner ignore your index?', a: 'The query returns a large share of the table, so a sequential scan is cheaper. Or the column is wrapped in a function or cast (WHERE lower(email) = ...), unless you index that expression. Or LIKE \'%term\' with a leading wildcard, a composite index whose first column is not in the WHERE, a type mismatch, or stale statistics.' },
      { q: 'What does the index cost every write?', a: 'Every INSERT writes the row plus one entry per index. An UPDATE to an indexed column updates that index too, and in Postgres an update touching any indexed column cannot be a HOT update, so every index gets a new entry. DELETEs leave entries to clean up. Indexes also take disk and compete for memory, and B-tree pages split as they fill. On a write heavy table, find and drop indexes nobody reads (idx_scan = 0 in pg_stat_user_indexes).' },
      { q: 'Which column goes first in a composite index?', a: 'Leftmost prefix rule: (user_id, created_at) serves WHERE user_id = ? ORDER BY created_at, but not WHERE created_at > ? alone. Put equality columns first, then the range or sort column. A covering index (INCLUDE the selected columns) lets the query skip the table entirely.' },
    ],
    python: 'With psycopg or SQLAlchemy, run the same EXPLAIN ANALYZE text through the cursor and print the plan. Build lab 6 already gives you a Postgres to try it on.',
    practice: [
      { label: 'Build lab: SQL that interviewers ask', mode: 'lab', focus: 'lab-sql' },
      { label: 'Build lab: Postgres, migrations and auth', mode: 'lab', focus: 'lab-db' },
    ],
    links: [{ label: 'Answered in full (PDF)', url: 'https://drive.google.com/file/d/1KDFV_jbT0qG8NUca_gX2l5dFmmKrgzrT/view' }],
  },
  {
    id: 'fu-design', n: 5, title: 'System design: what breaks first at 10x',
    from: 'Boxes and arrows.',
    to: 'What breaks first at 10x traffic, and what the user sees when it does.',
    ladder: [
      { q: 'Traffic goes 10x tomorrow. What breaks first?', a: 'Usually the one stateful piece, the primary database, long before the stateless app servers, which just scale out. Do the math out loud: 1,000 QPS becomes 10,000, and app instances times pool size blows past the database connection limit, or one hot query pins its CPU. Next in line: a hot cache key, or a popular key expiring and every request missing at once (a thundering herd).' },
      { q: 'What does the user see when it breaks?', a: 'Not an error page at first. Latency climbs as queues fill (p99 goes first), then requests time out, then clients retry and multiply the load (a retry storm), then 5xx errors. Decide what they should see instead: stale cached data, non-critical features turned off, a 429 with Retry-After, or "we got it, processing" for writes put on a queue.' },
      { q: 'How would you find it before users do?', a: 'Load test to 10x in staging and watch each resource for utilization, saturation and errors, plus latency, traffic, errors and saturation on the service. The first resource to hit 100% is your answer. Back it with a back of the envelope estimate so you can say why.' },
      { q: 'What do you fix, in what order?', a: 'Cheapest first: cache hot reads, pool connections (PgBouncer), index the top queries, move reads to replicas, push slow work onto a queue, rate limit. Then shard the write path by key. Around all of it: timeouts, retries with exponential backoff and jitter, and circuit breakers, so one slow dependency cannot take everything down.' },
      { q: 'The Java side: what breaks inside the service?', a: 'The request thread pool. If every worker thread is stuck waiting on a slow database call, new requests queue even though CPU is idle. The connection pool runs dry and threads wait on it, an unbounded queue grows until the JVM runs out of memory, and garbage collection pauses get longer as the heap fills. Bound every queue and pool and put a timeout on every call.' },
    ],
    python: 'Same shape in Python: a sync server has a fixed number of workers, and a slow call blocks one each. For I/O bound services, async workers hold many waiting requests at once, but the database limit is still the limit.',
    practice: [
      { label: 'System design: one problem, scaling step', mode: 'design' },
      { label: 'Build lab: logging, metrics and tracing', mode: 'lab', focus: 'lab-observe' },
    ],
    links: [
      { label: 'Answered in full (PDF)', url: 'https://drive.google.com/file/d/1ur71V9QjKW8BdcVLt45OHwEFkoav3vGs/view' },
      { label: 'The Java side of it (PDF)', url: 'https://drive.google.com/file/d/1jF4zCkkKdt7rhn1FFqNBbwz-mD_iUNPo/view' },
    ],
  },
  {
    id: 'fu-project', n: 6, title: 'Your project: past the tech stack',
    from: 'Listing the tech stack.',
    to: 'The bug that took you days, what you measured, and what you would build differently now.',
    ladder: [
      { q: 'What bug took you the longest?', a: 'Tell it in order: the symptom, what you suspected first and why it was wrong, how you narrowed it down (logs, a minimal repro, a bisect, a measurement), the root cause in one sentence, the fix, and what you changed so it cannot happen again. Have one ready for each project on your resume.' },
      { q: 'What did you measure?', a: 'Give numbers you actually measured, before and after: latency (p50 and p95), accuracy, cost, throughput, and how you measured them (dataset size, tool, how many runs). If you did not measure something, say what you would measure and how, rather than guessing a number.' },
      { q: 'What would you build differently now?', a: 'Pick one real decision, the constraint that drove it at the time, what you learned since, and the alternative you would choose. It shows judgment, not regret. Avoid "I would use a newer framework".' },
      { q: 'Why this design and not the obvious alternative? What breaks at 10x?', a: 'Name the alternative you considered and the trade-off that decided it. Then run upgrade 5 on your own system: its first bottleneck and what the user would see.' },
    ],
    noteLabel: 'For your resume',
    python: 'For each of GeoZane, the distributed LLM benchmarks and SignalRank, write these four answers in the Story bank under "The project you are proudest of" and "A mistake or failure", then say them out loud.',
    practice: [
      { label: 'Story bank', mode: 'stories' },
      { label: 'Mock interview (opens with your intro)', mode: 'mock' },
    ],
    links: [{ label: 'Answered in full (PDF)', url: 'https://drive.google.com/file/d/122vV_95lg77UGTO7-6NeRcBS8G6RsUwT/view' }],
  },
];

export const FOLLOW_UP_BY_ID: Record<string, FollowUpTopic> = Object.fromEntries(FOLLOW_UPS.map((t) => [t.id, t]));
