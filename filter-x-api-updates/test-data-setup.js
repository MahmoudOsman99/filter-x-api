const { sequelize } = require('./models');
const {
  Customer,
  Governorate,
  TechnicalVisit,
  VisitDetail,
  CandleType,
  Installment,
  InstallmentPayment,
  User,
  Technician
} = require('./models');

async function setupTestData() {
  try {
    console.log('🔄 إعداد بيانات الاختبار...');

    // إنشاء محافظة تجريبية
    const [governorate] = await Governorate.findOrCreate({
      where: { name: 'القاهرة' },
      defaults: { name: 'القاهرة', is_active: true }
    });

    // إنشاء عميل تجريبي
    const [customer] = await Customer.findOrCreate({
      where: { phone: '01234567890' },
      defaults: {
        name: 'أحمد محمد التجريبي',
        phone: '01234567890',
        address: 'شارع النيل، القاهرة',
        governorate_id: governorate.id,
        is_active: true
      }
    });

    // إنشاء مستخدم تجريبي
    const [user] = await User.findOrCreate({
      where: { email: 'test@example.com' },
      defaults: {
        name: 'مستخدم تجريبي',
        email: 'test@example.com',
        role: 'admin',
        is_active: true
      }
    });

    // إنشاء فني تجريبي
    const [technician] = await Technician.findOrCreate({
      where: { phone: '01111111111' },
      defaults: {
        name: 'فني تجريبي',
        phone: '01111111111',
        governorate_id: governorate.id,
        is_active: true
      }
    });

    // إنشاء أنواع شمعات تجريبية
    const candleTypes = await Promise.all([
      CandleType.findOrCreate({
        where: { name: 'شمعة كربون أولى', position: 1 },
        defaults: {
          name: 'شمعة كربون أولى',
          position: 1,
          origin_country: 'egypt',
          replacement_months: 3,
          selling_price: 50.00,
          is_active: true
        }
      }),
      CandleType.findOrCreate({
        where: { name: 'شمعة كربون ثانية', position: 2 },
        defaults: {
          name: 'شمعة كربون ثانية',
          position: 2,
          origin_country: 'egypt',
          replacement_months: 6,
          selling_price: 75.00,
          is_active: true
        }
      })
    ]);

    // إنشاء زيارة فنية تجريبية (منذ 4 أشهر)
    const visitDate = new Date();
    visitDate.setMonth(visitDate.getMonth() - 4);

    const [technicalVisit] = await TechnicalVisit.findOrCreate({
      where: { 
        customer_id: customer.id,
        visit_date: visitDate.toISOString().split('T')[0]
      },
      defaults: {
        customer_id: customer.id,
        technician_id: technician.id,
        responsible_employee_id: user.id,
        visit_date: visitDate.toISOString().split('T')[0],
        visit_type: 'maintenance',
        status: 'completed',
        total_cost: 125.00,
        amount_paid: 125.00,
        created_by: user.id,
        completed_at: visitDate
      }
    });

    // إنشاء تفاصيل الزيارة (شمعات مستبدلة)
    await Promise.all([
      VisitDetail.findOrCreate({
        where: { 
          visit_id: technicalVisit.id,
          item_type: 'candle',
          item_id: candleTypes[0][0].id
        },
        defaults: {
          visit_id: technicalVisit.id,
          item_type: 'candle',
          item_id: candleTypes[0][0].id,
          item_name: 'شمعة كربون أولى',
          quantity: 1,
          unit_price: 50.00,
          total_price: 50.00,
          is_replaced: true
        }
      }),
      VisitDetail.findOrCreate({
        where: { 
          visit_id: technicalVisit.id,
          item_type: 'candle',
          item_id: candleTypes[1][0].id
        },
        defaults: {
          visit_id: technicalVisit.id,
          item_type: 'candle',
          item_id: candleTypes[1][0].id,
          item_name: 'شمعة كربون ثانية',
          quantity: 1,
          unit_price: 75.00,
          total_price: 75.00,
          is_replaced: true
        }
      })
    ]);

    // إنشاء قسط تجريبي
    const [installment] = await Installment.findOrCreate({
      where: { customer_id: customer.id },
      defaults: {
        customer_id: customer.id,
        installment_type: 'filter',
        total_amount: 5000.00,
        down_payment: 1000.00,
        financed_amount: 4000.00,
        monthly_payment: 500.00,
        installment_months: 8,
        remaining_amount: 2500.00,
        paid_amount: 2500.00,
        start_date: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000), // منذ 3 أشهر
        end_date: new Date(Date.now() + 150 * 24 * 60 * 60 * 1000), // بعد 5 أشهر
        status: 'active',
        created_by: user.id
      }
    });

    // إنشاء دفعة قسط تجريبية (منذ شهر)
    const lastPaymentDate = new Date();
    lastPaymentDate.setMonth(lastPaymentDate.getMonth() - 1);

    await InstallmentPayment.findOrCreate({
      where: { 
        installment_id: installment.id,
        payment_date: lastPaymentDate.toISOString().split('T')[0]
      },
      defaults: {
        installment_id: installment.id,
        payment_amount: 500.00,
        payment_date: lastPaymentDate.toISOString().split('T')[0],
        payment_method: 'cash',
        received_by: user.id
      }
    });

    console.log('✅ تم إعداد بيانات الاختبار بنجاح');
    console.log(`📋 العميل: ${customer.name} (ID: ${customer.id})`);
    console.log(`🔧 الزيارة الفنية: ${technicalVisit.id}`);
    console.log(`💰 القسط: ${installment.id}`);

  } catch (error) {
    console.error('❌ خطأ في إعداد بيانات الاختبار:', error);
    throw error;
  }
}

// تشغيل إعداد البيانات
if (require.main === module) {
  setupTestData()
    .then(() => {
      console.log('🏁 انتهى إعداد البيانات');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 فشل في إعداد البيانات:', error);
      process.exit(1);
    });
}

module.exports = { setupTestData };

