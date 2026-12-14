/**
 * SQL practice. Every problem runs on the same small company database, in your browser,
 * with Python's sqlite3 inside Pyodide. Your rows are compared with the reference query's rows.
 */
export interface SqlProblem {
  id: string;
  title: string;
  level: 'easy' | 'medium' | 'hard';
  topic: string;
  prompt: string;
  /** The columns the answer should have, in order, so you know the shape to aim for. */
  columns: string[];
  /** true when ORDER BY is part of the answer. */
  ordered: boolean;
  hint: string;
  solution: string;
  /** Similar LeetCode database problem, when there is one. */
  leetcode?: { n: number; slug: string };
}

export const SQL_SCHEMA = `CREATE TABLE departments (id INTEGER PRIMARY KEY, name TEXT NOT NULL);
CREATE TABLE employees (id INTEGER PRIMARY KEY, name TEXT NOT NULL, dept_id INTEGER REFERENCES departments(id), manager_id INTEGER REFERENCES employees(id), salary INTEGER NOT NULL, hire_date TEXT NOT NULL);
CREATE TABLE customers (id INTEGER PRIMARY KEY, name TEXT NOT NULL, city TEXT NOT NULL);
CREATE TABLE orders (id INTEGER PRIMARY KEY, customer_id INTEGER REFERENCES customers(id), amount REAL NOT NULL, order_date TEXT NOT NULL);`;

export const SQL_DATA = `INSERT INTO departments VALUES (1,'Engineering'),(2,'Data'),(3,'Sales'),(4,'Legal');
INSERT INTO employees VALUES
 (1,'Maya',1,NULL,190000,'2019-03-01'),
 (2,'Arjun',1,1,150000,'2021-06-15'),
 (3,'Lena',1,1,150000,'2022-01-10'),
 (4,'Omar',1,2,120000,'2024-08-05'),
 (5,'Priya',2,1,140000,'2020-11-20'),
 (6,'Jon',2,5,145000,'2023-02-01'),
 (7,'Kim',2,5,98000,'2025-01-06'),
 (8,'Diego',3,1,90000,'2021-09-30'),
 (9,'Sara',3,8,95000,'2025-04-14'),
 (10,'Tom',3,8,70000,'2025-07-01'),
 (11,'Ravi',1,2,110000,'2025-09-02'),
 (12,'Nina',2,5,90000,'2025-10-01');
INSERT INTO customers VALUES (1,'Acme','New York'),(2,'Birch','Newark'),(3,'Cobalt','New York'),(4,'Delta','Boston'),(5,'Ember','Newark'),(6,'Fjord','Boston');
INSERT INTO orders VALUES
 (1,1,250.0,'2026-01-03'),(2,2,80.0,'2026-01-05'),(3,1,120.0,'2026-01-20'),
 (4,3,300.0,'2026-02-02'),(5,2,40.0,'2026-02-11'),(6,4,95.0,'2026-02-11'),
 (7,1,60.0,'2026-02-25'),(8,3,300.0,'2026-03-01'),(9,5,150.0,'2026-03-09'),
 (10,4,210.0,'2026-03-15'),(11,2,500.0,'2026-03-28'),(12,5,30.0,'2026-03-30');`;

/** A short description of the tables, shown above the editor. */
export const SQL_TABLES: { name: string; cols: string }[] = [
  { name: 'departments', cols: 'id, name' },
  { name: 'employees', cols: 'id, name, dept_id, manager_id, salary, hire_date' },
  { name: 'customers', cols: 'id, name, city' },
  { name: 'orders', cols: 'id, customer_id, amount, order_date' },
];

