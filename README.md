# Excel Analytics Platform

A comprehensive web-based platform for uploading, analyzing, and visualizing Excel data with interactive 2D and 3D charts. Built with modern web technologies and featuring user authentication, role-based access control, and AI-powered insights.

## 🚀 Features

### Core Features
- **Excel File Upload & Parsing**: Support for .xls and .xlsx files with automatic data extraction
- **Dynamic Chart Generation**: Interactive 2D and 3D charts with customizable axes
- **Multiple Chart Types**: Bar, Line, Pie, Scatter, Area, 3D Column, 3D Bar, 3D Pie
- **Chart Export**: Download charts as PNG or PDF
- **User Dashboard**: Personal analytics history and upload management
- **Admin Panel**: User management and system monitoring

### Technical Features
- **JWT Authentication**: Secure token-based authentication
- **Role-Based Access**: Separate user and admin roles
- **File Management**: User-specific file storage and management
- **Data Persistence**: MongoDB for reliable data storage
- **Responsive Design**: Mobile-friendly interface with Tailwind CSS
- **Real-time Updates**: Redux state management for seamless UI updates

## 🛠️ Tech Stack

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MongoDB** - Database
- **Mongoose** - ODM for MongoDB
- **JWT** - Authentication
- **Multer** - File uploads
- **xlsx** - Excel file parsing
- **bcryptjs** - Password hashing

### Frontend
- **React 18** - UI library
- **Vite** - Build tool
- **Redux Toolkit** - State management
- **React Router v6** - Routing
- **Tailwind CSS** - Styling
- **Chart.js** - 2D charts
- **Three.js** - 3D visualizations
- **Axios** - API calls

## 📁 Project Structure

```
excel-analytics-platform/
├── backend/
│   ├── models/         # Database models
│   ├── routes/         # API routes
│   ├── middleware/     # Custom middleware
│   ├── controllers/    # Route controllers
│   ├── utils/          # Utility functions
│   ├── uploads/        # File storage
│   └── server.js       # Entry point
├── frontend/
│   ├── src/
│   │   ├── components/ # React components
│   │   ├── pages/      # Page components
│   │   ├── services/   # API services
│   │   ├── store/      # Redux store
│   │   ├── utils/      # Utilities
│   │   └── App.jsx     # Main component
│   └── package.json
└── README.md
```

## 🚀 Getting Started

### Prerequisites
- Node.js (v14 or higher)
- MongoDB (local or cloud instance)
- npm or yarn

### Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd excel-analytics-platform
```

2. **Backend Setup**
```bash
cd backend
npm install

# Create .env file with:
# PORT=5000
# MONGODB_URI=mongodb://localhost:27017/excel-analytics
# JWT_SECRET=your_secret_key_here
# NODE_ENV=development

npm run dev
```

3. **Frontend Setup**
```bash
cd frontend
npm install
npm run dev
```

4. **Access the application**
- Frontend: http://localhost:5173
- Backend API: http://localhost:5000

## 📝 API Documentation

### Authentication Endpoints
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `POST /api/auth/admin-register` - Register admin

### Upload Endpoints
- `POST /api/upload` - Upload Excel file
- `GET /api/upload/history` - Get upload history
- `GET /api/upload/:id` - Get upload details
- `DELETE /api/upload/:id` - Delete upload

### Analytics Endpoints
- `POST /api/analytics/generate` - Generate chart
- `GET /api/analytics/user` - Get user analyses
- `GET /api/analytics/:id` - Get analysis details
- `POST /api/analytics/:id/export` - Export chart

### User Endpoints
- `GET /api/users/profile` - Get user profile
- `PUT /api/users/profile` - Update profile
- `PUT /api/users/password` - Change password
- `GET /api/users/statistics` - Get user statistics

### Admin Endpoints
- `GET /api/admin/dashboard` - Admin dashboard stats
- `GET /api/admin/users` - List all users
- `PUT /api/admin/users/:id` - Update user
- `DELETE /api/admin/users/:id` - Delete user

## 🎯 Usage Guide

### For Users
1. **Register/Login**: Create an account or login
2. **Upload Excel**: Click "Upload" and select your Excel file
3. **Create Charts**: Select data columns for X and Y axes
4. **Customize**: Choose chart type and customize appearance
5. **Export**: Download charts as PNG or PDF
6. **View History**: Access all your uploads and analyses

### For Admins
1. **Access Admin Panel**: Navigate to /admin
2. **Manage Users**: View, activate/deactivate users
3. **Monitor Usage**: Track storage and system usage
4. **View Analytics**: Access system-wide statistics

## 🔧 Configuration

### Environment Variables

#### Backend (.env)
```
PORT=5000
MONGODB_URI=mongodb://localhost:27017/excel-analytics
JWT_SECRET=your_super_secret_key
NODE_ENV=development
OPENAI_API_KEY=your_openai_key (optional)
ADMIN_SECRET=admin_secret_key
```

#### Frontend (.env)
```
VITE_API_URL=http://localhost:5000/api
```

## 🚢 Deployment

### Backend (Render)
1. Push code to GitHub
2. Connect Render to your repository
3. Set environment variables
4. Deploy

### Frontend (Netlify)
1. Build the frontend: `npm run build`
2. Deploy dist folder to Netlify
3. Configure redirects for SPA

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch
3. Commit your changes
4. Push to the branch
5. Open a Pull Request

## 📄 License

This project is licensed under the ISC License.

## 👥 Team

- Frontend Development: React, Redux, Tailwind CSS
- Backend Development: Node.js, Express, MongoDB
- UI/UX Design: Responsive design with Tailwind CSS
- Data Visualization: Chart.js, Three.js

## 📞 Support

For support, email support@excelanalytics.com or open an issue in the repository.

## 🎉 Acknowledgments

- SheetJS for Excel parsing
- Chart.js for beautiful charts
- Three.js for 3D visualizations
- Tailwind CSS for styling
- Redux Toolkit for state management

---

**Built with ❤️ for data analysis enthusiasts**
