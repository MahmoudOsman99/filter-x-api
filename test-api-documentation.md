# توثيق نقاط النهاية الجديدة - Filter-X API

## نظرة عامة
تم إضافة ثلاث نقاط نهاية جديدة لإدارة الزيارات والأقساط المستحقة في نظام Filter-X.

## نقاط النهاية

### 1. الزيارات المستحقة للشمعات
**المسار:** `GET /api/v1/technical-visits/due-candle-visits`

**الوصف:** يعرض قائمة بالعملاء الذين لديهم شمعات مستحقة للتغيير بناءً على العمر الافتراضي للشمعات المستبدلة في الزيارات السابقة.

**المعاملات الاختيارية:**
- `customer_id` (integer): تصفية حسب عميل معين
- `days_ahead` (integer): عدد الأيام المستقبلية للبحث (افتراضي: 0)
- `governorate_id` (integer): تصفية حسب المحافظة

**الصلاحيات المطلوبة:** ADMIN, MANAGER, EMPLOYEE, TECHNICIAN

**مثال على الاستجابة:**
```json
{
  "success": true,
  "data": {
    "due_visits": [
      {
        "customer_id": 1,
        "customer_name": "أحمد محمد",
        "customer_phone": "01234567890",
        "customer_address": "شارع النيل، القاهرة",
        "governorate": "القاهرة",
        "due_candles": [
          {
            "candle_name": "شمعة كربون أولى",
            "candle_position": 1,
            "last_replacement_date": "2024-10-15",
            "due_date": "2025-01-15",
            "days_overdue": 5,
            "replacement_months": 3,
            "candle_price": 50.00
          }
        ],
        "total_due_candles": 1,
        "priority": "high"
      }
    ],
    "total_customers": 1,
    "summary": {
      "overdue": 1,
      "due_today": 0,
      "due_this_week": 0
    }
  }
}
```

### 2. الأقساط المستحقة
**المسار:** `GET /api/v1/technical-visits/due-installments`

**الوصف:** يعرض قائمة بالعملاء الذين لديهم أقساط مستحقة بناءً على آخر زيارة تحصيل قسط.

**المعاملات الاختيارية:**
- `customer_id` (integer): تصفية حسب عميل معين
- `days_ahead` (integer): عدد الأيام المستقبلية للبحث (افتراضي: 0)
- `governorate_id` (integer): تصفية حسب المحافظة

**الصلاحيات المطلوبة:** ADMIN, MANAGER, EMPLOYEE

**مثال على الاستجابة:**
```json
{
  "success": true,
  "data": {
    "due_installments": [
      {
        "customer_id": 1,
        "customer_name": "أحمد محمد",
        "customer_phone": "01234567890",
        "customer_address": "شارع النيل، القاهرة",
        "governorate": "القاهرة",
        "installment_id": 5,
        "total_amount": 5000.00,
        "monthly_payment": 500.00,
        "remaining_amount": 2500.00,
        "last_payment_date": "2024-12-15",
        "next_due_date": "2025-01-15",
        "days_overdue": 5,
        "overdue_amount": 500.00,
        "priority": "high"
      }
    ],
    "total_customers": 1,
    "total_overdue_amount": 500.00,
    "summary": {
      "overdue": 1,
      "due_today": 0,
      "due_this_week": 0
    }
  }
}
```

### 3. الملخص الشامل
**المسار:** `GET /api/v1/technical-visits/due-summary`

**الوصف:** يعرض ملخصاً شاملاً يجمع بين الزيارات المستحقة للشمعات والأقساط المستحقة.

**المعاملات الاختيارية:**
- `customer_id` (integer): تصفية حسب عميل معين
- `days_ahead` (integer): عدد الأيام المستقبلية للبحث (افتراضي: 0)
- `governorate_id` (integer): تصفية حسب المحافظة

**الصلاحيات المطلوبة:** ADMIN, MANAGER, EMPLOYEE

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
      "total_overdue_amount": 1500.00,
      "high_priority_customers": 2
    }
  }
}
```

## أولوية العملاء
يتم تحديد أولوية العملاء بناءً على عدد الأيام المتأخرة:
- **عالية (high):** أكثر من 7 أيام متأخرة
- **متوسطة (medium):** من 1-7 أيام متأخرة  
- **منخفضة (low):** مستحق اليوم أو في المستقبل

## أمثلة على الاستخدام

### الحصول على جميع الزيارات المستحقة
```bash
curl -X GET "http://localhost:3000/api/v1/technical-visits/due-candle-visits" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### الحصول على الزيارات المستحقة لعميل معين
```bash
curl -X GET "http://localhost:3000/api/v1/technical-visits/due-candle-visits?customer_id=1" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### الحصول على الأقساط المستحقة خلال الأسبوع القادم
```bash
curl -X GET "http://localhost:3000/api/v1/technical-visits/due-installments?days_ahead=7" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### الحصول على الملخص الشامل لمحافظة معينة
```bash
curl -X GET "http://localhost:3000/api/v1/technical-visits/due-summary?governorate_id=1" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## رموز الحالة
- `200`: نجح الطلب
- `401`: غير مصرح له
- `403`: ممنوع - صلاحيات غير كافية
- `500`: خطأ في الخادم

## ملاحظات
- جميع التواريخ بصيغة YYYY-MM-DD
- جميع المبالغ بالجنيه المصري
- يتم ترتيب النتائج حسب تاريخ الاستحقاق (الأقدم أولاً)

