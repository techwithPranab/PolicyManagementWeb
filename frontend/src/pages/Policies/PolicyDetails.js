import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Grid,
  Chip,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Alert
} from '@mui/material';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../../services/api';

const PolicyDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [policy, setPolicy] = useState(null);
  const [premiums, setPremiums] = useState([]);
  const [riders, setRiders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchPolicyDetails();
  }, [id]);

  const fetchPolicyDetails = async () => {
    try {
      const [policyResponse, premiumsResponse, ridersResponse] = await Promise.all([
        api.get(`/policies/${id}`),
        api.get(`/policies/${id}/premiums`),
        api.get(`/policies/${id}/riders`)
      ]);
      console.log("policyResponse ",policyResponse);
      setPolicy(policyResponse.data.data.policy);
      setPremiums(premiumsResponse.data.data);
      setRiders(ridersResponse.data.data);
      console.log("sdsfdsdfs ",policy);
    } catch (err) {
      setError('Failed to fetch policy details');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Active': return 'success';
      case 'Lapsed': return 'error';
      case 'Pending': return 'warning';
      case 'Paid': return 'success';
      case 'Due': return 'warning';
      case 'Overdue': return 'error';
      default: return 'default';
    }
  };

  if (loading) return <Typography>Loading policy details...</Typography>;
  if (error) return <Alert severity="error">{error}</Alert>;
  if (!policy) return <Alert severity="error">Policy not found</Alert>;

  return (
    <Box p={3}>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4">
          Policy Details - {policy.PolicyNumber}
        </Typography>
        <Button variant="outlined" onClick={() => navigate('/policies')}>
          Back to Policies
        </Button>
      </Box>

      <Grid container spacing={3}>
        {/* Policy Information */}
        <Grid item xs={12} md={8}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Policy Information
              </Typography>
              <Grid container spacing={2}>
                <Grid item xs={6}>
                  <Typography variant="body2" color="textSecondary">Policy Type</Typography>
                  <Typography variant="body1">{policy.PolicyType}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2" color="textSecondary">Status</Typography>
                  <Chip
                    label={policy.PolicyStatus}
                    color={getStatusColor(policy.policyStatus)}
                    size="small"
                  />
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2" color="textSecondary">Coverage Amount</Typography>
                  <Typography variant="body1">${policy.CoverageAmount?.toLocaleString()}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2" color="textSecondary">Premium Amount</Typography>
                  <Typography variant="body1">${policy.PremiumAmount} ({policy.PremiumFrequency})</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2" color="textSecondary">Start Date</Typography>
                  <Typography variant="body1">{new Date(policy.startDate).toLocaleDateString()}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2" color="textSecondary">Maturity Date</Typography>
                  <Typography variant="body1">{new Date(policy.MaturityDate).toLocaleDateString()}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2" color="textSecondary">Next Premium Due</Typography>
                  <Typography variant="body1">{new Date(policy.NextPremiumDue).toLocaleDateString()}</Typography>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        {/* Beneficiary Information */}
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Beneficiary Information
              </Typography>
              <Typography variant="body2" color="textSecondary">Name</Typography>
              <Typography variant="body1" gutterBottom>{policy.BeneficiaryName}</Typography>
              
              <Typography variant="body2" color="textSecondary">Relationship</Typography>
              <Typography variant="body1" gutterBottom>{policy.BeneficiaryRelation}</Typography>
              
              <Typography variant="body2" color="textSecondary">Contact</Typography>
              <Typography variant="body1">{policy.BeneficiaryContact}</Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* Premium History */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Premium History
              </Typography>
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>Due Date</TableCell>
                      <TableCell>Amount</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell>Paid Date</TableCell>
                      <TableCell>Late Fee</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {premiums.map((premium) => (
                      <TableRow key={premium.id}>
                        <TableCell>{new Date(premium.dueDate).toLocaleDateString()}</TableCell>
                        <TableCell>${premium.amount}</TableCell>
                        <TableCell>
                          <Chip
                            label={premium.paymentStatus}
                            color={getStatusColor(premium.paymentStatus)}
                            size="small"
                          />
                        </TableCell>
                        <TableCell>
                          {premium.paidDate ? new Date(premium.paidDate).toLocaleDateString() : '-'}
                        </TableCell>
                        <TableCell>${premium.lateFee || 0}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </CardContent>
          </Card>
        </Grid>

        {/* Riders */}
        {riders.length > 0 && (
          <Grid item xs={12}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Policy Riders
                </Typography>
                <TableContainer>
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableCell>Rider Type</TableCell>
                        <TableCell>Coverage Amount</TableCell>
                        <TableCell>Premium</TableCell>
                        <TableCell>Start Date</TableCell>
                        <TableCell>Status</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {riders.map((rider) => (
                        <TableRow key={rider.id}>
                          <TableCell>{rider.riderType}</TableCell>
                          <TableCell>${rider.riderAmount?.toLocaleString()}</TableCell>
                          <TableCell>${rider.riderPremium}</TableCell>
                          <TableCell>{new Date(rider.startDate).toLocaleDateString()}</TableCell>
                          <TableCell>
                            <Chip
                              label={rider.status}
                              color={getStatusColor(rider.status)}
                              size="small"
                            />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </CardContent>
            </Card>
          </Grid>
        )}
      </Grid>

      <Box mt={3}>
        <Button
          variant="contained"
          onClick={() => navigate(`/premium/payment/${policy.PolicyId}`)}
          disabled={policy.policyStatus !== 'Active'}
          sx={{ mr: 2 }}
        >
          Pay Premium
        </Button>
        <Button
          variant="outlined"
          onClick={() => navigate('/claims')}
        >
          File a Claim
        </Button>
      </Box>
    </Box>
  );
};

export default PolicyDetails;
