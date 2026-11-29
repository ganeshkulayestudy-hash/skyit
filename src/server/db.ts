import "server-only";
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";

const g = globalThis as unknown as { __skyDb?: DatabaseSync };

export const dbPath = () => process.env.PORTAL_DB_PATH ?? path.join(process.cwd(), "data", "portal.db");

const usersDdl = (name: string) => `CREATE TABLE ${name} (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('superadmin','admin','sales','support')),
    password_hash TEXT NOT NULL,
    must_change INTEGER NOT NULL DEFAULT 1,
    totp_secret TEXT,
    totp_enabled INTEGER NOT NULL DEFAULT 0,
    totp_last_step INTEGER NOT NULL DEFAULT 0,
    failed_count INTEGER NOT NULL DEFAULT 0,
    locked_until INTEGER NOT NULL DEFAULT 0,
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`;

export function closeDb() {
  try { g.__skyDb?.close(); } catch { /* already closed */ }
  g.__skyDb = undefined;
}

function open(): DatabaseSync {
  const file = dbPath();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;");
  db.exec(`
  ${usersDdl("IF NOT EXISTS users")};
  CREATE TABLE IF NOT EXISTS sessions (
    id_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    stage TEXT NOT NULL CHECK (stage IN ('pending','active')),
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL,
    last_seen INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS customers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL DEFAULT '',
    phone TEXT NOT NULL DEFAULT '',
    address TEXT NOT NULL DEFAULT '',
    state TEXT NOT NULL DEFAULT '',
    gstin TEXT NOT NULL DEFAULT '',
    notes TEXT NOT NULL DEFAULT '',
    created_by INTEGER REFERENCES users(id),
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS invoices (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    number TEXT UNIQUE,
    customer_id INTEGER NOT NULL REFERENCES customers(id),
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','issued','paid','cancelled')),
    issue_date TEXT NOT NULL,
    due_date TEXT NOT NULL,
    notes TEXT NOT NULL DEFAULT '',
    gst_enabled INTEGER NOT NULL DEFAULT 0,
    intra_state INTEGER NOT NULL DEFAULT 1,
    subtotal INTEGER NOT NULL DEFAULT 0,
    cgst INTEGER NOT NULL DEFAULT 0,
    sgst INTEGER NOT NULL DEFAULT 0,
    igst INTEGER NOT NULL DEFAULT 0,
    total INTEGER NOT NULL DEFAULT 0,
    customer_snapshot TEXT,
    company_snapshot TEXT,
    cancel_reason TEXT NOT NULL DEFAULT '',
    created_by INTEGER REFERENCES users(id),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    issued_at TEXT,
    paid_at TEXT
  );
  CREATE TABLE IF NOT EXISTS invoice_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    invoice_id INTEGER NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
    position INTEGER NOT NULL,
    description TEXT NOT NULL,
    hsn_sac TEXT NOT NULL DEFAULT '',
    qty REAL NOT NULL,
    rate INTEGER NOT NULL,
    gst_rate REAL NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS counters (fy TEXT PRIMARY KEY, last INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS audit_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ts TEXT NOT NULL DEFAULT (datetime('now')),
    user_id INTEGER,
    username TEXT,
    action TEXT NOT NULL,
    entity TEXT NOT NULL DEFAULT '',
    entity_id TEXT NOT NULL DEFAULT '',
    detail TEXT NOT NULL DEFAULT ''
  );
  CREATE TABLE IF NOT EXISTS enquiries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    received_at TEXT NOT NULL DEFAULT (datetime('now')),
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL DEFAULT '',
    company TEXT NOT NULL DEFAULT '',
    interest TEXT NOT NULL DEFAULT '',
    message TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','done')),
    handled_by TEXT
  );
  CREATE INDEX IF NOT EXISTS idx_invoices_status ON invoices(status);
  CREATE INDEX IF NOT EXISTS idx_items_invoice ON invoice_items(invoice_id);
  `);
  // Upgrade databases created before the "superadmin" role existed.
  const usersSql = (db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='users'").get() as { sql: string } | undefined)?.sql ?? "";
  if (usersSql && !usersSql.includes("superadmin")) {
    db.exec("PRAGMA foreign_keys = OFF; BEGIN;");
    try {
      db.exec(usersDdl("users_new") + "; INSERT INTO users_new SELECT id, username, name, role, password_hash, must_change, totp_secret, totp_enabled, totp_last_step, failed_count, locked_until, active, created_at FROM users; DROP TABLE users; ALTER TABLE users_new RENAME TO users; COMMIT;");
    } catch (e) {
      db.exec("ROLLBACK;");
      throw e;
    } finally {
      db.exec("PRAGMA foreign_keys = ON;");
    }
  }
  // Columns added for the new invoice layout (safe to run on every start).
  const addCol = (table: string, col: string, ddl: string) => {
    const cols = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
    if (!cols.some((c) => c.name === col)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${ddl}`);
  };
  addCol("customers", "contact_person", "TEXT NOT NULL DEFAULT ''");
  addCol("customers", "customer_ref", "TEXT NOT NULL DEFAULT ''");
  addCol("invoices", "subject", "TEXT NOT NULL DEFAULT ''");
  addCol("invoice_items", "note", "TEXT NOT NULL DEFAULT ''");
  db.exec(`CREATE TABLE IF NOT EXISTS trusted_devices (
    hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL
  );`);
  const defaults: Record<string, string> = {
    company_name: "Sky IT",
    company_address: "Vashi, Navi Mumbai - 400703\nMaharashtra, India",
    company_state: "Maharashtra",
    company_phone: "",
    company_email: "",
    company_gstin: "",
    gst_enabled: "0",
    invoice_prefix: "SKY",
    bank_details: "",
    bank_account_name: "",
    bank_account_no: "",
    bank_ifsc: "",
    bank_swift: "",
    bank_name: "",
    bank_branch: "",
    terms: "Please make the payment to the bank account above. Thank you for your business.",
  };
  const ins = db.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)");
  for (const [k, v] of Object.entries(defaults)) ins.run(k, v);
  db.prepare("UPDATE settings SET value = ? WHERE key = 'terms' AND value = 'Payment is due by the due date shown on this invoice.'").run(defaults.terms);
  return db;
}

export const db = (): DatabaseSync => (g.__skyDb ??= open());

export type Row = Record<string, unknown>;
// node:sqlite returns null-prototype objects; copy them into plain objects so they can be passed to React components.
export const all = <T = Row>(sql: string, ...p: (string | number | null)[]) =>
  db().prepare(sql).all(...p).map((r) => ({ ...r })) as T[];
export const get = <T = Row>(sql: string, ...p: (string | number | null)[]) => {
  const r = db().prepare(sql).get(...p);
  return (r ? { ...r } : undefined) as T | undefined;
};
export const run = (sql: string, ...p: (string | number | null)[]) => db().prepare(sql).run(...p);

export function tx<T>(fn: () => T): T {
  const d = db();
  d.exec("BEGIN IMMEDIATE");
  try {
    const r = fn();
    d.exec("COMMIT");
    return r;
  } catch (e) {
    d.exec("ROLLBACK");
    throw e;
  }
}

export function getSettings(): Record<string, string> {
  const rows = all<{ key: string; value: string }>("SELECT key, value FROM settings");
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}

export function audit(user: { id: number; username: string } | null, action: string, entity = "", entityId: string | number = "", detail = "") {
  run("INSERT INTO audit_log (user_id, username, action, entity, entity_id, detail) VALUES (?,?,?,?,?,?)",
    user?.id ?? null, user?.username ?? null, action, entity, String(entityId), detail.slice(0, 500));
}
