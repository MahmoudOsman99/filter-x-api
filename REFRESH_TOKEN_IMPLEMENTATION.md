# Refresh Token System Implementation

## Overview

The refresh token system has been successfully implemented to enhance the security and user experience of the Filter-X API. This system provides short-lived access tokens (15 minutes) with long-lived refresh tokens (7 days) for seamless authentication.

## Key Features Implemented

### 🔐 Security Enhancements
- **Short-lived access tokens**: 15 minutes (configurable via JWT_EXPIRES_IN)
- **Long-lived refresh tokens**: 7 days (configurable via JWT_REFRESH_EXPIRES_IN)
- **Token rotation**: New refresh token generated on each refresh
- **Automatic token revocation**: Invalid tokens are cleaned up
- **Device tracking**: Store device info for security monitoring

### 📊 Database Schema

#### New Table: `refresh_tokens`
```sql
CREATE TABLE refresh_tokens (
  id VARCHAR(36) PRIMARY KEY,        -- UUID
  user_id INT NOT NULL,              -- Foreign key to users table
  token VARCHAR(512) NOT NULL UNIQUE, -- Refresh token string
  expires_at DATETIME NOT NULL,      -- Expiration timestamp
  is_revoked BOOLEAN DEFAULT FALSE,  -- Revocation status
  device_info JSON,                  -- Device tracking data
  created_at TIMESTAMP DEFAULT NOW,
  updated_at TIMESTAMP DEFAULT NOW ON UPDATE NOW,
  
  INDEX idx_user_id (user_id),
  INDEX idx_token (token),
  INDEX idx_expires_at (expires_at),
  INDEX idx_is_revoked (is_revoked),
  
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
```

### 🛠️ Configuration

#### Enhanced JWT Configuration (`config/jwt.js`)
```javascript
module.exports = {
  // Access token configuration (short-lived)
  secret: process.env.JWT_SECRET || "your-secret-key",
  expiresIn: process.env.JWT_EXPIRES_IN || "15m",
  
  // Refresh token configuration (long-lived)
  refreshSecret: process.env.JWT_REFRESH_SECRET || "your-refresh-secret-key",
  refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "7d",
  
  // Token cleanup configuration
  cleanupInterval: process.env.TOKEN_CLEANUP_INTERVAL || "24h",
};
```

### 🎯 API Endpoints

#### Authentication Endpoints
- **POST** `/api/v1/auth/signup` - User registration with tokens
- **POST** `/api/v1/auth/login` - User login with tokens
- **GET** `/api/v1/auth/me` - Get current user (protected)

#### Refresh Token Endpoints
- **POST** `/api/v1/auth/refresh-token` - Refresh access token
- **POST** `/api/v1/auth/revoke-token` - Revoke specific refresh token
- **POST** `/api/v1/auth/revoke-all-tokens` - Revoke all user tokens (protected)
- **POST** `/api/v1/auth/logout-secure` - Secure logout with token revocation (protected)
- **POST** `/api/v1/auth/cleanup-tokens` - Admin cleanup expired tokens (protected)

### 🔄 Authentication Flow

#### 1. Initial Login/Signup
```json
POST /api/v1/auth/login
{
  "email": "user@example.com",
  "password": "password123"
}

Response:
{
  "status": "success",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...", // 15min access token
  "refreshToken": "a1b2c3d4e5f6...", // 7day refresh token
  "data": {
    "user": { ... }
  }
}
```

#### 2. Token Refresh
```json
POST /api/v1/auth/refresh-token
{
  "refreshToken": "a1b2c3d4e5f6..."
}

Response:
{
  "status": "success",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...", // New access token
  "refreshToken": "x9y8z7w6v5...", // New refresh token (rotated)
  "data": {
    "user": { ... }
  }
}
```

#### 3. Token Revocation
```json
POST /api/v1/auth/revoke-token
{
  "refreshToken": "a1b2c3d4e5f6..."
}

Response:
{
  "status": "success",
  "message": "Token revoked successfully"
}
```

### 🔧 Model Methods

#### RefreshToken Model Methods
```javascript
// Instance methods
refreshToken.isExpired()  // Check if token is expired
refreshToken.isValid()    // Check if token is valid (not expired and not revoked)

// Static methods
RefreshToken.cleanupExpired()      // Remove expired tokens
RefreshToken.revokeAllForUser(userId) // Revoke all tokens for a user
```

