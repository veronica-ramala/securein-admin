# SecureIN: Unified Admin + Resident Architecture Plan

## Executive Summary

**Industrial-Grade Architecture** for SecureIN platform with unified backend, shared PostgreSQL database on AWS RDS, and separate frontend applications (React Native for residents, Next.js for admin).

---

## 1. Architecture Overview

### System Topology
```
┌────────────────────────────────────────────────────────────────┐
│                     SECUREIN PLATFORM                          │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  ┌──────────────────────┐        ┌──────────────────────────┐ │
│  │ RESIDENT APP         │        │ ADMIN PANEL              │ │
│  │ (React Native/Expo)  │        │ (Next.js + TypeScript)   │ │
│  │ - OTP Login          │        │ - Password Login         │ │
│  │ - Profile Mgmt       │────────│ - Staff Management       │ │
│  │ - Passes (QR)        │        │ - Resident Approvals     │ │
│  │ - Events             │        │ - Facility Mgmt          │ │
│  │ - Facilities         │        │ - Complaint Handling     │ │
│  │ - Marketplace        │        │ - Analytics/Reports      │ │
│  └──────────────────────┘        └──────────────────────────┘ │
│           ↓                               ↓                    │
│  ┌────────────────────────────────────────────────────────────┐│
│  │  EXPRESS.JS BACKEND (Node.js + TypeScript)                 ││
│  │  Port: 5000 | BASE URL: /api                               ││
│  │                                                            ││
│  │  Route Groups:                                             ││
│  │  • /api/auth         - Auth (OTP/Password)                ││
│  │  • /api/residents    - Resident CRUD + approvals          ││
│  │  • /api/admin        - Admin operations & analytics        ││
│  │  • /api/staff        - Staff management                    ││
│  │  • /api/facilities   - Facility + bookings                 ││
│  │  • /api/passes       - Visitor/Cab/Delivery passes         ││
│  │  • /api/events       - Events management                   ││
│  │  • /api/marketplace  - Buy/Sell items                      ││
│  └────────────────────────────────────────────────────────────┘│
│                           ↓                                    │
│  ┌────────────────────────────────────────────────────────────┐│
│  │        AWS SERVICES                                         ││
│  │                                                            ││
│  │  • PostgreSQL RDS 17.6    (Shared Database)               ││
│  │  • AWS SES                (OTP/Email Service)              ││
│  │  • AWS IAM                (Access Control)                 ││
│  │  • AWS EC2/ECS            (Backend Deployment)             ││
│  │  • CloudWatch             (Monitoring & Logs)              ││
│  └────────────────────────────────────────────────────────────┘│
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

---

## 2. Technology Stack (Unified)

### Backend
- **Runtime**: Node.js 20 LTS
- **Framework**: Express.js 4.x + TypeScript 5.x
- **Port**: 5000 (production)
- **Database**: PostgreSQL 17.6 on AWS RDS
- **ORM**: node-postgres (pg) with connection pooling
- **Authentication**: JWT (HS256) + OTP via AWS SES
- **Password Hashing**: bcrypt (10 rounds)
- **Validation**: Zod + Express middleware
- **Logging**: Winston + CloudWatch integration
- **Testing**: Jest + Supertest

### Database (Shared RDS)
- **Engine**: PostgreSQL 17.6
- **Instance**: db.t3.micro (development), db.t3.small (production)
- **Storage**: 100 GB (auto-scaling enabled)
- **Backup**: Automated daily + point-in-time recovery (35 days)
- **Security**: VPC isolated, SSL connections, encryption at rest

### Resident Frontend
- **Framework**: React Native + Expo 54
- **Language**: TypeScript 5.x
- **Routing**: Expo Router
- **State**: React Context + Async Storage
- **UI**: React Native Paper + Lucide Icons
- **HTTP Client**: Axios
- **Target**: iOS, Android, Web

### Admin Frontend
- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript 5.x
- **Styling**: Tailwind CSS
- **Components**: Shadcn UI
- **State**: TanStack Query + React Context
- **Forms**: React Hook Form + Zod
- **HTTP Client**: Axios
- **Target**: Web (responsive, desktop-first)

### DevOps & Deployment
- **Containerization**: Docker + Docker Compose
- **Orchestration**: AWS ECS with Fargate
- **Registry**: Amazon ECR
- **CI/CD**: GitHub Actions / AWS CodePipeline
- **Infrastructure**: Terraform (IaC)
- **Monitoring**: CloudWatch + SNS alerts
- **Load Balancer**: AWS ALB

---

## 3. Database Schema (Unified RDS)

### Core Tables (Shared)

#### 3.1 users
```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  username VARCHAR(50) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  user_type VARCHAR(50) NOT NULL, -- 'resident' or 'admin'
  status VARCHAR(50) DEFAULT 'active', -- active, suspended, deleted
  is_email_verified BOOLEAN DEFAULT FALSE,
  last_login_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_email (email),
  INDEX idx_user_type (user_type)
);
```

#### 3.2 profiles (Resident-specific)
```sql
CREATE TABLE profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL,
  resident_name VARCHAR(255) NOT NULL,
  phone VARCHAR(20),
  address TEXT,
  block VARCHAR(100),
  flat_number VARCHAR(50),
  age INTEGER,
  profession VARCHAR(255),
  has_pets BOOLEAN DEFAULT FALSE,
  family_members JSONB DEFAULT '[]',
  vehicles JSONB DEFAULT '[]',
  pets JSONB DEFAULT '[]',
  approval_status VARCHAR(50) DEFAULT 'pending', -- pending, approved, rejected
  approved_by UUID, -- FK to admin user
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (approved_by) REFERENCES users(id) SET NULL,
  INDEX idx_approval_status (approval_status),
  INDEX idx_block_flat (block, flat_number)
);
```

#### 3.3 admin_users
```sql
CREATE TABLE admin_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL,
  admin_name VARCHAR(255) NOT NULL,
  role VARCHAR(50) NOT NULL, -- 'super_admin', 'admin', 'moderator', 'security'
  department VARCHAR(100),
  phone VARCHAR(20),
  permissions JSONB DEFAULT '[]', -- Array of permission codes
  is_active BOOLEAN DEFAULT TRUE,
  last_activity_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_role (role),
  INDEX idx_is_active (is_active)
);
```

#### 3.4 audit_logs (Admin actions)
```sql
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID NOT NULL,
  action VARCHAR(100) NOT NULL, -- 'approve_resident', 'reject_resident', etc.
  table_name VARCHAR(100),
  record_id UUID,
  old_values JSONB,
  new_values JSONB,
  ip_address VARCHAR(45),
  user_agent TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (admin_id) REFERENCES admin_users(id),
  INDEX idx_admin_id (admin_id),
  INDEX idx_action (action),
  INDEX idx_created_at (created_at)
);
```

### Feature Tables (Existing, shared access)
- `otp_codes` - OTP management
- `sessions` - JWT token storage
- `visitor_passes` - Guest entry
- `delivery_passes` - Delivery access
- `cab_passes` - Vehicle access
- `events` - Community events
- `facility_bookings` - Amenity bookings
- `facilities` - Facility definitions
- `marketplace_items` - Buy/sell listings
- `local_connect_posts` - Service providers
- `staff` - Staff management (if separate)

---

## 4. API Route Structure

### Backend Routes (`/api`)

```
/api/auth
  POST /register          - Create resident account (OTP)
  POST /login             - Resident login (OTP)
  POST /login-password    - Resident login (password)
  POST /admin-login       - Admin login (password)
  POST /refresh           - Refresh token
  POST /logout            - Logout

