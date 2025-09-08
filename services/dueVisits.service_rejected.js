// const { Op, literal } = require("sequelize");
// const { sequelize } = require("../models");
// const { 
//   TechnicalVisit, 
//   VisitDetail, 
//   Customer, 
//   CandleType, 
//   Installment, 
//   InstallmentPayment,
//   Governorate 
// } = require("../models");
// const AppError = require("../utils/appError");
// const logger = require("../utils/logger");

// class DueVisitsService {
  
//   // الحصول على الزيارات المستحقة للشمعات
//   async getDueCandleVisits(options = {}) {
//     const { customer_id, days_ahead = 0, governorate_id } = options;

//     try {
//       const whereConditions = {
//         item_type: 'candle',
//         is_replaced: true,
//       };

//       const includeConditions = [
//         {
//           model: TechnicalVisit,
//           as: 'TechnicalVisit',
//           where: {
//             status: 'completed',
//             [Op.and]: [
//               sequelize.where(
//                 sequelize.fn('DATE_ADD', 
//                   sequelize.col('`TechnicalVisit`.`visit_date`'), 
//                   sequelize.literal('INTERVAL `CandleType`.`replacement_months` MONTH')
//                 ), 
//                 { [Op.lte]: sequelize.fn('CURDATE') }
//               ),
//               sequelize.where(
//                 sequelize.fn('DATE_ADD', 
//                   sequelize.col('`TechnicalVisit`.`visit_date`'), 
//                   sequelize.literal('INTERVAL `CandleType`.`replacement_months` MONTH')
//                 ), 
//                 { [Op.lte]: sequelize.fn('DATE_ADD', sequelize.fn('CURDATE'), sequelize.literal(`INTERVAL ${days_ahead} DAY`)) }
//                 )
//             ]
//           },
//           include: [
//             {
//               model: Customer,
//               as: 'Customer',
//               attributes: ['id', 'name', 'phone', 'address'],
//               include: {
//                 model: Governorate,
//                 as: 'Governorate',
//                 attributes: ['name']
//               },
//             },
//           ],
//         },
//         {
//           model: CandleType,
//           as: 'CandleType',
//           attributes: ['name', 'position', 'replacement_months', 'selling_price'],
//         },
//       ];

//       if (customer_id) {
//         // Apply customer_id filter directly to the Customer model's where clause
//         includeConditions[0].include[0].where = { id: customer_id };
//       }

//       if (governorate_id) {
//         // Apply governorate_id filter directly to the Governorate model's where clause
//         includeConditions[0].include[0].include.where = { id: governorate_id };
//       }

//       const results = await VisitDetail.findAll({
//         where: whereConditions,
//         include: includeConditions,
//         attributes: [
//           'item_name',
//           [literal('`TechnicalVisit.customer_id`'), 'customer_id'],
//           [literal('`TechnicalVisit.Customer.name`'), 'customer_name'],
//           [literal('`TechnicalVisit.Customer.phone`'), 'customer_phone'],
//           [literal('`TechnicalVisit.Customer.address`'), 'customer_address'],
//           [literal('`TechnicalVisit.Customer.Governorate.name`'), 'governorate_name'],
//           [literal('`CandleType.name`'), 'candle_name'],
//           [literal('`CandleType.position`'), 'candle_position'],
//           [literal('`CandleType.replacement_months`'), 'replacement_months'],
//           [literal('`TechnicalVisit.visit_date`'), 'last_replacement_date'],
//           [literal('DATE_ADD(`TechnicalVisit`.`visit_date`, INTERVAL `CandleType`.`replacement_months` MONTH)'), 'due_date'],
//           [literal('DATEDIFF(CURDATE(), DATE_ADD(`TechnicalVisit`.`visit_date`, INTERVAL `CandleType`.`replacement_months` MONTH))'), 'days_overdue'],
//           [literal('`CandleType.selling_price`'), 'candle_price'],
//         ],
//         order: [[literal('due_date'), 'ASC']],
//         raw: true,
//       });

//       return this._processCandleVisitsResults(results);
//     } catch (error) {
//       logger.error('Error in getDueCandleVisits:', error);
//       throw new AppError('خطأ في الحصول على الزيارات المستحقة للشمعات', 500);
//     }
//   }

//   // الحصول على الأقساط المستحقة
//   async getDueInstallments(options = {}) {
//     const { customer_id, days_ahead = 0, governorate_id } = options;

