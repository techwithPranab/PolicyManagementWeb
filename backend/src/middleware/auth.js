const jwt = require('jsonwebtoken');
const { getPool, sql } = require('../config/database');

// Verify JWT token
const authenticateToken = async (req, res, next) => {
    try {
        const authHeader = req.headers['authorization'];
        const token = authHeader && authHeader.split(' ')[1];

        if (!token) {
            return res.status(401).json({ 
                success: false, 
                message: 'Access token required' 
            });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        // Verify user still exists and is active
        const pool = getPool();
        const result = await pool.request()
            .input('userId', sql.Int, decoded.userId)
            .query('SELECT UserID, Email, Role, IsActive FROM Users WHERE UserID = @userId AND IsActive = 1');

        if (result.recordset.length === 0) {
            return res.status(401).json({ 
                success: false, 
                message: 'Invalid token or user not found' 
            });
        }

        req.user = {
            userId: result.recordset[0].UserID,
            email: result.recordset[0].Email,
            role: result.recordset[0].Role
        };

        next();
    } catch (error) {
        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({ 
                success: false, 
                message: 'Invalid token' 
            });
        }
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({ 
                success: false, 
                message: 'Token expired' 
            });
        }
        
        console.error('Authentication error:', error);
        return res.status(500).json({ 
            success: false, 
            message: 'Authentication failed' 
        });
    }
};

// Check if user has required role
const requireRole = (roles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ 
                success: false, 
                message: 'Authentication required' 
            });
        }

        const allowedRoles = Array.isArray(roles) ? roles : [roles];
        
        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({ 
                success: false, 
                message: 'Insufficient permissions' 
            });
        }

        next();
    };
};

// Check if user can access specific policy
const checkPolicyAccess = async (req, res, next) => {
    try {
        const policyId = req.params.id || req.body.policyId;
        const userId = req.user.userId;
        const userRole = req.user.role;

        if (!policyId) {
            return res.status(400).json({ 
                success: false, 
                message: 'Policy ID required' 
            });
        }

        const pool = getPool();
        
        // Admin can access all policies
        if (userRole === 'Admin') {
            return next();
        }

        // Check if user owns the policy or is the assigned agent
        const result = await pool.request()
            .input('policyId', sql.Int, policyId)
            .input('userId', sql.Int, userId)
            .query(`
                SELECT PolicyID 
                FROM Policies 
                WHERE PolicyID = @policyId 
                AND (UserID = @userId OR AgentID = @userId)
            `);

        if (result.recordset.length === 0) {
            return res.status(403).json({ 
                success: false, 
                message: 'Access denied to this policy' 
            });
        }

        next();
    } catch (error) {
        console.error('Policy access check error:', error);
        return res.status(500).json({ 
            success: false, 
            message: 'Authorization check failed' 
        });
    }
};

// Log user actions for audit trail
const auditLog = (action) => {
    return async (req, res, next) => {
        const originalSend = res.send;
        
        res.send = function(data) {
            // Log successful actions
            if (res.statusCode < 400) {
                logAuditTrail(req, action, data);
            }
            originalSend.call(this, data);
        };
        
        next();
    };
};

const logAuditTrail = async (req, action, responseData) => {
    try {
        const pool = getPool();
        const userId = req.user ? req.user.userId : null;
        const ipAddress = req.ip || req.connection.remoteAddress;
        const userAgent = req.get('User-Agent');
        
        // Extract relevant record ID from request/response
        let recordId = null;
        let tableName = 'Unknown';
        
        if (req.params.id) {
            recordId = req.params.id;
        } else if (responseData && typeof responseData === 'string') {
            try {
                const parsed = JSON.parse(responseData);
                if (parsed.data && parsed.data.id) {
                    recordId = parsed.data.id;
                }
            } catch (e) {
                // Ignore parsing errors
            }
        }

        // Determine table name from action/route
        if (req.route && req.route.path) {
            const path = req.route.path.toLowerCase();
            if (path.includes('policy')) tableName = 'Policies';
            else if (path.includes('claim')) tableName = 'Claims';
            else if (path.includes('payment')) tableName = 'Payments';
            else if (path.includes('user')) tableName = 'Users';
        }

        await pool.request()
            .input('tableName', sql.NVarChar(50), tableName)
            .input('recordId', sql.Int, recordId || 0)
            .input('action', sql.NVarChar(20), action)
            .input('newValues', sql.NVarChar(sql.MAX), JSON.stringify({
                method: req.method,
                url: req.originalUrl,
                body: req.body
            }))
            .input('changedBy', sql.Int, userId)
            .input('ipAddress', sql.NVarChar(45), ipAddress)
            .input('userAgent', sql.NVarChar(500), userAgent)
            .query(`
                INSERT INTO AuditLogs (TableName, RecordID, Action, NewValues, ChangedBy, IPAddress, UserAgent)
                VALUES (@tableName, @recordId, @action, @newValues, @changedBy, @ipAddress, @userAgent)
            `);
    } catch (error) {
        console.error('Audit logging error:', error);
        // Don't fail the request if audit logging fails
    }
};

module.exports = {
    authenticateToken,
    requireRole,
    checkPolicyAccess,
    auditLog
};
