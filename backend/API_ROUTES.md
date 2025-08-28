# Policy Management Backend API

This document provides an overview of all the implemented API routes for the Life Insurance Policy Management system.

## Base URL
```
http://localhost:3001
```

## Authentication
All routes (except `/auth/login` and `/auth/register`) require a Bearer token in the Authorization header:
```
Authorization: Bearer <your-jwt-token>
```

## Available Routes

### 🔐 Authentication (`/auth`)
- `POST /auth/login` - User login
- `POST /auth/register` - User registration
- `GET /auth/verify` - Verify JWT token

### 📋 Policies (`/policies`)
- `GET /policies` - Get all policies for user (with filters)
- `GET /policies/:id` - Get policy details by ID
- `GET /policies/:id/premiums` - Get premium history for a policy
- `GET /policies/:id/riders` - Get riders for a policy
- `POST /policies` - Create new policy (Admin/Agent only)

### 💰 Premium (`/premium`)
- `POST /premium/payment` - Process premium payment
- `GET /premium/history/:policyId` - Get premium payment history
- `GET /premium/upcoming` - Get upcoming premium payments

### 📝 Claims (`/claims`)
- `GET /claims` - Get all claims for user (with filters)
- `GET /claims/:id` - Get claim details by ID
- `POST /claims` - Submit new claim
- `POST /claims/:id/documents` - Upload documents for claim
- `PUT /claims/:id` - Update claim status (Admin/Agent only)

### 🎫 Service Requests (`/service-requests`)
- `GET /service-requests` - Get all service requests for user
- `GET /service-requests/:id` - Get service request details
- `POST /service-requests` - Create new service request
- `PUT /service-requests/:id` - Update service request (Admin/Agent only)

### 🔔 Notifications (`/notifications`)
- `GET /notifications` - Get all notifications for user
- `GET /notifications/unread-count` - Get count of unread notifications
- `PUT /notifications/:id/read` - Mark notification as read
- `PUT /notifications/read-all` - Mark all notifications as read
- `POST /notifications` - Create notification (Admin/Agent only)

### 📊 Dashboard (`/dashboard`)
- `GET /dashboard` - Get dashboard data (policies, premiums, claims stats)
- `GET /dashboard/summary` - Get summary statistics for charts

### 🏥 Health Check
- `GET /health` - Server health check and database status

### 📚 API Documentation
- `GET /api-docs` - Swagger UI documentation

## Role-Based Access Control

### User Role
- Can view and manage their own policies, claims, and service requests
- Can make premium payments
- Can submit claims and service requests

### Agent Role
- Can view policies they are assigned to
- Can view and update claims for their assigned policies
- Can create new policies
- Can update service requests

### Admin Role
- Full access to all data and operations
- Can manage users, policies, claims, and service requests
- Can create notifications

## Query Parameters

### Policies
- `status` - Filter by policy status (Active, Lapsed, Pending)
- `type` - Filter by policy type (Term Life, Whole Life, etc.)

### Claims
- `status` - Filter by claim status (Submitted, Under Review, Approved, Rejected)
- `type` - Filter by claim type

### Service Requests
- `status` - Filter by request status (Pending, In Progress, Completed, Cancelled)
- `type` - Filter by request type

### Notifications
- `isRead` - Filter by read status (true/false)
- `type` - Filter by notification type
- `limit` - Limit number of results

## Response Format

All API responses follow this format:

```json
{
  "success": boolean,
  "message": string,
  "data": object | array (optional),
  "errors": array (optional, for validation errors)
}
```

## Error Handling

The API includes comprehensive error handling for:
- Authentication errors (401)
- Authorization errors (403)
- Validation errors (400)
- Not found errors (404)
- Database errors (503)
- General server errors (500)

## Security Features

- JWT-based authentication
- Role-based authorization
- Rate limiting (100 requests per 15 minutes)
- CORS protection
- Helmet security headers
- Input validation and sanitization
- Audit logging for sensitive operations

## Database Integration

The API integrates with SQL Server and includes:
- Connection pooling
- Transaction support
- Parameterized queries to prevent SQL injection
- Error handling for database operations
- Health checks for database connectivity

## Logging and Monitoring

- Request/response logging with Morgan
- Audit logs for data changes
- Health check endpoint
- Error tracking and reporting

## Development Features

- Swagger documentation at `/api-docs`
- Development-specific error details
- Hot reload support
- Environment-based configuration

## Sample Usage

### Login
```bash
curl -X POST http://localhost:3001/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "john.doe@email.com", "password": "password123"}'
```

### Get Policies
```bash
curl -X GET http://localhost:3001/policies \
  -H "Authorization: Bearer <your-token>"
```

### Submit Claim
```bash
curl -X POST http://localhost:3001/claims \
  -H "Authorization: Bearer <your-token>" \
  -H "Content-Type: application/json" \
  -d '{
    "policyId": 1,
    "claimType": "Partial Withdrawal",
    "claimAmount": 25000,
    "claimReason": "Emergency medical expenses"
  }'
```

### Make Premium Payment
```bash
curl -X POST http://localhost:3001/premium/payment \
  -H "Authorization: Bearer <your-token>" \
  -H "Content-Type: application/json" \
  -d '{
    "policyId": 1,
    "amount": 150,
    "paymentMethod": "Credit Card",
    "cardDetails": {
      "cardNumber": "4111111111111111",
      "expiryDate": "12/25",
      "cvv": "123",
      "cardholderName": "John Doe"
    }
  }'
```

For complete API documentation with request/response schemas, visit the Swagger UI at `/api-docs` when the server is running.
