-- Sample Data for Life Insurance Policy Management System
-- Run this after creating the schema (01_schema.sql)

-- Insert Sample Users
INSERT INTO Users (FirstName, LastName, Email, PasswordHash, Phone, DateOfBirth, Address, City, State, ZipCode, Role) VALUES
('John', 'Doe', 'john.doe@email.com', '$2b$10$K7L/8Y7QQQv8r9VkG8TzAe2Qv8Q7Q7Q7Q7Q7Q7Q7Q7Q7Q7Q7Q7Q7Q', '555-0101', '1985-03-15', '123 Main St', 'New York', 'NY', '10001', 'User'),
('Jane', 'Smith', 'jane.smith@email.com', '$2b$10$K7L/8Y7QQQv8r9VkG8TzAe2Qv8Q7Q7Q7Q7Q7Q7Q7Q7Q7Q7Q7Q7Q7Q', '555-0102', '1990-07-22', '456 Oak Ave', 'Los Angeles', 'CA', '90210', 'User'),
('Mike', 'Johnson', 'mike.johnson@email.com', '$2b$10$K7L/8Y7QQQv8r9VkG8TzAe2Qv8Q7Q7Q7Q7Q7Q7Q7Q7Q7Q7Q7Q7Q7Q', '555-0103', '1982-11-08', '789 Pine Rd', 'Chicago', 'IL', '60601', 'Agent'),
('Sarah', 'Wilson', 'sarah.wilson@email.com', '$2b$10$K7L/8Y7QQQv8r9VkG8TzAe2Qv8Q7Q7Q7Q7Q7Q7Q7Q7Q7Q7Q7Q7Q7Q', '555-0104', '1988-05-12', '321 Elm St', 'Houston', 'TX', '77001', 'User'),
('Admin', 'User', 'admin@policymanagement.com', '$2b$10$K7L/8Y7QQQv8r9VkG8TzAe2Qv8Q7Q7Q7Q7Q7Q7Q7Q7Q7Q7Q7Q7Q7Q', '555-0105', '1980-01-01', '100 Admin Blvd', 'Miami', 'FL', '33101', 'Admin'),
('Lisa', 'Brown', 'lisa.brown@email.com', '$2b$10$K7L/8Y7QQQv8r9VkG8TzAe2Qv8Q7Q7Q7Q7Q7Q7Q7Q7Q7Q7Q7Q7Q7Q', '555-0106', '1992-09-18', '567 Cedar Dr', 'Phoenix', 'AZ', '85001', 'User'),
('Robert', 'Davis', 'robert.davis@email.com', '$2b$10$K7L/8Y7QQQv8r9VkG8TzAe2Qv8Q7Q7Q7Q7Q7Q7Q7Q7Q7Q7Q7Q7Q7Q', '555-0107', '1987-12-03', '890 Birch Ln', 'Philadelphia', 'PA', '19101', 'Agent'),
('Emily', 'Taylor', 'emily.taylor@email.com', '$2b$10$K7L/8Y7QQQv8r9VkG8TzAe2Qv8Q7Q7Q7Q7Q7Q7Q7Q7Q7Q7Q7Q7Q7Q', '555-0108', '1991-04-27', '234 Maple Ave', 'San Antonio', 'TX', '78201', 'User');

-- Insert Sample Policies
INSERT INTO Policies (PolicyNumber, UserID, PolicyType, PremiumAmount, CoverageAmount, PremiumFrequency, PolicyStatus, StartDate, MaturityDate, NextPremiumDue, BeneficiaryName, BeneficiaryRelation, BeneficiaryContact, AgentID) VALUES
('POL001', 1, 'Term Life', 150.00, 500000.00, 'Monthly', 'Active', '2020-01-15', '2040-01-15', '2024-09-15', 'Mary Doe', 'Spouse', 'mary.doe@email.com', 3),
('POL002', 2, 'Whole Life', 300.00, 750000.00, 'Monthly', 'Active', '2019-03-20', '2069-03-20', '2024-09-20', 'Robert Smith', 'Spouse', 'robert.smith@email.com', 3),
('POL003', 4, 'Universal Life', 200.00, 600000.00, 'Monthly', 'Active', '2021-06-10', '2061-06-10', '2024-09-10', 'James Wilson', 'Son', 'james.wilson@email.com', 7),
('POL004', 6, 'Term Life', 125.00, 400000.00, 'Monthly', 'Active', '2022-02-28', '2042-02-28', '2024-09-28', 'Michael Brown', 'Brother', 'michael.brown@email.com', 3),
('POL005', 8, 'Variable Life', 250.00, 550000.00, 'Monthly', 'Active', '2020-11-05', '2060-11-05', '2024-09-05', 'David Taylor', 'Spouse', 'david.taylor@email.com', 7),
('POL006', 1, 'Whole Life', 180.00, 300000.00, 'Monthly', 'Active', '2023-01-01', '2073-01-01', '2024-09-01', 'Sarah Doe', 'Daughter', 'sarah.doe@email.com', 3),
('POL007', 2, 'Term Life', 100.00, 250000.00, 'Monthly', 'Lapsed', '2018-05-15', '2038-05-15', '2024-05-15', 'Anna Smith', 'Daughter', 'anna.smith@email.com', 3);

