const purchaseReceiptService = require("../services/purchaseReceipt.service");

async function create(req, res, next) {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ status: "error", message: "Unauthorized" });
    }

    const receipt = await purchaseReceiptService.createPurchaseReceipt({
      payload: req.body,
      userId,
    });

    return res.status(201).json({
      status: "success",
      data: receipt,
    });
  } catch (error) {
    return next(error);
  }
}

async function list(req, res, next) {
  try {
    const result = await purchaseReceiptService.listPurchaseReceipts({
      warehouseId: req.query.warehouse_id,
      supplierId: req.query.supplier_id,
      limit: req.query.limit,
      offset: req.query.offset,
    });

    return res.status(200).json({
      status: "success",
      count: result.count,
      data: result.rows,
    });
  } catch (error) {
    return next(error);
  }
}

async function getById(req, res, next) {
  try {
    const receipt = await purchaseReceiptService.getPurchaseReceiptById(req.params.id);
    return res.status(200).json({
      status: "success",
      data: receipt,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  create,
  list,
  getById,
};