const { Op } = require("sequelize");
const { sequelize } = require("../models");
const { 
  TechnicalVisit, 
  VisitDetail, 
  Customer, 
  CandleType, 
  Installment, 
  InstallmentPayment,
  Governorate 
} = require("../models");
const catchAsync = require("../utils/catchAsync");
const AppError = require("../utils/appError");

// الحصول على الزيارات المستحقة للشمعات
exports.getDueCandleVisits = catchAsync(async (req, res, next) => {
  const { customer_id, days_ahead = 0, governorate_id } = req.query;

  // بناء شروط الاستعلام
  const whereConditions = {};
  if (customer_id) whereConditions.customer_id = customer_id;

  const customerWhereConditions = {};
  if (governorate_id) customerWhereConditions.governorate_id = governorate_id;

  // استعلام للحصول على الشمعات المستحقة للتغيير
  const query = `
    SELECT 
      tv.customer_id,
      c.name as customer_name,
      c.phone as customer_phone,
      c.address as customer_address,
      g.name as governorate_name,
      vd.item_name as candle_name,
      ct.position as candle_position,
      ct.replacement_months,
      tv.visit_date as last_replacement_date,
      DATE_ADD(tv.visit_date, INTERVAL ct.replacement_months MONTH) as due_date,
      DATEDIFF(CURDATE(), DATE_ADD(tv.visit_date, INTERVAL ct.replacement_months MONTH)) as days_overdue,
      ct.selling_price as candle_price
    FROM visit_details vd
    JOIN technical_visits tv ON vd.visit_id = tv.id
    JOIN customers c ON tv.customer_id = c.id
    LEFT JOIN governorates g ON c.governorate_id = g.id
    JOIN candle_types ct ON vd.item_id = ct.id
    WHERE vd.item_type = 'candle' 
      AND vd.is_replaced = true
      AND tv.status = 'completed'
      AND DATE_ADD(tv.visit_date, INTERVAL ct.replacement_months MONTH) <= DATE_ADD(CURDATE(), INTERVAL :days_ahead DAY)
      ${customer_id ? 'AND tv.customer_id = :customer_id' : ''}
      ${governorate_id ? 'AND c.governorate_id = :governorate_id' : ''}
    ORDER BY due_date ASC
  `;

  const replacements = { days_ahead };
  if (customer_id) replacements.customer_id = customer_id;
  if (governorate_id) replacements.governorate_id = governorate_id;

  const results = await sequelize.query(query, {
    replacements,
    type: sequelize.QueryTypes.SELECT
  });

  // تجميع النتائج حسب العميل
  const customerVisits = {};
  results.forEach(row => {
    const customerId = row.customer_id;
    if (!customerVisits[customerId]) {
      customerVisits[customerId] = {
        customer_id: customerId,
        customer_name: row.customer_name,
        customer_phone: row.customer_phone,
        customer_address: row.customer_address,
        governorate: row.governorate_name,
        due_candles: [],
        total_due_candles: 0,
        priority: 'low'
      };
    }

    const daysOverdue = row.days_overdue || 0;
    customerVisits[customerId].due_candles.push({
      candle_name: row.candle_name,
      candle_position: row.candle_position,
      last_replacement_date: row.last_replacement_date,
      due_date: row.due_date,
      days_overdue: daysOverdue,
      replacement_months: row.replacement_months,
      candle_price: parseFloat(row.candle_price || 0)
    });

    customerVisits[customerId].total_due_candles++;

    // تحديد الأولوية
    if (daysOverdue > 7) {
      customerVisits[customerId].priority = 'high';
    } else if (daysOverdue > 0) {
      customerVisits[customerId].priority = 'medium';
    }
  });

  const dueVisits = Object.values(customerVisits);

  // إحصائيات
  const summary = {
    overdue: dueVisits.filter(v => v.due_candles.some(c => c.days_overdue > 0)).length,
    due_today: dueVisits.filter(v => v.due_candles.some(c => c.days_overdue === 0)).length,
    due_this_week: dueVisits.filter(v => v.due_candles.some(c => c.days_overdue >= -7 && c.days_overdue <= 0)).length
  };

  res.status(200).json({
    success: true,
    data: {
      due_visits: dueVisits,
      total_customers: dueVisits.length,
      summary
    }
  });
});

