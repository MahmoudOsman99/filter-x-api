const {
  TechnicalVisit,
  Client,
  Filter,
  Technician,
  User,
  VisitDetail,
  CandleType,
  SparePart,
  Installment,
  sequelize,
} = require("../models");
const factory = require("./handlerFactory");
const catchAsync = require("../utils/catchAsync");
const AppError = require("../utils/appError");
const technicalVisitService = require("../services/technicalVisitService");
const costCalculationService = require("../services/costCalculationService");

exports.getAllTechnicalVisits = factory.getAll(TechnicalVisit, [
  { model: Client, attributes: ['name', 'cardNumber', 'phone', 'phone2', 'address'] },
  { model: Filter, attributes: { exclude: ['purchase_price'] } },
  { model: Technician, attributes: ['id', 'name'] },
  { model: VisitDetail, include: [{ model: CandleType }, { model: SparePart }] },
  { model: User, as: 'ResponsibleEmployee', attributes: ['id', 'full_name'] },
  { model: User, as: 'CreatedBy', attributes: ['id', 'full_name'] }
]);

exports.getOneTechnicalVisitById = factory.getOne(TechnicalVisit, [
  { model: Client, attributes: ['name', 'cardNumber', 'phone', 'phone2', 'address'] },
  { model: Filter, attributes: { exclude: ['purchase_price'] } },
  { model: Technician, attributes: ['id', 'name'] },
  { model: VisitDetail },
  { model: User, as: 'ResponsibleEmployee', attributes: ['id', 'full_name'] },
  { model: User, as: 'CreatedBy', attributes: ['id', 'full_name'] }
]);

