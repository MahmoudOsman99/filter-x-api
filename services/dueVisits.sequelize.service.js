// const { Op, literal, fn, col, where } = require("sequelize");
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

// class DueVisitsSequelizeService {
  
//   // الحصول على الزيارات المستحقة للشمعات باستخدام Sequelize بالكامل
//   async getDueCandleVisits(options = {}) {
//     const { customer_id, days_ahead = 0, governorate_id } = options;

//     try {
//       // بناء شروط الاستعلام
//       const whereConditions = {
//         item_type: 'candle',
//         is_replaced: true,
//       };

//       // بناء شروط الـ include
//       let customerInclude = {
//         model: Customer,
//         as: 'Customer',
//         attributes: ['id', 'name', 'phone', 'address'],
//         required: true,
//         include: {
//           model: Governorate,
//           as: 'Governorate',
//           attributes: ['name'],
//           required: false
//         }
//       };

//       // تطبيق فلتر العميل
//       if (customer_id) {
//         customerInclude.where = { id: customer_id };
//       }

//       // تطبيق فلتر المحافظة
//       if (governorate_id) {
//         customerInclude.include.where = { id: governorate_id };
//         customerInclude.include.required = true;
//       }

//       // الاستعلام الرئيسي
//       const results = await VisitDetail.findAll({
//         where: whereConditions,
//         include: [
//           {
//             model: TechnicalVisit,
//             as: 'TechnicalVisit',
//             attributes: ['id', 'customer_id', 'visit_date'],
//             where: {
//               status: 'completed',
//               // شرط معقد للتحقق من تاريخ الاستحقاق
//               [Op.and]: [
//                 // التحقق من أن الشمعة مستحقة (تاريخ الاستحقاق <= اليوم)
//                 where(
//                   fn('DATE_ADD', 
//                     col('TechnicalVisit.visit_date'), 
//                     literal('INTERVAL `CandleType`.`replacement_months` MONTH')
//                   ), 
//                   { [Op.lte]: fn('CURDATE') }
//                 ),
//                 // التحقق من أن الشمعة ضمن النطاق المطلوب (days_ahead)
//                 where(
//                   fn('DATE_ADD', 
//                     col('TechnicalVisit.visit_date'), 
//                     literal('INTERVAL `CandleType`.`replacement_months` MONTH')
//                   ), 
//                   { [Op.lte]: fn('DATE_ADD', fn('CURDATE'), literal(`INTERVAL ${days_ahead} DAY`)) }
//                 )
//               ]
//             },
//             required: true,
//             include: [customerInclude]
//           },
//           {
//             model: CandleType,
//             as: 'CandleType',
//             attributes: ['id', 'name', 'position', 'replacement_months', 'selling_price'],
//             required: true
//           }
//         ],
//         attributes: [
//           'id',
//           'item_name',
//           // استخدام literal للحصول على البيانات المطلوبة
//           [literal('`TechnicalVisit`.`customer_id`'), 'customer_id'],
//           [literal('`TechnicalVisit->Customer`.`name`'), 'customer_name'],
//           [literal('`TechnicalVisit->Customer`.`phone`'), 'customer_phone'],
//           [literal('`TechnicalVisit->Customer`.`address`'), 'customer_address'],
//           [literal('`TechnicalVisit->Customer->Governorate`.`name`'), 'governorate_name'],
//           [literal('`CandleType`.`name`'), 'candle_name'],
//           [literal('`CandleType`.`position`'), 'candle_position'],
//           [literal('`CandleType`.`replacement_months`'), 'replacement_months'],
//           [literal('`TechnicalVisit`.`visit_date`'), 'last_replacement_date'],
//           // حساب تاريخ الاستحقاق
//           [literal('DATE_ADD(`TechnicalVisit`.`visit_date`, INTERVAL `CandleType`.`replacement_months` MONTH)'), 'due_date'],
//           // حساب عدد الأيام المتأخرة
//           [literal('DATEDIFF(CURDATE(), DATE_ADD(`TechnicalVisit`.`visit_date`, INTERVAL `CandleType`.`replacement_months` MONTH))'), 'days_overdue'],
//           [literal('`CandleType`.`selling_price`'), 'candle_price']
//         ],
//         order: [
//           [literal('due_date'), 'ASC']
//         ],
//         raw: true,
//         nest: false
//       });

//       return this._processCandleVisitsResults(results);
//     } catch (error) {
//       logger.error('Error in getDueCandleVisits (Sequelize):', error);
//       throw new AppError('خطأ في الحصول على الزيارات المستحقة للشمعات', 500);
//     }
//   }

