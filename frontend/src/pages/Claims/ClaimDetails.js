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
  Alert,
  Stepper,
  Step,
  StepLabel,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField
} from '@mui/material';
import { CloudUpload as UploadIcon } from '@mui/icons-material';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../../services/api';

const ClaimDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [claim, setClaim] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [uploadDialog, setUploadDialog] = useState(false);
  const [uploadNote, setUploadNote] = useState('');

  useEffect(() => {
    fetchClaimDetails();
  }, [id]);

  const fetchClaimDetails = async () => {
    try {
      const response = await api.get(`/claims/${id}`);
      setClaim(response.data.data);
      console.log(response.data.data);
    } catch (err) {
      setError('Failed to fetch claim details');
    } finally {
      setLoading(false);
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

  const getClaimSteps = () => {
    const steps = ['Submitted', 'Under Review', 'Documents Verified'];
    if (claim?.claimStatus === 'Approved') {
      steps.push('Approved');
    } else if (claim?.claimStatus === 'Rejected') {
      steps.push('Rejected');
    }
    return steps;
  };

  const getActiveStep = () => {
    switch (claim?.claimStatus) {
      case 'Submitted': return 0;
      case 'Under Review': return 1;
      case 'Approved': return 3;
      case 'Rejected': return 3;
      default: return 0;
    }
  };

  const handleFileUpload = async (event) => {
    const files = event.target.files;
    if (files.length > 0) {
      const formData = new FormData();
      for (let i = 0; i < files.length; i++) {
        formData.append('documents', files[i]);
      }
      formData.append('claimId', id);
      formData.append('note', uploadNote);

      try {
        await api.post(`/claims/${id}/documents`, formData, {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        });
        setUploadDialog(false);
        setUploadNote('');
        fetchClaimDetails();
      } catch (err) {
        setError('Failed to upload documents');
      }
    }
  };

  if (loading) return <Typography>Loading claim details...</Typography>;
  if (error) return <Alert severity="error">{error}</Alert>;
  if (!claim) return <Alert severity="error">Claim not found</Alert>;

  return (
    <Box p={3}>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4">
          Claim Details - {claim.ClaimNumber}
        </Typography>
        <Button variant="outlined" onClick={() => navigate('/claims')}>
          Back to Claims
        </Button>
      </Box>

      {/* Claim Progress */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Claim Progress
          </Typography>
          <Stepper activeStep={getActiveStep()} sx={{ mt: 2 }}>
            {getClaimSteps().map((label) => (
              <Step key={label}>
                <StepLabel>{label}</StepLabel>
              </Step>
            ))}
          </Stepper>
        </CardContent>
      </Card>

      <Grid container spacing={3}>
        {/* Claim Information */}
        <Grid item xs={12} md={8}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Claim Information
              </Typography>
              <Grid container spacing={2}>
                <Grid item xs={6}>
                  <Typography variant="body2" color="textSecondary">Claim Type</Typography>
                  <Typography variant="body1">{claim.ClaimType}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2" color="textSecondary">Status</Typography>
                  <Chip
                    label={claim.ClaimStatus}
                    color={getStatusColor(claim.ClaimStatus)}
                    size="small"
                  />
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2" color="textSecondary">Claim Amount</Typography>
                  <Typography variant="body1">${claim.ClaimAmount?.toLocaleString()}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2" color="textSecondary">Filed Date</Typography>
                  <Typography variant="body1">{new Date(claim.ClaimDate).toLocaleDateString()}</Typography>
                </Grid>
                <Grid item xs={12}>
                  <Typography variant="body2" color="textSecondary">Reason</Typography>
                  <Typography variant="body1">{claim.ClaimReason}</Typography>
                </Grid>
                <Grid item xs={12}>
                  <Typography variant="body2" color="textSecondary">Documents Required</Typography>
                  <Typography variant="body1">{claim.DocumentsRequired}</Typography>
                </Grid>
                {claim.DocumentsSubmitted && (
                  <Grid item xs={12}>
                    <Typography variant="body2" color="textSecondary">Documents Submitted</Typography>
                    <Typography variant="body1">{claim.DocumentsSubmitted}</Typography>
                  </Grid>
                )}
                {claim.ReviewerComments && (
                  <Grid item xs={12}>
                    <Typography variant="body2" color="textSecondary">Reviewer Comments</Typography>
                    <Typography variant="body1">{claim.ReviewerComments}</Typography>
                  </Grid>
                )}
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        {/* Policy Information */}
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Related Policy
              </Typography>
              {claim.PolicyNumber && (
                <>
                  <Typography variant="body2" color="textSecondary">Policy Number</Typography>
                  <Typography variant="body1" gutterBottom>{claim.PolicyNumberolicyNumber}</Typography>
                  <Typography variant="body2" color="textSecondary">Policy Type</Typography>
                  <Typography variant="body1" gutterBottom>{claim.PolicyType}</Typography>
                  <Typography variant="body2" color="textSecondary">Coverage Amount</Typography>
                  <Typography variant="body1">${claim.CoverageAmount?.toLocaleString()}</Typography>
                  <Button
                    variant="outlined"
                    size="small"
                    sx={{ mt: 2 }}
                    onClick={() => navigate(`/policies/${claim.PolicyID}`)}
                  >
                    View Policy
                  </Button>
                </>
              )}
            </CardContent>
          </Card>

          {/* Document Upload */}
          {(claim.claimStatus === 'Submitted' || claim.claimStatus === 'Under Review') && (
            <Card sx={{ mt: 2 }}>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Upload Documents
                </Typography>
                <Button
                  variant="contained"
                  startIcon={<UploadIcon />}
                  onClick={() => setUploadDialog(true)}
                  fullWidth
                >
                  Upload Additional Documents
                </Button>
              </CardContent>
            </Card>
          )}
        </Grid>
      </Grid>

      {/* Document Upload Dialog */}
      <Dialog open={uploadDialog} onClose={() => setUploadDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Upload Documents</DialogTitle>
        <DialogContent>
          <TextField
            label="Note (optional)"
            value={uploadNote}
            onChange={(e) => setUploadNote(e.target.value)}
            fullWidth
            margin="normal"
            multiline
            rows={3}
            placeholder="Add a note about the documents you're uploading"
          />
          <Box mt={2}>
            <input
              accept="image/*,.pdf,.doc,.docx"
              style={{ display: 'none' }}
              id="file-upload"
              multiple
              type="file"
              onChange={handleFileUpload}
            />
            <label htmlFor="file-upload">
              <Button variant="outlined" component="span" fullWidth>
                Choose Files
              </Button>
            </label>
            <Typography variant="caption" display="block" sx={{ mt: 1 }}>
              Accepted formats: Images, PDF, DOC, DOCX (Max 5MB each)
            </Typography>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setUploadDialog(false)}>Cancel</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default ClaimDetails;
