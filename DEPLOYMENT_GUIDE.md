# SecureIN Platform: Deployment Guide

Complete guide to deploy SecureIN platform locally and in production (AWS).

## Table of Contents

1. [Local Development Setup](#local-development-setup)
2. [Production Deployment](#production-deployment)
3. [Database Migration](#database-migration)
4. [AWS Infrastructure Setup](#aws-infrastructure-setup)
5. [Troubleshooting](#troubleshooting)

---

## Local Development Setup

### Prerequisites

- Docker & Docker Compose (recommended)
- Node.js 20+ (for manual setup)
- PostgreSQL 15+ (for manual setup)

### Quick Start with Docker

```bash
# Clone repository
git clone <repo-url>
cd securein-admin

# Copy environment files
cp backend/.env.example backend/.env
cp admin/.env.example admin/.env.local

# Start all services
docker-compose up -d

# Initialize database (runs automatically on first start)
# Check logs to confirm initialization
docker-compose logs postgres

# Access services
# - Backend API: http://localhost:5000/api
# - Admin Panel: http://localhost:3000
# - Database: localhost:5432
```

### Manual Setup

#### 1. Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Edit .env with your database credentials

# Initialize database
npm run build

# Start server
npm run dev
```

#### 2. Admin Panel Setup

```bash
cd admin

# Install dependencies
npm install

# Configure environment
cp .env.example .env.local
# Update NEXT_PUBLIC_API_BASE_URL if backend is on different port

# Start development server
npm run dev
```

### Testing the Setup

1. **Health Check API**
   ```bash
   curl http://localhost:5000/health
   ```

2. **Admin Login** (if seeded with test data)
   - URL: http://localhost:3000/login
   - Email: `admin@example.com`
   - Password: `admin123`

---

## Production Deployment

### Pre-Deployment Checklist

- [ ] Database backups enabled on AWS RDS
- [ ] JWT secrets updated (random 32+ char strings)
- [ ] AWS credentials configured
- [ ] Domain names ready (api.example.com, admin.example.com)
- [ ] SSL/TLS certificates created
- [ ] All environment variables set securely

### AWS Infrastructure Setup

#### 1. Create RDS PostgreSQL Instance

```bash
# Using AWS CLI
aws rds create-db-instance \
  --db-instance-identifier securein-db \
  --db-instance-class db.t3.small \
  --engine postgres \
  --engine-version 17.6 \
  --allocated-storage 100 \
  --storage-type gp3 \
  --master-username securein \
  --master-user-password <STRONG_PASSWORD> \
  --db-name securein \
  --vpc-security-group-ids sg-xxxxx \
  --backup-retention-period 35 \
  --multi-az \
  --storage-encrypted \
  --enable-cloudwatch-logs-exports postgresql
```

#### 2. Configure VPC Security Groups

**RDS Security Group:**
- Inbound: PostgreSQL (5432) from Backend Security Group
- Outbound: All traffic

**Backend Security Group:**
- Inbound: HTTP (80), HTTPS (443) from ALB
- Outbound: PostgreSQL (5432) to RDS, HTTPS (443) to internet (for SES/AWS APIs)

**ALB Security Group:**
- Inbound: HTTP (80), HTTPS (443) from 0.0.0.0/0
- Outbound: All traffic

#### 3. Deploy Backend to ECS Fargate

```bash
# Create ECR Repository
aws ecr create-repository --repository-name securein-backend

# Build and push Docker image
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin <ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com

docker build -t securein-backend:latest ./backend

docker tag securein-backend:latest <ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com/securein-backend:latest

docker push <ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com/securein-backend:latest
```

**Create ECS Cluster & Service:**

```bash
# Create cluster
aws ecs create-cluster --cluster-name securein-prod

# Register task definition (create task-definition.json first)
aws ecs register-task-definition --cli-input-json file://task-definition.json

# Create service
aws ecs create-service \
  --cluster securein-prod \
  --service-name securein-backend \
  --task-definition securein-backend:1 \
  --desired-count 2 \
  --load-balancers targetGroupArn=arn:aws:elasticloadbalancing:...,containerName=backend,containerPort=5000 \
  --launch-type FARGATE \
  --network-configuration awsvpcConfiguration={subnets=[subnet-xxx,subnet-yyy],securityGroups=[sg-xxxxx]}
```

#### 4. Deploy Admin Panel to Vercel (Recommended)

```bash
# Install Vercel CLI
npm install -g vercel

# Deploy from admin directory
cd admin
vercel --prod

# Set environment variables in Vercel dashboard
# NEXT_PUBLIC_API_BASE_URL=https://api.example.com
```

Or deploy to ECS (similar to backend):

```bash
aws ecr create-repository --repository-name securein-admin

docker build -t securein-admin:latest ./admin
docker tag securein-admin:latest <ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com/securein-admin:latest
docker push <ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com/securein-admin:latest

# Register task definition and create service (similar to backend)
```

#### 5. Set Up Application Load Balancer (ALB)

```bash
# Create ALB
aws elbv2 create-load-balancer \
  --name securein-alb \
  --subnets subnet-xxx subnet-yyy \
  --security-groups sg-xxxxx \
  --scheme internet-facing \
  --type application

# Create target groups
aws elbv2 create-target-group \
  --name securein-backend-tg \
  --protocol HTTP \
  --port 5000 \
  --vpc-id vpc-xxxxx

# Create listeners with SSL certificate
aws elbv2 create-listener \
  --load-balancer-arn arn:aws:elasticloadbalancing:... \
  --protocol HTTPS \
  --port 443 \
  --certificates CertificateArn=arn:aws:acm:... \
  --default-actions Type=forward,TargetGroupArn=arn:aws:elasticloadbalancing:...
```

#### 6. Configure Route 53 DNS

```bash
# Create alias records
# api.example.com -> ALB endpoint (backend)
# admin.example.com -> Vercel deployment (or ALB if self-hosted)

aws route53 change-resource-record-sets \
  --hosted-zone-id ZXXXXX \
  --change-batch file://dns-changes.json
```

### Environment Variables for Production

**Backend (.env)**
```env
PORT=5000
NODE_ENV=production
LOG_LEVEL=info

DB_HOST=securein-db.xxxxx.us-east-1.rds.amazonaws.com
DB_PORT=5432
DB_NAME=securein
DB_USER=securein
DB_PASSWORD=<STRONG_PASSWORD>
DB_POOL_SIZE=30

JWT_SECRET=<RANDOM_32_CHAR_SECRET>
JWT_REFRESH_SECRET=<RANDOM_32_CHAR_SECRET>
JWT_ACCESS_EXPIRY=7200
JWT_REFRESH_EXPIRY=604800

AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=<AWS_KEY>
AWS_SECRET_ACCESS_KEY=<AWS_SECRET>
SES_FROM_EMAIL=noreply@securein.com

CORS_ORIGIN=https://admin.example.com

BACKEND_URL=https://api.example.com
ADMIN_URL=https://admin.example.com
```

**Admin Panel (.env.production)**
```env
NEXT_PUBLIC_API_BASE_URL=https://api.example.com
NEXT_PUBLIC_APP_NAME=SecureIN Admin
NEXT_PUBLIC_ADMIN_DOMAIN=admin.example.com
```

---

## Database Migration

### From Supabase to AWS RDS

```bash
# 1. Export data from Supabase
# Use Supabase dashboard or pg_dump
pg_dump postgres://user:pass@db.supabase.co/postgres > supabase_dump.sql

# 2. Create RDS instance (see above)

# 3. Import schema
psql -h securein-db.xxxxx.rds.amazonaws.com -U securein -d securein < backend/src/migrations/001_init_schema.sql

# 4. Import data (if applicable)
psql -h securein-db.xxxxx.rds.amazonaws.com -U securein -d securein < supabase_dump.sql

# 5. Verify data integrity
psql -h securein-db.xxxxx.rds.amazonaws.com -U securein -d securein -c "SELECT COUNT(*) FROM users;"
```

### Running Migrations Manually

```bash
# Connect to RDS
psql -h <RDS_ENDPOINT> -U securein -d securein

# Run migration file
\i backend/src/migrations/001_init_schema.sql
```

---

## AWS Infrastructure Setup

### Create IAM User for Application

```bash
aws iam create-user --user-name securein-app

# Create access keys
aws iam create-access-key --user-name securein-app

# Attach policies
aws iam attach-user-policy \
  --user-name securein-app \
  --policy-arn arn:aws:iam::aws:policy/AmazonSESFullAccess

aws iam attach-user-policy \
  --user-name securein-app \
  --policy-arn arn:aws:iam::aws:policy/CloudWatchLogsFullAccess
```

### Enable AWS SES for Email

```bash
# Verify sender email
aws ses verify-email-identity --email-address noreply@securein.com

# Request production access (move out of sandbox)
aws ses set-account-sending-enabled --enabled
```

### CloudWatch Monitoring

```bash
# Create log group
aws logs create-log-group --log-group-name /securein/backend

# Create alarms
aws cloudwatch put-metric-alarm \
  --alarm-name securein-backend-cpu \
  --alarm-description "Alert when backend CPU > 80%" \
  --metric-name CPUUtilization \
  --namespace AWS/ECS \
  --statistic Average \
  --period 300 \
  --threshold 80 \
  --comparison-operator GreaterThanThreshold \
  --alarm-actions arn:aws:sns:us-east-1:ACCOUNT_ID:AlertTopic
```

---

## Monitoring & Maintenance

### Health Checks

```bash
# Backend
curl https://api.example.com/health

# Admin Panel
curl https://admin.example.com/
```

### Backup & Recovery

```bash
# Create manual RDS snapshot
aws rds create-db-snapshot \
  --db-instance-identifier securein-db \
  --db-snapshot-identifier securein-backup-$(date +%Y%m%d)

# List snapshots
aws rds describe-db-snapshots --query 'DBSnapshots[*].[DBSnapshotIdentifier,CreateTime]'

# Restore from snapshot
aws rds restore-db-instance-from-db-snapshot \
  --db-instance-identifier securein-db-restored \
  --db-snapshot-identifier securein-backup-20231210
```

### Scaling

**Vertical Scaling (ECS Task):**
```bash
aws ecs register-task-definition \
  --family securein-backend \
  --cpu 2048 \
  --memory 4096 \
  # ... rest of definition
```

**Horizontal Scaling (Auto Scaling Group):**
```bash
aws autoscaling set-desired-capacity \
  --auto-scaling-group-name securein-backend-asg \
  --desired-capacity 4
```

---

## Troubleshooting

### Backend Connection Fails

**Problem:** Backend can't connect to database
```bash
# Check RDS security group
aws ec2 describe-security-groups --group-ids sg-xxxxx

# Check database status
aws rds describe-db-instances --db-instance-identifier securein-db

# Test connection
psql -h <RDS_ENDPOINT> -U securein -d securein -c "SELECT 1;"
```

### OTP Emails Not Sending

**Problem:** OTP emails not received
```bash
# Check SES sender verification
aws ses list-verified-email-addresses

# Send test email
aws ses send-email \
  --from noreply@securein.com \
  --to test@example.com \
  --subject "Test" \
  --text "Test email"

# Check SES sending quota
aws ses get-account-sending-enabled
```

### Admin Panel Can't Reach Backend

**Problem:** CORS error or connection timeout
```bash
# Check ALB security groups allow backend traffic
aws ec2 describe-security-groups --group-ids sg-backend

# Check CORS_ORIGIN in backend .env
grep CORS_ORIGIN backend/.env

# Test API endpoint
curl -v https://api.example.com/api/health
```

### Docker Compose Issues

```bash
# View logs
docker-compose logs -f backend
docker-compose logs -f admin
docker-compose logs -f postgres

# Restart services
docker-compose restart

# Remove and recreate
docker-compose down -v
docker-compose up -d --build

# Check container status
docker-compose ps
```

---

## Performance Optimization

### Database Optimization

```sql
-- Analyze query performance
EXPLAIN ANALYZE SELECT * FROM profiles WHERE approval_status = 'pending';

-- Check index usage
SELECT * FROM pg_stat_user_indexes;

-- Create indexes if missing
CREATE INDEX idx_profiles_approval_created ON profiles(approval_status, created_at DESC);
```

### Caching Strategy

Implement Redis caching layer:
```docker
# Add to docker-compose.yml
redis:
  image: redis:7-alpine
  ports:
    - "6379:6379"
```

### API Rate Limiting

Already implemented in Express middleware - adjust as needed:
```typescript
// backend/src/server.ts
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 100,  // Requests per minute
  standardHeaders: true,
  legacyHeaders: false
});
```

---

## Cost Optimization

### AWS Resources

| Service | Dev Config | Prod Config | Est. Cost |
|---------|-----------|------------|-----------|
| RDS | db.t3.micro | db.t3.small | $40-50/mo |
| ECS Fargate | 0.5 vCPU, 1GB | 1 vCPU, 2GB | $30-50/mo |
| ALB | Single | Single | $15-20/mo |
| CloudWatch | Standard | Standard | $10-15/mo |
| SES | Dev | Prod | $1-5/mo |
| **Total** | | | **~$100-150/mo** |

### Cost Reduction Tips

1. Use Reserved Instances for RDS (20-30% savings)
2. Enable S3 lifecycle policies for logs
3. Use CloudFront for static admin assets
4. Implement API response caching
5. Schedule non-critical tasks off-peak

---

## Next Steps

1. **Test end-to-end flow** in production environment
2. **Set up monitoring dashboards** in CloudWatch
3. **Configure automated backups** and disaster recovery
4. **Load test** the application
5. **Document runbooks** for common operations

---

**Support & Issues:** Refer to individual component READMEs or create GitHub issues.
