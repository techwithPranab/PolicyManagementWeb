const express = require('express');
const { body, validationResult } = require('express-validator');
const { getPool, sql } = require('../config/database');
const { authenticateToken, requireRole, auditLog } = require('../middleware/auth');

const router = express.Router();

// Apply authentication to all notification routes
router.use(authenticateToken);

/**
 * @swagger
 * components:
 *   schemas:
 *     Notification:
 *       type: object
 *       properties:
 *         notificationId:
 *           type: integer
 *         title:
 *           type: string
 *         message:
 *           type: string
 *         notificationType:
 *           type: string
 *         isRead:
 *           type: boolean
 *         priority:
 *           type: string
 *         createdAt:
 *           type: string
 *           format: date-time
 *         readAt:
 *           type: string
 *           format: date-time
 */

/**
 * @swagger
 * /notifications:
 *   get:
 *     summary: Get all notifications for the authenticated user
 *     tags: [Notifications]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: isRead
 *         schema:
 *           type: boolean
 *         description: Filter by read status
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *         description: Filter by notification type
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *         description: Limit number of results
 *     responses:
 *       200:
 *         description: List of notifications
 */
router.get('/', async (req, res) => {
    try {
        const { isRead, type, limit = 50 } = req.query;
        const userId = req.user.userId;
        
        const pool = getPool();
        let query = `
            SELECT 
                n.NotificationID as id,
                n.Title as title,
                n.Message as message,
                n.NotificationType as notificationType,
                n.IsRead as isRead,
                n.Priority as priority,
                n.CreatedAt as createdAt,
                n.ReadAt as readAt,
                p.PolicyNumber as policyNumber
            FROM Notifications n
            LEFT JOIN Policies p ON n.PolicyID = p.PolicyID
            WHERE n.UserID = @userId
        `;

        const request = pool.request().input('userId', sql.Int, userId);

        // Apply filters
        if (isRead !== undefined) {
            query += ' AND n.IsRead = @isRead';
            request.input('isRead', sql.Bit, isRead === 'true' ? 1 : 0);
        }

        if (type) {
            query += ' AND n.NotificationType = @type';
            request.input('type', sql.NVarChar(50), type);
        }

        // Fix: Move ORDER BY to outer query if using TOP
        if (limit) {
            query = `SELECT TOP (@limit) * FROM (${query}) AS subquery ORDER BY subquery.createdAt DESC`;
            request.input('limit', sql.Int, parseInt(limit));
        } else {
            query += ' ORDER BY n.CreatedAt DESC';
        }

        const result = await request.query(query);

        res.json({
            success: true,
            message: 'Notifications retrieved successfully',
            data: result.recordset
        });

    } catch (error) {
        console.error('Get notifications error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to retrieve notifications'
        });
    }
});

/**
 * @swagger
 * /notifications/{id}/read:
 *   put:
 *     summary: Mark a notification as read
 *     tags: [Notifications]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Notification ID
 *     responses:
 *       200:
 *         description: Notification marked as read
 *       404:
 *         description: Notification not found
 */
router.put('/:id/read', async (req, res) => {
    try {
        const notificationId = req.params.id;
        const userId = req.user.userId;
        const pool = getPool();

        const result = await pool.request()
            .input('notificationId', sql.Int, notificationId)
            .input('userId', sql.Int, userId)
            .query(`
                UPDATE Notifications 
                SET IsRead = 1, ReadAt = GETDATE()
                WHERE NotificationID = @notificationId AND UserID = @userId
            `);

        if (result.rowsAffected[0] === 0) {
            return res.status(404).json({
                success: false,
                message: 'Notification not found or access denied'
            });
        }

        res.json({
            success: true,
            message: 'Notification marked as read'
        });

    } catch (error) {
        console.error('Mark notification as read error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update notification'
        });
    }
});

/**
 * @swagger
 * /notifications/read-all:
 *   put:
 *     summary: Mark all notifications as read for the user
 *     tags: [Notifications]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: All notifications marked as read
 */
router.put('/read-all', async (req, res) => {
    try {
        const userId = req.user.userId;
        const pool = getPool();

        await pool.request()
            .input('userId', sql.Int, userId)
            .query(`
                UPDATE Notifications 
                SET IsRead = 1, ReadAt = GETDATE()
                WHERE UserID = @userId AND IsRead = 0
            `);

        res.json({
            success: true,
            message: 'All notifications marked as read'
        });

    } catch (error) {
        console.error('Mark all notifications as read error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update notifications'
        });
    }
});

/**
 * @swagger
 * /notifications/unread-count:
 *   get:
 *     summary: Get count of unread notifications
 *     tags: [Notifications]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Unread notification count
 */
router.get('/unread-count', async (req, res) => {
    try {
        const userId = req.user.userId;
        const pool = getPool();

        const result = await pool.request()
            .input('userId', sql.Int, userId)
            .query(`
                SELECT COUNT(*) as unreadCount
                FROM Notifications 
                WHERE UserID = @userId AND IsRead = 0
            `);

        res.json({
            success: true,
            message: 'Unread count retrieved successfully',
            data: {
                unreadCount: result.recordset[0].unreadCount
            }
        });

    } catch (error) {
        console.error('Get unread count error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to retrieve unread count'
        });
    }
});

/**
 * @swagger
 * /notifications:
 *   post:
 *     summary: Create a new notification (Admin/Agent only)
 *     tags: [Notifications]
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
 *               - title
 *               - message
 *               - notificationType
 *             properties:
 *               userId:
 *                 type: integer
 *               policyId:
 *                 type: integer
 *               title:
 *                 type: string
 *               message:
 *                 type: string
 *               notificationType:
 *                 type: string
 *               priority:
 *                 type: string
 *                 enum: [Low, Medium, High, Critical]
 *     responses:
 *       201:
 *         description: Notification created successfully
 *       403:
 *         description: Insufficient permissions
 */
router.post('/', requireRole(['Admin', 'Agent']), [
    body('userId').isInt(),
    body('title').notEmpty(),
    body('message').notEmpty(),
    body('notificationType').notEmpty(),
    body('priority').optional().isIn(['Low', 'Medium', 'High', 'Critical'])
], auditLog('CREATE_NOTIFICATION'), async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: 'Invalid notification data',
                errors: errors.array()
            });
        }

        const { userId, policyId, title, message, notificationType, priority = 'Medium' } = req.body;
        const pool = getPool();

        // Insert new notification
        const result = await pool.request()
            .input('userId', sql.Int, userId)
            .input('policyId', sql.Int, policyId || null)
            .input('title', sql.NVarChar(200), title)
            .input('message', sql.NVarChar(1000), message)
            .input('notificationType', sql.NVarChar(50), notificationType)
            .input('priority', sql.NVarChar(20), priority)
            .query(`
                INSERT INTO Notifications (UserID, PolicyID, Title, Message, NotificationType, Priority, CreatedAt)
                OUTPUT INSERTED.*
                VALUES (@userId, @policyId, @title, @message, @notificationType, @priority, GETDATE())
            `);

        res.status(201).json({
            success: true,
            message: 'Notification created successfully',
            data: result.recordset[0]
        });

    } catch (error) {
        console.error('Create notification error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create notification'
        });
    }
});

module.exports = router;