/api/otp
  POST /send              - Send OTP to email
  POST /verify            - Verify OTP code

/api/residents
  GET  /                  - List all residents (admin)
  GET  /:id               - Get resident profile
  POST /                  - Create resident profile
  PUT  /:id               - Update resident profile
  POST /:id/approve       - Approve resident (admin)
  POST /:id/reject        - Reject resident (admin)

/api/admin
  GET  /dashboard         - Dashboard stats & metrics
  GET  /approvals         - Pending approvals list
  GET  /audit-logs        - Audit trail
  POST /staff             - Staff CRUD
  DELETE /staff/:id       - Remove staff

/api/facilities
  GET  /                  - List facilities
  GET  /:id               - Get facility details
  POST /                  - Create facility (admin)
  PUT  /:id               - Update facility (admin)
  GET  /:id/bookings      - List bookings
  POST /:id/bookings/:bid/approve  - Approve booking
  POST /:id/bookings/:bid/reject   - Reject booking

/api/passes
  GET  /visitor           - List visitor passes
  POST /visitor/:id/approve - Approve visitor pass
  POST /visitor/:id/revoke  - Revoke visitor pass
  [Similar for cab & delivery]

/api/events
  GET  /                  - List events
  POST /                  - Create event
  POST /:id/approve       - Moderate event (admin)
  POST /:id/reject        - Reject event

