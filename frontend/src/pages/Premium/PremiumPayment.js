import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Grid,
  TextField,
  Button,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Alert,
  CircularProgress,
  Stepper,
  Step,
  StepLabel
} from '@mui/material';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../../services/api';

const PremiumPayment = () => {
  const { policyId } = useParams();
  const navigate = useNavigate();
  const [policies, setPolicies] = useState([]);
  const [selectedPolicy, setSelectedPolicy] = useState(policyId || '');
  const [policyDetails, setPolicyDetails] = useState(null);
  const [premiumAmount, setPremiumAmount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('');
  const [cardDetails, setCardDetails] = useState({
    cardNumber: '',
    expiryDate: '',
    cvv: '',
    cardholderName: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [activeStep, setActiveStep] = useState(0);

  const steps = ['Select Policy', 'Payment Details', 'Confirmation'];

  useEffect(() => {
    fetchPolicies();
  }, []);

  useEffect(() => {
    if (selectedPolicy) {
      fetchPolicyDetails();
    }
  }, [selectedPolicy]);

  const fetchPolicies = async () => {
    try {
      const response = await api.get('/policies');
      console.log("Fetched policies: ", response.data);
      setPolicies(response.data.data.filter(p => p.policyStatus === 'Active'));
    } catch (err) {
      setError('Failed to fetch policies');
    }
  };

  const fetchPolicyDetails = async () => {
    try {
      const response = await api.get(`/policies/${selectedPolicy}`);
      console.log("Fetched policy details: ", response.data.data.policy);
      setPolicyDetails(response.data.data.policy);
      setPremiumAmount(response.data.data.premiumAmount);
    } catch (err) {
      setError('Failed to fetch policy details');
    }
  };

  const handleCardDetailsChange = (field, value) => {
    setCardDetails({
      ...cardDetails,
      [field]: value
    });
  };

  const handleNext = () => {
    setActiveStep((prevStep) => prevStep + 1);
  };

  const handleBack = () => {
    setActiveStep((prevStep) => prevStep - 1);
  };

  const handlePayment = async () => {
    setLoading(true);
    setError('');
    
    try {
      const paymentData = {
        policyId: selectedPolicy,
        amount: premiumAmount,
        paymentMethod,
        cardDetails: paymentMethod === 'Credit Card' ? cardDetails : null
      };

      const response = await api.post('/premium/payment', paymentData);
      setSuccess('Payment processed successfully!');
      setTimeout(() => {
        navigate('/policies');
      }, 2000);
    } catch (err) {
      setError(err.response?.data?.message || 'Payment failed');
    } finally {
      setLoading(false);
    }
  };

  const renderStepContent = (step) => {
    switch (step) {
      case 0:
        return (
          <Box>
            <Typography variant="h6" gutterBottom>
              Select Policy for Premium Payment
            </Typography>
            <FormControl fullWidth margin="normal">
              <InputLabel>Select Policy</InputLabel>
              <Select
                value={selectedPolicy}
                onChange={(e) => setSelectedPolicy(e.target.value)}
                label="Select Policy"
              >
                {policies.map((policy) => (
                  <MenuItem key={policy.policyId} value={policy.policyId}>
                    {policy.policyNumber} - {policy.policyType} (${policy.premiumAmount})
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            
            {policyDetails && (
              <Card sx={{ mt: 2 }}>
                <CardContent>
                  <Typography variant="h6">Policy Details</Typography>
                  <Grid container spacing={2} sx={{ mt: 1 }}>
                    <Grid item xs={6}>
                      <Typography variant="body2" color="textSecondary">Policy Number</Typography>
                      <Typography>{policyDetails.PolicyNumber}</Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="body2" color="textSecondary">Policy Type</Typography>
                      <Typography>{policyDetails.PolicyType}</Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="body2" color="textSecondary">Premium Amount</Typography>
                      <Typography>${policyDetails.PremiumAmount}</Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="body2" color="textSecondary">Next Due Date</Typography>
                      <Typography>{new Date(policyDetails.NextPremiumDue).toLocaleDateString()}</Typography>
                    </Grid>
                  </Grid>
                </CardContent>
              </Card>
            )}
          </Box>
        );
      
      case 1:
        return (
          <Box>
            <Typography variant="h6" gutterBottom>
              Payment Details
            </Typography>
            
            <TextField
              label="Premium Amount"
              type="number"
              value={premiumAmount}
              onChange={(e) => setPremiumAmount(e.target.value)}
              fullWidth
              margin="normal"
              InputProps={{
                startAdornment: '$'
              }}
            />
            
            <FormControl fullWidth margin="normal">
              <InputLabel>Payment Method</InputLabel>
              <Select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                label="Payment Method"
              >
                <MenuItem value="Credit Card">Credit Card</MenuItem>
                <MenuItem value="Debit Card">Debit Card</MenuItem>
                <MenuItem value="Bank Transfer">Bank Transfer</MenuItem>
              </Select>
            </FormControl>

            {(paymentMethod === 'Credit Card' || paymentMethod === 'Debit Card') && (
              <Box>
                <TextField
                  label="Cardholder Name"
                  value={cardDetails.cardholderName}
                  onChange={(e) => handleCardDetailsChange('cardholderName', e.target.value)}
                  fullWidth
                  margin="normal"
                />
                <TextField
                  label="Card Number"
                  value={cardDetails.cardNumber}
                  onChange={(e) => handleCardDetailsChange('cardNumber', e.target.value)}
                  fullWidth
                  margin="normal"
                  placeholder="1234 5678 9012 3456"
                />
                <Grid container spacing={2}>
                  <Grid item xs={6}>
                    <TextField
                      label="Expiry Date"
                      value={cardDetails.expiryDate}
                      onChange={(e) => handleCardDetailsChange('expiryDate', e.target.value)}
                      fullWidth
                      margin="normal"
                      placeholder="MM/YY"
                    />
                  </Grid>
                  <Grid item xs={6}>
                    <TextField
                      label="CVV"
                      value={cardDetails.cvv}
                      onChange={(e) => handleCardDetailsChange('cvv', e.target.value)}
                      fullWidth
                      margin="normal"
                      placeholder="123"
                    />
                  </Grid>
                </Grid>
              </Box>
            )}
          </Box>
        );
      
      case 2:
        return (
          <Box>
            <Typography variant="h6" gutterBottom>
              Payment Confirmation
            </Typography>
            <Card>
              <CardContent>
                <Typography variant="subtitle1" gutterBottom>Payment Summary</Typography>
                {policyDetails && (
                  <Grid container spacing={2}>
                    <Grid item xs={6}>
                      <Typography variant="body2" color="textSecondary">Policy</Typography>
                      <Typography>{policyDetails.policyNumber}</Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="body2" color="textSecondary">Amount</Typography>
                      <Typography>${premiumAmount}</Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="body2" color="textSecondary">Payment Method</Typography>
                      <Typography>{paymentMethod}</Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="body2" color="textSecondary">Date</Typography>
                      <Typography>{new Date().toLocaleDateString()}</Typography>
                    </Grid>
                  </Grid>
                )}
              </CardContent>
            </Card>
          </Box>
        );
      
      default:
        return null;
    }
  };

  return (
    <Box p={3}>
      <Typography variant="h4" gutterBottom>
        Premium Payment
      </Typography>

      <Stepper activeStep={activeStep} sx={{ mb: 4 }}>
        {steps.map((label) => (
          <Step key={label}>
            <StepLabel>{label}</StepLabel>
          </Step>
        ))}
      </Stepper>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

      <Card>
        <CardContent>
          {renderStepContent(activeStep)}
        </CardContent>
      </Card>

      <Box display="flex" justifyContent="space-between" mt={3}>
        <Button
          disabled={activeStep === 0}
          onClick={handleBack}
        >
          Back
        </Button>
        
        {activeStep === steps.length - 1 ? (
          <Button
            variant="contained"
            onClick={handlePayment}
            disabled={loading || !selectedPolicy || !paymentMethod}
          >
            {loading ? <CircularProgress size={24} /> : 'Process Payment'}
          </Button>
        ) : (
          <Button
            variant="contained"
            onClick={handleNext}
            disabled={activeStep === 0 && !selectedPolicy}
          >
            Next
          </Button>
        )}
      </Box>
    </Box>
  );
};

export default PremiumPayment;
