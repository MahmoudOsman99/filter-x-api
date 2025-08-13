# تصميم نقاط نهاية الزيارات والأقساط المستحقة

## المتطلبات
1. إنشاء نقطة نهاية API لمعرفة الزيارات الفنية المستحقة بناءً على العمر الافتراضي للشمعات المستبدلة في الزيارات السابقة
2. إنشاء نقطة نهاية API لمعرفة الأقساط المستحقة بناءً على آخر زيارة تحصيل قسط وتاريخ القسط الجديد المستحق

## منطق العمل

### 1. تحديد الشمعات المستبدلة
- البحث في جدول `visit_details` عن العناصر من نوع "candle" مع `is_replaced = true`
- ربط هذه العناصر بجدول `technical_visits` للحصول على تاريخ الزيارة
- ربط العناصر بجدول `candle_types` للحصول على العمر الافتراضي (`replacement_months`)

### 2. حساب تاريخ الاستحقاق
- تاريخ الاستحقاق = تاريخ آخر زيارة + العمر الافتراضي للشمعة (بالأشهر)
- مقارنة تاريخ الاستحقاق مع التاريخ الحالي

### 3. تجميع البيانات
- تجميع الزيارات المستحقة حسب العميل
- عرض تفاصيل الشمعات المستحقة للتغيير
- ترتيب النتائج حسب أولوية الاستحقاق

## هيكل البيانات المطلوب

### الاستعلام الأساسي
```sql
SELECT 
    tv.customer_id,
    c.name as customer_name,
    c.phone,
    c.address,
    vd.item_name as candle_name,
    ct.replacement_months,
    tv.visit_date as last_visit_date,
    DATE_ADD(tv.visit_date, INTERVAL ct.replacement_months MONTH) as due_date,
    DATEDIFF(CURDATE(), DATE_ADD(tv.visit_date, INTERVAL ct.replacement_months MONTH)) as days_overdue
FROM visit_details vd
JOIN technical_visits tv ON vd.visit_id = tv.id
JOIN customers c ON tv.customer_id = c.id
JOIN candle_types ct ON vd.item_id = ct.id
WHERE vd.item_type = 'candle' 
    AND vd.is_replaced = true
    AND tv.status = 'completed'
    AND DATE_ADD(tv.visit_date, INTERVAL ct.replacement_months MONTH) <= CURDATE()
ORDER BY due_date ASC
```

## نقطة النهاية المقترحة

### المسار
`GET /api/v1/technical-visits/due-visits`

### المعاملات الاختيارية
- `customer_id`: تصفية حسب عميل معين
- `days_ahead`: عدد الأيام المستقبلية للبحث عن الزيارات المستحقة (افتراضي: 0)
- `governorate_id`: تصفية حسب المحافظة

### هيكل الاستجابة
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
            "replacement_months": 3
          }
        ],
        "total_due_candles": 1,
        "priority": "high" // high, medium, low based on days_overdue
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

## الصلاحيات المطلوبة
- ADMIN, MANAGER, EMPLOYEE: عرض جميع الزيارات المستحقة
- TECHNICIAN: عرض الزيارات المستحقة في منطقته فقط



## منطق الأقساط المستحقة

### 1. تحديد آخر زيارة تحصيل قسط
- البحث في جدول `technical_visits` عن الزيارات من نوع "installment_collection"
- تحديد آخر زيارة تحصيل لكل عميل
- ربط الزيارة بجدول `installments` للحصول على تفاصيل القسط

### 2. حساب تاريخ القسط التالي المستحق
- تاريخ القسط التالي = تاريخ آخر زيارة تحصيل + شهر واحد
- مقارنة تاريخ الاستحقاق مع التاريخ الحالي
- حساب المبلغ المستحق بناءً على القسط الشهري

### 3. تجميع بيانات الأقساط
- تجميع الأقساط المستحقة حسب العميل
- عرض تفاصيل المبالغ المستحقة
- ترتيب النتائج حسب أولوية الاستحقاق

## نقاط النهاية المقترحة

### 1. الزيارات المستحقة للشمعات
`GET /api/v1/technical-visits/due-candle-visits`

### 2. الأقساط المستحقة
`GET /api/v1/technical-visits/due-installments`

### 3. ملخص شامل للزيارات والأقساط المستحقة
`GET /api/v1/technical-visits/due-summary`

## هيكل الاستجابة للأقساط المستحقة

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

## هيكل الاستجابة الشاملة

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

