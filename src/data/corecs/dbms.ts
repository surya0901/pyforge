import type { Track } from './types';

/**
 * Databases and SQL: the relational model, keys and ER design, SQL from joins to window functions,
 * normalization, transactions and isolation, concurrency control, indexing, and NoSQL and distributed basics.
 * Hands on SQL problems live on the separate SQL practice page.
 */
const TRACK: Track = {
  id: 'dbms',
  name: 'Databases and SQL',
  short: 'DBMS',
  blurb: "How databases really work and how to query them well: keys and schema design, joins, aggregation and window functions, NULL logic, normalization through BCNF, ACID and isolation levels, locking and MVCC, indexes, and when NoSQL, replication and sharding come in.",
  lessons: [
    {
      id: "dbms-intro",
      title: "What a DBMS is and the relational model",
      minutes: 7,
      body: `A database management system (DBMS) is the software that stores data and lets many programs read and change it safely at the same time. Postgres, MySQL, SQL Server, Oracle and SQLite are relational DBMSs. The point is not just "store rows". It is everything around the rows: queries, constraints, concurrent users, crash recovery and access control.

Why not just keep data in files? Interviewers like this question. With plain files every program has to solve these problems again by itself:

- Redundancy and inconsistency. The same customer address lives in three files and drifts apart.
- No query language. Every new question means writing new parsing and looping code.
- No integrity rules. Nothing stops an order from pointing at a customer that does not exist.
- No safe concurrency. Two programs writing the same file at once corrupt it.
- No crash recovery. Power dies halfway through a write and the file is half old, half new.
- Weak security. File permissions are all or nothing, not per table or per column.

A DBMS gives you a declarative query language (SQL), constraints, transactions with ACID guarantees, indexes, a query optimizer, and recovery from a log.

The relational model (Codd, 1970) describes data as relations, which we call tables.

- A relation is a table. Its schema is the table name plus its columns and their types, like \`student(id INT, name TEXT, gpa REAL)\`.
- A tuple is one row. An attribute is one column. The domain is the set of allowed values for a column.
- Degree is the number of columns. Cardinality is the number of rows.
- In theory a relation is a set, so rows have no order and no duplicates. SQL tables are really bags (duplicates allowed) unless you add a key.

Schema vs instance: the schema is the design (rarely changes), the instance is the data in it right now (changes all the time).

Three levels of abstraction give data independence:

- Physical level: how bytes sit on disk (pages, files, indexes).
- Logical (conceptual) level: tables, columns, relationships.
- View (external) level: what one user or app sees, often a view.

Physical data independence means you can add an index or move files without changing queries. Logical data independence means you can change the logical schema (add a column, split a table) without breaking apps that use views. Physical independence is easy to get, logical independence is harder.

SQL statements fall into groups that interviewers sometimes ask you to name:

- DDL (definition): CREATE, ALTER, DROP, TRUNCATE.
- DML (manipulation): SELECT, INSERT, UPDATE, DELETE. Some people put SELECT in its own group, DQL.
- DCL (control): GRANT, REVOKE.
- TCL (transaction control): BEGIN, COMMIT, ROLLBACK, SAVEPOINT.

Integrity constraints the DBMS enforces for you: domain (type and CHECK), entity integrity (primary key is unique and not NULL), referential integrity (foreign keys point at real rows), plus UNIQUE and NOT NULL.`,
    },
    {
      id: "dbms-keys",
      title: "Keys: super, candidate, primary, foreign and the rest",
      minutes: 7,
      body: `A key is a set of columns that identifies a row. Get the vocabulary exactly right, because interviewers test the differences.

Running example: \`employee(emp_id, email, ssn, name, dept_id)\`. Every employee has a unique emp_id, a unique email and a unique ssn.

- Super key: any set of columns that uniquely identifies a row. \`{emp_id}\`, \`{emp_id, name}\`, \`{email, dept_id}\` are all super keys. Adding columns to a super key keeps it a super key.
- Candidate key: a minimal super key, meaning you cannot drop any column and still be unique. Here \`{emp_id}\`, \`{email}\` and \`{ssn}\` are candidate keys. \`{emp_id, name}\` is not, because \`name\` is extra.
- Primary key: the one candidate key you pick as the main identifier. It must be unique and NOT NULL, and a table has at most one. Pick \`emp_id\`.
- Alternate key: the candidate keys you did not pick. \`email\` and \`ssn\`. You usually enforce them with a UNIQUE constraint.
- Composite key: a key made of two or more columns. In \`enrollment(student_id, course_id, grade)\` the primary key is \`(student_id, course_id)\`.
- Foreign key: a column (or columns) in one table that must match a candidate key, usually the primary key, of another table. \`employee.dept_id\` references \`department.dept_id\`. This is referential integrity.
- Surrogate key: an artificial key with no business meaning, like an auto increment integer or a UUID. A natural key is a real world value like an email or ISBN.

Every candidate key is a super key, and the primary key is one of the candidate keys. A prime attribute is any column that is part of some candidate key. You need that term for 3NF.

\`\`\`sql
CREATE TABLE department (
  dept_id INT PRIMARY KEY,
  name    TEXT NOT NULL UNIQUE
);
CREATE TABLE employee (
  emp_id  INT PRIMARY KEY,
  email   TEXT NOT NULL UNIQUE,
  dept_id INT REFERENCES department(dept_id) ON DELETE SET NULL
);
\`\`\`

Primary key vs unique key is a favorite question:

- A table has one primary key but can have many unique constraints.
- Primary key columns cannot be NULL. A unique column can hold NULL. Postgres and MySQL allow many NULLs in a unique column (NULLs are not equal to each other). SQL Server allows only one.
- In InnoDB and SQL Server the primary key is the clustered index by default, so it decides the physical order of rows. A unique constraint creates a secondary index.

Foreign key actions decide what happens when the parent row is deleted or its key changes: \`RESTRICT\` or \`NO ACTION\` (refuse), \`CASCADE\` (delete or update the children too), \`SET NULL\`, \`SET DEFAULT\`. Know that a foreign key does not automatically get an index in Postgres, so deleting a parent row can scan the whole child table. Index your foreign keys.

Surrogate vs natural keys. Surrogates are small, stable and never change, which makes joins and foreign keys cheap. Natural keys carry meaning but can change (people change email) and may be wide. A common answer is: use a surrogate primary key and still put a UNIQUE constraint on the natural key so you do not get duplicates. Random UUIDs as a clustered primary key cause page splits and scattered inserts, which is why ordered ids (auto increment, UUIDv7, Snowflake ids) are preferred for write heavy tables.`,
    },
    {
      id: "dbms-er",
      title: "ER modeling and cardinality",
      minutes: 7,
      body: `An entity relationship (ER) diagram is how you sketch a schema before writing CREATE TABLE. In an interview you usually do this out loud: name the entities, their attributes, and how they relate.

- Entity: a thing you store, like Student or Course. An entity set becomes a table.
- Attribute: a property. Kinds you should know: simple vs composite (address made of street and city), single valued vs multivalued (a student with many phone numbers), derived (age from birth date, usually not stored), key attribute.
- Relationship: an association between entities, like Student enrolls in Course. Relationships can have their own attributes (grade on enrolls).

Cardinality says how many of each side can be linked.

One to one (1:1). A user has one profile. Put the foreign key on either side with a UNIQUE constraint, or merge the two tables if they are always read together.

\`\`\`sql
CREATE TABLE profile (
  user_id INT PRIMARY KEY REFERENCES users(id),
  bio TEXT
);
\`\`\`

One to many (1:N). A department has many employees, each employee is in one department. Put the foreign key on the many side. The rule to remember: the foreign key goes where the "many" is.

\`\`\`sql
CREATE TABLE employee (
  id INT PRIMARY KEY,
  dept_id INT REFERENCES department(id)
);
\`\`\`

Many to many (M:N). A student takes many courses and a course has many students. You cannot do this with one foreign key. You need a junction table (also called a join, bridge or associative table) whose primary key is usually the pair of foreign keys. Attributes of the relationship, like grade, live here.

\`\`\`sql
CREATE TABLE enrollment (
  student_id INT REFERENCES student(id),
  course_id  INT REFERENCES course(id),
  grade      TEXT,
  PRIMARY KEY (student_id, course_id)
);
\`\`\`

Participation. Total participation means every entity must be in the relationship (every employee must have a department, so \`dept_id NOT NULL\`). Partial means it is optional (nullable foreign key).

Weak entities. A weak entity cannot be identified by its own attributes alone. It depends on an owner entity. Classic examples: an order line item depends on the order, a room depends on the building, a dependent depends on the employee. Its partial key (line number) is unique only within the owner, so the primary key is the owner's key plus the partial key, and the row is usually deleted with the owner.

\`\`\`sql
CREATE TABLE order_item (
  order_id INT REFERENCES orders(id) ON DELETE CASCADE,
  line_no  INT,
  product_id INT,
  qty INT,
  PRIMARY KEY (order_id, line_no)
);
\`\`\`

Other terms that come up: generalization and specialization (Employee splits into Engineer and Manager, which you model with one wide table, one table per subtype, or a shared parent table), and aggregation (treating a relationship as an entity so it can take part in another relationship).

How to run a schema design question: list the nouns (entities) and verbs (relationships), decide cardinality for each verb, put foreign keys on the many side, add junction tables for M:N, choose keys, then sanity check with two or three queries you expect to run.`,
    },
    {
      id: "dbms-sql-order",
      title: "SQL basics and the logical order of a query",
      minutes: 8,
      body: `You write a SELECT in one order but the database evaluates it, logically, in a different order. Knowing this order explains most SQL errors and most tricky interview questions.

\`\`\`sql
SELECT DISTINCT d.name, COUNT(*) AS n      -- 5 SELECT, 6 DISTINCT
FROM employee e                             -- 1 FROM
JOIN department d ON d.id = e.dept_id       -- 1 JOIN and ON
WHERE e.salary > 50000                      -- 2 WHERE
GROUP BY d.name                             -- 3 GROUP BY
HAVING COUNT(*) > 3                         -- 4 HAVING
ORDER BY n DESC                             -- 7 ORDER BY
LIMIT 10;                                   -- 8 LIMIT and OFFSET
\`\`\`

The logical order:

- FROM and JOIN build the set of input rows.
- WHERE filters individual rows. No aggregates allowed here, because groups do not exist yet.
- GROUP BY collapses rows into groups.
- HAVING filters groups, so it can use aggregates.
- SELECT computes the output columns, including window functions.
- DISTINCT removes duplicate output rows.
- ORDER BY sorts. It runs after SELECT, so it can use column aliases.
- LIMIT and OFFSET cut the result.

Consequences you can say in an interview:

- You cannot use a SELECT alias in WHERE in standard SQL or Postgres, because WHERE runs first. You can use it in ORDER BY. (MySQL and SQLite are more relaxed, do not rely on it.)
- \`WHERE COUNT(*) > 3\` is an error. Use HAVING.
- Window functions cannot appear in WHERE, since they are computed in SELECT. Wrap the query in a subquery or CTE and filter outside.
- With GROUP BY, every selected column must be either in the GROUP BY or inside an aggregate. Old MySQL let you break this and returned an arbitrary value.
- The optimizer is free to execute in any physical order (push filters down, pick join order) as long as the result matches this logical order.

The basic statements:

\`\`\`sql
INSERT INTO employee (id, name, salary) VALUES (1, 'Ana', 120000);
UPDATE employee SET salary = salary * 1.1 WHERE dept_id = 3;
DELETE FROM employee WHERE id = 1;
SELECT name FROM employee WHERE name LIKE 'A%' ORDER BY name;
\`\`\`

Useful operators: \`BETWEEN a AND b\` (inclusive both ends), \`IN (...)\`, \`LIKE\` with \`%\` (any run of characters) and \`_\` (one character), \`IS NULL\`, \`CASE WHEN ... THEN ... ELSE ... END\`, \`COALESCE(x, default)\`.

UNION vs UNION ALL. Both stack the rows of two queries with the same number of compatible columns. UNION removes duplicates, which costs a sort or hash. UNION ALL keeps everything and is faster. Use UNION ALL unless you actually need deduplication. INTERSECT and EXCEPT (MINUS in Oracle) give common rows and rows in the first but not the second.

DELETE vs TRUNCATE vs DROP, asked constantly:

- DELETE is DML. It removes the rows matching a WHERE (or all rows), row by row, logs each row, fires DELETE triggers, keeps the table and its identity counter, and can be rolled back.
- TRUNCATE is DDL. It removes all rows at once by deallocating pages, so it is much faster and barely logged. No WHERE clause. It usually resets the identity counter and does not fire row DELETE triggers. It is blocked when other tables have foreign keys pointing at it (Postgres needs CASCADE). Rollback depends on the engine: Postgres and SQL Server can roll it back inside a transaction, MySQL and Oracle commit it implicitly.
- DROP removes the table itself: data, structure, indexes, constraints, triggers and permissions. Anything that depended on it (views, foreign keys) breaks or must be dropped with CASCADE.

Short version: DELETE removes some rows, TRUNCATE removes all rows but keeps the table, DROP removes the table.

Practice these on the SQL practice page in the app once you finish the joins and aggregation lessons.`,
    },
    {
      id: "dbms-joins",
      title: "Joins, including anti joins and the NULL trap",
      minutes: 9,
      body: `A join combines rows from two tables based on a condition. Picture every pair of rows, then keep the pairs that match.

Sample data used below:

\`\`\`text
employee                     department
id  name  dept_id            id  name
1   Ana   10                 10  Eng
2   Ben   10                 20  Ops
3   Cy    NULL               30  Legal
\`\`\`

- INNER JOIN keeps only matching pairs. Ana and Ben with Eng. Cy is gone (no department), Ops and Legal are gone (no employees).
- LEFT (OUTER) JOIN keeps every row of the left table. Unmatched left rows get NULLs for the right columns. Ana, Ben with Eng, Cy with NULL.
- RIGHT JOIN is the mirror. Every department appears, Ops and Legal with NULL employee columns. People usually rewrite it as a LEFT JOIN with the tables swapped.
- FULL OUTER JOIN keeps everything from both sides: matches, plus unmatched left rows, plus unmatched right rows. MySQL has no FULL JOIN, so you emulate it with a LEFT JOIN UNION a RIGHT JOIN.
- CROSS JOIN is the Cartesian product: every row with every row, 3 x 3 = 9 rows here. Useful for generating combinations (every store with every date).
- SELF JOIN is a table joined to itself with two aliases. Classic use: employee and manager in the same table.

\`\`\`sql
SELECT e.name AS employee, m.name AS manager
FROM employee e
LEFT JOIN employee m ON m.id = e.manager_id;
\`\`\`

Use LEFT JOIN there so the CEO (no manager) still shows up.

The ON vs WHERE trap with outer joins. This turns a LEFT JOIN into an inner join without anyone noticing:

\`\`\`sql
SELECT e.name, o.amount
FROM employee e
LEFT JOIN orders o ON o.emp_id = e.id
WHERE o.status = 'paid';
\`\`\`

Employees with no orders get \`o.status = NULL\`, and \`NULL = 'paid'\` is not true, so WHERE throws them away. If you want every employee plus only their paid orders, put the filter in the ON clause:

\`\`\`sql
LEFT JOIN orders o ON o.emp_id = e.id AND o.status = 'paid'
\`\`\`

Rule: conditions on the right table of a LEFT JOIN go in ON. Conditions on the left table go in WHERE.

Anti join: rows in A with no match in B. Three ways to write "customers who never ordered":

\`\`\`sql
-- 1. NOT EXISTS (safest, usually fastest)
SELECT c.* FROM customer c
WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id);

-- 2. LEFT JOIN and IS NULL
SELECT c.* FROM customer c
LEFT JOIN orders o ON o.customer_id = c.id
WHERE o.id IS NULL;

-- 3. NOT IN (dangerous)
SELECT c.* FROM customer c
WHERE c.id NOT IN (SELECT customer_id FROM orders);
\`\`\`

The NOT IN NULL trap. If the subquery returns even one NULL, NOT IN returns no rows at all. \`x NOT IN (1, 2, NULL)\` means \`x <> 1 AND x <> 2 AND x <> NULL\`. The last part is UNKNOWN, so the whole thing is never TRUE. NOT EXISTS does not have this problem because it only asks whether a matching row exists. Either use NOT EXISTS or add \`WHERE customer_id IS NOT NULL\` inside the subquery.

A semi join is the positive version: rows in A that have at least one match in B, written with EXISTS or IN. Unlike an inner join it never duplicates A rows when B has several matches.

Join row counts, another favorite: an inner join of a 1:N relationship returns one row per child. Joining a row to three matching rows gives three rows, which is why joining two "many" tables to the same parent and then summing double counts. Aggregate each child table first, then join.

How joins run physically, in one line each: nested loop (for each outer row, look up inner rows, great with an index on the inner side), hash join (build a hash table on the smaller side, probe with the bigger side, equality only), sort merge join (sort both on the key and walk them together, good when inputs are already sorted).`,
    },
    {
      id: "dbms-agg",
      title: "Aggregation, GROUP BY and HAVING",
      minutes: 6,
      body: `Aggregate functions turn many rows into one value: COUNT, SUM, AVG, MIN, MAX. With GROUP BY you get one value per group.

\`\`\`sql
SELECT dept_id, COUNT(*) AS headcount, AVG(salary) AS avg_salary
FROM employee
WHERE active = true          -- filter rows first
GROUP BY dept_id
HAVING COUNT(*) >= 5         -- then filter groups
ORDER BY avg_salary DESC;
\`\`\`

WHERE vs HAVING. WHERE filters rows before grouping and cannot use aggregates. HAVING filters groups after grouping and can. If a condition does not need an aggregate, put it in WHERE so fewer rows get grouped.

COUNT variants, which interviewers love because they behave differently with NULL:

- \`COUNT(*)\` counts rows, NULLs included.
- \`COUNT(col)\` counts rows where col is not NULL.
- \`COUNT(DISTINCT col)\` counts distinct non NULL values.

All the other aggregates ignore NULLs too. AVG(salary) is SUM of non NULL salaries divided by the count of non NULL salaries, not by COUNT(*). If you want NULL treated as zero, write \`AVG(COALESCE(salary, 0))\`.

Empty input. Over zero rows, COUNT returns 0 but SUM, AVG, MIN and MAX return NULL. That is why reports often say \`COALESCE(SUM(x), 0)\`.

GROUP BY puts all NULL keys into one group. So \`GROUP BY dept_id\` gives a separate group for employees with no department.

Conditional aggregation is a pattern worth memorizing. Pivot rows into columns in one pass:

\`\`\`sql
SELECT dept_id,
       SUM(CASE WHEN gender = 'F' THEN 1 ELSE 0 END) AS women,
       SUM(CASE WHEN gender = 'M' THEN 1 ELSE 0 END) AS men,
       AVG(CASE WHEN level >= 5 THEN salary END)     AS senior_avg
FROM employee
GROUP BY dept_id;
\`\`\`

The \`senior_avg\` line works because a CASE with no ELSE gives NULL, and AVG skips NULLs.

Common patterns:

- Duplicates: \`SELECT email, COUNT(*) FROM users GROUP BY email HAVING COUNT(*) > 1\`.
- Departments with no one earning under 50k: \`GROUP BY dept_id HAVING MIN(salary) >= 50000\`.
- Ratio: \`AVG(CASE WHEN status = 'done' THEN 1.0 ELSE 0 END)\` gives the fraction done. Watch integer division, \`1/2\` is 0 in many engines, so multiply by \`1.0\`.

Extensions you may be asked to recognize: \`GROUPING SETS\`, \`ROLLUP\` (subtotals plus grand total) and \`CUBE\` (every combination). And \`STRING_AGG\` or \`GROUP_CONCAT\` to join strings in a group.

Joining before aggregating can inflate counts. If an order has 3 items and 2 payments, joining both to the order gives 6 rows, so SUM of payments is tripled. Aggregate each child separately in subqueries or CTEs, then join the results.`,
    },
    {
      id: "dbms-subq",
      title: "Subqueries, correlated subqueries and CTEs",
      minutes: 7,
      body: `A subquery is a query inside another query. Where it appears changes what it must return.

- Scalar subquery: returns one value, used like a column or constant. \`WHERE salary > (SELECT AVG(salary) FROM employee)\`. If it returns more than one row you get an error, if it returns no rows you get NULL.
- Row set subquery with IN, ANY, ALL: \`WHERE dept_id IN (SELECT id FROM department WHERE region = 'EU')\`.
- EXISTS subquery: true if the inner query returns at least one row. The SELECT list does not matter, \`SELECT 1\` is the habit.
- Derived table: a subquery in FROM, which must have an alias. \`FROM (SELECT ...) AS t\`.

Non correlated vs correlated. A non correlated subquery does not refer to the outer query, so it can run once. A correlated subquery refers to a column of the outer row, so logically it runs once per outer row.

\`\`\`sql
-- employees who earn more than the average of their own department
SELECT e.name, e.salary
FROM employee e
WHERE e.salary > (
  SELECT AVG(e2.salary) FROM employee e2 WHERE e2.dept_id = e.dept_id
);
\`\`\`

The inner query uses \`e.dept_id\` from the outer row, so it is correlated. Good optimizers often rewrite (decorrelate) it into a join with a grouped subquery, but if they cannot it really is O(outer rows times inner work). The same query written with a join:

\`\`\`sql
SELECT e.name, e.salary
FROM employee e
JOIN (SELECT dept_id, AVG(salary) AS avg_sal FROM employee GROUP BY dept_id) d
  ON d.dept_id = e.dept_id
WHERE e.salary > d.avg_sal;
\`\`\`

A third way is a window function: \`AVG(salary) OVER (PARTITION BY dept_id)\` in a CTE, then filter.

Common table expressions (CTEs) name a subquery up front with WITH. They make long queries read top to bottom and let you reference the same piece more than once.

\`\`\`sql
WITH dept_avg AS (
  SELECT dept_id, AVG(salary) AS avg_sal
  FROM employee
  GROUP BY dept_id
)
SELECT e.name
FROM employee e
JOIN dept_avg d ON d.dept_id = e.dept_id
WHERE e.salary > d.avg_sal;
\`\`\`

Performance note worth knowing: in Postgres before version 12 a CTE was always materialized (an optimization fence). From 12 on it is inlined unless you write \`AS MATERIALIZED\` or reference it more than once. A CTE is not automatically faster or slower than a subquery, it is mostly for readability.

Recursive CTEs walk hierarchies and graphs, like an org chart or category tree:

\`\`\`sql
WITH RECURSIVE chain AS (
  SELECT id, name, manager_id, 1 AS depth
  FROM employee WHERE id = 42            -- anchor: start here
  UNION ALL
  SELECT m.id, m.name, m.manager_id, c.depth + 1
  FROM employee m
  JOIN chain c ON m.id = c.manager_id    -- recursive step: go up one level
)
SELECT * FROM chain;
\`\`\`

The anchor runs once, then the recursive part runs repeatedly on the rows produced by the previous step until it produces nothing. Use UNION ALL and make sure the recursion ends (a cycle in the data loops forever unless you track visited ids or cap depth).

When to pick which: EXISTS for "has at least one", NOT EXISTS for "has none", a join when you need columns from both sides, a CTE when the query has steps, a window function when you need a per group value next to each row.`,
    },
    {
      id: "dbms-window",
      title: "Window functions",
      minutes: 8,
      body: `A window function computes a value for each row using a set of related rows, without collapsing them the way GROUP BY does. If GROUP BY gives you one row per department, a window function gives you every employee row plus a department level number next to it.

\`\`\`sql
SELECT name, dept_id, salary,
       AVG(salary) OVER (PARTITION BY dept_id) AS dept_avg
FROM employee;
\`\`\`

The OVER clause has three parts:

- PARTITION BY splits rows into groups (like GROUP BY but nothing collapses). Leave it out and the whole result is one partition.
- ORDER BY orders rows inside each partition. Ranking and LAG need it.
- The frame (ROWS or RANGE BETWEEN ...) says which rows around the current one to include, for running totals and moving averages.

Ranking functions, and how they handle ties. Salaries 100, 90, 90, 80:

\`\`\`text
salary  ROW_NUMBER  RANK  DENSE_RANK
100     1           1     1
90      2           2     2
90      3           2     2
80      4           4     3
\`\`\`

- ROW_NUMBER gives every row a distinct number. Ties are broken arbitrarily unless you add a tiebreaker column to ORDER BY.
- RANK gives ties the same rank and then skips (1, 2, 2, 4).
- DENSE_RANK gives ties the same rank with no gaps (1, 2, 2, 3).

For "Nth highest distinct salary" use DENSE_RANK. For "exactly one row per group" (dedupe, latest record per user) use ROW_NUMBER.

\`\`\`sql
-- top 2 earners per department, ties included
WITH r AS (
  SELECT name, dept_id, salary,
         DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS rnk
  FROM employee
)
SELECT * FROM r WHERE rnk <= 2;
\`\`\`

You must filter in an outer query, because window functions are computed in SELECT, after WHERE. (Snowflake, BigQuery and DuckDB add a QUALIFY clause for this.)

LAG and LEAD read a value from an earlier or later row in the partition. Great for day over day change and gaps.

\`\`\`sql
SELECT day, revenue,
       revenue - LAG(revenue) OVER (ORDER BY day) AS change
FROM daily_sales;
\`\`\`

The first row gets NULL from LAG because there is no previous row. \`LAG(revenue, 1, 0)\` gives a default instead.

Running totals and moving averages use aggregates with ORDER BY in the window:

\`\`\`sql
SELECT day, amount,
       SUM(amount) OVER (ORDER BY day) AS running_total,
       AVG(amount) OVER (ORDER BY day ROWS BETWEEN 6 PRECEDING AND CURRENT ROW) AS avg_7
FROM daily_sales;
\`\`\`

A subtle trap: when you add ORDER BY to an aggregate window and give no frame, the default frame is \`RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW\`. RANGE includes all peers, meaning rows with the same ORDER BY value. So if two rows share the same day, both get the total including both of them. If you want a strict row by row running total, write \`ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW\` or order by a unique key.

Others to recognize: NTILE(4) for quartiles, FIRST_VALUE and LAST_VALUE (LAST_VALUE needs an explicit frame to UNBOUNDED FOLLOWING or it just returns the current row), PERCENT_RANK and CUME_DIST.

Classic interview problems solved with windows: Nth highest salary, top N per group, dedupe keeping the latest row, consecutive days (the trick is \`day - ROW_NUMBER()\` stays constant across a streak), month over month growth, and running balance. Try several on the SQL practice page.`,
    },
    {
      id: "dbms-null",
      title: "NULL and three valued logic",
      minutes: 6,
      body: `NULL means "unknown or missing". It is not zero, not an empty string, and not equal to anything, including another NULL. Most SQL bugs in interviews come from forgetting this.

SQL logic has three values: TRUE, FALSE and UNKNOWN. Any comparison with NULL gives UNKNOWN.

- \`NULL = NULL\` is UNKNOWN, not TRUE.
- \`NULL <> 5\` is UNKNOWN.
- \`NULL + 1\` is NULL. Most arithmetic and string operations with NULL give NULL.

The truth tables you need:

\`\`\`text
AND       TRUE     FALSE   UNKNOWN
TRUE      TRUE     FALSE   UNKNOWN
FALSE     FALSE    FALSE   FALSE
UNKNOWN   UNKNOWN  FALSE   UNKNOWN

OR        TRUE     FALSE   UNKNOWN
TRUE      TRUE     TRUE    TRUE
FALSE     TRUE     FALSE   UNKNOWN
UNKNOWN   TRUE     UNKNOWN UNKNOWN

NOT UNKNOWN = UNKNOWN
\`\`\`

Shortcut: FALSE AND anything is FALSE, TRUE OR anything is TRUE, everything else touching UNKNOWN stays UNKNOWN.

Where it bites:

- WHERE, ON and HAVING keep a row only when the condition is TRUE. UNKNOWN is thrown away just like FALSE. So \`WHERE salary <> 100\` silently drops rows where salary is NULL.
- \`WHERE x = NULL\` returns nothing. Use \`IS NULL\` and \`IS NOT NULL\`.
- \`NOT IN\` with a NULL in the list returns nothing (see the joins lesson). \`IN\` with a NULL in the list still works for the matching values.
- CHECK constraints are the opposite: they reject only FALSE. So \`CHECK (salary > 0)\` happily accepts NULL. Add NOT NULL if you mean it.
- Aggregates skip NULLs, except COUNT(*). SUM of an empty set or all NULLs is NULL.

Where NULLs are treated as the same value:

- GROUP BY puts all NULLs into one group.
- DISTINCT and UNION treat NULLs as duplicates of each other.
- UNIQUE constraints usually do not, so most engines allow several NULLs in a unique column (SQL Server allows one).

Sorting: Postgres and Oracle put NULLs last in ascending order, MySQL, SQLite and SQL Server put them first. Write \`ORDER BY x NULLS LAST\` where supported if you care.

Tools for handling NULL:

\`\`\`sql
COALESCE(phone, email, 'none')   -- first non NULL argument
NULLIF(count, 0)                 -- NULL if count = 0, avoids divide by zero
total / NULLIF(count, 0)
a IS DISTINCT FROM b             -- NULL safe "not equal" (Postgres, standard)
a <=> b                          -- NULL safe equal in MySQL
CASE WHEN x IS NULL THEN 'missing' ELSE 'ok' END
\`\`\`

A NULL safe equality like IS NOT DISTINCT FROM treats two NULLs as equal, which is what you want when comparing an old and new version of a row.

Design advice an interviewer likes to hear: make columns NOT NULL unless missing is a real state, use defaults, and do not use NULL to mean three different things.`,
    },
    {
      id: "dbms-norm",
      title: "Functional dependencies and normalization",
      minutes: 10,
      body: `Normalization is organizing tables so each fact is stored once. It removes redundancy and the update, insert and delete anomalies that redundancy causes. The tool for reasoning about it is the functional dependency.

A functional dependency \`X → Y\` means: if two rows agree on X, they must agree on Y. \`student_id → student_name\` because one id always has one name. The left side is the determinant.

Facts to know about FDs: a key is a set of columns that determines every other column. A trivial FD has Y inside X, like \`{a, b} → a\`. Armstrong's axioms (reflexivity, augmentation, transitivity) let you derive all implied FDs. The closure of X, written X+, is everything X determines, and X is a super key exactly when X+ is all columns.

Running example. A university keeps one big table:

\`\`\`text
enrollment(student_id, student_name, course_id, course_title,
           instructor, instructor_office, grade)
key: (student_id, course_id)

FDs:
student_id            → student_name
course_id             → course_title, instructor
instructor            → instructor_office
(student_id, course_id) → grade
\`\`\`

The anomalies this causes:

- Update anomaly: an instructor moves offices and you must update every row for every student in every course they teach. Miss one and the data disagrees with itself.
- Insert anomaly: you cannot record a new course until some student enrolls, because student_id is part of the key.
- Delete anomaly: the last student drops a course and you lose the course title and instructor too.

First normal form (1NF). Every column holds one atomic value, no lists or repeating groups, and rows are identified by a key. A \`phones\` column holding "555-1234, 555-9876" breaks 1NF. Fix it by moving phones to their own table, one row per phone. Our table is already in 1NF.

Second normal form (2NF). 1NF plus no partial dependency: no non key column may depend on only part of a composite key. Here \`student_name\` depends only on \`student_id\`, and \`course_title\` and \`instructor\` depend only on \`course_id\`. Those are partial dependencies. Split:

\`\`\`text
student(student_id, student_name)
course(course_id, course_title, instructor, instructor_office)
enrollment(student_id, course_id, grade)
\`\`\`

Note: a table whose key is a single column is automatically in 2NF.

Third normal form (3NF). 2NF plus no transitive dependency: non key columns must depend on the key, the whole key, and nothing but the key. In \`course\`, \`course_id → instructor → instructor_office\`, so the office depends on the key only through instructor. Split:

\`\`\`text
course(course_id, course_title, instructor)
instructor(instructor, instructor_office)
\`\`\`

The formal 3NF rule: for every nontrivial FD \`X → A\`, either X is a super key, or A is a prime attribute (part of some candidate key).

Boyce Codd normal form (BCNF). Stricter: for every nontrivial FD \`X → A\`, X must be a super key. No exception for prime attributes. Tables in 3NF but not BCNF are rare, and need overlapping candidate keys. Extend the example: each student gets one TA per course, and each TA works for exactly one course.

\`\`\`text
ta_assignment(student_id, course_id, ta)
FDs: (student_id, course_id) → ta
     ta → course_id
candidate keys: (student_id, course_id) and (student_id, ta)
\`\`\`

\`ta → course_id\` breaks BCNF because ta is not a super key. It is still 3NF because course_id is prime (part of a candidate key). The anomaly: a TA's course is repeated for every student they help. The BCNF decomposition is:

\`\`\`text
ta_course(ta, course_id)
student_ta(student_id, ta)
\`\`\`

That split is lossless (joining them back gives the original rows) but it loses the dependency \`(student_id, course_id) → ta\`. No single table can enforce "one TA per student per course" anymore. That is the classic tradeoff: 3NF decomposition can always be lossless and dependency preserving, BCNF is always lossless but may not preserve dependencies.

Lossless join means the decomposition can be joined back without inventing fake rows. A split of R into R1 and R2 is lossless if the shared columns are a key of R1 or of R2.

Higher forms in one line: 4NF removes multivalued dependencies (a teacher's courses and a teacher's hobbies stored in one table produce a cross product), 5NF removes join dependencies. Interviewers rarely go past BCNF.

When to denormalize. Normalized schemas are great for writes and correctness, but reads need joins. You deliberately add redundancy when:

- Reads vastly outnumber writes and the join is the bottleneck (a feed, a product page).
- Analytics and data warehouses, which use star schemas with wide fact tables.
- You want precomputed values like \`order.total\` or \`post.comment_count\`.
- The data is in a store that has no joins (many NoSQL systems).

The cost is that you now must keep copies in sync, with triggers, application code, materialized views or background jobs, and you accept some write overhead and staleness. A good interview answer: normalize to 3NF by default, then denormalize specific hot paths with a measured reason.`,
    },
    {
      id: "dbms-acid",
      title: "Transactions and ACID, and how each is built",
      minutes: 9,
      body: `A transaction is a group of operations that the database treats as one unit. The classic example is a bank transfer of 100 from A to B:

\`\`\`sql
BEGIN;
UPDATE account SET balance = balance - 100 WHERE id = 'A';
UPDATE account SET balance = balance + 100 WHERE id = 'B';
COMMIT;
\`\`\`

ACID is the set of guarantees, and good candidates explain how each one is actually implemented.

Atomicity: all or nothing. If the server crashes after the first UPDATE, money must not vanish. Either both updates happen or neither does.

- How: the database records enough information to undo changes. Before changing a page it writes an undo record (old value) to the log. On ROLLBACK or after a crash, uncommitted changes are undone. Postgres takes a different route with MVCC: new row versions from a transaction that never committed are simply invisible, and VACUUM cleans them up later.

Consistency: a transaction takes the database from one valid state to another. Constraints (PRIMARY KEY, FOREIGN KEY, CHECK, UNIQUE, NOT NULL) hold before and after. In the transfer, total money is the same before and after.

- How: the database checks declared constraints and aborts the transaction if one is violated. Business rules that are not declared ("total money is unchanged") are the application's job. The C is partly the developer's responsibility, which is a nice point to make.

Isolation: concurrent transactions do not see each other's half done work. Ideally the result equals some serial order (serializability). Someone reading balances mid transfer should never see A debited but B not yet credited.

- How: locks (two phase locking) and or multiversion concurrency control (MVCC, readers see a snapshot). The isolation level decides how strict this is. See the next two lessons.

Durability: once COMMIT returns, the change survives a crash or power loss.

- How: write ahead logging (WAL). Every change is first written to an append only log, and the log is flushed to disk (fsync) before COMMIT returns. The actual data pages can be written later, lazily. After a crash the database replays the log (redo) to recover committed work. Replication to other machines adds protection against losing the whole disk.

The write ahead rule: a modified data page may not be written to disk before the log record describing that change is on disk. And a transaction counts as committed only once its commit record is on disk.

What happens during COMMIT, step by step (a common question):

- The transaction's changes are already in memory pages (the buffer pool) and their log records are in the log buffer.
- The database writes a commit record to the log and flushes the log to durable storage with fsync. This is the moment the transaction becomes durable.
- Locks held by the transaction are released (strict 2PL holds write locks until here), and in MVCC the transaction is marked committed so its versions become visible to new snapshots.
- COMMIT returns success to the client.
- Later, a checkpoint or background writer flushes the dirty data pages. Group commit batches many transactions into one fsync for throughput.

Crash recovery in the ARIES style has three passes: analysis (scan the log from the last checkpoint to find what was in flight), redo (repeat history, reapply all logged changes so pages match the log), undo (roll back transactions that never committed). Checkpoints bound how much log must be replayed.

Why log instead of writing pages directly? The log is sequential, which is fast on any disk, while data pages are scattered. And a page write can be torn by a crash, while a log record is small and checksummed. Steal and no force is the buffer policy most databases use: dirty pages of uncommitted transactions may be written early (steal, so undo is needed) and pages need not be forced to disk at commit (no force, so redo is needed).

Savepoints let you roll back part of a transaction: \`SAVEPOINT s1\`, then \`ROLLBACK TO s1\`. Autocommit mode, the default in most clients, wraps each statement in its own transaction.`,
    },
    {
      id: "dbms-iso",
      title: "Isolation levels and the anomalies they prevent",
      minutes: 9,
      body: `Full serializability is expensive, so databases offer weaker isolation levels that allow some anomalies in exchange for speed. You should be able to name each anomaly, give a two transaction example, and say which level stops it.

The anomalies:

- Dirty read: T1 reads data T2 wrote but has not committed. T2 rolls back, so T1 acted on data that never existed.
- Non repeatable read: T1 reads a row, T2 updates it and commits, T1 reads the same row again and gets a different value.
- Phantom read: T1 runs \`SELECT ... WHERE dept = 10\` twice. In between, T2 inserts a new row matching that condition. The second read returns an extra "phantom" row. Different from non repeatable read because it is about the set of rows, not the value of one row.
- Lost update: T1 and T2 both read balance 100, both add something, both write. The second write overwrites the first, and one deposit is lost.
- Write skew: T1 and T2 each read an overlapping set, each make a decision based on it, and each update a different row. Neither overwrote the other, but together they break a rule. Classic: two doctors are on call, the rule is at least one must stay on call. Both check "is someone else on call?" see yes, and both go off call at the same time.

The four standard levels, from weakest to strongest:

\`\`\`text
level              dirty read  non repeatable  phantom
READ UNCOMMITTED   possible    possible        possible
READ COMMITTED     prevented   possible        possible
REPEATABLE READ    prevented   prevented       possible (by the standard)
SERIALIZABLE       prevented   prevented       prevented
\`\`\`

Lost update and write skew are not in the original standard table, which is why interviewers ask about them:

- Lost update can happen at READ COMMITTED if you read then write in two steps. Fix it with an atomic statement (\`UPDATE ... SET balance = balance + 50\`), a locking read (\`SELECT ... FOR UPDATE\`), optimistic locking with a version column, or a higher level. Postgres REPEATABLE READ detects it and aborts one transaction. MySQL REPEATABLE READ does not detect it for a plain read followed by a write.
- Write skew is allowed by snapshot isolation (which is what Postgres REPEATABLE READ and Oracle SERIALIZABLE actually provide). Only true SERIALIZABLE prevents it, for example Postgres SSI (serializable snapshot isolation), or locking the rows you read with FOR UPDATE.

How real engines differ (strong interview signal):

- Postgres default is READ COMMITTED. Its REPEATABLE READ is snapshot isolation and also prevents phantoms. Its READ UNCOMMITTED behaves like READ COMMITTED, so dirty reads never happen. SERIALIZABLE uses SSI and aborts transactions with a serialization error that the app must retry.
- MySQL InnoDB default is REPEATABLE READ. Plain SELECTs read from a consistent snapshot. Locking reads and writes use next key locks (a row lock plus a gap lock) to block inserts into a range, which prevents phantoms for those statements.
- Oracle and SQL Server default to READ COMMITTED. SQL Server also offers SNAPSHOT isolation.

How the levels are implemented, roughly:

- READ COMMITTED with locks: take short read locks released right after each read, hold write locks until commit. With MVCC: each statement sees a fresh snapshot of committed data.
- REPEATABLE READ with locks: hold read locks until commit. With MVCC: one snapshot for the whole transaction.
- SERIALIZABLE with locks: also lock ranges (predicate or next key locks) so phantoms cannot appear. With MVCC: track read and write dependencies and abort when a dangerous cycle could form (SSI).

Practical advice to say: use the default (READ COMMITTED) for most work, use atomic updates or SELECT FOR UPDATE for read modify write, and use SERIALIZABLE with a retry loop for logic that checks a condition across rows (balances, inventory, on call rules).`,
    },
    {
      id: "dbms-cc",
      title: "Concurrency control: locks, 2PL, deadlocks, MVCC",
      minutes: 9,
      body: `Concurrency control is how the database keeps transactions isolated while still running them at the same time.

Schedules. A schedule is an interleaving of operations from several transactions. A schedule is serializable if its result equals some serial order. Two operations conflict if they touch the same item, come from different transactions, and at least one is a write (read write, write read, write write). A schedule is conflict serializable if you can reorder non conflicting operations to reach a serial schedule. Test: build a precedence graph with an edge Ti to Tj when an operation of Ti conflicts with a later one of Tj. No cycle means conflict serializable.

Locks.

- Shared lock (S, read lock): many transactions can hold it at once.
- Exclusive lock (X, write lock): only one holder, and no shared locks at the same time.
- Granularity: row, page, table. Intention locks (IS, IX) on the table say "I hold locks on some rows inside", so a table lock request can be checked quickly.

Two phase locking (2PL). Each transaction has a growing phase, where it only acquires locks, and a shrinking phase, where it only releases them. Once it releases any lock it can never acquire another. 2PL guarantees conflict serializability.

- Basic 2PL can cause cascading aborts: T2 reads something T1 wrote and released early, then T1 aborts, so T2 must abort too.
- Strict 2PL holds all exclusive locks until commit or abort. No cascading aborts. This is what most lock based databases do.
- Rigorous (strong strict) 2PL holds all locks until the end.
- 2PL does not prevent deadlocks.

Deadlocks. T1 locks row A and wants B, T2 locks B and wants A. Both wait forever. The four conditions are the same as in operating systems: mutual exclusion, hold and wait, no preemption, circular wait.

How databases handle them:

- Detection: build a wait for graph (edge T1 to T2 if T1 waits on a lock T2 holds) and look for cycles. When one is found, pick a victim (often the youngest or the one that did the least work), roll it back, and return a deadlock error. InnoDB checks immediately, Postgres checks after waiting \`deadlock_timeout\` (1 second by default). This is the main approach in practice.
- Timeouts: give up after waiting too long. Simple but can abort transactions that were not deadlocked.
- Prevention with timestamps: wait die (an older transaction may wait for a younger one, a younger one requesting a lock held by an older one dies and restarts) and wound wait (an older transaction wounds, that is aborts, the younger holder, a younger one waits). Restarted transactions keep their original timestamp so they eventually become old and win.

What you do as an application developer: access rows in a consistent order (always lock the lower account id first in a transfer), keep transactions short, avoid user think time inside a transaction, use proper indexes so updates lock fewer rows, and retry on deadlock errors.

Pessimistic vs optimistic concurrency.

- Pessimistic: assume conflicts are likely, lock first. \`SELECT ... FOR UPDATE\` locks the rows until commit. Good when contention is high, like seat booking for a hot concert.
- Optimistic: assume conflicts are rare, do not lock, check at write time. The common version uses a version column:

\`\`\`sql
-- read
SELECT id, qty, version FROM item WHERE id = 7;      -- qty 5, version 3
-- write only if nobody changed it since we read
UPDATE item SET qty = 4, version = version + 1
WHERE id = 7 AND version = 3;
-- 0 rows updated means someone else won, re-read and retry
\`\`\`

Optimistic is great for low contention and for long user edits (a form open for minutes), and it is how many ORMs implement it. Under high contention you waste work on retries.

MVCC (multiversion concurrency control). Instead of overwriting a row, a write creates a new version. Each transaction reads from a snapshot, the versions committed before it started (or before the statement started, at READ COMMITTED). The headline benefit: readers never block writers and writers never block readers. Writers still block other writers on the same row.

- Postgres stores every version in the table itself, tagged with the creating and deleting transaction ids (xmin and xmax). Old versions pile up as dead tuples and VACUUM removes them, which is why long running transactions cause table bloat.
- InnoDB and Oracle update the row in place and keep old versions in an undo log, rebuilding older versions on demand for readers that need them.
- MVCC alone gives snapshot isolation. To get full serializability you add something on top, like SSI in Postgres or locking reads.

Optimistic concurrency at the engine level (validation based protocols) works in three phases: read, validate, write. Timestamp ordering assigns each transaction a timestamp and rejects operations that arrive "too late". These are textbook topics, mention them if asked, but 2PL, MVCC and the version column are what come up most.`,
    },
    {
      id: "dbms-index",
      title: "Indexing: B+ trees, hash, clustered, composite, covering",
      minutes: 10,
      body: `An index is an extra data structure that lets the database find rows without scanning the whole table. It trades extra storage and slower writes for faster reads.

Without an index, \`WHERE email = 'a@b.com'\` on 100 million rows is a full table scan, O(n). With a B+ tree index it is a few page reads, O(log n).

B+ tree, the default index in almost every relational database:

- A balanced tree where every leaf is at the same depth.
- Internal nodes hold only keys and child pointers, used for routing. Leaves hold the keys plus either the row itself or a pointer to it.
- Leaves are linked to their neighbors, so range scans (\`BETWEEN\`, \`>\`, \`ORDER BY\`) walk sideways along the leaves without going back up.
- Each node is a disk page (often 8 or 16 KB), so it holds hundreds of keys. With a fanout of a few hundred, three or four levels cover hundreds of millions of rows. That is why lookups are O(log n) with a huge base: the height grows like log base fanout of n.
- Inserts and deletes keep it balanced by splitting and merging nodes.

Why B+ tree and not a binary search tree? Disk and memory are read in pages. A binary tree with a billion keys is 30 levels deep, 30 random page reads. A B+ tree with fanout 500 is 4 levels. And why B+ tree over B tree? Putting data only in leaves makes internal nodes smaller (higher fanout) and the linked leaves make range scans cheap.

Hash index: hashes the key to a bucket. O(1) on average for equality lookups, but useless for ranges, sorting and prefix searches, because hashing destroys order. Postgres supports hash indexes explicitly, InnoDB builds an internal adaptive hash index on its own, and in memory stores and key value systems use hashing everywhere.

Clustered vs non clustered.

- A clustered index stores the table rows themselves in index order. The leaf pages are the data. There can be only one per table because rows can only be physically sorted one way. In InnoDB the primary key is always the clustered index. In SQL Server the primary key is clustered by default.
- A non clustered (secondary) index is a separate structure whose leaves hold the key and a pointer to the row. In InnoDB that pointer is the primary key value, so a secondary index lookup does two tree searches: secondary index to find the primary key, then the clustered index to find the row. That second step is sometimes called a bookmark lookup or going back to the table.
- Postgres has no clustered index in this sense. Tables are heaps and every index is secondary. The CLUSTER command sorts the table once but does not keep it sorted.
- Clustered indexes make range scans on the key very fast. They also make the choice of primary key matter: a random UUID primary key scatters inserts across the tree and causes page splits.

Composite index and the leftmost prefix rule. An index on \`(last_name, first_name, age)\` is sorted by last_name, then first_name within that, then age. Like a phone book.

- Can use it: \`WHERE last_name = 'Lee'\`, \`WHERE last_name = 'Lee' AND first_name = 'Ann'\`, all three columns, and \`ORDER BY last_name, first_name\`.
- Cannot seek with it: \`WHERE first_name = 'Ann'\` alone or \`WHERE age = 30\` alone, because those are not a prefix. (Some engines do a skip scan, but do not count on it.)
- A range on a column stops the seek from using the columns after it. With \`WHERE last_name = 'Lee' AND first_name > 'A' AND age = 30\`, age cannot narrow the seek.
- Column order advice: equality columns first, then the range or sort column. Put the more selective equality column first when everything else is equal.

Covering index. If the index contains every column the query needs, the database answers from the index alone and never touches the table (an index only scan). For \`SELECT email FROM users WHERE last_name = 'Lee'\`, an index on \`(last_name, email)\` covers it. Postgres and SQL Server let you add non key payload columns with \`INCLUDE (email)\`.

Selectivity and cardinality. An index helps when it narrows to a small fraction of rows. An index on a boolean \`is_active\` where 95 percent are true rarely helps. The optimizer may decide a full scan is cheaper than thousands of random lookups, and it is often right.

When an index hurts or gets ignored:

- Every INSERT, UPDATE and DELETE must also update every index. Too many indexes slow writes and use memory and disk.
- Functions on the column: \`WHERE LOWER(email) = 'x'\` cannot use an index on email. Use an expression index or store normalized data.
- Leading wildcard: \`LIKE '%son'\` cannot use a B+ tree, \`LIKE 'son%'\` can.
- Implicit type casts, like comparing a text column to a number.
- Low selectivity, or tiny tables where a scan is faster.
- OR across different columns can prevent a single index from being used.

Other kinds to recognize: unique index (enforces uniqueness), partial index (\`WHERE deleted = false\`), expression index, full text index (inverted index), GiST and R trees for geometry, bitmap indexes in warehouses for low cardinality columns, and LSM trees used by write heavy stores (RocksDB, Cassandra) that buffer writes in memory and merge sorted files in the background.

EXPLAIN shows the plan the optimizer chose. \`EXPLAIN ANALYZE\` (Postgres) actually runs the query and shows real times and row counts. What to look for:

\`\`\`sql
EXPLAIN ANALYZE
SELECT * FROM orders WHERE customer_id = 42 ORDER BY created_at DESC LIMIT 10;
\`\`\`

- Seq Scan on a big table where you expected an Index Scan.
- Estimated rows far from actual rows, which usually means stale statistics (run ANALYZE).
- Sort nodes that an index on \`(customer_id, created_at)\` would remove.
- Nested loops over large inputs without an index on the inner side.`,
    },
    {
      id: "dbms-objects",
      title: "Views, stored procedures and triggers",
      minutes: 6,
      body: `These are objects that live in the database alongside tables.

Views. A view is a saved query that you can select from like a table. It stores no data, the query runs each time.

\`\`\`sql
CREATE VIEW active_customers AS
SELECT id, name, email FROM customer WHERE deleted_at IS NULL;

SELECT * FROM active_customers WHERE name LIKE 'A%';
\`\`\`

Why use them:

- Simplify repeated complex joins.
- Security: grant access to the view but not the base table, hiding columns like salary.
- Logical data independence: change the underlying tables and keep the view's shape stable for apps.

Simple views (one table, no aggregates or DISTINCT) are often updatable, meaning INSERT and UPDATE through them go to the base table. \`WITH CHECK OPTION\` stops you from inserting rows through the view that the view itself would not show.

Materialized views store the result physically. Reads are fast, but the data is a snapshot that must be refreshed (\`REFRESH MATERIALIZED VIEW\` in Postgres, or incrementally in some engines). Use them for expensive aggregates on dashboards where a little staleness is fine. Interview contrast: a view is always fresh and costs work on every read, a materialized view is fast to read and can be stale.

Stored procedures and functions. Code stored and run inside the database (PL/pgSQL, T-SQL, PL/SQL).

\`\`\`sql
CREATE PROCEDURE transfer(src INT, dst INT, amt NUMERIC)
LANGUAGE plpgsql AS $$
BEGIN
  UPDATE account SET balance = balance - amt WHERE id = src;
  UPDATE account SET balance = balance + amt WHERE id = dst;
END $$;

CALL transfer(1, 2, 100);
\`\`\`

Pros: fewer network round trips, logic close to the data, a permission boundary (apps may call the procedure but not touch tables), plans can be cached. Cons: harder to version, test and debug, ties you to one vendor's language, and puts load on the database, which is the hardest tier to scale. A function usually returns a value and can be used inside a query. A procedure is called on its own and, in many engines, can manage transactions.

Triggers. Code that runs automatically when an INSERT, UPDATE or DELETE happens on a table, BEFORE or AFTER the change, once per row or once per statement.

\`\`\`sql
CREATE TRIGGER set_updated_at
BEFORE UPDATE ON orders
FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
\`\`\`

Good uses: audit logs, maintaining \`updated_at\`, keeping a denormalized counter in sync, enforcing a rule that a CHECK constraint cannot express. Risks: hidden side effects that surprise developers, slower writes, triggers firing other triggers, and harder debugging. A common interview opinion: keep triggers small and few, and prefer constraints when a constraint can do the job.

Related: sequences and identity columns generate ids, and a cursor lets procedural code walk a result one row at a time (usually slower than one set based statement, which is the point interviewers want you to make).`,
    },
    {
      id: "dbms-nosql",
      title: "SQL vs NoSQL and the four NoSQL families",
      minutes: 8,
      body: `NoSQL is a loose name for databases that drop some part of the relational model (fixed schema, joins, or full ACID across everything) to gain flexibility or easier horizontal scaling. It means "not only SQL", not "never SQL".

Relational (SQL) strengths: a fixed schema with constraints, joins and ad hoc queries, strong ACID transactions across many rows and tables, and a mature optimizer. Weaknesses: scaling writes beyond one machine is hard (sharding a relational DB by hand is painful), and schema changes on huge tables need care.

The four NoSQL families:

- Document stores (MongoDB, Couchbase, Firestore). Store JSON like documents, each can have a different shape. You keep data that is read together in one document (an order with its line items embedded), so many reads need no join. Good for content, catalogs, user profiles. Watch out for documents that grow without bound and for data duplicated across documents.
- Key value stores (Redis, DynamoDB, Riak, etcd). A giant hash map: get, put, delete by key. Very fast and simple to scale. Good for caches, sessions, rate limit counters, shopping carts, feature flags. You can only look things up by key, so you design keys around access patterns. DynamoDB adds sort keys and secondary indexes, so it sits between key value and document.
- Wide column stores (Cassandra, HBase, Google Bigtable, ScyllaDB). Rows are identified by a partition key, and within a partition data is sorted by a clustering key, with columns that can vary per row. Built for huge write volumes spread over many machines (they use LSM trees). Good for time series, event logs, messaging, IoT. You model one table per query and avoid joins. Not the same thing as a columnar analytics database (Redshift, BigQuery, ClickHouse), which stores each column separately for fast scans.
- Graph databases (Neo4j, Amazon Neptune). Nodes and edges with properties, queried by traversal (Cypher, Gremlin). Good when relationships are the data: social graphs, recommendations, fraud rings, knowledge graphs. A multi hop query that needs many self joins in SQL is a short traversal here.

When to choose NoSQL (what interviewers want to hear is the reasoning, not a slogan):

- Very high write throughput or data size beyond one machine, with simple access patterns (by user id, by device and time).
- Flexible or rapidly changing schema, such as varied product attributes.
- Low latency key lookups, like a cache or session store.
- The data is naturally a graph or naturally a document.
- You can live with eventual consistency or limited transactions for that data.

When to stay with SQL: you need multi row transactions (money, inventory), complex queries and reporting, strong integrity constraints, or you do not know all your query patterns yet. Postgres also handles JSON (\`jsonb\`) well, so "we need flexible fields" alone is not a reason to leave.

The lines have blurred. MongoDB has multi document transactions, DynamoDB has transactions, and NewSQL systems (Google Spanner, CockroachDB, YugabyteDB) give SQL and serializable transactions while scaling horizontally. Many real systems use both: Postgres for orders and payments, Redis for caching and sessions, Elasticsearch for search, a wide column store for event history. This is called polyglot persistence.

Data modeling difference in one sentence: in SQL you model the data and then write queries, in most NoSQL systems you start from the queries and shape the data to serve them.`,
    },
    {
      id: "dbms-dist",
      title: "CAP, BASE, replication and sharding",
      minutes: 9,
      body: `Once data lives on more than one machine you have to make tradeoffs. These are the basics for new grad interviews and system design rounds.

CAP theorem. A distributed data store can guarantee at most two of these three when a network partition happens:

- Consistency (C): every read sees the latest write, as if there were one copy (this is linearizability, not the C in ACID).
- Availability (A): every request to a non failing node gets a response, without guaranteeing it is the latest data.
- Partition tolerance (P): the system keeps working even when messages between nodes are lost.

Partitions will happen in any real network, so P is not optional. The real choice is: during a partition, do you refuse some requests to stay consistent (CP) or answer with possibly stale data to stay available (AP)? When there is no partition, you can have both.

- CP examples: ZooKeeper, etcd, HBase, and relational databases with synchronous replication. A minority side of a partition stops accepting writes.
- AP examples: Cassandra, Riak, DynamoDB in its default eventually consistent mode. Every side keeps serving and they reconcile later.
- Many systems are tunable, so name the configuration, not just the product.

PACELC extends CAP: if Partition, choose Availability or Consistency, Else (normal operation) choose Latency or Consistency. It captures that even without failures, stronger consistency costs latency because you wait for more replicas.

BASE is the philosophy of AP systems, the opposite end from ACID:

- Basically Available: the system answers, maybe with stale or partial data.
- Soft state: state may change over time even without new input, as replicas converge.
- Eventual consistency: if writes stop, all replicas eventually agree.

Consistency models between strong and eventual that are worth naming: read your writes (you always see your own updates), monotonic reads (you never go back in time), causal consistency (effects are seen after their causes).

Replication: keeping copies of the same data on several machines, for availability, durability and read scaling.

- Leader follower (primary replica, also called master slave). All writes go to the leader, which streams its log to followers. Reads can go to followers. Simple and common (Postgres, MySQL). Failover promotes a follower when the leader dies.
- Synchronous vs asynchronous. Synchronous: the leader waits for a follower to confirm before COMMIT returns. No data loss on failover, but higher latency and a stuck follower blocks writes. Asynchronous: faster, but a crash can lose the last few commits, and followers lag. Semi synchronous waits for at least one follower.
- Replication lag causes visible bugs: you post a comment, reload, read from a lagging follower, and your comment is gone. Fixes: read your own writes from the leader for a short time, or route a user to the same replica.
- Multi leader: several nodes accept writes (multi region setups). You must resolve write conflicts, for example last write wins or merging.
- Leaderless (Dynamo style, Cassandra): write to and read from several replicas. With N replicas, W write acks and R read replies, choosing R + W > N means read and write sets overlap, so a read sees at least one up to date copy. N = 3, W = 2, R = 2 is a common choice.

Sharding (horizontal partitioning): splitting rows across machines so each holds a subset. Replication copies the same data, sharding splits different data. Real systems do both: each shard is replicated.

- Range based: shard by key ranges (A to F, G to M). Range queries are efficient, but sequential keys like timestamps create a hot shard.
- Hash based: shard = hash(key) mod N. Spreads load evenly, but range queries hit every shard, and changing N moves almost every key.
- Consistent hashing: place nodes and keys on a ring, each key goes to the next node clockwise. Adding or removing a node moves only about 1/N of the keys. Virtual nodes smooth out the load. Used by Cassandra and DynamoDB.
- Directory based: a lookup service maps keys to shards. Flexible, but the directory must be fast and highly available.

Choosing a shard key is the key decision: high cardinality, even distribution, and matching the most common access pattern (shard by user_id if most queries are per user). Problems sharding brings: hot keys (a celebrity account), cross shard joins and transactions (need two phase commit or a design that avoids them), resharding as data grows, and global secondary indexes.

Vertical partitioning means splitting columns into different tables (rarely used columns moved out). Vertical scaling means a bigger machine. Horizontal scaling means more machines. Do not mix these up in an interview.

Two phase commit (2PC), for transactions across shards: a coordinator asks every participant to prepare (vote yes after making the change durable but not visible), and if all vote yes it tells them to commit. It is atomic but blocking: if the coordinator dies after prepare, participants wait holding locks. Sagas are the microservice alternative: a chain of local transactions with compensating actions to undo earlier steps.`,
    },
  ],
  qa: [
    {
      id: "dbms-qa-why-dbms",
      lesson: "dbms-intro",
      level: 1,
      q: "Why use a DBMS instead of storing data in files?",
      a: "Files leave every application to solve the hard problems itself. A DBMS gives me a query language so I do not write custom parsing for every question, constraints that keep data valid, transactions so a half finished change never sticks, safe concurrent access for many users, crash recovery from a log, and fine grained permissions. It also removes redundancy, because one copy of the customer table serves every app instead of each app keeping its own file that drifts out of sync.",
      follow: { q: "When would plain files still be fine?", a: "For single user, append only or read mostly data with no concurrent writers, like logs, config or a static dataset for a batch job. Even then SQLite is often easier than rolling your own format." },
    },
    {
      id: "dbms-qa-schema-instance",
      lesson: "dbms-intro",
      level: 1,
      q: "What is the difference between a schema and an instance, and what is data independence?",
      a: "The schema is the structure: table names, columns, types and constraints. The instance is the actual data at a given moment, which changes all the time while the schema rarely does. Data independence means changing one level without breaking the level above. Physical independence lets me add an index or move storage without touching queries, and logical independence lets me change tables while apps keep working through views.",
    },
    {
      id: "dbms-qa-keys",
      lesson: "dbms-keys",
      level: 1,
      q: "Explain super key, candidate key, primary key and foreign key.",
      a: "A super key is any set of columns that uniquely identifies a row. A candidate key is a minimal super key, so removing any column makes it no longer unique. The primary key is the candidate key I choose as the main identifier, it must be unique and not NULL, and a table has one. A foreign key is a column that must match a key in another table, which enforces referential integrity. For example in employee, emp_id and email are both candidate keys, I pick emp_id as primary, email becomes an alternate key, and dept_id is a foreign key to department.",
      follow: { q: "What is a composite key?", a: "A key made of two or more columns, like (student_id, course_id) in an enrollment table where neither column is unique by itself." },
    },
    {
      id: "dbms-qa-pk-unique",
      lesson: "dbms-keys",
      level: 1,
      q: "What is the difference between a primary key and a unique key?",
      a: "Both enforce uniqueness, but a table has only one primary key and can have many unique constraints. Primary key columns can never be NULL, while a unique column can hold NULLs (Postgres and MySQL allow many, SQL Server allows one). In InnoDB and SQL Server the primary key is the clustered index by default, so it also decides physical row order, while a unique constraint creates a secondary index. Foreign keys usually reference the primary key, though they can reference any unique key.",
    },
    {
      id: "dbms-qa-surrogate",
      lesson: "dbms-keys",
      level: 2,
      q: "Surrogate key or natural key, which do you prefer for a primary key?",
      a: "Usually a surrogate key, like an auto increment bigint, because it is small, never changes and makes foreign keys and joins cheap. Natural keys like email can change and then every referencing row has to change too. I still put a UNIQUE constraint on the natural key so duplicates cannot sneak in. If the table is write heavy and clustered on the primary key, I avoid random UUIDs because they scatter inserts and cause page splits, and use ordered ids like UUIDv7 instead.",
    },
    {
      id: "dbms-qa-mn",
      lesson: "dbms-er",
      level: 1,
      q: "How do you model a many to many relationship, like students and courses?",
      a: "With a junction table, say enrollment, that has a foreign key to student and a foreign key to course. Its primary key is usually the pair (student_id, course_id), which also stops a student from enrolling twice in the same course. Any attribute of the relationship itself, like grade or enrolled_at, goes in the junction table. For a one to many relationship I skip the junction table and put the foreign key on the many side.",
      follow: { q: "What is a weak entity?", a: "An entity that cannot be identified on its own, like an order line item. Its key is the owner key plus a partial key, such as (order_id, line_no), and it is usually deleted with the owner." },
    },
    {
      id: "dbms-qa-schema-design",
      lesson: "dbms-er",
      level: 2,
      q: "Design a schema for a simple library: books, members and loans.",
      a: "I would have book(id, isbn unique, title, author_id), author(id, name), member(id, email unique, name) and loan(id, book_copy_id, member_id, borrowed_at, due_at, returned_at). I add a book_copy(id, book_id) table because the library owns several physical copies of the same title, and loans are of a copy, not a title. Loan connects copies and members and keeps history, and returned_at NULL means the copy is still out. Then I would check it against real queries, like which copies are overdue, which needs an index on (returned_at, due_at).",
    },
    {
      id: "dbms-qa-order",
      lesson: "dbms-sql-order",
      level: 2,
      q: "In what order does SQL logically evaluate a SELECT?",
      a: "FROM and JOIN first to build the rows, then WHERE filters rows, GROUP BY makes groups, HAVING filters groups, SELECT computes output columns and window functions, DISTINCT removes duplicates, ORDER BY sorts and finally LIMIT and OFFSET cut the result. That explains why I cannot use a SELECT alias in WHERE but can in ORDER BY, why aggregates are not allowed in WHERE, and why I have to wrap a window function in a subquery to filter on it. The optimizer can physically reorder steps, but the result has to match this logical order.",
    },
    {
      id: "dbms-qa-union",
      lesson: "dbms-sql-order",
      level: 1,
      q: "UNION vs UNION ALL?",
      a: "Both stack the results of two queries that have the same number of compatible columns. UNION removes duplicate rows, which means an extra sort or hash step. UNION ALL keeps every row and is faster. I default to UNION ALL and only use UNION when I actually need deduplication, for example when the two sources can overlap and I want each value once.",
    },
    {
      id: "dbms-qa-delete-truncate",
      lesson: "dbms-sql-order",
      level: 1,
      q: "What is the difference between DELETE, TRUNCATE and DROP?",
      a: "DELETE is DML that removes the rows matching a WHERE, one row at a time, logs each row, fires triggers and can be rolled back. TRUNCATE removes all rows at once by deallocating pages, is much faster, takes no WHERE, usually resets the identity counter and does not fire row triggers. Whether it can be rolled back depends on the engine (yes in Postgres and SQL Server inside a transaction, no in MySQL and Oracle where it commits implicitly). DROP removes the whole table, including its structure, indexes and constraints.",
    },
    {
      id: "dbms-qa-joins",
      lesson: "dbms-joins",
      level: 1,
      q: "Explain the different types of joins.",
      a: "An inner join keeps only rows that match on both sides. A left join keeps every row from the left table and fills NULLs where the right side has no match, and a right join is the mirror. A full outer join keeps everything from both sides. A cross join is the Cartesian product, every row with every row, and a self join joins a table to itself with aliases, like matching employees to their managers in the same table.",
      follow: { q: "How do you emulate FULL OUTER JOIN in MySQL?", a: "Take a LEFT JOIN and UNION it with a RIGHT JOIN (or the LEFT JOIN with tables swapped, filtered to unmatched rows, using UNION ALL to avoid deduping real duplicates)." },
    },
    {
      id: "dbms-qa-left-where",
      lesson: "dbms-joins",
      level: 3,
      q: "Why does my LEFT JOIN return the same rows as an INNER JOIN?",
      a: "Almost always because there is a condition on the right table in the WHERE clause. For left rows with no match, the right columns are NULL, so a condition like WHERE o.status = 'paid' evaluates to UNKNOWN and those rows get filtered out, which is exactly what an inner join does. The fix is to move the right table condition into the ON clause, so it limits which right rows match without removing left rows. The exception is WHERE o.id IS NULL, which is the intended anti join pattern.",
    },
    {
      id: "dbms-qa-not-in",
      lesson: "dbms-joins",
      level: 3,
      q: "Find customers who never placed an order. Why might NOT IN give the wrong answer?",
      a: "I would write SELECT * FROM customer c WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id), or a LEFT JOIN with WHERE o.id IS NULL. NOT IN breaks if the subquery returns any NULL, because x NOT IN (1, 2, NULL) expands to x <> 1 AND x <> 2 AND x <> NULL, and the last part is UNKNOWN, so no row ever passes and you get zero results. NOT EXISTS only checks whether a matching row exists, so NULLs do not matter. If I must use NOT IN, I filter WHERE customer_id IS NOT NULL inside the subquery.",
    },
    {
      id: "dbms-qa-where-having",
      lesson: "dbms-agg",
      level: 1,
      q: "What is the difference between WHERE and HAVING?",
      a: "WHERE filters individual rows before grouping, so it cannot use aggregate functions. HAVING filters groups after GROUP BY, so it can, like HAVING COUNT(*) > 5. If a condition does not need an aggregate I put it in WHERE, because filtering early means fewer rows get grouped. For example, departments with more than 5 active employees is WHERE active = true GROUP BY dept_id HAVING COUNT(*) > 5.",
      follow: { q: "Can you use HAVING without GROUP BY?", a: "Yes. The whole table is treated as one group, so SELECT COUNT(*) FROM t HAVING COUNT(*) > 10 returns one row or none." },
    },
    {
      id: "dbms-qa-count",
      lesson: "dbms-agg",
      level: 1,
      q: "What is the difference between COUNT(*), COUNT(col) and COUNT(DISTINCT col)?",
      a: "COUNT(*) counts rows, including rows where every column is NULL. COUNT(col) counts only rows where col is not NULL. COUNT(DISTINCT col) counts the distinct non NULL values. So on a table with salaries 100, 90, 90 and NULL, they return 4, 3 and 2.",
    },
    {
      id: "dbms-qa-correlated",
      lesson: "dbms-subq",
      level: 2,
      q: "What is a correlated subquery and how would you rewrite one?",
      a: "A correlated subquery references a column from the outer query, so logically it is evaluated once per outer row. For example, employees earning more than their own department average uses WHERE salary > (SELECT AVG(salary) FROM employee e2 WHERE e2.dept_id = e.dept_id). I can rewrite it as a join to a grouped derived table or CTE of department averages, or use AVG(salary) OVER (PARTITION BY dept_id) and filter in an outer query. Modern optimizers often decorrelate automatically, but the rewrite makes the cost predictable.",
    },
    {
      id: "dbms-qa-cte",
      lesson: "dbms-subq",
      level: 2,
      q: "When would you use a CTE, and what is a recursive CTE?",
      a: "A CTE names a subquery with WITH so a multi step query reads top to bottom and a piece can be referenced more than once. It is mainly for readability, it is not automatically faster. A recursive CTE has an anchor query and a recursive part joined by UNION ALL, and it repeats the recursive part on the previous step results until nothing new comes out. I use it for hierarchies like an org chart or a category tree, and I guard against cycles by tracking depth or visited ids.",
    },
    {
      id: "dbms-qa-nth-salary",
      lesson: "dbms-window",
      level: 2,
      q: "Find the Nth highest salary. Give several ways.",
      a: "With DENSE_RANK: rank salaries descending in a CTE and select where rank = N, which handles ties correctly. With LIMIT and OFFSET: SELECT DISTINCT salary FROM employee ORDER BY salary DESC LIMIT 1 OFFSET N minus 1, where DISTINCT matters or duplicates shift the answer. With a correlated subquery: select the salary where exactly N minus 1 distinct salaries are greater, which works without window functions. For the second highest specifically, SELECT MAX(salary) FROM employee WHERE salary < (SELECT MAX(salary) FROM employee) is a classic. I would also mention returning NULL when there is no Nth salary, which the MAX version does naturally.",
      follow: { q: "Why DENSE_RANK and not RANK?", a: "RANK skips numbers after ties, so with salaries 100, 90, 90, 80 there is no rank 3 and asking for the third highest returns nothing. DENSE_RANK gives 80 rank 3." },
    },
    {
      id: "dbms-qa-rank",
      lesson: "dbms-window",
      level: 2,
      q: "What is the difference between ROW_NUMBER, RANK and DENSE_RANK?",
      a: "All three number rows in a window by the ORDER BY. ROW_NUMBER gives every row a unique number even when values tie. RANK gives tied rows the same number and then skips, like 1, 2, 2, 4. DENSE_RANK gives tied rows the same number with no gaps, like 1, 2, 2, 3. I use ROW_NUMBER to pick exactly one row per group, such as the latest order per customer, and DENSE_RANK for questions like the top 3 distinct salaries.",
    },
    {
      id: "dbms-qa-window-vs-group",
      lesson: "dbms-window",
      level: 2,
      q: "How are window functions different from GROUP BY?",
      a: "GROUP BY collapses each group into one output row, so you lose the individual rows. A window function computes a value over a group of rows but keeps every row, so I can show each employee next to their department average. The PARTITION BY in OVER plays the role of GROUP BY, ORDER BY sets the order inside the partition, and a frame like ROWS BETWEEN 6 PRECEDING AND CURRENT ROW controls running and moving calculations. Because they run in SELECT, I filter on them in an outer query.",
    },
    {
      id: "dbms-qa-null",
      lesson: "dbms-null",
      level: 2,
      q: "Why does WHERE col = NULL return no rows?",
      a: "Because any comparison with NULL gives UNKNOWN, not TRUE, and WHERE keeps only rows where the condition is TRUE. SQL uses three valued logic: TRUE, FALSE and UNKNOWN. To test for NULL you use IS NULL or IS NOT NULL, and for NULL safe comparison IS DISTINCT FROM in Postgres or the <=> operator in MySQL. The same rule makes WHERE salary <> 100 skip rows where salary is NULL, which surprises people.",
      follow: { q: "Where are NULLs treated as equal to each other?", a: "In GROUP BY (all NULLs form one group), DISTINCT, UNION and set operations. Not in comparisons and usually not in UNIQUE constraints." },
    },
    {
      id: "dbms-qa-normalization",
      lesson: "dbms-norm",
      level: 1,
      q: "What is normalization and why do we do it?",
      a: "Normalization is organizing tables so each fact is stored in exactly one place, by splitting tables based on functional dependencies. It removes redundancy and the anomalies it causes: update anomalies where changing one fact means editing many rows, insert anomalies where you cannot add a fact without unrelated data, and delete anomalies where removing one row loses another fact. For example, storing instructor office in every enrollment row means an office move touches hundreds of rows. Normalized tables are smaller, consistent and easy to write to, at the cost of more joins on reads.",
    },
    {
      id: "dbms-qa-nf",
      lesson: "dbms-norm",
      level: 2,
      q: "Walk me through 1NF, 2NF and 3NF.",
      a: "1NF means atomic values with no repeating groups, so no comma separated list of phones in one column. 2NF adds that no non key column depends on just part of a composite key, so in enrollment(student_id, course_id, student_name, grade) the student_name must move to a student table. 3NF adds no transitive dependencies, so if course_id determines instructor and instructor determines office, the office moves to an instructor table. The phrase to remember is that every non key column depends on the key, the whole key, and nothing but the key.",
    },
    {
      id: "dbms-qa-bcnf",
      lesson: "dbms-norm",
      level: 3,
      q: "What is the difference between 3NF and BCNF?",
      a: "Both look at every nontrivial functional dependency X determines A. BCNF requires X to be a super key, always. 3NF also allows it when A is a prime attribute, meaning A is part of some candidate key. So a table can be in 3NF but not BCNF when it has overlapping candidate keys. Example: ta_assignment(student, course, ta) where each student has one TA per course and each TA works for one course. The dependency ta determines course breaks BCNF because ta is not a key, but course is prime so it is still 3NF.",
      follow: { q: "Why not always go to BCNF?", a: "A BCNF decomposition is always lossless but may lose a dependency. Splitting into (ta, course) and (student, ta) means no single table can enforce one TA per student per course anymore, while 3NF can always preserve dependencies." },
    },
    {
      id: "dbms-qa-denorm",
      lesson: "dbms-norm",
      level: 2,
      q: "When would you denormalize?",
      a: "When reads dominate and a join on a hot path is the measured bottleneck, for example storing comment_count on a post instead of counting on every page view, or embedding the author name in a feed item. Data warehouses denormalize on purpose with star schemas. The price is keeping copies in sync with triggers, application code, materialized views or jobs, plus extra write work and some risk of staleness. I normalize to 3NF by default and denormalize specific paths with a reason.",
    },
    {
      id: "dbms-qa-acid",
      lesson: "dbms-acid",
      level: 1,
      q: "Explain ACID using a bank transfer.",
      a: "Moving 100 from A to B is two updates in one transaction. Atomicity means both updates happen or neither does, so a crash between them cannot make money disappear, which is done with an undo log or MVCC versions. Consistency means constraints hold before and after, like no negative balance if there is a CHECK, and total money is unchanged. Isolation means another transaction never sees A debited but B not yet credited, done with locks or MVCC snapshots. Durability means once COMMIT returns the transfer survives a crash, because the log was flushed to disk first.",
      follow: { q: "Which property is partly the application's responsibility?", a: "Consistency. The database enforces declared constraints, but rules like the total balance staying the same depend on the application writing correct transactions." },
    },
    {
      id: "dbms-qa-commit",
      lesson: "dbms-acid",
      level: 3,
      q: "What actually happens when a transaction commits?",
      a: "The changes are already in buffer pool pages in memory and their log records are in the WAL buffer. On COMMIT the database appends a commit record and flushes the log to disk with fsync, and that flush is the moment the transaction becomes durable. Then it releases the locks it held (strict 2PL keeps write locks until now), or marks the transaction committed so its MVCC versions become visible, and returns success. The dirty data pages are written later by a checkpoint or background writer. If it crashes before they are written, recovery replays the log.",
      follow: { q: "Why not just write the data pages at commit?", a: "They are scattered random writes and can be torn by a crash. The log is a small sequential append, so flushing it is much faster, and group commit batches many transactions into one fsync." },
    },
    {
      id: "dbms-qa-wal",
      lesson: "dbms-acid",
      level: 2,
      q: "What is write ahead logging?",
      a: "WAL means every change is recorded in an append only log before the modified data page is written to disk, and a transaction is committed only once its commit record is on disk. After a crash the database redoes logged changes for committed transactions and undoes uncommitted ones, so it gets both atomicity and durability. It also lets the database write data pages lazily, since the log already holds the truth. Postgres streaming replication works by shipping this same WAL to replicas.",
    },
    {
      id: "dbms-qa-iso",
      lesson: "dbms-iso",
      level: 2,
      q: "Explain the isolation levels and the anomalies each prevents.",
      a: "Read uncommitted allows dirty reads, seeing data another transaction has not committed. Read committed prevents dirty reads but allows non repeatable reads, where a row changes between two reads in my transaction. Repeatable read keeps rows I have read stable, but the standard still allows phantoms, new rows appearing in a range query. Serializable prevents all of these and behaves as if transactions ran one at a time. Postgres, Oracle and SQL Server default to read committed and MySQL InnoDB defaults to repeatable read.",
      follow: { q: "Does repeatable read allow phantoms in practice?", a: "Depends on the engine. Postgres repeatable read is snapshot isolation, so no phantoms. InnoDB prevents them for locking reads with next key locks and reads plain SELECTs from a snapshot." },
    },
    {
      id: "dbms-qa-write-skew",
      lesson: "dbms-iso",
      level: 3,
      q: "What is write skew, and which isolation level prevents it?",
      a: "Write skew is when two transactions read the same data, each makes a decision from it, and each writes a different row, so neither overwrote the other but together they break a rule. The classic case is two doctors on call where at least one must stay: both see the other is on call and both go off call at once. Snapshot isolation allows it, and that includes Postgres repeatable read. Only true serializable prevents it, like Postgres SSI, or I can lock the rows I read with SELECT FOR UPDATE.",
    },
    {
      id: "dbms-qa-lost-update",
      lesson: "dbms-iso",
      level: 2,
      q: "What is a lost update and how do you prevent it?",
      a: "Two transactions read the same value, both compute a new value from it, and both write, so the second write silently erases the first. For example both read stock 10, both sell one and both write 9, when the answer should be 8. Fixes: do it atomically in one UPDATE that sets stock to stock minus 1, lock the row first with SELECT FOR UPDATE, use optimistic locking with a version column, or run at an isolation level that detects it, like Postgres repeatable read.",
    },
    {
      id: "dbms-qa-deadlock",
      lesson: "dbms-cc",
      level: 2,
      q: "What is a deadlock in a database and how is it handled?",
      a: "A deadlock is when transactions wait on each other in a cycle, like T1 holding a lock on row A and waiting for B while T2 holds B and waits for A. Databases detect it by building a wait for graph and looking for cycles, then pick a victim, roll it back and return a deadlock error. InnoDB checks right away and Postgres checks after deadlock_timeout. Some systems use lock timeouts or prevention schemes like wait die and wound wait. On my side I lock rows in a consistent order, keep transactions short and retry on the error.",
    },
    {
      id: "dbms-qa-2pl",
      lesson: "dbms-cc",
      level: 2,
      q: "What is two phase locking?",
      a: "Each transaction first acquires locks in a growing phase and then releases them in a shrinking phase, and once it releases any lock it can never take another. That rule guarantees conflict serializable schedules. Basic 2PL can cause cascading aborts, so real systems use strict 2PL, which holds write locks until commit or abort. 2PL does not prevent deadlocks, so the database still needs detection.",
    },
    {
      id: "dbms-qa-optimistic",
      lesson: "dbms-cc",
      level: 2,
      q: "How does optimistic locking with a version column work?",
      a: "Each row has a version number. I read the row with its version, do my work without holding locks, then write with UPDATE ... SET qty = 4, version = version + 1 WHERE id = 7 AND version = 3. If someone else changed the row first, the version no longer matches, the update affects zero rows, and I re-read and retry or report a conflict. It suits low contention and long user edits, while pessimistic locking with SELECT FOR UPDATE suits hot rows where retries would waste a lot of work.",
      follow: { q: "Why not use a timestamp instead of a version number?", a: "You can, but clocks have limited resolution and can skew across servers, so two updates in the same tick might look identical. An integer version is exact." },
    },
    {
      id: "dbms-qa-mvcc",
      lesson: "dbms-cc",
      level: 3,
      q: "What is MVCC and what problem does it solve?",
      a: "MVCC keeps multiple versions of a row so readers can see a consistent snapshot without taking locks. A write creates a new version instead of overwriting, and each transaction sees only versions committed before its snapshot. The big win is that readers do not block writers and writers do not block readers, only writers on the same row block each other. Postgres keeps old versions in the table and cleans them with VACUUM, while InnoDB and Oracle keep them in an undo log. On its own MVCC gives snapshot isolation, so preventing write skew needs something extra like SSI.",
      follow: { q: "What is a downside of MVCC?", a: "Old versions pile up. A long running transaction keeps them alive, which causes bloat in Postgres or a growing undo log in InnoDB." },
    },
    {
      id: "dbms-qa-index-ologn",
      lesson: "dbms-index",
      level: 2,
      q: "How does an index make a lookup O(log n)?",
      a: "A B+ tree index keeps keys sorted in a balanced tree where every node is a disk page holding hundreds of keys. A lookup starts at the root and at each level picks the child whose range contains the key, so the number of page reads equals the height, which is log base fanout of n. With a fanout around 500, four levels cover billions of rows, compared to a full scan of every page. The leaves are linked, so a range query finds the start in O(log n) and then reads along the leaves.",
      follow: { q: "Why a B+ tree and not a hash index or binary tree?", a: "A hash index is O(1) for equality but cannot do ranges or ORDER BY. A binary tree has fanout 2, so it is about 30 levels for a billion keys, meaning 30 random reads instead of 4." },
    },
    {
      id: "dbms-qa-clustered",
      lesson: "dbms-index",
      level: 2,
      q: "What is the difference between a clustered and a non clustered index?",
      a: "A clustered index stores the table rows themselves in index order, so the leaf pages are the data, and there can only be one per table. A non clustered index is a separate structure whose leaves hold the key and a pointer back to the row. In InnoDB the primary key is the clustered index, and secondary indexes store the primary key as their pointer, so a secondary lookup does two tree searches. Clustered indexes make range scans on the key fast, and Postgres has no clustered index at all, its tables are heaps.",
    },
    {
      id: "dbms-qa-why-not-all",
      lesson: "dbms-index",
      level: 2,
      q: "Why not put an index on every column?",
      a: "Every index has to be updated on every insert, update and delete, so many indexes slow writes a lot and take disk and memory, pushing hot data out of cache. Many would never be used, since an index on a low selectivity column like a status flag rarely beats a scan, and single column indexes do not help multi column filters as well as one good composite index. They also give the optimizer more plans to consider. I add indexes based on actual query patterns and EXPLAIN output, and drop unused ones.",
    },
    {
      id: "dbms-qa-covering",
      lesson: "dbms-index",
      level: 2,
      q: "What is a covering index?",
      a: "An index that contains every column a query needs, so the database can answer from the index alone without visiting the table. For SELECT email FROM users WHERE last_name = 'Lee', an index on (last_name, email) covers it and you get an index only scan. In Postgres and SQL Server I can add payload columns with INCLUDE so they are stored in the leaves without being part of the sort key. It saves the second lookup into the table, which is often most of the cost.",
    },
    {
      id: "dbms-qa-composite",
      lesson: "dbms-index",
      level: 3,
      q: "You have an index on (a, b, c). Which queries can use it?",
      a: "It is sorted by a, then b, then c, like a phone book, so it supports filters on a prefix: a alone, a and b, or all three, and ORDER BY a, b. A query on b alone or c alone cannot seek with it, because those rows are scattered across the index. A range on a column stops the seek there, so WHERE a = 1 AND b > 5 AND c = 2 seeks on a and b and only filters on c. That is why I put equality columns first and the range or sort column last.",
    },
    {
      id: "dbms-qa-slow-query",
      lesson: "dbms-index",
      level: 3,
      q: "A query is slow. How do you investigate?",
      a: "I run EXPLAIN ANALYZE to see the actual plan, timings and row counts. I look for sequential scans on big tables, estimated rows far from actual rows (stale statistics, so I run ANALYZE), expensive sorts, and nested loops without an index on the inner side. Then I check whether the WHERE clause defeats an index, like a function on the column, a leading wildcard LIKE or a type mismatch. Fixes are usually a composite or covering index matching the filter and sort, rewriting the query, or fetching fewer columns and rows.",
    },
    {
      id: "dbms-qa-views",
      lesson: "dbms-objects",
      level: 1,
      q: "What is a view, and how is it different from a materialized view?",
      a: "A view is a saved query that I can select from like a table. It stores no data, so it is always up to date, and it is useful for hiding complex joins or restricting which columns a user can see. A materialized view stores the result physically, so reads are fast, but the data is a snapshot that must be refreshed. I would use a materialized view for an expensive dashboard aggregate where a few minutes of staleness is fine.",
    },
    {
      id: "dbms-qa-triggers",
      lesson: "dbms-objects",
      level: 2,
      q: "What are stored procedures and triggers, and what are the downsides?",
      a: "A stored procedure is code stored in the database that I call explicitly, which saves round trips and can act as a permission boundary. A trigger runs automatically before or after an insert, update or delete, which is handy for audit logs or updated_at columns. The downsides are that the logic is harder to test, version and debug, it ties you to one vendor, and triggers create hidden side effects that slow writes and surprise other developers. I keep them small and prefer constraints when a constraint can do the job.",
    },
    {
      id: "dbms-qa-nosql",
      lesson: "dbms-nosql",
      level: 2,
      q: "When would you choose NoSQL over a relational database?",
      a: "When the access patterns are simple and known and the scale or shape does not fit one relational box. Examples: a key value store like Redis for sessions and caching, a wide column store like Cassandra for huge write volume time series, a document store when records vary a lot in shape and are read as a whole, or a graph database when queries are multi hop relationship traversals. I stay relational when I need multi row transactions, complex ad hoc queries, joins and strong constraints, like payments or inventory. Often the answer is both, with Postgres as the system of record and a NoSQL store for one specific workload.",
    },
    {
      id: "dbms-qa-nosql-types",
      lesson: "dbms-nosql",
      level: 1,
      q: "Name the main types of NoSQL databases with an example each.",
      a: "Document stores like MongoDB keep JSON documents that can differ in shape. Key value stores like Redis or DynamoDB look things up by key only and are very fast. Wide column stores like Cassandra or Bigtable partition rows by key and sort within a partition, built for heavy writes across many machines. Graph databases like Neo4j store nodes and edges and are queried by traversal.",
    },
    {
      id: "dbms-qa-cap",
      lesson: "dbms-dist",
      level: 2,
      q: "Explain the CAP theorem.",
      a: "When a network partition splits a distributed system, it cannot be both consistent, meaning every read sees the latest write, and available, meaning every request gets an answer. Since partitions will happen, the real choice is what to do during one: a CP system like ZooKeeper or etcd refuses some requests to stay consistent, and an AP system like Cassandra keeps answering with possibly stale data and reconciles later. When there is no partition you can have both. PACELC adds that even without partitions you trade latency for consistency.",
      follow: { q: "Is the C in CAP the same as the C in ACID?", a: "No. CAP consistency is linearizability, every read seeing the latest write. ACID consistency is about constraints and valid states." },
    },
    {
      id: "dbms-qa-replication-sharding",
      lesson: "dbms-dist",
      level: 2,
      q: "What is the difference between replication and sharding?",
      a: "Replication keeps full copies of the same data on several machines, for availability, durability and spreading reads. Sharding splits the data so each machine holds a different subset, which spreads writes and storage. Real systems combine them, each shard is replicated. Replication brings problems like replication lag and failover, and sharding brings problems like choosing a shard key, hot keys and cross shard queries and transactions.",
      follow: { q: "How do you pick a shard key?", a: "High cardinality, even spread and matching the main access pattern, like user_id when most queries are per user. Avoid monotonically increasing keys with range sharding, because every new row lands on the same shard." },
    },
    {
      id: "dbms-qa-consistent-hashing",
      lesson: "dbms-dist",
      level: 3,
      q: "Why use consistent hashing instead of hash mod N for sharding?",
      a: "With hash(key) mod N, changing N from 4 to 5 changes the shard for most keys, so almost all data has to move. Consistent hashing puts nodes and keys on a ring and assigns each key to the next node clockwise, so adding or removing a node only moves the keys in that node's slice, about 1/N of them. Virtual nodes, where each server owns many points on the ring, smooth out uneven load. Cassandra and DynamoDB use this approach.",
    },
    {
      id: "dbms-qa-quorum",
      lesson: "dbms-dist",
      level: 3,
      q: "In a leaderless replicated store, what does R + W > N mean?",
      a: "N is the number of replicas for a key, W is how many must acknowledge a write and R is how many I read from. If R + W > N, any read set overlaps any write set in at least one replica, so a read sees at least one copy of the latest successful write and can pick it by version. With N = 3, W = 2 and R = 2 I can lose one node and still read and write consistently. Lowering W or R gives faster, more available operations with weaker guarantees.",
    },
  ],
  quiz: [
    {
      id: "dbms-mcq-candidate",
      lesson: "dbms-keys",
      q: "In employee(emp_id, email, name), emp_id and email are each unique. Which is a candidate key?",
      options: [
        "{emp_id, email}",
        "{emp_id, name}",
        "{name}",
        "{email}",
      ],
      correct: 3,
      why: "A candidate key is a minimal super key. {email} alone is unique and you cannot remove anything from it. {emp_id, email} and {emp_id, name} are super keys, but not minimal, because emp_id alone already works.",
    },
    {
      id: "dbms-mcq-unique-null",
      lesson: "dbms-keys",
      q: "Which statement about PRIMARY KEY vs UNIQUE is true?",
      options: [
        "Both forbid NULL values",
        "A table can have several primary keys if they are on different columns",
        "A table can have several UNIQUE constraints but only one primary key, and only the primary key forbids NULL",
        "UNIQUE columns cannot be referenced by a foreign key",
      ],
      correct: 2,
      why: "Primary key columns are always NOT NULL and there is one per table. UNIQUE columns may hold NULL (several in Postgres and MySQL, one in SQL Server), and a foreign key may reference any unique key, not just the primary key.",
    },
    {
      id: "dbms-mcq-fk-side",
      lesson: "dbms-er",
      q: "A department has many employees, each employee belongs to one department. Where does the foreign key go?",
      options: [
        "On employee, referencing department",
        "On department, referencing employee",
        "In a junction table employee_department",
        "On both tables, pointing at each other",
      ],
      correct: 0,
      why: "The foreign key goes on the many side. Each employee row stores one dept_id. Putting it on department would need a list of employee ids in one column, which breaks 1NF. A junction table is only needed for many to many.",
    },
    {
      id: "dbms-mcq-weak",
      lesson: "dbms-er",
      q: "What is the primary key of a weak entity like order_item?",
      options: [
        "Its own surrogate id, with no link to the order",
        "The owner key alone, order_id",
        "Any column, since weak entities do not need keys",
        "The owner key plus a partial key, such as (order_id, line_no)",
      ],
      correct: 3,
      why: "A weak entity cannot be identified on its own. line_no 1 exists in every order, so it is unique only within one order, and the key is order_id plus line_no. order_id alone is not unique because an order has many items.",
    },
    {
      id: "dbms-mcq-union",
      lesson: "dbms-sql-order",
      q: "How many rows do the first and second query return?",
      code: `CREATE TABLE a (x INT);
INSERT INTO a VALUES (1), (2), (2);
CREATE TABLE b (x INT);
INSERT INTO b VALUES (2), (3);

SELECT COUNT(*) FROM (SELECT x FROM a UNION SELECT x FROM b) t;
SELECT COUNT(*) FROM (SELECT x FROM a UNION ALL SELECT x FROM b) t;`,
      options: [
        "4 and 5",
        "3 and 5",
        "3 and 3",
        "2 and 5",
      ],
      correct: 1,
      why: "UNION ALL simply stacks everything, 3 plus 2 is 5 rows. UNION removes duplicates across the whole result, including the duplicate 2 inside table a, leaving 1, 2, 3. A common mistake is thinking UNION only removes rows that appear in both inputs, which would give 4.",
    },
    {
      id: "dbms-mcq-alias-where",
      lesson: "dbms-sql-order",
      q: "What happens when you run this in Postgres?",
      code: `SELECT name, salary * 12 AS annual
FROM employee
WHERE annual > 100000;`,
      options: [
        "It returns employees whose annual pay is over 100000",
        "It returns every employee, the WHERE is ignored",
        "An error, because the alias annual does not exist yet when WHERE runs",
        "It works only if you add GROUP BY annual",
      ],
      correct: 2,
      why: "WHERE is evaluated before SELECT, so the alias has not been defined at that point. Repeat the expression (WHERE salary * 12 > 100000) or wrap the query in a subquery or CTE. ORDER BY annual would be fine because ORDER BY runs after SELECT. SQLite and MySQL are lax here, which is why people get surprised in Postgres.",
    },
    {
      id: "dbms-mcq-order",
      lesson: "dbms-sql-order",
      q: "Which list is the correct logical evaluation order?",
      options: [
        "SELECT, FROM, WHERE, GROUP BY, HAVING, ORDER BY, LIMIT",
        "FROM, WHERE, SELECT, GROUP BY, HAVING, ORDER BY, LIMIT",
        "FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT",
        "FROM, GROUP BY, WHERE, HAVING, SELECT, LIMIT, ORDER BY",
      ],
      correct: 2,
      why: "Rows are built (FROM), filtered (WHERE), grouped (GROUP BY), groups filtered (HAVING), then output columns are computed (SELECT), sorted (ORDER BY) and cut (LIMIT). SELECT comes late even though you write it first, which is why its aliases are not visible in WHERE.",
    },
    {
      id: "dbms-mcq-truncate",
      lesson: "dbms-sql-order",
      q: "Which is true of TRUNCATE compared to DELETE without a WHERE?",
      options: [
        "It accepts a WHERE clause to remove some rows",
        "It removes the table definition along with the data",
        "It deallocates pages instead of deleting row by row, so it is faster, and it does not fire row DELETE triggers",
        "It logs every deleted row so it can be undone in every database",
      ],
      correct: 2,
      why: "TRUNCATE empties the whole table at once with minimal logging, usually resets the identity counter and skips row triggers. It takes no WHERE, and it keeps the table, unlike DROP. Whether it can be rolled back depends on the engine (Postgres yes, MySQL no), so \"in every database\" is wrong.",
    },
    {
      id: "dbms-mcq-notin-null",
      lesson: "dbms-joins",
      q: "What does the last query return?",
      code: `CREATE TABLE customers (id INT);
INSERT INTO customers VALUES (1), (2), (3);
CREATE TABLE orders (customer_id INT);
INSERT INTO orders VALUES (1), (NULL);

SELECT id FROM customers
WHERE id NOT IN (SELECT customer_id FROM orders);`,
      options: [
        "Customers 2 and 3",
        "Customers 2, 3 and a NULL row",
        "No rows at all",
        "An error, because the subquery returns a NULL",
      ],
      correct: 2,
      why: "The subquery returns 1 and NULL. For id 2 the test becomes 2 <> 1 AND 2 <> NULL, which is TRUE AND UNKNOWN, so UNKNOWN, and WHERE drops it. Every row ends up UNKNOWN, so nothing comes back. It is not an error, it is silent. Use NOT EXISTS or filter the NULLs out of the subquery to get 2 and 3.",
    },
    {
      id: "dbms-mcq-notexists",
      lesson: "dbms-joins",
      q: "What does the last query return?",
      code: `CREATE TABLE customers (id INT);
INSERT INTO customers VALUES (1), (2), (3);
CREATE TABLE orders (customer_id INT);
INSERT INTO orders VALUES (1), (NULL);

SELECT c.id FROM customers c
WHERE NOT EXISTS (
  SELECT 1 FROM orders o WHERE o.customer_id = c.id
)
ORDER BY c.id;`,
      options: [
        "No rows at all",
        "Only customer 1",
        "Customers 1, 2 and 3",
        "Customers 2 and 3",
      ],
      correct: 3,
      why: "NOT EXISTS asks whether any order row matches this customer. The NULL order row never matches anyone, so it is simply ignored. Customers 2 and 3 have no matching order, so both are returned. This is why NOT EXISTS is the safe way to write an anti join.",
    },
    {
      id: "dbms-mcq-left-where",
      lesson: "dbms-joins",
      q: "How many rows does the query return?",
      code: `CREATE TABLE employee (id INT, name TEXT);
INSERT INTO employee VALUES (1, 'Ana'), (2, 'Ben'), (3, 'Cy');
CREATE TABLE orders (emp_id INT, status TEXT);
INSERT INTO orders VALUES (1, 'paid'), (1, 'open'), (2, 'paid');

SELECT e.name, o.status
FROM employee e
LEFT JOIN orders o ON o.emp_id = e.id
WHERE o.status = 'paid';`,
      options: [
        "3 rows, with Cy shown next to NULL",
        "2 rows, Ana and Ben",
        "4 rows",
        "1 row, only Ana",
      ],
      correct: 1,
      why: "Cy has no orders, so after the LEFT JOIN Cy gets o.status = NULL. The WHERE test NULL = 'paid' is UNKNOWN, so Cy is filtered out, and Ana's open order is filtered out too. What is left is one paid row each for Ana and Ben, exactly what an inner join gives. To keep Cy, move the status test into the ON clause.",
    },
    {
      id: "dbms-mcq-left-on",
      lesson: "dbms-joins",
      q: "The status filter is now in the ON clause. How many rows come back?",
      code: `CREATE TABLE employee (id INT, name TEXT);
INSERT INTO employee VALUES (1, 'Ana'), (2, 'Ben'), (3, 'Cy');
CREATE TABLE orders (emp_id INT, status TEXT);
INSERT INTO orders VALUES (1, 'paid'), (1, 'open'), (2, 'paid');

SELECT e.name, o.status
FROM employee e
LEFT JOIN orders o ON o.emp_id = e.id AND o.status = 'paid'
ORDER BY e.id;`,
      options: [
        "3 rows: Ana paid, Ben paid, Cy NULL",
        "2 rows, Ana and Ben",
        "4 rows, Ana twice",
        "1 row per order, so 3 rows with no Cy",
      ],
      correct: 0,
      why: "In the ON clause the condition only decides which order rows match. Ana matches only her paid order, Ben matches his paid order, and Cy matches nothing but a LEFT JOIN keeps every left row, so Cy appears with NULL. The open order does not match, so Ana is not duplicated.",
    },
    {
      id: "dbms-mcq-selfjoin",
      lesson: "dbms-joins",
      q: "How many rows does the self join return?",
      code: `CREATE TABLE emp (id INT, name TEXT, manager_id INT);
INSERT INTO emp VALUES
  (1, 'Ana', NULL), (2, 'Ben', 1), (3, 'Cy', 1), (4, 'Di', 2);

SELECT e.name, m.name AS manager
FROM emp e
JOIN emp m ON m.id = e.manager_id
ORDER BY e.id;`,
      options: [
        "4",
        "2",
        "16",
        "3",
      ],
      correct: 3,
      why: "Each row pairs an employee with their manager. Ana has manager_id NULL, which matches no one in an inner join, so Ana is dropped. Ben, Cy and Di each find their manager, giving 3 rows. Use a LEFT JOIN to keep Ana with a NULL manager.",
    },
    {
      id: "dbms-mcq-semi",
      lesson: "dbms-joins",
      q: "Customer 1 has 3 orders. You want each customer who has at least one order listed once. Which is best?",
      options: [
        "WHERE EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id)",
        "An INNER JOIN to orders with no DISTINCT",
        "A CROSS JOIN to orders",
        "A LEFT JOIN to orders with WHERE o.id IS NULL",
      ],
      correct: 0,
      why: "EXISTS is a semi join: it returns each customer once no matter how many orders match. An inner join returns customer 1 three times. The LEFT JOIN with IS NULL is the anti join, which returns customers with no orders.",
    },
    {
      id: "dbms-mcq-count",
      lesson: "dbms-agg",
      q: "What does the query return?",
      code: `CREATE TABLE emp (name TEXT, salary INT);
INSERT INTO emp VALUES
  ('Ana', 100), ('Ben', 90), ('Cy', 90), ('Di', NULL);

SELECT COUNT(*), COUNT(salary), COUNT(DISTINCT salary)
FROM emp;`,
      options: [
        "4, 3, 2",
        "4, 4, 3",
        "3, 3, 2",
        "4, 3, 3",
      ],
      correct: 0,
      why: "COUNT(*) counts all 4 rows. COUNT(salary) skips the NULL, so 3. COUNT(DISTINCT salary) counts distinct non NULL values, 100 and 90, so 2. The tempting 4, 3, 3 treats NULL as a distinct value, but DISTINCT counting ignores NULLs too.",
    },
    {
      id: "dbms-mcq-having",
      lesson: "dbms-agg",
      q: "What does the query return?",
      code: `CREATE TABLE emp (name TEXT, dept TEXT);
INSERT INTO emp VALUES
  ('Ana', 'Eng'), ('Ben', 'Eng'), ('Cy', 'Eng'),
  ('Di', 'Ops'), ('Ed', 'Ops'), ('Flo', NULL);

SELECT dept, COUNT(*)
FROM emp
GROUP BY dept
HAVING COUNT(*) >= 2
ORDER BY dept;`,
      options: [
        "Eng 3, Ops 2 and a NULL group with 1",
        "Only Eng 3",
        "Eng 3 and Ops 2",
        "An error, because HAVING needs a WHERE clause first",
      ],
      correct: 2,
      why: "GROUP BY makes three groups: Eng with 3, Ops with 2 and one group for the NULL department with 1. HAVING then keeps only groups with at least 2 rows, which drops the NULL group. HAVING works fine without WHERE.",
    },
    {
      id: "dbms-mcq-empty-sum",
      lesson: "dbms-agg",
      q: "No row has dept = 'Legal'. What does the query return?",
      code: `CREATE TABLE emp (dept TEXT, salary INT);
INSERT INTO emp VALUES ('Eng', 100), ('Ops', 80);

SELECT COUNT(*), SUM(salary) FROM emp WHERE dept = 'Legal';`,
      options: [
        "One row: 0 and NULL",
        "One row: 0 and 0",
        "One row: NULL and NULL",
        "No rows",
      ],
      correct: 0,
      why: "An aggregate query with no GROUP BY always returns exactly one row. Over zero input rows COUNT gives 0, but SUM, AVG, MIN and MAX give NULL. That is why reports wrap sums in COALESCE(SUM(x), 0).",
    },
    {
      id: "dbms-mcq-avg-null",
      lesson: "dbms-agg",
      q: "What does AVG(bonus) return?",
      code: `CREATE TABLE emp (name TEXT, bonus INT);
INSERT INTO emp VALUES ('Ana', 100), ('Ben', NULL), ('Cy', 50);

SELECT AVG(bonus) FROM emp;`,
      options: [
        "75",
        "50",
        "NULL",
        "150",
      ],
      correct: 0,
      why: "AVG ignores NULLs, so it is (100 + 50) divided by 2, not by 3. If you want missing bonuses counted as zero, write AVG(COALESCE(bonus, 0)), which gives 50.",
    },
    {
      id: "dbms-mcq-count-left",
      lesson: "dbms-agg",
      q: "What does the row for Cy show?",
      code: `CREATE TABLE employee (id INT, name TEXT);
INSERT INTO employee VALUES (1, 'Ana'), (2, 'Cy');
CREATE TABLE orders (id INT, emp_id INT);
INSERT INTO orders VALUES (10, 1), (11, 1);

SELECT e.name, COUNT(*), COUNT(o.id)
FROM employee e
LEFT JOIN orders o ON o.emp_id = e.id
WHERE e.name = 'Cy'
GROUP BY e.name;`,
      options: [
        "Cy, 0, 0",
        "Cy, 1, 0",
        "Cy, 1, 1",
        "Cy does not appear",
      ],
      correct: 1,
      why: "The LEFT JOIN keeps Cy as one row with NULL order columns. COUNT(*) counts that row, so 1. COUNT(o.id) skips the NULL, so 0. When counting children through a LEFT JOIN, always count a column from the right table.",
    },
    {
      id: "dbms-mcq-int-div",
      lesson: "dbms-agg",
      q: "In Postgres (or SQLite), what does this return when 1 of 2 tasks is done?",
      code: `CREATE TABLE task (done INT);
INSERT INTO task VALUES (1), (0);

SELECT SUM(CASE WHEN done = 1 THEN 1 ELSE 0 END) / COUNT(*)
FROM task;`,
      options: [
        "0.5",
        "0",
        "1",
        "NULL",
      ],
      correct: 1,
      why: "Both the SUM and COUNT are integers, so the division is integer division and 1 / 2 truncates to 0. Multiply by 1.0 or cast to a decimal first. MySQL is an exception, its / always does decimal division, which is one more reason not to rely on it.",
    },
    {
      id: "dbms-mcq-rank",
      lesson: "dbms-window",
      q: "What are rnk and dense for the row with score 80?",
      code: `CREATE TABLE s (name TEXT, score INT);
INSERT INTO s VALUES ('a', 100), ('b', 90), ('c', 90), ('d', 80);

SELECT name,
       RANK()       OVER (ORDER BY score DESC) AS rnk,
       DENSE_RANK() OVER (ORDER BY score DESC) AS dense
FROM s
ORDER BY score DESC, name;`,
      options: [
        "rnk = 3, dense = 3",
        "rnk = 4, dense = 3",
        "rnk = 4, dense = 4",
        "rnk = 3, dense = 4",
      ],
      correct: 1,
      why: "The two 90s tie at 2. RANK then skips to 4, because three rows come before 80. DENSE_RANK does not leave gaps, so 80 gets 3. That gap is why DENSE_RANK is the one to use for Nth highest distinct value.",
    },
    {
      id: "dbms-mcq-offset",
      lesson: "dbms-window",
      q: "This is meant to find the third highest salary. What does it return?",
      code: `CREATE TABLE emp (salary INT);
INSERT INTO emp VALUES (100), (90), (90), (80);

SELECT salary FROM emp
ORDER BY salary DESC
LIMIT 1 OFFSET 2;`,
      options: [
        "80",
        "100",
        "NULL",
        "90",
      ],
      correct: 3,
      why: "Sorted descending the rows are 100, 90, 90, 80. OFFSET 2 skips two rows and lands on the second 90. The third highest distinct salary is 80, which you get with SELECT DISTINCT salary or with DENSE_RANK. Duplicates are the classic bug in this question.",
    },
    {
      id: "dbms-mcq-running",
      lesson: "dbms-window",
      q: "What running_total is shown on the row (2, 20)?",
      code: `CREATE TABLE sales (d INT, amt INT);
INSERT INTO sales VALUES (1, 10), (2, 20), (2, 5), (3, 1);

SELECT d, amt,
       SUM(amt) OVER (ORDER BY d) AS running_total
FROM sales
ORDER BY d, amt;`,
      options: [
        "35",
        "30",
        "20",
        "36",
      ],
      correct: 0,
      why: "With ORDER BY and no frame, the default frame is RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW, and RANGE includes every peer row with the same d. Both d = 2 rows therefore see 10 + 20 + 5 = 35. You would get 30 for one of them only with ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW and a fixed order.",
    },
    {
      id: "dbms-mcq-window-where",
      lesson: "dbms-window",
      q: "Why does this query fail?",
      code: `SELECT name, dept, salary
FROM employee
WHERE ROW_NUMBER() OVER (PARTITION BY dept ORDER BY salary DESC) = 1;`,
      options: [
        "Window functions are computed in SELECT, after WHERE, so they cannot be used in WHERE",
        "ROW_NUMBER needs a PARTITION BY",
        "You must use RANK instead of ROW_NUMBER in a filter",
        "WHERE cannot compare a number to a function",
      ],
      correct: 0,
      why: "WHERE runs before SELECT in the logical order, and window values do not exist yet. Compute the ROW_NUMBER in a subquery or CTE and filter on it in the outer query. PARTITION BY is optional, leaving it out means one partition over all rows.",
    },
    {
      id: "dbms-mcq-where-window",
      lesson: "dbms-window",
      q: "What rank does the query show for the row with score 80?",
      code: `CREATE TABLE s (name TEXT, score INT);
INSERT INTO s VALUES ('a', 100), ('b', 90), ('c', 90), ('d', 80);

SELECT name, RANK() OVER (ORDER BY score DESC) AS r
FROM s
WHERE score = 80;`,
      options: [
        "1",
        "4",
        "3",
        "NULL",
      ],
      correct: 0,
      why: "WHERE runs before window functions are computed, so the window only ever sees the single row with score 80, and that row is rank 1 of 1. To rank among all rows and then pick one, compute the rank in a subquery or CTE and filter outside.",
    },
    {
      id: "dbms-mcq-lag",
      lesson: "dbms-window",
      q: "What is prev on the first row (day 1)?",
      code: `CREATE TABLE daily (day INT, revenue INT);
INSERT INTO daily VALUES (1, 10), (2, 15), (3, 12);

SELECT day, LAG(revenue) OVER (ORDER BY day) AS prev
FROM daily
ORDER BY day;`,
      options: [
        "0",
        "NULL",
        "10",
        "The query fails on the first row",
      ],
      correct: 1,
      why: "LAG reads the previous row in the window order, and the first row has none, so you get NULL unless you pass a default like LAG(revenue, 1, 0). It does not fail and it does not wrap around.",
    },
    {
      id: "dbms-mcq-neq-null",
      lesson: "dbms-null",
      q: "How many rows does the count return?",
      code: `CREATE TABLE emp (salary INT);
INSERT INTO emp VALUES (100), (90), (90), (80), (NULL), (70);

SELECT COUNT(*) FROM emp WHERE salary <> 90;`,
      options: [
        "4",
        "6",
        "3",
        "2",
      ],
      correct: 2,
      why: "The rows with 100, 80 and 70 pass. The two 90s fail. The NULL row gives NULL <> 90, which is UNKNOWN, and WHERE keeps only TRUE, so it is dropped too. People expect 4 because they think \"NULL is not 90\".",
    },
    {
      id: "dbms-mcq-groupby-null",
      lesson: "dbms-null",
      q: "How many rows does the GROUP BY return?",
      code: `CREATE TABLE emp (dept TEXT);
INSERT INTO emp VALUES ('Eng'), ('Eng'), (NULL), (NULL);

SELECT dept, COUNT(*) FROM emp GROUP BY dept;`,
      options: [
        "2",
        "3",
        "1",
        "4",
      ],
      correct: 0,
      why: "GROUP BY treats all NULLs as one group, even though NULL = NULL is not TRUE in a WHERE clause. So you get one group for Eng and one group for NULL, each with 2 rows.",
    },
    {
      id: "dbms-mcq-check-null",
      lesson: "dbms-null",
      q: "What happens on the INSERT?",
      code: `CREATE TABLE t (x INT CHECK (x > 0));
INSERT INTO t VALUES (NULL);
SELECT COUNT(*) FROM t;`,
      options: [
        "It fails the CHECK constraint",
        "It succeeds and stores NULL",
        "It stores 0 instead",
        "It fails because x has no default",
      ],
      correct: 1,
      why: "A CHECK constraint rejects a row only when the condition is FALSE. NULL > 0 is UNKNOWN, which is not FALSE, so the row is accepted. This is the opposite of WHERE, which keeps only TRUE. Add NOT NULL if a value is required.",
    },
    {
      id: "dbms-mcq-3vl",
      lesson: "dbms-null",
      q: "Which expression evaluates to TRUE?",
      options: [
        "NULL = NULL",
        "NULL AND TRUE",
        "NOT NULL",
        "NULL OR TRUE",
      ],
      correct: 3,
      why: "TRUE OR anything is TRUE, so NULL OR TRUE is TRUE. NULL = NULL is UNKNOWN, NULL AND TRUE is UNKNOWN, and NOT applied to UNKNOWN stays UNKNOWN.",
    },
    {
      id: "dbms-mcq-2nf",
      lesson: "dbms-norm",
      q: "enrollment(student_id, course_id, student_name, grade) has key (student_id, course_id). Which normal form does it violate first?",
      options: [
        "1NF, because it has a composite key",
        "3NF, because grade depends on the key",
        "2NF, because student_name depends on only part of the key",
        "BCNF only, it is already in 3NF",
      ],
      correct: 2,
      why: "student_id alone determines student_name, a partial dependency on a composite key, which is exactly what 2NF forbids. Composite keys are fine in 1NF, and grade depending on the whole key is what you want.",
    },
    {
      id: "dbms-mcq-3nf",
      lesson: "dbms-norm",
      q: "In course(course_id, instructor, instructor_office) with course_id → instructor and instructor → instructor_office, what is the problem?",
      options: [
        "A partial dependency, which violates 2NF",
        "A repeating group, which violates 1NF",
        "Nothing, it is in BCNF",
        "A transitive dependency, which violates 3NF",
      ],
      correct: 3,
      why: "The key has one column, so it is automatically 2NF. But instructor_office depends on the key only through instructor, a transitive dependency. Move it to instructor(instructor, instructor_office).",
    },
    {
      id: "dbms-mcq-bcnf",
      lesson: "dbms-norm",
      q: "When can a table be in 3NF but not in BCNF?",
      options: [
        "Whenever it has a composite primary key",
        "When a non key column depends on part of the key",
        "Never, 3NF and BCNF are the same",
        "When a non super key determines a prime attribute, which needs overlapping candidate keys",
      ],
      correct: 3,
      why: "BCNF demands every determinant be a super key. 3NF relaxes that when the dependent column is prime. So the gap appears only with something like ta → course where course is part of another candidate key. A partial dependency is a 2NF violation, not this.",
    },
    {
      id: "dbms-mcq-durability",
      lesson: "dbms-acid",
      q: "Which mechanism mainly provides durability?",
      options: [
        "Holding locks until commit",
        "Writing every data page to disk at commit",
        "Flushing the write ahead log to disk before COMMIT returns",
        "Running at SERIALIZABLE isolation",
      ],
      correct: 2,
      why: "A transaction is durable once its log records, including the commit record, are on stable storage. Data pages can be written later because the log can redo them. Locks and isolation are about isolation, and forcing data pages at commit is slow and unnecessary.",
    },
    {
      id: "dbms-mcq-dirty",
      lesson: "dbms-iso",
      q: "What is the weakest isolation level that prevents dirty reads?",
      options: [
        "READ UNCOMMITTED",
        "REPEATABLE READ",
        "SERIALIZABLE",
        "READ COMMITTED",
      ],
      correct: 3,
      why: "READ COMMITTED only ever shows committed data. REPEATABLE READ and SERIALIZABLE also prevent dirty reads but are stronger than needed. READ UNCOMMITTED allows them by definition (though Postgres treats it as READ COMMITTED anyway).",
    },
    {
      id: "dbms-mcq-phantom",
      lesson: "dbms-iso",
      q: "T1 runs SELECT COUNT(*) FROM orders WHERE day = today twice and gets 10, then 11, because T2 inserted and committed a row in between. What anomaly is this?",
      options: [
        "A dirty read",
        "A lost update",
        "A non repeatable read of an existing row",
        "A phantom read",
      ],
      correct: 3,
      why: "A new row appeared in the range of the query, which is a phantom. A non repeatable read is when an existing row you already read changes value. It is not dirty because T2 committed.",
    },
    {
      id: "dbms-mcq-skew",
      lesson: "dbms-iso",
      q: "Two on call doctors each check that the other is on call, then each sets themselves off call. Which isolation level reliably prevents this?",
      options: [
        "SERIALIZABLE",
        "REPEATABLE READ implemented as snapshot isolation",
        "READ COMMITTED",
        "READ UNCOMMITTED",
      ],
      correct: 0,
      why: "This is write skew. Each transaction writes a different row, so snapshot isolation sees no write conflict and lets both commit. Only true serializability, like Postgres SSI, or explicitly locking the rows you read with FOR UPDATE, stops it.",
    },
    {
      id: "dbms-mcq-default-iso",
      lesson: "dbms-iso",
      q: "What are the default isolation levels of Postgres and MySQL InnoDB?",
      options: [
        "Both SERIALIZABLE",
        "Postgres REPEATABLE READ, InnoDB READ COMMITTED",
        "Postgres READ COMMITTED, InnoDB REPEATABLE READ",
        "Both READ UNCOMMITTED",
      ],
      correct: 2,
      why: "Postgres, Oracle and SQL Server default to READ COMMITTED. MySQL InnoDB defaults to REPEATABLE READ. Few databases default to SERIALIZABLE because of the cost and the need for retries.",
    },
    {
      id: "dbms-mcq-strict2pl",
      lesson: "dbms-cc",
      q: "Why do most lock based databases use strict 2PL instead of basic 2PL?",
      options: [
        "It prevents deadlocks",
        "It allows releasing locks before acquiring new ones",
        "It removes the need for a log",
        "Holding exclusive locks until commit prevents cascading aborts",
      ],
      correct: 3,
      why: "With basic 2PL a transaction can release a write lock early, another transaction reads that value, and if the first aborts the second must abort too. Strict 2PL holds write locks until the end, so nobody reads uncommitted data. Neither form prevents deadlocks.",
    },
    {
      id: "dbms-mcq-deadlock",
      lesson: "dbms-cc",
      q: "How does a database like InnoDB or Postgres usually resolve a deadlock?",
      options: [
        "It waits until one transaction voluntarily releases its locks",
        "It finds a cycle in the wait for graph and rolls back one victim transaction",
        "It restarts the database server",
        "It commits both transactions in timestamp order",
      ],
      correct: 1,
      why: "Detection with a wait for graph plus aborting a victim is the standard approach, and the victim gets a deadlock error that the application should retry. Waiting does not help because in a cycle nobody can make progress.",
    },
    {
      id: "dbms-mcq-version",
      lesson: "dbms-cc",
      q: "With optimistic locking, UPDATE item SET qty = 4, version = 4 WHERE id = 7 AND version = 3 affects 0 rows. What does that mean?",
      options: [
        "The row is locked, so wait and run the same statement again",
        "The database is deadlocked",
        "Someone else updated the row after you read it, so re-read and retry or report a conflict",
        "The update succeeded, 0 means no errors",
      ],
      correct: 2,
      why: "The version check failed, so another transaction changed the row. Running the same statement again will keep failing because the version is now 4 or higher. You must re-read the current state and decide again.",
    },
    {
      id: "dbms-mcq-mvcc",
      lesson: "dbms-cc",
      q: "What is the main benefit of MVCC?",
      options: [
        "Writers never block other writers on the same row",
        "Readers do not block writers and writers do not block readers",
        "It prevents write skew without any extra checks",
        "It uses less storage than overwriting rows",
      ],
      correct: 1,
      why: "Readers see a snapshot of old versions while writers create new ones, so they do not wait on each other. Two writers on the same row still conflict, plain MVCC gives snapshot isolation which allows write skew, and keeping old versions costs extra storage.",
    },
    {
      id: "dbms-mcq-bplus",
      lesson: "dbms-index",
      q: "Why are B+ trees good for range queries like WHERE price BETWEEN 10 AND 20?",
      options: [
        "Keys are sorted and leaf pages are linked, so after finding 10 the scan walks along the leaves",
        "Every internal node stores full rows",
        "They hash the key to find the exact bucket",
        "They keep the tree height at exactly 1",
      ],
      correct: 0,
      why: "One descent finds the first key, then the linked leaves give every following key in order. Hashing destroys order, which is why hash indexes cannot do ranges. Internal nodes in a B+ tree store only routing keys.",
    },
    {
      id: "dbms-mcq-clustered",
      lesson: "dbms-index",
      q: "Why can a table have only one clustered index?",
      options: [
        "Databases limit the number of indexes to one",
        "The clustered index is the physical order of the rows, and rows can be stored in only one order",
        "Clustered indexes use too much memory to have two",
        "A second one would duplicate the primary key",
      ],
      correct: 1,
      why: "In a clustered index the leaf pages are the table rows. You can sort data physically only one way, so there is one clustered index and every other index is secondary.",
    },
    {
      id: "dbms-mcq-leftmost",
      lesson: "dbms-index",
      q: "There is an index on (last_name, first_name). Which filter cannot use it to seek?",
      options: [
        "WHERE last_name = 'Lee'",
        "WHERE first_name = 'Ann'",
        "WHERE last_name = 'Lee' AND first_name = 'Ann'",
        "WHERE last_name = 'Lee' AND first_name LIKE 'A%'",
      ],
      correct: 1,
      why: "The index is sorted by last_name first. Rows with first_name Ann are scattered across every last name, so there is no prefix to seek on. The other three all start with last_name, the leftmost column.",
    },
    {
      id: "dbms-mcq-covering",
      lesson: "dbms-index",
      q: "Query: SELECT email FROM users WHERE country = 'IN'. Which index lets it skip the table entirely?",
      options: [
        "(email)",
        "(country)",
        "(email, country) with no other index",
        "(country, email)",
      ],
      correct: 3,
      why: "An index on (country, email) can seek on country and has email in its leaves, so it covers the query and gives an index only scan. (country) alone finds rows but must visit the table for email. With email first the index cannot seek on country.",
    },
    {
      id: "dbms-mcq-func",
      lesson: "dbms-index",
      q: "There is a B+ tree index on email. Which predicate prevents its normal use?",
      options: [
        "WHERE email = 'a@x.com'",
        "WHERE email LIKE 'a@%'",
        "WHERE LOWER(email) = 'a@x.com'",
        "WHERE email IN ('a@x.com', 'b@x.com')",
      ],
      correct: 2,
      why: "Applying a function to the column means the index on the raw column does not match, so the database scans. Fix it with an expression index on LOWER(email) or store emails normalized. A LIKE with a fixed prefix can still use the index.",
    },
    {
      id: "dbms-mcq-index-hurt",
      lesson: "dbms-index",
      q: "Which is a real cost of adding an index?",
      options: [
        "SELECT queries become slower even when they use it",
        "The table can no longer have a primary key",
        "Every INSERT, UPDATE and DELETE on the table must also update the index",
        "Rows can no longer contain NULLs",
      ],
      correct: 2,
      why: "Indexes speed reads but every write must maintain each index, plus they use disk and buffer memory. They do not slow reads that use them, and they place no limits on keys or NULLs.",
    },
    {
      id: "dbms-mcq-matview",
      lesson: "dbms-objects",
      q: "How does a materialized view differ from a regular view?",
      options: [
        "It stores the query result physically and must be refreshed, so reads are fast but can be stale",
        "It stores no data and reruns the query on every read",
        "It can only be created on one table",
        "It is always updatable",
      ],
      correct: 0,
      why: "A regular view is a saved query that runs each time and is always fresh. A materialized view caches the result, which makes heavy aggregates cheap to read at the price of staleness until the next refresh.",
    },
    {
      id: "dbms-mcq-widecol",
      lesson: "dbms-nosql",
      q: "You need to ingest millions of sensor readings per second and read them by device and time range. Which fits best?",
      options: [
        "A graph database like Neo4j",
        "A single Postgres table with no partitioning",
        "A key value cache like Redis as the only store",
        "A wide column store like Cassandra, partitioned by device and clustered by time",
      ],
      correct: 3,
      why: "Wide column stores spread heavy writes across many nodes using LSM trees, and a partition key plus clustering key gives fast reads for one device over a time range. A graph database is for relationship traversal, one Postgres box struggles at this write rate, and a cache is not a durable primary store for history.",
    },
    {
      id: "dbms-mcq-cap",
      lesson: "dbms-dist",
      q: "During a network partition, an AP system will",
      options: [
        "refuse writes on the minority side to stay consistent",
        "keep answering requests on both sides, possibly with stale data, and reconcile later",
        "guarantee every read sees the latest write",
        "stop all traffic until the partition heals",
      ],
      correct: 1,
      why: "AP chooses availability: every node keeps serving, at the cost of consistency, and replicas converge afterward. Refusing writes to stay consistent is what a CP system does.",
    },
    {
      id: "dbms-mcq-quorum",
      lesson: "dbms-dist",
      q: "With N = 3 replicas, which setting guarantees a read overlaps the latest successful write?",
      options: [
        "W = 1, R = 1",
        "W = 2, R = 2",
        "W = 1, R = 2",
        "W = 2, R = 1",
      ],
      correct: 1,
      why: "Overlap needs R + W > N. 2 + 2 = 4 is greater than 3. The other options all sum to 3 or less, so a read could hit only replicas that missed the write.",
    },
    {
      id: "dbms-mcq-consistent",
      lesson: "dbms-dist",
      q: "You go from 4 to 5 shards. Roughly what fraction of keys moves with consistent hashing, compared to hash mod N?",
      options: [
        "All keys in both schemes",
        "About 1/5 with consistent hashing, but most keys with hash mod N",
        "None with consistent hashing, about half with hash mod N",
        "About 1/5 in both schemes",
      ],
      correct: 1,
      why: "With consistent hashing the new node takes over only the slice of the ring before it, roughly 1/N of the keys. With mod N, changing 4 to 5 changes the result for about 4 out of 5 keys.",
    },
    {
      id: "dbms-mcq-repl-lag",
      lesson: "dbms-dist",
      q: "A user posts a comment, refreshes, and the comment is missing, then appears a second later. What is the likely cause?",
      options: [
        "The refresh read from an asynchronous follower that had not caught up yet (replication lag)",
        "A deadlock on the comments table",
        "A dirty read",
        "The shard key was too selective",
      ],
      correct: 0,
      why: "With asynchronous leader follower replication, followers trail the leader slightly. Read your own writes, for example sending that user's reads to the leader for a short time, fixes it. A dirty read would show uncommitted data, not hide committed data.",
    },
  ],
};

export default TRACK;
