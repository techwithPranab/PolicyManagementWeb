const express = require('express');
const { getPool, sql } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Apply authentication to all dashboard routes
router.use(authenticateToken);

/**
 * @swagger
 * /dashboard:
 *   get:
 *     summary: Get dashboard data for the authenticated user
 *     tags: [Dashboard]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Dashboard data retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     policies:
 *                       type: object
 *                     premiums:
 *                       type: object
 *                     claims:
 *                       type: object
 *                     notifications:
 *                       type: object
 */
router.get('/', async (req, res) => {
    try {
        const userId = req.user.userId;
        const userRole = req.user.role;
        const pool = getPool();

        // Initialize data object
        const dashboardData = {
            policies: {},
            premiums: {},
            claims: {},
            notifications: {},
            recentActivity: []
        };

        // Build base query conditions based on user role
        let policyCondition = '';
        let claimCondition = '';
        const request = pool.request();

        if (userRole === 'User') {
            policyCondition = 'AND p.UserID = @userId';
            claimCondition = 'AND p.UserID = @userId';
            request.input('userId', sql.Int, userId);
        } else if (userRole === 'Agent') {
            policyCondition = 'AND (p.UserID = @userId OR p.AgentID = @userId)';
            claimCondition = 'AND (p.UserID = @userId OR p.AgentID = @userId)';
            request.input('userId', sql.Int, userId);
        }
        // Admin sees all data, no additional conditions needed

        // Get policy statistics
        const policyStats = await request.query(`
            SELECT 
                COUNT(*) as totalPolicies,
                SUM(CASE WHEN PolicyStatus = 'Active' THEN 1 ELSE 0 END) as activePolicies,
                SUM(CASE WHEN PolicyStatus = 'Lapsed' THEN 1 ELSE 0 END) as lapsedPolicies,
                SUM(CASE WHEN PolicyStatus = 'Pending' THEN 1 ELSE 0 END) as pendingPolicies,
                SUM(CoverageAmount) as totalCoverage,
                SUM(PremiumAmount) as totalPremiums
            FROM Policies p
            WHERE 1=1 ${policyCondition}
        `);

        dashboardData.policies = policyStats.recordset[0];

        // Get premium statistics
        const premiumStats = await request.query(`
            SELECT 
                COUNT(*) as totalPremiums,
                SUM(CASE WHEN PaymentStatus = 'Due' THEN 1 ELSE 0 END) as duePremiums,
                SUM(CASE WHEN PaymentStatus = 'Overdue' THEN 1 ELSE 0 END) as overduePremiums,
                SUM(CASE WHEN PaymentStatus = 'Paid' THEN 1 ELSE 0 END) as paidPremiums,
                SUM(CASE WHEN PaymentStatus = 'Due' THEN Amount ELSE 0 END) as totalDueAmount,
                SUM(CASE WHEN PaymentStatus = 'Overdue' THEN Amount + LateFee ELSE 0 END) as totalOverdueAmount
            FROM Premiums pr
            INNER JOIN Policies p ON pr.PolicyID = p.PolicyID
            WHERE 1=1 ${policyCondition}
        `);

        dashboardData.premiums = premiumStats.recordset[0];

        // Get claim statistics
        const claimStats = await request.query(`
            SELECT 
                COUNT(*) as totalClaims,
                SUM(CASE WHEN ClaimStatus = 'Submitted' THEN 1 ELSE 0 END) as submittedClaims,
                SUM(CASE WHEN ClaimStatus = 'Under Review' THEN 1 ELSE 0 END) as underReviewClaims,
                SUM(CASE WHEN ClaimStatus = 'Approved' THEN 1 ELSE 0 END) as approvedClaims,
                SUM(CASE WHEN ClaimStatus = 'Rejected' THEN 1 ELSE 0 END) as rejectedClaims,
                SUM(CASE WHEN ClaimStatus = 'Approved' THEN ClaimAmount ELSE 0 END) as totalApprovedAmount
            FROM Claims c
            INNER JOIN Policies p ON c.PolicyID = p.PolicyID
            WHERE 1=1 ${claimCondition}
        `);

        dashboardData.claims = claimStats.recordset[0];

        // Get notification statistics (only for the user)
        const notificationCondition = userRole === 'User' ? 'AND UserID = @userId' : '';
        const notificationStats = await request.query(`
            SELECT 
                COUNT(*) as totalNotifications,
                SUM(CASE WHEN IsRead = 0 THEN 1 ELSE 0 END) as unreadNotifications,
                SUM(CASE WHEN Priority = 'Critical' AND IsRead = 0 THEN 1 ELSE 0 END) as criticalNotifications
            FROM Notifications
            WHERE 1=1 ${notificationCondition}
        `);

        dashboardData.notifications = notificationStats.recordset[0];

        // Get recent activity (last 10 items)
        const recentActivity = await request.query(`
            SELECT TOP 10 
                'Premium Payment' as type,
                'Premium payment of $' + CAST(Amount AS VARCHAR) + ' for policy ' + p.PolicyNumber as description,
                PaymentDate as date
            FROM Payments pay
            INNER JOIN Policies p ON pay.PolicyID = p.PolicyID
            WHERE PaymentStatus = 'Completed' ${policyCondition}
            
            UNION ALL
            
            SELECT TOP 10
                'Claim Submitted' as type,
                'Claim ' + ClaimNumber + ' submitted for $' + CAST(ClaimAmount AS VARCHAR) as description,
                ClaimDate as date
            FROM Claims c
            INNER JOIN Policies p ON c.PolicyID = p.PolicyID
            WHERE 1=1 ${claimCondition}
            
            ORDER BY date DESC
        `);

        dashboardData.recentActivity = recentActivity.recordset;

        // Get upcoming premium due dates
        const upcomingPremiums = await request.query(`
            SELECT TOP 5
                p.PolicyNumber,
                p.PolicyType,
                pr.Amount,
                pr.DueDate,
                DATEDIFF(day, GETDATE(), pr.DueDate) as daysUntilDue
            FROM Premiums pr
            INNER JOIN Policies p ON pr.PolicyID = p.PolicyID
            WHERE pr.PaymentStatus = 'Due' 
                AND pr.DueDate >= GETDATE() 
                ${policyCondition}
            ORDER BY pr.DueDate ASC
        `);

        dashboardData.upcomingPremiums = upcomingPremiums.recordset;

        res.json({
            success: true,
            message: 'Dashboard data retrieved successfully',
            data: dashboardData
        });

    } catch (error) {
        console.error('Get dashboard data error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to retrieve dashboard data'
        });
    }
});

