USE client_management_system;

-- ROLES
INSERT INTO roles (name, description) VALUES
('Admin', 'Full system access'),
('Manager', 'Manages team, clients, and reports'),
('Sales Executive', 'Handles leads, clients, and deals'),
('Support Staff', 'Handles support tickets');

-- DEMO USERS
-- Passwords (bcrypt hashed): Admin@123 / Manager@123 / Sales@123
INSERT INTO users (name, email, password, role_id, phone, status) VALUES
('Aarav Sharma', 'admin@demo.com', '$2b$10$lb/Rz76w6VSeg671DUItM.nn3aJIJpq23eftDTCJZ1aM8qhKNngqu', 1, '9876543210', 'active'),
('Priya Mehta', 'manager@demo.com', '$2b$10$Xg373bNiq08VD/tpVCKdzupB2I9DjpR1dgEqYSUEcs8eaYEHUlXhq', 2, '9876543211', 'active'),
('Rohan Verma', 'sales@demo.com', '$2b$10$dTwBtYFYCsXwYbQmaApjH.IKF5Vq9GdqXkc.yYJAXn2gwmEr7bgBW', 3, '9876543212', 'active');

INSERT INTO employees (user_id, designation, department, joining_date, status) VALUES
(1, 'System Administrator', 'Management', '2023-01-10', 'active'),
(2, 'Sales Manager', 'Sales', '2023-02-15', 'active'),
(3, 'Sales Executive', 'Sales', '2023-06-01', 'active');

-- CLIENTS
INSERT INTO clients (full_name, company_name, email, phone, industry, client_type, city, state, country, source, assigned_employee_id, status, priority, date_of_birth, anniversary_date, notes) VALUES
('Vikram Singh', 'Singh Textiles Pvt Ltd', 'vikram@singhtextiles.com', '9822011111', 'Textiles', 'Business', 'Mumbai', 'Maharashtra', 'India', 'Referral', 3, 'active', 'high', CURDATE(), NULL, 'Key account, prefers WhatsApp updates.'),
('Anita Rao', 'Rao Consulting', 'anita@raoconsulting.in', '9822022222', 'Consulting', 'Business', 'Pune', 'Maharashtra', 'India', 'Website', 3, 'active', 'medium', '1988-04-12', NULL, 'Interested in annual contract.'),
('Karan Desai', 'Desai Electronics', 'karan@desaielec.com', '9822033333', 'Electronics', 'Business', 'Ahmedabad', 'Gujarat', 'India', 'Trade Show', 2, 'active', 'medium', NULL, CURDATE(), NULL),
('Neha Kulkarni', NULL, 'neha.k@gmail.com', '9822044444', NULL, 'Individual', 'Nagpur', 'Maharashtra', 'India', 'Social Media', 3, 'inactive', 'low', NULL, NULL, 'Not responding to calls.');

-- CONTACTS
INSERT INTO contacts (client_id, name, designation, department, email, phone, is_primary) VALUES
(1, 'Vikram Singh', 'Owner', 'Management', 'vikram@singhtextiles.com', '9822011111', 1),
(2, 'Anita Rao', 'Director', 'Management', 'anita@raoconsulting.in', '9822022222', 1),
(3, 'Karan Desai', 'CEO', 'Management', 'karan@desaielec.com', '9822033333', 1);

-- LEADS
INSERT INTO leads (lead_name, company, email, phone, source, status, priority, assigned_employee_id, estimated_value, follow_up_date, notes) VALUES
('Sunil Patil', 'Patil Logistics', 'sunil@patillog.com', '9822055555', 'Cold Call', 'Contacted', 'medium', 3, 150000, '2026-10-05', 'Requested a proposal.'),
('Meera Joshi', 'Joshi Retail Group', 'meera@joshiretail.com', '9822066666', 'Website', 'Qualified', 'high', 3, 320000, '2026-10-02', 'Very interested, budget approved.'),
('Arjun Nair', 'Nair Foods', 'arjun@nairfoods.com', '9822077777', 'Referral', 'New', 'low', 2, 80000, '2026-10-10', NULL),
('Divya Iyer', 'Iyer Exports', 'divya@iyerexports.com', '9822088888', 'Trade Show', 'Negotiation', 'high', 3, 500000, '2026-09-30', 'Final pricing discussion pending.');

-- DEALS
INSERT INTO deals (title, client_id, lead_id, stage, value, probability, expected_close_date, assigned_employee_id, notes) VALUES
('Singh Textiles - Annual Supply Deal', 1, NULL, 'Negotiation', 450000, 70, '2026-10-15', 3, 'Discussing payment terms.'),
('Rao Consulting - Retainer Contract', 2, NULL, 'Proposal', 200000, 50, '2026-10-20', 3, 'Proposal sent, awaiting feedback.'),
('Iyer Exports - Export Package', NULL, 4, 'Negotiation', 500000, 65, '2026-10-25', 3, 'Close to closing.'),
('Desai Electronics - New Order', 3, NULL, 'Won', 180000, 100, '2026-09-15', 2, 'Deal closed successfully.');

