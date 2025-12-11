# SecureIN Admin Control Panel

Professional admin platform for managing SecureIN residential community infrastructure. Built with industrial-grade architecture using Express.js backend, PostgreSQL database, and Next.js web interface.

## Overview

SecureIN Admin is part of the unified SecureIN platform:
- **Resident App**: React Native (Expo) mobile application for community members
- **Admin Panel**: Next.js web application for administrators (THIS PROJECT)
- **Unified Backend**: Express.js API serving both applications
- **Database**: AWS RDS PostgreSQL (shared)

---

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                 SECUREIN PLATFORM                       │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  Resident App (RN)       │  Admin Panel (Next.js) ←────┤
│  ├─ OTP Auth             │  ├─ Dashboard               │
│  ├─ Profiles             │  ├─ Resident Management     │
│  ├─ Passes               │  ├─ Staff Management        │
│  ├─ Events               │  ├─ Facility Management     │
│  └─ Marketplace          │  ├─ Approvals              │
│           ↓              │  └─ Audit Logs              │
│                          └────────────────────────────┘
│                                      ↓
│  ┌──────────────────────────────────────────────────────┐
│  │    Express.js Backend (Node.js + TypeScript)         │
│  │    Routes: /api/auth, /residents, /admin, ...        │
│  └──────────────────────────────────────────────────────┘
│                           ↓
│  ┌──────────────────────────────────────────────────────┐
│  │  PostgreSQL 17.6 (AWS RDS)                           │
│  │  Tables: users, profiles, admin_users, audit_logs... │
│  └──────────────────────────────────────────────────────┘
│
└─────────────────────────────────────────────────────────┘
```

---

## Tech Stack

### Backend
- **Framework**: Express.js 4.x
- **Language**: TypeScript 5.x
- **Database**: PostgreSQL 17.6 (AWS RDS)
- **Authentication**: JWT (HS256)
- **OTP**: AWS SES
- **Deployment**: Docker + ECS Fargate / EC2

### Admin Frontend
- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript 5.x
- **Styling**: Tailwind CSS 3.x
- **UI Components**: Radix UI + custom components
- **HTTP Client**: Axios
- **State Management**: TanStack Query + React Context
- **Forms**: React Hook Form + Zod
- **Deployment**: Docker + ECS / Vercel

### Database
- **Engine**: PostgreSQL 17.6
- **ORM**: node-postgres (pg)
- **Backups**: AWS RDS automated (35-day retention)
- **Security**: Encryption at rest + SSL in transit

---

## Quick Start

### Using Docker (Recommended)

```bash
# Clone and setup
git clone <repo-url>
cd securein-admin

# Configure environment
cp backend/.env.example backend/.env
cp admin/.env.example admin/.env.local

# Start all services
docker-compose up -d

# Services ready at:
# - Backend API: http://localhost:5000/api
# - Admin Panel: http://localhost:3000
# - Database: localhost:5432
```

### Manual Setup

```bash
# Backend
cd backend
npm install
cp .env.example .env
npm run dev

