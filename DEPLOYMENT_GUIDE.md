# دليل نشر وتشغيل Filter-X API

## متطلبات النظام

### البرامج المطلوبة
- Node.js (الإصدار 16 أو أحدث)
- MySQL/MariaDB (الإصدار 8.0 أو أحدث)
- npm أو yarn

### متطلبات الخادم
- ذاكرة RAM: 2GB كحد أدنى، 4GB مُوصى به
- مساحة القرص: 10GB كحد أدنى
- معالج: 2 نواة كحد أدنى

## خطوات التثبيت

### 1. تحضير قاعدة البيانات

```sql
-- إنشاء قاعدة البيانات
CREATE DATABASE filter_x_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- إنشاء مستخدم قاعدة البيانات
CREATE USER 'filterx_user'@'localhost' IDENTIFIED BY 'strong_password_here';
GRANT ALL PRIVILEGES ON filter_x_db.* TO 'filterx_user'@'localhost';
FLUSH PRIVILEGES;
```

### 2. تحضير ملف البيئة

```bash
# نسخ ملف البيئة المثال
cp .env.example .env

# تحرير ملف البيئة
nano .env
```

**محتوى ملف .env:**
```env
# إعدادات الخادم
NODE_ENV=production
PORT=3000

# إعدادات قاعدة البيانات
DB_HOST=localhost
DB_PORT=3306
DB_NAME=filter_x_db
DB_USER=filterx_user
DB_PASSWORD=strong_password_here

# إعدادات JWT
JWT_SECRET=your_very_long_and_secure_jwt_secret_key_here
JWT_EXPIRES_IN=7d

# إعدادات البريد الإلكتروني (اختياري)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASSWORD=your_app_password

# إعدادات SMS (اختياري)
SMS_API_KEY=your_sms_api_key
SMS_SENDER_ID=FilterX
```

### 3. تثبيت التبعيات

```bash
# تثبيت تبعيات الإنتاج
npm install --production

# أو تثبيت جميع التبعيات للتطوير
npm install
```

### 4. تشغيل المشروع

```bash
# تشغيل في وضع الإنتاج
npm start

# أو تشغيل في وضع التطوير
npm run dev
```

## اختبار النظام

### 1. اختبار الاتصال الأساسي

```bash
curl http://localhost:3000/
```

يجب أن ترى الرسالة: "Filter-X API is running!"

### 2. اختبار جميع نقاط النهاية

```bash
# تشغيل اختبار شامل
node test-all-endpoints.js
```

### 3. اختبار نقاط النهاية الجديدة

```bash
# اختبار الزيارات المستحقة
curl -X GET "http://localhost:3000/api/v1/due-visits/due-candle-visits" \
  -H "Authorization: Bearer YOUR_TOKEN"

# اختبار الأقساط المستحقة
curl -X GET "http://localhost:3000/api/v1/due-visits/due-installments" \
  -H "Authorization: Bearer YOUR_TOKEN"

# اختبار الملخص الشامل
curl -X GET "http://localhost:3000/api/v1/due-visits/due-summary" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## إعداد خدمة النظام (Linux)

### 1. إنشاء ملف خدمة systemd

```bash
sudo nano /etc/systemd/system/filter-x-api.service
```

**محتوى الملف:**
```ini
[Unit]
Description=Filter-X API Server
After=network.target mysql.service

[Service]
Type=simple
User=www-data
WorkingDirectory=/path/to/filter-x-api
ExecStart=/usr/bin/node server.js
Restart=always
RestartSec=10
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
```

### 2. تفعيل وتشغيل الخدمة

```bash
# إعادة تحميل systemd
sudo systemctl daemon-reload

# تفعيل الخدمة للتشغيل التلقائي
sudo systemctl enable filter-x-api

# تشغيل الخدمة
sudo systemctl start filter-x-api

# التحقق من حالة الخدمة
sudo systemctl status filter-x-api
```

## إعداد Nginx (اختياري)

### 1. تثبيت Nginx

```bash
sudo apt update
sudo apt install nginx
```

### 2. إعداد ملف التكوين

```bash
sudo nano /etc/nginx/sites-available/filter-x-api
```

**محتوى الملف:**
```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

### 3. تفعيل الموقع

```bash
# إنشاء رابط رمزي
sudo ln -s /etc/nginx/sites-available/filter-x-api /etc/nginx/sites-enabled/

# اختبار التكوين
sudo nginx -t

# إعادة تشغيل Nginx
sudo systemctl restart nginx
```

## النسخ الاحتياطي

### 1. نسخ احتياطي لقاعدة البيانات

```bash
# إنشاء نسخة احتياطية
mysqldump -u filterx_user -p filter_x_db > backup_$(date +%Y%m%d_%H%M%S).sql

# استعادة النسخة الاحتياطية
mysql -u filterx_user -p filter_x_db < backup_file.sql
```

### 2. نسخ احتياطي للملفات

```bash
# ضغط المشروع
tar -czf filter-x-api-backup-$(date +%Y%m%d).tar.gz /path/to/filter-x-api

# استثناء node_modules
tar --exclude='node_modules' -czf filter-x-api-backup-$(date +%Y%m%d).tar.gz /path/to/filter-x-api
```

## المراقبة والصيانة

### 1. مراقبة السجلات

```bash
# عرض سجلات الخدمة
sudo journalctl -u filter-x-api -f

# عرض سجلات Nginx
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log
```

### 2. مراقبة الأداء

```bash
# مراقبة استخدام الموارد
htop

# مراقبة اتصالات قاعدة البيانات
mysql -u filterx_user -p -e "SHOW PROCESSLIST;"
```

### 3. تحديث النظام

```bash
# إيقاف الخدمة
sudo systemctl stop filter-x-api

# تحديث الكود
git pull origin main

# تثبيت التبعيات الجديدة
npm install --production

# إعادة تشغيل الخدمة
sudo systemctl start filter-x-api
```

## استكشاف الأخطاء

### مشاكل شائعة وحلولها

1. **خطأ في الاتصال بقاعدة البيانات**
   - تحقق من إعدادات قاعدة البيانات في ملف .env
   - تأكد من تشغيل خدمة MySQL
   - تحقق من صلاحيات المستخدم

2. **خطأ في المنفذ**
   - تأكد من أن المنفذ 3000 غير مستخدم
   - غيّر المنفذ في ملف .env إذا لزم الأمر

3. **خطأ في JWT**
   - تأكد من وجود JWT_SECRET في ملف .env
   - تأكد من أن المفتاح طويل وآمن

4. **مشاكل الصلاحيات**
   - تحقق من صلاحيات الملفات والمجلدات
   - تأكد من تشغيل الخدمة بالمستخدم الصحيح

## الأمان

### إرشادات الأمان

1. **تحديث كلمات المرور**
   - استخدم كلمات مرور قوية لقاعدة البيانات
   - غيّر JWT_SECRET بانتظام

2. **تحديث النظام**
   - حدّث Node.js والتبعيات بانتظام
   - راقب التحديثات الأمنية

3. **جدار الحماية**
   - اسمح فقط بالمنافذ المطلوبة
   - استخدم HTTPS في الإنتاج

4. **النسخ الاحتياطية**
   - أنشئ نسخ احتياطية منتظمة
   - اختبر استعادة النسخ الاحتياطية

## الدعم

للحصول على المساعدة:
1. راجع ملف API_DOCUMENTATION.md للتوثيق التفصيلي
2. تحقق من السجلات للأخطاء
3. تواصل مع فريق التطوير

