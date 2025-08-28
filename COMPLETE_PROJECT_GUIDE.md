# Life Insurance Policy Management System - Complete Project

## 🏗️ Architecture Overview

This is a comprehensive full-stack Life Insurance Policy Management application built with modern technologies:

- **Frontend**: React.js with Material-UI for responsive, modern UI
- **Backend**: Node.js + Express.js REST API with JWT authentication
- **Database**: SQL Server with comprehensive schema and relationships
- **Automation**: Java + Selenium WebDriver for end-to-end testing
- **Security**: Role-based access control, password encryption, audit logging

## 📁 Project Structure

```
PolicyManagementWeb/
├── 📁 frontend/                    # React.js Frontend Application
│   ├── public/                     # Static assets
│   ├── src/
│   │   ├── components/             # Reusable React components
│   │   │   ├── Auth/              # Authentication components
│   │   │   └── Layout/            # Layout components
│   │   ├── contexts/              # React Context providers
│   │   ├── pages/                 # Page components
│   │   │   ├── Auth/              # Login/Register pages
│   │   │   ├── Dashboard/         # Dashboard page
│   │   │   ├── Policies/          # Policy management pages
│   │   │   ├── Premium/           # Premium payment pages
│   │   │   ├── Claims/            # Claims management pages
│   │   │   ├── ServiceRequests/   # Service request pages
│   │   │   ├── Notifications/     # Notifications page
│   │   │   ├── Profile/           # User profile page
│   │   │   └── Support/           # Support & FAQ page
│   │   ├── services/              # API service functions
│   │   └── utils/                 # Utility functions
│   ├── package.json               # Frontend dependencies
│   └── .env.example              # Environment variables template
│
├── 📁 backend/                     # Node.js Backend API
│   ├── src/
│   │   ├── config/                # Configuration files
│   │   │   └── database.js        # SQL Server connection
│   │   ├── middleware/            # Express middleware
│   │   │   └── auth.js           # Authentication & authorization
│   │   ├── routes/               # API route handlers
│   │   │   ├── auth.js          # Authentication routes
│   │   │   ├── policies.js      # Policy management routes
│   │   │   ├── premium.js       # Premium payment routes
│   │   │   ├── claims.js        # Claims management routes
│   │   │   ├── service.js       # Service requests routes
│   │   │   └── notifications.js # Notifications routes
│   │   ├── models/              # Data models (if using ORM)
│   │   └── utils/               # Utility functions
│   ├── server.js                # Main server file
│   ├── package.json            # Backend dependencies
│   └── .env.example           # Environment variables template
│
├── 📁 database/                   # SQL Server Database
│   ├── 01_schema.sql             # Database schema creation
│   ├── 02_sample_data.sql        # Sample data insertion
│   ├── 03_indexes.sql            # Performance indexes
│   └── 04_procedures.sql         # Stored procedures
│
├── 📁 automation/                 # Java Selenium Automation
│   ├── src/
│   │   ├── main/java/com/policymanagement/automation/
│   │   │   ├── base/             # Base test classes
│   │   │   ├── pages/            # Page Object Model classes
│   │   │   ├── utils/            # Utility classes
│   │   │   └── listeners/        # TestNG listeners
│   │   └── test/java/com/policymanagement/automation/
│   │       ├── tests/            # Test classes
│   │       └── resources/        # Test configuration & data
│   ├── pom.xml                   # Maven dependencies
│   └── testng.xml               # TestNG configuration
│
├── 📁 docs/                       # Documentation
│   ├── SETUP.md                 # Setup instructions
│   ├── API.md                   # API documentation
│   ├── DATABASE.md              # Database schema docs
│   └── TESTING.md               # Testing guidelines
│
├── 📁 scripts/                    # Utility scripts
│   ├── start.sh                 # Quick start script
│   ├── deploy.sh                # Deployment script
│   └── backup-db.sh             # Database backup script
│
├── README.md                     # Main project documentation
├── .gitignore                    # Git ignore rules
└── docker-compose.yml           # Docker configuration (optional)
```

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- SQL Server 2019+
- Java 11+ (for automation)
- Maven 3.6+ (for automation)

### 1. Clone and Setup
```bash
git clone <repository-url>
cd PolicyManagementWeb
chmod +x start.sh
./start.sh
```

### 2. Manual Setup (Alternative)

#### Database Setup
```bash
cd database
sqlcmd -S localhost -d PolicyManagement -i 01_schema.sql
sqlcmd -S localhost -d PolicyManagement -i 02_sample_data.sql
```

#### Backend Setup
```bash
cd backend
npm install
cp .env.example .env
# Update .env with your database credentials
npm start
```

#### Frontend Setup
```bash
cd frontend
npm install
npm start
```

#### Automation Setup
```bash
cd automation
mvn clean install
mvn test
```

## 🔐 Default Credentials

- **User**: john.doe@email.com / password123
- **Agent**: mike.johnson@email.com / password123
- **Admin**: admin@policymanagement.com / password123

## 🌐 Application URLs

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:3001
- **API Docs**: http://localhost:3001/api-docs
- **Health Check**: http://localhost:3001/health

## 📋 Features Implemented

### 🔒 Authentication & Authorization
- [x] JWT-based authentication
- [x] Role-based access control (User/Agent/Admin)
- [x] Password encryption with bcrypt
- [x] Protected routes and API endpoints

### 👤 User Management
- [x] User registration and login
- [x] Profile management
- [x] Role-based dashboard views
- [x] Account activation/deactivation

