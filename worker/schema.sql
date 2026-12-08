-- AKNOVA Business Manager — Cloudflare D1 (SQLite)
-- Run with: npx wrangler d1 execute aknova-business --remote --file=./schema.sql
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS clients (
 id TEXT PRIMARY KEY, name TEXT NOT NULL, company TEXT, email TEXT, phone TEXT, address TEXT, notes TEXT,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS projects (
 id TEXT PRIMARY KEY, client_id TEXT REFERENCES clients(id) ON DELETE SET NULL, name TEXT NOT NULL, description TEXT,
 status TEXT NOT NULL DEFAULT 'in_progress' CHECK(status IN ('lead','in_progress','on_hold','completed','cancelled')),
 start_date TEXT, due_date TEXT, completed_date TEXT, quoted_amount REAL NOT NULL DEFAULT 0 CHECK(quoted_amount>=0),
 domain_cost REAL NOT NULL DEFAULT 0, hosting_cost REAL NOT NULL DEFAULT 0, other_cost REAL NOT NULL DEFAULT 0,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS payments (
 id TEXT PRIMARY KEY, project_id TEXT REFERENCES projects(id) ON DELETE SET NULL, client_id TEXT REFERENCES clients(id) ON DELETE SET NULL,
 amount REAL NOT NULL CHECK(amount>0), payment_method TEXT NOT NULL CHECK(payment_method IN ('cash','upi','bank')),
 payment_date TEXT NOT NULL, transaction_reference TEXT, notes TEXT, receipt_number TEXT NOT NULL UNIQUE,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS expenses (
 id TEXT PRIMARY KEY, project_id TEXT REFERENCES projects(id) ON DELETE SET NULL, title TEXT NOT NULL, category TEXT NOT NULL DEFAULT 'Other',
 amount REAL NOT NULL DEFAULT 0 CHECK(amount>=0), expense_date TEXT NOT NULL, notes TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS invoices (
 id TEXT PRIMARY KEY, invoice_number TEXT NOT NULL UNIQUE, client_id TEXT REFERENCES clients(id) ON DELETE SET NULL,
 project_id TEXT REFERENCES projects(id) ON DELETE SET NULL, issue_date TEXT NOT NULL, due_date TEXT, description TEXT NOT NULL,
 subtotal REAL NOT NULL DEFAULT 0, discount REAL NOT NULL DEFAULT 0, total REAL NOT NULL DEFAULT 0,
 status TEXT NOT NULL DEFAULT 'unpaid' CHECK(status IN ('unpaid','partially_paid','paid','cancelled')), notes TEXT,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_projects_client ON projects(client_id);
CREATE INDEX IF NOT EXISTS idx_payments_project ON payments(project_id);
CREATE INDEX IF NOT EXISTS idx_invoices_client ON invoices(client_id);
