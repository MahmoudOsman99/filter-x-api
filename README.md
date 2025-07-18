# Filter-X API

هذا المشروع عبارة عن واجهة برمجة تطبيقات (API) شاملة لإدارة نظام Filter-X، وهو نظام لإدارة أعمال صيانة وبيع فلاتر المياه وملحقاتها. تم بناء هذا الـ API باستخدام Node.js و Express.js مع قاعدة بيانات MySQL، ويوفر مجموعة واسعة من الميزات لإدارة العملاء والفنيين والمنتجات والزيارات الفنية والفواتير والتقارير وغيرها.

## الميزات الرئيسية

*   **إدارة المستخدمين والأدوار:** نظام قوي لإدارة المستخدمين بأدوار مختلفة (مسؤول، فني، عميل، مورد).
*   **إدارة العملاء:** تسجيل وتتبع معلومات العملاء، بما في ذلك بيانات الاتصال والعناوين والفلاتر المثبتة.
*   **إدارة الفنيين:** تتبع بيانات الفنيين، وتعيين المهام اليومية، وحساب العمولات.
*   **إدارة المنتجات:** إدارة الفلاتر، وأنواع الشمع، وقطع الغيار، والمنتجات الأخرى مع تفاصيل المخزون والأسعار.
*   **إدارة الزيارات الفنية:** جدولة وتتبع الزيارات الفنية (صيانة، تركيب، إصلاح) مع تفاصيل المواد المستخدمة والملاحظات.
*   **إدارة الفواتير:** إنشاء فواتير للخدمات والمنتجات، وتتبع حالة الدفع.
*   **إدارة الأقساط:** نظام لإدارة أقساط المنتجات، وتتبع الدفعات المستلمة والمتبقية.
*   **إدارة التقارير:** توليد تقارير متنوعة عن الأداء، المبيعات، الزيارات، والعمولات.
*   **نظام الصلاحيات:** التحكم الدقيق في الوصول إلى الموارد بناءً على أدوار المستخدمين.
*   **المصادقة:** استخدام JSON Web Tokens (JWT) لتأمين الـ API.
*   **تعبئة البيانات الأولية:** توفير سكربت لملء قاعدة البيانات ببيانات أولية للاختبار والتطوير.

## التقنيات المستخدمة

*   **Node.js:** بيئة تشغيل JavaScript على الخادم.
*   **Express.js:** إطار عمل ويب سريع وغير معقد لـ Node.js.
*   **MySQL:** نظام إدارة قواعد بيانات علائقية.
*   **Sequelize:** ORM (Object-Relational Mapper) لـ Node.js لدعم MySQL.
*   **bcryptjs:** لتشفير كلمات المرور.
*   **jsonwebtoken:** لتوليد والتحقق من رموز JWT.
*   **dotenv:** لإدارة متغيرات البيئة.

## هيكل المشروع

يتكون المشروع من الهيكل التالي:

```
filter-x-api/
├── .env
├── .gitignore
├── package.json
├── server.js
├── config/                 # ملفات الإعدادات (قاعدة البيانات، JWT، الأدوار)
├── controllers/            # منطق التحكم لكل مورد (المستخدمين، العملاء، إلخ.)
├── middleware/             # برمجيات وسيطة للمصادقة، الصلاحيات، معالجة الأخطاء
├── migrations/             # ملفات هجرة قاعدة البيانات (Sequelize migrations)
├── models/                 # تعريفات نماذج قاعدة البيانات (Sequelize models)
├── routes/                 # تعريفات مسارات الـ API لكل مورد
├── services/               # منطق الأعمال والخدمات (العمولات، البريد الإلكتروني، إلخ.)
├── utils/                  # أدوات مساعدة ووظائف عامة
└── seeders/                # سكربتات تعبئة البيانات الأولية
```

## البدء السريع

للبدء في تشغيل المشروع محليًا، اتبع الخطوات التالية:

