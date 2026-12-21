const Joi = require('joi');
const logger = require('../utils/logger');
const AppError = require('../utils/appError');

// دالة للتحقق من البيانات
// Middleware للتحقق من البيانات الواردة في الطلب
// Usage: app.post('/endpoint', validate(schema), controllerFunction);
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

// create a schema for updating client location
const updateClientLocationSchema = Joi.object({
  latitude: Joi.number().required(),
  longitude: Joi.number().required(),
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
  filter_id: Joi.number().integer().positive().required(),
  technician_id: Joi.number().integer().positive().required(),
  responsible_employee_id: Joi.number().integer().positive().required(),
  visit_date: Joi.date().required(),
  scheduled_time: Joi.string()
    .pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?$/)
    .message("scheduled_time must be in HH:mm or HH:mm:ss format")
    .optional(),
  visit_type: Joi.string()
    .valid('maintenance', 'repair', 'installation', 'inspection', 'installment_collection')
    .default('maintenance'),
  tds: Joi.number().integer().min(0).optional(),
  ph: Joi.number().min(0).max(14).precision(1).optional(),
  total_cost: Joi.number().min(0).precision(2).default(0),
  total_cost_for_changed_items: Joi.number().min(0).precision(2).default(0),
  labor_cost: Joi.number().min(0).precision(2).default(0),
  other_cost: Joi.number().min(0).precision(2).default(0),
  discount_amount: Joi.number().min(0).precision(2).default(0),
  remaining_after_discount: Joi.number().min(0).precision(2).default(0),
  paid_amount: Joi.number().min(0).precision(2).default(0),
  remaining_amount: Joi.number().min(0).precision(2).default(0),
  visitDetails: Joi.array().items(Joi.object({
    id: Joi.number().integer().positive().optional(),
    item_type: Joi.string().valid('candle', 'spare_part').required(),
    candle_type_id: Joi.number().integer().positive().optional(),
    spare_part_id: Joi.number().integer().positive().optional(),
    quantity: Joi.number().integer().min(1).default(1),
    last_changed_date: Joi.date().optional(),
    notes: Joi.string().allow('', null).optional()
  })).default([]),
  notes: Joi.string().allow('', null),
  client_feedback: Joi.string().allow('', null),
  client_rating: Joi.number().integer().min(1).max(5).optional(),
  status: Joi.string()
    .valid('scheduled', 'on_the_way', 'in_progress', 'completed', 'cancelled', 'rescheduled')
    .default('scheduled'),
  created_by: Joi.number().integer().positive().optional(),
  completed_at: Joi.date().optional(),
  created_at: Joi.date().optional(),
  updated_at: Joi.date().optional(),
});

// module.exports = { createTechnicalVisitSchema };
// const createTechnicalVisitSchema = Joi.object({
//   client_id: Joi.number().integer().positive().required(),
//   technician_id: Joi.number().integer().positive().required(),
//   visit_date: Joi.date().required(),
//   visit_type: Joi.string().valid('installation', 'maintenance', 'repair', 'inspection').required(),
//   status: Joi.string().valid('scheduled', 'in_progress', 'completed', 'cancelled', 'postponed').default('scheduled'),
//   priority: Joi.string().valid('low', 'medium', 'high', 'urgent').default('medium'),
//   estimated_duration: Joi.number().integer().min(15).max(480), // 15 دقيقة إلى 8 ساعات
//   notes: Joi.string().max(1000),
//   client_complaint: Joi.string().max(1000),
// });

// A schema for visit details (used in technical visits)
const createVisitDetailSchema = Joi.object({
  description: Joi.string().max(1000).required(),
  quantity: Joi.number().integer().min(1).required(),
  unit_price: Joi.number().positive().required(),
  total_price: Joi.number().positive().required(),
  item_type: Joi.string().valid('candle', 'spare_part', 'service', 'product').required(),
  item_id: Joi.number().integer().positive().allow(null),
  item_name: Joi.string().max(200).required(),
  // visit_id: Joi.number().integer().positive().required(), // Uncomment if visit_id is needed
});

