const express = require("express");
const router = express.Router();
const service = require("../services/clientFilter.service");
const visitService = require("../services/technicalVisitService");
const catchAsync = require("../utils/catchAsync");
const authController = require("../controllers/auth.controller");
const { restrictTo } = require("../middleware/permission");
const { roles } = require("../config/roles");

router.use(authController.protect);

const staffOnly = restrictTo(
  roles.ADMIN,
  roles.MANAGER,
  roles.EMPLOYEE
);

// شاشة الزيارات المستحقة: اليوم / الفائتة / مدى تاريخي / عميل / فلتر
router.get(
  "/due-candles",
  staffOnly,
  catchAsync(async (req, res) => {
    const { mode, fromDate, toDate, clientId, clientFilterId, governorateId } = req.query;
    const rows = await service.getDueCandlesSchedule({
      mode,
      fromDate,
      toDate,
      clientId,
      clientFilterId,
      governorateId,
    });
    res.status(200).json({ status: "success", count: rows.length, data: rows });
  })
);

// إنشاء فلتر مستقل للعميل مع تخصيص الشمع والهدايا
router.post(
  "/client-filters",
  staffOnly,
  catchAsync(async (req, res) => {
    const data = await service.createClientFilterWithGifts(req.body, req.user?.id);
    res.status(201).json({ status: "success", data });
  })
);

// تسليم هدية شمعة كانت محجوزة/معلقة
router.post(
  "/gift-candles/:id/deliver",
  staffOnly,
  catchAsync(async (req, res) => {
    const data = await service.deliverGiftCandle(req.params.id, req.body, req.user?.id);
    res.status(200).json({ status: "success", data });
  })
);

// تغيير العميل للشمعة بنفسه (بدون مخزون أو عمولة أو أثر مالي)
router.post(
  "/filter-candles/:id/client-self-change",
  staffOnly,
  catchAsync(async (req, res) => {
    const data = await service.recordClientSelfCandleChange(req.params.id, req.body, req.user?.id);
    res.status(200).json({ status: "success", data });
  })
);

// تغيير إسناد الزيارة من فني لآخر
router.patch(
  "/visits/:id/reassign",
  staffOnly,
  catchAsync(async (req, res) => {
    const data = await visitService.reassignVisitTechnician(req.params.id, req.body.technician_id, req.user?.id);
    res.status(200).json({ status: "success", data });
  })
);

module.exports = router;