### المتطلبات الأساسية

تأكد من تثبيت ما يلي على جهازك:

*   Node.js (الإصدار 14 أو أحدث)
*   MySQL Server (الإصدار 8 أو أحدث)

### الإعداد

1.  **استنساخ المستودع:**

    ```bash
    git clone <رابط المستودع>
    cd filter-x-api
    ```

2.  **تثبيت التبعيات:**

    ```bash
    npm install
    ```

3.  **إعداد ملف `.env`:**

    قم بإنشاء ملف `.env` في الجذر الرئيسي للمشروع واملأه بالمتغيرات التالية:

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

    *   استبدل `your_mysql_password` بكلمة مرور مستخدم MySQL الخاص بك.
    *   استبدل `your_jwt_secret_key` بمفتاح سري قوي لـ JWT.
    *   قم بتكوين إعدادات البريد الإلكتروني إذا كنت تخطط لاستخدام خدمات البريد الإلكتروني.

4.  **إعداد قاعدة البيانات:**

    *   **إنشاء قاعدة البيانات:**

        قم بإنشاء قاعدة بيانات MySQL جديدة بالاسم المحدد في `DB_NAME` (على سبيل المثال، `filterx_db`). يمكنك القيام بذلك من خلال سطر الأوامر أو أداة إدارة قواعد البيانات مثل phpMyAdmin أو MySQL Workbench.

        ```sql
        CREATE DATABASE filterx_db;
        ```

    *   **تشغيل الهجرات (Migrations):**

        قم بتشغيل الهجرات لإنشاء الجداول في قاعدة البيانات:

        ```bash
        npx sequelize db:migrate
        ```

    *   **تعبئة البيانات الأولية (Seeding):**

        قم بتعبئة قاعدة البيانات ببيانات أولية (مثل المستخدم المسؤول، المحافظات، إلخ.):

        ```bash
        npx sequelize db:seed:all
        ```

### تشغيل الخادم

لبدء تشغيل خادم الـ API، استخدم الأمر التالي:

```bash
npm start
```

سيعمل الخادم افتراضيًا على المنفذ `3000` (أو المنفذ المحدد في ملف `.env`). يمكنك الوصول إلى الـ API عبر `http://localhost:3000`.

## نقاط نهاية الـ API (API Endpoints)

فيما يلي نظرة عامة على بعض نقاط نهاية الـ API الرئيسية. للحصول على تفاصيل كاملة عن جميع نقاط النهاية، يرجى الرجوع إلى ملفات المسارات (routes) في مجلد `routes/`.

### المصادقة (Authentication)

*   `POST /api/v1/auth/register`: تسجيل مستخدم جديد.
*   `POST /api/v1/auth/login`: تسجيل دخول المستخدم والحصول على رمز JWT.
*   `POST /api/v1/auth/forgotPassword`: طلب إعادة تعيين كلمة المرور.
*   `PATCH /api/v1/auth/resetPassword/:token`: إعادة تعيين كلمة المرور باستخدام الرمز.
*   `PATCH /api/v1/auth/updatePassword`: تحديث كلمة المرور للمستخدم المسجل دخوله.

### المستخدمون (Users)

*   `GET /api/v1/users`: الحصول على جميع المستخدمين (يتطلب صلاحيات المسؤول).
*   `GET /api/v1/users/:id`: الحصول على مستخدم معين.
*   `PATCH /api/v1/users/:id`: تحديث مستخدم معين.
*   `DELETE /api/v1/users/:id`: حذف مستخدم معين.

### العملاء (Customers)

*   `GET /api/v1/customers`: الحصول على جميع العملاء.
*   `POST /api/v1/customers`: إنشاء عميل جديد.
*   `GET /api/v1/customers/:id`: الحصول على عميل معين.
*   `PATCH /api/v1/customers/:id`: تحديث عميل معين.
*   `DELETE /api/v1/customers/:id`: حذف عميل معين.

### الفنيون (Technicians)

