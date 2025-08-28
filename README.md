# Life Insurance Policy Management System

A comprehensive full-stack Life Insurance Policy Management application for inforce policies.

## Architecture

- **Frontend**: React.js with modern responsive design
- **Backend**: Node.js with Express.js REST API
- **Database**: SQL Server with comprehensive schema
- **Automation**: Java + Selenium WebDriver for automated testing
- **Security**: JWT authentication, role-based access, encryption

## Project Structure

```
PolicyManagementWeb/
├── frontend/          # React.js application
├── backend/           # Node.js + Express API server
├── automation/        # Java + Selenium test automation
├── database/          # SQL Server scripts and documentation
└── docs/             # API and system documentation
```

## Features

### For Policyholders
- View policy details and documents
- Pay premiums online with payment gateway integration
- Submit and track claims
- Request policy services (updates, surrender, riders)
- Receive notifications and alerts
- Access support and FAQ

### For Agents/Admins
- Manage multiple policies
- Process claims and service requests
- Generate reports
- Audit trail management
- User management

## Quick Start

### Prerequisites
- Node.js 18+ and npm
- SQL Server 2019+
- Java 11+ and Maven
- Chrome browser (for automation)

### Setup Instructions

1. **Database Setup**
   ```bash
   # Run SQL scripts in order
   sqlcmd -S your_server -d PolicyManagement -i database/01_schema.sql
   sqlcmd -S your_server -d PolicyManagement -i database/02_sample_data.sql
   ```

2. **Backend Setup**
   ```bash
   cd backend
   npm install
   cp .env.example .env
   # Update .env with your database connection
   npm start
   ```

3. **Frontend Setup**
   ```bash
   cd frontend
   npm install
   npm start
   ```

4. **Automation Setup**
   ```bash
   cd automation
   mvn clean install
   mvn test
   ```

## Environment Variables

### Backend (.env)
```
DB_SERVER=localhost
DB_NAME=PolicyManagement
DB_USER=your_username
DB_PASSWORD=your_password
JWT_SECRET=your_jwt_secret
PAYMENT_GATEWAY_KEY=your_payment_key
```

## API Documentation

The REST API documentation is available at `http://localhost:3001/api-docs` when the backend server is running.

## Testing

- **Unit Tests**: `npm test` in backend and frontend directories
- **Integration Tests**: `mvn test` in automation directory
- **End-to-End Tests**: Selenium automation suite

## Security Features

- Password hashing with bcrypt
- JWT token-based authentication
- Role-based access control (User/Agent/Admin)
- Data encryption for sensitive information
- HTTPS enforcement
- Comprehensive audit logging

## Compliance

- Audit trail for all policy changes
- Data retention policies
- Privacy protection measures
- Regulatory compliance features

## License

MIT License - see LICENSE file for details
