# Filter-X API - ملخص شامل للمشروع

## نظرة عامة

Filter-X API هو نظام إدارة متكامل لشركة متخصصة في بيع وصيانة فلاتر المياه. يوفر النظام واجهة برمجة تطبيقات (API) شاملة تدعم جميع العمليات الأساسية للشركة، بما في ذلك إدارة العملاء، والفنيين، والمنتجات، والزيارات الفنية، والفواتير، والأقساط، والتقارير.

النظام مبني باستخدام Node.js وExpress كإطار عمل للخادم، مع استخدام Sequelize كـ ORM للتعامل مع قاعدة بيانات MySQL. يتميز النظام بهيكل منظم وقابل للتوسع، مع تطبيق أفضل الممارسات في تطوير الـ API.

## الهيكل التنظيمي للمشروع

```
filter-x-api/
├── .env                      # ملف البيئة للمتغيرات السرية
├── .gitignore                # ملف تجاهل Git
├── package.json              # تكوين المشروع والتبعيات
├── server.js                 # نقطة الدخول الرئيسية للتطبيق
├── config/                   # إعدادات التطبيق
│   ├── database.js           # إعدادات قاعدة البيانات
│   ├── jwt.js                # إعدادات JWT
│   ├── roles.js              # تعريف الأدوار والصلاحيات
│   └── config.json           # إعدادات Sequelize
├── controllers/              # وحدات التحكم للمسارات
│   ├── auth.controller.js    # التحكم في المصادقة
│   ├── customer.controller.js # التحكم في العملاء
│   ├── handlerFactory.js     # مصنع لوحدات التحكم العامة
│   └── ...                   # وحدات تحكم أخرى
├── middleware/               # الوسائط البرمجية
│   ├── auth.js               # وسيط المصادقة
│   ├── errorHandler.js       # معالج الأخطاء
│   ├── permission.js         # التحقق من الصلاحيات
│   ├── requestLogger.js      # تسجيل الطلبات
│   └── validation.js         # التحقق من صحة البيانات
├── migrations/               # ملفات هجرة قاعدة البيانات
│   └── ...                   # ملفات الهجرة المختلفة
├── models/                   # نماذج قاعدة البيانات
│   ├── customer.model.js     # نموذج العميل
│   ├── index.js              # تكوين Sequelize وتصدير النماذج
│   └── ...                   # نماذج أخرى
├── routes/                   # مسارات API
│   ├── auth.routes.js        # مسارات المصادقة
│   ├── customer.routes.js    # مسارات العملاء
│   └── ...                   # مسارات أخرى
├── seeders/                  # بيانات أولية
│   └── seed.js               # سكربت تعبئة البيانات الأولية
├── services/                 # خدمات التطبيق
│   ├── commission.service.js # خدمة العمولات
│   ├── email.service.js      # خدمة البريد الإلكتروني
│   └── ...                   # خدمات أخرى
├── utils/                    # أدوات مساعدة
│   ├── appError.js           # فئة الأخطاء المخصصة
│   ├── catchAsync.js         # معالج الأخطاء غير المتزامنة
│   └── logger.js             # نظام التسجيل
└── logs/                     # مجلد لملفات السجلات
    ├── combined.log          # سجل جميع العمليات
    ├── error.log             # سجل الأخطاء فقط
    └── requests.log          # سجل طلبات HTTP
```

## المتطلبات الأساسية

- Node.js (v14+)
- MySQL (v8+)
- npm أو yarn

## التثبيت والإعداد

1. **استنساخ المشروع**:
   ```bash
   git clone https://github.com/your-username/filter-x-api.git
   cd filter-x-api
   ```

2. **تثبيت التبعيات**:
   ```bash
   npm install
   ```

3. **إعداد ملف البيئة**:
   قم بإنشاء ملف `.env` في المجلد الرئيسي للمشروع بالمحتوى التالي:
   ```
   PORT=3000
   DB_HOST=localhost
   DB_USER=filterx_user
   DB_PASSWORD=FilterX@123
   DB_NAME=filterx_db
   JWT_SECRET=your_jwt_secret_key_very_long_and_secure_12345
   JWT_EXPIRES_IN=90d
   NODE_ENV=development
   ```

4. **إنشاء قاعدة البيانات**:
   ```bash
   mysql -u root -p
   ```
   ```sql
   CREATE DATABASE filterx_db;
   CREATE USER 'filterx_user'@'localhost' IDENTIFIED BY 'FilterX@123';
   GRANT ALL PRIVILEGES ON filterx_db.* TO 'filterx_user'@'localhost';
   FLUSH PRIVILEGES;
   EXIT;
   ```

