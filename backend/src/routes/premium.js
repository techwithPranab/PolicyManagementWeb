const express = require('express');
const { body, validationResult } = require('express-validator');
const { getPool, sql } = require('../config/database');
const { authenticateToken, checkPolicyAccess, auditLog } = require('../middleware/auth');

const router = express.Router();

// Apply authentication to all premium routes
router.use(authenticateToken);

/**
 * @swagger
 * components:
 *   schemas:
 *     Premium:
 *       type: object
 *       properties:
 *         premiumId:
 *           type: integer
 *         policyId:
 *           type: integer
 *         dueDate:
 *           type: string
 *           format: date
 *         amount:
 *           type: number
 *         paidDate:
 *           type: string
 *           format: date
 *         paymentStatus:
 *           type: string
 *         lateFee:
 *           type: number
 */

/**
 * @swagger
 * /premium/pay:
 *   post:
 *     summary: Pay premium for a policy
 *     tags: [Premiums]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - policyId
 *               - premiumId
 *               - paymentMethod
 *             properties:
 *               policyId:
 *                 type: integer
 *               premiumId:
 *                 type: integer
 *               paymentMethod:
 *                 type: string
 *                 enum: [Credit Card, Debit Card, Bank Transfer]
 *               stripeTokenId:
 *                 type: string
 *     responses:
 *       200:
 *         description: Payment successful
 *       400:
 *         description: Invalid payment data
 *       402:
 *         description: Payment failed
 */
router.post('/pay', [
    body('policyId').isInt(),
    body('premiumId').isInt(),
    body('paymentMethod').isIn(['Credit Card', 'Debit Card', 'Bank Transfer'])
], auditLog('PAY_PREMIUM'), async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: 'Invalid payment data',
                errors: errors.array()
            });
        }

        const { policyId, premiumId, paymentMethod, stripeTokenId } = req.body;
        const userId = req.user.userId;
        const pool = getPool();

        // Verify policy ownership and get premium details
        const premiumResult = await pool.request()
            .input('premiumId', sql.Int, premiumId)
            .input('policyId', sql.Int, policyId)
            .input('userId', sql.Int, userId)
            .query(`
                SELECT 
                    pr.PremiumID, pr.PolicyID, pr.Amount, pr.LateFee, pr.PaymentStatus,
                    p.UserID, p.PolicyNumber, p.PremiumAmount
                FROM Premiums pr
                INNER JOIN Policies p ON pr.PolicyID = p.PolicyID
                WHERE pr.PremiumID = @premiumId 
                AND pr.PolicyID = @policyId 
                AND (p.UserID = @userId OR p.AgentID = @userId)
                AND pr.PaymentStatus IN ('Due', 'Overdue')
            `);

        if (premiumResult.recordset.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Premium not found or already paid'
            });
        }

        const premium = premiumResult.recordset[0];
        const totalAmount = premium.Amount + premium.LateFee;

        // Simulate payment processing (integrate with actual payment gateway)
        let paymentResponse;
        try {
            paymentResponse = await processPayment({
                amount: totalAmount,
                paymentMethod,
                stripeTokenId,
                description: `Premium payment for Policy ${premium.PolicyNumber}`
            });
        } catch (paymentError) {
            return res.status(402).json({
                success: false,
                message: 'Payment processing failed',
                error: paymentError.message
            });
        }

        // Record payment in database
        const transaction = pool.transaction();
        
        try {
            await transaction.begin();

            // Insert payment record
            const paymentResult = await transaction.request()
                .input('policyId', sql.Int, policyId)
                .input('premiumId', sql.Int, premiumId)
                .input('paymentType', sql.NVarChar(20), 'Premium')
                .input('amount', sql.Decimal(10, 2), totalAmount)
                .input('paymentMethod', sql.NVarChar(20), paymentMethod)
                .input('transactionId', sql.NVarChar(100), paymentResponse.transactionId)
                .input('paymentStatus', sql.NVarChar(20), 'Completed')
                .input('gatewayResponse', sql.NVarChar(500), JSON.stringify(paymentResponse))
                .query(`
                    INSERT INTO Payments (PolicyID, PremiumID, PaymentType, Amount, PaymentMethod, 
                                        TransactionID, PaymentStatus, GatewayResponse)
                    OUTPUT INSERTED.*
                    VALUES (@policyId, @premiumId, @paymentType, @amount, @paymentMethod,
                            @transactionId, @paymentStatus, @gatewayResponse)
                `);

            // Update premium status
            await transaction.request()
                .input('premiumId', sql.Int, premiumId)
                .query(`
                    UPDATE Premiums 
                    SET PaymentStatus = 'Paid', PaidDate = GETDATE()
                    WHERE PremiumID = @premiumId
                `);

            // Update policy next premium due date
            await transaction.request()
                .input('policyId', sql.Int, policyId)
                .query(`
                    UPDATE Policies 
                    SET NextPremiumDue = (
                        SELECT MIN(DueDate) 
                        FROM Premiums 
                        WHERE PolicyID = @policyId AND PaymentStatus = 'Due'
                    )
                    WHERE PolicyID = @policyId
                `);

            await transaction.commit();

            res.json({
                success: true,
                message: 'Premium paid successfully',
                data: {
                    payment: paymentResult.recordset[0],
                    transactionId: paymentResponse.transactionId
                }
            });

        } catch (error) {
            await transaction.rollback();
            throw error;
        }

    } catch (error) {
        console.error('Premium payment error:', error);
        res.status(500).json({
            success: false,
            message: 'Premium payment failed'
        });
    }
});

