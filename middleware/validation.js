const Joi = require('joi');
const logger = require('../utils/logger');
const AppError = require('../utils/appError');

// دالة للتحقق من البيانات
const validate = (schema) => {
  return (req, res, next) => {
    const { error } = schema.validate(req.body, { abortEarly: false });
    
    if (error) {
      const errorMessages = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message,
      }));
      
      logger.warn(`❌ Validation Error for ${req.method} ${req.originalUrl}: ${JSON.stringify(errorMessages)}`);
      
      return next(new AppError('Validation failed', 400, errorMessages));
    }
    
    logger.debug(`✅ Validation passed for ${req.method} ${req.originalUrl}`);
    next();
  };
};

// مخططات التحقق للنماذج المختلفة

// مخطط تسجيل الدخول
const loginSchema = Joi.object({
  username: Joi.string().min(3).max(50),
  email: Joi.string().email(),
  password: Joi.string().min(6).required(),
}).or('username', 'email').messages({
  'object.missing': 'يجب توفير اسم المستخدم أو البريد الإلكتروني',
});

// مخطط إنشاء مستخدم
const createUserSchema = Joi.object({
  username: Joi.string().min(3).max(50).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
  full_name: Joi.string().min(2).max(200).required(),
  phone: Joi.string().pattern(/^[0-9+\-\s()]+$/).min(10).max(20),
  role: Joi.string().valid('admin', 'manager', 'employee', 'technician', 'client').required(),
  governorate_id: Joi.number().integer().positive(),
});

// مخطط إنشاء عميل
const createClientSchema = Joi.object({
  name: Joi.string().min(2).max(200).required(),
  phone: Joi.string().pattern(/^[0-9+\-\s()]+$/).min(10).max(20).required(),
  phone2: Joi.string().pattern(/^[0-9+\-\s()]+$/).min(10).max(20).allow('', null),
  address: Joi.string().max(500),
  location: Joi.string().max(500),
  filter_id: Joi.number().integer().positive(),
  governorate_id: Joi.number().integer().positive(),
  is_internal: Joi.boolean().default(false),
  user_id: Joi.number().integer().positive().allow(null),
  notes: Joi.string().max(1000),
  client_secret_code: Joi.string().max(10),
  is_active_for_visits: Joi.boolean().default(true),
  registration_date: Joi.date(),
  client_type: Joi.string().valid('individual', 'company').default('individual'),
});

// مخطط إنشاء فني
const createTechnicianSchema = Joi.object({
  user_id: Joi.number().integer().positive().required(),
  name: Joi.string().min(2).max(200).required(),
  phone: Joi.string().pattern(/^[0-9+\-\s()]+$/).min(10).max(20),
  phone2: Joi.string().pattern(/^[0-9+\-\s()]+$/).min(10).max(20).allow('', null),
  address: Joi.string().max(500),
  national_id: Joi.string().max(20),
  governorate_id: Joi.number().integer().positive(),
  hire_date: Joi.date(),
  salary: Joi.number().positive(),
  specialization: Joi.string().max(1000),
  experience_years: Joi.number().integer().min(0).default(0),
  notes: Joi.string().max(1000),
});

// مخطط إنشاء منتج
const createProductSchema = Joi.object({
  name: Joi.string().min(2).max(200).required(),
  description: Joi.string().max(1000),
  price: Joi.number().positive().required(),
  cost: Joi.number().positive(),
  category: Joi.string().max(100),
  brand: Joi.string().max(100),
  model: Joi.string().max(100),
  specifications: Joi.string().max(2000),
  warranty_period: Joi.number().integer().min(0),
  is_active: Joi.boolean().default(true),
  stock_quantity: Joi.number().integer().min(0).default(0),
  minimum_stock: Joi.number().integer().min(0).default(0),
});

// Todo: Add more schemas as needed
// مخطط إنشاء زيارة فنية
const createTechnicalVisitSchema = Joi.object({
  client_id: Joi.number().integer().positive().required(),
  technician_id: Joi.number().integer().positive().required(),
  visit_date: Joi.date().required(),
  visit_type: Joi.string().valid('installation', 'maintenance', 'repair', 'inspection').required(),
  status: Joi.string().valid('scheduled', 'in_progress', 'completed', 'cancelled', 'postponed').default('scheduled'),
  priority: Joi.string().valid('low', 'medium', 'high', 'urgent').default('medium'),
  estimated_duration: Joi.number().integer().min(15).max(480), // 15 دقيقة إلى 8 ساعات
  notes: Joi.string().max(1000),
  client_complaint: Joi.string().max(1000),
});

// A schema for visit details (used in technical visits)
const createVisitDetailSchema = Joi.object({
  description: Joi.string().max(1000).required(),
  quantity: Joi.number().integer().min(1).required(),
  unit_price: Joi.number().positive().required(),
  total_price: Joi.number().positive().required(),
});

// مخطط إنشاء فاتورة
const createInvoiceSchema = Joi.object({
  client_id: Joi.number().integer().positive().required(),
  invoice_date: Joi.date().default(new Date()),
  due_date: Joi.date(),
  status: Joi.string().valid('draft', 'sent', 'paid', 'overdue', 'cancelled').default('draft'),
  subtotal: Joi.number().min(0).required(),
  tax_amount: Joi.number().min(0).default(0),
  discount_amount: Joi.number().min(0).default(0),
  total_amount: Joi.number().min(0).required(),
  payment_method: Joi.string().valid('cash', 'card', 'bank_transfer', 'installment'),
  notes: Joi.string().max(1000),
});

module.exports = {
  validate,
  schemas: {
    login: loginSchema,
    createUser: createUserSchema,
    createClient: createClientSchema,
    createTechnician: createTechnicianSchema,
    createProduct: createProductSchema,
    createTechnicalVisit: createTechnicalVisitSchema,
    createInvoice: createInvoiceSchema,
    createVisitDetail: createVisitDetailSchema,
  },
};

