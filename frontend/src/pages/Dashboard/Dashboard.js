import React from 'react';
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  Button,
  CircularProgress,
  Alert,
  Chip,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Paper,
} from '@mui/material';
import {
  TrendingUp,
  Security,
  Payment,
  Notifications,
  Assignment,
  Warning,
  CheckCircle,
} from '@mui/icons-material';
import { useQuery } from 'react-query';
import { useNavigate } from 'react-router-dom';
import { policyAPI, premiumAPI, notificationsAPI } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';

const Dashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  // Fetch dashboard data
  const { data: policies, isLoading: policiesLoading, error: policiesError } = useQuery(
    'policies',
    () => policyAPI.getPolicies(),
    {
      select: (data) => data.data.data || [],
    }
  );

  const { data: upcomingPremiums, isLoading: premiumsLoading } = useQuery(
    'upcoming-premiums',
    () => premiumAPI.getUpcomingPremiums(),
    {
      select: (data) => data.data.data || [],
    }
  );

  const { data: notifications } = useQuery(
    'recent-notifications',
    () => notificationsAPI.getNotifications({ limit: 5 }),
    {
      select: (data) => data.data.data || [],
    }
  );

  if (policiesLoading || premiumsLoading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
        <CircularProgress />
      </Box>
    );
  }

  if (policiesError) {
    return (
      <Alert severity="error" sx={{ mt: 2 }}>
        Failed to load dashboard data. Please try again.
      </Alert>
    );
  }

  const activePolicies = policies?.filter(p => p.policyStatus === 'Active') || [];
  const totalCoverage = activePolicies.reduce((sum, policy) => sum + policy.coverageAmount, 0);
  const totalMonthlyPremium = activePolicies.reduce((sum, policy) => sum + policy.premiumAmount, 0);
  
  // Get policies with premiums due soon (within 7 days)
  const premiumsDueSoon = upcomingPremiums?.filter(p => p.daysUntilDue <= 7 && p.daysUntilDue >= 0) || [];
  const overduePremiums = upcomingPremiums?.filter(p => p.daysUntilDue < 0) || [];

  const stats = [
    {
      title: 'Active Policies',
      value: activePolicies.length,
      icon: <Security />,
      color: '#1976d2',
      action: () => navigate('/policies'),
    },
    {
      title: 'Total Coverage',
      value: `$${totalCoverage.toLocaleString()}`,
      icon: <TrendingUp />,
      color: '#2e7d32',
      action: () => navigate('/policies'),
    },
    {
      title: 'Monthly Premium',
      value: `$${totalMonthlyPremium.toLocaleString()}`,
      icon: <Payment />,
      color: '#ed6c02',
      action: () => navigate('/premium/payment'),
    },
    {
      title: 'Notifications',
      value: notifications?.length || 0,
      icon: <Notifications />,
      color: '#9c27b0',
      action: () => navigate('/notifications'),
    },
  ];

  return (
    <Box>
      <Typography variant="h4" gutterBottom fontWeight="bold">
        Welcome back, {user?.firstName}!
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
        Here's an overview of your insurance portfolio
      </Typography>

      {/* Stats Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {stats.map((stat, index) => (
          <Grid item xs={12} sm={6} md={3} key={index}>
            <Card
              sx={{
                cursor: 'pointer',
                transition: 'transform 0.2s, box-shadow 0.2s',
                '&:hover': {
                  transform: 'translateY(-4px)',
                  boxShadow: 6,
                },
              }}
              onClick={stat.action}
            >
              <CardContent>
                <Box display="flex" alignItems="center" justifyContent="space-between">
                  <Box>
                    <Typography color="text.secondary" gutterBottom variant="overline">
                      {stat.title}
                    </Typography>
                    <Typography variant="h4" fontWeight="bold">
                      {stat.value}
                    </Typography>
                  </Box>
                  <Box
                    sx={{
                      backgroundColor: `${stat.color}15`,
                      borderRadius: 2,
                      p: 1,
                      color: stat.color,
                    }}
                  >
                    {stat.icon}
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={3}>
        {/* Upcoming Premiums */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" justifyContent="space-between" mb={2}>
                <Typography variant="h6" fontWeight="bold">
                  Premium Payments
                </Typography>
                <Button
                  variant="outlined"
                  size="small"
                  onClick={() => navigate('/premium/payment')}
                >
                  View All
                </Button>
              </Box>

              {overduePremiums.length > 0 && (
                <Alert severity="error" sx={{ mb: 2 }}>
                  <Typography variant="subtitle2">
                    {overduePremiums.length} premium(s) overdue
                  </Typography>
                </Alert>
              )}

              {premiumsDueSoon.length > 0 && (
                <Alert severity="warning" sx={{ mb: 2 }}>
                  <Typography variant="subtitle2">
                    {premiumsDueSoon.length} premium(s) due within 7 days
                  </Typography>
                </Alert>
              )}

              <List>
                {upcomingPremiums?.slice(0, 5).map((premium) => (
                  <ListItem key={premium.premiumId} divider>
                    <ListItemIcon>
                      {premium.daysUntilDue < 0 ? (
                        <Warning color="error" />
                      ) : premium.daysUntilDue <= 7 ? (
                        <Warning color="warning" />
                      ) : (
                        <CheckCircle color="success" />
                      )}
                    </ListItemIcon>
                    <ListItemText
                      primary={`Policy ${premium.policyNumber}`}
                      secondary={
                        <Box>
                          <Typography variant="body2" color="text.secondary">
                            Amount: ${premium.amount.toLocaleString()}
                          </Typography>
                          <Chip
                            label={
                              premium.daysUntilDue < 0
                                ? `${Math.abs(premium.daysUntilDue)} days overdue`
                                : premium.daysUntilDue === 0
                                ? 'Due today'
                                : `Due in ${premium.daysUntilDue} days`
                            }
                            size="small"
                            color={
                              premium.daysUntilDue < 0
                                ? 'error'
                                : premium.daysUntilDue <= 7
                                ? 'warning'
                                : 'default'
                            }
                            sx={{ mt: 0.5 }}
                          />
                        </Box>
                      }
                    />
                  </ListItem>
                ))}
              </List>

              {(!upcomingPremiums || upcomingPremiums.length === 0) && (
                <Typography color="text.secondary" textAlign="center" py={2}>
                  No upcoming premiums
                </Typography>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Recent Notifications */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" justifyContent="space-between" mb={2}>
                <Typography variant="h6" fontWeight="bold">
                  Recent Notifications
                </Typography>
                <Button
                  variant="outlined"
                  size="small"
                  onClick={() => navigate('/notifications')}
                >
                  View All
                </Button>
              </Box>

              <List>
                {notifications?.map((notification) => (
                  <ListItem key={notification.notificationId} divider>
                    <ListItemIcon>
                      <Assignment
                        color={
                          notification.priority === 'High' || notification.priority === 'Critical'
                            ? 'error'
                            : 'primary'
                        }
                      />
                    </ListItemIcon>
                    <ListItemText
                      primary={notification.title}
                      secondary={
                        <Box>
                          <Typography variant="body2" color="text.secondary">
                            {notification.message.length > 60
                              ? `${notification.message.substring(0, 60)}...`
                              : notification.message}
                          </Typography>
                          <Chip
                            label={notification.priority}
                            size="small"
                            color={
                              notification.priority === 'High' || notification.priority === 'Critical'
                                ? 'error'
                                : 'default'
                            }
                            sx={{ mt: 0.5 }}
                          />
                        </Box>
                      }
                    />
                  </ListItem>
                ))}
              </List>

              {(!notifications || notifications.length === 0) && (
                <Typography color="text.secondary" textAlign="center" py={2}>
                  No recent notifications
                </Typography>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Quick Actions */}
        <Grid item xs={12}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" fontWeight="bold" mb={2}>
              Quick Actions
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6} md={3}>
                <Button
                  variant="contained"
                  fullWidth
                  startIcon={<Payment />}
                  onClick={() => navigate('/premium/payment')}
                >
                  Pay Premium
                </Button>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Button
                  variant="outlined"
                  fullWidth
                  startIcon={<Assignment />}
                  onClick={() => navigate('/claims')}
                >
                  Submit Claim
                </Button>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Button
                  variant="outlined"
                  fullWidth
                  startIcon={<Security />}
                  onClick={() => navigate('/service-requests')}
                >
                  Service Request
                </Button>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Button
                  variant="outlined"
                  fullWidth
                  startIcon={<Notifications />}
                  onClick={() => navigate('/support')}
                >
                  Get Support
                </Button>
              </Grid>
            </Grid>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
};

export default Dashboard;