exports.createTechnicalVisit = catchAsync(async (req, res, next) => {
  const transaction = await sequelize.transaction();
  try {
    const {
      client_id, filter_id, technician_id, visit_date,
      visit_type, status, tds, ph, discount_amount,
      labor_cost, paid_amount, notes, responsible_employee_id
    } = req.body;

    // --- Validation ---
    if (!client_id || !filter_id || !technician_id || !visit_date || !visit_type || !responsible_employee_id) {
      throw new AppError("Missing required fields", 400);
    }
    if (!["installation", "inspection", "maintenance", "repair"].includes(visit_type)) {
      throw new AppError("Invalid visit type", 400);
    }
    if (status && !["scheduled", "completed", "in_progress", "canceled"].includes(status)) {
      throw new AppError("Invalid status value", 400);
    }
    if (isNaN(Date.parse(visit_date))) {
      throw new AppError("Invalid date format", 400);
    }

    const [filter, client, technician, responsibleEmployee] = await Promise.all([
      Filter.findByPk(filter_id),
      Client.findByPk(client_id),
      Technician.findByPk(technician_id),
      User.findByPk(responsible_employee_id)
    ]);
    // console.log({ client });
    if (!filter) throw new AppError("No filter found with that ID", 404);
    if (!client) throw new AppError("No client found with that ID", 404);
    if (!technician) throw new AppError("No technician found with that ID", 404);
    if (!responsibleEmployee) throw new AppError("No Employee found with that ID", 404);

    if (tds && (isNaN(tds) || tds < 0)) throw new AppError("Invalid TDS value", 400);
    if (ph && (isNaN(ph) || ph < 0 || ph > 14)) throw new AppError("Invalid pH value", 400);
    if (discount_amount && (isNaN(discount_amount) || discount_amount < 0)) throw new AppError("Invalid discount amount", 400);
    if (labor_cost && (isNaN(labor_cost) || labor_cost < 0)) throw new AppError("Invalid labor cost", 400);
    if (paid_amount && (isNaN(paid_amount) || paid_amount < 0)) throw new AppError("Invalid amount paid", 400);
    // this condition must not be when the status is scheduled or in_progress, beacause the filter may need more candles or spare parts to be changed, so this must be handled in the updateTechnicalVisit method
    if (status !== "scheduled" && status !== "in_progress" && (visit_type === "maintenance" || visit_type === "repair") && (!req.body.visitDetails || req.body.visitDetails.length === 0)) {
      throw new AppError("Visit details must be provided for maintenance or repair visits", 400);
    }
      
      // if ((visit_type === "maintenance" || visit_type === "repair") && (!req.body.visitDetails || req.body.visitDetails.length === 0)) {
      //   throw new AppError("Visit details must be provided for maintenance or repair visits", 400);
      // }
    // --- Cost Calculation ---
    let totalVisitCostForChangedItems = 0;
    if (req.body.visitDetails) {
      totalVisitCostForChangedItems = costCalculationService.calculateTotalVisitCostForChangedItems(req.body.visitDetails);
    }
    // todo , revise
    const allTotalCost = (totalVisitCostForChangedItems || 0) + (labor_cost || 0) + (other_cost || 0);
    let paidAmount = paid_amount || 0;
    let remainingAmount = allTotalCost - (discount_amount || 0) - paidAmount;

    console.log({ totalVisitCostForChangedItems, labor_cost, allTotalCost, discount_amount, paidAmount, remainingAmount });

    // Validate discount and paid amounts

    if (discount_amount && discount_amount > allTotalCost)
      throw new AppError("Discount amount cannot be greater than total cost", 400);
    if (paid_amount && paid_amount > (allTotalCost - (discount_amount || 0)))
      throw new AppError("Paid amount cannot be greater than remaining amount after discount", 400);

    // --- Create TechnicalVisit ---
    const newVisit = await TechnicalVisit.create({
      client_id,
      filter_id,
      technician_id,
      visit_date,
      visit_type,
      labor_cost,
      total_cost_for_changed_items: totalVisitCostForChangedItems,
      total_cost: allTotalCost,
      discount_amount,
      remaining_after_discount: allTotalCost - (discount_amount || 0),
      paid_amount: paidAmount,
      remaining_amount: remainingAmount,
      notes,
      status: status || "scheduled",
      tds: tds || null,
      ph: ph || null,
      created_by: req.user ? req.user.id : null,
      responsible_employee_id
    }, { transaction });

    // --- Create VisitDetails ---
    for (const detail of req.body.visitDetails || []) {
      if (!["candle", "spare_part"].includes(detail.item_type)) continue;
      if (detail.item_type === "candle" && !detail.candle_type_id) continue;
      if (detail.item_type === "spare_part" && !detail.spare_part_id) continue;
      console.log("Creating visit detail...", detail);
      const visitDetail = await technicalVisitService.createVisitDetailAndCommission(
        newVisit.id,
        { client_id, filter_id, technician_id, ...detail },
        transaction,
        req.user ? req.user.id : null,
      );
      console.log("Created visit detail:", visitDetail.id);

    }

    // --- Create installment if remaining amount > 0  ---
    console.log(client.name, 'remainingAmount:', remainingAmount);
    console.log('test to see if req.user is defined:', req.user.id);
    
    if (remainingAmount > 0) {
      await Installment.create({
        technical_visit_id: newVisit.id,
        client_id: client.id,
        filter_id: filter.id,
        total_amount: remainingAmount,
        financed_amount: remainingAmount,
        down_payment: 0,
        monthly_payment: remainingAmount,
        installment_months: 1,
        interest_rate: 0,
        total_interest: 0,
        remaining_amount: remainingAmount,
        paid_amount: 0,
        start_date: visit_date ? new Date(visit_date) : new Date(),
        // end date one month from start date
        end_date: visit_date ? new Date(new Date(visit_date).setMonth(new Date(visit_date).getMonth() + 1)) : new Date(new Date().setMonth(new Date().getMonth() + 1)),
        status: "active",
        is_insured: false,
        technical_visit_id: newVisit.id,
        notes: `Auto-generated installment for technical visit ID ${newVisit.id} for remaining amount for client ${client.name} on ${new Date().toLocaleDateString()} for maintenance visit. 
        replacement items cost: ${totalVisitCostForChangedItems}, labor cost: ${labor_cost}, total cost: ${allTotalCost}, discount: ${discount_amount}, paid amount: ${paidAmount}.
        Visit notes: ${notes || 'N/A'}
        Technician: ${technician.name}
        remaining amount: ${remainingAmount}
        `,
        created_by: req.user ? req.user.id : 1,
        installment_type: "maintenance_remaining",
        // due_date: new Date(new Date().setMonth(new Date().getMonth() + 1)),
        status: "active",
      }, { transaction });
    }

    // --- Commit Transaction ---
    await transaction.commit();

    res.status(201).json({
      status: "success",
      data: newVisit
    });
  } catch (error) {
    await transaction.rollback();
    next(error instanceof AppError ? error : new AppError(`An error occurred: ${error.message}`, 500));
  }
});

