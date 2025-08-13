const axios = require('axios');

// إعدادات الاختبار
const BASE_URL = 'http://localhost:3000/api/v1';
const TEST_TOKEN = 'your-test-token-here'; // يجب الحصول على token صحيح

// دالة مساعدة للطلبات
async function makeRequest(endpoint, params = {}) {
  try {
    const url = `${BASE_URL}${endpoint}`;
    const config = {
      headers: {
        'Authorization': `Bearer ${TEST_TOKEN}`,
        'Content-Type': 'application/json'
      },
      params
    };

    console.log(`\n🔍 اختبار: ${endpoint}`);
    console.log(`📍 URL: ${url}`);
    if (Object.keys(params).length > 0) {
      console.log(`📋 المعاملات:`, params);
    }

    const response = await axios.get(url, config);
    
    console.log(`✅ نجح الطلب - الحالة: ${response.status}`);
    console.log(`📊 البيانات:`, JSON.stringify(response.data, null, 2));
    
    return response.data;
  } catch (error) {
    console.log(`❌ فشل الطلب: ${error.message}`);
    if (error.response) {
      console.log(`📄 تفاصيل الخطأ:`, error.response.data);
      console.log(`🔢 كود الحالة:`, error.response.status);
    }
    return null;
  }
}

// اختبارات نقاط النهاية
async function runTests() {
  console.log('🚀 بدء اختبار نقاط النهاية الجديدة...\n');

  // اختبار 1: الزيارات المستحقة للشمعات
  console.log('=' .repeat(50));
  console.log('📋 اختبار 1: الزيارات المستحقة للشمعات');
  console.log('=' .repeat(50));
  
  await makeRequest('/technical-visits/due-candle-visits');
  await makeRequest('/technical-visits/due-candle-visits', { days_ahead: 7 });
  await makeRequest('/technical-visits/due-candle-visits', { customer_id: 1 });

  // اختبار 2: الأقساط المستحقة
  console.log('\n' + '=' .repeat(50));
  console.log('💰 اختبار 2: الأقساط المستحقة');
  console.log('=' .repeat(50));
  
  await makeRequest('/technical-visits/due-installments');
  await makeRequest('/technical-visits/due-installments', { days_ahead: 7 });
  await makeRequest('/technical-visits/due-installments', { customer_id: 1 });

  // اختبار 3: الملخص الشامل
  console.log('\n' + '=' .repeat(50));
  console.log('📊 اختبار 3: الملخص الشامل');
  console.log('=' .repeat(50));
  
  await makeRequest('/technical-visits/due-summary');
  await makeRequest('/technical-visits/due-summary', { governorate_id: 1 });

  // اختبار 4: اختبار معاملات خاطئة
  console.log('\n' + '=' .repeat(50));
  console.log('⚠️ اختبار 4: معاملات خاطئة');
  console.log('=' .repeat(50));
  
  await makeRequest('/technical-visits/due-candle-visits', { customer_id: 'invalid' });
  await makeRequest('/technical-visits/due-installments', { days_ahead: -1 });

  console.log('\n🏁 انتهى الاختبار');
}

// تشغيل الاختبارات
if (require.main === module) {
  runTests().catch(console.error);
}

module.exports = { makeRequest, runTests };

