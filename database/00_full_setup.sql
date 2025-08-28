-- Life Insurance Policy Management: Full Database Setup Script
-- SQL Server 2019+

-- 1. Create Database
IF DB_ID('PolicyManagement') IS NULL
BEGIN
    CREATE DATABASE LifeInsuranceDB;
    PRINT 'Database LifeInsuranceDB created.';
END
ELSE
BEGIN
    PRINT 'Database LifeInsuranceDB already exists.';
END
GO

USE LifeInsuranceDB;
GO

-- 2. Create Schema and Tables
-- (from 01_schema.sql)
-- ...existing code from 01_schema.sql...
DROP TABLE IF EXISTS AuditLogs;
DROP TABLE IF EXISTS Notifications;
DROP TABLE IF EXISTS Payments;
DROP TABLE IF EXISTS Claims;
DROP TABLE IF EXISTS Riders;
DROP TABLE IF EXISTS Premiums;
DROP TABLE IF EXISTS Policies;
DROP TABLE IF EXISTS Users;

CREATE TABLE Users (
    UserID INT IDENTITY(1,1) PRIMARY KEY,
    FirstName NVARCHAR(50) NOT NULL,
    LastName NVARCHAR(50) NOT NULL,
    Email NVARCHAR(100) UNIQUE NOT NULL,
    PasswordHash NVARCHAR(255) NOT NULL,
    Phone NVARCHAR(20),
    DateOfBirth DATE,
    Address NVARCHAR(500),
    City NVARCHAR(50),
    State NVARCHAR(50),
    ZipCode NVARCHAR(10),
    Role NVARCHAR(20) DEFAULT 'User' CHECK (Role IN ('User', 'Agent', 'Admin')),
    IsActive BIT DEFAULT 1,
    CreatedAt DATETIME2 DEFAULT GETDATE(),
    UpdatedAt DATETIME2 DEFAULT GETDATE()
);

CREATE TABLE Policies (
    PolicyID INT IDENTITY(1,1) PRIMARY KEY,
    PolicyNumber NVARCHAR(50) UNIQUE NOT NULL,
    UserID INT NOT NULL,
    PolicyType NVARCHAR(50) NOT NULL CHECK (PolicyType IN ('Term Life', 'Whole Life', 'Universal Life', 'Variable Life')),
    PremiumAmount DECIMAL(10,2) NOT NULL,
    CoverageAmount DECIMAL(12,2) NOT NULL,
    PremiumFrequency NVARCHAR(20) DEFAULT 'Monthly' CHECK (PremiumFrequency IN ('Monthly', 'Quarterly', 'Annually')),
    PolicyStatus NVARCHAR(20) DEFAULT 'Active' CHECK (PolicyStatus IN ('Active', 'Lapsed', 'Surrendered', 'Matured', 'Claimed')),
    StartDate DATE NOT NULL,
    MaturityDate DATE,
    NextPremiumDue DATE,
    BeneficiaryName NVARCHAR(100),
    BeneficiaryRelation NVARCHAR(50),
    BeneficiaryContact NVARCHAR(100),
    AgentID INT,
    CreatedAt DATETIME2 DEFAULT GETDATE(),
    UpdatedAt DATETIME2 DEFAULT GETDATE(),
    FOREIGN KEY (UserID) REFERENCES Users(UserID),
    FOREIGN KEY (AgentID) REFERENCES Users(UserID)
);

CREATE TABLE Premiums (
    PremiumID INT IDENTITY(1,1) PRIMARY KEY,
    PolicyID INT NOT NULL,
    DueDate DATE NOT NULL,
    Amount DECIMAL(10,2) NOT NULL,
    PaidDate DATE,
    PaymentStatus NVARCHAR(20) DEFAULT 'Due' CHECK (PaymentStatus IN ('Due', 'Paid', 'Overdue', 'Waived')),
    LateFee DECIMAL(8,2) DEFAULT 0,
    GracePeriodEnd DATE,
    CreatedAt DATETIME2 DEFAULT GETDATE(),
    FOREIGN KEY (PolicyID) REFERENCES Policies(PolicyID)
);

