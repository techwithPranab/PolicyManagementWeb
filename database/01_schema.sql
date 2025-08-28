-- Life Insurance Policy Management Database Schema
-- SQL Server 2019+

-- Drop existing tables if they exist (in reverse dependency order)
DROP TABLE IF EXISTS AuditLogs;
DROP TABLE IF EXISTS Notifications;
DROP TABLE IF EXISTS Payments;
DROP TABLE IF EXISTS Claims;
DROP TABLE IF EXISTS Riders;
DROP TABLE IF EXISTS Premiums;
DROP TABLE IF EXISTS Policies;
DROP TABLE IF EXISTS Users;

-- Create Users Table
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

-- Create Policies Table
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

-- Create Premiums Table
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

-- Create Claims Table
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

-- Create Riders Table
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

-- Create Payments Table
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

-- Create Notifications Table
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
    FOREIGN KEY (UserID) REFERENCES Users(UserID),
    FOREIGN KEY (PolicyID) REFERENCES Policies(PolicyID)
);

-- Create AuditLogs Table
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

-- Create Indexes for Performance
CREATE INDEX IX_Policies_UserID ON Policies(UserID);
CREATE INDEX IX_Policies_PolicyNumber ON Policies(PolicyNumber);
CREATE INDEX IX_Policies_PolicyStatus ON Policies(PolicyStatus);
CREATE INDEX IX_Policies_NextPremiumDue ON Policies(NextPremiumDue);

CREATE INDEX IX_Premiums_PolicyID ON Premiums(PolicyID);
CREATE INDEX IX_Premiums_DueDate ON Premiums(DueDate);
CREATE INDEX IX_Premiums_PaymentStatus ON Premiums(PaymentStatus);

CREATE INDEX IX_Claims_PolicyID ON Claims(PolicyID);
CREATE INDEX IX_Claims_ClaimNumber ON Claims(ClaimNumber);
CREATE INDEX IX_Claims_ClaimStatus ON Claims(ClaimStatus);

CREATE INDEX IX_Payments_PolicyID ON Payments(PolicyID);
CREATE INDEX IX_Payments_PaymentDate ON Payments(PaymentDate);

CREATE INDEX IX_Notifications_UserID ON Notifications(UserID);
CREATE INDEX IX_Notifications_IsRead ON Notifications(IsRead);

CREATE INDEX IX_AuditLogs_TableName_RecordID ON AuditLogs(TableName, RecordID);
CREATE INDEX IX_AuditLogs_ChangedBy ON AuditLogs(ChangedBy);
CREATE INDEX IX_AuditLogs_ChangeDate ON AuditLogs(ChangeDate);

-- Create Views for Common Queries
CREATE VIEW vw_ActivePolicies AS
SELECT 
    p.PolicyID,
    p.PolicyNumber,
    p.PolicyType,
    p.PremiumAmount,
    p.CoverageAmount,
    p.NextPremiumDue,
    u.FirstName + ' ' + u.LastName AS PolicyholderName,
    u.Email,
    u.Phone,
    DATEDIFF(day, GETDATE(), p.NextPremiumDue) AS DaysUntilDue
FROM Policies p
INNER JOIN Users u ON p.UserID = u.UserID
WHERE p.PolicyStatus = 'Active' AND u.IsActive = 1;

CREATE VIEW vw_PolicySummary AS
SELECT 
    u.UserID,
    u.FirstName + ' ' + u.LastName AS PolicyholderName,
    COUNT(p.PolicyID) AS TotalPolicies,
    SUM(p.CoverageAmount) AS TotalCoverage,
    SUM(p.PremiumAmount) AS TotalMonthlyPremium,
    MIN(p.NextPremiumDue) AS NextDueDate
FROM Users u
INNER JOIN Policies p ON u.UserID = p.UserID
WHERE p.PolicyStatus = 'Active' AND u.IsActive = 1
GROUP BY u.UserID, u.FirstName, u.LastName;

PRINT 'Database schema created successfully!';