-- TASKS
INSERT INTO tasks (title, description, assigned_employee_id, client_id, lead_id, deal_id, priority, due_date, status) VALUES
('Follow up with Vikram Singh', 'Discuss contract renewal terms', 3, 1, NULL, 1, 'high', '2026-09-28', 'Pending'),
('Send proposal to Rao Consulting', 'Finalize and email the retainer proposal', 3, 2, NULL, 2, 'medium', '2026-09-27', 'In Progress'),
('Call Sunil Patil', 'Confirm requirements for logistics proposal', 3, NULL, 1, NULL, 'medium', '2026-10-01', 'Pending'),
('Prepare Q3 sales report', 'Compile sales figures for management review', 2, NULL, NULL, NULL, 'high', '2026-09-30', 'Pending');

-- MEETINGS
INSERT INTO meetings (title, client_id, lead_id, meeting_date, location, meeting_type, agenda, status) VALUES
('Contract Renewal Discussion', 1, NULL, '2026-10-02 11:00:00', 'Office - Mumbai', 'In-Person', 'Discuss renewal terms and pricing', 'Scheduled'),
('Retainer Proposal Walkthrough', 2, NULL, '2026-09-29 15:30:00', 'Google Meet', 'Video Call', 'Walk through proposal details', 'Scheduled');

-- COMMUNICATIONS
INSERT INTO communications (client_id, lead_id, employee_id, type, notes, communication_date) VALUES
(1, NULL, 3, 'Call', 'Discussed renewal terms, client is positive.', '2026-09-20 10:15:00'),
(NULL, 2, 3, 'Email', 'Sent detailed pricing sheet.', '2026-09-21 09:00:00'),
(2, NULL, 3, 'WhatsApp', 'Shared meeting reminder.', '2026-09-22 14:00:00');

-- PRODUCTS & SERVICES
INSERT INTO products (name, category, description, price, status) VALUES
('CRM Software License (Annual)', 'Software', 'Single seat annual license', 25000, 'active'),
('Data Migration Package', 'Service Add-on', 'One-time data migration service', 15000, 'active');

INSERT INTO services (name, category, description, price, status) VALUES
('Consulting - Per Hour', 'Consulting', 'Hourly consulting rate', 2000, 'active'),
('Annual Maintenance Contract', 'Support', 'Yearly support and maintenance', 40000, 'active');

-- INVOICES
INSERT INTO invoices (invoice_number, client_id, issue_date, due_date, subtotal, tax_percent, discount_percent, total_amount, paid_amount, pending_amount, status) VALUES
('INV-2026-0001', 1, '2026-09-01', '2026-09-15', 45000, 18, 0, 53100, 53100, 0, 'Paid'),
('INV-2026-0002', 2, '2026-09-10', '2026-09-25', 40000, 18, 5, 44840, 20000, 24840, 'Partially Paid'),
('INV-2026-0003', 3, '2026-09-18', '2026-10-02', 25000, 18, 0, 29500, 0, 29500, 'Sent');

INSERT INTO invoice_items (invoice_id, product_id, service_id, item_name, quantity, unit_price, line_total) VALUES
(1, 1, NULL, 'CRM Software License (Annual)', 1, 25000, 25000),
(1, NULL, 2, 'Annual Maintenance Contract', 1, 20000, 20000),
(2, NULL, 1, 'Consulting - Per Hour', 20, 2000, 40000),
(3, 1, NULL, 'CRM Software License (Annual)', 1, 25000, 25000);

-- PAYMENTS
INSERT INTO payments (invoice_id, amount, payment_method, payment_date, notes) VALUES
(1, 53100, 'Bank Transfer', '2026-09-12', 'Full payment received'),
(2, 20000, 'UPI', '2026-09-15', 'Partial payment');

-- SUPPORT TICKETS
INSERT INTO support_tickets (client_id, subject, description, category, priority, status, assigned_employee_id) VALUES
(1, 'Login issue on portal', 'Client unable to log in to the client portal.', 'Technical', 'high', 'In Progress', 1),
(3, 'Invoice discrepancy', 'Client reports a mismatch in invoice total.', 'Billing', 'medium', 'Open', 2);

INSERT INTO ticket_comments (ticket_id, user_id, comment) VALUES
(1, 1, 'Investigating login logs, will update shortly.'),
(2, 2, 'Reviewing invoice calculation now.');

-- NOTIFICATIONS
INSERT INTO notifications (user_id, title, message, type, is_read) VALUES
(3, 'Task Due Soon', 'Follow up with Vikram Singh is due tomorrow.', 'task', 0),
(2, 'Invoice Overdue', 'Invoice INV-2026-0002 has a pending balance.', 'invoice', 0);

-- ACTIVITY LOGS
INSERT INTO activity_logs (user_id, module, action, record_id, description) VALUES
(1, 'clients', 'Created', 1, 'Created client Vikram Singh'),
(3, 'deals', 'Updated', 1, 'Updated deal stage to Negotiation');

-- SETTINGS
INSERT INTO settings (setting_key, setting_value) VALUES
('company_name', 'Nexus CRM Pvt Ltd'),
('currency', 'INR'),
('currency_symbol', '₹'),
('timezone', 'Asia/Kolkata'),
('date_format', 'DD-MM-YYYY'),
('theme', 'light');