//     try {
//       const query = `
//         SELECT 
//           i.id as installment_id,
//           i.customer_id,
//           c.name as customer_name,
//           c.phone as customer_phone,
//           c.address as customer_address,
//           g.name as governorate_name,
//           i.total_amount,
//           i.monthly_payment,
//           i.remaining_amount,
//           i.start_date,
//           COALESCE(MAX(ip.payment_date), i.start_date) as last_payment_date,
//           DATE_ADD(COALESCE(MAX(ip.payment_date), i.start_date), INTERVAL 1 MONTH) as next_due_date,
//           DATEDIFF(CURDATE(), DATE_ADD(COALESCE(MAX(ip.payment_date), i.start_date), INTERVAL 1 MONTH)) as days_overdue,
//           CASE 
//             WHEN DATEDIFF(CURDATE(), DATE_ADD(COALESCE(MAX(ip.payment_date), i.start_date), INTERVAL 1 MONTH)) > 0 
//             THEN i.monthly_payment 
//             ELSE 0 
//           END as overdue_amount
//         FROM installments i
//         JOIN customers c ON i.customer_id = c.id
//         LEFT JOIN governorates g ON c.governorate_id = g.id
//         LEFT JOIN installment_payments ip ON i.id = ip.installment_id
//         WHERE i.status = 'active' 
//           AND i.remaining_amount > 0
//           AND DATE_ADD(COALESCE(MAX(ip.payment_date), i.start_date), INTERVAL 1 MONTH) <= DATE_ADD(CURDATE(), INTERVAL :days_ahead DAY)
//           ${customer_id ? 'AND i.customer_id = :customer_id' : ''}
//           ${governorate_id ? 'AND c.governorate_id = :governorate_id' : ''}
//         GROUP BY i.id, i.customer_id, c.name, c.phone, c.address, g.name, 
//                  i.total_amount, i.monthly_payment, i.remaining_amount, i.start_date
//         ORDER BY next_due_date ASC
//       `;

//       const replacements = { days_ahead };
//       if (customer_id) replacements.customer_id = customer_id;
//       if (governorate_id) replacements.governorate_id = governorate_id;

//       const results = await sequelize.query(query, {
//         replacements,
//         type: sequelize.QueryTypes.SELECT
//       });

//       return this._processInstallmentsResults(results);
//     } catch (error) {
//       logger.error('Error in getDueInstallments:', error);
//       throw new AppError('خطأ في الحصول على الأقساط المستحقة', 500);
//     }
//   }

//   // الحصول على ملخص شامل
//   async getDueSummary(options = {}) {
//     try {
//       const [candleVisits, installments] = await Promise.all([
//         this.getDueCandleVisits(options),
//         this.getDueInstallments(options)
//       ]);

//       const summary = {
//         total_due_visits: candleVisits.total_customers,
//         total_due_installments: installments.total_customers,
//         total_overdue_amount: installments.total_overdue_amount,
//         high_priority_customers: [
//           ...candleVisits.due_visits.filter(v => v.priority === 'high'),
//           ...installments.due_installments.filter(i => i.priority === 'high')
//         ].length
//       };

//       return {
//         due_candle_visits: candleVisits.due_visits,
//         due_installments: installments.due_installments,
//         summary
//       };
//     } catch (error) {
//       logger.error('Error in getDueSummary:', error);
//       throw new AppError('خطأ في الحصول على الملخص الشامل', 500);
//     }
//   }

//   // إنشاء زيارة فنية تلقائية للشمعات المستحقة
//   async createAutomaticCandleVisit(options = {}) {
//     const { customer_id, candle_type_id } = options;

//     try {
//       const visit = await TechnicalVisit.create({
//         customer_id,
//         visit_date: new Date(),
//         status: 'scheduled',
//         visit_type: 'maintenance',
//         notes: 'زيارة تلقائية لتغيير الشمعة المستحقة',
//         created_by: 'system'
//       });

//       // إضافة تفاصيل الزيارة
//       await VisitDetail.create({
//         technical_visit_id: visit.id,
//         candle_type_id,
//         item_type: 'candle',
//         item_name: 'شمعة مستحقة للتغيير',
//         is_replaced: false,
//         notes: 'شمعة مستحقة للتغيير حسب العمر الافتراضي'
//       });

//       logger.info(`Created automatic candle visit for customer ${customer_id}`);
//       return visit;
//     } catch (error) {
//       logger.error('Error in createAutomaticCandleVisit:', error);
//       throw new AppError('خطأ في إنشاء الزيارة التلقائية', 500);
//     }
//   }

