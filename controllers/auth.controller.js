const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const { secret, expiresIn, refreshSecret, refreshExpiresIn } = require("../config/jwt");
const AppError = require("../utils/appError");
const catchAsync = require("../utils/catchAsync");
const { User, RefreshToken, sequelize } = require("../models");
const logger = require('../utils/logger');

const signToken = (id) => {
  return jwt.sign({ id }, secret, { expiresIn });
};

const signRefreshToken = (id) => {
  return jwt.sign({ id }, refreshSecret, { expiresIn: refreshExpiresIn });
};

const generateRefreshToken = () => {
  return crypto.randomBytes(64).toString('hex');
};

const getDeviceInfo = (req) => {
  return {
    userAgent: req.get('User-Agent') || null,
    ip: req.ip || req.connection.remoteAddress || null,
    timestamp: new Date().toISOString()
  };
};

const createAndStoreRefreshToken = async (userId, req) => {
  try {
    const refreshTokenString = generateRefreshToken();
    const deviceInfo = getDeviceInfo(req);
    
    // Calculate expiration date based on refreshExpiresIn
    const expirationDate = new Date();
    const days = parseInt(refreshExpiresIn.replace('d', ''));
    expirationDate.setDate(expirationDate.getDate() + days);

    const refreshToken = await RefreshToken.create({
      user_id: userId,
      token: refreshTokenString,
      expires_at: expirationDate,
      device_info: deviceInfo,
    });

    return refreshTokenString;
  } catch (error) {
    logger.error(`Error creating refresh token: ${error.message}`);
    throw error;
  }
};

const createSendTokens = async (user, statusCode, req, res) => {
  try {
    const token = signToken(user.id);
    const refreshToken = await createAndStoreRefreshToken(user.id, req);

    // Update user's last login
    await User.update(
      { last_login: new Date() },
      { where: { id: user.id } }
    );

    // Remove password from output
    user.password_hash = undefined;

    res.status(statusCode).json({
      status: "success",
      token,
      refreshToken,
      data: {
        user,
      },
    });
  } catch (error) {
    logger.error(`Error in createSendTokens: ${error.message}`);
    res.status(500).json({
      status: "error",
      message: "Error creating authentication tokens",
    });
  }
};

// Keep the old function for backward compatibility
const createSendToken = (user, statusCode, res) => {
  try {
    const token = signToken(user.id);

    // Remove password from output
    user.password_hash = undefined;

    res.status(statusCode).json({
      status: "success",
      token,
      data: {
        user,
      },
    });
  } catch (error) {
    logger.error(`Error in createSendToken: ${error.message}`);
    res.status(500).json({
      status: "error",
      message: "Error creating authentication token",
    });
  }
};

exports.signup = catchAsync(async (req, res, next) => {
  try {
    const { username, email, password, full_name, phone, role, governorate_id } = req.body;

    if (!username || !email || !password || !full_name || !role) {
      return next(new AppError("Please provide all required fields for signup.", 400));
    }

    // Check if user already exists
    const existingUser = await User.findOne({
      where: {
        [sequelize.Op.or]: [{ username }, { email }]
      }
    });

    if (existingUser) {
      return next(new AppError("User with this username or email already exists", 400));
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const newUser = await User.create({
      username,
      email,
      password_hash: hashedPassword,
      full_name,
      phone,
      role,
      governorate_id,
    });

    logger.info(`New user created: ${username} (${role})`);
    createSendTokens(newUser, 201, req, res);
  } catch (error) {
    logger.error(`Error in signup: ${error.message}`);
    return next(new AppError("Error creating user", 500));
  }
});

exports.login = catchAsync(async (req, res, next) => {
  try {
    const { email, username, password } = req.body;

    if ((!email && !username) || !password) {
      return next(new AppError("Please provide email or username and password!", 400));
    }

    // Find user by email or username
    const whereClause = email ? { email } : { username };
    const user = await User.findOne({ where: whereClause });

    if (!user) {
      logger.warn(`Login attempt failed: User not found (${email || username})`);
      return next(new AppError("This email/username doesn't found", 401));
    }

    const passwordCorrect = await bcrypt.compare(password, user.password_hash);
    if (!passwordCorrect) {
      logger.warn(`Login attempt failed: Incorrect password for user ${user.username}`);
      // Log failed login attempt
      logger.info(`Failed login attempt: ${email || username}`);
      user.failed_login_attempts += 1;
      await user.save();
      return next(new AppError("Incorrect credentials", 401));
    }

    // Reset failed login attempts on successful login
    if (user.failed_login_attempts > 0) {
      await User.update(
        { failed_login_attempts: 0 },
        { where: { id: user.id } }
      );
    }

    logger.info(`User logged in: ${user.username} (${user.role})`);
    createSendTokens(user, 200, req, res);
  } catch (error) {
    logger.error(`Error in login: ${error.message}`);
    return next(new AppError("Error during login", 500));
  }
});

exports.logout = (req, res) => {
  try {
    res.cookie("jwt", "loggedout", {
      expires: new Date(Date.now() + 10 * 1000),
      httpOnly: true,
    });
    res.status(200).json({ status: "success" });
  } catch (error) {
    logger.error(`Error in logout: ${error.message}`);
    res.status(500).json({
      status: "error",
      message: "Error during logout",
    });
  }
};

exports.getMe = catchAsync(async (req, res, next) => {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: { exclude: ['password_hash', 'password_reset_token', 'password_reset_expires'] }
    });
    if (!user) {
      return next(new AppError("No user found with that ID", 404));
    }
    res.status(200).json({
      status: "success",
      data: {
        user,
      },
    });
  } catch (error) {
    logger.error(`Error in getMe: ${error.message}`);
    return next(new AppError("Error retrieving user data", 500));
  }
});