// Refactored updateTechnicalVisit to handle visitDetails updates and cost recalculations, and stock adjustments, commissions, etc. and all in a transaction, with validation from validation.js, and check if the status is being changed to completed, if so, create an installment for any remaining amount if > 0, and add the changed items to the visit details, and update the technician commission if any changed items were added
exports.updateTechnicalVisit = catchAsync(async (req, res, next) => {
  const visitId = req.params.id;
  const transaction = await sequelize.transaction();
  try {
    const existingVisit = await TechnicalVisit.findByPk(visitId, { transaction });
    if (!existingVisit) {
      throw new AppError("No technical visit found with that ID", 404);
    }
    const {
      client_id, filter_id, technician_id, visit_date,
      visit_type, status, tds, ph, discount_amount,
      labor_cost, paid_amount, notes, responsible_employee_id
    } = req.body;

    // --- Validation ---
    if (client_id && isNaN(parseInt(client_id))) throw new AppError("Invalid client_id", 400);
    if (filter_id && isNaN(parseInt(filter_id))) throw new AppError("Invalid filter_id", 400);
    if (technician_id && isNaN(parseInt(technician_id))) throw new AppError("Invalid technician_id", 400);
    if (visit_date && isNaN(Date.parse(visit_date))) throw new AppError("Invalid visit_date", 400);
    if (visit_type && typeof visit_type !== "string") throw new AppError("Invalid visit_type", 400);
    if (status && typeof status !== "string") throw new AppError("Invalid technical visit status", 400);
    if (tds && isNaN(parseFloat(tds))) throw new AppError("Invalid tds", 400);
    if (ph && isNaN(parseFloat(ph))) throw new AppError("Invalid ph", 400);
    if (discount_amount && isNaN(parseFloat(discount_amount))) throw new AppError("Invalid discount_amount", 400);
    if (labor_cost && isNaN(parseFloat(labor_cost))) throw new AppError("Invalid labor_cost", 400);
    if (paid_amount && isNaN(parseFloat(paid_amount))) throw new AppError("Invalid paid_amount", 400);
    if (notes && typeof notes !== "string") throw new AppError("Invalid notes", 400);
    if (responsible_employee_id && isNaN(parseInt(responsible_employee_id))) throw new AppError("Invalid responsible_employee_id", 400);
    if (visit_type && !["installation", "inspection", "maintenance", "repair"].includes(visit_type)) {
      throw new AppError("Invalid visit_type", 400);
    }
    if (status && !["scheduled", "completed", "in_progress", "canceled"].includes(status)) {
      throw new AppError("Invalid technical visit status", 400);
    }
    // if the status is being changed to completed, ensure that paid_amount is enough to cover the total cost after discount
    if (status === "completed") {
      const totalCost = labor_cost - discount_amount;
      if (paid_amount < totalCost) {
        throw new AppError("Paid amount is not enough to cover the total cost", 400);
      }
    }
    // status 

  
    // If visitDetails are provided, handle their addition, update, or removal
    if (req.body.visitDetails && Array.isArray(req.body.visitDetails)) {
      for (const detail of req.body.visitDetails) {
        if (!["candle", "spare_part"].includes(detail.item_type)) continue;
        if (detail.item_type === "candle" && !detail.candle_type_id) continue;
        if (detail.item_type === "spare_part" && !detail.spare_part_id) continue;
        if (detail.id) {
          // Existing detail - update it
          const existingDetail = await VisitDetail.findOne({ where: { id: detail.id, technical_visit_id: visitId }, transaction });
          if (existingDetail) {
            Object.assign(existingDetail, detail);
            await existingDetail.save({ transaction });
          }

        } else {
          // New detail - create it
          const visitDetail = await technicalVisitService.createVisitDetailAndCommission(
            visitId,
            {
              client_id: client_id || existingVisit.client_id,
              filter_id: filter_id || existingVisit.filter_id,
              technician_id: technician_id || existingVisit.technician_id,
              ...detail,
            },
            transaction,
            req.user ? req.user.id : null
          );
          console.log("Created visit detail:", visitDetail.id);
        }
        // Validate and process each visit detail
      }
    }

      // --- Update ---
    Object.assign(existingVisit, {
      client_id, filter_id, technician_id, visit_date,
      visit_type, status, tds, ph, discount_amount,
      labor_cost, paid_amount, notes, responsible_employee_id
    });
    

    
    await existingVisit.save({ transaction });

    // --- Commit Transaction ---
    await transaction.commit();

    res.status(200).json({
      status: "success",
      data: existingVisit
    });
  } catch (error) {
    await transaction.rollback();
    next(error instanceof AppError ? error : new AppError(`An error occurred: ${error.message}`, 500));
  }
});