/**
 * @swagger
 * /dashboard/summary:
 *   get:
 *     summary: Get summary statistics for charts
 *     tags: [Dashboard]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Summary statistics retrieved successfully
 */
router.get('/summary', async (req, res) => {
    try {
        const userId = req.user.userId;
        const userRole = req.user.role;
        const pool = getPool();

        let policyCondition = '';
        const request = pool.request();

        if (userRole === 'User') {
            policyCondition = 'AND p.UserID = @userId';
            request.input('userId', sql.Int, userId);
        } else if (userRole === 'Agent') {
            policyCondition = 'AND (p.UserID = @userId OR p.AgentID = @userId)';
            request.input('userId', sql.Int, userId);
        }

        // Policy distribution by type
        const policyTypeDistribution = await request.query(`
            SELECT 
                PolicyType,
                COUNT(*) as count,
                SUM(CoverageAmount) as totalCoverage
            FROM Policies p
            WHERE PolicyStatus = 'Active' ${policyCondition}
            GROUP BY PolicyType
        `);

        // Premium payment trends (last 12 months)
        const premiumTrends = await request.query(`
            SELECT 
                YEAR(PaymentDate) as year,
                MONTH(PaymentDate) as month,
                SUM(Amount) as totalAmount,
                COUNT(*) as paymentCount
            FROM Payments pay
            INNER JOIN Policies p ON pay.PolicyID = p.PolicyID
            WHERE PaymentStatus = 'Completed' 
                AND PaymentDate >= DATEADD(month, -12, GETDATE())
                ${policyCondition}
            GROUP BY YEAR(PaymentDate), MONTH(PaymentDate)
            ORDER BY year, month
        `);

        // Claim status distribution
        const claimStatusDistribution = await request.query(`
            SELECT 
                ClaimStatus,
                COUNT(*) as count,
                SUM(ClaimAmount) as totalAmount
            FROM Claims c
            INNER JOIN Policies p ON c.PolicyID = p.PolicyID
            WHERE 1=1 ${policyCondition}
            GROUP BY ClaimStatus
        `);

        res.json({
            success: true,
            message: 'Summary statistics retrieved successfully',
            data: {
                policyTypeDistribution: policyTypeDistribution.recordset,
                premiumTrends: premiumTrends.recordset,
                claimStatusDistribution: claimStatusDistribution.recordset
            }
        });

    } catch (error) {
        console.error('Get dashboard summary error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to retrieve summary statistics'
        });
    }
});

module.exports = router;
