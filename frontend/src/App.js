import React, { Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Box, CircularProgress } from '@mui/material';
import { useAuth } from './contexts/AuthContext';
import Layout from './components/Layout/Layout';
import ProtectedRoute from './components/Auth/ProtectedRoute';

// Lazy load pages for better performance
const Login = React.lazy(() => import('./pages/Auth/Login'));
const Register = React.lazy(() => import('./pages/Auth/Register'));
const Dashboard = React.lazy(() => import('./pages/Dashboard/Dashboard'));
const Policies = React.lazy(() => import('./pages/Policies/Policies'));
const PolicyDetails = React.lazy(() => import('./pages/Policies/PolicyDetails'));
const PremiumPayment = React.lazy(() => import('./pages/Premium/PremiumPayment'));
const Claims = React.lazy(() => import('./pages/Claims/Claims'));
const ClaimDetails = React.lazy(() => import('./pages/Claims/ClaimDetails'));
const ServiceRequests = React.lazy(() => import('./pages/ServiceRequests/ServiceRequests'));
const Notifications = React.lazy(() => import('./pages/Notifications/Notifications'));
const Profile = React.lazy(() => import('./pages/Profile/Profile'));
const Support = React.lazy(() => import('./pages/Support/Support'));

// Loading component
const LoadingFallback = () => (
  <Box
    display="flex"
    justifyContent="center"
    alignItems="center"
    minHeight="60vh"
  >
    <CircularProgress />
  </Box>
);

function App() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <LoadingFallback />;
  }

  return (
    <div className="App">
      <Suspense fallback={<LoadingFallback />}>
        <Routes>
          {/* Public routes */}
          <Route
            path="/login"
            element={
              !isAuthenticated ? <Login /> : <Navigate to="/dashboard" replace />
            }
          />
          <Route
            path="/register"
            element={
              !isAuthenticated ? <Register /> : <Navigate to="/dashboard" replace />
            }
          />

          {/* Protected routes */}
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="policies" element={<Policies />} />
            <Route path="policies/:id" element={<PolicyDetails />} />
            <Route path="premium/payment" element={<PremiumPayment />} />
            <Route path="premium/payment/:policyId" element={<PremiumPayment />} />
            <Route path="claims" element={<Claims />} />
            <Route path="claims/:id" element={<ClaimDetails />} />
            <Route path="service-requests" element={<ServiceRequests />} />
            <Route path="notifications" element={<Notifications />} />
            <Route path="profile" element={<Profile />} />
            <Route path="support" element={<Support />} />
          </Route>

          {/* Fallback route */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </Suspense>
    </div>
  );
}

export default App;
