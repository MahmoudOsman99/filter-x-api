const models = require("../models");

const {
  sequelize,
  PurchaseReceipt,
  PurchaseReceiptItem,
  InventoryStock,
  InventoryMovement,
  Warehouse,
  Supplier,
  User,
  CandleType,
  SparePart,
  Product,
} = models;

const VALID_ITEM_TYPES = new Set(["candle_type", "spare_part", "product"]);

function allocateShipping(items, totalShipping, method = "by_value") {
  const shipping = Number(totalShipping || 0);
  if (!Number.isFinite(shipping) || shipping <= 0) {
    return items.map(() => 0);
  }

  const weights = items.map((item) => {
    const qty = Number(item.quantity);
    const price = Number(item.unit_price);
    return method === "by_quantity" ? qty : qty * price;
  });

  const totalWeight = weights.reduce((sum, w) => sum + w, 0);
  if (totalWeight <= 0) {
    const share = shipping / items.length;
    return items.map(() => share);
  }

  let allocatedSoFar = 0;
  return weights.map((w, idx) => {
    if (idx === items.length - 1) {
      return Number(Math.max(0, shipping - allocatedSoFar).toFixed(4));
    }
    const share = Number(((w / totalWeight) * shipping).toFixed(4));
    allocatedSoFar += share;
    return share;
  });
}

async function syncCatalogPurchasePrice(transaction, itemType, itemId, newAvgCost) {
  const patch = { purchase_price: Number(newAvgCost.toFixed(2)) };
  if (itemType === "candle_type" && CandleType) {
    await CandleType.update(patch, { where: { id: itemId }, transaction });
  } else if (itemType === "spare_part" && SparePart) {
    await SparePart.update(patch, { where: { id: itemId }, transaction });
  } else if (itemType === "product" && Product) {
    await Product.update(patch, { where: { id: itemId }, transaction });
  }

}

async function getCatalogItem(itemType, itemId, transaction) {
  const model =
    itemType === "candle_type"
      ? CandleType
      : itemType === "spare_part"
      ? SparePart
      : Product;
  const item = await model.findByPk(itemId, { transaction });
  if (!item) {
    const err = new Error(`Catalog item ${itemType} #${itemId} not found`);
    err.statusCode = 404;
    throw err;
  }
  return item;
}

