# Life Insurance Policy Management System - Setup Guide

## Prerequisites

### Software Requirements
- **Node.js**: Version 18.x or higher
- **npm**: Version 8.x or higher
- **SQL Server**: Version 2019 or higher
- **Java**: Version 11 or higher
- **Maven**: Version 3.6 or higher
- **Chrome Browser**: Latest version (for automation testing)

### System Requirements
- **RAM**: Minimum 8GB, Recommended 16GB
- **Storage**: Minimum 5GB free space
- **OS**: Windows 10/11, macOS 10.15+, or Ubuntu 18.04+

## Installation Steps

### 1. Clone the Repository
```bash
git clone https://github.com/your-username/PolicyManagementWeb.git
cd PolicyManagementWeb
```

### 2. Database Setup

#### SQL Server Configuration
1. Install SQL Server 2019 or higher
2. Create a new database named `PolicyManagement`
3. Create a SQL Server user with appropriate permissions

#### Run Database Scripts
```bash
# Navigate to database directory
cd database

# Create schema (update connection details in the script)
sqlcmd -S your_server_name -d PolicyManagement -U your_username -P your_password -i 01_schema.sql

# Insert sample data
sqlcmd -S your_server_name -d PolicyManagement -U your_username -P your_password -i 02_sample_data.sql
```

### 3. Backend Setup

```bash
# Navigate to backend directory
cd backend

# Install dependencies
npm install

# Create environment file
cp .env.example .env

# Update .env file with your database credentials
# DB_SERVER=your_server_name
# DB_NAME=PolicyManagement
# DB_USER=your_username
# DB_PASSWORD=your_password
# JWT_SECRET=your_super_secret_key

# Start the backend server
npm start
```

The backend server will start on `http://localhost:3001`

### 4. Frontend Setup

```bash
# Navigate to frontend directory (in a new terminal)
cd frontend

# Install dependencies
npm install

# Start the development server
npm start
```

The frontend application will start on `http://localhost:3000`

### 5. Automation Setup

```bash
# Navigate to automation directory
cd automation

# Install dependencies and run tests
mvn clean install

# Run all tests
mvn test

# Run specific test suite
mvn test -Dgroups=smoke
mvn test -Dgroups=regression
```

## Configuration

### Backend Environment Variables

Create a `.env` file in the backend directory:

```env
# Database Configuration
DB_SERVER=localhost
DB_NAME=PolicyManagement
DB_USER=your_username
DB_PASSWORD=your_password
DB_PORT=1433
DB_ENCRYPT=true
DB_TRUST_SERVER_CERTIFICATE=true

# JWT Configuration
JWT_SECRET=your_super_secret_jwt_key_here_make_it_very_long_and_complex
JWT_EXPIRES_IN=24h

# Server Configuration
PORT=3001
NODE_ENV=development

# Payment Gateway (Stripe)
STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key_here
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret_here

# Email Configuration
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASSWORD=your_app_password
EMAIL_FROM=noreply@policymanagement.com

# CORS Configuration
CORS_ORIGIN=http://localhost:3000
```

### Frontend Environment Variables

Create a `.env` file in the frontend directory:

```env
REACT_APP_API_URL=http://localhost:3001
REACT_APP_STRIPE_PUBLISHABLE_KEY=pk_test_your_stripe_publishable_key_here
REACT_APP_ENVIRONMENT=development
```

### Automation Configuration

Update `config.properties` in `automation/src/test/resources/`:

```properties
app.base.url=http://localhost:3000
app.api.url=http://localhost:3001
browser.name=chrome
browser.headless=false
test.user.email=john.doe@email.com
test.user.password=password123
```

## Verification

### 1. Verify Database Connection
```bash
# Check if tables are created
sqlcmd -S your_server -d PolicyManagement -Q "SELECT COUNT(*) FROM Users"
```

### 2. Verify Backend API
```bash
# Test health endpoint
curl http://localhost:3001/health

# Test API documentation
# Open http://localhost:3001/api-docs in browser
```

### 3. Verify Frontend
- Open `http://localhost:3000` in browser
- Should see the login page
- Try logging in with sample user credentials

### 4. Verify Automation
```bash
cd automation
mvn test -Dtest=LoginTest#testValidLogin
```

## Troubleshooting

### Common Issues

#### Database Connection Issues
- Verify SQL Server is running
- Check firewall settings
- Ensure TCP/IP is enabled in SQL Server Configuration Manager
- Verify connection string parameters

#### Backend Issues
- Check if all npm packages are installed
- Verify environment variables are set correctly
- Check database connectivity
- Review server logs for errors

#### Frontend Issues
- Clear browser cache and cookies
- Verify backend API is running
- Check console for JavaScript errors
- Ensure all npm dependencies are installed

#### Automation Issues
- Verify Chrome browser is installed
- Check if frontend application is running
- Update ChromeDriver if needed
- Review test logs for specific errors

### Log Locations
- **Backend**: Console output and log files in `/logs` directory
- **Frontend**: Browser console and developer tools
- **Automation**: TestNG reports in `/target/surefire-reports`

## Default User Credentials

### Sample Users (from database seed)
- **User**: john.doe@email.com / password123
- **Agent**: mike.johnson@email.com / password123  
- **Admin**: admin@policymanagement.com / password123

### Test Accounts
- All passwords are hashed using bcrypt
- Default test data includes policies, premiums, and claims

## Next Steps

1. **Security**: Update all default passwords and secrets
2. **SSL**: Configure HTTPS for production
3. **Database**: Set up proper database backups
4. **Monitoring**: Implement application monitoring
5. **CI/CD**: Set up automated deployment pipeline

## Support

For technical support or questions:
- Review the API documentation at `http://localhost:3001/api-docs`
- Check the troubleshooting section above
- Review log files for detailed error information
- Contact the development team

## Performance Optimization

### Frontend
- Use `npm run build` for production builds
- Implement code splitting and lazy loading
- Optimize images and assets

### Backend
- Configure connection pooling
- Implement caching strategies
- Use compression middleware

### Database
- Create appropriate indexes
- Optimize queries
- Set up read replicas for scaling
