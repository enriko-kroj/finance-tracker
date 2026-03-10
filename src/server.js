const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

const dbDir = path.join(__dirname, '../db');
if (!fs.existsSync(dbDir)) fs.mkdirSync(dbDir, { recursive: true });

const db = new sqlite3.Database(path.join(dbDir, 'finance.db'));

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT NOT NULL CHECK(type IN ('income', 'expense')),
    amount REAL NOT NULL CHECK(amount > 0),
    category TEXT NOT NULL,
    description TEXT,
    date TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  )`);
  db.run(`CREATE TABLE IF NOT EXISTS budgets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    category TEXT NOT NULL UNIQUE,
    monthly_limit REAL NOT NULL CHECK(monthly_limit > 0)
  )`);
});

app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

app.get('/api/transactions', (req, res) => {
  const { month, year, type, category } = req.query;
  let query = 'SELECT * FROM transactions WHERE 1=1';
  const params = [];
  if (year)     { query += ' AND strftime("%Y", date) = ?'; params.push(String(year)); }
  if (month)    { query += ' AND strftime("%m", date) = ?'; params.push(String(month).padStart(2, '0')); }
  if (type)     { query += ' AND type = ?'; params.push(type); }
  if (category) { query += ' AND category = ?'; params.push(category); }
  query += ' ORDER BY date DESC, created_at DESC';
  db.all(query, params, (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.post('/api/transactions', (req, res) => {
  const { type, amount, category, description, date } = req.body;
  if (!type || !amount || !category || !date)
    return res.status(400).json({ error: 'type, amount, category, date are required' });
  db.run(
    'INSERT INTO transactions (type, amount, category, description, date) VALUES (?, ?, ?, ?, ?)',
    [type, parseFloat(amount), category, description || '', date],
    function(err) {
      if (err) return res.status(500).json({ error: err.message });
      db.get('SELECT * FROM transactions WHERE id = ?', [this.lastID], (err, row) => {
        res.status(201).json(row);
      });
    }
  );
});

app.delete('/api/transactions/:id', (req, res) => {
  db.run('DELETE FROM transactions WHERE id = ?', [req.params.id], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    if (this.changes === 0) return res.status(404).json({ error: 'Not found' });
    res.json({ success: true });
  });
});

app.get('/api/summary/:year', (req, res) => {
  db.all(
    `SELECT strftime('%m', date) as month, type, SUM(amount) as total
     FROM transactions WHERE strftime('%Y', date) = ?
     GROUP BY month, type ORDER BY month`,
    [req.params.year],
    (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });
      const summary = {};
      for (let m = 1; m <= 12; m++) summary[String(m).padStart(2,'0')] = { income: 0, expense: 0 };
      rows.forEach(r => { summary[r.month][r.type] = r.total; });
      res.json(summary);
    }
  );
});

app.get('/api/categories/:year/:month', (req, res) => {
  db.all(
    `SELECT category, type, SUM(amount) as total
     FROM transactions
     WHERE strftime('%Y', date) = ? AND strftime('%m', date) = ?
     GROUP BY category, type ORDER BY total DESC`,
    [req.params.year, req.params.month.padStart(2,'0')],
    (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json(rows);
    }
  );
});

app.get('/api/stats', (req, res) => {
  db.all('SELECT type, SUM(amount) as total FROM transactions GROUP BY type', [], (err, totals) => {
    if (err) return res.status(500).json({ error: err.message });
    const stats = { income: 0, expense: 0 };
    totals.forEach(r => { stats[r.type] = r.total; });
    stats.balance = stats.income - stats.expense;
    db.all(
      `SELECT type, SUM(amount) as total FROM transactions
       WHERE strftime('%Y-%m', date) = strftime('%Y-%m', 'now') GROUP BY type`,
      [],
      (err, monthRows) => {
        if (err) return res.status(500).json({ error: err.message });
        stats.thisMonth = { income: 0, expense: 0 };
        monthRows.forEach(r => { stats.thisMonth[r.type] = r.total; });
        res.json(stats);
      }
    );
  });
});

app.get('/api/budgets', (req, res) => {
  db.all('SELECT * FROM budgets ORDER BY category', [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.post('/api/budgets', (req, res) => {
  const { category, monthly_limit } = req.body;
  if (!category || !monthly_limit)
    return res.status(400).json({ error: 'category and monthly_limit are required' });
  db.run(
    'INSERT OR REPLACE INTO budgets (category, monthly_limit) VALUES (?, ?)',
    [category, parseFloat(monthly_limit)],
    function(err) {
      if (err) return res.status(500).json({ error: err.message });
      res.status(201).json({ success: true });
    }
  );
});

app.delete('/api/budgets/:id', (req, res) => {
  db.run('DELETE FROM budgets WHERE id = ?', [req.params.id], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ success: true });
  });
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

app.listen(PORT, () => {
  console.log(`Finance Tracker running at http://localhost:${PORT}`);
});