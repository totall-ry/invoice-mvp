const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

const DB_PATH = path.join(__dirname, 'data.json');

// Default data structure
const defaultData = {
  users: [],
  customers: [],
  companies: [],
  invoices: [],
  payments: []
};

// Load or initialize database
function loadDb() {
  if (!fs.existsSync(DB_PATH)) {
    saveDb(defaultData);
    return JSON.parse(JSON.stringify(defaultData));
  }
  try {
    const data = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
    // Ensure all arrays exist
    Object.keys(defaultData).forEach(key => {
      if (!data[key]) data[key] = [];
    });
    return data;
  } catch (e) {
    console.error('Error loading DB, resetting:', e);
    saveDb(defaultData);
    return JSON.parse(JSON.stringify(defaultData));
  }
}

function saveDb(data) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
}

// Initialize with default admin and sample data
let db = loadDb();

// Create default admin if not exists
if (!db.users.find(u => u.username === 'admin')) {
  const hash = bcrypt.hashSync('admin123', 10);
  db.users.push({ id: 1, username: 'admin', password_hash: hash, created_at: new Date().toISOString() });
  saveDb(db);
}

// Add sample data if empty
if (db.customers.length === 0) {
  const now = new Date().toISOString();
  
  // Customer 001
  const c1 = { id: 1, customer_code: '001', name: 'ABC Trading Ltd', email: 'contact@abctrading.com', phone: '+852 1234 5678', address: '123 Nathan Road, Kowloon', notes: '', created_at: now, updated_at: now };
  db.customers.push(c1);
  
  const comp1 = { id: 1, customer_id: 1, name: 'TechCorp Solutions', description: 'IT services and consulting', points_program: 'TechCorp Rewards - 5% cashback', created_at: now };
  const comp2 = { id: 2, customer_id: 1, name: 'Global Logistics Ltd', description: 'Shipping and freight forwarding', points_program: 'Global Points - 1 point per $10', created_at: now };
  db.companies.push(comp1, comp2);
  
  db.invoices.push(
    { id: 1, customer_id: 1, company_id: 1, invoice_number: 'INV-2024-001', date: '2024-01-15', amount: 50000.00, description: 'IT Consulting Services - Q1', status: 'paid', created_at: now },
    { id: 2, customer_id: 1, company_id: 2, invoice_number: 'INV-2024-002', date: '2024-02-20', amount: 75000.00, description: 'Freight Services - Jan', status: 'paid', created_at: now },
    { id: 3, customer_id: 1, company_id: 1, invoice_number: 'INV-2024-003', date: '2024-03-10', amount: 30000.00, description: 'Software Development', status: 'pending', created_at: now },
    { id: 4, customer_id: 1, company_id: null, invoice_number: 'INV-2024-004', date: '2024-03-25', amount: 45000.00, description: 'Cloud Infrastructure Setup', status: 'pending', created_at: now }
  );
  
  db.payments.push(
    { id: 1, customer_id: 1, invoice_id: 1, amount: 50000.00, date: '2024-01-20', method: 'Bank Transfer', reference: 'TXN-001', notes: '', created_at: now },
    { id: 2, customer_id: 1, invoice_id: 2, amount: 75000.00, date: '2024-02-25', method: 'Bank Transfer', reference: 'TXN-002', notes: '', created_at: now }
  );
  
  // Customer 002
  const c2 = { id: 2, customer_code: '002', name: 'XYZ Manufacturing Co', email: 'sales@xyzmfg.com', phone: '+852 2345 6789', address: '456 Castle Peak Road, NT', notes: '', created_at: now, updated_at: now };
  db.customers.push(c2);
  
  const comp3 = { id: 3, customer_id: 2, name: 'SteelWorks Inc', description: 'Raw materials supplier', points_program: 'SteelWorks Loyalty - Volume discounts', created_at: now };
  db.companies.push(comp3);
  
  db.invoices.push(
    { id: 5, customer_id: 2, company_id: 3, invoice_number: 'INV-2024-005', date: '2024-01-10', amount: 120000.00, description: 'Steel Materials - Batch 1', status: 'paid', created_at: now },
    { id: 6, customer_id: 2, company_id: null, invoice_number: 'INV-2024-006', date: '2024-02-15', amount: 80000.00, description: 'Machinery Parts', status: 'partial', created_at: now },
    { id: 7, customer_id: 2, company_id: 3, invoice_number: 'INV-2024-007', date: '2024-03-05', amount: 95000.00, description: 'Steel Materials - Batch 2', status: 'pending', created_at: now }
  );
  
  db.payments.push(
    { id: 3, customer_id: 2, invoice_id: 5, amount: 120000.00, date: '2024-01-15', method: 'Cheque', reference: 'CHQ-001', notes: '', created_at: now },
    { id: 4, customer_id: 2, invoice_id: 6, amount: 30000.00, date: '2024-02-20', method: 'Bank Transfer', reference: 'TXN-003', notes: '', created_at: now }
  );
  
  // Customer 003
  const c3 = { id: 3, customer_code: '003', name: 'PQR Retail Group', email: 'info@pqrretail.com', phone: '+852 3456 7890', address: '789 Des Voeux Road, Central', notes: '', created_at: now, updated_at: now };
  db.customers.push(c3);
  
  const comp4 = { id: 4, customer_id: 3, name: 'Fashion Forward Ltd', description: 'Apparel supplier', points_program: 'FF Points - 2x points on weekends', created_at: now };
  const comp5 = { id: 5, customer_id: 3, name: 'Home Essentials Co', description: 'Home goods distributor', points_program: 'HE Rewards - Free shipping over $500', created_at: now };
  db.companies.push(comp4, comp5);
  
  db.invoices.push(
    { id: 8, customer_id: 3, company_id: 4, invoice_number: 'INV-2024-008', date: '2024-01-20', amount: 60000.00, description: 'Spring Collection Order', status: 'paid', created_at: now },
    { id: 9, customer_id: 3, company_id: 5, invoice_number: 'INV-2024-009', date: '2024-02-28', amount: 40000.00, description: 'Home Goods Restock', status: 'paid', created_at: now },
    { id: 10, customer_id: 3, company_id: 4, invoice_number: 'INV-2024-010', date: '2024-03-15', amount: 55000.00, description: 'Summer Collection Pre-order', status: 'pending', created_at: now }
  );
  
  db.payments.push(
    { id: 5, customer_id: 3, invoice_id: 8, amount: 60000.00, date: '2024-01-25', method: 'Credit Card', reference: 'CC-001', notes: '', created_at: now },
    { id: 6, customer_id: 3, invoice_id: 9, amount: 40000.00, date: '2024-03-05', method: 'Bank Transfer', reference: 'TXN-004', notes: '', created_at: now }
  );
  
  saveDb(db);
  console.log('Sample data initialized');
}