/api/marketplace
  GET  /                  - List items
  POST /                  - Create listing
  POST /:id/flag          - Flag inappropriate item (admin)
  POST /:id/remove        - Remove listing (admin)
```

### Authentication Headers
```
Authorization: Bearer <JWT_TOKEN>
X-User-Type: resident|admin (optional, derived from token)
```

---

## 5. JWT Token Structure

### Resident Token
```json
{
  "sub": "user-id-uuid",
  "email": "resident@example.com",
  "user_type": "resident",
  "profile_id": "profile-uuid",
  "iat": 1234567890,
  "exp": 1234654290,
  "iss": "securein"
}
```

### Admin Token
```json
{
  "sub": "admin-user-id-uuid",
  "email": "admin@example.com",
  "user_type": "admin",
  "admin_id": "admin-uuid",
  "role": "admin|super_admin|moderator|security",
  "permissions": ["approve_residents", "manage_staff", ...],
  "iat": 1234567890,
  "exp": 1234654290,
  "iss": "securein"
}
```

---

## 6. Environment Configuration

### Backend (.env)
```env
# Server
PORT=5000
NODE_ENV=production
LOG_LEVEL=info

# Database
DB_HOST=<rds-endpoint>
DB_PORT=5432
DB_NAME=securein
DB_USER=securein
DB_PASSWORD=<secure-password>
DB_POOL_SIZE=20
DB_IDLE_TIMEOUT=30000

# JWT
JWT_SECRET=<32-char-random-secret>
JWT_REFRESH_SECRET=<32-char-random-secret>
JWT_ACCESS_EXPIRY=7200
JWT_REFRESH_EXPIRY=604800

# AWS
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=<key>
AWS_SECRET_ACCESS_KEY=<secret>
SES_FROM_EMAIL=noreply@securein.com

# CORS
CORS_ORIGIN=http://localhost:3000,http://localhost:8081,https://admin.securein.com

# OTP
OTP_LENGTH=6
OTP_EXPIRY=600
OTP_MAX_ATTEMPTS=5

# Deployment
BACKEND_URL=https://api.securein.com
ADMIN_URL=https://admin.securein.com
RESIDENT_APP_SCHEME=securein://
```

### Resident App (.env)
```env
EXPO_PUBLIC_API_BASE_URL=https://api.securein.com/api
EXPO_PUBLIC_APP_NAME=SecureIN Resident
```

### Admin App (.env.local)
```env
NEXT_PUBLIC_API_BASE_URL=https://api.securein.com/api
NEXT_PUBLIC_APP_NAME=SecureIN Admin
NEXT_PUBLIC_ADMIN_DOMAIN=admin.securein.com
```

---

## 7. Security Architecture

### Authentication Flow
```
┌─────────────────────────────────────────────────────────────┐
│ RESIDENT FLOW                   │ ADMIN FLOW                 │
├─────────────────────────────────┼────────────────────────────┤
│ 1. User enters email            │ 1. Admin enters credentials│
│ 2. Backend sends OTP via SES    │ 2. Backend validates       │
│ 3. User verifies OTP code       │ 3. Generates JWT token     │
│ 4. Backend creates user account │ 4. Returns access token    │
│ 5. Generates JWT tokens         │ 5. Admin logged in         │
│ 6. Returns access + refresh     │                            │
│ 7. User completes profile       │                            │
│ 8. Profile stored in DB         │                            │
│ 9. User logged in               │                            │
└─────────────────────────────────┴────────────────────────────┘
```

### Security Measures
- ✅ **Passwords**: bcrypt (10 rounds), never logged
- ✅ **OTP**: 6-digit codes, 10-minute expiry, max 5 attempts
- ✅ **JWT**: HS256 signed, separate access/refresh tokens
- ✅ **Rate Limiting**: 10 requests/minute per IP on auth endpoints
- ✅ **CORS**: Whitelist specific origins
- ✅ **HTTPS**: Enforced in production
- ✅ **VPC**: RDS isolated, no public access
- ✅ **Encryption**: AWS RDS encryption at rest + SSL in transit
- ✅ **Audit Logs**: All admin actions logged
- ✅ **Session Management**: Token blacklist on logout

---

## 8. Deployment Architecture

### Docker Deployment
```dockerfile
# Unified backend container
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 5000
CMD ["npm", "start"]
```

### AWS ECS/Fargate Setup
```yaml
Service: securein-backend
  - Task CPU: 1 vCPU
  - Task Memory: 2 GB
  - Desired count: 2 (auto-scaling 1-5)
  - Health check: GET /health
  - Port: 5000
  - Load balancer: ALB (port 80/443)
