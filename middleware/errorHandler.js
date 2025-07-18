const AppError = require("../utils/appError");
const logger = require('../utils/logger');

const handleCastErrorDB = (err) => {
  const message = `Invalid ${err.path}: ${err.value}.`;
  logger.error(`🔴 Cast Error: ${message}`);
  return new AppError(message, 400);
};

const handleDuplicateFieldsDB = (err) => {
  let value = 'duplicate value';
  try {
    if (err.errors && err.errors[0] && err.errors[0].message) {
      const match = err.errors[0].message.match(/(['"])(?:(?=(\\?))\2.)*?\1/);
      if (match) value = match[0];
    }
  } catch (e) {
    logger.error('Error parsing duplicate field message:', e);
  }
  
  const message = `Duplicate field value: ${value}. Please use another value!`;
  logger.error(`🔴 Duplicate Field Error: ${message}`);
  return new AppError(message, 400);
};

const handleValidationErrorDB = (err) => {
  let errors = ['Invalid input data'];
  try {
    if (err.errors) {
      errors = Object.values(err.errors).map((el) => el.message || 'Validation error');
    }
  } catch (e) {
    logger.error('Error parsing validation errors:', e);
  }
  
  const message = `Invalid input data. ${errors.join(". ")}`;
  logger.error(`🔴 Validation Error: ${message}`);
  return new AppError(message, 400);
};

const handleJWTError = () => {
  const message = "Invalid token. Please log in again!";
  logger.error(`🔴 JWT Error: ${message}`);
  return new AppError(message, 401);
};

const handleJWTExpiredError = () => {
  const message = "Your token has expired! Please log in again.";
  logger.error(`🔴 JWT Expired Error: ${message}`);
  return new AppError(message, 401);
};

const sendErrorDev = (err, req, res) => {
  // تسجيل الخطأ التفصيلي في التطوير
  logger.error(`🔴 Development Error: ${err.message}`, {
    error: err.name,
    stack: err.stack,
    url: req.originalUrl,
    method: req.method,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
  });

  // تأكد من إرسال استجابة دائمًا
  return res.status(err.statusCode || 500).json({
    status: err.status || 'error',
    error: err,
    message: err.message || 'An unknown error occurred',
    stack: err.stack,
    validationErrors: err.validationErrors || undefined,
  });
};

const sendErrorProd = (err, req, res) => {
  // تسجيل الخطأ في الإنتاج
  logger.error(`🔴 Production Error: ${err.message}`, {
    statusCode: err.statusCode,
    status: err.status,
    isOperational: err.isOperational,
    url: req.originalUrl,
    method: req.method,
    ip: req.ip,
  });

  // Operational, trusted error: send message to client
  if (err.isOperational) {
    return res.status(err.statusCode || 500).json({
      status: err.status || 'error',
      message: err.message || 'An error occurred',
      validationErrors: err.validationErrors || undefined,
    });
  } else {
    // Programming or other unknown error: don't leak error details
    logger.error('🚨 UNKNOWN ERROR:', err);
    
    return res.status(500).json({
      status: "error",
      message: "Something went very wrong!",
    });
  }
};

module.exports = (err, req, res, next) => {
  // تأكد من أن الخطأ هو كائن
  if (!(err instanceof Error)) {
    err = new Error(err || 'Unknown error');
  }
  
  err.statusCode = err.statusCode || 500;
  err.status = err.status || "error";

  // تسجيل معلومات أساسية عن الخطأ
  logger.error(`❌ Error occurred: ${err.message} - Status: ${err.statusCode} - URL: ${req.originalUrl}`);

  // تأكد من أن res.headersSent لم يتم تعيينه بعد
  if (res.headersSent) {
    logger.warn('Headers already sent, cannot send error response');
    return next(err);
  }

  try {
    if (process.env.NODE_ENV === "development") {
      return sendErrorDev(err, req, res);
    } else {
      let error = { ...err };
      error.message = err.message;
      error.name = err.name;

      if (error.name === "CastError") error = handleCastErrorDB(error);
      if (error.name === "SequelizeUniqueConstraintError")
        error = handleDuplicateFieldsDB(error);
      if (error.name === "SequelizeValidationError")
        error = handleValidationErrorDB(error);
      if (error.name === "JsonWebTokenError") error = handleJWTError();
      if (error.name === "TokenExpiredError") error = handleJWTExpiredError();

      return sendErrorProd(error, req, res);
    }
  } catch (e) {
    logger.error('Error in error handler:', e);
    return res.status(500).json({
      status: 'error',
      message: 'Error handler failed'
    });
  }
};