### 🛡️ Security Features

#### Enhanced Protection Middleware
- Improved error messages for expired access tokens
- Guidance to use refresh tokens when access tokens expire
- Better user experience with clear token refresh instructions

#### Device Tracking
```javascript
// Stored with each refresh token
{
  "userAgent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)...",
  "ip": "192.168.1.100",
  "timestamp": "2025-01-11T17:30:00.000Z"
}
```

### 📝 Environment Variables

Add these to your `.env` file:
```env
# Access token settings
JWT_SECRET=your-super-secret-jwt-key-here
JWT_EXPIRES_IN=15m

# Refresh token settings
JWT_REFRESH_SECRET=your-refresh-token-secret-here
JWT_REFRESH_EXPIRES_IN=7d

# Token cleanup
TOKEN_CLEANUP_INTERVAL=24h
```

### 🚀 Usage Examples

#### Client-Side Token Management
```javascript
class AuthService {
  constructor() {
    this.accessToken = localStorage.getItem('accessToken');
    this.refreshToken = localStorage.getItem('refreshToken');
  }

  async makeAuthenticatedRequest(url, options = {}) {
    try {
      // Try with current access token
      const response = await fetch(url, {
        ...options,
        headers: {
          ...options.headers,
          'Authorization': `Bearer ${this.accessToken}`
        }
      });

      if (response.status === 401) {
        // Access token expired, try to refresh
        const refreshed = await this.refreshAccessToken();
        if (refreshed) {
          // Retry the original request
          return fetch(url, {
            ...options,
            headers: {
              ...options.headers,
              'Authorization': `Bearer ${this.accessToken}`
            }
          });
        } else {
          // Refresh failed, redirect to login
          this.redirectToLogin();
        }
      }

      return response;
    } catch (error) {
      console.error('Request failed:', error);
      throw error;
    }
  }

  async refreshAccessToken() {
    try {
      const response = await fetch('/api/v1/auth/refresh-token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          refreshToken: this.refreshToken
        })
      });

      if (response.ok) {
        const data = await response.json();
        this.accessToken = data.token;
        this.refreshToken = data.refreshToken;
        
        localStorage.setItem('accessToken', this.accessToken);
        localStorage.setItem('refreshToken', this.refreshToken);
        
        return true;
      } else {
        // Refresh token is invalid
        this.clearTokens();
        return false;
      }
    } catch (error) {
      console.error('Token refresh failed:', error);
      return false;
    }
  }

  clearTokens() {
    this.accessToken = null;
    this.refreshToken = null;
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
  }

  redirectToLogin() {
    window.location.href = '/login';
  }
}
```

### 🔍 Benefits

1. **Enhanced Security**: Short-lived access tokens reduce exposure risk
2. **Improved UX**: No frequent login prompts with automatic token refresh
3. **Better Control**: Ability to revoke tokens individually or in bulk
4. **Audit Trail**: Device tracking for security monitoring
5. **Scalability**: Efficient token management with database storage
6. **Flexibility**: Configurable token lifetimes via environment variables

### 🧪 Testing

The implementation includes comprehensive test scripts:
- `test-refresh-tokens.js` - Node.js test script with axios
- `test-refresh-tokens.sh` - Shell script for curl-based testing

### 📋 Migration Instructions

1. **Run the migration**: `npx sequelize db:migrate`
2. **Update environment variables**: Add refresh token secrets
3. **Update client applications**: Implement token refresh logic
4. **Test thoroughly**: Use provided test scripts
5. **Monitor**: Set up token cleanup cron jobs

### 🔧 Maintenance

#### Automated Token Cleanup
Set up a cron job to regularly clean expired tokens:
```bash
# Run every hour
0 * * * * curl -X POST http://localhost:3000/api/v1/auth/cleanup-tokens \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN"
```

#### Monitoring
- Monitor refresh token usage patterns
- Track failed refresh attempts
- Alert on suspicious token activity
- Log device information for security analysis

## Conclusion

The refresh token system significantly enhances the security posture of the Filter-X API while maintaining excellent user experience. The implementation follows industry best practices and provides comprehensive token management capabilities.

For any questions or issues, refer to the test scripts and examples provided in this documentation.