const Database = require('better-sqlite3');
const path = require('path');
const bcrypt = require('bcryptjs');

const dbPath = path.join(__dirname, 'invoice.db');
const db = new Database(dbPath);

// Enable foreign keys
db.pragma('foreign_keys = ON');

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS customers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_code TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    address TEXT,
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS companies (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    points_program TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS invoices (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_id INTEGER NOT NULL,
    company_id INTEGER,
    invoice_number TEXT NOT NULL,
    date DATE NOT NULL,
    amount DECIMAL(12,2) NOT NULL,
    description TEXT,
    status TEXT DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE SET NULL
  );

  CREATE TABLE IF NOT EXISTS payments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_id INTEGER NOT NULL,
    invoice_id INTEGER,
    amount DECIMAL(12,2) NOT NULL,
    date DATE NOT NULL,
    method TEXT,
    reference TEXT,
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
    FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE SET NULL
  );
`);

// Create default admin user if not exists
const adminExists = db.prepare('SELECT id FROM users WHERE username = ?').get('admin');
if (!adminExists) {
  const hash = bcrypt.hashSync('admin123', 10);
  db.prepare('INSERT INTO users (username, password_hash) VALUES (?, ?)').run('admin', hash);
  console.log('Default admin user created: admin / admin123');
}

// Insert sample data if empty
const customerCount = db.prepare('SELECT COUNT(*) as count FROM customers').get().count;
if (customerCount === 0) {
  // Sample customers
  const insertCustomer = db.prepare('INSERT INTO customers (customer_code, name, email, phone, address) VALUES (?, ?, ?, ?, ?)');
  const insertCompany = db.prepare('INSERT INTO companies (customer_id, name, description, points_program) VALUES (?, ?, ?, ?)');
  const insertInvoice = db.prepare('INSERT INTO invoices (customer_id, company_id, invoice_number, date, amount, description, status) VALUES (?, ?, ?, ?, ?, ?, ?)');
  const insertPayment = db.prepare('INSERT INTO payments (customer_id, invoice_id, amount, date, method, reference) VALUES (?, ?, ?, ?, ?, ?)');

  const tx = db.transaction(() => {
    // Customer 001
    const c1 = insertCustomer.run('001', 'ABC Trading Ltd', 'contact@abctrading.com', '+852 1234 5678', '123 Nathan Road, Kowloon');
    const comp1 = insertCompany.run(c1.lastInsertRowid, 'TechCorp Solutions', 'IT services and consulting', 'TechCorp Rewards - 5% cashback');
    const comp2 = insertCompany.run(c1.lastInsertRowid, 'Global Logistics Ltd', 'Shipping and freight forwarding', 'Global Points - 1 point per $10');
    
    insertInvoice.run(c1.lastInsertRowid, comp1.lastInsertRowid, 'INV-2024-001', '2024-01-15', 50000.00, 'IT Consulting Services - Q1', 'paid');
    insertInvoice.run(c1.lastInsertRowid, comp2.lastInsertRowid, 'INV-2024-002', '2024-02-20', 75000.00, 'Freight Services - Jan', 'paid');
    insertInvoice.run(c1.lastInsertRowid, comp1.lastInsertRowid, 'INV-2024-003', '2024-03-10', 30000.00, 'Software Development', 'pending');
    insertInvoice.run(c1.lastInsertRowid, null, 'INV-2024-004', '2024-03-25', 45000.00, 'Cloud Infrastructure Setup', 'pending');
    
    insertPayment.run(c1.lastInsertRowid, 1, 50000.00, '2024-01-20', 'Bank Transfer', 'TXN-001');
    insertPayment.run(c1.lastInsertRowid, 2, 75000.00, '2024-02-25', 'Bank Transfer', 'TXN-002');

    // Customer 002
    const c2 = insertCustomer.run('002', 'XYZ Manufacturing Co', 'sales@xyzmfg.com', '+852 2345 6789', '456 Castle Peak Road, NT');
    const comp3 = insertCompany.run(c2.lastInsertRowid, 'SteelWorks Inc', 'Raw materials supplier', 'SteelWorks Loyalty - Volume discounts');
    
    insertInvoice.run(c2.lastInsertRowid, comp3.lastInsertRowid, 'INV-2024-005', '2024-01-10', 120000.00, 'Steel Materials - Batch 1', 'paid');
    insertInvoice.run(c2.lastInsertRowid, null, 'INV-2024-006', '2024-02-15', 80000.00, 'Machinery Parts', 'partial');
    insertInvoice.run(c2.lastInsertRowid, comp3.lastInsertRowid, 'INV-2024-007', '2024-03-05', 95000.00, 'Steel Materials - Batch 2', 'pending');
    
    insertPayment.run(c2.lastInsertRowid, 5, 120000.00, '2024-01-15', 'Cheque', 'CHQ-001');
    insertPayment.run(c2.lastInsertRowid, 6, 30000.00, '2024-02-20', 'Bank Transfer', 'TXN-003');

    // Customer 003
    const c3 = insertCustomer.run('003', 'PQR Retail Group', 'info@pqrretail.com', '+852 3456 7890', '789 Des Voeux Road, Central');
    const comp4 = insertCompany.run(c3.lastInsertRowid, 'Fashion Forward Ltd', 'Apparel supplier', 'FF Points - 2x points on weekends');
    const comp5 = insertCompany.run(c3.lastInsertRowid, 'Home Essentials Co', 'Home goods distributor', 'HE Rewards - Free shipping over $500');
    
    insertInvoice.run(c3.lastInsertRowid, comp4.lastInsertRowid, 'INV-2024-008', '2024-01-20', 60000.00, 'Spring Collection Order', 'paid');
    insertInvoice.run(c3.lastInsertRowid, comp5.lastInsertRowid, 'INV-2024-009', '2024-02-28', 40000.00, 'Home Goods Restock', 'paid');
    insertInvoice.run(c3.lastInsertRowid, comp4.lastInsertRowid, 'INV-2024-010', '2024-03-15', 55000.00, 'Summer Collection Pre-order', 'pending');
    
    insertPayment.run(c3.lastInsertRowid, 8, 60000.00, '2024-01-25', 'Credit Card', 'CC-001');
    insertPayment.run(c3.lastInsertRowid, 9, 40000.00, '2024-03-05', 'Bank Transfer', 'TXN-004');
  });
  
  tx();
  console.log('Sample data inserted');
}

console.log('Database initialized at:', dbPath);
module.exports = db;