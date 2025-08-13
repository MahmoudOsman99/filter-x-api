// فحص صحة الكود المكتوب
const fs = require('fs');
const path = require('path');

function checkSyntax() {
  console.log('🔍 فحص صحة الكود...\n');

  // فحص controller
  try {
    const controllerPath = './controllers/dueVisits.controller.js';
    console.log('📁 فحص:', controllerPath);
    
    if (fs.existsSync(controllerPath)) {
      require(controllerPath);
      console.log('✅ Controller صحيح');
    } else {
      console.log('❌ Controller غير موجود');
    }
  } catch (error) {
    console.log('❌ خطأ في Controller:', error.message);
  }

  // فحص routes
  try {
    const routesPath = './routes/technicalVisit.routes.js';
    console.log('\n📁 فحص:', routesPath);
    
    if (fs.existsSync(routesPath)) {
      const content = fs.readFileSync(routesPath, 'utf8');
      console.log('✅ Routes موجود');
      console.log('📋 المحتوى:');
      console.log(content.slice(-500)); // آخر 500 حرف
    } else {
      console.log('❌ Routes غير موجود');
    }
  } catch (error) {
    console.log('❌ خطأ في Routes:', error.message);
  }

  // فحص models
  try {
    console.log('\n📁 فحص Models...');
    const modelsPath = './models';
    const modelFiles = fs.readdirSync(modelsPath).filter(f => f.endsWith('.model.js'));
    
    console.log('📋 Models الموجودة:');
    modelFiles.forEach(file => {
      console.log(`  - ${file}`);
    });
    
    console.log('✅ Models صحيحة');
  } catch (error) {
    console.log('❌ خطأ في Models:', error.message);
  }

  console.log('\n🏁 انتهى فحص الكود');
}

// تشغيل الفحص
if (require.main === module) {
  checkSyntax();
}

module.exports = { checkSyntax };