// exports.updateTechnicalVisit = factory.updateOne(TechnicalVisit);
exports.deleteTechnicalVisit = factory.deleteOne(TechnicalVisit);









// end of refactored code

// const {
//   TechnicalVisit,
//   Client,
//   Filter,
//   Technician,
//   User,
//   VisitDetail,
//   sequelize,
//   CandleType,
//   SparePart,
//   CommissionSetting,
//   TechnicianCommission,
// } = require("../models");
// const factory = require("./handlerFactory");
// // const technicalServices = require("../services/technicalVisitDetails.service");
// const catchAsync = require("../utils/catchAsync");
// const AppError = require("../utils/appError");
// const technicalVisitService = require("../services/technicalVisitService");
// const calculateTotalVisitCostForChangedItems = require("../services/calculateTotalVisitCostForChangedItems.service");


// exports.getAllTechnicalVisits = factory.getAll(TechnicalVisit, [
//   {
//     model: Client,
//     attributes: ['name', 'cardNumber', 'phone', 'phone2', 'address']
//   },
//   {
//     model: Filter,
//     attributes: { exclude: ['purchase_price'] }
//   },
//   {
//     model: Technician,
//     attributes: ['id', 'name']
//   },
//   {
//     model: VisitDetail,
//     include: [
//       { model: CandleType },
//       { model: SparePart }
//     ]
//   },
//   {
//     model: User,
//     as: 'ResponsibleEmployee',
//     attributes: ['id', 'full_name']
//   },
//   {
//     model: User,
//     as: 'CreatedBy',
//     attributes: ['id', 'full_name']
//   }
// ]);

// // exports.getAllTechnicalVisits = factory.getAll(TechnicalVisit, [
// //   { model: Client, attributes: ['name', 'cardNumber', 'phone', "phone2", 'address',] },
// //   { model: Filter, attributes: { exclude: ["purchase_price"] } },
// //   { model: Technician, attributes: ["id", "name",] },
// //   { model: VisitDetail, includes: [
// //     { model: CandleType,  },
// //     { model: SparePart,  },
// //   ] },
// //   {
// //     model: User,
// //     as: "ResponsibleEmployee",
// //     attributes: ["id", "full_name",],
// //   },
// //   // { model: User, as: "ResponsibleEmployee", attributes:{ exclude: ["password_hash"] }},
// //   { model: User, as: "CreatedBy", attributes: ["id", "full_name",] },
// // ]);


// // 
// exports.getTechnicalVisit = factory.getOne(TechnicalVisit, [
//   { model: Client, attributes: ['name', 'cardNumber', 'phone', "phone2", 'address',] },
//   { model: Filter, attributes: { exclude: ["purchase_price"] } },
//   { model: Technician, attributes: ["id", "name", ,] },
//   { model: VisitDetail },
//   {
//     model: User,
//     as: "ResponsibleEmployee",
//     attributes: ["id", "full_name",],
//   },
//   { model: User, as: "CreatedBy", attributes: ["id", "full_name",] },
// ]);


