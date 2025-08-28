-- Migration: Add CreatedAt column to Notifications table
-- This migration adds the missing CreatedAt column that is expected by the backend API

USE LifeInsuranceDB;
GO

-- Check if CreatedAt column exists, if not add it
IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS 
               WHERE TABLE_NAME = 'Notifications' AND COLUMN_NAME = 'CreatedAt')
BEGIN
    -- Add CreatedAt column with default value
    ALTER TABLE Notifications
    ADD CreatedAt DATETIME NOT NULL DEFAULT GETDATE();
    
    PRINT 'CreatedAt column added to Notifications table successfully.';
END
ELSE
BEGIN
    PRINT 'CreatedAt column already exists in Notifications table.';
END
GO

-- Update existing records to have a CreatedAt value (if any exist without it)
-- This is a safety measure in case there are existing records
UPDATE Notifications 
SET CreatedAt = GETDATE() 
WHERE CreatedAt IS NULL;
GO

PRINT 'Notifications table migration completed.';
