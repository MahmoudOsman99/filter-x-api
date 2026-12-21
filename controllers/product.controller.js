
const { Product, Supplier, InventoryMovement, User } = require("../models");
const factory = require("./handlerFactory");
const catchAsync = require("../utils/catchAsync");
const AppError = require("../utils/appError");
const inventoryService = require("../services/inventory.service");

exports.getAllProducts = factory.getAll(Product, [{ model: Supplier }]);
exports.getProduct = factory.getOne(Product, [{ model: Supplier }]);
exports.deleteProduct = factory.deleteOne(Product);

exports.createProduct = catchAsync(async (req, res) => {
  const product = await inventoryService.createItemWithStockTracking({
    model: Product,
    itemType: "product",
    data: req.body,
    user: req.user,
  });

  res.status(201).json({
    status: "success",
    data: product,
  });
});

exports.updateProduct = catchAsync(async (req, res) => {
  const product = await inventoryService.updateItemWithStockTracking({
    model: Product,
    itemType: "product",
    itemId: req.params.id,
    data: req.body,
    user: req.user,
  });

  res.status(200).json({
    status: "success",
    data: product,
  });
});

exports.addStock = catchAsync(async (req, res) => {
  const productId = Number(req.params.id);
  const quantity = Number(req.body && req.body.quantity);

  if (!Number.isSafeInteger(productId) || productId <= 0) {
    throw new AppError("Invalid product ID", 400);
  }
  if (!Number.isSafeInteger(quantity) || quantity <= 0) {
    throw new AppError("Quantity must be a positive integer", 400);
  }
  const notes = req.body && req.body.notes;
  if (notes != null && typeof notes !== "string") {
    throw new AppError("Notes must be a string", 400);
  }

  const stockUpdate = await Product.sequelize.transaction(async (transaction) => {
    const product = await Product.findByPk(productId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!product) {
      throw new AppError("No product found with that ID", 404);
    }

    const previousStock = Number(product.current_stock);
    await product.increment("current_stock", { by: quantity, transaction });
    await product.reload({ transaction });
    const movement = await inventoryService.recordMovement({
      itemType: "product",
      itemId: product.id,
      itemName: product.name,
      user: req.user,
      movementType: "stock_in",
      quantityChange: quantity,
      stockBefore: previousStock,
      stockAfter: Number(product.current_stock),
      notes: notes || null,
      transaction,
    });

    return {
      product_id: product.id,
      previous_stock: previousStock,
      added_quantity: quantity,
      current_stock: Number(product.current_stock),
      movement_id: movement.id,
    };
  });

  res.status(200).json({
    status: "success",
    data: stockUpdate,
  });
});

exports.getProductStockMovements = catchAsync(async (req, res) => {
  const productId = Number(req.params.id);
  if (!Number.isSafeInteger(productId) || productId <= 0) {
    throw new AppError("Invalid product ID", 400);
  }

  const movements = await InventoryMovement.findAll({
    where: { item_type: "product", item_id: productId },
    include: [{
      model: User,
      as: "User",
      attributes: ["id", "username", "full_name"],
    }],
    order: [["created_at", "DESC"]],
    limit: 100,
  });

  res.status(200).json({
    status: "success",
    results: movements.length,
    data: movements,
  });
});

exports.getInventoryStockMovements = catchAsync(async (req, res) => {
  const { itemType } = req.params;
  const itemId = Number(req.params.itemId);

  if (!["product", "candle", "candle_type", "spare_part"].includes(itemType)
    || !Number.isSafeInteger(itemId)
    || itemId <= 0) {
    throw new AppError("Invalid inventory item", 400);
  }

  const movements = await InventoryMovement.findAll({
    where: { item_type: itemType, item_id: itemId },
    include: [{
      model: User,
      as: "User",
      attributes: ["id", "username", "full_name"],
    }],
    order: [["created_at", "DESC"]],
    limit: 100,
  });

  res.status(200).json({
    status: "success",
    results: movements.length,
    data: movements,
  });
});