//   // الحصول على الأقساط المستحقة باستخدام Sequelize
//   async getDueInstallments(options = {}) {
//     const { customer_id, days_ahead = 0, governorate_id } = options;

//     try {
//       // بناء شروط العميل
//       let customerWhere = {};
//       if (customer_id) {
//         customerWhere.id = customer_id;
//       }

//       // بناء شروط المحافظة
//       let governorateInclude = {
//         model: Governorate,
//         as: 'Governorate',
//         attributes: ['name'],
//         required: false
//       };

//       if (governorate_id) {
//         governorateInclude.where = { id: governorate_id };
//         governorateInclude.required = true;
//       }

//       // الاستعلام باستخدام Sequelize
//       const installments = await Installment.findAll({
//         where: {
//           status: 'active',
//           remaining_amount: { [Op.gt]: 0 }
//         },
//         include: [
//           {
//             model: Customer,
//             as: 'Customer',
//             attributes: ['id', 'name', 'phone', 'address'],
//             where: customerWhere,
//             required: true,
//             include: [governorateInclude]
//           },
//           {
//             model: InstallmentPayment,
//             as: 'InstallmentPayments',
//             attributes: ['payment_date'],
//             required: false
//           }
//         ],
//         attributes: [
//           'id',
//           'customer_id',
//           'total_amount',
//           'monthly_payment',
//           'remaining_amount',
//           'start_date'
//         ],
//         order: [['start_date', 'ASC']]
//       });

//       // معالجة النتائج لحساب التواريخ المستحقة
//       const processedResults = installments.map(installment => {
//         const payments = installment.InstallmentPayments || [];
//         const lastPaymentDate = payments.length > 0 
//           ? new Date(Math.max(...payments.map(p => new Date(p.payment_date))))
//           : new Date(installment.start_date);

//         // حساب تاريخ القسط التالي
//         const nextDueDate = new Date(lastPaymentDate);
//         nextDueDate.setMonth(nextDueDate.getMonth() + 1);

//         // حساب الأيام المتأخرة
//         const today = new Date();
//         const daysOverdue = Math.floor((today - nextDueDate) / (1000 * 60 * 60 * 24));

//         // التحقق من أن القسط ضمن النطاق المطلوب
//         const maxDueDate = new Date();
//         maxDueDate.setDate(maxDueDate.getDate() + days_ahead);

//         if (nextDueDate <= maxDueDate) {
//           return {
//             installment_id: installment.id,
//             customer_id: installment.customer_id,
//             customer_name: installment.Customer.name,
//             customer_phone: installment.Customer.phone,
//             customer_address: installment.Customer.address,
//             governorate_name: installment.Customer.Governorate?.name || null,
//             total_amount: parseFloat(installment.total_amount),
//             monthly_payment: parseFloat(installment.monthly_payment),
//             remaining_amount: parseFloat(installment.remaining_amount),
//             start_date: installment.start_date,
//             last_payment_date: lastPaymentDate.toISOString().split('T')[0],
//             next_due_date: nextDueDate.toISOString().split('T')[0],
//             days_overdue: daysOverdue,
//             overdue_amount: daysOverdue > 0 ? parseFloat(installment.monthly_payment) : 0
//           };
//         }
//         return null;
//       }).filter(Boolean);

//       return this._processInstallmentsResults(processedResults);
//     } catch (error) {
//       logger.error('Error in getDueInstallments (Sequelize):', error);
//       throw new AppError('خطأ في الحصول على الأقساط المستحقة', 500);
//     }
//   }

//   // الحصول على ملخص شامل
//   async getDueSummary(options = {}) {
//     // console.log(`${options['customer_id']}ooooooo`);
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
//       logger.error('Error in getDueSummary (Sequelize):', error);
//       throw new AppError('خطأ في الحصول على الملخص الشامل', 500);
//     }
//   }

//   // إنشاء زيارة فنية تلقائية للشمعات المستحقة
//   async createAutomaticCandleVisit(options = {}) {
//     const { customer_id, candle_type_id } = options;

//     const transaction = await sequelize.transaction();

//     try {
//       const visit = await TechnicalVisit.create({
//         customer_id,
//         visit_date: new Date(),
//         status: 'scheduled',
//         visit_type: 'maintenance',
//         notes: 'زيارة تلقائية لتغيير الشمعة المستحقة',
//         created_by: 'system'
//       }, { transaction });

//       // إضافة تفاصيل الزيارة
//       await VisitDetail.create({
//         technical_visit_id: visit.id,
//         candle_type_id,
//         item_type: 'candle',
//         item_name: 'شمعة مستحقة للتغيير',
//         is_replaced: false,
//         notes: 'شمعة مستحقة للتغيير حسب العمر الافتراضي'
//       }, { transaction });

