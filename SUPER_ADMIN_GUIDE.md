# Super Admin Feature Guide

## Overview

The Super Admin feature provides elevated privileges for complete platform oversight, user management, and data governance. This role is designed for platform administrators who need comprehensive control over all users and their data.

## Features Implemented

### 🔐 Authentication & Authorization
- Extended JWT authentication to support `super_admin` role
- Secure Super Admin registration with special secret key
- Role-based middleware for API protection
- Frontend route guards for Super Admin access

### 👥 Enhanced User Management
- **Complete User Oversight**: View all registered users with detailed information
- **Advanced Filtering**: Search, filter, and sort users by multiple criteria
- **Bulk Operations**: Activate, deactivate, or delete multiple users at once
- **Role Management**: Promote users to admin or demote to regular users
- **Password Reset**: Reset any user's password for account recovery

### 📊 Data Oversight & Analytics
- **File Access**: View and monitor all user-uploaded Excel files
- **Analytics History**: Access to all generated charts and analysis data
- **Platform Analytics**: Comprehensive platform-wide usage statistics
- **User Activity Tracking**: Monitor individual user behavior and usage patterns

### 📈 Enhanced Dashboard
- **System Metrics**: Total users, active users, uploads, storage usage
- **Top Users**: Most active users by upload count and data usage
- **Recent Activity**: Platform-wide activity monitoring
- **Growth Analytics**: User growth and upload trends over time
- **Chart Distribution**: Analysis of chart types being created

### 🔧 Platform Administration
- **System Health**: Database status and performance metrics
- **Data Export**: Export individual user data or platform-wide reports
- **Storage Management**: Monitor storage usage by user and overall
- **Activity Logs**: Track user actions and system usage

## Technical Implementation

### Backend Changes

#### 1. User Model Extension
```javascript
// Added super_admin to role enum
role: {
  type: String,
  enum: ['user', 'admin', 'super_admin'],
  default: 'user'
}
```

#### 2. New Middleware Functions
- `isSuperAdmin`: Restricts access to super admin only
- `isAdminOrSuperAdmin`: Allows both admin and super admin access

#### 3. New API Endpoints

**Super Admin Dashboard:**
- `GET /api/super-admin/dashboard` - Enhanced dashboard with detailed statistics

**User Management:**
- `GET /api/super-admin/users` - Advanced user listing with filtering
- `GET /api/super-admin/users/:id/complete` - Complete user details
- `GET /api/super-admin/users/:id/files` - All user's uploaded files
- `POST /api/super-admin/users/:id/reset-password` - Reset user password
- `PUT /api/super-admin/users/:id/role` - Update user role
- `POST /api/super-admin/users/bulk-actions` - Bulk user operations

**Analytics & Reporting:**
- `GET /api/super-admin/analytics/overview` - Platform analytics
- `POST /api/super-admin/export/user-data` - Export user data
- `POST /api/super-admin/export/platform-report` - Export platform report

**System Administration:**
- `GET /api/super-admin/system/health` - System health metrics

### Frontend Changes

#### 1. New Components
- `SuperAdminRoute.jsx` - Route protection for super admin
- `SuperAdminDashboard.jsx` - Comprehensive dashboard
- `UserDetailModal.jsx` - Detailed user view modal
- `SuperAdminRegister.jsx` - Registration page

#### 2. Enhanced Services
- `superAdminService.js` - All Super Admin API calls
- Extended `authService.js` with super admin functions

#### 3. Updated Navigation
- Layout component now shows Super Admin navigation
- Super Admin has access to both admin and super admin panels

## Setup Instructions

### 1. Environment Variables
Add these environment variables to your `.env` files:

**Backend (.env):**
```env
SUPER_ADMIN_SECRET=your_super_secure_secret_key_here
```

**Frontend (.env):**
```env
VITE_SUPER_ADMIN_REGISTRATION_ENABLED=true
```

### 2. Create First Super Admin
Navigate to `/super-admin-register` and use the secret key to create your first Super Admin account.

### 3. Security Considerations
- Change the default `SUPER_ADMIN_SECRET` in production
- Keep the secret key secure and only share with trusted administrators
- Consider disabling Super Admin registration after initial setup

## Usage Guide

### Accessing Super Admin Dashboard
1. Login with Super Admin credentials
2. Navigate to "Super Admin Panel" in the sidebar
3. Access all platform management features

### User Management
- **View Users**: Browse all users with advanced filtering
- **User Details**: Click "View" to see complete user information
- **Bulk Actions**: Select multiple users for batch operations
- **Password Reset**: Use "Reset PWD" for user account recovery
- **Export Data**: Download complete user data for auditing

### Data Oversight
- **File Monitoring**: View all uploaded files across the platform
- **Analytics Access**: Monitor all generated charts and analyses
- **Usage Patterns**: Track platform usage and identify trends

### Platform Reports
- **Export Platform Report**: Generate comprehensive platform usage reports
- **User Data Export**: Export individual user data for compliance
- **System Health**: Monitor database and system performance

## Security Features

### Role-Based Access Control
- Super Admin: Full platform access
- Admin: User management and basic analytics
- User: Personal data only

### Data Privacy Protection
- Only Super Admin can access other users' data
- Audit trail for all Super Admin actions
- Secure password handling and reset capabilities

### Audit & Compliance
- Export capabilities for data governance
- Activity tracking for compliance requirements
- Complete user data visibility for audit purposes

## API Reference

### Authentication
```javascript
// Register Super Admin
POST /api/auth/super-admin-register
{
  "name": "Super Admin Name",
  "email": "admin@example.com", 
  "password": "securepassword",
  "superAdminSecret": "your_secret_key"
}
```

### User Management
```javascript
// Get all users with filtering
GET /api/super-admin/users?search=john&role=user&status=active&sortBy=createdAt&sortOrder=desc

// Reset user password  
POST /api/super-admin/users/:id/reset-password
{
  "newPassword": "newSecurePassword"
}

// Bulk user actions
POST /api/super-admin/users/bulk-actions
{
  "action": "activate|deactivate|delete",
  "userIds": ["userId1", "userId2"]
}
```

### Data Export
```javascript
// Export user data
POST /api/super-admin/export/user-data
{
  "userId": "64f8a7b2c4e1f2a3b5d6e7f8",
  "format": "json"
}

// Export platform report
POST /api/super-admin/export/platform-report
{
  "startDate": "2024-01-01",
  "endDate": "2024-12-31"
}
```

## Best Practices

### Security
1. Regularly rotate the Super Admin secret key
2. Limit the number of Super Admin accounts
3. Monitor Super Admin activity logs
4. Use strong passwords for Super Admin accounts

### Data Management
1. Regular platform health checks
2. Monitor storage usage and clean up inactive users
3. Export audit reports for compliance
4. Review user activity patterns for security

### User Administration
1. Use bulk operations for efficiency
2. Maintain user privacy while exercising oversight
3. Document all administrative actions
4. Regular user account audits

## Troubleshooting

### Common Issues
1. **Secret Key Invalid**: Ensure `SUPER_ADMIN_SECRET` environment variable is set correctly
2. **Access Denied**: Verify user has `super_admin` role in database
3. **Export Issues**: Check file permissions and available disk space
4. **Performance**: Monitor database queries for large user bases

### Support
For technical issues or feature requests, refer to the main project documentation or contact the development team.