// Helper functions
function getNextId(arr) {
  return arr.length > 0 ? Math.max(...arr.map(x => x.id)) + 1 : 1;
}

// Query helpers
const dbApi = {
  // Users
  getUserByUsername: (username) => db.users.find(u => u.username === username),
  getUserById: (id) => db.users.find(u => u.id === id),
  
  // Customers
  getAllCustomers: () => db.customers,
  getCustomerById: (id) => db.customers.find(c => c.id === parseInt(id)),
  getCustomerByCode: (code) => db.customers.find(c => c.customer_code === code),
  createCustomer: (data) => {
    const customer = { id: getNextId(db.customers), ...data, created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
    db.customers.push(customer);
    saveDb(db);
    return customer;
  },
  updateCustomer: (id, data) => {
    const idx = db.customers.findIndex(c => c.id === parseInt(id));
    if (idx === -1) return null;
    db.customers[idx] = { ...db.customers[idx], ...data, updated_at: new Date().toISOString() };
    saveDb(db);
    return db.customers[idx];
  },
  deleteCustomer: (id) => {
    const customerId = parseInt(id);
    db.customers = db.customers.filter(c => c.id !== customerId);
    db.companies = db.companies.filter(c => c.customer_id !== customerId);
    db.invoices = db.invoices.filter(i => i.customer_id !== customerId);
    db.payments = db.payments.filter(p => p.customer_id !== customerId);
    saveDb(db);
  },
  
  // Companies
  getCompaniesByCustomer: (customerId) => db.companies.filter(c => c.customer_id === parseInt(customerId)),
  getCompanyById: (id) => db.companies.find(c => c.id === parseInt(id)),
  createCompany: (data) => {
    const company = { id: getNextId(db.companies), ...data, created_at: new Date().toISOString() };
    db.companies.push(company);
    saveDb(db);
    return company;
  },
  deleteCompany: (id) => {
    const companyId = parseInt(id);
    const company = db.companies.find(c => c.id === companyId);
    db.companies = db.companies.filter(c => c.id !== companyId);
    // Set invoice company_id to null
    db.invoices.forEach(i => { if (i.company_id === companyId) i.company_id = null; });
    saveDb(db);
    return company;
  },
  
  // Invoices
  getInvoicesByCustomer: (customerId) => db.invoices.filter(i => i.customer_id === parseInt(customerId)).sort((a, b) => new Date(b.date) - new Date(a.date) || b.id - a.id),
  getInvoiceById: (id) => db.invoices.find(i => i.id === parseInt(id)),
  getInvoiceByNumber: (number) => db.invoices.find(i => i.invoice_number === number),
  createInvoice: (data) => {
    const invoice = { id: getNextId(db.invoices), ...data, created_at: new Date().toISOString() };
    db.invoices.push(invoice);
    saveDb(db);
    return invoice;
  },
  deleteInvoice: (id) => {
    const invoiceId = parseInt(id);
    const invoice = db.invoices.find(i => i.id === invoiceId);
    db.invoices = db.invoices.filter(i => i.id !== invoiceId);
    // Delete associated payments
    db.payments = db.payments.filter(p => p.invoice_id !== invoiceId);
    saveDb(db);
    return invoice;
  },
  updateInvoiceStatus: (id, status) => {
    const invoice = db.invoices.find(i => i.id === parseInt(id));
    if (invoice) {
      invoice.status = status;
      saveDb(db);
    }
    return invoice;
  },
  
  // Payments
  getPaymentsByCustomer: (customerId) => db.payments.filter(p => p.customer_id === parseInt(customerId)).sort((a, b) => new Date(b.date) - new Date(a.date) || b.id - a.id),
  getPaymentsByInvoice: (invoiceId) => db.payments.filter(p => p.invoice_id === parseInt(invoiceId)),
  getPaymentById: (id) => db.payments.find(p => p.id === parseInt(id)),
  createPayment: (data) => {
    const payment = { id: getNextId(db.payments), ...data, created_at: new Date().toISOString() };
    db.payments.push(payment);
    saveDb(db);
    return payment;
  },
  deletePayment: (id) => {
    const paymentId = parseInt(id);
    const payment = db.payments.find(p => p.id === paymentId);
    db.payments = db.payments.filter(p => p.id !== paymentId);
    saveDb(db);
    return payment;
  },
  
  // Summary queries
  getCustomerSummary: (customerId) => {
    const invoices = dbApi.getInvoicesByCustomer(customerId);
    const payments = dbApi.getPaymentsByCustomer(customerId);
    const companies = dbApi.getCompaniesByCustomer(customerId);
    
    const totalInvoiced = invoices.reduce((sum, i) => sum + parseFloat(i.amount), 0);
    const totalPaid = payments.reduce((sum, p) => sum + parseFloat(p.amount), 0);
    
    return { invoices, payments, companies, totalInvoiced, totalPaid, balance: totalInvoiced - totalPaid };
  },
  
  getAllCustomersWithSummary: () => {
    return db.customers.map(c => {
      const summary = dbApi.getCustomerSummary(c.id);
      return {
        ...c,
        company_count: summary.companies.length,
        invoice_count: summary.invoices.length,
        total_invoiced: summary.totalInvoiced,
        total_paid: summary.totalPaid,
        balance: summary.balance
      };
    }).sort((a, b) => a.customer_code.localeCompare(b.customer_code));
  },
  
  getGrandTotals: () => {
    const totalInvoiced = db.invoices.reduce((sum, i) => sum + parseFloat(i.amount), 0);
    const totalPaid = db.payments.reduce((sum, p) => sum + parseFloat(p.amount), 0);
    return {
      total_customers: db.customers.length,
      grand_total_invoiced: totalInvoiced,
      grand_total_paid: totalPaid,
      grand_balance: totalInvoiced - totalPaid
    };
  }
};

module.exports = dbApi;