5. **تشغيل الهجرات**:
   ```bash
   npx sequelize db:migrate
   ```

6. **تعبئة البيانات الأولية**:
   ```bash
   node seeders/seed.js
   ```

7. **تشغيل الخادم**:
   ```bash
   npm start
   ```

## النماذج والعلاقات

### نموذج المستخدم (User)
يمثل المستخدمين في النظام مع الأدوار المختلفة (مدير، موظف، فني، عميل).

**الحقول الرئيسية**:
- `id`: المعرف الفريد
- `username`: اسم المستخدم
- `email`: البريد الإلكتروني
- `password_hash`: كلمة المرور المشفرة
- `full_name`: الاسم الكامل
- `role`: الدور (admin, manager, employee, technician, customer)
- `is_active`: حالة النشاط

### نموذج العميل (Customer)
يمثل عملاء الشركة.

**الحقول الرئيسية**:
- `id`: المعرف الفريد
- `name`: اسم العميل
- `phone`: رقم الهاتف
- `address`: العنوان
- `governorate_id`: معرف المحافظة
- `user_id`: معرف المستخدم (إذا كان للعميل حساب)
- `is_active_for_visits`: متاح للزيارات
- `customer_type`: نوع العميل (individual, company)

### نموذج الفني (Technician)
يمثل الفنيين الذين يقومون بالزيارات الفنية.

**الحقول الرئيسية**:
- `id`: المعرف الفريد
- `user_id`: معرف المستخدم
- `name`: اسم الفني
- `phone`: رقم الهاتف
- `specialization`: التخصص
- `experience_years`: سنوات الخبرة
- `salary`: الراتب

### نموذج الفلتر (Filter)
يمثل أنواع الفلاتر المتاحة.

**الحقول الرئيسية**:
- `id`: المعرف الفريد
- `name`: اسم الفلتر
- `description`: وصف الفلتر
- `stages`: عدد المراحل
- `capacity`: السعة
- `price`: السعر

### نموذج الزيارة الفنية (TechnicalVisit)
يمثل الزيارات الفنية للعملاء.

**الحقول الرئيسية**:
- `id`: المعرف الفريد
- `customer_id`: معرف العميل
- `technician_id`: معرف الفني
- `visit_date`: تاريخ الزيارة
- `visit_type`: نوع الزيارة (installation, maintenance, repair, inspection)
- `status`: حالة الزيارة (scheduled, in_progress, completed, cancelled, postponed)
- `priority`: الأولوية (low, medium, high, urgent)

### نموذج الفاتورة (Invoice)
يمثل فواتير المبيعات والخدمات.

**الحقول الرئيسية**:
- `id`: المعرف الفريد
- `customer_id`: معرف العميل
- `invoice_date`: تاريخ الفاتورة
- `status`: حالة الفاتورة (draft, sent, paid, overdue, cancelled)
- `subtotal`: المجموع الفرعي
- `tax_amount`: مبلغ الضريبة
- `total_amount`: المبلغ الإجمالي
- `payment_method`: طريقة الدفع (cash, card, bank_transfer, installment)

## المسارات الرئيسية

### مسارات المصادقة
- `POST /api/v1/auth/signup`: تسجيل مستخدم جديد
- `POST /api/v1/auth/login`: تسجيل الدخول
- `GET /api/v1/auth/logout`: تسجيل الخروج
- `GET /api/v1/auth/me`: الحصول على بيانات المستخدم الحالي

### مسارات العملاء
- `GET /api/v1/customers`: الحصول على جميع العملاء
- `POST /api/v1/customers`: إنشاء عميل جديد
- `GET /api/v1/customers/:id`: الحصول على عميل محدد
- `PATCH /api/v1/customers/:id`: تحديث عميل
- `DELETE /api/v1/customers/:id`: حذف عميل

### مسارات الفنيين
- `GET /api/v1/technicians`: الحصول على جميع الفنيين
- `POST /api/v1/technicians`: إنشاء فني جديد
- `GET /api/v1/technicians/:id`: الحصول على فني محدد
- `PATCH /api/v1/technicians/:id`: تحديث فني
- `DELETE /api/v1/technicians/:id`: حذف فني

### مسارات الزيارات الفنية
- `GET /api/v1/technical-visits`: الحصول على جميع الزيارات الفنية
- `POST /api/v1/technical-visits`: إنشاء زيارة فنية جديدة
- `GET /api/v1/technical-visits/:id`: الحصول على زيارة فنية محددة
- `PATCH /api/v1/technical-visits/:id`: تحديث زيارة فنية
- `DELETE /api/v1/technical-visits/:id`: حذف زيارة فنية