```

### CI/CD Pipeline (GitHub Actions)
```
On Push → Lint → Test → Build → Push to ECR → Deploy to ECS
```

### Domain Structure
```
api.securein.com          → Backend API (ALB)
admin.securein.com        → Admin Panel (Next.js)
app.securein.com          → Resident App (Expo Web)
```

---

## 9. Implementation Timeline

### Phase 1: Foundation (Week 1-2)
- [ ] Set up unified Express backend structure
- [ ] Create admin database tables
- [ ] Implement admin authentication
- [ ] Setup Docker & containerization

### Phase 2: Admin Panel (Week 3-4)
- [ ] Convert admin app from React Native to Next.js
- [ ] Implement dashboard & admin routes
- [ ] Connect to backend API
- [ ] Setup role-based access control

### Phase 3: Integration (Week 5-6)
- [ ] Integrate resident + admin in single backend
- [ ] Migrate Supabase data to AWS RDS
- [ ] Test end-to-end flows
- [ ] Performance optimization

### Phase 4: Deployment (Week 7)
- [ ] Setup AWS infrastructure (RDS, ALB, ECS)
- [ ] Deploy backend to production
- [ ] Deploy admin panel
- [ ] Monitor & troubleshoot

---

## 10. File Structure (Unified Backend)

```
backend/
├── src/
│   ├── server.ts                    # Express server entry
│   ├── config/
│   │   ├── database.ts              # PostgreSQL connection
│   │   ├── env.ts                   # Environment vars
│   │   ├── jwt.ts                   # JWT config
│   │   └── aws.ts                   # AWS services
│   ├── middleware/
│   │   ├── auth.ts                  # JWT verification
│   │   ├── errorHandler.ts          # Error handling
│   │   ├── rateLimit.ts             # Rate limiting
│   │   └── logger.ts                # Request logging
│   ├── routes/
│   │   ├── auth.ts                  # /api/auth
│   │   ├── otp.ts                   # /api/otp
│   │   ├── residents.ts             # /api/residents
│   │   ├── admin.ts                 # /api/admin
│   │   ├── facilities.ts            # /api/facilities
│   │   ├── passes.ts                # /api/passes
│   │   ├── events.ts                # /api/events
│   │   └── marketplace.ts           # /api/marketplace
│   ├── controllers/
│   │   ├── authController.ts
│   │   ├── otpController.ts
│   │   ├── residentController.ts
│   │   ├── adminController.ts
│   │   ├── facilityController.ts
│   │   └── ...
│   ├── models/
│   │   ├── User.ts
│   │   ├── Profile.ts
│   │   ├── AdminUser.ts
│   │   └── ...
│   ├── utils/
│   │   ├── password.ts              # bcrypt hashing
│   │   ├── jwt.ts                   # JWT generation
│   │   ├── validators.ts            # Input validation
│   │   └── logger.ts                # Winston logger
│   ├── types/
│   │   └── index.ts                 # TypeScript definitions
│   ├── migrations/
│   │   └── *.sql                    # Database migrations
│   └── tests/
│       ├── auth.test.ts
│       ├── residents.test.ts
│       └── ...
├── Dockerfile
├── docker-compose.yml
├── package.json
├── tsconfig.json
└── .env.example

admin/  (Next.js App)
├── app/
│   ├── layout.tsx
│   ├── dashboard/
│   │   ├── page.tsx
│   │   ├── residents/
│   │   ├── staff/
│   │   ├── facilities/
│   │   └── complaints/
│   ├── login/
│   │   └── page.tsx
│   └── api/
│       └── (internal API routes)
├── components/
│   ├── Dashboard/
│   ├── Sidebar/
│   ├── Tables/
│   └── Forms/
├── lib/
│   ├── api.ts                       # API client
│   ├── auth.ts                      # Auth utilities
│   └── ...
├── hooks/
│   ├── useAuth.ts
│   ├── useFetch.ts
│   └── ...
├── package.json
├── tailwind.config.ts
└── tsconfig.json