// الحصول على الأقساط المستحقة
exports.getDueInstallments = catchAsync(async (req, res, next) => {
  const { customer_id, days_ahead = 0, governorate_id } = req.query;

  // بناء شروط الاستعلام
  const whereConditions = {
    status: 'active',
    remaining_amount: { [Op.gt]: 0 }
  };
  if (customer_id) whereConditions.customer_id = customer_id;

  const customerWhereConditions = {};
  if (governorate_id) customerWhereConditions.governorate_id = governorate_id;

  // استعلام للحصول على الأقساط المستحقة
  const query = `
    SELECT 
      i.id as installment_id,
      i.customer_id,
      c.name as customer_name,
      c.phone as customer_phone,
      c.address as customer_address,
      g.name as governorate_name,
      i.total_amount,
      i.monthly_payment,
      i.remaining_amount,
      i.start_date,
      COALESCE(MAX(ip.payment_date), i.start_date) as last_payment_date,
      DATE_ADD(COALESCE(MAX(ip.payment_date), i.start_date), INTERVAL 1 MONTH) as next_due_date,
      DATEDIFF(CURDATE(), DATE_ADD(COALESCE(MAX(ip.payment_date), i.start_date), INTERVAL 1 MONTH)) as days_overdue,
      CASE 
        WHEN DATEDIFF(CURDATE(), DATE_ADD(COALESCE(MAX(ip.payment_date), i.start_date), INTERVAL 1 MONTH)) > 0 
        THEN i.monthly_payment 
        ELSE 0 
      END as overdue_amount
    FROM installments i
    JOIN customers c ON i.customer_id = c.id
    LEFT JOIN governorates g ON c.governorate_id = g.id
    LEFT JOIN installment_payments ip ON i.id = ip.installment_id
    WHERE i.status = 'active' 
      AND i.remaining_amount > 0
      AND DATE_ADD(COALESCE(MAX(ip.payment_date), i.start_date), INTERVAL 1 MONTH) <= DATE_ADD(CURDATE(), INTERVAL :days_ahead DAY)
      ${customer_id ? 'AND i.customer_id = :customer_id' : ''}
      ${governorate_id ? 'AND c.governorate_id = :governorate_id' : ''}
    GROUP BY i.id, i.customer_id, c.name, c.phone, c.address, g.name, 
             i.total_amount, i.monthly_payment, i.remaining_amount, i.start_date
    ORDER BY next_due_date ASC
  `;

  const replacements = { days_ahead };
  if (customer_id) replacements.customer_id = customer_id;
  if (governorate_id) replacements.governorate_id = governorate_id;

  const results = await sequelize.query(query, {
    replacements,
    type: sequelize.QueryTypes.SELECT
  });

  // معالجة النتائج
  const dueInstallments = results.map(row => {
    const daysOverdue = row.days_overdue || 0;
    let priority = 'low';
    
    if (daysOverdue > 7) {
      priority = 'high';
    } else if (daysOverdue > 0) {
      priority = 'medium';
    }

    return {
      customer_id: row.customer_id,
      customer_name: row.customer_name,
      customer_phone: row.customer_phone,
      customer_address: row.customer_address,
      governorate: row.governorate_name,
      installment_id: row.installment_id,
      total_amount: parseFloat(row.total_amount),
      monthly_payment: parseFloat(row.monthly_payment),
      remaining_amount: parseFloat(row.remaining_amount),
      last_payment_date: row.last_payment_date,
      next_due_date: row.next_due_date,
      days_overdue: daysOverdue,
      overdue_amount: parseFloat(row.overdue_amount || 0),
      priority
    };
  });

  // إحصائيات
  const totalOverdueAmount = dueInstallments.reduce((sum, inst) => sum + inst.overdue_amount, 0);
  const summary = {
    overdue: dueInstallments.filter(inst => inst.days_overdue > 0).length,
    due_today: dueInstallments.filter(inst => inst.days_overdue === 0).length,
    due_this_week: dueInstallments.filter(inst => inst.days_overdue >= -7 && inst.days_overdue <= 0).length
  };

  res.status(200).json({
    success: true,
    data: {
      due_installments: dueInstallments,
      total_customers: dueInstallments.length,
      total_overdue_amount: totalOverdueAmount,
      summary
    }
  });
});

// الحصول على ملخص شامل للزيارات والأقساط المستحقة
exports.getDueSummary = catchAsync(async (req, res, next) => {
  // استدعاء كلا الدالتين
  const candleVisitsReq = { ...req, query: { ...req.query } };
  const installmentsReq = { ...req, query: { ...req.query } };

  // محاكاة استجابة للحصول على البيانات
  let candleVisitsData, installmentsData;

  try {
    // الحصول على بيانات الزيارات المستحقة
    const candleVisitsRes = {
      status: (code) => ({ json: (data) => { candleVisitsData = data; } })
    };
    await exports.getDueCandleVisits(candleVisitsReq, candleVisitsRes, next);

    // الحصول على بيانات الأقساط المستحقة
    const installmentsRes = {
      status: (code) => ({ json: (data) => { installmentsData = data; } })
    };
    await exports.getDueInstallments(installmentsReq, installmentsRes, next);

    // دمج البيانات
    const summary = {
      total_due_visits: candleVisitsData.data.total_customers,
      total_due_installments: installmentsData.data.total_customers,
      total_overdue_amount: installmentsData.data.total_overdue_amount,
      high_priority_customers: [
        ...candleVisitsData.data.due_visits.filter(v => v.priority === 'high'),
        ...installmentsData.data.due_installments.filter(i => i.priority === 'high')
      ].length
    };

    res.status(200).json({
      success: true,
      data: {
        due_candle_visits: candleVisitsData.data.due_visits,
        due_installments: installmentsData.data.due_installments,
        summary
      }
    });

  } catch (error) {
    return next(new AppError('خطأ في الحصول على البيانات المجمعة', 500));
  }
});