//       await transaction.commit();

//       logger.info(`Created automatic candle visit for customer ${customer_id}`);
//       return visit;
//     } catch (error) {
//       await transaction.rollback();
//       logger.error('Error in createAutomaticCandleVisit (Sequelize):', error);
//       throw new AppError('خطأ في إنشاء الزيارة التلقائية', 500);
//     }
//   }

//   // إنشاء تذكير للقسط المستحق
//   async createInstallmentReminder(options = {}) {
//     const { installment_id } = options;

//     try {
//       const installment = await Installment.findByPk(installment_id, {
//         include: [{ 
//           model: Customer, 
//           as: 'Customer',
//           attributes: ['id', 'name', 'phone']
//         }]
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
//         message: `تذكير: لديك قسط مستحق بقيمة ${installment.monthly_payment} جنيه`,
//         status: 'sent'
//       };

//       logger.info(`Created installment reminder for customer ${installment.customer_id}`);
//       return reminder;
//     } catch (error) {
//       logger.error('Error in createInstallmentReminder (Sequelize):', error);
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

//       // تحديد الأولوية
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
//         ...row,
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

// module.exports = new DueVisitsSequelizeService();



const { Op, literal, fn, col, where } = require("sequelize");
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
const AppError = require("../utils/appError");
const logger = require("../utils/logger");

class DueVisitsSequelizeService {
  
  // الحصول على الزيارات المستحقة للشمعات باستخدام Sequelize بالكامل
  async getDueCandleVisits(options = {}) {
    const { customer_id, days_ahead = 0, governorate_id } = options;

    try {
      // بناء شروط الاستعلام
      const whereConditions = {
        item_type: 'candle',
        is_replaced: true,
      };

      // بناء شروط الـ include
      let customerInclude = {
        model: Customer,
        as: 'Customer',
        attributes: ['id', 'name', 'phone', 'address'],
        required: true,
        include: {
          model: Governorate,
          as: 'Governorate',
          attributes: ['name'],
          required: false
        }
      };

      // تطبيق فلتر العميل
      if (customer_id) {
        customerInclude.where = { id: customer_id };
      }

      // تطبيق فلتر المحافظة
      if (governorate_id) {
        customerInclude.include.where = { id: governorate_id };
        customerInclude.include.required = true;
      }

      // الاستعلام الرئيسي
      const results = await VisitDetail.findAll({
        where: whereConditions,
        include: [
          {
            model: TechnicalVisit,
            as: 'TechnicalVisit',
            attributes: ['id', 'customer_id', 'visit_date'],
            where: {
              status: 'completed',
            },
            required: true,
            include: [customerInclude]
          },
          {
            model: CandleType,
            as: 'CandleType',
            attributes: ['id', 'name', 'position', 'replacement_months', 'selling_price'],
            required: true,
            // نقل شروط التاريخ هنا حيث يمكن الوصول إلى CandleType
            where: {
              [Op.and]: [
                // التحقق من أن الشمعة مستحقة (تاريخ الاستحقاق <= اليوم)
                where(
                  fn('DATE_ADD', 
                    col('`TechnicalVisit`.`visit_date`'), 
                    literal('INTERVAL `CandleType`.`replacement_months` MONTH')
                  ), 
                  { [Op.lte]: fn('CURDATE') }
                ),
                // التحقق من أن الشمعة ضمن النطاق المطلوب (days_ahead)
                where(
                  fn('DATE_ADD', 
                    col('`TechnicalVisit`.`visit_date`'), 
                    literal('INTERVAL `CandleType`.`replacement_months` MONTH')
                  ), 
                  { [Op.lte]: fn('DATE_ADD', fn('CURDATE'), literal(`INTERVAL ${days_ahead} DAY`)) }
                )
              ]
            }
          }
        ],
        attributes: [
          'id',
          'item_name',
          // استخدام literal للحصول على البيانات المطلوبة
          [literal('`TechnicalVisit`.`customer_id`'), 'customer_id'],
          [literal('`TechnicalVisit->Customer`.`name`'), 'customer_name'],
          [literal('`TechnicalVisit->Customer`.`phone`'), 'customer_phone'],
          [literal('`TechnicalVisit->Customer`.`address`'), 'customer_address'],
          [literal('`TechnicalVisit->Customer->Governorate`.`name`'), 'governorate_name'],
          [literal('`CandleType`.`name`'), 'candle_name'],
          [literal('`CandleType`.`position`'), 'candle_position'],
          [literal('`CandleType`.`replacement_months`'), 'replacement_months'],
          [literal('`TechnicalVisit`.`visit_date`'), 'last_replacement_date'],
          // حساب تاريخ الاستحقاق
          [literal('DATE_ADD(`TechnicalVisit`.`visit_date`, INTERVAL `CandleType`.`replacement_months` MONTH)'), 'due_date'],
          // حساب عدد الأيام المتأخرة
          [literal('DATEDIFF(CURDATE(), DATE_ADD(`TechnicalVisit`.`visit_date`, INTERVAL `CandleType`.`replacement_months` MONTH))'), 'days_overdue'],
          [literal('`CandleType`.`selling_price`'), 'candle_price']
        ],
        order: [
          [literal('due_date'), 'ASC']
        ],
        raw: true,
        nest: false
      });

      return this._processCandleVisitsResults(results);
    } catch (error) {
      logger.error('Error in getDueCandleVisits (Sequelize):', error);
      throw new AppError('خطأ في الحصول على الزيارات المستحقة للشمعات', 500);
    }
  }