*   `GET /api/v1/technicians`: الحصول على جميع الفنيين.
*   `POST /api/v1/technicians`: إنشاء فني جديد.
*   `GET /api/v1/technicians/:id`: الحصول على فني معين.
*   `PATCH /api/v1/technicians/:id`: تحديث فني معين.
*   `DELETE /api/v1/technicians/:id`: حذف فني معين.

### الفلاتر (Filters)

*   `GET /api/v1/filters`: الحصول على جميع الفلاتر.
*   `POST /api/v1/filters`: إنشاء فلتر جديد.
*   `GET /api/v1/filters/:id`: الحصول على فلتر معين.
*   `PATCH /api/v1/filters/:id`: تحديث فلتر معين.
*   `DELETE /api/v1/filters/:id`: حذف فلتر معين.

### الزيارات الفنية (Technical Visits)

*   `GET /api/v1/technicalVisits`: الحصول على جميع الزيارات الفنية.
*   `POST /api/v1/technicalVisits`: إنشاء زيارة فنية جديدة.
*   `GET /api/v1/technicalVisits/:id`: الحصول على زيارة فنية معينة.
*   `PATCH /api/v1/technicalVisits/:id`: تحديث زيارة فنية معينة.
*   `DELETE /api/v1/technicalVisits/:id`: حذف زيارة فنية معينة.

### الفواتير (Invoices)

*   `GET /api/v1/invoices`: الحصول على جميع الفواتير.
*   `POST /api/v1/invoices`: إنشاء فاتورة جديدة.
*   `GET /api/v1/invoices/:id`: الحصول على فاتورة معينة.
*   `PATCH /api/v1/invoices/:id`: تحديث فاتورة معينة.
*   `DELETE /api/v1/invoices/:id`: حذف فاتورة معينة.

### الأقساط (Installments)

*   `GET /api/v1/installments`: الحصول على جميع الأقساط.
*   `POST /api/v1/installments`: إنشاء قسط جديد.
*   `GET /api/v1/installments/:id`: الحصول على قسط معين.
*   `PATCH /api/v1/installments/:id`: تحديث قسط معين.
*   `DELETE /api/v1/installments/:id`: حذف قسط معين.

### الدفعات (Installment Payments)

*   `GET /api/v1/installmentPayments`: الحصول على جميع دفعات الأقساط.
*   `POST /api/v1/installmentPayments`: تسجيل دفعة قسط جديدة.
*   `GET /api/v1/installmentPayments/:id`: الحصول على دفعة قسط معينة.
*   `PATCH /api/v1/installmentPayments/:id`: تحديث دفعة قسط معينة.
*   `DELETE /api/v1/installmentPayments/:id`: حذف دفعة قسط معينة.

### التقارير (Reports)

*   `GET /api/v1/reports/sales`: تقرير المبيعات.
*   `GET /api/v1/reports/visits`: تقرير الزيارات الفنية.
*   `GET /api/v1/reports/commissions`: تقرير العمولات.

## المساهمة (Contributing)

نرحب بالمساهمات! إذا كنت ترغب في المساهمة في هذا المشروع، يرجى اتباع الخطوات التالية:

1.  Fork المستودع.
2.  إنشاء فرع جديد (`git checkout -b feature/AmazingFeature`).
3.  قم بإجراء تغييراتك.
4.  قم بتثبيت تغييراتك (`git commit -m 'Add some AmazingFeature'`).
5.  ادفع إلى الفرع (`git push origin feature/AmazingFeature`).
6.  افتح طلب سحب (Pull Request).

## الترخيص (License)

هذا المشروع مرخص بموجب ترخيص MIT. انظر ملف `LICENSE` لمزيد من التفاصيل.

## الاتصال (Contact)

إذا كان لديك أي أسئلة أو استفسارات، يمكنك التواصل مع فريق Filter-X عبر البريد الإلكتروني: `support@filterx.com`.

---