async function createPurchaseReceipt({ payload, userId }) {
  if (!userId) {
    const err = new Error("Authenticated user is required to receive a shipment");
    err.statusCode = 401;
    throw err;
  }

  const warehouseId = Number(payload.warehouse_id);
  const supplierId = payload.supplier_id ? Number(payload.supplier_id) : null;
  const shippingCost = Number(payload.shipping_cost ?? 0);
  const allocationMethod =
    payload.shipping_allocation === "by_quantity" ? "by_quantity" : "by_value";
  const itemsInput = Array.isArray(payload.items) ? payload.items : [];

  if (!warehouseId) {
    const err = new Error("warehouse_id is required");
    err.statusCode = 400;
    throw err;
  }

  if (itemsInput.length === 0) {
    const err = new Error("At least one item is required in purchase receipt");
    err.statusCode = 400;
    throw err;
  }

  for (const item of itemsInput) {
    const qty = Number(item.quantity);
    const price = Number(item.unit_price);
    if (!VALID_ITEM_TYPES.has(item.item_type) || !Number(item.item_id)) {
      const err = new Error("Invalid item_type or item_id");
      err.statusCode = 400;
      throw err;
    }
    if (!Number.isFinite(qty) || qty <= 0 || !Number.isFinite(price) || price < 0) {
      const err = new Error("Invalid quantity or unit_price in receipt items");
      err.statusCode = 400;
      throw err;
    }
  }

  const shippingShares = allocateShipping(itemsInput, shippingCost, allocationMethod);

  return sequelize.transaction(async (transaction) => {
    const warehouse = await Warehouse.findByPk(warehouseId, { transaction });
    if (!warehouse) {
      const err = new Error(`Warehouse #${warehouseId} not found`);
      err.statusCode = 404;
      throw err;
    }

    const receiptNumber =
      payload.receipt_number?.trim() ||
      `PR-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    let subtotalCost = 0;
    for (const item of itemsInput) {
      subtotalCost += Number(item.quantity) * Number(item.unit_price);
    }
    const totalCost = subtotalCost + Math.max(0, shippingCost);

    const receipt = await PurchaseReceipt.create(
      {
        receipt_number: receiptNumber,
        supplier_id: supplierId,
        warehouse_id: warehouseId,
        received_by_user_id: userId,
        received_at: payload.received_at ? new Date(payload.received_at) : new Date(),
        shipping_cost: Number(Math.max(0, shippingCost).toFixed(2)),
        shipping_allocation: allocationMethod,
        subtotal_cost: Number(subtotalCost.toFixed(2)),
        total_cost: Number(totalCost.toFixed(2)),
        status: "posted",
        notes: payload.notes ?? null,
      },
      { transaction }
    );

    const createdItems = [];
    const user = await User.findByPk(userId, { transaction });
    if (!user) {
      const err = new Error("Authenticated user not found");
      err.statusCode = 401;
      throw err;
    }

    for (let i = 0; i < itemsInput.length; i++) {
      const item = itemsInput[i];
      const itemType = item.item_type;
      const itemId = Number(item.item_id);
      const qty = Number(item.quantity);
      const unitPrice = Number(item.unit_price);
      const allocatedShipping = Number(shippingShares[i] ?? 0);
      const lineTotalCost = qty * unitPrice + allocatedShipping;
      const effectiveUnitCost = lineTotalCost / qty;
      const catalogItem = await getCatalogItem(itemType, itemId, transaction);

      const [stock] = await InventoryStock.findOrCreate({
        where: { warehouse_id: warehouseId, item_type: itemType, item_id: itemId },
        defaults: {
          warehouse_id: warehouseId,
          item_type: itemType,
          item_id: itemId,
          quantity: 0,
          reserved_quantity: 0,
          minimum_stock: 0,
          avg_cost: 0,
        },
        lock: transaction.LOCK.UPDATE,
        transaction,
      });

      const prevQty = Number(stock.quantity ?? 0);
      const prevAvgCost = Number(stock.avg_cost ?? 0);
      const newQty = prevQty + qty;
      const newAvgCost =
        newQty > 0 ? (prevQty * prevAvgCost + lineTotalCost) / newQty : effectiveUnitCost;

      await stock.update(
        {
          quantity: Number(newQty.toFixed(3)),
          avg_cost: Number(newAvgCost.toFixed(4)),
          updated_at: new Date(),
        },
        { transaction }
      );

      const receiptItem = await PurchaseReceiptItem.create(
        {
          purchase_receipt_id: receipt.id,
          item_type: itemType,
          item_id: itemId,
          quantity: qty,
          unit_price: unitPrice,
          allocated_shipping: allocatedShipping,
          line_total_cost: Number(lineTotalCost.toFixed(4)),
          effective_unit_cost: Number(effectiveUnitCost.toFixed(4)),
          prev_quantity: prevQty,
          prev_avg_cost: prevAvgCost,
          new_avg_cost: Number(newAvgCost.toFixed(4)),
        },
        { transaction }
      );

      await InventoryMovement.create(
        {
          warehouse_id: warehouseId,
          item_type: itemType,
          item_id: itemId,
          item_name: catalogItem.name,
          user_id: userId,
          user_name: user.full_name || user.username || String(user.id),
          movement_type: "in",
          quantity_change: qty,
          stock_before: prevQty,
          stock_after: newQty,
          quantity: qty,
          unit_cost: Number(effectiveUnitCost.toFixed(4)),
          notes: `PurchaseReceipt ${receiptNumber} (item #${receiptItem.id}, shipping=${allocatedShipping})`,
          created_at: new Date(),
        },
        { transaction }
      );

      await syncCatalogPurchasePrice(transaction, itemType, itemId, newAvgCost);
      createdItems.push(receiptItem);
    }

    return PurchaseReceipt.findByPk(receipt.id, {
      include: [
        { model: PurchaseReceiptItem, as: "Items" },
        { model: Warehouse, as: "Warehouse", attributes: ["id", "code", "name"] },
        { model: Supplier, as: "Supplier", attributes: ["id", "name", "company_name"] },
        { model: User, as: "ReceivedBy", attributes: ["id", "full_name", "username"] },
      ],
      transaction,
    });
  });
}

async function listPurchaseReceipts({ warehouseId, supplierId, limit = 50, offset = 0 }) {
  const where = {};
  if (warehouseId) where.warehouse_id = Number(warehouseId);
  if (supplierId) where.supplier_id = Number(supplierId);

  return PurchaseReceipt.findAndCountAll({
    where,
    include: [
      { model: Warehouse, as: "Warehouse", attributes: ["id", "code", "name"] },
      { model: Supplier, as: "Supplier", attributes: ["id", "name", "company_name"] },
      { model: User, as: "ReceivedBy", attributes: ["id", "full_name", "username"] },
    ],
    order: [["received_at", "DESC"]],
    limit: Math.min(Number(limit) || 50, 200),
    offset: Math.max(Number(offset) || 0, 0),
  });
}

async function getPurchaseReceiptById(id) {
  const receipt = await PurchaseReceipt.findByPk(id, {
    include: [
      { model: PurchaseReceiptItem, as: "Items" },
      { model: Warehouse, as: "Warehouse", attributes: ["id", "code", "name"] },
      { model: Supplier, as: "Supplier", attributes: ["id", "name", "company_name"] },
      { model: User, as: "ReceivedBy", attributes: ["id", "full_name", "username"] },
    ],
  });

  if (!receipt) {
    const err = new Error("Purchase receipt not found");
    err.statusCode = 404;
    throw err;
  }
  return receipt;
}

module.exports = {
  createPurchaseReceipt,
  listPurchaseReceipts,
  getPurchaseReceiptById,
};