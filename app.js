const express = require('express');
const session = require('express-session');
const path = require('path');
const methodOverride = require('method-override');
const bcrypt = require('bcryptjs');

// Database
const db = require('./db/jsonDb');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(methodOverride('_method'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(session({
  secret: 'invoice-mvp-secret-key-change-in-production',
  resave: false,
  saveUninitialized: false,
  cookie: { secure: false, maxAge: 24 * 60 * 60 * 1000 }
}));

// View engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Auth middleware
const requireAuth = (req, res, next) => {
  if (!req.session.userId) {
    return res.redirect('/login');
  }
  next();
};

// Make user available in all views
app.use((req, res, next) => {
  res.locals.user = req.session.userId ? { id: req.session.userId, username: req.session.username } : null;
  next();
});

// ============ AUTH ROUTES ============
app.get('/login', (req, res) => {
  if (req.session.userId) return res.redirect('/');
  res.render('login', { error: null });
});

app.post('/login', (req, res) => {
  const { username, password } = req.body;
  const user = db.getUserByUsername(username);
  
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.render('login', { error: 'Invalid username or password' });
  }
  
  req.session.userId = user.id;
  req.session.username = user.username;
  res.redirect('/');
});

app.get('/logout', (req, res) => {
  req.session.destroy();
  res.redirect('/login');
});

// ============ DASHBOARD ============
app.get('/', requireAuth, (req, res) => {
  const customers = db.getAllCustomersWithSummary();
  const totals = db.getGrandTotals();
  res.render('dashboard', { customers, totals });
});

// ============ CUSTOMER ROUTES ============
app.get('/customers', requireAuth, (req, res) => {
  const customers = db.getAllCustomersWithSummary();
  res.render('customers/index', { customers });
});

app.get('/customers/new', requireAuth, (req, res) => {
  res.render('customers/new', { customer: {}, errors: {} });
});

app.post('/customers', requireAuth, (req, res) => {
  const { customer_code, name, email, phone, address, notes } = req.body;
  const errors = {};
  
  if (!customer_code) errors.customer_code = 'Customer code is required';
  if (!name) errors.name = 'Name is required';
  
  const existing = db.getCustomerByCode(customer_code);
  if (existing) errors.customer_code = 'Customer code already exists';
  
  if (Object.keys(errors).length > 0) {
    return res.render('customers/new', { customer: req.body, errors });
  }
  
  db.createCustomer({ customer_code, name, email, phone, address, notes });
  res.redirect('/customers');
});

app.get('/customers/:id', requireAuth, (req, res) => {
  const customer = db.getCustomerById(req.params.id);
  if (!customer) return res.status(404).send('Customer not found');
  
  const summary = db.getCustomerSummary(customer.id);
  
  res.render('customers/show', { 
    customer, 
    companies: summary.companies, 
    invoices: summary.invoices, 
    payments: summary.payments, 
    totalInvoiced: summary.totalInvoiced, 
    totalPaid: summary.totalPaid, 
    balance: summary.balance 
  });
});

app.get('/customers/:id/edit', requireAuth, (req, res) => {
  const customer = db.getCustomerById(req.params.id);
  if (!customer) return res.status(404).send('Customer not found');
  res.render('customers/edit', { customer, errors: {} });
});

app.put('/customers/:id', requireAuth, (req, res) => {
  const { customer_code, name, email, phone, address, notes } = req.body;
  const errors = {};
  
  if (!customer_code) errors.customer_code = 'Customer code is required';
  if (!name) errors.name = 'Name is required';
  
  const existing = db.getCustomerByCode(customer_code);
  if (existing && existing.id !== parseInt(req.params.id)) {
    errors.customer_code = 'Customer code already exists';
  }
  
  if (Object.keys(errors).length > 0) {
    return res.render('customers/edit', { customer: { ...req.body, id: req.params.id }, errors });
  }
  
  db.updateCustomer(req.params.id, { customer_code, name, email, phone, address, notes });
  res.redirect('/customers/' + req.params.id);
});

app.delete('/customers/:id', requireAuth, (req, res) => {
  db.deleteCustomer(req.params.id);
  res.redirect('/customers');
});

// ============ COMPANY ROUTES ============
app.post('/customers/:customerId/companies', requireAuth, (req, res) => {
  const { name, description, points_program } = req.body;
  db.createCompany({ customer_id: parseInt(req.params.customerId), name, description, points_program });
  res.redirect('/customers/' + req.params.customerId);
});

app.delete('/companies/:id', requireAuth, (req, res) => {
  const company = db.getCompanyById(req.params.id);
  db.deleteCompany(req.params.id);
  res.redirect('/customers/' + company.customer_id);
});

// ============ INVOICE ROUTES ============
app.get('/customers/:customerId/invoices/new', requireAuth, (req, res) => {
  const customer = db.getCustomerById(req.params.customerId);
  const companies = db.getCompaniesByCustomer(req.params.customerId);
  res.render('invoices/new', { customer, companies, invoice: {}, errors: {} });
});

app.post('/customers/:customerId/invoices', requireAuth, (req, res) => {
  const { company_id, invoice_number, date, amount, description, status } = req.body;
  const errors = {};
  
  if (!invoice_number) errors.invoice_number = 'Invoice number is required';
  if (!date) errors.date = 'Date is required';
  if (!amount || parseFloat(amount) <= 0) errors.amount = 'Valid amount is required';
  
  const existing = db.getInvoiceByNumber(invoice_number);
  if (existing) errors.invoice_number = 'Invoice number already exists';
  
  if (Object.keys(errors).length > 0) {
    const customer = db.getCustomerById(req.params.customerId);
    const companies = db.getCompaniesByCustomer(req.params.customerId);
    return res.render('invoices/new', { customer, companies, invoice: req.body, errors });
  }
  
  db.createInvoice({
    customer_id: parseInt(req.params.customerId),
    company_id: company_id ? parseInt(company_id) : null,
    invoice_number,
    date,
    amount: parseFloat(amount),
    description,
    status: status || 'pending'
  });
  
  res.redirect('/customers/' + req.params.customerId);
});

app.delete('/invoices/:id', requireAuth, (req, res) => {
  const invoice = db.getInvoiceById(req.params.id);
  db.deleteInvoice(req.params.id);
  res.redirect('/customers/' + invoice.customer_id);
});

// ============ PAYMENT ROUTES ============
app.get('/customers/:customerId/payments/new', requireAuth, (req, res) => {
  const customer = db.getCustomerById(req.params.customerId);
  // Get invoices that are not fully paid
  const allInvoices = db.getInvoicesByCustomer(req.params.customerId);
  const invoices = allInvoices.filter(inv => {
    const payments = db.getPaymentsByInvoice(inv.id);
    const paidTotal = payments.reduce((sum, p) => sum + parseFloat(p.amount), 0);
    return paidTotal < parseFloat(inv.amount);
  });
  res.render('payments/new', { customer, invoices, payment: {}, errors: {} });
});

app.post('/customers/:customerId/payments', requireAuth, (req, res) => {
  const { invoice_id, amount, date, method, reference, notes } = req.body;
  const errors = {};
  
  if (!amount || parseFloat(amount) <= 0) errors.amount = 'Valid amount is required';
  if (!date) errors.date = 'Date is required';
  
  if (Object.keys(errors).length > 0) {
    const customer = db.getCustomerById(req.params.customerId);
    const allInvoices = db.getInvoicesByCustomer(req.params.customerId);
    const invoices = allInvoices.filter(inv => {
      const payments = db.getPaymentsByInvoice(inv.id);
      const paidTotal = payments.reduce((sum, p) => sum + parseFloat(p.amount), 0);
      return paidTotal < parseFloat(inv.amount);
    });
    return res.render('payments/new', { customer, invoices, payment: req.body, errors });
  }
  
  db.createPayment({
    customer_id: parseInt(req.params.customerId),
    invoice_id: invoice_id ? parseInt(invoice_id) : null,
    amount: parseFloat(amount),
    date,
    method,
    reference,
    notes
  });
  
  // Update invoice status if fully paid
  if (invoice_id) {
    const invoice = db.getInvoiceById(invoice_id);
    const payments = db.getPaymentsByInvoice(invoice_id);
    const paidTotal = payments.reduce((sum, p) => sum + parseFloat(p.amount), 0);
    if (paidTotal >= parseFloat(invoice.amount)) {
      db.updateInvoiceStatus(invoice_id, 'paid');
    } else if (paidTotal > 0) {
      db.updateInvoiceStatus(invoice_id, 'partial');
    }
  }
  
  res.redirect('/customers/' + req.params.customerId);
});

app.delete('/payments/:id', requireAuth, (req, res) => {
  const payment = db.getPaymentById(req.params.id);
  const customerId = payment.customer_id;
  const invoiceId = payment.invoice_id;
  
  db.deletePayment(req.params.id);
  
  // Update invoice status
  if (invoiceId) {
    const invoice = db.getInvoiceById(invoiceId);
    const payments = db.getPaymentsByInvoice(invoiceId);
    const paidTotal = payments.reduce((sum, p) => sum + parseFloat(p.amount), 0);
    if (paidTotal >= parseFloat(invoice.amount)) {
      db.updateInvoiceStatus(invoiceId, 'paid');
    } else if (paidTotal > 0) {
      db.updateInvoiceStatus(invoiceId, 'partial');
    } else {
      db.updateInvoiceStatus(invoiceId, 'pending');
    }
  }
  
  res.redirect('/customers/' + customerId);
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
  console.log(`Login: admin / admin123`);
});