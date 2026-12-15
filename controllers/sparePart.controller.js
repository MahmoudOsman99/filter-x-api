
const { SparePart, Supplier } = require("../models");
const factory = require("./handlerFactory");
const catchAsync = require("../utils/catchAsync");
const inventoryService = require("../services/inventory.service");

exports.getAllSpareParts = factory.getAll(SparePart, [{ model: Supplier }]);
exports.getSparePart = factory.getOne(SparePart, [{ model: Supplier }]);
exports.deleteSparePart = factory.deleteOne(SparePart);

exports.createSparePart = catchAsync(async (req, res) => {
  const sparePart = await inventoryService.createItemWithStockTracking({
    model: SparePart,
    itemType: "spare_part",
    data: req.body,
    user: req.user,
  });

  res.status(201).json({
    status: "success",
    data: sparePart,
  });
});

exports.updateSparePart = catchAsync(async (req, res) => {
  const sparePart = await inventoryService.updateItemWithStockTracking({
    model: SparePart,
    itemType: "spare_part",
    itemId: req.params.id,
    data: req.body,
    user: req.user,
  });

  res.status(200).json({
    status: "success",
    data: sparePart,
  });
});