  // الحصول على الأقساط المستحقة باستخدام Sequelize
  async getDueInstallments(options = {}) {
    const { customer_id, days_ahead = 0, governorate_id } = options;

    try {
      // بناء شروط العميل
      let customerWhere = {};
      if (customer_id) {
        customerWhere.id = customer_id;
      }

      // بناء شروط المحافظة
      let governorateInclude = {
        model: Governorate,
        as: 'Governorate',
        attributes: ['name'],
        required: false
      };

      if (governorate_id) {
        governorateInclude.where = { id: governorate_id };
        governorateInclude.required = true;
      }

      // الاستعلام باستخدام Sequelize
      const installments = await Installment.findAll({
        where: {
          status: 'active',
          remaining_amount: { [Op.gt]: 0 }
        },
        include: [
          {
            model: Customer,
            as: 'Customer',
            attributes: ['id', 'name', 'phone', 'address'],
            where: customerWhere,
            required: true,
            include: [governorateInclude]
          },
          {
            model: InstallmentPayment,
            as: 'InstallmentPayments',
            attributes: ['payment_date'],
            required: false
          }
        ],
        attributes: [
          'id',
          'customer_id',
          'total_amount',
          'monthly_payment',
          'remaining_amount',
          'start_date'
        ],
        order: [['start_date', 'ASC']]
      });

      // معالجة النتائج لحساب التواريخ المستحقة
      const processedResults = installments.map(installment => {
        const payments = installment.InstallmentPayments || [];
        const lastPaymentDate = payments.length > 0 
          ? new Date(Math.max(...payments.map(p => new Date(p.payment_date))))
          : new Date(installment.start_date);

        // حساب تاريخ القسط التالي
        const nextDueDate = new Date(lastPaymentDate);
        nextDueDate.setMonth(nextDueDate.getMonth() + 1);

        // حساب الأيام المتأخرة
        const today = new Date();
        const daysOverdue = Math.floor((today - nextDueDate) / (1000 * 60 * 60 * 24));

        // التحقق من أن القسط ضمن النطاق المطلوب
        const maxDueDate = new Date();
        maxDueDate.setDate(maxDueDate.getDate() + days_ahead);

        if (nextDueDate <= maxDueDate) {
          return {
            installment_id: installment.id,
            customer_id: installment.customer_id,
            customer_name: installment.Customer.name,
            customer_phone: installment.Customer.phone,
            customer_address: installment.Customer.address,
            governorate_name: installment.Customer.Governorate?.name || null,
            total_amount: parseFloat(installment.total_amount),
            monthly_payment: parseFloat(installment.monthly_payment),
            remaining_amount: parseFloat(installment.remaining_amount),
            start_date: installment.start_date,
            last_payment_date: lastPaymentDate.toISOString().split('T')[0],
            next_due_date: nextDueDate.toISOString().split('T')[0],
            days_overdue: daysOverdue,
            overdue_amount: daysOverdue > 0 ? parseFloat(installment.monthly_payment) : 0
          };
        }
        return null;
      }).filter(Boolean);

      return this._processInstallmentsResults(processedResults);
    } catch (error) {
      logger.error('Error in getDueInstallments (Sequelize):', error);
      throw new AppError('خطأ في الحصول على الأقساط المستحقة', 500);
    }
  }