// مخطط إنشاء فاتورة
const createInvoiceSchema = Joi.object({
  client_id: Joi.number().integer().positive().required(),
  invoice_number: Joi.string().max(20).required(),
  paid_amount: Joi.number().min(0).default(0),
  // invoice_items: Joi.array().items(createInvoiceItemSchema).required(),
  remaining_amount: Joi.number().min(0).default(0),
  invoice_date: Joi.date().default(new Date()),
  due_date: Joi.date(),
  status: Joi.string().valid('draft', 'sent', 'paid', 'overdue', 'cancelled').default('draft'),
  subtotal: Joi.number().min(0).required(),
  tax_amount: Joi.number().min(0).default(0),
  discount_amount: Joi.number().min(0).default(0),
  total_amount: Joi.number().min(0).required(),
  payment_method: Joi.string().valid('cash', 'card', 'bank_transfer', 'installment'),
  technical_visit_id: Joi.number().integer().positive().allow(null),
  created_by: Joi.number().integer().positive(),
  // description: Joi.string().max(2000),
  notes: Joi.string().max(1000),
});

// createInvoiceItemSchema can be reused for invoice items if needed
const createInvoiceItemSchema = Joi.object({
  invoice_id: Joi.number().integer().positive().required(), // Uncomment if invoice_id is needed
  item_id: Joi.number().integer().positive().allow(null),
  item_name: Joi.string().max(200).required(),
  item_type: Joi.string().valid('candle', 'spare_part', 'service', 'product').required(),
  description: Joi.string().max(1000).required(),
  quantity: Joi.number().integer().min(1).required(),
  unit_price: Joi.number().positive().required(),
  total_price: Joi.number().positive().required(),
});

// Create daily assignment schema
const createDailyAssignmentSchema = Joi.object({
  client_id: Joi.number().integer().positive().required(),  
  technician_id: Joi.number().integer().positive().required(),
  filter_id: Joi.number().integer().positive().required(),
  installment_id: Joi.number().integer().positive(),
  technical_visit_id: Joi.number().integer().positive(),
  assignment_date: Joi.date().required(),
  expected_amount: Joi.number().min(0).precision(2),
  collected_amount: Joi.number().min(0).precision(2).default(0),
  commission_amount: Joi.number().min(0).precision(2).default(0),
  completion_notes: Joi.string().max(1000),
  // completion_photos: Joi.array().items(Joi.string().uri()),
  visit_date: Joi.date().required(),
  start_time: Joi.date().required(),
  end_time: Joi.date().required(),
  status: Joi.string().valid('pending', 'in_progress', 'completed', 'cancelled').default('pending'),
  notes: Joi.string().max(1000),
  priority: Joi.string().valid('low', 'medium', 'high', 'urgent').default('medium'),
  assignment_type: Joi.string().valid('installation', 'maintenance', 'repair', 'inspection', 'installment_collection').required(),
});

//! Update daily assignment schema
// const updateDailyAssignmentSchema = Joi.object({
//   client_id: Joi.number().integer().positive(),
//   technician_id: Joi.number().integer().positive(),
//   filter_id: Joi.number().integer().positive(),
//   installment_id: Joi.number().integer().positive(),
//   technical_visit_id: Joi.number().integer().positive(),
//   assignment_date: Joi.date().required(),
//   expected_amount: Joi.number().min(0).precision(2),
//   collected_amount: Joi.number().min(0).precision(2).default(0),
//   commission_amount: Joi.number().min(0).precision(2).default(0),
//   completion_notes: Joi.string().max(1000),
//   // completion_photos: Joi.array().items(Joi.string().uri()),
//   visit_date: Joi.date().required(),
//   start_time: Joi.date().required(),
//   end_time: Joi.date().required(),
//   status: Joi.string().valid('pending', 'in_progress', 'completed', 'cancelled').default('pending'),
//   notes: Joi.string().max(1000),
//   priority: Joi.string().valid('low', 'medium', 'high', 'urgent').default('medium'),
//   assignment_type: Joi.string().valid('installation', 'maintenance', 'repair', 'inspection', 'installment_collection').required(),
// });


// Export the validate middleware and schemas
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

