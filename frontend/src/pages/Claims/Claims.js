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
  DialogActions,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Alert,
  Fab
} from '@mui/material';
import { Add as AddIcon } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { api } from '../../services/api';

const Claims = () => {
  const [claims, setClaims] = useState([]);
  const [policies, setPolicies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openDialog, setOpenDialog] = useState(false);
  const [newClaim, setNewClaim] = useState({
    policyId: '',
    claimType: '',
    claimAmount: '',
    claimReason: '',
    documentsRequired: ''
  });
  const navigate = useNavigate();

  useEffect(() => {
    fetchClaims();
    fetchPolicies();
  }, []);

  const fetchClaims = async () => {
    try {
      const response = await api.get('/claims');
      setClaims(response.data.data);
    } catch (err) {
      setError('Failed to fetch claims');
    } finally {
      setLoading(false);
    }
  };

  const fetchPolicies = async () => {
    try {
      const response = await api.get('/policies');
      setPolicies(response.data.filter(p => p.policyStatus === 'Active'));
    } catch (err) {
      console.error('Failed to fetch policies');
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Approved': return 'success';
      case 'Rejected': return 'error';
      case 'Under Review': return 'warning';
      case 'Submitted': return 'info';
      default: return 'default';
    }
  };

  const handleSubmitClaim = async () => {
    try {
      await api.post('/claims', newClaim);
      setOpenDialog(false);
      setNewClaim({
        policyId: '',
        claimType: '',
        claimAmount: '',
        claimReason: '',
        documentsRequired: ''
      });
      fetchClaims();
    } catch (err) {
      setError('Failed to submit claim');
    }
  };

  if (loading) return <Typography>Loading claims...</Typography>;

  return (
    <Box p={3}>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4">
          My Claims
        </Typography>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Grid container spacing={3}>
        {claims.map((claim) => (
          <Grid item xs={12} md={6} lg={4} key={claim.id}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  {claim.claimNumber}
                </Typography>
                <Typography color="textSecondary" gutterBottom>
                  {claim.claimType}
                </Typography>
                <Box mb={2}>
                  <Chip
                    label={claim.claimStatus}
                    color={getStatusColor(claim.claimStatus)}
                    size="small"
                  />
                </Box>
                <Typography variant="body2">
                  Amount: ${claim.claimAmount?.toLocaleString()}
                </Typography>
                <Typography variant="body2">
                  Filed: {new Date(claim.claimDate).toLocaleDateString()}
                </Typography>
                <Typography variant="body2">
                  Reason: {claim.claimReason}
                </Typography>
              </CardContent>
              <CardActions>
                <Button
                  size="small"
                  onClick={() => navigate(`/claims/${claim.id}`)}
                >
                  View Details
                </Button>
              </CardActions>
            </Card>
          </Grid>
        ))}
      </Grid>

      {claims.length === 0 && !loading && (
        <Box textAlign="center" mt={4}>
          <Typography variant="h6" color="textSecondary">
            No claims found
          </Typography>
          <Typography variant="body2" color="textSecondary">
            Click the + button to file a new claim
          </Typography>
        </Box>
      )}

      <Fab
        color="primary"
        aria-label="add claim"
        sx={{ position: 'fixed', bottom: 16, right: 16 }}
        onClick={() => setOpenDialog(true)}
      >
        <AddIcon />
      </Fab>

      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="md" fullWidth>
        <DialogTitle>File New Claim</DialogTitle>
        <DialogContent>
          <FormControl fullWidth margin="normal">
            <InputLabel>Select Policy</InputLabel>
            <Select
              value={newClaim.policyId}
              onChange={(e) => setNewClaim({ ...newClaim, policyId: e.target.value })}
              label="Select Policy"
            >
              {policies.map((policy) => (
                <MenuItem key={policy.id} value={policy.id}>
                  {policy.policyNumber} - {policy.policyType}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl fullWidth margin="normal">
            <InputLabel>Claim Type</InputLabel>
            <Select
              value={newClaim.claimType}
              onChange={(e) => setNewClaim({ ...newClaim, claimType: e.target.value })}
              label="Claim Type"
            >
              <MenuItem value="Death Benefit">Death Benefit</MenuItem>
              <MenuItem value="Partial Withdrawal">Partial Withdrawal</MenuItem>
              <MenuItem value="Surrender Value">Surrender Value</MenuItem>
              <MenuItem value="Maturity Benefit">Maturity Benefit</MenuItem>
              <MenuItem value="Disability Benefit">Disability Benefit</MenuItem>
              <MenuItem value="Critical Illness">Critical Illness</MenuItem>
            </Select>
          </FormControl>

          <TextField
            label="Claim Amount"
            type="number"
            value={newClaim.claimAmount}
            onChange={(e) => setNewClaim({ ...newClaim, claimAmount: e.target.value })}
            fullWidth
            margin="normal"
            InputProps={{
              startAdornment: '$'
            }}
          />

          <TextField
            label="Reason for Claim"
            value={newClaim.claimReason}
            onChange={(e) => setNewClaim({ ...newClaim, claimReason: e.target.value })}
            fullWidth
            margin="normal"
            multiline
            rows={3}
          />

          <TextField
            label="Documents Required"
            value={newClaim.documentsRequired}
            onChange={(e) => setNewClaim({ ...newClaim, documentsRequired: e.target.value })}
            fullWidth
            margin="normal"
            multiline
            rows={2}
            placeholder="List the documents you will provide (e.g., medical reports, death certificate, etc.)"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDialog(false)}>Cancel</Button>
          <Button
            onClick={handleSubmitClaim}
            variant="contained"
            disabled={!newClaim.policyId || !newClaim.claimType || !newClaim.claimAmount}
          >
            Submit Claim
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Claims;
