# SecureIN Admin App - Setup & Integration Guide

## Overview
This document details the complete process of syncing the SecureIN Admin app with the existing SecureIN Resident backend. The admin app is now a **React Native (Expo)** application that connects to the unified Express.js backend running on `http://10.31.21.35:5000`.

---

## Architecture Decision

### Before
```
Resident App → Resident Backend (AWS RDS)
Admin App → Separate Admin Backend (independent)
```

### After (Current)
```
Resident App  ┐
              ├→ Single Express Backend (http://10.31.21.35:5000) → AWS RDS PostgreSQL
Admin App     ┘
```

**Benefit**: One shared backend serving both apps, single source of truth for data.

---

## What Was Done

### 1. Deleted Redundant Admin Backend
- Removed `c:\Users\HP\Downloads\securein-admin\backend` folder
- Reason: Duplicate backend not needed when resident backend already exists
- The resident backend handles all auth and admin operations

### 2. Updated Resident Backend (`C:\Users\HP\Downloads\securein-resident-2\backend`)

**Modified**: `src/controllers/authController.ts` (loginWithPassword function)
- Added role and status fields to login response
- Returns response in admin-compatible format

**Added**: `/api/auth/login` route in `src/routes/auth.ts`
- Alias for existing login endpoint
- Allows admin app to use cleaner endpoint

**Response Format**:
```json
{
  "success": true,
  "data": {
    "accessToken": "jwt_token",
    "refreshToken": "jwt_token",
    "user": {
      "id": "uuid",
      "username": "string",
      "email": "string",
      "role": "admin|moderator|security|resident",
      "status": "active|suspended|deactivated"
    }
  },
  "expiresIn": 3600,
  "isProfileComplete": true
}
```

### 3. Created API Clients for Admin App

**File**: `lib/authApi.ts`
- Handles login/logout/token refresh with resident backend
- Stores JWT token in AsyncStorage
- Methods:
  - `login(username, password)` - Authenticates user
  - `logout()` - Clears token
  - `refreshToken()` - Refreshes expired token

**File**: `lib/adminApi.ts`
- Admin-specific endpoints client
- Wraps all `/api/admin/*` endpoints
- Methods for:
  - User management (getUsers, updateUserRole, updateUserStatus, etc.)
  - Pass management (getPendingPasses, approvePass, rejectPass, etc.)
  - Event management (getPendingEvents, approveEvent, rejectEvent, etc.)
  - Facility management (getFacilities, getFacilityBookings, etc.)
  - Analytics (getDashboardStats, getUserStats, etc.)

### 4. Updated Authentication Context

**File**: `contexts/AuthContext.tsx`
- Replaced hardcoded fallback credentials with real backend calls
- Now uses `authApi.login()` for authentication
- Stores user data and tokens in AsyncStorage
- Implements token refresh on app startup
- Proper logout with backend API call

### 5. Simplified Login Screen

**File**: `app/login.tsx`
- Removed role dropdown (role comes from database)
- Now accepts username + password only
- Backend determines user's role from database
- Navigates based on user.role:
  - `admin/moderator` → Dashboard (/(drawer))
  - `security` → Security dashboard (/(security))
- Fixed bug: Changed `selectedRole` to `user?.role`

### 6. Cleaned Up Dependencies

**File**: `package.json`
- Removed `@supabase/supabase-js` - Not needed, using resident backend
- Removed `bcryptjs` - Backend handles password hashing
- Added `react-native-worklets` - Required peer dependency
- Updated scripts: Removed Windows-incompatible `EXPO_NO_TELEMETRY=1` from dev script

### 7. Environment Configuration

**File**: `.env.local` (created)
```
NEXT_PUBLIC_API_BASE_URL=http://10.31.21.35:5000/api
API_TIMEOUT=10000
```

**Note**: Hard-coded in adminApi.ts for React Native compatibility

---

## Testing & Verification

