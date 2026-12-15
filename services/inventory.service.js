const { InventoryMovement } = require("../models");
const AppError = require("../utils/appError");

exports.recordMovement = async ({
  itemType,
  itemId,
  itemName,
  user,
  movementType,
  quantityChange,
  stockBefore,
  stockAfter,
  technicalVisitId = null,
  visitDetailId = null,
  notes = null,
  transaction,
}) =>
  InventoryMovement.create(
    {
      item_type: itemType,
      item_id: itemId,
      item_name: itemName,
      user_id: user.id,
      user_name: user.full_name || user.username || String(user.id),
      movement_type: movementType,
      quantity_change: quantityChange,
      stock_before: stockBefore,
      stock_after: stockAfter,
      technical_visit_id: technicalVisitId,
      visit_detail_id: visitDetailId,
      notes,
    },
    { transaction }
  );

const getStockNote = (data) => {
  const note = data.stock_movement_note;
  delete data.stock_movement_note;
  if (note != null && typeof note !== "string") {
    throw new AppError("Stock movement note must be a string", 400);
  }
  return note || null;
};

exports.createItemWithStockTracking = async ({ model, itemType, data, user }) => {
  const itemData = { ...(data || {}) };
  const notes = getStockNote(itemData);
  const hasInitialStock = Object.prototype.hasOwnProperty.call(itemData, "current_stock");
  const initialStock = hasInitialStock
    ? Number(itemData.current_stock)
    : Number(model.rawAttributes.current_stock.defaultValue) || 0;

  if (!Number.isSafeInteger(initialStock) || initialStock < 0) {
    throw new AppError("Initial stock must be a non-negative integer", 400);
  }
  if (hasInitialStock) itemData.current_stock = initialStock;

  return model.sequelize.transaction(async (transaction) => {
    const item = await model.create(itemData, { transaction });
    if (initialStock > 0) {
      await exports.recordMovement({
        itemType,
        itemId: item.id,
        itemName: item.name,
        user,
        movementType: "opening_stock",
        quantityChange: initialStock,
        stockBefore: 0,
        stockAfter: initialStock,
        notes,
        transaction,
      });
    }
    return item;
  });
};

exports.updateItemWithStockTracking = async ({ model, itemType, itemId, data, user }) => {
  const id = Number(itemId);
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new AppError("Invalid inventory item ID", 400);
  }

  const itemData = { ...(data || {}) };
  const notes = getStockNote(itemData);
  const hasStockChange = Object.prototype.hasOwnProperty.call(itemData, "current_stock");
  let newStock;

  if (hasStockChange) {
    newStock = Number(itemData.current_stock);
    if (!Number.isSafeInteger(newStock) || newStock < 0) {
      throw new AppError("Current stock must be a non-negative integer", 400);
    }
    itemData.current_stock = newStock;
  }

  return model.sequelize.transaction(async (transaction) => {
    const item = await model.findByPk(id, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!item) {
      throw new AppError("Inventory item not found", 404);
    }

    const previousStock = Number(item.current_stock);
    await item.update(itemData, { transaction });
    if (hasStockChange && previousStock !== newStock) {
      await exports.recordMovement({
        itemType,
        itemId: item.id,
        itemName: item.name,
        user,
        movementType: "adjustment",
        quantityChange: newStock - previousStock,
        stockBefore: previousStock,
        stockAfter: newStock,
        notes,
        transaction,
      });
    }
    return item;
  });
};