-- Insert Sample Premiums
INSERT INTO Premiums (PolicyID, DueDate, Amount, PaidDate, PaymentStatus, LateFee) VALUES
-- Policy 1 (POL001) - Current and historical premiums
(1, '2024-08-15', 150.00, '2024-08-14', 'Paid', 0),
(1, '2024-09-15', 150.00, NULL, 'Due', 0),
(1, '2024-10-15', 150.00, NULL, 'Due', 0),
-- Policy 2 (POL002) - Current and historical premiums
(2, '2024-08-20', 300.00, '2024-08-19', 'Paid', 0),
(2, '2024-09-20', 300.00, NULL, 'Due', 0),
(2, '2024-10-20', 300.00, NULL, 'Due', 0),
-- Policy 3 (POL003) - Current and historical premiums
(3, '2024-08-10', 200.00, '2024-08-10', 'Paid', 0),
(3, '2024-09-10', 200.00, NULL, 'Due', 0),
(3, '2024-10-10', 200.00, NULL, 'Due', 0),
-- Policy 4 (POL004) - Current and historical premiums
(4, '2024-08-28', 125.00, '2024-08-30', 'Paid', 5.00),
(4, '2024-09-28', 125.00, NULL, 'Due', 0),
(4, '2024-10-28', 125.00, NULL, 'Due', 0),
-- Policy 5 (POL005) - Current and historical premiums
(5, '2024-08-05', 250.00, '2024-08-05', 'Paid', 0),
(5, '2024-09-05', 250.00, NULL, 'Due', 0),
(5, '2024-10-05', 250.00, NULL, 'Due', 0),
-- Policy 6 (POL006) - Current and historical premiums
(6, '2024-08-01', 180.00, '2024-07-31', 'Paid', 0),
(6, '2024-09-01', 180.00, NULL, 'Due', 0),
(6, '2024-10-01', 180.00, NULL, 'Due', 0),
-- Policy 7 (POL007) - Lapsed policy with overdue premiums
(7, '2024-05-15', 100.00, NULL, 'Overdue', 10.00),
(7, '2024-06-15', 100.00, NULL, 'Overdue', 10.00),
(7, '2024-07-15', 100.00, NULL, 'Overdue', 10.00);

-- Insert Sample Claims
INSERT INTO Claims (PolicyID, ClaimNumber, ClaimType, ClaimAmount, ClaimDate, ClaimStatus, ClaimReason, DocumentsRequired, DocumentsSubmitted, ReviewerComments, ProcessedBy) VALUES
(1, 'CLM001', 'Partial Withdrawal', 25000.00, '2024-07-15', 'Approved', 'Emergency medical expenses', 'Medical bills, withdrawal form', 'Medical bills, signed withdrawal form', 'All documents verified, claim approved', 5),
(3, 'CLM002', 'Surrender Value', 50000.00, '2024-08-01', 'Under Review', 'Policy surrender due to financial hardship', 'Surrender form, ID proof', 'Surrender form submitted', 'Under review by underwriting team', NULL),
(2, 'CLM003', 'Death Benefit', 750000.00, '2024-08-10', 'Submitted', 'Accidental death claim', 'Death certificate, police report, beneficiary ID', 'Death certificate', 'Pending additional documents', NULL);

-- Insert Sample Riders
INSERT INTO Riders (PolicyID, RiderType, RiderAmount, RiderPremium, StartDate, Status) VALUES
(1, 'Accidental Death', 100000.00, 25.00, '2020-01-15', 'Active'),
(1, 'Disability Waiver', 0.00, 15.00, '2020-01-15', 'Active'),
(2, 'Critical Illness', 150000.00, 40.00, '2019-03-20', 'Active'),
(3, 'Hospital Cash', 5000.00, 20.00, '2021-06-10', 'Active'),
(4, 'Term Rider', 50000.00, 18.00, '2022-02-28', 'Active'),
(5, 'Accidental Death', 75000.00, 22.00, '2020-11-05', 'Active'),
(6, 'Disability Waiver', 0.00, 12.00, '2023-01-01', 'Active');

