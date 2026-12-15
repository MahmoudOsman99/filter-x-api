
const { CandleType, Supplier } = require("../models");
const factory = require("./handlerFactory");
const catchAsync = require("../utils/catchAsync");
const inventoryService = require("../services/inventory.service");

exports.getAllCandleTypes = factory.getAll(CandleType, [{ model: Supplier }]);
exports.getCandleType = factory.getOne(CandleType, [{ model: Supplier }]);
exports.deleteCandleType = factory.deleteOne(CandleType);

exports.createCandleType = catchAsync(async (req, res) => {
  const candleType = await inventoryService.createItemWithStockTracking({
    model: CandleType,
    itemType: "candle",
    data: req.body,
    user: req.user,
  });

  res.status(201).json({
    status: "success",
    data: candleType,
  });
});

exports.updateCandleType = catchAsync(async (req, res) => {
  const candleType = await inventoryService.updateItemWithStockTracking({
    model: CandleType,
    itemType: "candle",
    itemId: req.params.id,
    data: req.body,
    user: req.user,
  });

  res.status(200).json({
    status: "success",
    data: candleType,
  });
});


