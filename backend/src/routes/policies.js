const express = require('express');
const { body, validationResult } = require('express-validator');
const { getPool, sql } = require('../config/database');
const { authenticateToken, checkPolicyAccess, requireRole, auditLog } = require('../middleware/auth');

const router = express.Router();

/**
 * @swagger
 * components:
 *   schemas:
 *     Policy:
 *       type: object
 *       properties:
 *         policyId:
 *           type: integer
 *         policyNumber:
 *           type: string
 *         policyType:
 *           type: string
 *         premiumAmount:
 *           type: number
 *         coverageAmount:
 *           type: number
 *         premiumFrequency:
 *           type: string
 *         policyStatus:
 *           type: string
 *         startDate:
 *           type: string
 *           format: date
 *         maturityDate:
 *           type: string
 *           format: date
 *         nextPremiumDue:
 *           type: string
 *           format: date
 *         beneficiaryName:
 *           type: string
 *         beneficiaryRelation:
 *           type: string
 *         beneficiaryContact:
 *           type: string
 */

// Apply authentication to all policy routes
router.use(authenticateToken);

/**
 * @swagger
 * /policies:
 *   get:
 *     summary: Get all policies for the authenticated user
 *     tags: [Policies]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *         description: Filter by policy status
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *         description: Filter by policy type
 *     responses:
 *       200:
 *         description: List of policies
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Policy'
 */
router.get('/', async (req, res) => {
    try {
        const { status, type } = req.query;
        const userId = req.user.userId;
        const userRole = req.user.role;
        
        const pool = getPool();
        let query = `
            SELECT 
                p.PolicyID as policyId,
                p.PolicyNumber as policyNumber,
                p.PolicyType as policyType,
                p.PremiumAmount as premiumAmount,
                p.CoverageAmount as coverageAmount,
                p.PremiumFrequency as premiumFrequency,
                p.PolicyStatus as policyStatus,
                p.StartDate as startDate,
                p.MaturityDate as maturityDate,
                p.NextPremiumDue as nextPremiumDue,
                p.BeneficiaryName as beneficiaryName,
                p.BeneficiaryRelation as beneficiaryRelation,
                p.BeneficiaryContact as beneficiaryContact,
                u.FirstName + ' ' + u.LastName as policyholderName,
                DATEDIFF(day, GETDATE(), p.NextPremiumDue) as daysUntilDue
            FROM Policies p
            INNER JOIN Users u ON p.UserID = u.UserID
            WHERE 1=1
        `;

        const request = pool.request();

        // Filter based on user role
        if (userRole === 'User') {
            query += ' AND p.UserID = @userId';
            request.input('userId', sql.Int, userId);
        } else if (userRole === 'Agent') {
            query += ' AND (p.UserID = @userId OR p.AgentID = @userId)';
            request.input('userId', sql.Int, userId);
        }
        // Admin can see all policies

        // Apply filters
        if (status) {
            query += ' AND p.PolicyStatus = @status';
            request.input('status', sql.NVarChar(20), status);
        }

        if (type) {
            query += ' AND p.PolicyType = @type';
            request.input('type', sql.NVarChar(50), type);
        }

        query += ' ORDER BY p.CreatedAt DESC';

        const result = await request.query(query);

        res.json({
            success: true,
            message: 'Policies retrieved successfully',
            data: result.recordset
        });

    } catch (error) {
        console.error('Get policies error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to retrieve policies'
        });
    }
});

/**
 * @swagger
 * /policies/{id}:
 *   get:
 *     summary: Get policy details by ID
 *     tags: [Policies]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Policy ID
 *     responses:
 *       200:
 *         description: Policy details
 *       403:
 *         description: Access denied
 *       404:
 *         description: Policy not found
 */
