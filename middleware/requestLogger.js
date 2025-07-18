const morgan = require('morgan');
const logger = require('../utils/logger');

// تخصيص تنسيق Morgan
const morganFormat = ':method :url :status :res[content-length] - :response-time ms';

// إنشاء stream مخصص لـ Morgan
const stream = {
  write: (message) => {
    // إزالة السطر الجديد من نهاية الرسالة
    const logMessage = message.trim();
    logger.http(logMessage);
  },
};

// تكوين Morgan middleware
const requestLogger = morgan(morganFormat, {
  stream,
  skip: (req, res) => {
    // تخطي تسجيل الطلبات الناجحة في الإنتاج
    return process.env.NODE_ENV === 'production' && res.statusCode < 400;
  },
});

// Middleware إضافي لتسجيل تفاصيل أكثر
const detailedRequestLogger = (req, res, next) => {
  const startTime = Date.now();
  
  // تسجيل بداية الطلب
  logger.info(`🔵 ${req.method} ${req.originalUrl} - IP: ${req.ip} - User-Agent: ${req.get('User-Agent')}`);
  
  // تسجيل البيانات المرسلة (إذا كانت موجودة)
  if (req.body && Object.keys(req.body).length > 0) {
    // إخفاء كلمات المرور من اللوج
    const sanitizedBody = { ...req.body };
    if (sanitizedBody.password) sanitizedBody.password = '[HIDDEN]';
    if (sanitizedBody.password_hash) sanitizedBody.password_hash = '[HIDDEN]';
    
    logger.debug(`📝 Request Body: ${JSON.stringify(sanitizedBody)}`);
  }
  
  // تسجيل Query Parameters
  if (req.query && Object.keys(req.query).length > 0) {
    logger.debug(`🔍 Query Params: ${JSON.stringify(req.query)}`);
  }
  
  // تسجيل Headers المهمة
  const importantHeaders = {
    'content-type': req.get('Content-Type'),
    'authorization': req.get('Authorization') ? '[TOKEN PROVIDED]' : 'None',
    'user-agent': req.get('User-Agent'),
  };
  logger.debug(`📋 Headers: ${JSON.stringify(importantHeaders)}`);
  
  // تسجيل نهاية الطلب
  res.on('finish', () => {
    const duration = Date.now() - startTime;
    const statusColor = res.statusCode >= 400 ? '🔴' : '🟢';
    
    logger.info(`${statusColor} ${req.method} ${req.originalUrl} - ${res.statusCode} - ${duration}ms`);
    
    // تسجيل الأخطاء
    if (res.statusCode >= 400) {
      logger.warn(`⚠️ Error Response: ${res.statusCode} ${res.statusMessage} for ${req.method} ${req.originalUrl}`);
    }
  });
  
  next();
};

module.exports = {
  requestLogger,
  detailedRequestLogger,
};

