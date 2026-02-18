# Data Analytics System Hub Dashboard

A comprehensive monitoring dashboard for tracking system health, device conditions, and analytics data.

## 🌟 Features

- Real-time system status monitoring
- Dark/Light theme support
- Interactive data visualization
- Role-based access control
- Interactive tutorial system
- Device condition tracking
- Problem count analytics
- System status alerts

## 🏗️ Project Structure

```
monitordashboard/
├── src/
│   ├── components/
│   │   ├── pages/
│   │   │   ├── dashboard/         # Main dashboard components
│   │   │   ├── datainsightcontent/# Data analytics components
│   │   │   ├── UserManagement/    # User management interface
│   │   │   └── RoleManagement/    # Role management interface
│   │   ├── ui/                    # Reusable UI components
│   │   └── Tutorial.jsx           # Interactive tutorial system
│   ├── services/
│   │   ├── roleService.js         # Role management service
│   │   ├── cacheService.js        # Data caching service
│   │   └── userPreferencesService.js # User preferences management
│   ├── utils/
│   │   ├── systemStatusLogic.js   # System status calculations
│   │   └── permissionCheck.js     # Permission validation
│   └── contexts/
│       └── AuthContext.jsx        # Authentication context
├── server/
│   ├── database.js               # Database configuration
│   ├── server.js                 # Main server file
│   └── proxyServer.js           # API proxy server
└── tests/
    └── k6-dashboard-test.js     # Load testing
```

## 🚀 Getting Started

1. **Installation**
   ```bash
   npm install
   ```

2. **Environment Setup**
   Create `.env` file with:
   ```
   VITE_OPMANAGER_API_KEY=your_api_key
   VITE_API_BASE_URL=your_api_url
   VITE_BACKEND_URL=http://localhost:3001
   ```

3. **Running the Application**
   ```bash
   # Development
   npm run dev

   # Production build
   npm run build
   ```

## 🔒 Authentication & Authorization

- Role-based access control system
- Supported roles: admin, itdev, user
- Permission-based system access
- Secure session management

## 📊 Key Components

### Dashboard Page
- System status overview
- Real-time monitoring cards
- Filterable system grid
- Status indicators

### Data Insights
- Problem count analytics
- Device condition charts
- Alert tracking
- System condition visualization

### User Management
- User CRUD operations
- Role assignment
- Permission management
- Password reset functionality

## 🔄 Data Refresh & Caching

- Auto-refresh every 2 minutes
- Client-side caching
- Request batching
- Rate limiting implementation

## 🌙 Theme Support

- Light/Dark mode toggle
- System preference detection
- Persistent theme selection

## 🎓 Tutorial System

- Interactive walkthrough
- Step-by-step guidance
- Skippable/Repeatable
- Position-aware highlighting

## 🐳 Docker Deployment

```bash
# Build image
docker build -t dashboard-monitor .

# Run container
docker run -d \
  -p 8080:8080 \
  -p 3001:3001 \
  -e HOST_HOSTNAME=$(hostname) \
  -e HOST_IP=$(hostname -I | awk '{print $1}') \
  -v /var/run/docker.sock:/var/run/docker.sock \
  --name dashboard \
  dashboard-monitor
```

## 📝 Development Notes

- Uses Vite for development
- Tailwind CSS for styling
- React for UI components
- SQLite for local database
- Express.js for backend

## 🔍 Testing

```bash
# Run tests
npm test

# Load testing
k6 run tests/k6-dashboard-test.js
```

## 🛠️ Maintenance

- Clear cache: Via Settings page or API endpoint
- Reset tutorial: Settings > Tutorial > Reset
- Update role permissions: Role Management page
- Monitor system status: Dashboard overview cards

## 👥 Role-Specific Features

### Admin
- Full system access
- User management
- Role configuration
- System-wide analytics

### Regular User
- Group-specific access
- Basic monitoring
- Status viewing

## ⚠️ Error Handling

- API error retry mechanism
- Graceful degradation
- User-friendly error messages
- Error logging system
