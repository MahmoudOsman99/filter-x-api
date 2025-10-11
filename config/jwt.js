module.exports = {
  // Access token configuration (short-lived)
  secret: process.env.JWT_SECRET || "your-secret-key",
  expiresIn: process.env.JWT_EXPIRES_IN || "15m", // Reduced from 1h to 15 minutes for better security
  
  // Refresh token configuration (long-lived)
  refreshSecret: process.env.JWT_REFRESH_SECRET || "your-refresh-secret-key",
  refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "7d", // 7 days for refresh tokens
  
  // Token cleanup configuration
  cleanupInterval: process.env.TOKEN_CLEANUP_INTERVAL || "24h", // How often to clean expired tokens
};


