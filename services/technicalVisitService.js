const {
  VisitDetail,
  CandleType,
  SparePart,
  CommissionSetting,
  TechnicianCommission,
  User,
} = require('../models');
const AppError = require('../utils/appError');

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
    user = await User.findByPk(user_id);
  }
  if (!user) throw new AppError("Invalid user ID, user not found", 400);

  // Validate input
  if (!detail) {
    throw new AppError("Please send visit detail", 400);
  }
  

  const { client_id, filter_id, technician_id, item_type, candle_type_id, spare_part_id, last_changed_date, quantity } = detail;

  if (!client_id || !filter_id || !technician_id || !item_type)
    throw new AppError("Missing required visit detail data", 400);
  if (item_type !== "candle" && item_type !== "spare_part")
    throw new AppError("Invalid item type", 400);
  if (item_type === "candle" && !candle_type_id)
    throw new AppError("Please provide candle_type_id for candle item type", 400);
  if (item_type === "spare_part" && !spare_part_id)
    throw new AppError("Please provide spare_part_id for spare_part item type", 400);

  console.log('Starting createVisitDetailAndCommission with detail.',);


  // --- Validate existence of candle_type_id or spare_part_id based on item_type ---

  // // --- Mark previous items as replaced ---
  // if (item_type === "candle") {
    
  // } else if (item_type === "spare_part") {
   
  // }

  // --- Decrement stock ---
  let candle = null, sparePart = null;
  if (item_type === "candle") {
    // --- Mark previous items as replaced ---
    await VisitDetail.update(
      { is_replaced: true },
      {
        where: { client_id, filter_id, is_replaced: false, candle_type_id },
        transaction,
      }
    );
    candle = await CandleType.findByPk(candle_type_id, { transaction });
    if (!candle) throw new AppError("CandleType not found", 404);
    await candle.decrement('current_stock', { by: quantity || 1, transaction });
  } else {
    // --- Mark previous items as replaced ---
     await VisitDetail.update(
      { is_replaced: true },
      {
        where: { client_id, filter_id, is_replaced: false, spare_part_id },
        transaction,
      }
    );
    sparePart = await SparePart.findByPk(spare_part_id, { transaction });
    if (!sparePart) throw new AppError("SparePart not found", 404);
    await sparePart.decrement('current_stock', { by: quantity || 1, transaction });
  }

  // --- Calculate replacement date ---
  let next_replace_date = null;
  if (item_type === 'candle' && candle) {
    next_replace_date = new Date(new Date(last_changed_date).getTime() + (candle.replacement_months || 0) * 30 * 24 * 60 * 60 * 1000);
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
    last_changed_date: last_changed_date || new Date(),
    next_replace_date,
    quantity: quantity || 1,
    unit_price: detail.unit_price || (item_type === 'candle' ? candle.selling_price : sparePart.selling_price),
    total_price: item_type === 'candle' ? (candle.selling_price * (quantity || 1)) : (sparePart.selling_price * (quantity || 1)),
    item_name: item_type === 'candle' ? candle.name : sparePart.name,
    notes: detail.notes || `Item replaced by technician in date ${(last_changed_date ? new Date(last_changed_date).toLocaleDateString() : new Date().toLocaleDateString())}`,
    description: detail.description,
  }, { transaction });

  // --- Create commission record ---
  const commissionSetting = await CommissionSetting.findOne({
    where: {
      setting_key: item_type === 'candle' ? 'candle_change' : 'spare_part_change'
    },
    transaction
  });

  await TechnicianCommission.create({
    technician_id,
    visit_details_id: visitDetail.id,
    commission_type: item_type === 'candle' ? 'candle_change' : 'spare_part_change',
    commission_amount: commissionSetting ? commissionSetting.setting_value : 15,
    commission_date: last_changed_date || new Date(),
    description: `Commission for ${item_type === "spare_part" ? sparePart.name : candle.name} ${item_type === "spare_part" ? "spare part" : "candle"} replacement for technician ${technician_id}`,
    is_paid: false,
    payment_date: null,
    paid_amount: 0,
    paid_by: null,
    created_by: user_id,
  }, { transaction });
  console.log('after create technician commission');

  return visitDetail;
};
