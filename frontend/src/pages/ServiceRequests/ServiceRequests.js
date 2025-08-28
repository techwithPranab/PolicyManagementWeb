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
import { api } from '../../services/api';

const ServiceRequests = () => {
  const [requests, setRequests] = useState([]);
  const [policies, setPolicies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openDialog, setOpenDialog] = useState(false);
  const [newRequest, setNewRequest] = useState({
    policyId: '',
    requestType: '',
    description: '',
    priority: 'Medium'
  });

  useEffect(() => {
    fetchServiceRequests();
    fetchPolicies();
  }, []);

  const fetchServiceRequests = async () => {
    try {
      const response = await api.get('/service-requests');
      setRequests(response.data.data);
    } catch (err) {
      setError('Failed to fetch service requests');
    } finally {
      setLoading(false);
    }
  };

  const fetchPolicies = async () => {
    try {
      const response = await api.get('/policies');
      setPolicies(response.data.data);
    } catch (err) {
      console.error('Failed to fetch policies');
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Completed': return 'success';
      case 'In Progress': return 'warning';
      case 'Pending': return 'info';
      case 'Cancelled': return 'error';
      default: return 'default';
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'High': return 'error';
      case 'Medium': return 'warning';
      case 'Low': return 'success';
      default: return 'default';
    }
  };

  const handleSubmitRequest = async () => {
    try {
      await api.post('/service-requests', newRequest);
      setOpenDialog(false);
      setNewRequest({
        policyId: '',
        requestType: '',
        description: '',
        priority: 'Medium'
      });
      fetchServiceRequests();
    } catch (err) {
      setError('Failed to submit service request');
    }
  };

  if (loading) return <Typography>Loading service requests...</Typography>;

  return (
    <Box p={3}>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4">
          Service Requests
        </Typography>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Grid container spacing={3}>
        {requests.map((request) => (
          <Grid item xs={12} md={6} lg={4} key={request.id}>
            <Card>
              <CardContent>
                <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={2}>
                  <Typography variant="h6">
                    {request.requestType}
                  </Typography>
                  <Chip
                    label={request.priority}
                    color={getPriorityColor(request.priority)}
                    size="small"
                  />
                </Box>
                
                <Box mb={2}>
                  <Chip
                    label={request.status}
                    color={getStatusColor(request.status)}
                    size="small"
                  />
                </Box>
                
                <Typography variant="body2" color="textSecondary" gutterBottom>
                  Request ID: {request.requestNumber}
                </Typography>
                
                <Typography variant="body2" gutterBottom>
                  Policy: {request.policy?.policyNumber}
                </Typography>
                
                <Typography variant="body2" paragraph>
                  {request.description}
                </Typography>
                
                <Typography variant="body2" color="textSecondary">
                  Created: {new Date(request.createdAt).toLocaleDateString()}
                </Typography>
                
                {request.assignedTo && (
                  <Typography variant="body2" color="textSecondary">
                    Assigned to: {request.assignedTo}
                  </Typography>
                )}
                
                {request.resolution && (
                  <Box mt={2}>
                    <Typography variant="body2" color="textSecondary">Resolution:</Typography>
                    <Typography variant="body2">{request.resolution}</Typography>
                  </Box>
                )}
              </CardContent>
              <CardActions>
                <Button size="small">
                  View Details
                </Button>
                {request.status === 'Pending' && (
                  <Button size="small" color="error">
                    Cancel
                  </Button>
                )}
              </CardActions>
            </Card>
          </Grid>
        ))}
      </Grid>

      {requests.length === 0 && !loading && (
        <Box textAlign="center" mt={4}>
          <Typography variant="h6" color="textSecondary">
            No service requests found
          </Typography>
          <Typography variant="body2" color="textSecondary">
            Click the + button to create a new service request
          </Typography>
        </Box>
      )}

      <Fab
        color="primary"
        aria-label="add service request"
        sx={{ position: 'fixed', bottom: 16, right: 16 }}
        onClick={() => setOpenDialog(true)}
      >
        <AddIcon />
      </Fab>

      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="md" fullWidth>
        <DialogTitle>Create Service Request</DialogTitle>
        <DialogContent>
          <FormControl fullWidth margin="normal">
            <InputLabel>Select Policy (Optional)</InputLabel>
            <Select
              value={newRequest.policyId}
              onChange={(e) => setNewRequest({ ...newRequest, policyId: e.target.value })}
              label="Select Policy (Optional)"
            >
              <MenuItem value="">None</MenuItem>
              {policies.map((policy) => (
                <MenuItem key={policy.id} value={policy.id}>
                  {policy.policyNumber} - {policy.policyType}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl fullWidth margin="normal">
            <InputLabel>Request Type</InputLabel>
            <Select
              value={newRequest.requestType}
              onChange={(e) => setNewRequest({ ...newRequest, requestType: e.target.value })}
              label="Request Type"
            >
              <MenuItem value="Policy Information Update">Policy Information Update</MenuItem>
              <MenuItem value="Beneficiary Change">Beneficiary Change</MenuItem>
              <MenuItem value="Address Change">Address Change</MenuItem>
              <MenuItem value="Payment Method Update">Payment Method Update</MenuItem>
              <MenuItem value="Policy Statement Request">Policy Statement Request</MenuItem>
              <MenuItem value="Tax Document Request">Tax Document Request</MenuItem>
              <MenuItem value="Loan Against Policy">Loan Against Policy</MenuItem>
              <MenuItem value="Premium Holiday Request">Premium Holiday Request</MenuItem>
              <MenuItem value="Policy Surrender">Policy Surrender</MenuItem>
              <MenuItem value="General Inquiry">General Inquiry</MenuItem>
              <MenuItem value="Complaint">Complaint</MenuItem>
              <MenuItem value="Other">Other</MenuItem>
            </Select>
          </FormControl>

          <FormControl fullWidth margin="normal">
            <InputLabel>Priority</InputLabel>
            <Select
              value={newRequest.priority}
              onChange={(e) => setNewRequest({ ...newRequest, priority: e.target.value })}
              label="Priority"
            >
              <MenuItem value="Low">Low</MenuItem>
              <MenuItem value="Medium">Medium</MenuItem>
              <MenuItem value="High">High</MenuItem>
            </Select>
          </FormControl>

          <TextField
            label="Description"
            value={newRequest.description}
            onChange={(e) => setNewRequest({ ...newRequest, description: e.target.value })}
            fullWidth
            margin="normal"
            multiline
            rows={4}
            placeholder="Please provide detailed information about your request..."
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDialog(false)}>Cancel</Button>
          <Button
            onClick={handleSubmitRequest}
            variant="contained"
            disabled={!newRequest.requestType || !newRequest.description}
          >
            Submit Request
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default ServiceRequests;