// // exports.createTechnicalVisit = factory.createOne(TechnicalVisit);
// exports.createTechnicalVisit = catchAsync(async (req, res, next) => {
//     const transaction = await sequelize.transaction();

//   try {

//     const { client_id, filter_id, technician_id, visit_date, visit_type, status, tds, ph, discount_amount, labor_cost, paid_amount, notes, responsible_employee_id } = req.body;

//     // Basic validation
//     if (!client_id || !filter_id || !technician_id || !visit_date || !visit_type || !responsible_employee_id) {
//       return next(new AppError("Missing important required fields", 400));
//     }

//     if (!["installation", "inspection", "maintenance", "repair"].includes(visit_type)) {
//       return next(new AppError("Invalid visit type", 400));
//     }
//     if (status && !["scheduled", "completed", "in_progress", "canceled"].includes(status)) {
//       return next(new AppError("Invalid status value", 400));
//     }

//     if (isNaN(Date.parse(visit_date))) {
//       return next(new AppError("Invalid date format", 400));
//     }

//     // Additional validations can be added here (e.g., check if client, filter, technician exist) 
//     const filter = await Filter.findByPk(filter_id);
//     if (!filter) {
//       return next(new AppError("No filter found with that ID", 404));
//     }
//     const client = await Client.findByPk(client_id);
//     if (!client) {
//       return next(new AppError("No client found with that ID", 404));
//     }
//     const technician = await Technician.findByPk(technician_id);
//     if (!technician) {
//       return next(new AppError("No technician found with that ID", 404));
//     }
//     const responsibleEmployee = await User.findByPk(responsible_employee_id);
//     if (!responsibleEmployee) {
//       return next(new AppError("No Employee found with that ID", 404));
//     }

//     if (tds && (isNaN(tds) || tds < 0)) {
//       return next(new AppError("Invalid TDS value", 400));
//     }
//     if (ph && (isNaN(ph) || ph < 0 || ph > 14)) {
//       return next(new AppError("Invalid pH value", 400));
//     }

//     if (discount_amount && (isNaN(discount_amount) || discount_amount < 0)) {
//       return next(new AppError("Invalid discount amount", 400));
//     }
//     if (labor_cost && (isNaN(labor_cost) || labor_cost < 0)) {
//       return next(new AppError("Invalid labor cost", 400));
//     }

//     if (paid_amount && (isNaN(paid_amount) || paid_amount < 0)) {
//       return next(new AppError("Invalid amount paid", 400));
//     }
//     if ((visit_type === "maintenance" || visit_type === "repair") && (!req.body.visitDetails || req.body.visitDetails.length === 0)) {
//       // var listOfChangedItems = [];
//       return next(new AppError("Visit details must be provided for maintenance or repair visits", 400));
//     }

//     // If the user is logged in, set the created_by field to the user's ID
//     if (req.user) {
//       req.body.created_by = req.user.id;
//     }


//     // get all changed items from req.body.visitDetails




//     var allTotalCost = 0;
//     var totalVisitCostForChangedItems = 0;
//     var totalAfterDiscount = 0;
//     var remainingAfterDiscount = 0;
//     var paidAmount = req.body.paid_amount || 0;
//     var remainingAmount = 0;

//     totalVisitCostForChangedItems = calculateTotalVisitCostForChangedItems.calculateTotalVisitCostForChangedItems(req.body.visitDetails);

//     // calculate all total cost
//     allTotalCost = (totalVisitCostForChangedItems || 0) + (labor_cost || 0);