CREATE TABLE Claims (
    ClaimID INT IDENTITY(1,1) PRIMARY KEY,
    PolicyID INT NOT NULL,
    ClaimNumber NVARCHAR(50) UNIQUE NOT NULL,
    ClaimType NVARCHAR(50) NOT NULL CHECK (ClaimType IN ('Death Benefit', 'Maturity Benefit', 'Surrender Value', 'Partial Withdrawal')),
    ClaimAmount DECIMAL(12,2) NOT NULL,
    ClaimDate DATE NOT NULL,
    ClaimStatus NVARCHAR(20) DEFAULT 'Submitted' CHECK (ClaimStatus IN ('Submitted', 'Under Review', 'Approved', 'Rejected', 'Paid')),
    ClaimReason NVARCHAR(500),
    DocumentsRequired NVARCHAR(1000),
    DocumentsSubmitted NVARCHAR(1000),
    ReviewerComments NVARCHAR(1000),
    ProcessedBy INT,
    ProcessedDate DATE,
    CreatedAt DATETIME2 DEFAULT GETDATE(),
    UpdatedAt DATETIME2 DEFAULT GETDATE(),
    FOREIGN KEY (PolicyID) REFERENCES Policies(PolicyID),
    FOREIGN KEY (ProcessedBy) REFERENCES Users(UserID)
);

CREATE TABLE Riders (
    RiderID INT IDENTITY(1,1) PRIMARY KEY,
    PolicyID INT NOT NULL,
    RiderType NVARCHAR(50) NOT NULL CHECK (RiderType IN ('Accidental Death', 'Disability Waiver', 'Term Rider', 'Hospital Cash', 'Critical Illness')),
    RiderAmount DECIMAL(10,2) NOT NULL,
    RiderPremium DECIMAL(8,2) NOT NULL,
    StartDate DATE NOT NULL,
    EndDate DATE,
    Status NVARCHAR(20) DEFAULT 'Active' CHECK (Status IN ('Active', 'Inactive', 'Terminated')),
    CreatedAt DATETIME2 DEFAULT GETDATE(),
    FOREIGN KEY (PolicyID) REFERENCES Policies(PolicyID)
);

CREATE TABLE Payments (
    PaymentID INT IDENTITY(1,1) PRIMARY KEY,
    PolicyID INT NOT NULL,
    PremiumID INT,
    PaymentType NVARCHAR(20) NOT NULL CHECK (PaymentType IN ('Premium', 'Late Fee', 'Reinstatement', 'Other')),
    Amount DECIMAL(10,2) NOT NULL,
    PaymentMethod NVARCHAR(20) NOT NULL CHECK (PaymentMethod IN ('Credit Card', 'Debit Card', 'Bank Transfer', 'Check', 'Cash')),
    PaymentDate DATETIME2 DEFAULT GETDATE(),
    TransactionID NVARCHAR(100),
    PaymentStatus NVARCHAR(20) DEFAULT 'Completed' CHECK (PaymentStatus IN ('Pending', 'Completed', 'Failed', 'Refunded')),
    GatewayResponse NVARCHAR(500),
    CreatedAt DATETIME2 DEFAULT GETDATE(),
    FOREIGN KEY (PolicyID) REFERENCES Policies(PolicyID),
    FOREIGN KEY (PremiumID) REFERENCES Premiums(PremiumID)
);

CREATE TABLE Notifications (
    NotificationID INT IDENTITY(1,1) PRIMARY KEY,
    UserID INT NOT NULL,
    PolicyID INT,
    Title NVARCHAR(200) NOT NULL,
    Message NVARCHAR(1000) NOT NULL,
    NotificationType NVARCHAR(50) NOT NULL CHECK (NotificationType IN ('Premium Due', 'Policy Renewal', 'Claim Update', 'Service Request', 'System Alert')),
    IsRead BIT DEFAULT 0,
    Priority NVARCHAR(20) DEFAULT 'Medium' CHECK (Priority IN ('Low', 'Medium', 'High', 'Critical')),
    SentAt DATETIME2 DEFAULT GETDATE(),
    ReadAt DATETIME2,
    CreatedAt DATETIME2 DEFAULT GETDATE(),
    FOREIGN KEY (UserID) REFERENCES Users(UserID),
    FOREIGN KEY (PolicyID) REFERENCES Policies(PolicyID)
);

CREATE TABLE AuditLogs (
    AuditID INT IDENTITY(1,1) PRIMARY KEY,
    TableName NVARCHAR(50) NOT NULL,
    RecordID INT NOT NULL,
    Action NVARCHAR(20) NOT NULL CHECK (Action IN ('INSERT', 'UPDATE', 'DELETE')),
    OldValues NVARCHAR(MAX),
    NewValues NVARCHAR(MAX),
    ChangedBy INT NOT NULL,
    ChangeDate DATETIME2 DEFAULT GETDATE(),
    IPAddress NVARCHAR(45),
    UserAgent NVARCHAR(500),
    FOREIGN KEY (ChangedBy) REFERENCES Users(UserID)
);