-- Insert Sample Payments
INSERT INTO Payments (PolicyID, PremiumID, PaymentType, Amount, PaymentMethod, PaymentDate, TransactionID, PaymentStatus, GatewayResponse) VALUES
(1, 1, 'Premium', 150.00, 'Credit Card', '2024-08-14 10:30:00', 'TXN001234567', 'Completed', 'Payment successful'),
(2, 4, 'Premium', 300.00, 'Bank Transfer', '2024-08-19 14:45:00', 'TXN001234568', 'Completed', 'Transfer completed'),
(3, 7, 'Premium', 200.00, 'Debit Card', '2024-08-10 09:15:00', 'TXN001234569', 'Completed', 'Payment processed'),
(4, 10, 'Premium', 125.00, 'Credit Card', '2024-08-30 16:20:00', 'TXN001234570', 'Completed', 'Payment successful'),
(4, 10, 'Late Fee', 5.00, 'Credit Card', '2024-08-30 16:21:00', 'TXN001234571', 'Completed', 'Late fee paid'),
(5, 13, 'Premium', 250.00, 'Bank Transfer', '2024-08-05 11:00:00', 'TXN001234572', 'Completed', 'Auto-debit successful'),
(6, 16, 'Premium', 180.00, 'Credit Card', '2024-07-31 23:45:00', 'TXN001234573', 'Completed', 'Payment successful');

-- Insert Sample Notifications
INSERT INTO Notifications (UserID, PolicyID, Title, Message, NotificationType, IsRead, Priority) VALUES
(1, 1, 'Premium Due Reminder', 'Your premium of $150.00 for Policy POL001 is due on September 15, 2024.', 'Premium Due', 0, 'Medium'),
(2, 2, 'Premium Due Reminder', 'Your premium of $300.00 for Policy POL002 is due on September 20, 2024.', 'Premium Due', 0, 'Medium'),
(4, 3, 'Premium Due Reminder', 'Your premium of $200.00 for Policy POL003 is due on September 10, 2024.', 'Premium Due', 1, 'Medium'),
(1, 1, 'Claim Approved', 'Your partial withdrawal claim CLM001 for $25,000 has been approved.', 'Claim Update', 1, 'High'),
(4, 3, 'Claim Under Review', 'Your surrender claim CLM002 is currently under review by our underwriting team.', 'Claim Update', 0, 'Medium'),
(2, 2, 'Documents Required', 'Additional documents required for your death benefit claim CLM003.', 'Claim Update', 0, 'High'),
(6, 4, 'Premium Due Reminder', 'Your premium of $125.00 for Policy POL004 is due on September 28, 2024.', 'Premium Due', 0, 'Medium'),
(8, 5, 'Premium Due Reminder', 'Your premium of $250.00 for Policy POL005 is due on September 5, 2024.', 'Premium Due', 1, 'Medium'),
(1, 6, 'Premium Due Reminder', 'Your premium of $180.00 for Policy POL006 is due on September 1, 2024.', 'Premium Due', 0, 'Medium'),
(2, 7, 'Policy Lapsed Warning', 'Your policy POL007 has lapsed due to non-payment. Please contact us immediately.', 'System Alert', 0, 'Critical');

-- Insert Sample Audit Logs
INSERT INTO AuditLogs (TableName, RecordID, Action, OldValues, NewValues, ChangedBy, IPAddress, UserAgent) VALUES
('Claims', 1, 'UPDATE', '{"ClaimStatus":"Under Review"}', '{"ClaimStatus":"Approved","ProcessedBy":5,"ProcessedDate":"2024-07-20"}', 5, '192.168.1.100', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'),
('Policies', 7, 'UPDATE', '{"PolicyStatus":"Active"}', '{"PolicyStatus":"Lapsed"}', 5, '192.168.1.100', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'),
('Premiums', 10, 'UPDATE', '{"PaymentStatus":"Due"}', '{"PaymentStatus":"Paid","PaidDate":"2024-08-30"}', 1, '192.168.1.150', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36'),
('Users', 2, 'UPDATE', '{"Phone":"555-0102"}', '{"Phone":"555-0199"}', 2, '192.168.1.200', 'Mozilla/5.0 (iPhone; CPU iPhone OS 15_0 like Mac OS X) AppleWebKit/605.1.15'),
('Notifications', 4, 'UPDATE', '{"IsRead":0}', '{"IsRead":1,"ReadAt":"2024-08-15 10:30:00"}', 1, '192.168.1.150', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36');

-- Update statistics
UPDATE STATISTICS Users;
UPDATE STATISTICS Policies;
UPDATE STATISTICS Premiums;
UPDATE STATISTICS Claims;
UPDATE STATISTICS Riders;
UPDATE STATISTICS Payments;
UPDATE STATISTICS Notifications;
UPDATE STATISTICS AuditLogs;

PRINT 'Sample data inserted successfully!';
SELECT 'Total Users:', COUNT(*) FROM Users;
SELECT 'Total Policies:', COUNT(*) FROM Policies;
SELECT 'Total Premiums:', COUNT(*) FROM Premiums;
SELECT 'Total Claims:', COUNT(*) FROM Claims;
SELECT 'Total Riders:', COUNT(*) FROM Riders;
SELECT 'Total Payments:', COUNT(*) FROM Payments;
SELECT 'Total Notifications:', COUNT(*) FROM Notifications;
SELECT 'Total Audit Logs:', COUNT(*) FROM AuditLogs;