//     // if there is no discount and no paid amount, return the calculated costs directly
//     if ((!discount_amount || isNaN(discount_amount) || discount_amount <= 0) && (!paid_amount || isNaN(paid_amount) || paid_amount <= 0)) {
//       remainingAmount = allTotalCost;
//     } else if ((!discount_amount || isNaN(discount_amount) || discount_amount <= 0) && (paid_amount && !isNaN(paid_amount) && paid_amount > 0)) {
//       if (paid_amount > allTotalCost) {
//         return next(new AppError("Paid amount cannot be greater than total cost", 400));
//       }
//       remainingAmount = allTotalCost - paid_amount;
//     } else if ((discount_amount && !isNaN(discount_amount) && discount_amount > 0) && (!paid_amount || isNaN(paid_amount) || paid_amount <= 0)) {
//       if (discount_amount > allTotalCost) {
//         return next(new AppError("Discount amount cannot be greater than total cost", 400));
//       }
//       remainingAfterDiscount = allTotalCost - discount_amount;
//       remainingAmount = remainingAfterDiscount;
//     } else if ((discount_amount && !isNaN(discount_amount) && discount_amount > 0) && (paid_amount && !isNaN(paid_amount) && paid_amount > 0)) {
//       if (discount_amount > allTotalCost) {
//         return next(new AppError("Discount amount cannot be greater than total cost", 400));
//       }
//       totalAfterDiscount = allTotalCost - discount_amount;
//       if (paid_amount > totalAfterDiscount) {
//         return next(new AppError("Paid amount cannot be greater than remaining amount after discount", 400));
//       }
//       remainingAfterDiscount = totalAfterDiscount;
//       remainingAmount = remainingAfterDiscount - paid_amount;
//     }

//     // Create the technical visit
//     const newVisit = await TechnicalVisit.create({
//       client_id,
//       filter_id,
//       technician_id,
//       visit_date,
//       visit_type,
//       total_cost: allTotalCost,
//       labor_cost,
//       discount_amount,
//       remaining_after_discount: remainingAfterDiscount,
//       paid_amount: paidAmount,
//       remaining_amount: remainingAmount,
//       notes: notes,
//       status: status || "scheduled",
//       tds: tds || null,
//       ph: ph || null,
//       created_by: req.user.id,
//       responsible_employee_id: responsible_employee_id,
//     },
//       { transaction: transaction }
//     );

//     console.log('Transaction exists:', !!transaction);
//     console.log('Transaction ID:', transaction?.id);

//     // If there are visit details, create them and associate with the visit
//     // if (req.body.visitDetails) {

//     var candle = null;
//     var sparePart = null;
//     var commissionSetting = null;
//     var { item_type, candle_type_id, spare_part_id, last_changed_date, quantity } = {};

//     for (const detail of req.body.visitDetails) {
//       if (detail.item_type !== "candle" && detail.item_type !== "spare_part") continue; // skip invalid item_type
//       if (detail.item_type === "candle" && !detail.candle_type_id) continue; // skip if candle_type_id is missing
//       if (detail.item_type === "spare_part" && !detail.spare_part_id) continue; // skip if spare_part_id is missing

//       ({ item_type, candle_type_id, spare_part_id, last_changed_date, quantity } = detail);
//       // console.log(item_type);
//       console.log("Creating visit details...", detail);
//      candle = item_type === "candle" ? await CandleType.findByPk(candle_type_id) : null;
//      sparePart = item_type === "spare_part" ? await SparePart.findByPk(spare_part_id) : null;
//       if (item_type === "candle" && !candle) {
//         console.log(`Candle type with ID ${candle_type_id} not found, skipping this detail.`);
//         continue; // skip if candle not found
//       }
//       if (item_type === "spare_part" && !sparePart) {
//         console.log(`Spare part with ID ${spare_part_id} not found, skipping this detail.`);
//         continue; // skip if spare part not found
//       }

//        commissionSetting = await CommissionSetting.findOne({
//         where: {
//           setting_key: item_type === 'candle' ? 'candle_change' : 'spare_part_change'
//         },
//         transaction
//       });

//       if (item_type === "candle" && candle.current_stock <= 0) {
//         console.log(`Candle type ${candle.name} is out of stock, skipping this detail.`);
//         // continue; // skip if candle out of stock
//       }
//       if (item_type === "spare_part" && sparePart.current_stock <= 0) {
//         console.log(`Spare part ${sparePart.name} is out of stock, skipping this detail.`);
//         // continue; // skip if spare part out of stock
//       }

//       console.log('Before creating visit detail');


