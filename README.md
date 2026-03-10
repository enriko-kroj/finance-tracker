# Finance Tracker

A full-stack personal finance web application built with Node.js, Express, and SQLite.

## Features

- **Income & Expense tracking** — log transactions with categories, descriptions, and dates
- **Dashboard** — live balance, monthly income/expense stats, recent activity
- **Charts** — monthly bar chart (income vs expenses) and category doughnut chart via Chart.js
- **Budget management** — set monthly spending limits per category with visual progress bars
- **Transaction history** — filter by type, category, month, and year
- **Persistent storage** — SQLite database, no external dependencies

## Tech Stack

| Layer | Technology |
|-------|------------|
| Backend | Node.js, Express |
| Database | SQLite via better-sqlite3 |
| Frontend | Vanilla JavaScript, HTML5, CSS3 |
| Charts | Chart.js |

## Getting Started

### Prerequisites
- Node.js v18+

### Installation

```bash
git clone https://github.com/enriko-kroj/finance-tracker.git
cd finance-tracker
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/transactions` | List transactions (filters: type, category, month, year) |
| POST | `/api/transactions` | Create a transaction |
| DELETE | `/api/transactions/:id` | Delete a transaction |
| GET | `/api/summary/:year` | Monthly income/expense totals for a year |
| GET | `/api/categories/:year/:month` | Category breakdown for a month |
| GET | `/api/stats` | Overall balance and this-month stats |
| GET | `/api/budgets` | List budgets |
| POST | `/api/budgets` | Set or update a budget |
| DELETE | `/api/budgets/:id` | Delete a budget |

## Project Structure

```
finance-tracker/
├── src/
│   └── server.js       # Express server + REST API
├── public/
│   └── index.html      # Single-page frontend
├── db/
│   └── finance.db      # SQLite database (auto-created)
└── package.json
```

## License

MIT
