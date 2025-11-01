# Deployment Guide - Excel Analytics Platform

## Pre-Deployment Checklist

### Backend Requirements
- [ ] MongoDB database (local or cloud - MongoDB Atlas recommended)
- [ ] Node.js environment (v14+)
- [ ] Environment variables configured
- [ ] File upload directory created

### Frontend Requirements  
- [ ] Node.js environment (v14+)
- [ ] Environment variables configured
- [ ] Build process tested locally

## Local Development Setup

### 1. Backend Setup
```bash
cd backend
npm install

# Create .env file with:
PORT=5000
MONGODB_URI=mongodb://localhost:27017/excel-analytics
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
NODE_ENV=development
OPENAI_API_KEY=your_openai_api_key_here  # Optional
ADMIN_SECRET=admin_secret_key_change_this_in_production

# Start development server
npm run dev
```

### 2. Frontend Setup
```bash
cd frontend
npm install

# Create .env file with:
VITE_API_URL=http://localhost:5000/api

# Start development server
npm run dev
```

### 3. Database Setup
- Install MongoDB locally OR use MongoDB Atlas
- Create a new database named `excel-analytics`
- The application will create collections automatically

### 4. Testing Locally
1. Start backend server: `npm run dev`
2. Start frontend server: `npm run dev`
3. Visit `http://localhost:5173`
4. Register a new user account
5. Test file upload and chart creation

## Production Deployment

### Backend Deployment (Render)

1. **Prepare for Deployment**
   ```bash
   cd backend
   
   # Ensure package.json has correct start script
   "scripts": {
     "start": "node server.js",
     "dev": "nodemon server.js"
   }
   ```

2. **Deploy to Render**
   - Push code to GitHub
   - Connect Render to your GitHub repository
   - Create a new Web Service
   - Configure environment variables:
     ```
     PORT=5000
     MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/excel-analytics
     JWT_SECRET=your_production_jwt_secret_here
     NODE_ENV=production
     OPENAI_API_KEY=your_openai_api_key_here
     ADMIN_SECRET=your_production_admin_secret_here
     ```
   - Deploy

3. **MongoDB Atlas Setup** (Recommended)
   - Create account at mongodb.com
   - Create a new cluster
   - Create database user
   - Whitelist IP addresses (0.0.0.0/0 for Render)
   - Get connection string for MONGODB_URI

### Frontend Deployment (Netlify)

1. **Build for Production**
   ```bash
   cd frontend
   
   # Update .env for production API URL
   VITE_API_URL=https://your-backend-url.render.com/api
   
   # Build the application
   npm run build
   ```

2. **Deploy to Netlify**
   - Option A: Drag and drop the `dist` folder to Netlify
   - Option B: Connect GitHub repository for automatic deployments
   
3. **Configure Redirects**
   Create `frontend/public/_redirects` file:
   ```
   /*    /index.html   200
   ```

## Environment Variables

### Backend (.env)
```env
# Server Configuration
PORT=5000
NODE_ENV=production

# Database
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/excel-analytics

# Security
JWT_SECRET=your_super_secret_jwt_key_256_bits_minimum
ADMIN_SECRET=your_admin_registration_secret_key

# Optional Features
OPENAI_API_KEY=sk-your_openai_api_key_here
```

### Frontend (.env)
```env
# API Configuration
VITE_API_URL=https://your-backend-url.render.com/api
```

## Post-Deployment Setup

### 1. Create Admin Account
Visit your frontend URL and go to `/login`, then register admin:
- Use the admin registration endpoint with your ADMIN_SECRET
- Or create via API call:
```bash
curl -X POST https://your-backend-url.render.com/api/auth/admin-register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Admin User",
    "email": "admin@example.com", 
    "password": "securepassword123",
    "adminSecret": "your_admin_secret_here"
  }'
```

### 2. Test Core Functionality
- [ ] User registration and login
- [ ] File upload (.xlsx files)
- [ ] Chart generation (all types)
- [ ] Chart export (PNG/PDF)
- [ ] Admin panel access
- [ ] User management
- [ ] Data persistence

### 3. Monitor and Maintain
- Monitor application logs in Render dashboard
- Check MongoDB Atlas metrics
- Set up uptime monitoring (UptimeRobot, etc.)
- Backup database regularly

## Troubleshooting Common Issues

### Backend Issues

**1. MongoDB Connection Errors**
- Verify connection string format
- Check network access in MongoDB Atlas
- Ensure correct database name

**2. File Upload Errors**
- Check if uploads directory exists
- Verify file size limits (10MB default)
- Check file permissions

**3. CORS Errors**
- Ensure frontend URL is allowed
- Check CORS configuration in server.js

### Frontend Issues

**1. API Connection Errors**
- Verify VITE_API_URL is correct
- Check if backend is running
- Verify API endpoints are accessible

**2. Build Errors**
- Run `npm install` to update dependencies
- Check for TypeScript/linting errors
- Verify all imports are correct

**3. Chart Rendering Issues**
- Check Chart.js and Three.js dependencies
- Verify data format matches expected structure
- Check browser console for errors

### Performance Optimization

**Backend**
- Enable MongoDB connection pooling
- Add request rate limiting
- Implement proper error logging
- Optimize file storage (consider cloud storage)

**Frontend**
- Enable lazy loading for routes
- Optimize bundle size with code splitting
- Add service worker for caching
- Compress images and assets

## Security Considerations

### Backend Security
- [ ] Strong JWT secrets (256-bit minimum)
- [ ] HTTPS only in production
- [ ] Input validation and sanitization
- [ ] File upload restrictions
- [ ] Rate limiting on APIs
- [ ] Proper error handling (no sensitive data in errors)

### Frontend Security
- [ ] HTTPS only
- [ ] Secure cookie settings
- [ ] XSS prevention
- [ ] Input validation
- [ ] Secure API communication

## Backup and Recovery

### Database Backup
```bash
# MongoDB Atlas provides automated backups
# For manual backup:
mongodump --uri="mongodb+srv://username:password@cluster.mongodb.net/excel-analytics"
```

### File Backup
- Backup uploaded files from server
- Consider using cloud storage (AWS S3, Cloudinary)
- Implement file cleanup for deleted uploads

## Monitoring and Analytics

### Application Monitoring
- Use Render's built-in monitoring
- Set up error tracking (Sentry)
- Monitor API response times
- Track user engagement

### Database Monitoring
- MongoDB Atlas provides built-in monitoring
- Set up alerts for high usage
- Monitor query performance
- Track storage usage

## Scaling Considerations

### Backend Scaling
- Use Render's auto-scaling features
- Consider load balancing for high traffic
- Implement Redis for session management
- Move file storage to cloud (S3/Cloudinary)

### Database Scaling  
- MongoDB Atlas provides auto-scaling
- Consider read replicas for high read loads
- Implement proper indexing
- Archive old data regularly

## Support and Maintenance

### Regular Maintenance
- Update dependencies monthly
- Monitor security vulnerabilities
- Clean up old uploaded files
- Review and optimize database queries
- Update documentation

### User Support
- Provide clear error messages
- Create user documentation/help
- Set up support contact form
- Monitor user feedback

---

**Deployment Complete! 🎉**

Your Excel Analytics Platform is now ready for production use. Remember to:
1. Monitor application performance
2. Keep dependencies updated
3. Backup data regularly
4. Scale as needed based on usage

For issues or questions, refer to the main README.md or create an issue in the repository.