router.get('/:id', checkPolicyAccess, async (req, res) => {
    try {
        const policyId = req.params.id;
        const pool = getPool();

        // Get policy details with related information
        const policyResult = await pool.request()
            .input('policyId', sql.Int, policyId)
            .query(`
                SELECT 
                    p.*,
                    u.FirstName + ' ' + u.LastName as policyholderName,
                    u.Email as policyholderEmail,
                    u.Phone as policyholderPhone,
                    agent.FirstName + ' ' + agent.LastName as agentName,
                    agent.Email as agentEmail
                FROM Policies p
                INNER JOIN Users u ON p.UserID = u.UserID
                LEFT JOIN Users agent ON p.AgentID = agent.UserID
                WHERE p.PolicyID = @policyId
            `);

        if (policyResult.recordset.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Policy not found'
            });
        }

        // Get riders
        const ridersResult = await pool.request()
            .input('policyId', sql.Int, policyId)
            .query(`
                SELECT * FROM Riders 
                WHERE PolicyID = @policyId AND Status = 'Active'
                ORDER BY StartDate DESC
            `);

        // Get recent premiums
        const premiumsResult = await pool.request()
            .input('policyId', sql.Int, policyId)
            .query(`
                SELECT TOP 12 * FROM Premiums 
                WHERE PolicyID = @policyId 
                ORDER BY DueDate DESC
            `);

        // Get recent payments
        const paymentsResult = await pool.request()
            .input('policyId', sql.Int, policyId)
            .query(`
                SELECT TOP 10 * FROM Payments 
                WHERE PolicyID = @policyId 
                ORDER BY PaymentDate DESC
            `);

        const policy = policyResult.recordset[0];
        
        res.json({
            success: true,
            message: 'Policy details retrieved successfully',
            data: {
                policy,
                riders: ridersResult.recordset,
                premiums: premiumsResult.recordset,
                payments: paymentsResult.recordset
            }
        });

    } catch (error) {
        console.error('Get policy details error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to retrieve policy details'
        });
    }
});

/**
 * @swagger
 * /policies:
 *   post:
 *     summary: Create a new policy (Admin/Agent only)
 *     tags: [Policies]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - userId
 *               - policyType
 *               - premiumAmount
 *               - coverageAmount
 *               - startDate
 *             properties:
 *               userId:
 *                 type: integer
 *               policyType:
 *                 type: string
 *               premiumAmount:
 *                 type: number
 *               coverageAmount:
 *                 type: number
 *               premiumFrequency:
 *                 type: string
 *               startDate:
 *                 type: string
 *                 format: date
 *               beneficiaryName:
 *                 type: string
 *               beneficiaryRelation:
 *                 type: string
 *               beneficiaryContact:
 *                 type: string
 *     responses:
 *       201:
 *         description: Policy created successfully
 *       403:
 *         description: Insufficient permissions
 */
