const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const { secret, expiresIn } = require("../config/jwt");
const AppError = require("../utils/appError");
const catchAsync = require("../utils/catchAsync");
const { User } = require("../models");
const logger = require('../utils/logger');

const signToken = (id) => {
  return jwt.sign({ id }, secret, { expiresIn });
};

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
    createSendToken(newUser, 201, res);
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

    // Update last login time
    await User.update(
      { last_login: new Date() },
      { where: { id: user.id } }
    );

    logger.info(`User logged in: ${user.username} (${user.role})`);
    createSendToken(user, 200, res);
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
        return next(new AppError("Your token has expired! Please log in again.", 401));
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