  // الحصول على ملخص شامل
  async getDueSummary(options = {}) {
    // console.log(`${options['customer_id']}ooooooo`);
    try {
      const [candleVisits, installments] = await Promise.all([
        this.getDueCandleVisits(options),
        this.getDueInstallments(options)
      ]);

      const summary = {
        total_due_visits: candleVisits.total_customers,
        total_due_installments: installments.total_customers,
        total_overdue_amount: installments.total_overdue_amount,
        high_priority_customers: [
          ...candleVisits.due_visits.filter(v => v.priority === 'high'),
          ...installments.due_installments.filter(i => i.priority === 'high')
        ].length
      };

      return {
        due_candle_visits: candleVisits.due_visits,
        due_installments: installments.due_installments,
        summary
      };
    } catch (error) {
      logger.error('Error in getDueSummary (Sequelize):', error);
      throw new AppError('خطأ في الحصول على الملخص الشامل', 500);
    }
  }

  // إنشاء زيارة فنية تلقائية للشمعات المستحقة
  async createAutomaticCandleVisit(options = {}) {
    const { customer_id, candle_type_id } = options;

    const transaction = await sequelize.transaction();

    try {
      const visit = await TechnicalVisit.create({
        customer_id,
        visit_date: new Date(),
        status: 'scheduled',
        visit_type: 'maintenance',
        notes: 'زيارة تلقائية لتغيير الشمعة المستحقة',
        created_by: 'system'
      }, { transaction });

      // إضافة تفاصيل الزيارة
      await VisitDetail.create({
        technical_visit_id: visit.id,
        candle_type_id,
        item_type: 'candle',
        item_name: 'شمعة مستحقة للتغيير',
        is_replaced: false,
        notes: 'شمعة مستحقة للتغيير حسب العمر الافتراضي'
      }, { transaction });

      await transaction.commit();

      logger.info(`Created automatic candle visit for customer ${customer_id}`);
      return visit;
    } catch (error) {
      await transaction.rollback();
      logger.error('Error in createAutomaticCandleVisit (Sequelize):', error);
      throw new AppError('خطأ في إنشاء الزيارة التلقائية', 500);
    }
  }

  // إنشاء تذكير للقسط المستحق
  async createInstallmentReminder(options = {}) {
    const { installment_id } = options;

    try {
      const installment = await Installment.findByPk(installment_id, {
        include: [{ 
          model: Customer, 
          as: 'Customer',
          attributes: ['id', 'name', 'phone']
        }]
      });

      if (!installment) {
        throw new AppError('القسط غير موجود', 404);
      }

      // هنا يمكن إضافة منطق إرسال التذكير (SMS, Email, etc.)
      const reminder = {
        installment_id,
        customer_id: installment.customer_id,
        reminder_date: new Date(),
        type: 'payment_due',
        message: `تذكير: لديك قسط مستحق بقيمة ${installment.monthly_payment} جنيه`,
        status: 'sent'
      };

      logger.info(`Created installment reminder for customer ${installment.customer_id}`);
      return reminder;
    } catch (error) {
      logger.error('Error in createInstallmentReminder (Sequelize):', error);
      throw new AppError('خطأ في إنشاء تذكير القسط', 500);
    }
  }

  // معالجة نتائج الزيارات المستحقة للشمعات
  _processCandleVisitsResults(results) {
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

    const summary = {
      overdue: dueVisits.filter(v => v.due_candles.some(c => c.days_overdue > 0)).length,
      due_today: dueVisits.filter(v => v.due_candles.some(c => c.days_overdue === 0)).length,
      due_this_week: dueVisits.filter(v => v.due_candles.some(c => c.days_overdue >= -7 && c.days_overdue <= 0)).length
    };

    return {
      due_visits: dueVisits,
      total_customers: dueVisits.length,
      summary
    };
  }

  // معالجة نتائج الأقساط المستحقة
  _processInstallmentsResults(results) {
    const dueInstallments = results.map(row => {
      const daysOverdue = row.days_overdue || 0;
      let priority = 'low';
      
      if (daysOverdue > 7) {
        priority = 'high';
      } else if (daysOverdue > 0) {
        priority = 'medium';
      }

      return {
        ...row,
        priority
      };
    });

    const totalOverdueAmount = dueInstallments.reduce((sum, inst) => sum + inst.overdue_amount, 0);
    const summary = {
      overdue: dueInstallments.filter(inst => inst.days_overdue > 0).length,
      due_today: dueInstallments.filter(inst => inst.days_overdue === 0).length,
      due_this_week: dueInstallments.filter(inst => inst.days_overdue >= -7 && inst.days_overdue <= 0).length
    };

    return {
      due_installments: dueInstallments,
      total_customers: dueInstallments.length,
      total_overdue_amount: totalOverdueAmount,
      summary
    };
  }
}

module.exports = new DueVisitsSequelizeService();