//       // await Promise.all(req.body.visitDetails.map(async detail => {
//         // Mark previous items as replaced
//         if (item_type === "candle") {
//           console.log('inside if condition');
//           const result = await VisitDetail.update(
//             { is_replaced: true },
//             {
//               where: {
//                 client_id,
//                 filter_id,
//                 is_replaced: false,
//                 candle_type_id: candle_type_id,
//                 // item_id: candle_type_id,
//               },
//               transaction: transaction,
//             }
//           );
//           await candle.decrement('current_stock', { by: 1, transaction });
//           console.log('after update last candle ');
//           console.log(result);


//         } else if (item_type === "spare_part") {
//           const result = await VisitDetail.update(
//             { is_replaced: true },
//             {
//               where: {
//                 client_id,
//                 filter_id,
//                 is_replaced: false,
//                 spare_part_id: spare_part_id,
//                 // item_id: spare_part_id,
//               },
//               transaction: transaction,
//             }
//           );
//           // await sparePart.decrement('current_stock', { by: 1, transaction });
//           console.log(result);
//           console.log('after update last spare part ');

//         }
//          // Calculate replacement date (for candles)
//        const next_replace_date = item_type === 'candle'
//           ? new Date(new Date(last_changed_date).getTime() + candle.replacement_months * 30 * 24 * 60 * 60 * 1000)
//            : null;


//         var visitDetail = await VisitDetail.create({
//           visit_id: newVisit.id,
//           client_id,
//           filter_id,
//           item_type: detail.item_type,
//           item_id: detail.item_type === "spare_part" ? detail.spare_part_id : detail.candle_type_id,
//           candle_type_id: detail.item_type === "candle" ? detail.candle_type_id : null,
//           spare_part_id: detail.item_type === "spare_part" ? detail.spare_part_id : null,
//           technician_id,
//           is_replaced: false,
//           last_changed_date: detail.last_changed_date || new Date(),
//           next_replace_date: next_replace_date,
//           quantity: detail.quantity || 1,
//           unit_price: detail.unit_price || 0,
//           total_price: detail.total_price || 0,
//           item_name: detail.item_name || '',
//           notes: detail.notes || `Item replaced by technician ${technician ? technician.name : 'Unknown'} in date ${detail.last_changed_date ? new Date(detail.last_changed_date).toLocaleDateString() : new Date().toLocaleDateString()}`,
//           description: detail.description,
//         }, { transaction: transaction });

        
//         console.log("Created visit details:", visitDetail);


//         // Create commission record
//         await TechnicianCommission.create({
//           technician_id,
//           visit_details_id: visitDetail.id,
//           commission_type: item_type === 'candle' ? 'candle_change' : 'spare_part_change',
//           commission_amount: commissionSetting ? commissionSetting.setting_value : 15,
//           commission_date: last_changed_date || new Date(),
//           description: `Commission for ${item_type} ${item_type === "spare_part" ? sparePart.name : candle.name} replacement ${technician.name || "Unknown technician"}}`,
//           is_paid: false,
//         }, { transaction });
//         console.log('after create technician commission');
        
//       // }));


//       // console.log("Creating visit details...");
//       // console.log(detail);
//       //  technicalVisitService.createCandleChangeLogAndSaveTechnicianCommission(
//       //   newVisit.id,
//       //    {
//       //     client_id,
//       //     filter_id,
//       //     technician_id,
//       //     ...detail,
//       //    },
//       //   transaction
//       // );
//     }
//     // }

//     console.log('Before commit - Transaction exists:', !!transaction);
//     console.log('Before commit - Transaction ID:', transaction?.id);
//     await transaction.commit();
//     console.log('After commit - Transaction exists:', !!transaction);
//     console.log('After commit - Transaction ID:', transaction?.id);

//     // Update filter's last_maintenance_date and next_maintenance_date based on visit_type
//     res.status(201).json({
//       status: "success",
//       data: newVisit
//     });

//     // data: {
//     //   changedItemsCost: totalVisitCostForChangedItems,
//     //   labor_cost: labor_cost,
//     //   totalCost: allTotalCost,
//     //   discount_amount: discount_amount,
//     //   remainingAfterDiscount: totalAfterDiscount,
//     //   paidAmount: paidAmount,
//     //   remainingAmount: remainingAmount
//     // },