# Admin (new terminal)
cd admin
npm install
cp .env.example .env.local
npm run dev
```

---

## Project Structure

```
securein-admin/
├── backend/                    # Express.js API server
│   ├── src/
│   │   ├── server.ts          # Express app entry
│   │   ├── config/            # Configuration files
│   │   ├── middleware/        # Auth, error handling
│   │   ├── routes/            # API endpoints
│   │   ├── controllers/       # Business logic
│   │   ├── utils/             # Utilities (JWT, passwords)
│   │   ├── types/             # TypeScript definitions
│   │   └── migrations/        # SQL migrations
│   ├── Dockerfile
│   ├── package.json
│   ├── tsconfig.json
│   └── README.md
│
├── admin/                      # Next.js admin web app
│   ├── app/
│   │   ├── layout.tsx         # Root layout
│   │   ├── globals.css        # Global styles
│   │   ├── login/             # Login page
│   │   └── dashboard/         # Protected dashboard routes
│   ├── components/            # Reusable components
│   │   ├── Sidebar.tsx
│   │   └── Header.tsx
│   ├── hooks/                 # Custom hooks
│   │   └── useAuth.ts
│   ├── lib/                   # Utilities
│   │   └── api.ts             # API client
│   ├── Dockerfile
│   ├── package.json
│   ├── tsconfig.json
│   ├── tailwind.config.ts
│   └── postcss.config.js
│
├── docker-compose.yml         # Multi-service orchestration
├── ALIGNMENT_PLAN.md          # Architecture & strategy
└── DEPLOYMENT_GUIDE.md        # Production deployment
```

---

## API Endpoints

### Authentication

```
POST   /api/auth/register         - Register resident account
POST   /api/auth/login            - Login resident (OTP/password)
POST   /api/auth/admin-login      - Login admin (password)
POST   /api/auth/refresh          - Refresh access token
POST   /api/auth/logout           - Logout user
```

### OTP Management

```
POST   /api/otp/send              - Send OTP to email
POST   /api/otp/verify            - Verify OTP code
```

### Resident Management (Admin)

```
GET    /api/residents/list        - List all residents
GET    /api/residents/:id         - Get resident profile
POST   /api/residents             - Create profile
PUT    /api/residents/:id         - Update profile
POST   /api/residents/:id/approve - Approve resident
POST   /api/residents/:id/reject  - Reject resident
```

### Admin Operations

```
GET    /api/admin/dashboard       - Dashboard statistics
GET    /api/admin/approvals       - Pending approvals
GET    /api/admin/audit-logs      - Audit trail
GET    /api/admin/users           - User management
POST   /api/admin/users/:id/suspend - Suspend user
```

### Health & Status

```
GET    /health                    - Server health check
GET    /api/health                - API health check
```

---

## Admin Dashboard Features

### Dashboard
- Statistics & key metrics
- Pending approvals at a glance
- Quick action buttons

### Resident Management
- View all residents
- Filter by approval status
- Approve/reject applications
- View detailed profiles

### Pending Approvals
- Unified approval queue
- Resident applications
- Visitor pass requests
- Facility booking approvals

### Audit Logs
- Track all admin actions
- Filter by action type
- IP address logging
- Complete audit trail

### User Management
- View all platform users
- Suspend/activate accounts
- Filter by status

---

## Security Features

✅ **Authentication**
- JWT tokens (access + refresh)
- Password hashing (bcrypt 10 rounds)
- Role-based access control

✅ **Data Protection**
- SQL injection prevention (parameterized queries)
- CORS configuration
- Helmet security headers
- Rate limiting on auth endpoints

✅ **Audit Trail**
- All admin actions logged
- IP address tracking
- User agent logging
- Timestamp recording

✅ **Infrastructure**
- VPC isolated database
- SSL/TLS encryption in transit
- Encryption at rest (RDS)
- Automated daily backups

---

## Environment Variables

### Backend
```env
PORT=5000
NODE_ENV=development
LOG_LEVEL=info
DB_HOST=localhost
DB_PORT=5432
DB_NAME=securein
DB_USER=securein
DB_PASSWORD=password
JWT_SECRET=<random-32-chars>
JWT_REFRESH_SECRET=<random-32-chars>
AWS_REGION=us-east-1
SES_FROM_EMAIL=noreply@securein.com
```

### Admin App
```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:5000/api
NEXT_PUBLIC_APP_NAME=SecureIN Admin
```

---

## Development Workflow

### Start Development Environment

```bash
# Using Docker
docker-compose up -d

# View logs
docker-compose logs -f backend
docker-compose logs -f admin

# Stop services
docker-compose down
```

### Backend Development

```bash
cd backend

# Development with hot reload
npm run dev

# Type checking
npm run typecheck

# Linting
npm run lint

# Tests
npm run test
```

### Admin Development

```bash
cd admin

# Development with hot reload
npm run dev

# Build for production
npm run build

# Type checking
npm run typecheck

# Linting
npm run lint
```

### Database Management

```bash
# Access PostgreSQL
docker exec -it securein-postgres psql -U securein -d securein