router.post('/', requireRole(['Admin', 'Agent']), [
    body('userId').isInt(),
    body('policyType').notEmpty(),
    body('premiumAmount').isFloat({ min: 0 }),
    body('coverageAmount').isFloat({ min: 0 }),
    body('startDate').isDate()
], auditLog('CREATE_POLICY'), async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: 'Invalid input data',
                errors: errors.array()
            });
        }

        const {
            userId, policyType, premiumAmount, coverageAmount,
            premiumFrequency = 'Monthly', startDate, beneficiaryName,
            beneficiaryRelation, beneficiaryContact
        } = req.body;

        const pool = getPool();

        // Generate policy number
        const policyNumberResult = await pool.request()
            .query('SELECT COUNT(*) as count FROM Policies');
        
        const policyNumber = `POL${String(policyNumberResult.recordset[0].count + 1).padStart(6, '0')}`;

        // Calculate maturity date (assuming 20 years for term, 50 years for permanent)
        const startDateObj = new Date(startDate);
        const maturityDate = new Date(startDateObj);
        const yearsToAdd = policyType.toLowerCase().includes('term') ? 20 : 50;
        maturityDate.setFullYear(startDateObj.getFullYear() + yearsToAdd);

        // Calculate next premium due date
        const nextPremiumDue = new Date(startDateObj);
        if (premiumFrequency === 'Monthly') {
            nextPremiumDue.setMonth(nextPremiumDue.getMonth() + 1);
        } else if (premiumFrequency === 'Quarterly') {
            nextPremiumDue.setMonth(nextPremiumDue.getMonth() + 3);
        } else if (premiumFrequency === 'Annually') {
            nextPremiumDue.setFullYear(nextPremiumDue.getFullYear() + 1);
        }

        // Insert new policy
        const result = await pool.request()
            .input('policyNumber', sql.NVarChar(50), policyNumber)
            .input('userId', sql.Int, userId)
            .input('policyType', sql.NVarChar(50), policyType)
            .input('premiumAmount', sql.Decimal(10, 2), premiumAmount)
            .input('coverageAmount', sql.Decimal(12, 2), coverageAmount)
            .input('premiumFrequency', sql.NVarChar(20), premiumFrequency)
            .input('startDate', sql.Date, startDate)
            .input('maturityDate', sql.Date, maturityDate)
            .input('nextPremiumDue', sql.Date, nextPremiumDue)
            .input('beneficiaryName', sql.NVarChar(100), beneficiaryName || null)
            .input('beneficiaryRelation', sql.NVarChar(50), beneficiaryRelation || null)
            .input('beneficiaryContact', sql.NVarChar(100), beneficiaryContact || null)
            .input('agentId', sql.Int, req.user.role === 'Agent' ? req.user.userId : null)
            .query(`
                INSERT INTO Policies (PolicyNumber, UserID, PolicyType, PremiumAmount, CoverageAmount, 
                                    PremiumFrequency, StartDate, MaturityDate, NextPremiumDue, 
                                    BeneficiaryName, BeneficiaryRelation, BeneficiaryContact, AgentID)
                OUTPUT INSERTED.*
                VALUES (@policyNumber, @userId, @policyType, @premiumAmount, @coverageAmount,
                        @premiumFrequency, @startDate, @maturityDate, @nextPremiumDue,
                        @beneficiaryName, @beneficiaryRelation, @beneficiaryContact, @agentId)
            `);

        res.status(201).json({
            success: true,
            message: 'Policy created successfully',
            data: result.recordset[0]
        });

    } catch (error) {
        console.error('Create policy error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create policy'
        });
    }
});

/**
 * @swagger
 * /policies/{id}/premiums:
 *   get:
 *     summary: Get premium history for a specific policy
 *     tags: [Policies]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Policy ID
 *     responses:
 *       200:
 *         description: Premium history retrieved successfully
 *       403:
 *         description: Access denied
 *       404:
 *         description: Policy not found
 */
router.get('/:id/premiums', checkPolicyAccess, async (req, res) => {
    try {
        const policyId = req.params.id;
        const pool = getPool();

        const result = await pool.request()
            .input('policyId', sql.Int, policyId)
            .query(`
                SELECT 
                    p.PremiumID as id,
                    p.DueDate as dueDate,
                    p.Amount as amount,
                    p.PaidDate as paidDate,
                    p.PaymentStatus as paymentStatus,
                    p.LateFee as lateFee,
                    p.CreatedAt as createdAt
                FROM Premiums p
                WHERE p.PolicyID = @policyId
                ORDER BY p.DueDate DESC
            `);

        res.json({
            success: true,
            message: 'Premium history retrieved successfully',
            data: result.recordset
        });

    } catch (error) {
        console.error('Get policy premiums error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to retrieve premium history'
        });
    }
});

/**
 * @swagger
 * /policies/{id}/riders:
 *   get:
 *     summary: Get riders for a specific policy
 *     tags: [Policies]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Policy ID
 *     responses:
 *       200:
 *         description: Riders retrieved successfully
 *       403:
 *         description: Access denied
 *       404:
 *         description: Policy not found
 */
router.get('/:id/riders', checkPolicyAccess, async (req, res) => {
    try {
        const policyId = req.params.id;
        const pool = getPool();

        const result = await pool.request()
            .input('policyId', sql.Int, policyId)
            .query(`
                SELECT 
                    r.RiderID as id,
                    r.RiderType as riderType,
                    r.RiderAmount as riderAmount,
                    r.RiderPremium as riderPremium,
                    r.StartDate as startDate,
                    r.Status as status,
                    r.CreatedAt as createdAt
                FROM Riders r
                WHERE r.PolicyID = @policyId
                ORDER BY r.StartDate DESC
            `);

        res.json({
            success: true,
            message: 'Riders retrieved successfully',
            data: result.recordset
        });

    } catch (error) {
        console.error('Get policy riders error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to retrieve riders'
        });
    }
});

module.exports = router;
