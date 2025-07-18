# تعليمات التثبيت والتشغيل - Filter-X API

## المتطلبات الأساسية

قبل البدء، تأكد من تثبيت ما يلي على جهازك:

- **Node.js** (الإصدار 14 أو أحدث)
- **MySQL Server** (الإصدار 8 أو أحدث)
- **npm** (يأتي مع Node.js)

## خطوات التثبيت

### 1. استخراج الملفات

```bash
tar -xzf filter-x-api.tar.gz
cd filter-x-api
```

### 2. تثبيت التبعيات

```bash
npm install
```

### 3. إعداد قاعدة البيانات

#### إنشاء قاعدة البيانات:

```sql
CREATE DATABASE filterx_db;
```

أو باستخدام سطر الأوامر:

```bash
mysql -u root -p -e "CREATE DATABASE filterx_db;"
```

### 4. إعداد ملف البيئة

انسخ ملف `.env` الموجود وقم بتحديث القيم حسب إعداداتك:

```env
NODE_ENV=development
PORT=3000

DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=filterx_db
DB_DIALECT=mysql

JWT_SECRET=your_jwt_secret_key
JWT_EXPIRES_IN=90d

EMAIL_USERNAME=your_email@example.com
EMAIL_PASSWORD=your_email_password
EMAIL_HOST=smtp.example.com
EMAIL_PORT=587
EMAIL_SECURE=false
```

**ملاحظة مهمة:** استبدل القيم التالية:
- `your_mysql_password`: كلمة مرور MySQL الخاصة بك
- `your_jwt_secret_key`: مفتاح سري قوي لـ JWT (يُنصح بأن يكون 32 حرف أو أكثر)

### 5. تشغيل الهجرات

```bash
npx sequelize db:migrate
```

### 6. تعبئة البيانات الأولية (اختياري)

```bash
node seeders/seed.js
```

هذا سينشئ:
- مستخدم مسؤول (admin/password123)
- بيانات أولية للمحافظات والموردين
- بيانات تجريبية للعملاء والفنيين

### 7. تشغيل الخادم

```bash
npm start
```

سيعمل الخادم على `http://localhost:3000`

## اختبار التثبيت

للتأكد من أن كل شيء يعمل بشكل صحيح:

```bash
curl http://localhost:3000/
```

يجب أن ترى الرسالة: `Filter-X API is running!`

## بيانات تسجيل الدخول الافتراضية

بعد تشغيل سكربت البيانات الأولية، يمكنك استخدام:

- **المسؤول:**
  - البريد الإلكتروني: `admin@filterx.com`
  - كلمة المرور: `password123`

- **الفني:**
  - البريد الإلكتروني: `tech1@filterx.com`
  - كلمة المرور: `tech123`

- **العميل:**
  - البريد الإلكتروني: `customerA@example.com`
  - كلمة المرور: `customer123`

## نقاط النهاية الرئيسية

- `POST /api/v1/auth/login` - تسجيل الدخول
- `GET /api/v1/users` - قائمة المستخدمين
- `GET /api/v1/customers` - قائمة العملاء
- `GET /api/v1/technicians` - قائمة الفنيين
- `GET /api/v1/filters` - قائمة الفلاتر
- `GET /api/v1/technicalVisits` - قائمة الزيارات الفنية

## استكشاف الأخطاء

### خطأ في الاتصال بقاعدة البيانات

تأكد من:
- تشغيل خدمة MySQL
- صحة بيانات الاتصال في ملف `.env`
- وجود قاعدة البيانات `filterx_db`

### خطأ في المنفذ

إذا كان المنفذ 3000 مستخدم، غيّر قيمة `PORT` في ملف `.env`

### خطأ في التبعيات

```bash
rm -rf node_modules package-lock.json
npm install
```

## الدعم

للحصول على المساعدة أو الإبلاغ عن مشاكل، يرجى مراجعة ملف `README.md` أو التواصل مع فريق التطوير.

