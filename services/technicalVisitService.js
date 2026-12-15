const {
  VisitDetail,
  CandleType,
  SparePart,
  CommissionSetting,
  TechnicianCommission,
  Technician,
  User,
} = require('../models');
const AppError = require('../utils/appError');
const inventoryService = require('./inventory.service');

exports.createVisitDetailAndCommission = async (
  technical_visit_id,
  detail,
  transaction,
  user_id = null
) => {
  console.log(user_id);
  
  // Validation if the user not found
  let user = null;
  // Validation if the user not found
  if (user_id) {
    user = await User.findByPk(user_id, { transaction });
  }
  if (!user) throw new AppError("Invalid user ID, user not found", 400);

  // Validate input
  if (!detail) {
    throw new AppError("Please send visit detail", 400);
  }
  

  const { client_id, filter_id, technician_id, item_type, candle_type_id, spare_part_id, last_changed_date } = detail;
  const quantity =
    detail.quantity === undefined || detail.quantity === null
      ? 1
      : Number(detail.quantity);
  const changedAt = last_changed_date ? new Date(last_changed_date) : new Date();

  if (!client_id || !filter_id || !technician_id || !item_type)
    throw new AppError("Missing required visit detail data", 400);
  if (item_type !== "candle" && item_type !== "spare_part")
    throw new AppError("Invalid item type", 400);
  if (!Number.isSafeInteger(quantity) || quantity <= 0)
    throw new AppError("Quantity must be a positive integer", 400);
  if (Number.isNaN(changedAt.getTime()))
    throw new AppError("Invalid last changed date", 400);
  if (item_type === "candle" && !candle_type_id)
    throw new AppError("Please provide candle_type_id for candle item type", 400);
  if (item_type === "spare_part" && !spare_part_id)
    throw new AppError("Please provide spare_part_id for spare_part item type", 400);

  const technician = await Technician.findByPk(technician_id, {
    transaction,
    lock: transaction.LOCK.UPDATE,
  });
  if (!technician) throw new AppError("Technician not found", 404);

  console.log('Starting createVisitDetailAndCommission with detail.',);


  // --- Validate existence of candle_type_id or spare_part_id based on item_type ---

  // // --- Mark previous items as replaced ---
  // if (item_type === "candle") {
    
  // } else if (item_type === "spare_part") {
   
  // }

  // --- Decrement stock ---
  let candle = null, sparePart = null;
  let stockBefore;
  if (item_type === "candle") {
    // --- Mark previous items as replaced ---
    await VisitDetail.update(
      { is_replaced: true },
      {
        where: { client_id, filter_id, is_replaced: false, candle_type_id },
        transaction,
      }
    );
    candle = await CandleType.findByPk(candle_type_id, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!candle) throw new AppError("CandleType not found", 404);
    stockBefore = Number(candle.current_stock);
    if (stockBefore < quantity) throw new AppError("Insufficient candle stock", 400);
    await candle.decrement('current_stock', { by: quantity, transaction });
  } else {
    // --- Mark previous items as replaced ---
     await VisitDetail.update(
      { is_replaced: true },
      {
        where: { client_id, filter_id, is_replaced: false, spare_part_id },
        transaction,
      }
    );
    sparePart = await SparePart.findByPk(spare_part_id, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!sparePart) throw new AppError("SparePart not found", 404);
    stockBefore = Number(sparePart.current_stock);
    if (stockBefore < quantity) throw new AppError("Insufficient spare-part stock", 400);
    await sparePart.decrement('current_stock', { by: quantity, transaction });
  }

  // --- Calculate replacement date ---
  let next_replace_date = null;
  if (item_type === 'candle' && candle) {
    next_replace_date = new Date(changedAt.getTime() + (candle.replacement_months || 0) * 30 * 24 * 60 * 60 * 1000);
  }

  // --- Create VisitDetail ---
  const visitDetail = await VisitDetail.create({
    item_type,
    visit_id: technical_visit_id,
    filter_id,
    client_id,
    candle_type_id: item_type === "candle" ? candle_type_id : null,
    spare_part_id: item_type === "spare_part" ? spare_part_id : null,
    item_id: item_type === "spare_part" ? spare_part_id : candle_type_id,
    technician_id,
    is_replaced: false,
    last_changed_date: changedAt,
    next_replace_date,
    quantity,
    unit_price: detail.unit_price || (item_type === 'candle' ? candle.selling_price : sparePart.selling_price),
    total_price: item_type === 'candle' ? (candle.selling_price * (quantity || 1)) : (sparePart.selling_price * (quantity || 1)),
    item_name: item_type === 'candle' ? candle.name : sparePart.name,
    notes: detail.notes || `Item replaced by technician in date ${(last_changed_date ? new Date(last_changed_date).toLocaleDateString() : new Date().toLocaleDateString())}`,
    description: detail.description,
  }, { transaction });

  const inventoryItem = item_type === "candle" ? candle : sparePart;
  await inventoryService.recordMovement({
    itemType: item_type,
    itemId: inventoryItem.id,
    itemName: inventoryItem.name,
    user,
    movementType: "stock_out",
    quantityChange: -quantity,
    stockBefore,
    stockAfter: stockBefore - quantity,
    technicalVisitId: technical_visit_id,
    visitDetailId: visitDetail.id,
    notes: `Used during technical visit ${technical_visit_id}`,
    transaction,
  });

  // --- Create commission record ---
  const commissionSetting = await CommissionSetting.findOne({
    where: {
      setting_key: item_type === 'candle' ? 'candle_change' : 'spare_part_change'
    },
    transaction
  });

  const commissionAmountPerItem = Number(commissionSetting ? commissionSetting.setting_value : 15);
  if (!Number.isFinite(commissionAmountPerItem) || commissionAmountPerItem < 0) {
    throw new AppError("Invalid commission setting", 400);
  }
  const commissionAmount = Number((commissionAmountPerItem * quantity).toFixed(2));
  await TechnicianCommission.create({
    technician_id,
    visit_details_id: visitDetail.id,
    commission_type: item_type === 'candle' ? 'candle_change' : 'spare_part_change',
    commission_amount: commissionAmount,
    commission_date: last_changed_date || new Date(),
    description: `Commission for ${item_type === "spare_part" ? sparePart.name : candle.name} ${item_type === "spare_part" ? "spare part" : "candle"} replacement for technician ${technician_id}`,
    is_paid: false,
    payment_date: null,
    paid_amount: 0,
    paid_by: null,
    created_by: user_id,
  }, { transaction });
  await technician.update(
    { total_commission: Number(technician.total_commission || 0) + commissionAmount },
    { transaction }
  );
  console.log('after create technician commission');

  // --- Return the created visit detail ---
  return visitDetail;

  // make invoice for the visit detail
  await Invoice.create({ visit_details_id: visitDetail.id,  }, { transaction });

};