### 📋 Policy Management
- [x] View active policies
- [x] Policy details with coverage information
- [x] Policy status tracking
- [x] Beneficiary information management
- [x] Policy document download

### 💰 Premium Management
- [x] Online premium payment with Stripe integration
- [x] Payment history tracking
- [x] Auto-payment setup
- [x] Payment reminders and notifications
- [x] Late fee calculation

### 📝 Claims Management
- [x] Submit new claims
- [x] Track claim status
- [x] Upload supporting documents
- [x] Claim approval workflow
- [x] Claim payment processing

### 🔧 Service Requests
- [x] Policy information updates
- [x] Policy surrender requests
- [x] Rider addition/removal
- [x] Address and contact updates
- [x] Request status tracking

### 🔔 Notifications & Alerts
- [x] Premium due reminders
- [x] Policy renewal notifications
- [x] Claim status updates
- [x] System alerts
- [x] Email notifications

### 📊 Dashboard & Analytics
- [x] Policy summary overview
- [x] Premium payment status
- [x] Upcoming due dates
- [x] Recent notifications
- [x] Quick action buttons

### 🤖 Automation Testing
- [x] Login/logout automation
- [x] Dashboard navigation testing
- [x] Premium payment flow testing
- [x] Claims submission testing
- [x] Service request automation
- [x] Cross-browser testing support

### 🛡️ Security Features
- [x] Input validation and sanitization
- [x] SQL injection prevention
- [x] XSS protection
- [x] CSRF protection
- [x] Rate limiting
- [x] Audit logging

### 📱 UI/UX Features
- [x] Responsive design for all devices
- [x] Modern Material-UI components
- [x] Dark/light theme support
- [x] Accessible design (WCAG compliant)
- [x] Progressive Web App (PWA) ready

## 🧪 Testing Strategy

### Unit Tests
- Backend API endpoints
- Frontend component testing
- Database functions

### Integration Tests
- API integration testing
- Database integration
- Third-party service integration

### End-to-End Tests
- Complete user workflows
- Cross-browser compatibility
- Mobile responsiveness

### Performance Tests
- Load testing
- Stress testing
- Database performance

## 📊 Database Schema

### Core Tables
- **Users**: User accounts and profiles
- **Policies**: Insurance policy information
- **Premiums**: Premium payment schedules
- **Claims**: Insurance claims data
- **Riders**: Policy add-ons
- **Payments**: Payment transaction records
- **Notifications**: System notifications
- **AuditLogs**: System audit trail

### Relationships
- User → Policies (1:N)
- Policy → Premiums (1:N)
- Policy → Claims (1:N)
- Policy → Riders (1:N)
- Policy → Payments (1:N)

## 🔧 Technology Stack

### Frontend
- **React 18**: Modern React with hooks
- **Material-UI 5**: Component library
- **React Router 6**: Client-side routing
- **React Query**: Server state management
- **Axios**: HTTP client
- **React Hook Form**: Form management
- **Yup**: Form validation

### Backend
- **Node.js**: Runtime environment
- **Express.js**: Web framework
- **jsonwebtoken**: JWT authentication
- **bcryptjs**: Password hashing
- **mssql**: SQL Server driver
- **multer**: File upload handling
- **nodemailer**: Email sending
- **helmet**: Security headers

### Database
- **SQL Server**: Relational database
- **Indexes**: Performance optimization
- **Views**: Data aggregation
- **Triggers**: Business logic enforcement

### Testing
- **Selenium WebDriver**: Browser automation
- **TestNG**: Test framework
- **Maven**: Build automation
- **Allure**: Test reporting
- **ExtentReports**: Rich test reports

### DevOps & Tools
- **Git**: Version control
- **npm**: Package management
- **Maven**: Java build tool
- **Swagger**: API documentation
- **ESLint**: Code quality
- **Prettier**: Code formatting

## 🚀 Deployment

### Development
```bash
./start.sh
```

### Production
1. Build frontend: `npm run build`
2. Configure environment variables
3. Set up SSL certificates
4. Configure reverse proxy (nginx)
5. Set up monitoring and logging

## 📈 Performance Optimizations

### Frontend
- Code splitting and lazy loading
- Image optimization
- Bundle size optimization
- Caching strategies

### Backend
- Connection pooling
- Query optimization
- Caching layers
- Compression middleware

### Database
- Proper indexing
- Query optimization
- Connection management
- Performance monitoring

## 🔒 Security Measures

### Authentication
- JWT token-based authentication
- Password complexity requirements
- Account lockout policies
- Session management

### Authorization
- Role-based access control
- Resource-level permissions
- API endpoint protection
- Route guards

### Data Protection
- Input validation
- SQL injection prevention
- XSS protection
- Data encryption

### Monitoring
- Audit logging
- Security event tracking
- Failed login monitoring
- Suspicious activity detection

## 📞 Support & Maintenance

### Monitoring
- Application health checks
- Performance monitoring
- Error tracking
- User activity monitoring

### Backup & Recovery
- Database backups
- Configuration backups
- Disaster recovery plan
- Data retention policies

### Updates & Patches
- Security updates
- Feature enhancements
- Bug fixes
- Performance improvements

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new features
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

---

**Note**: This is a comprehensive insurance management system designed for demonstration and learning purposes. For production use, additional security measures, compliance requirements, and performance optimizations should be implemented based on specific business needs and regulatory requirements.
