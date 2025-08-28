const express = require('express');
const { body, validationResult } = require('express-validator');
const { getPool, sql } = require('../config/database');
const { authenticateToken, requireRole, auditLog } = require('../middleware/auth');

const router = express.Router();

// Apply authentication to all service request routes
router.use(authenticateToken);

/**
 * @swagger
 * components:
 *   schemas:
 *     ServiceRequest:
 *       type: object
 *       properties:
 *         requestId:
 *           type: integer
 *         requestNumber:
 *           type: string
 *         userId:
 *           type: integer
 *         policyId:
 *           type: integer
 *         requestType:
 *           type: string
 *         description:
 *           type: string
 *         priority:
 *           type: string
 *         status:
 *           type: string
 *         createdAt:
 *           type: string
 *           format: date-time
 *         assignedTo:
 *           type: string
 *         resolution:
 *           type: string
 */

/**
 * @swagger
 * /service-requests:
 *   get:
 *     summary: Get all service requests for the authenticated user
 *     tags: [Service Requests]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *         description: Filter by request status
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *         description: Filter by request type
 *     responses:
 *       200:
 *         description: List of service requests
 */
router.get('/', async (req, res) => {
    try {
        const { status, type } = req.query;
        const userId = req.user.userId;
        const userRole = req.user.role;
        
        const pool = getPool();
        let query = `
            SELECT 
                sr.RequestID as id,
                sr.RequestNumber as requestNumber,
                sr.RequestType as requestType,
                sr.Description as description,
                sr.Priority as priority,
                sr.Status as status,
                sr.CreatedAt as createdAt,
                sr.AssignedTo as assignedTo,
                sr.Resolution as resolution,
                p.PolicyNumber as policyNumber,
                p.PolicyType as policyType,
                u.FirstName + ' ' + u.LastName as userName
            FROM ServiceRequests sr
            LEFT JOIN Policies p ON sr.PolicyID = p.PolicyID
            INNER JOIN Users u ON sr.UserID = u.UserID
            WHERE 1=1
        `;

        const request = pool.request();

        // Filter based on user role
        if (userRole === 'User') {
            query += ' AND sr.UserID = @userId';
            request.input('userId', sql.Int, userId);
        } else if (userRole === 'Agent') {
            query += ' AND (sr.UserID = @userId OR sr.AssignedTo = @userId)';
            request.input('userId', sql.Int, userId);
        }
        // Admin can see all requests

        // Apply filters
        if (status) {
            query += ' AND sr.Status = @status';
            request.input('status', sql.NVarChar(20), status);
        }

        if (type) {
            query += ' AND sr.RequestType = @type';
            request.input('type', sql.NVarChar(100), type);
        }

        query += ' ORDER BY sr.CreatedAt DESC';

        const result = await request.query(query);

        // Transform the data to match frontend expectations
        const transformedData = result.recordset.map(record => ({
            ...record,
            policy: record.policyNumber ? {
                policyNumber: record.policyNumber,
                policyType: record.policyType
            } : null
        }));

        res.json({
            success: true,
            message: 'Service requests retrieved successfully',
            data: transformedData
        });

    } catch (error) {
        console.error('Get service requests error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to retrieve service requests'
        });
    }
});

/**
 * @swagger
 * /service-requests:
 *   post:
 *     summary: Create a new service request
 *     tags: [Service Requests]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - requestType
 *               - description
 *             properties:
 *               policyId:
 *                 type: integer
 *               requestType:
 *                 type: string
 *               description:
 *                 type: string
 *               priority:
 *                 type: string
 *                 enum: [Low, Medium, High]
 *     responses:
 *       201:
 *         description: Service request created successfully
 *       400:
 *         description: Invalid request data
 */
router.post('/', [
    body('requestType').notEmpty(),
    body('description').notEmpty(),
    body('priority').optional().isIn(['Low', 'Medium', 'High']),
    body('policyId').optional().isInt()
], auditLog('CREATE_SERVICE_REQUEST'), async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: 'Invalid request data',
                errors: errors.array()
            });
        }

        const { policyId, requestType, description, priority = 'Medium' } = req.body;
        const userId = req.user.userId;
        const pool = getPool();

        // If policyId is provided, verify ownership
        if (policyId) {
            const policyResult = await pool.request()
                .input('policyId', sql.Int, policyId)
                .input('userId', sql.Int, userId)
                .query(`
                    SELECT PolicyID FROM Policies 
                    WHERE PolicyID = @policyId AND UserID = @userId
                `);

            if (policyResult.recordset.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Policy not found or access denied'
                });
            }
        }

        // Generate request number
        const requestNumberResult = await pool.request()
            .query('SELECT COUNT(*) as count FROM ServiceRequests');
        
        const requestNumber = `SR${String(requestNumberResult.recordset[0].count + 1).padStart(6, '0')}`;

        // Insert new service request
        const result = await pool.request()
            .input('requestNumber', sql.NVarChar(50), requestNumber)
            .input('userId', sql.Int, userId)
            .input('policyId', sql.Int, policyId || null)
            .input('requestType', sql.NVarChar(100), requestType)
            .input('description', sql.NVarChar(1000), description)
            .input('priority', sql.NVarChar(10), priority)
            .query(`
                INSERT INTO ServiceRequests (RequestNumber, UserID, PolicyID, RequestType, 
                                           Description, Priority, Status, CreatedAt)
                OUTPUT INSERTED.*
                VALUES (@requestNumber, @userId, @policyId, @requestType, 
                        @description, @priority, 'Pending', GETDATE())
            `);

        res.status(201).json({
            success: true,
            message: 'Service request created successfully',
            data: result.recordset[0]
        });

    } catch (error) {
        console.error('Create service request error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create service request'
        });
    }
});