### Prerequisites
1. Resident backend running: `npm run dev` in `C:\Users\HP\Downloads\securein-resident-2\backend`
2. Test admin user in AWS RDS:
   ```sql
   INSERT INTO users (id, username, email, password_hash, role, status)
   VALUES (
     gen_random_uuid(),
     'testadmin',
     'admin@example.com',
     '$2b$10$pKxnJshET3Rlefed1jm3eeqe7Bm//cL0dzjbMJwAFJUc60GqwT1D2',
     'admin',
     'active'
   );
   ```
   **Password**: `testadmin123`

### Running Admin App
```bash
cd "C:\Users\HP\Downloads\securein-admin"
npm install
npm run dev
```

Then press `w` to open web version at `http://localhost:8082`

### Login Test
- **Username**: `testadmin`
- **Password**: `testadmin123`
- **Result**: ✅ Successfully logs in and shows dashboard

---

## Key Files Modified

| File | Changes |
|------|---------|
| `lib/authApi.ts` | Created - Auth API client |
| `lib/adminApi.ts` | Created - Admin endpoints client |
| `contexts/AuthContext.tsx` | Updated - Real backend authentication |
| `app/login.tsx` | Updated - Removed role dropdown, fixed selectedRole bug |
| `package.json` | Updated - Removed Supabase/bcryptjs, added worklets |
| `.env.local` | Created - Backend URL configuration |

---

## Database Requirements

### users Table Columns Used
- `id` (UUID, required)
- `username` (string)
- `email` (string)
- `password_hash` (bcrypt hash)
- `role` ('admin', 'moderator', 'security', 'resident')
- `status` ('active', 'suspended', 'deactivated')

### Admin-Specific Tables
The resident backend includes admin functionality for:
- `visitor_passes`, `delivery_passes`, `cab_passes` (with approved_by, approved_at)
- `events` (with status: pending/approved/rejected/flagged)
- `facility_bookings`
- `marketplace_items`
- Audit logging

---

## Backend Routes Available to Admin

### Auth Routes
- `POST /api/auth/login` - Admin login
- `POST /api/auth/logout` - Logout
- `POST /api/auth/refresh` - Refresh token

### Admin Routes (require admin/moderator/security role)
- `GET /api/admin/users` - List users
- `PUT /api/admin/users/:userId/role` - Change user role
- `PUT /api/admin/users/:userId/status` - Suspend/enable user
- `GET /api/admin/passes/pending` - View pending passes
- `PUT /api/admin/passes/:passId/approve` - Approve pass
- `PUT /api/admin/passes/:passId/reject` - Reject pass
- `GET /api/admin/events/pending` - View pending events
- `PUT /api/admin/events/:eventId/approve` - Approve event
- `DELETE /api/admin/events/:eventId` - Delete event
- `GET /api/admin/facilities` - List facilities
- `GET /api/admin/analytics/dashboard` - Dashboard stats

Full list available in resident backend's `src/routes/admin.ts`

---

## Next Steps

1. **Create more admin users** in the database with different roles (admin, moderator, security)
2. **Test admin features** by clicking through dashboard pages
3. **Build out UI components** for:
   - Residents management page
   - Passes approval queue
   - Events moderation
   - Facilities management
   - Analytics dashboard
4. **Connect API client** to each page component
5. **Deploy to AWS** (ECS/Fargate with the resident backend)

---

## Troubleshooting

### Login fails
- Verify `testadmin` user exists in AWS RDS
- Check backend is running on `http://10.31.21.35:5000`
- Check password hash is correct

### "Cannot find module" errors
- Run `npm install` in admin app directory
- Verify imports use correct paths

### Role-based navigation not working
- Ensure user's role is set correctly in database
- Check AuthContext is properly storing user data

### API calls return 403
- Verify user has `admin`, `moderator`, or `security` role
- Check user status is `active` (not suspended/deactivated)

---

## Summary

✅ Admin app now uses shared resident backend  
✅ Single Express.js server for both apps  
✅ One PostgreSQL database for all data  
✅ Authentication synced with resident users  
✅ Admin endpoints accessible and protected  
✅ Login tested and working  

Both admin and resident apps now share the same:
- Backend infrastructure
- Database
- Authentication system
- Authorization rules

This enables seamless data synchronization and unified management across the platform.