//     // Update filter's last_maintenance_date and next_maintenance_date based on visit_type
//     // if (filter) {
//     //   if (visit_type === "maintenance") {
//     //     filter.last_maintenance_date = visit_date;
//     //     // Assuming maintenance is needed every 3 months
//     //     const nextMaintenance = new Date(visit_date);
//     //     nextMaintenance.setMonth(nextMaintenance.getMonth() + 3);
//     //     filter.next_maintenance_date = nextMaintenance;
//     //     await filter.save();
//     //   } else if (visit_type === "installation") {
//     //     filter.installation_date = visit_date;
//     //     // Set next maintenance date 3 months after installation
//     //     const nextMaintenance = new Date(visit_date);
//     //     nextMaintenance.setMonth(nextMaintenance.getMonth() + 3);
//     //     filter.next_maintenance_date = nextMaintenance;
//     //     await filter.save();
//     //   }
//     // }



//   } catch (error) {
//     await transaction.rollback();
//     console.log(error.message);
//     return next(new AppError(`An error occurred while creating the technical visit. ${error.message}`, 500));
//   }
// });

// // exports.updateTechnicalVisit = factory.updateOne(TechnicalVisit);
// exports.updateTechnicalVisit = catchAsync(async (req, res, next) => {
//   const visitId = req.params.id;
//   const visit = await TechnicalVisit.findByPk(visitId);
//   if (!visit) {
//     return next(new AppError("No technical visit found with that ID", 404));
//   }

//   const { client_id, filter_id, technician_id, visit_date, visit_type, status, tds, ph, total_cost, amount_paid, remaining_amount, notes } = req.body;

//   // Basic validation
//   if (visit_type && !["installation", "maintenance", "repair"].includes(visit_type)) {
//     return next(new AppError("Invalid visit type", 400));
//   }
//   if (status && !["scheduled", "completed", "canceled"].includes(status)) {
//     return next(new AppError("Invalid status value", 400));
//   }
//   if (tds && (isNaN(tds) || tds < 0)) {
//     return next(new AppError("Invalid TDS value", 400));
//   }
//   if (ph && (isNaN(ph) || ph < 0 || ph > 14)) {
//     return next(new AppError("Invalid pH value", 400));
//   }
//   if (total_cost && (isNaN(total_cost) || total_cost < 0)) {
//     return next(new AppError("Invalid total cost", 400));
//   }
//   if (amount_paid && (isNaN(amount_paid) || amount_paid < 0)) {
//     return next(new AppError("Invalid amount paid", 400));
//   }
//   if (remaining_amount && (isNaN(remaining_amount) || remaining_amount < 0)) {
//     return next(new AppError("Invalid remaining amount", 400));
//   }
//   if (visit_date && isNaN(Date.parse(visit_date))) {
//     return next(new AppError("Invalid date format", 400));
//   }

//   // If the user is logged in, set the created_by field to the user's ID
//   if (req.user) {
//     req.body.created_by = req.user.id;
//   }
//   var totalVisitCost = 0;
//   (req.body.visitDetails || []).forEach(detail => {
//     if (!detail.description || !detail.total_price || isNaN(detail.total_price) || detail.total_price < 0) {
//       return next(new AppError("Invalid visit detail entry", 400));
//     }
//     totalVisitCost += parseFloat(detail.total_price);
//   });
//   if (totalVisitCost > 0) {
//     req.body.total_cost = totalVisitCost;
//     req.body.remaining_amount = totalVisitCost - (req.body.amount_paid || visit.amount_paid || 0);
//   }

//   await visit.update(req.body);

//   // If there are visit details, create them and associate with the visit
//   if (req.body.visitDetails && req.body.visitDetails.length > 0) {
//     await technicalServices.createVisitDetail(visit.id, ...req.body.visitDetails || [], transaction);
//   }

//   res.status(200).json({
//     status: "success",
//     data: visit,
//   });
// });
// exports.deleteTechnicalVisit = factory.deleteOne(TechnicalVisit);