/**
 * @swagger
 * /premium/history/{policyId}:
 *   get:
 *     summary: Get premium payment history for a policy
 *     tags: [Premiums]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: policyId
 *         required: true
 *         schema:
 *           type: integer
 *         description: Policy ID
 *     responses:
 *       200:
 *         description: Premium payment history
 */
router.get('/history/:policyId', async (req, res) => {
    try {
        const policyId = req.params.policyId;
        const userId = req.user.userId;
        const userRole = req.user.role;
        const pool = getPool();

        // Verify policy access
        const accessQuery = userRole === 'Admin' 
            ? 'SELECT PolicyID FROM Policies WHERE PolicyID = @policyId'
            : 'SELECT PolicyID FROM Policies WHERE PolicyID = @policyId AND (UserID = @userId OR AgentID = @userId)';

        const accessResult = await pool.request()
            .input('policyId', sql.Int, policyId)
            .input('userId', sql.Int, userId)
            .query(accessQuery);

        if (accessResult.recordset.length === 0) {
            return res.status(403).json({
                success: false,
                message: 'Access denied to this policy'
            });
        }

        // Get premium history with payment details
        const result = await pool.request()
            .input('policyId', sql.Int, policyId)
            .query(`
                SELECT 
                    pr.PremiumID as premiumId,
                    pr.DueDate as dueDate,
                    pr.Amount as amount,
                    pr.PaidDate as paidDate,
                    pr.PaymentStatus as paymentStatus,
                    pr.LateFee as lateFee,
                    py.PaymentMethod as paymentMethod,
                    py.TransactionID as transactionId,
                    py.PaymentDate as paymentDate
                FROM Premiums pr
                LEFT JOIN Payments py ON pr.PremiumID = py.PremiumID AND py.PaymentType = 'Premium'
                WHERE pr.PolicyID = @policyId
                ORDER BY pr.DueDate DESC
            `);

        res.json({
            success: true,
            message: 'Premium history retrieved successfully',
            data: result.recordset
        });

    } catch (error) {
        console.error('Get premium history error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to retrieve premium history'
        });
    }
});

/**
 * @swagger
 * /premium/upcoming:
 *   get:
 *     summary: Get upcoming premium payments for the user
 *     tags: [Premiums]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of upcoming premiums
 */
router.get('/upcoming', async (req, res) => {
    try {
        const userId = req.user.userId;
        const userRole = req.user.role;
        const pool = getPool();

        let query = `
            SELECT 
                pr.PremiumID as premiumId,
                pr.PolicyID as policyId,
                p.PolicyNumber as policyNumber,
                p.PolicyType as policyType,
                pr.DueDate as dueDate,
                pr.Amount as amount,
                pr.LateFee as lateFee,
                pr.PaymentStatus as paymentStatus,
                DATEDIFF(day, GETDATE(), pr.DueDate) as daysUntilDue
            FROM Premiums pr
            INNER JOIN Policies p ON pr.PolicyID = p.PolicyID
            WHERE pr.PaymentStatus IN ('Due', 'Overdue')
            AND p.PolicyStatus = 'Active'
        `;

        const request = pool.request();

        if (userRole === 'User') {
            query += ' AND p.UserID = @userId';
            request.input('userId', sql.Int, userId);
        } else if (userRole === 'Agent') {
            query += ' AND (p.UserID = @userId OR p.AgentID = @userId)';
            request.input('userId', sql.Int, userId);
        }
        // Admin can see all upcoming premiums

        query += ' ORDER BY pr.DueDate ASC';

        const result = await request.query(query);

        res.json({
            success: true,
            message: 'Upcoming premiums retrieved successfully',
            data: result.recordset
        });

    } catch (error) {
        console.error('Get upcoming premiums error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to retrieve upcoming premiums'
        });
    }
});

/**
 * @swagger
 * /premium/payment:
 *   post:
 *     summary: Process premium payment
 *     tags: [Premium]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - policyId
 *               - amount
 *               - paymentMethod
 *             properties:
 *               policyId:
 *                 type: integer
 *               amount:
 *                 type: number
 *               paymentMethod:
 *                 type: string
 *               cardDetails:
 *                 type: object
 *                 properties:
 *                   cardNumber:
 *                     type: string
 *                   expiryDate:
 *                     type: string
 *                   cvv:
 *                     type: string
 *                   cardholderName:
 *                     type: string
 *     responses:
 *       200:
 *         description: Payment processed successfully
 *       400:
 *         description: Invalid payment data
 *       404:
 *         description: Policy not found
 */
