import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Grid,
  Card,
  CardContent,
  CardActions,
  Button,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  TextField,
  Alert
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { api } from '../../services/api';

const Policies = () => {
  const [policies, setPolicies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    fetchPolicies();
  }, []);

  const fetchPolicies = async () => {
    try {
      const response = await api.get('/policies');
      console.log('Fetched policies:', response.data.data);
      setPolicies(response.data.data);
    } catch (err) {
      setError('Failed to fetch policies');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Active': return 'success';
      case 'Lapsed': return 'error';
      case 'Pending': return 'warning';
      default: return 'default';
    }
  };

  const filteredPolicies = policies.filter(policy =>
    policy.policyNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
    policy.policyType.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) return <Typography>Loading policies...</Typography>;

  return (
    <Box p={3}>
      <Typography variant="h4" gutterBottom>
        My Policies
      </Typography>

      <TextField
        label="Search Policies"
        variant="outlined"
        fullWidth
        margin="normal"
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        sx={{ mb: 3 }}
      />

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Grid container spacing={3}>
        {filteredPolicies.map((policy) => (
          <Grid item xs={12} md={6} lg={4} key={policy.policyId}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  {policy.policyNumber}
                </Typography>
                <Typography color="textSecondary" gutterBottom>
                  {policy.policyType}
                </Typography>
                <Box mb={2}>
                  <Chip
                    label={policy.policyStatus}
                    color={getStatusColor(policy.policyStatus)}
                    size="small"
                  />
                </Box>
                <Typography variant="body2">
                  Coverage: ${policy.coverageAmount?.toLocaleString()}
                </Typography>
                <Typography variant="body2">
                  Premium: ${policy.premiumAmount} ({policy.premiumFrequency})
                </Typography>
                <Typography variant="body2">
                  Next Due: {new Date(policy.nextPremiumDue).toLocaleDateString()}
                </Typography>
              </CardContent>
              <CardActions>
                <Button
                  size="small"
                  onClick={() => navigate(`/policies/${policy.policyId}`)}
                >
                  View Details
                </Button>
                <Button
                  size="small"
                  onClick={() => navigate(`/premium/payment/${policy.policyId}`)}
                  disabled={policy.policyStatus !== 'Active'}
                >
                  Pay Premium
                </Button>
              </CardActions>
            </Card>
          </Grid>
        ))}
      </Grid>

      {filteredPolicies.length === 0 && !loading && (
        <Box textAlign="center" mt={4}>
          <Typography variant="h6" color="textSecondary">
            No policies found
          </Typography>
        </Box>
      )}
    </Box>
  );
};

export default Policies;