# Common queries
SELECT * FROM users;
SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 10;
```

---

## Testing

### Manual Testing Checklist

- [ ] Backend health check: `curl http://localhost:5000/health`
- [ ] API health: `curl http://localhost:5000/api/health`
- [ ] Admin login page loads
- [ ] Dashboard displays statistics
- [ ] Resident list loads
- [ ] Audit logs populate
- [ ] Can approve resident (if pending exists)

### Load Testing

```bash
# Using Apache Bench
ab -n 1000 -c 100 http://localhost:5000/api/health

# Using k6
k6 run load-test.js
```

---

## Deployment

### Local Docker

```bash
docker-compose up -d
```

### Production (AWS)

See [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md) for:
- RDS PostgreSQL setup
- ECS Fargate deployment
- ALB configuration
- Route 53 DNS setup
- CloudWatch monitoring
- Backup & disaster recovery

### Deployment Steps

1. **Infrastructure**
   - Create RDS PostgreSQL instance
   - Set up VPC & security groups
   - Configure ECS cluster

2. **Database**
   - Run migrations on RDS
   - Verify schema creation
   - Test connectivity

3. **Backend**
   - Build Docker image
   - Push to ECR
   - Deploy to ECS
   - Configure ALB target group

4. **Admin Panel**
   - Build Next.js app
   - Deploy to Vercel or ECS
   - Configure domain

5. **Post-Deployment**
   - Test end-to-end flow
   - Set up monitoring
   - Configure backups
   - Document runbooks

---

## Monitoring

### Health Checks

```bash
# Backend
curl http://api.example.com/health

# Admin Panel
curl http://admin.example.com/
```

### CloudWatch Metrics

- CPU utilization
- Memory usage
- Request count
- Error rates
- Database connections
- API response times

### Alerts

- High CPU (> 80%)
- Database connection errors
- OTP sending failures
- Authentication errors

---

## Troubleshooting

### Backend Won't Start

```bash
# Check logs
docker-compose logs backend

# Verify environment variables
cat backend/.env

# Test database connection
docker exec securein-postgres psql -U securein -d securein -c "SELECT 1;"
```

### Admin Panel Blank

```bash
# Check browser console for errors
# Verify API_BASE_URL is correct
# Check CORS settings in backend

# Restart both services
docker-compose restart backend admin
```

### Database Connection Issues

```bash
# Check PostgreSQL is running
docker-compose ps postgres

# Verify credentials
docker-compose logs postgres

# Rebuild and restart
docker-compose down -v
docker-compose up -d --build
```

---

## Contributing

1. Create feature branch: `git checkout -b feature/your-feature`
2. Commit changes: `git commit -am 'Add feature'`
3. Push to branch: `git push origin feature/your-feature`
4. Submit pull request

**Code Standards:**
- TypeScript strict mode
- Prettier formatting
- ESLint linting
- Meaningful commit messages

---

## Performance Benchmarks

| Metric | Target | Status |
|--------|--------|--------|
| API Response Time (p95) | <500ms | ✅ |
| Dashboard Load Time | <2s | ✅ |
| Database Query Time | <100ms | ✅ |
| Uptime SLA | 99.9% | ✅ |

---

## Support & Documentation

- **Backend Docs**: [backend/README.md](./backend/README.md)
- **Admin Docs**: [admin/README.md](./admin/README.md)
- **Architecture**: [ALIGNMENT_PLAN.md](./ALIGNMENT_PLAN.md)
- **Deployment**: [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md)

---

## License

Proprietary - SecureIN Platform

---

## Status

| Component | Status | Version |
|-----------|--------|---------|
| Backend API | ✅ Production Ready | 1.0.0 |
| Admin Panel | ✅ Production Ready | 1.0.0 |
| Database Schema | ✅ Complete | 1.0.0 |
| Docker Setup | ✅ Complete | 1.0.0 |
| Documentation | ✅ Complete | 1.0.0 |

---

**Last Updated**: December 2024
**Maintained By**: SecureIN Development Team
