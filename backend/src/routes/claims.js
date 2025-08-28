const express = require('express');
const { body, validationResult } = require('express-validator');
const { getPool, sql } = require('../config/database');
const { authenticateToken, requireRole, auditLog } = require('../middleware/auth');

const router = express.Router();

// Apply authentication to all claims routes
router.use(authenticateToken);

/**
 * @swagger
 * components:
 *   schemas:
 *     Claim:
 *       type: object
 *       properties:
 *         claimId:
 *           type: integer
 *         claimNumber:
 *           type: string
 *         policyId:
 *           type: integer
 *         claimType:
 *           type: string
 *         claimAmount:
 *           type: number
 *         claimDate:
 *           type: string
 *           format: date
 *         claimStatus:
 *           type: string
 *         claimReason:
 *           type: string
 *         documentsRequired:
 *           type: string
 *         documentsSubmitted:
 *           type: string
 *         reviewerComments:
 *           type: string
 */

/**
 * @swagger
 * /claims:
 *   get:
 *     summary: Get all claims for the authenticated user
 *     tags: [Claims]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *         description: Filter by claim status
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *         description: Filter by claim type
 *     responses:
 *       200:
 *         description: List of claims
 */
router.get('/', async (req, res) => {
    try {
        const { status, type } = req.query;
        const userId = req.user.userId;
        const userRole = req.user.role;
        
        const pool = getPool();
        let query = `
            SELECT 
                c.ClaimID as id,
                c.ClaimNumber as claimNumber,
                c.PolicyID as policyId,
                c.ClaimType as claimType,
                c.ClaimAmount as claimAmount,
                c.ClaimDate as claimDate,
                c.ClaimStatus as claimStatus,
                c.ClaimReason as claimReason,
                c.DocumentsRequired as documentsRequired,
                c.DocumentsSubmitted as documentsSubmitted,
                c.ReviewerComments as reviewerComments,
                p.PolicyNumber as policyNumber,
                p.PolicyType as policyType
            FROM Claims c
            INNER JOIN Policies p ON c.PolicyID = p.PolicyID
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
        // Admin can see all claims

        // Apply filters
        if (status) {
            query += ' AND c.ClaimStatus = @status';
            request.input('status', sql.NVarChar(20), status);
        }

        if (type) {
            query += ' AND c.ClaimType = @type';
            request.input('type', sql.NVarChar(50), type);
        }

        query += ' ORDER BY c.ClaimDate DESC';

        const result = await request.query(query);

        res.json({
            success: true,
            message: 'Claims retrieved successfully',
            data: result.recordset
        });

    } catch (error) {
        console.error('Get claims error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to retrieve claims'
        });
    }
});

/**
 * @swagger
 * /claims/{id}:
 *   get:
 *     summary: Get claim details by ID
 *     tags: [Claims]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Claim ID
 *     responses:
 *       200:
 *         description: Claim details
 *       403:
 *         description: Access denied
 *       404:
 *         description: Claim not found
 */
router.get('/:id', async (req, res) => {
    try {
        const claimId = req.params.id;
        const userId = req.user.userId;
        const userRole = req.user.role;
        const pool = getPool();

        let query = `
            SELECT 
                c.*,
                p.PolicyNumber,
                p.PolicyType,
                p.CoverageAmount,
                u.FirstName + ' ' + u.LastName as claimantName
            FROM Claims c
            INNER JOIN Policies p ON c.PolicyID = p.PolicyID
            INNER JOIN Users u ON p.UserID = u.UserID
            WHERE c.ClaimID = @claimId
        `;

        const request = pool.request().input('claimId', sql.Int, claimId);

        // Filter based on user role
        if (userRole === 'User') {
            query += ' AND p.UserID = @userId';
            request.input('userId', sql.Int, userId);
        } else if (userRole === 'Agent') {
            query += ' AND (p.UserID = @userId OR p.AgentID = @userId)';
            request.input('userId', sql.Int, userId);
        }

        const result = await request.query(query);

        if (result.recordset.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Claim not found or access denied'
            });
        }

        res.json({
            success: true,
            message: 'Claim details retrieved successfully',
            data: result.recordset[0]
        });

    } catch (error) {
        console.error('Get claim details error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to retrieve claim details'
        });
    }
});

/**
 * @swagger
 * /claims:
 *   post:
 *     summary: Submit a new claim
 *     tags: [Claims]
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
 *               - claimType
 *               - claimAmount
 *               - claimReason
 *             properties:
 *               policyId:
 *                 type: integer
 *               claimType:
 *                 type: string
 *               claimAmount:
 *                 type: number
 *               claimReason:
 *                 type: string
 *               documentsRequired:
 *                 type: string
 *     responses:
 *       201:
 *         description: Claim submitted successfully
 *       400:
 *         description: Invalid claim data
 *       404:
 *         description: Policy not found
 */
router.post('/', [
    body('policyId').isInt(),
    body('claimType').notEmpty(),
    body('claimAmount').isFloat({ min: 0 }),
    body('claimReason').notEmpty()
], auditLog('SUBMIT_CLAIM'), async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: 'Invalid claim data',
                errors: errors.array()
            });
        }

        const { policyId, claimType, claimAmount, claimReason, documentsRequired } = req.body;
        const userId = req.user.userId;
        const pool = getPool();

        // Verify policy ownership and status
        const policyResult = await pool.request()
            .input('policyId', sql.Int, policyId)
            .input('userId', sql.Int, userId)
            .query(`
                SELECT PolicyID, PolicyStatus, CoverageAmount
                FROM Policies 
                WHERE PolicyID = @policyId AND UserID = @userId AND PolicyStatus = 'Active'
            `);

        if (policyResult.recordset.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Policy not found or inactive'
            });
        }

        // Generate claim number
        const claimNumberResult = await pool.request()
            .query('SELECT COUNT(*) as count FROM Claims');
        
        const claimNumber = `CLM${String(claimNumberResult.recordset[0].count + 1).padStart(6, '0')}`;

        // Insert new claim
        const result = await pool.request()
            .input('claimNumber', sql.NVarChar(50), claimNumber)
            .input('policyId', sql.Int, policyId)
            .input('claimType', sql.NVarChar(50), claimType)
            .input('claimAmount', sql.Decimal(12, 2), claimAmount)
            .input('claimReason', sql.NVarChar(500), claimReason)
            .input('documentsRequired', sql.NVarChar(500), documentsRequired || '')
            .query(`
                INSERT INTO Claims (ClaimNumber, PolicyID, ClaimType, ClaimAmount, ClaimDate, 
                                  ClaimStatus, ClaimReason, DocumentsRequired)
                OUTPUT INSERTED.*
                VALUES (@claimNumber, @policyId, @claimType, @claimAmount, GETDATE(),
                        'Submitted', @claimReason, @documentsRequired)
            `);

        res.status(201).json({
            success: true,
            message: 'Claim submitted successfully',
            data: result.recordset[0]
        });

    } catch (error) {
        console.error('Submit claim error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to submit claim'
        });
    }
});

/**
 * @swagger
 * /claims/{id}/documents:
 *   post:
 *     summary: Upload documents for a claim
 *     tags: [Claims]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Claim ID
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               documents:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: binary
 *               note:
 *                 type: string
 *     responses:
 *       200:
 *         description: Documents uploaded successfully
 *       404:
 *         description: Claim not found
 */
router.post('/:id/documents', async (req, res) => {
    try {
        const claimId = req.params.id;
        const { note } = req.body;
        const userId = req.user.userId;
        const pool = getPool();

        // Verify claim access
        const claimResult = await pool.request()
            .input('claimId', sql.Int, claimId)
            .input('userId', sql.Int, userId)
            .query(`
                SELECT c.ClaimID, c.DocumentsSubmitted
                FROM Claims c
                INNER JOIN Policies p ON c.PolicyID = p.PolicyID
                WHERE c.ClaimID = @claimId AND p.UserID = @userId
            `);

        if (claimResult.recordset.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Claim not found or access denied'
            });
        }

        // In a real implementation, you would handle file uploads here
        // For now, we'll just update the documents submitted field
        const currentDocs = claimResult.recordset[0].DocumentsSubmitted || '';
        const newDocs = currentDocs + (currentDocs ? ', ' : '') + (note || 'Additional documents uploaded');

        await pool.request()
            .input('claimId', sql.Int, claimId)
            .input('documentsSubmitted', sql.NVarChar(1000), newDocs)
            .query(`
                UPDATE Claims 
                SET DocumentsSubmitted = @documentsSubmitted
                WHERE ClaimID = @claimId
            `);

        res.json({
            success: true,
            message: 'Documents uploaded successfully'
        });

    } catch (error) {
        console.error('Upload documents error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to upload documents'
        });
    }
});

/**
 * @swagger
 * /claims/{id}:
 *   put:
 *     summary: Update claim status (Admin/Agent only)
 *     tags: [Claims]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Claim ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               claimStatus:
 *                 type: string
 *               reviewerComments:
 *                 type: string
 *     responses:
 *       200:
 *         description: Claim updated successfully
 *       403:
 *         description: Insufficient permissions
 *       404:
 *         description: Claim not found
 */
router.put('/:id', requireRole(['Admin', 'Agent']), [
    body('claimStatus').optional().isIn(['Submitted', 'Under Review', 'Approved', 'Rejected']),
    body('reviewerComments').optional().isString()
], auditLog('UPDATE_CLAIM'), async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: 'Invalid update data',
                errors: errors.array()
            });
        }

        const claimId = req.params.id;
        const { claimStatus, reviewerComments } = req.body;
        const userId = req.user.userId;
        const pool = getPool();

        // Build update query
        let updateFields = [];
        const request = pool.request().input('claimId', sql.Int, claimId);

        if (claimStatus) {
            updateFields.push('ClaimStatus = @claimStatus');
            request.input('claimStatus', sql.NVarChar(20), claimStatus);
        }

        if (reviewerComments) {
            updateFields.push('ReviewerComments = @reviewerComments');
            request.input('reviewerComments', sql.NVarChar(1000), reviewerComments);
        }

        if (claimStatus === 'Approved' || claimStatus === 'Rejected') {
            updateFields.push('ProcessedBy = @processedBy');
            request.input('processedBy', sql.Int, userId);
        }

        if (updateFields.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'No valid fields to update'
            });
        }

        const updateQuery = `
            UPDATE Claims 
            SET ${updateFields.join(', ')}
            WHERE ClaimID = @claimId
        `;

        await request.query(updateQuery);

        res.json({
            success: true,
            message: 'Claim updated successfully'
        });

    } catch (error) {
        console.error('Update claim error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update claim'
        });
    }
});

module.exports = router;