exports.protect = catchAsync(async (req, res, next) => {
  try {
    // 1) Getting token and check if it's there
    let token;
    if (req.headers.authorization && req.headers.authorization.startsWith("Bearer")) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
      return next(new AppError("You are not logged in! Please log in to get access.", 401));
    }

    // 2) Verification token
    let decoded;
    try {
      decoded = jwt.verify(token, secret);
    } catch (error) {
      if (error.name === 'JsonWebTokenError') {
        return next(new AppError("Invalid token. Please log in again!", 401));
      }
      if (error.name === 'TokenExpiredError') {
        return next(new AppError("Your access token has expired! Please refresh your token using the refresh token, or log in again.", 401));
      }
      return next(new AppError("Authentication failed", 401));
    }

    // 3) Check if user still exists
    const currentUser = await User.findByPk(decoded.id);
    if (!currentUser) {
      return next(new AppError("The user belonging to this token does no longer exist.", 401));
    }

    // 4) Check if user is active
    if (!currentUser.is_active) {
      return next(new AppError("This user account has been deactivated.", 401));
    }

    // Grant access to protected route
    req.user = currentUser;
    next();
  } catch (error) {
    logger.error(`Error in protect middleware: ${error.message}`);
    return next(new AppError("Authentication error", 500));
  }
});

// Refresh token endpoint
exports.refreshToken = catchAsync(async (req, res, next) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return next(new AppError("Refresh token is required", 400));
    }

    // Find the refresh token in database
    const storedToken = await RefreshToken.findOne({
      where: { token: refreshToken },
      include: [{ model: User, attributes: { exclude: ['password_hash'] } }]
    });

    if (!storedToken) {
      return next(new AppError("Invalid refresh token", 401));
    }

    // Check if token is valid (not expired and not revoked)
    if (!storedToken.isValid()) {
      await storedToken.destroy(); // Clean up invalid token
      return next(new AppError("Refresh token has expired or been revoked", 401));
    }

    // Check if user still exists and is active
    const user = storedToken.User;
    if (!user || !user.is_active) {
      await storedToken.destroy();
      return next(new AppError("User account is not active", 401));
    }

    // Generate new access token
    const newAccessToken = signToken(user.id);

    // Optionally rotate refresh token (create new one and revoke old one)
    const shouldRotateRefreshToken = true; // You can make this configurable
    let newRefreshToken = refreshToken;

    if (shouldRotateRefreshToken) {
      // Create new refresh token
      newRefreshToken = await createAndStoreRefreshToken(user.id, req);
      
      // Revoke old refresh token
      await storedToken.update({ is_revoked: true });
    }

    logger.info(`Token refreshed for user: ${user.username}`);

    res.status(200).json({
      status: "success",
      token: newAccessToken,
      refreshToken: newRefreshToken,
      data: {
        user,
      },
    });
  } catch (error) {
    logger.error(`Error in refreshToken: ${error.message}`);
    return next(new AppError("Error refreshing token", 500));
  }
});

// Revoke refresh token endpoint
exports.revokeToken = catchAsync(async (req, res, next) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return next(new AppError("Refresh token is required", 400));
    }

    const storedToken = await RefreshToken.findOne({
      where: { token: refreshToken }
    });

    if (storedToken) {
      await storedToken.update({ is_revoked: true });
      logger.info(`Refresh token revoked for user ID: ${storedToken.user_id}`);
    }

    res.status(200).json({
      status: "success",
      message: "Token revoked successfully",
    });
  } catch (error) {
    logger.error(`Error in revokeToken: ${error.message}`);
    return next(new AppError("Error revoking token", 500));
  }
});

// Revoke all tokens for current user
exports.revokeAllTokens = catchAsync(async (req, res, next) => {
  try {
    const userId = req.user.id;

    await RefreshToken.revokeAllForUser(userId);

    logger.info(`All refresh tokens revoked for user ID: ${userId}`);

    res.status(200).json({
      status: "success",
      message: "All tokens revoked successfully",
    });
  } catch (error) {
    logger.error(`Error in revokeAllTokens: ${error.message}`);
    return next(new AppError("Error revoking tokens", 500));
  }
});

// Enhanced logout to revoke refresh tokens
exports.logoutWithTokenRevocation = catchAsync(async (req, res, next) => {
  try {
    const { refreshToken } = req.body;

    if (refreshToken) {
      // Revoke the specific refresh token
      const storedToken = await RefreshToken.findOne({
        where: { token: refreshToken }
      });

      if (storedToken) {
        await storedToken.update({ is_revoked: true });
      }
    }

    // Optionally revoke all tokens for the user (more secure)
    if (req.user && req.user.id) {
      await RefreshToken.revokeAllForUser(req.user.id);
      logger.info(`User logged out and all tokens revoked: ${req.user.username}`);
    }

    res.status(200).json({
      status: "success",
      message: "Logged out successfully",
    });
  } catch (error) {
    logger.error(`Error in logoutWithTokenRevocation: ${error.message}`);
    return next(new AppError("Error during logout", 500));
  }
});

// Cleanup expired tokens (can be called by a cron job)
exports.cleanupExpiredTokens = catchAsync(async (req, res, next) => {
  try {
    const deletedCount = await RefreshToken.cleanupExpired();
    
    logger.info(`Cleaned up ${deletedCount} expired refresh tokens`);

    res.status(200).json({
      status: "success",
      message: `Cleaned up ${deletedCount} expired tokens`,
    });
  } catch (error) {
    logger.error(`Error in cleanupExpiredTokens: ${error.message}`);
    return next(new AppError("Error cleaning up tokens", 500));
  }
});