### مسارات الفواتير
- `GET /api/v1/invoices`: الحصول على جميع الفواتير
- `POST /api/v1/invoices`: إنشاء فاتورة جديدة
- `GET /api/v1/invoices/:id`: الحصول على فاتورة محددة
- `PATCH /api/v1/invoices/:id`: تحديث فاتورة
- `DELETE /api/v1/invoices/:id`: حذف فاتورة

## الميزات الرئيسية

### نظام المصادقة والتفويض
- مصادقة قائمة على JWT
- نظام أدوار متعدد (مدير، موظف، فني، عميل)
- تحقق من الصلاحيات على مستوى المسار

### التحقق من صحة البيانات
- تحقق شامل من البيانات المدخلة باستخدام Joi
- رسائل خطأ مخصصة ومفصلة
- تحقق من العلاقات والقيود

### نظام التسجيل (Logging)
- تسجيل جميع الطلبات والاستجابات
- تسجيل الأخطاء بتفاصيل كاملة
- تسجيل أنشطة المستخدمين

### معالجة الأخطاء
- معالجة مركزية للأخطاء
- استجابات خطأ منسقة ومتسقة
- تمييز بين أخطاء التطوير وأخطاء الإنتاج

### أمان
- تشفير كلمات المرور باستخدام bcrypt
- حماية من هجمات حقن SQL
- تقييد معدل الطلبات (Rate limiting)
- استخدام Helmet لتعزيز أمان HTTP

## الأدوار والصلاحيات

### الأدوار المتاحة
- **مدير (admin)**: وصول كامل لجميع الميزات
- **مدير (manager)**: إدارة العملاء، الفنيين، المنتجات، والتقارير
- **موظف (employee)**: إدارة العملاء، المبيعات، والفواتير
- **فني (technician)**: إدارة الزيارات الفنية وتفاصيلها
- **عميل (customer)**: عرض معلوماته الشخصية وطلب الخدمات

### الصلاحيات
- `manage_all_data`: إدارة جميع البيانات
- `manage_customers`: إدارة العملاء
- `manage_technicians`: إدارة الفنيين
- `manage_products`: إدارة المنتجات
- `manage_visits`: إدارة الزيارات الفنية
- `manage_invoices`: إدارة الفواتير
- `view_reports`: عرض التقارير

## التطوير والاختبار

### بيئات التطوير
- **development**: للتطوير المحلي مع تسجيل مفصل وعرض الأخطاء
- **production**: للنشر مع تحسينات الأداء وتسجيل محدود

### اختبار API
يمكن اختبار API باستخدام أدوات مثل Postman أو curl:

**مثال لتسجيل الدخول**:
```bash
curl -X POST -H "Content-Type: application/json" -d '{"username": "admin", "password": "password123"}' http://localhost:3000/api/v1/auth/login
```

**مثال للحصول على العملاء**:
```bash
curl -X GET -H "Authorization: Bearer YOUR_TOKEN" http://localhost:3000/api/v1/customers
```

## الخدمات المتكاملة

### خدمة العمولات
تحسب عمولات الفنيين بناءً على الزيارات المكتملة والمبيعات.

### خدمة البريد الإلكتروني
ترسل إشعارات البريد الإلكتروني للمستخدمين والعملاء.

### خدمة الإشعارات
تدير إشعارات النظام للمستخدمين.

### خدمة الدفع
تتعامل مع عمليات الدفع والأقساط.

### خدمة الجدولة
تدير جدولة الزيارات الفنية وتعيين الفنيين.

## التوسعات المستقبلية

1. **تطبيق الهاتف المحمول**: لتسهيل عمل الفنيين في الميدان
2. **بوابة العملاء**: لتمكين العملاء من طلب الخدمات ومتابعة الزيارات
3. **نظام المخزون**: لإدارة مخزون قطع الغيار والمنتجات
4. **تكامل نظام المحاسبة**: لتكامل أفضل مع الأنظمة المالية
5. **تحليلات متقدمة**: لتوفير رؤى أعمق حول أداء الشركة

## الخلاصة

Filter-X API هو نظام شامل ومتكامل لإدارة شركات بيع وصيانة فلاتر المياه. يوفر النظام واجهة برمجة تطبيقات قوية ومرنة تدعم جميع العمليات الأساسية للشركة، مع التركيز على الأمان، والأداء، وقابلية التوسع.

---

## بيانات الاتصال

للمزيد من المعلومات أو الاستفسارات، يرجى التواصل مع:

**فريق تطوير Filter-X**  
البريد الإلكتروني: dev@filter-x.com  
الموقع الإلكتروني: https://filter-x.com

---

*تم إنشاء هذا المستند بواسطة Manus AI - 2025*