export const SQL_PROBLEMS: SqlProblem[] = [
  {
    id: 'sql-high-earners', title: 'High earners', level: 'easy', topic: 'WHERE and ORDER BY',
    prompt: 'List the name and salary of every employee who earns more than 100000, highest salary first. Break ties by name A to Z.',
    columns: ['name', 'salary'], ordered: true,
    hint: 'Filter with WHERE, then ORDER BY two columns.',
    solution: 'SELECT name, salary FROM employees WHERE salary > 100000 ORDER BY salary DESC, name;',
  },
  {
    id: 'sql-hired-2025', title: 'Hired this year', level: 'easy', topic: 'JOIN',
    prompt: 'Show the name, department name and hire date of everyone hired in 2025, earliest hire first.',
    columns: ['name', 'department', 'hire_date'], ordered: true,
    hint: 'Join employees to departments on dept_id. Dates are text like 2025-01-06, so a range or LIKE works.',
    solution: "SELECT e.name, d.name AS department, e.hire_date FROM employees e JOIN departments d ON d.id = e.dept_id WHERE e.hire_date >= '2025-01-01' AND e.hire_date < '2026-01-01' ORDER BY e.hire_date;",
  },
  {
    id: 'sql-headcount', title: 'Headcount per department', level: 'easy', topic: 'LEFT JOIN and GROUP BY',
    prompt: 'For every department, show its name and how many employees it has. Departments with nobody must show 0.',
    columns: ['department', 'headcount'], ordered: false,
    hint: 'Start from departments and LEFT JOIN employees. COUNT(e.id) counts only matched rows, COUNT(*) would count the empty row as 1.',
    solution: 'SELECT d.name AS department, COUNT(e.id) AS headcount FROM departments d LEFT JOIN employees e ON e.dept_id = d.id GROUP BY d.id, d.name;',
  },
  {
    id: 'sql-never-ordered', title: 'Customers who never ordered', level: 'easy', topic: 'Anti join',
    prompt: 'List the names of customers who have no orders at all.',
    columns: ['name'], ordered: false,
    hint: 'LEFT JOIN orders and keep rows where the order side IS NULL. NOT EXISTS works too.',
    solution: 'SELECT c.name FROM customers c LEFT JOIN orders o ON o.customer_id = c.id WHERE o.id IS NULL;',
    leetcode: { n: 183, slug: 'customers-who-never-order' },
  },
  {
    id: 'sql-avg-salary', title: 'Well paid departments', level: 'medium', topic: 'HAVING',
    prompt: 'Show each department name with its average salary, rounded to a whole number, but only departments whose average is above 110000.',
    columns: ['department', 'avg_salary'], ordered: false,
    hint: 'GROUP BY the department, then filter the groups with HAVING AVG(salary) > 110000.',
    solution: 'SELECT d.name AS department, ROUND(AVG(e.salary)) AS avg_salary FROM employees e JOIN departments d ON d.id = e.dept_id GROUP BY d.id, d.name HAVING AVG(e.salary) > 110000;',
  },
  {
    id: 'sql-more-than-manager', title: 'Earns more than their manager', level: 'medium', topic: 'Self join',
    prompt: 'List the names of employees who earn more than their own manager.',
    columns: ['name'], ordered: false,
    hint: 'Join employees to itself: e.manager_id = m.id, then compare e.salary with m.salary.',
    solution: 'SELECT e.name FROM employees e JOIN employees m ON m.id = e.manager_id WHERE e.salary > m.salary;',
    leetcode: { n: 181, slug: 'employees-earning-more-than-their-managers' },
  },
  {
    id: 'sql-second-highest', title: 'Second highest salary', level: 'medium', topic: 'Subquery and DISTINCT',
    prompt: 'Return the second highest distinct salary in the company as one column called second_highest. Two people sharing the top salary would not count twice.',
    columns: ['second_highest'], ordered: false,
    hint: 'Take the MAX of salaries below the overall MAX, or use DISTINCT with ORDER BY and LIMIT 1 OFFSET 1.',
    solution: 'SELECT MAX(salary) AS second_highest FROM employees WHERE salary < (SELECT MAX(salary) FROM employees);',
    leetcode: { n: 176, slug: 'second-highest-salary' },
  },
  {
    id: 'sql-customer-spend', title: 'Spend per customer', level: 'medium', topic: 'GROUP BY and ORDER BY',
    prompt: 'For each customer who has ordered, show their name, number of orders and total spend. Biggest spender first, ties by name.',
    columns: ['name', 'orders', 'total'], ordered: true,
    hint: 'Join, GROUP BY the customer, COUNT and SUM, then ORDER BY total DESC, name.',
    solution: 'SELECT c.name, COUNT(*) AS orders, SUM(o.amount) AS total FROM customers c JOIN orders o ON o.customer_id = c.id GROUP BY c.id, c.name ORDER BY total DESC, c.name;',
  },
  {
    id: 'sql-monthly-revenue', title: 'Revenue by month', level: 'medium', topic: 'Dates and GROUP BY',
    prompt: 'Show total order revenue per month as month (like 2026-01) and revenue, in month order.',
    columns: ['month', 'revenue'], ordered: true,
    hint: "In SQLite, strftime('%Y-%m', order_date) or substr(order_date, 1, 7) gives the month.",
    solution: "SELECT strftime('%Y-%m', order_date) AS month, SUM(amount) AS revenue FROM orders GROUP BY month ORDER BY month;",
  },
  {
    id: 'sql-city-big-orders', title: 'Cities with a big order', level: 'medium', topic: 'EXISTS or DISTINCT',
    prompt: 'List each city, once, that has at least one customer with an order of 200 or more.',
    columns: ['city'], ordered: false,
    hint: 'Join customers and orders, filter amount >= 200, then SELECT DISTINCT city.',
    solution: 'SELECT DISTINCT c.city FROM customers c JOIN orders o ON o.customer_id = c.id WHERE o.amount >= 200;',
  },
  {
    id: 'sql-top-earner-dept', title: 'Top earner in each department', level: 'medium', topic: 'Window functions',
    prompt: 'For each department, show the department name, employee name and salary of its highest paid person. If two people tie for the top, show both.',
    columns: ['department', 'name', 'salary'], ordered: false,
    hint: 'RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) in a subquery, then keep rank 1. Or compare to a MAX per department.',
    solution: 'SELECT department, name, salary FROM (SELECT d.name AS department, e.name, e.salary, RANK() OVER (PARTITION BY e.dept_id ORDER BY e.salary DESC) AS r FROM employees e JOIN departments d ON d.id = e.dept_id) WHERE r = 1;',
    leetcode: { n: 184, slug: 'department-highest-salary' },
  },
  {
    id: 'sql-running-total', title: 'Running total of revenue', level: 'medium', topic: 'Window functions',
    prompt: 'For every order, show its id, date, amount and the running total of all amounts up to and including it, ordered by date then id.',
    columns: ['id', 'order_date', 'amount', 'running_total'], ordered: true,
    hint: 'SUM(amount) OVER (ORDER BY order_date, id). Ordering by id too keeps same day orders apart.',
    solution: 'SELECT id, order_date, amount, SUM(amount) OVER (ORDER BY order_date, id) AS running_total FROM orders ORDER BY order_date, id;',
  },
  {
    id: 'sql-top3-dept', title: 'Top three salaries per department', level: 'hard', topic: 'DENSE_RANK',
    prompt: 'For each department, show everyone whose salary is among the top three distinct salaries in that department: department, name, salary. Equal salaries share a place.',
    columns: ['department', 'name', 'salary'], ordered: false,
    hint: 'DENSE_RANK, not RANK, so ties do not skip a place. Keep dense rank <= 3.',
    solution: 'SELECT department, name, salary FROM (SELECT d.name AS department, e.name, e.salary, DENSE_RANK() OVER (PARTITION BY e.dept_id ORDER BY e.salary DESC) AS r FROM employees e JOIN departments d ON d.id = e.dept_id) WHERE r <= 3;',
    leetcode: { n: 185, slug: 'department-top-three-salaries' },
  },
  {
    id: 'sql-first-order', title: 'First order of each customer', level: 'hard', topic: 'Window functions',
    prompt: 'For each customer who has ordered, show their name, the date of their first order and that order\'s amount. If a customer had two orders on that first day, show the one with the lower order id.',
    columns: ['name', 'order_date', 'amount'], ordered: false,
    hint: 'ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY order_date, id), keep row 1, then join customers.',
    solution: 'SELECT c.name, o.order_date, o.amount FROM (SELECT *, ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY order_date, id) AS rn FROM orders) o JOIN customers c ON c.id = o.customer_id WHERE o.rn = 1;',
  },
  {
    id: 'sql-above-dept-avg', title: 'Above their department average', level: 'hard', topic: 'Correlated subquery',
    prompt: 'List the name, department name and salary of employees who earn more than the average of their own department.',
    columns: ['name', 'department', 'salary'], ordered: false,
    hint: 'Compare e.salary with (SELECT AVG(salary) FROM employees x WHERE x.dept_id = e.dept_id). A window AVG OVER (PARTITION BY dept_id) works too.',
    solution: 'SELECT e.name, d.name AS department, e.salary FROM employees e JOIN departments d ON d.id = e.dept_id WHERE e.salary > (SELECT AVG(x.salary) FROM employees x WHERE x.dept_id = e.dept_id);',
  },
  {
    id: 'sql-repeat-buyers', title: 'Customers who came back', level: 'hard', topic: 'GROUP BY and HAVING with dates',
    prompt: 'List the names of customers who placed orders in at least two different months.',
    columns: ['name'], ordered: false,
    hint: "COUNT(DISTINCT strftime('%Y-%m', order_date)) >= 2 in a HAVING clause.",
    solution: "SELECT c.name FROM customers c JOIN orders o ON o.customer_id = c.id GROUP BY c.id, c.name HAVING COUNT(DISTINCT strftime('%Y-%m', o.order_date)) >= 2;",
  },
];