-- 3. Add ServiceRequests Table
-- (from 03_service_requests_table.sql)
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='ServiceRequests' AND xtype='U')
BEGIN
    CREATE TABLE ServiceRequests (
        RequestID INT IDENTITY(1,1) PRIMARY KEY,
        RequestNumber NVARCHAR(50) UNIQUE NOT NULL,
        UserID INT NOT NULL FOREIGN KEY REFERENCES Users(UserID),
        PolicyID INT NULL FOREIGN KEY REFERENCES Policies(PolicyID),
        RequestType NVARCHAR(100) NOT NULL,
        Description NVARCHAR(1000) NOT NULL,
        Priority NVARCHAR(10) NOT NULL DEFAULT 'Medium',
        Status NVARCHAR(20) NOT NULL DEFAULT 'Pending',
        CreatedAt DATETIME2 NOT NULL DEFAULT GETDATE(),
        AssignedTo INT NULL FOREIGN KEY REFERENCES Users(UserID),
        Resolution NVARCHAR(1000) NULL,
        ResolvedAt DATETIME2 NULL,
        CONSTRAINT CK_ServiceRequests_Priority CHECK (Priority IN ('Low', 'Medium', 'High')),
        CONSTRAINT CK_ServiceRequests_Status CHECK (Status IN ('Pending', 'In Progress', 'Completed', 'Cancelled'))
    );
    CREATE INDEX IX_ServiceRequests_UserID ON ServiceRequests(UserID);
    CREATE INDEX IX_ServiceRequests_PolicyID ON ServiceRequests(PolicyID);
    CREATE INDEX IX_ServiceRequests_Status ON ServiceRequests(Status);
    CREATE INDEX IX_ServiceRequests_CreatedAt ON ServiceRequests(CreatedAt);
    CREATE INDEX IX_ServiceRequests_AssignedTo ON ServiceRequests(AssignedTo);
    PRINT 'ServiceRequests table created successfully';
END
ELSE
BEGIN
    PRINT 'ServiceRequests table already exists';
END
GO

-- 4. Add CreatedAt to Notifications (if missing)
-- (from 04_add_createdat_to_notifications.sql)
IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Notifications' AND COLUMN_NAME = 'CreatedAt')
BEGIN
    ALTER TABLE Notifications ADD CreatedAt DATETIME NOT NULL DEFAULT GETDATE();
    PRINT 'CreatedAt column added to Notifications table successfully.';
END
ELSE
BEGIN
    PRINT 'CreatedAt column already exists in Notifications table.';
END
GO
UPDATE Notifications SET CreatedAt = GETDATE() WHERE CreatedAt IS NULL;
GO

-- 5. Insert Sample Data
-- (from 02_sample_data.sql)
-- ...existing code from 02_sample_data.sql...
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
-- ...rest of sample data from 02_sample_data.sql...
-- Insert Sample Policies, Premiums, Claims, Riders, Payments, Notifications, AuditLogs
-- ...existing code from 02_sample_data.sql...
-- Insert Sample Service Requests
IF NOT EXISTS (SELECT * FROM ServiceRequests)
BEGIN
    INSERT INTO ServiceRequests (RequestNumber, UserID, PolicyID, RequestType, Description, Priority, Status, AssignedTo) VALUES
    ('SR000001', 1, 1, 'Policy Information Update', 'Request to update contact information on policy POL001', 'Medium', 'Completed', 3),
    ('SR000002', 2, 2, 'Beneficiary Change', 'Need to update beneficiary details for policy POL002', 'High', 'In Progress', 7),
    ('SR000003', 4, NULL, 'General Inquiry', 'Question about policy coverage options', 'Low', 'Pending', NULL),
    ('SR000004', 6, 4, 'Premium Holiday Request', 'Request for premium payment holiday due to financial hardship', 'Medium', 'Under Review', 3),
    ('SR000005', 1, NULL, 'Tax Document Request', 'Need tax documents for previous year', 'Low', 'Completed', NULL);
    PRINT 'Sample service requests inserted';
END
-- ...rest of sample data from 02_sample_data.sql...
-- Update statistics
UPDATE STATISTICS Users;
UPDATE STATISTICS Policies;
UPDATE STATISTICS Premiums;
UPDATE STATISTICS Claims;
UPDATE STATISTICS Riders;
UPDATE STATISTICS Payments;
UPDATE STATISTICS Notifications;
UPDATE STATISTICS AuditLogs;
UPDATE STATISTICS ServiceRequests;

PRINT 'Full database setup completed!';