//   // إنشاء تذكير للقسط المستحق
//   async createInstallmentReminder(options = {}) {
//     const { installment_id } = options;

//     try {
//       const installment = await Installment.findByPk(installment_id, {
//         include: [{ model: Customer, as: 'Customer' }]
//       });

//       if (!installment) {
//         throw new AppError('القسط غير موجود', 404);
//       }

//       // هنا يمكن إضافة منطق إرسال التذكير (SMS, Email, etc.)
//       const reminder = {
//         installment_id,
//         customer_id: installment.customer_id,
//         reminder_date: new Date(),
//         type: 'payment_due',
//         message: `تذكير: لديك قسط مستحق بقيمة ${installment.monthly_payment} دينار`,
//         status: 'sent'
//       };

//       logger.info(`Created installment reminder for customer ${installment.customer_id}`);
//       return reminder;
//     } catch (error) {
//       logger.error('Error in createInstallmentReminder:', error);
//       throw new AppError('خطأ في إنشاء تذكير القسط', 500);
//     }
//   }

//   // معالجة نتائج الزيارات المستحقة للشمعات
//   _processCandleVisitsResults(results) {
//     const customerVisits = {};
    
//     results.forEach(row => {
//       const customerId = row.customer_id;
//       if (!customerVisits[customerId]) {
//         customerVisits[customerId] = {
//           customer_id: customerId,
//           customer_name: row.customer_name,
//           customer_phone: row.customer_phone,
//           customer_address: row.customer_address,
//           governorate: row.governorate_name,
//           due_candles: [],
//           total_due_candles: 0,
//           priority: 'low'
//         };
//       }

//       const daysOverdue = row.days_overdue || 0;
//       customerVisits[customerId].due_candles.push({
//         candle_name: row.candle_name,
//         candle_position: row.candle_position,
//         last_replacement_date: row.last_replacement_date,
//         due_date: row.due_date,
//         days_overdue: daysOverdue,
//         replacement_months: row.replacement_months,
//         candle_price: parseFloat(row.candle_price || 0)
//       });

//       customerVisits[customerId].total_due_candles++;

//       if (daysOverdue > 7) {
//         customerVisits[customerId].priority = 'high';
//       } else if (daysOverdue > 0) {
//         customerVisits[customerId].priority = 'medium';
//       }
//     });

//     const dueVisits = Object.values(customerVisits);

//     const summary = {
//       overdue: dueVisits.filter(v => v.due_candles.some(c => c.days_overdue > 0)).length,
//       due_today: dueVisits.filter(v => v.due_candles.some(c => c.days_overdue === 0)).length,
//       due_this_week: dueVisits.filter(v => v.due_candles.some(c => c.days_overdue >= -7 && c.days_overdue <= 0)).length
//     };

//     return {
//       due_visits: dueVisits,
//       total_customers: dueVisits.length,
//       summary
//     };
//   }

//   // معالجة نتائج الأقساط المستحقة
//   _processInstallmentsResults(results) {
//     const dueInstallments = results.map(row => {
//       const daysOverdue = row.days_overdue || 0;
//       let priority = 'low';
      
//       if (daysOverdue > 7) {
//         priority = 'high';
//       } else if (daysOverdue > 0) {
//         priority = 'medium';
//       }

//       return {
//         customer_id: row.customer_id,
//         customer_name: row.customer_name,
//         customer_phone: row.customer_phone,
//         customer_address: row.customer_address,
//         governorate: row.governorate_name,
//         installment_id: row.installment_id,
//         total_amount: parseFloat(row.total_amount),
//         monthly_payment: parseFloat(row.monthly_payment),
//         remaining_amount: parseFloat(row.remaining_amount),
//         last_payment_date: row.last_payment_date,
//         next_due_date: row.next_due_date,
//         days_overdue: daysOverdue,
//         overdue_amount: parseFloat(row.overdue_amount || 0),
//         priority
//       };
//     });

//     const totalOverdueAmount = dueInstallments.reduce((sum, inst) => sum + inst.overdue_amount, 0);
//     const summary = {
//       overdue: dueInstallments.filter(inst => inst.days_overdue > 0).length,
//       due_today: dueInstallments.filter(inst => inst.days_overdue === 0).length,
//       due_this_week: dueInstallments.filter(inst => inst.days_overdue >= -7 && inst.days_overdue <= 0).length
//     };

//     return {
//       due_installments: dueInstallments,
//       total_customers: dueInstallments.length,
//       total_overdue_amount: totalOverdueAmount,
//       summary
//     };
//   }
// }

// module.exports = new DueVisitsService();



