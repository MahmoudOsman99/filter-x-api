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

















// const { VisitDetail, CandleType, SparePart, TechnicianCommission, CommissionSetting, Technician, TechnicalVisit, Client, Filter } = require('../models');
// const { sequelize } = require('../config/database');
// const AppError = require('../utils/appError');
// const catchAsync = require('../utils/catchAsync');

// exports.createCandleChangeLogAndSaveTechnicianCommission = catchAsync(async (
//   technical_visit_id,
//   details,
//   transaction

// ) => {
//   if (!details) {
//     throw new AppError("Please send visit details", 400);
//   }
//   if (!technical_visit_id ) {
//     throw new AppError("Please send technical visit id", 400);
//   }

//   const { client_id, filter_id, candle_type_id, spare_part_id, technician_id, item_type, last_changed_date, quantity } = details;


//   if (!client_id || !filter_id || !technician_id || !item_type) {
//     throw new AppError("Please enter all required data", 400);
//   }

//   if (item_type !== "candle" && item_type !== "spare_part") {
//     throw new AppError("Invalid item type", 400);
//   }

//   console.log('Starting createCandleChangeLogAndSaveTechnicianCommission with details:', details);
//   console.log('Using transaction:', !!transaction);
//   console.log('Transaction ID:', transaction?.id);
//   console.log('technical_visit_id:', technical_visit_id);
//   console.log('client_id:', client_id);
//   console.log('filter_id:', filter_id);
//   console.log('item_type:', item_type);
//   console.log('candle_type_id:', candle_type_id);
//   console.log('spare_part_id:', spare_part_id);
//   console.log('technician_id:', technician_id);
//   console.log('last_changed_date:', last_changed_date);
//   console.log('quantity:', quantity);

//   // Validate existence of candle_type_id or spare_part_id based on item_type

//   if (item_type === "candle" && !candle_type_id) {
//     throw new AppError("Please provide candle_type_id for candle item type", 400);
//   }
//  else if (item_type === "spare_part" && !spare_part_id) {
//     throw new AppError("Please provide spare_part_id for spare_part item type", 400);
//   }
//   // Start a transaction if not provided
//   // console.log('Transaction started:', !!transaction);
//   // console.log('Transaction ID:', transaction?.id);

//   // Fetch related entities
//   const [client, filter, candle, sparePart, technician, commissionSetting] = await Promise.all([
//     await Client.findByPk(client_id, { transaction }),
//     await Filter.findByPk(filter_id, { transaction }),
//     candle_type_id ? await CandleType.findByPk(candle_type_id, { transaction }) : null,
//     spare_part_id ? await SparePart.findByPk(spare_part_id, { transaction }) : null,
//     technician_id ? await Technician.findByPk(technician_id, { transaction }) : null,
//     await CommissionSetting.findOne({
//       where: {
//         setting_key: item_type === 'candle' ? 'candle_change' : 'spare_part_change'
//       },
//       transaction
//     }),
    
//   ]);

//   // console.log(client.name);
//   // console.log(filter.name);
//   // sparePart != null ? console.log(sparePart.name) : null;
//   // candle != null ? console.log(candle.name) : null;

//   // var candle = await CandleType.findByPk(candle_type_id);
//   // console.log('after get models');

//   // if (!technicalVisit) {
//   //   throw new AppError("Invalid technical visit ID", 400);
//   // }

//   // This is for check if the candle saved before or not
//   var savedCandleIdsForNonDuplicated = [];
//   // This is for check if the Spare Part saved before or not
//   var savedSparePartIdsForNonDuplicated = [];
//   if (item_type === "candle" && savedCandleIdsForNonDuplicated.includes(candle_type_id)) {
//     throw new AppError("This candle type has already been replaced in this visit", 400);
//   } else if (item_type === "candle") {
//     savedCandleIdsForNonDuplicated.push(candle_type_id);
//   }