resident/  (Existing Expo App - Minor updates)
├── app/
├── components/
├── contexts/
├── lib/
│   └── awsApi.ts                    # Point to new backend URL
├── package.json
└── tsconfig.json
```

---

## 11. Key Implementation Details

### Admin Role-Based Access Control
```typescript
export enum AdminRole {
  SUPER_ADMIN = 'super_admin',   // Full access
  ADMIN = 'admin',               // Manage residents, staff, facilities
  MODERATOR = 'moderator',       // Moderate content, events, marketplace
  SECURITY = 'security'          // View-only access, verify visitors
}

export const RolePermissions = {
  super_admin: ['*'],
  admin: [
    'approve_residents',
    'manage_staff',
    'manage_facilities',
    'view_audit_logs'
  ],
  moderator: [
    'moderate_events',
    'moderate_marketplace',
    'flag_content'
  ],
  security: [
    'view_residents',
    'verify_passes',
    'view_dashboard'
  ]
};
```

### Database Indexing Strategy
```sql
-- Performance-critical queries
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_user_type ON users(user_type);
CREATE INDEX idx_profiles_approval_status ON profiles(approval_status);
CREATE INDEX idx_profiles_user_id ON profiles(user_id);
CREATE INDEX idx_audit_logs_admin_id_created ON audit_logs(admin_id, created_at DESC);
CREATE INDEX idx_passes_status_date ON visitor_passes(status, visit_date);
CREATE INDEX idx_facility_bookings_facility_date ON facility_bookings(facility_id, booking_date);
```

### Error Handling Pattern
```typescript
// Global error codes
export enum ErrorCode {
  UNAUTHORIZED = 'UNAUTHORIZED',
  FORBIDDEN = 'FORBIDDEN',
  NOT_FOUND = 'NOT_FOUND',
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  DUPLICATE_ENTRY = 'DUPLICATE_ENTRY',
  INTERNAL_ERROR = 'INTERNAL_ERROR'
}

// Consistent response format
interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: ErrorCode;
    message: string;
  };
  timestamp: string;
}
```

---

## 12. Monitoring & Observability

### CloudWatch Metrics
- API response times (p50, p95, p99)
- Error rates by endpoint
- Database connection pool usage
- RDS CPU, memory, storage
- OTP send success rate
- JWT token refresh rate

### Logging Strategy
```typescript
// Winston logger with CloudWatch transport
Logger.info('Event', {
  user_id: 'uuid',
  action: 'approve_resident',
  timestamp: Date.now()
});
```

### Health Checks
```
GET /health → Returns: { status: 'ok', timestamp, database: 'connected' }
```

---

## 13. Backup & Disaster Recovery

### RDS Backup Strategy
- **Automated**: Daily backups (35-day retention)
- **Manual**: Before major releases
- **Testing**: Monthly restore test to separate instance
- **Recovery Objective**: RPO = 1 day, RTO = 2 hours

### Data Migration Path
```
Supabase (Current) → AWS RDS (PostgreSQL) → Production Live
```

---

## 14. Cost Optimization

### AWS Resources (Estimated Monthly)
| Service | Config | Cost |
|---------|--------|------|
| RDS PostgreSQL | db.t3.small (prod) | $40-50 |
| EC2/ECS | 2 tasks, 1 vCPU | $30-40 |
| SES | ~10K emails/month | $1-2 |
| CloudWatch | Standard metrics | $10-15 |
| NAT Gateway | Data processing | $20-30 |
| **Total** | | **~$100-150/month** |

---

## 15. Success Criteria

- ✅ Single unified Express backend
- ✅ Shared AWS RDS database (PostgreSQL)
- ✅ Admin panel (Next.js) with RBAC
- ✅ Resident app (React Native) unchanged
- ✅ All API endpoints functional
- ✅ Zero data loss during migration
- ✅ <500ms API response times (p95)
- ✅ Automated CI/CD pipeline
- ✅ 99.9% uptime SLA
- ✅ Full audit trail for all admin actions

---

**Status**: Ready for Phase 1 Implementation