/**
 * @swagger
 * /service-requests/{id}:
 *   get:
 *     summary: Get service request details by ID
 *     tags: [Service Requests]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Service Request ID
 *     responses:
 *       200:
 *         description: Service request details
 *       403:
 *         description: Access denied
 *       404:
 *         description: Service request not found
 */
router.get('/:id', async (req, res) => {
    try {
        const requestId = req.params.id;
        const userId = req.user.userId;
        const userRole = req.user.role;
        const pool = getPool();

        let query = `
            SELECT 
                sr.*,
                p.PolicyNumber,
                p.PolicyType,
                u.FirstName + ' ' + u.LastName as userName,
                assignee.FirstName + ' ' + assignee.LastName as assigneeName
            FROM ServiceRequests sr
            LEFT JOIN Policies p ON sr.PolicyID = p.PolicyID
            INNER JOIN Users u ON sr.UserID = u.UserID
            LEFT JOIN Users assignee ON sr.AssignedTo = assignee.UserID
            WHERE sr.RequestID = @requestId
        `;

        const request = pool.request().input('requestId', sql.Int, requestId);

        // Filter based on user role
        if (userRole === 'User') {
            query += ' AND sr.UserID = @userId';
            request.input('userId', sql.Int, userId);
        } else if (userRole === 'Agent') {
            query += ' AND (sr.UserID = @userId OR sr.AssignedTo = @userId)';
            request.input('userId', sql.Int, userId);
        }

        const result = await request.query(query);

        if (result.recordset.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Service request not found or access denied'
            });
        }

        res.json({
            success: true,
            message: 'Service request details retrieved successfully',
            data: result.recordset[0]
        });

    } catch (error) {
        console.error('Get service request details error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to retrieve service request details'
        });
    }
});

/**
 * @swagger
 * /service-requests/{id}:
 *   put:
 *     summary: Update service request (Admin/Agent only)
 *     tags: [Service Requests]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Service Request ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [Pending, In Progress, Completed, Cancelled]
 *               assignedTo:
 *                 type: integer
 *               resolution:
 *                 type: string
 *     responses:
 *       200:
 *         description: Service request updated successfully
 *       403:
 *         description: Insufficient permissions
 *       404:
 *         description: Service request not found
 */
router.put('/:id', requireRole(['Admin', 'Agent']), [
    body('status').optional().isIn(['Pending', 'In Progress', 'Completed', 'Cancelled']),
    body('assignedTo').optional().isInt(),
    body('resolution').optional().isString()
], auditLog('UPDATE_SERVICE_REQUEST'), async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: 'Invalid update data',
                errors: errors.array()
            });
        }

        const requestId = req.params.id;
        const { status, assignedTo, resolution } = req.body;
        const pool = getPool();

        // Build update query
        let updateFields = [];
        const request = pool.request().input('requestId', sql.Int, requestId);

        if (status) {
            updateFields.push('Status = @status');
            request.input('status', sql.NVarChar(20), status);
        }

        if (assignedTo !== undefined) {
            updateFields.push('AssignedTo = @assignedTo');
            request.input('assignedTo', sql.Int, assignedTo);
        }

        if (resolution) {
            updateFields.push('Resolution = @resolution');
            request.input('resolution', sql.NVarChar(1000), resolution);
        }

        if (status === 'Completed' || status === 'Cancelled') {
            updateFields.push('ResolvedAt = GETDATE()');
        }

        if (updateFields.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'No valid fields to update'
            });
        }

        const updateQuery = `
            UPDATE ServiceRequests 
            SET ${updateFields.join(', ')}
            WHERE RequestID = @requestId
        `;

        await request.query(updateQuery);

        res.json({
            success: true,
            message: 'Service request updated successfully'
        });

    } catch (error) {
        console.error('Update service request error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update service request'
        });
    }
});

module.exports = router;
