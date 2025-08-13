# Filter-X API - توثيق الزيارات والأقساط المستحقة

## نظرة عامة
تم إضافة ميزة جديدة لإدارة الزيارات المستحقة للشمعات والأقساط المستحقة للعملاء. هذه الميزة تساعد في:
- تتبع الشمعات التي تحتاج لتغيير بناءً على العمر الافتراضي
- متابعة الأقساط المستحقة للعملاء
- إنشاء زيارات تلقائية وتذكيرات

## نقاط النهاية الجديدة

### 1. الزيارات المستحقة للشمعات

#### GET `/api/v1/due-visits/due-candle-visits`
الحصول على قائمة بالعملاء الذين لديهم شمعات مستحقة للتغيير.

**المعاملات (Query Parameters):**
- `customer_id` (اختياري): معرف العميل للتصفية
- `days_ahead` (اختياري): عدد الأيام المستقبلية للبحث (افتراضي: 0)
- `governorate_id` (اختياري): معرف المحافظة للتصفية

**مثال على الطلب:**
```
GET /api/v1/due-visits/due-candle-visits?days_ahead=30&governorate_id=1
Authorization: Bearer YOUR_TOKEN
```

**مثال على الاستجابة:**
```json
{
  "success": true,
  "data": {
    "due_visits": [
      {
        "customer_id": 1,
        "customer_name": "أحمد محمد",
        "customer_phone": "07901234567",
        "customer_address": "شارع الحبيبية",
        "governorate": "بغداد",
        "due_candles": [
          {
            "candle_name": "شمعة أولى",
            "candle_position": "1",
            "last_replacement_date": "2024-04-20",
            "due_date": "2024-07-20",
            "days_overdue": 0,
            "replacement_months": 3,
            "candle_price": 25000
          }
        ],
        "total_due_candles": 1,
        "priority": "medium"
      }
    ],
    "total_customers": 1,
    "summary": {
      "overdue": 0,
      "due_today": 1,
      "due_this_week": 1
    }
  }
}
```

### 2. الأقساط المستحقة

#### GET `/api/v1/due-visits/due-installments`
الحصول على قائمة بالعملاء الذين لديهم أقساط مستحقة للدفع.

**المعاملات (Query Parameters):**
- `customer_id` (اختياري): معرف العميل للتصفية
- `days_ahead` (اختياري): عدد الأيام المستقبلية للبحث (افتراضي: 0)
- `governorate_id` (اختياري): معرف المحافظة للتصفية

**مثال على الطلب:**
```
GET /api/v1/due-visits/due-installments?customer_id=1
Authorization: Bearer YOUR_TOKEN
```

**مثال على الاستجابة:**
```json
{
  "success": true,
  "data": {
    "due_installments": [
      {
        "customer_id": 1,
        "customer_name": "أحمد محمد",
        "customer_phone": "07901234567",
        "customer_address": "شارع الحبيبية",
        "governorate": "بغداد",
        "installment_id": 1,
        "total_amount": 500000,
        "monthly_payment": 50000,
        "remaining_amount": 300000,
        "last_payment_date": "2024-06-20",
        "next_due_date": "2024-07-20",
        "days_overdue": 0,
        "overdue_amount": 0,
        "priority": "low"
      }
    ],
    "total_customers": 1,
    "total_overdue_amount": 0,
    "summary": {
      "overdue": 0,
      "due_today": 1,
      "due_this_week": 1
    }
  }
}
```

### 3. الملخص الشامل

#### GET `/api/v1/due-visits/due-summary`
الحصول على ملخص شامل يجمع بين الزيارات المستحقة والأقساط المستحقة.

**مثال على الطلب:**
```
GET /api/v1/due-visits/due-summary
Authorization: Bearer YOUR_TOKEN
```

**مثال على الاستجابة:**
```json
{
  "success": true,
  "data": {
    "due_candle_visits": [...],
    "due_installments": [...],
    "summary": {
      "total_due_visits": 5,
      "total_due_installments": 3,
      "total_overdue_amount": 150000,
      "high_priority_customers": 2
    }
  }
}
```

### 4. إنشاء زيارة تلقائية للشمعات

#### POST `/api/v1/due-visits/automatic-candle-visit`
إنشاء زيارة فنية تلقائية لتغيير الشمعات المستحقة.

**الصلاحيات المطلوبة:** admin, technician

**البيانات المطلوبة:**
```json
{
  "customer_id": 1,
  "candle_type_id": 1
}
```

**مثال على الاستجابة:**
```json
{
  "success": true,
  "data": {
    "visit": {
      "id": 123,
      "customer_id": 1,
      "visit_date": "2024-07-20T10:00:00.000Z",
      "status": "scheduled",
      "visit_type": "maintenance",
      "notes": "زيارة تلقائية لتغيير الشمعة المستحقة"
    }
  }
}
```

### 5. إنشاء تذكير للقسط

#### POST `/api/v1/due-visits/installment-reminder`
إنشاء تذكير للعميل بالقسط المستحق.

**الصلاحيات المطلوبة:** admin, collector

**البيانات المطلوبة:**
```json
{
  "installment_id": 1
}
```

**مثال على الاستجابة:**
```json
{
  "success": true,
  "data": {
    "reminder": {
      "installment_id": 1,
      "customer_id": 1,
      "reminder_date": "2024-07-20T10:00:00.000Z",
      "type": "payment_due",
      "message": "تذكير: لديك قسط مستحق بقيمة 50000 دينار",
      "status": "sent"
    }
  }
}
```

## نظام الأولوية

### للزيارات المستحقة:
- **عالية (high)**: الشمعات المتأخرة أكثر من 7 أيام
- **متوسطة (medium)**: الشمعات المتأخرة من 1-7 أيام
- **منخفضة (low)**: الشمعات المستحقة اليوم أو في المستقبل

### للأقساط المستحقة:
- **عالية (high)**: الأقساط المتأخرة أكثر من 7 أيام
- **متوسطة (medium)**: الأقساط المتأخرة من 1-7 أيام
- **منخفضة (low)**: الأقساط المستحقة اليوم أو في المستقبل

## رموز الحالة

- `200` - نجح الطلب
- `201` - تم إنشاء المورد بنجاح
- `400` - خطأ في البيانات المرسلة
- `401` - غير مخول (يحتاج تسجيل دخول)
- `403` - ممنوع (صلاحيات غير كافية)
- `404` - المورد غير موجود
- `500` - خطأ في الخادم

## أمثلة على الاستخدام

### البحث عن الزيارات المستحقة خلال الأسبوع القادم
```bash
curl -X GET "http://localhost:3000/api/v1/due-visits/due-candle-visits?days_ahead=7" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### البحث عن الأقساط المستحقة لمحافظة معينة
```bash
curl -X GET "http://localhost:3000/api/v1/due-visits/due-installments?governorate_id=1" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### إنشاء زيارة تلقائية
```bash
curl -X POST "http://localhost:3000/api/v1/due-visits/automatic-candle-visit" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"customer_id": 1, "candle_type_id": 1}'
```

## ملاحظات مهمة

1. جميع نقاط النهاية تتطلب تسجيل دخول صحيح
2. بعض العمليات تتطلب صلاحيات خاصة (admin, technician, collector)
3. التواريخ مُرجعة بصيغة ISO 8601
4. المبالغ المالية بالدينار العراقي
5. يمكن دمج عدة معاملات تصفية في طلب واحد