router.post('/payment', [
    body('policyId').isInt(),
    body('amount').isFloat({ min: 0 }),
    body('paymentMethod').notEmpty()
], auditLog('PREMIUM_PAYMENT'), async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: 'Invalid payment data',
                errors: errors.array()
            });
        }

        const { policyId, amount, paymentMethod, cardDetails } = req.body;
        const userId = req.user.userId;
        const pool = getPool();

        // Verify policy ownership
        const policyResult = await pool.request()
            .input('policyId', sql.Int, policyId)
            .input('userId', sql.Int, userId)
            .query(`
                SELECT PolicyID, PremiumAmount, NextPremiumDue, PolicyStatus
                FROM Policies 
                WHERE PolicyID = @policyId AND UserID = @userId AND PolicyStatus = 'Active'
            `);

        if (policyResult.recordset.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Policy not found or inactive'
            });
        }

        // Find the premium record to update
        const premiumResult = await pool.request()
            .input('policyId', sql.Int, policyId)
            .query(`
                SELECT TOP 1 PremiumID, Amount, DueDate
                FROM Premiums 
                WHERE PolicyID = @policyId AND PaymentStatus = 'Due'
                ORDER BY DueDate ASC
            `);

        let premiumId = null;
        if (premiumResult.recordset.length > 0) {
            premiumId = premiumResult.recordset[0].PremiumID;
        }

        // Generate transaction ID
        const transactionId = `TXN${Date.now()}${Math.random().toString(36).substr(2, 5).toUpperCase()}`;

        // Simulate payment processing (in real app, integrate with payment gateway)
        const paymentStatus = 'Completed';
        const gatewayResponse = 'Payment successful';

        // Insert payment record
        const paymentResult = await pool.request()
            .input('policyId', sql.Int, policyId)
            .input('premiumId', sql.Int, premiumId)
            .input('amount', sql.Decimal(10, 2), amount)
            .input('paymentMethod', sql.NVarChar(50), paymentMethod)
            .input('transactionId', sql.NVarChar(100), transactionId)
            .input('paymentStatus', sql.NVarChar(20), paymentStatus)
            .input('gatewayResponse', sql.NVarChar(255), gatewayResponse)
            .query(`
                INSERT INTO Payments (PolicyID, PremiumID, PaymentType, Amount, PaymentMethod, 
                                    PaymentDate, TransactionID, PaymentStatus, GatewayResponse)
                OUTPUT INSERTED.*
                VALUES (@policyId, @premiumId, 'Premium', @amount, @paymentMethod,
                        GETDATE(), @transactionId, @paymentStatus, @gatewayResponse)
            `);

        // Update premium status if premium record exists
        if (premiumId) {
            await pool.request()
                .input('premiumId', sql.Int, premiumId)
                .query(`
                    UPDATE Premiums 
                    SET PaymentStatus = 'Paid', PaidDate = GETDATE()
                    WHERE PremiumID = @premiumId
                `);
        }

        // Update next premium due date
        const nextDueDate = new Date();
        const policy = policyResult.recordset[0];
        if (paymentMethod === 'Monthly') {
            nextDueDate.setMonth(nextDueDate.getMonth() + 1);
        } else if (paymentMethod === 'Quarterly') {
            nextDueDate.setMonth(nextDueDate.getMonth() + 3);
        } else if (paymentMethod === 'Annually') {
            nextDueDate.setFullYear(nextDueDate.getFullYear() + 1);
        }

        await pool.request()
            .input('policyId', sql.Int, policyId)
            .input('nextDueDate', sql.Date, nextDueDate)
            .query(`
                UPDATE Policies 
                SET NextPremiumDue = @nextDueDate
                WHERE PolicyID = @policyId
            `);

        res.json({
            success: true,
            message: 'Payment processed successfully',
            data: {
                payment: paymentResult.recordset[0],
                transactionId
            }
        });

    } catch (error) {
        console.error('Premium payment error:', error);
        res.status(500).json({
            success: false,
            message: 'Payment processing failed'
        });
    }
});

// Mock payment processing function (replace with actual payment gateway integration)
async function processPayment({ amount, paymentMethod, stripeTokenId, description }) {
    // Simulate payment processing delay
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Mock payment gateway response
    if (paymentMethod === 'Credit Card' && !stripeTokenId) {
        throw new Error('Stripe token required for credit card payments');
    }

    // Simulate payment success/failure (90% success rate)
    if (Math.random() < 0.9) {
        return {
            success: true,
            transactionId: `TXN${Date.now()}${Math.floor(Math.random() * 1000)}`,
            amount: amount,
            status: 'completed',
            message: 'Payment processed successfully'
        };
    } else {
        throw new Error('Payment declined by gateway');
    }
}

module.exports = router;
