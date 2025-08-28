-- Add ServiceRequests table if it doesn't exist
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
        
        -- Constraints
        CONSTRAINT CK_ServiceRequests_Priority CHECK (Priority IN ('Low', 'Medium', 'High')),
        CONSTRAINT CK_ServiceRequests_Status CHECK (Status IN ('Pending', 'In Progress', 'Completed', 'Cancelled'))
    );

    -- Create indexes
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

-- Insert sample service requests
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

-- Update statistics
UPDATE STATISTICS ServiceRequests;
