const request = require('supertest');
const app = require('../server');
const { sequelize } = require('../models');

describe('Due Visits API', () => {
  let authToken;
  let testCustomerId;

  beforeAll(async () => {
    // إعداد قاعدة البيانات للاختبار
    await sequelize.sync({ force: true });
    
    // تسجيل دخول للحصول على token
    const loginResponse = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'admin@filterx.com',
        password: 'password123'
      });
    
    authToken = loginResponse.body.token;
  });

  afterAll(async () => {
    await sequelize.close();
  });

  describe('GET /api/v1/due-visits/due-candle-visits', () => {
    it('should return due candle visits', async () => {
      const response = await request(app)
        .get('/api/v1/due-visits/due-candle-visits')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('due_visits');
      expect(response.body.data).toHaveProperty('total_customers');
      expect(response.body.data).toHaveProperty('summary');
    });

    it('should filter by customer_id', async () => {
      const response = await request(app)
        .get('/api/v1/due-visits/due-candle-visits?customer_id=1')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
    });

    it('should filter by days_ahead', async () => {
      const response = await request(app)
        .get('/api/v1/due-visits/due-candle-visits?days_ahead=30')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
    });
  });

  describe('GET /api/v1/due-visits/due-installments', () => {
    it('should return due installments', async () => {
      const response = await request(app)
        .get('/api/v1/due-visits/due-installments')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('due_installments');
      expect(response.body.data).toHaveProperty('total_customers');
      expect(response.body.data).toHaveProperty('total_overdue_amount');
      expect(response.body.data).toHaveProperty('summary');
    });

    it('should filter by governorate_id', async () => {
      const response = await request(app)
        .get('/api/v1/due-visits/due-installments?governorate_id=1')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
    });
  });

  describe('GET /api/v1/due-visits/due-summary', () => {
    it('should return comprehensive summary', async () => {
      const response = await request(app)
        .get('/api/v1/due-visits/due-summary')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('due_candle_visits');
      expect(response.body.data).toHaveProperty('due_installments');
      expect(response.body.data).toHaveProperty('summary');
      expect(response.body.data.summary).toHaveProperty('total_due_visits');
      expect(response.body.data.summary).toHaveProperty('total_due_installments');
      expect(response.body.data.summary).toHaveProperty('total_overdue_amount');
      expect(response.body.data.summary).toHaveProperty('high_priority_customers');
    });
  });

  describe('POST /api/v1/due-visits/automatic-candle-visit', () => {
    it('should create automatic candle visit', async () => {
      const response = await request(app)
        .post('/api/v1/due-visits/automatic-candle-visit')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          customer_id: 1,
          candle_type_id: 1
        })
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('visit');
    });

    it('should return error for missing required fields', async () => {
      const response = await request(app)
        .post('/api/v1/due-visits/automatic-candle-visit')
        .set('Authorization', `Bearer ${authToken}`)
        .send({})
        .expect(400);

      expect(response.body.success).toBe(false);
    });
  });

  describe('POST /api/v1/due-visits/installment-reminder', () => {
    it('should create installment reminder', async () => {
      const response = await request(app)
        .post('/api/v1/due-visits/installment-reminder')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          installment_id: 1
        })
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('reminder');
    });

    it('should return error for missing installment_id', async () => {
      const response = await request(app)
        .post('/api/v1/due-visits/installment-reminder')
        .set('Authorization', `Bearer ${authToken}`)
        .send({})
        .expect(400);

      expect(response.body.success).toBe(false);
    });
  });

  describe('Authorization Tests', () => {
    it('should require authentication', async () => {
      const response = await request(app)
        .get('/api/v1/due-visits/due-candle-visits')
        .expect(401);

      expect(response.body.success).toBe(false);
    });

    it('should restrict automatic visit creation to admin/technician', async () => {
      // هذا الاختبار يحتاج إلى token لمستخدم غير مخول
      // يمكن تطويره حسب نظام الصلاحيات في المشروع
    });
  });
});