//   if (item_type === "spare_part" && savedSparePartIdsForNonDuplicated.includes(spare_part_id)) {
//     throw new AppError("This spare part has already been replaced in this visit", 400);
//   } else if (item_type === "spare_part") {
//     savedSparePartIdsForNonDuplicated.push(spare_part_id);
//   }


//   // Decrement stock
//   if (item_type === "candle") {
//     console.log('inside if condition');
//     const result = await VisitDetail.update(
//       { is_replaced: true },
//       {
//         where: {
//           client_id,
//           filter_id,
//           is_replaced: false,
//           candle_type_id: candle_type_id,
//           // item_id: candle_type_id,
//         },
//         transaction: transaction,
//       }
//     );
//     console.log('after update last candle ');
//     console.log(result);
//     await candle.decrement('current_stock', { by: 1, transaction });
//     console.log('after decrement candle stock');
//   } else {
//     const result = await VisitDetail.update(
//       { is_replaced: true },
//       {
//         where: {
//           client_id,
//           filter_id,
//           is_replaced: false,
//           spare_part_id: spare_part_id,
//           // item_id: spare_part_id,
//         },
//         transaction: transaction,
//       }
//     );
//     console.log(result);
//     console.log('after update last spare part ');

//     await sparePart.decrement('current_stock', { by: 1, transaction });
//     console.log('after decrement spare part stock');
//   }

//   // Calculate replacement date (for candles)
//   const next_replace_date = item_type === 'candle'
//     ? new Date(new Date(last_changed_date).getTime() + candle.replacement_months * 30 * 24 * 60 * 60 * 1000)
//     : null;

//   var totalItemPrice = 0
//   if (quantity || isNaN(quantity) || quantity > 1) {
//     totalItemPrice = (item_type === 'candle' ? candle.selling_price : sparePart.selling_price) * quantity;
//   }
//   // Create visit detail
//   const visitDetail = await VisitDetail.create({
//     visit_id: technical_visit_id,
//     client_id,
//     filter_id,
//     item_type,
//     item_id: item_type === "spare_part" ? spare_part_id : candle_type_id,
//     candle_type_id: item_type === "candle" ? candle_type_id : null,
//     spare_part_id: item_type === "spare_part" ? spare_part_id : null,
//     // candle_type_id: item_type === 'candle' ? candle_type_id : null,
//     // spare_part_id: item_type === 'spare_part' ? spare_part_id : null,
//     technician_id,
//     is_replaced: false,
//     last_changed_date,
//     next_replace_date,
//     quantity: quantity || 1,
//     unit_price: item_type === 'candle' ? candle.selling_price : sparePart.selling_price,
//     // total_price: item_type === 'candle' ? candle.selling_price : sparePart.selling_price,
//     total_price: totalItemPrice,
//     item_name: item_type === 'candle' ? candle.name : sparePart.name,
//     notes: `Item replaced by technician ${technician ? technician.name : 'Unknown'} in date ${last_changed_date ? new Date(last_changed_date).toLocaleDateString() : new Date().toLocaleDateString()}`,
//   }, { transaction });

//   console.log('after create visit detail');

//   if (!visitDetail) {
//     throw new AppError("Failed to create visit detail", 500);
//   }
//   console.log('after check visit detail');
//   console.log(visitDetail.id);
//   console.log(visitDetail.item_name);
//   console.log(visitDetail.notes);

//   // Create commission record
//   await TechnicianCommission.create({
//     technician_id,
//     visit_details_id: visitDetail.id,
//     commission_type: item_type === 'candle' ? 'candle_change' : 'spare_part_change',
//     commission_amount: commissionSetting ? commissionSetting.setting_value : 15,
//     commission_date: last_changed_date || new Date(),
//     description: `Commission for ${item_type} ${item_type === "spare_part" ? sparePart.name : candle.name} replacement ${technician.name || "Unknown technician"}}`,
//     is_paid: false,
//   }, { transaction });
//   console.log('after create technician commission');

//   return visitDetail;
// });