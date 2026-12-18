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
  DailyAssignment,
  TechnicianCommission,
  sequelize,
} = require("../models");
const factory = require("./handlerFactory");
const catchAsync = require("../utils/catchAsync");
const AppError = require("../utils/appError");
const technicalVisitService = require("../services/technicalVisitService");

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
  { model: VisitDetail, include: [{ model: CandleType }, { model: SparePart }] },
  { model: User, as: 'ResponsibleEmployee', attributes: ['id', 'full_name'] },
  { model: User, as: 'CreatedBy', attributes: ['id', 'full_name'] }
]);

exports.getClientVisitHistory = catchAsync(async (req, res) => {
  const clientId = Number(req.params.clientId);
  if (!Number.isInteger(clientId) || clientId <= 0) {
    throw new AppError("Invalid client_id", 400);
  }

  const visits = await TechnicalVisit.findAll({
    where: { client_id: clientId },
    include: [
      { model: Filter, attributes: ['id', 'name', 'model'] },
      { model: Technician, attributes: ['id', 'name', 'phone'] },
      { model: VisitDetail, include: [{ model: CandleType }, { model: SparePart }] },
      { model: User, as: 'ResponsibleEmployee', attributes: ['id', 'full_name'] }
    ],
    order: [['visit_date', 'DESC'], ['id', 'DESC']],
    limit: 7
  });

  res.status(200).json({ status: "success", results: visits.length, data: visits });
});

exports.createTechnicalVisit = catchAsync(async (req, res, next) => {
  const transaction = await sequelize.transaction();
  try {
    const {
      client_id, filter_id, technician_id, visit_date, scheduled_time,
      visit_type = "maintenance", status = "scheduled", tds, ph,
      discount_amount, labor_cost, other_cost, paid_amount, notes,
      responsible_employee_id
    } = req.body;

    if (!client_id || !filter_id || !technician_id || !visit_date || !responsible_employee_id) {
      throw new AppError("Missing required fields", 400);
    }
    if (!["installation", "inspection", "maintenance", "repair"].includes(visit_type)) {
      throw new AppError("Invalid visit type", 400);
    }
    if (!["scheduled", "completed", "in_progress", "cancelled", "rescheduled"].includes(status)) {
      throw new AppError("Invalid status value", 400);
    }
    if (Number.isNaN(Date.parse(visit_date))) throw new AppError("Invalid date format", 400);

    const [filter, client, technician, responsibleEmployee] = await Promise.all([
      Filter.findByPk(filter_id, { transaction }),
      Client.findByPk(client_id, { transaction }),
      Technician.findByPk(technician_id, { transaction }),
      User.findByPk(responsible_employee_id, { transaction })
    ]);
    if (!filter) throw new AppError("No filter found with that ID", 404);
    if (!client) throw new AppError("No client found with that ID", 404);
    if (!technician) throw new AppError("No technician found with that ID", 404);
    if (!responsibleEmployee) throw new AppError("No employee found with that ID", 404);
    if (!req.user) throw new AppError("Authentication is required", 401);

    const visitDetails = Array.isArray(req.body.visitDetails) ? req.body.visitDetails : [];
    if (["maintenance", "repair"].includes(visit_type) && status === "completed" && visitDetails.length === 0) {
      throw new AppError("Visit details must be provided for completed maintenance or repair visits", 400);
    }

    for (const [label, value] of [
      ["tds", tds], ["ph", ph], ["discount_amount", discount_amount],
      ["labor_cost", labor_cost], ["other_cost", other_cost], ["paid_amount", paid_amount]
    ]) {
      if (value != null && (!Number.isFinite(Number(value)) || Number(value) < 0)) {
        throw new AppError(`Invalid ${label}`, 400);
      }
    }

    const newVisit = await TechnicalVisit.create({
      client_id,
      filter_id,
      technician_id,
      responsible_employee_id,
      visit_date,
      scheduled_time,
      visit_type,
      status,
      completed_at: status === "completed" ? new Date() : null,
      tds: tds == null ? null : Number(tds),
      ph: ph == null ? null : Number(ph),
      labor_cost: Number(labor_cost || 0),
      other_cost: Number(other_cost || 0),
      discount_amount: Number(discount_amount || 0),
      paid_amount: Number(paid_amount || 0),
      total_cost_for_changed_items: 0,
      total_cost: 0,
      remaining_after_discount: 0,
      remaining_amount: 0,
      notes,
      created_by: req.user.id
    }, { transaction });

    if (["scheduled", "in_progress", "completed", "rescheduled"].includes(status)) {
      const assignmentStatus = status === "in_progress"
        ? "in_progress"
        : status === "completed"
          ? "completed"
          : status === "rescheduled"
            ? "postponed"
            : "pending";

      await DailyAssignment.create({
        technician_id,
        assignment_date: visit_date,
        assignment_time: scheduled_time || null,
        assignment_type: visit_type === "maintenance" ? "maintenance" : "technical_visit",
        client_id,
        filter_id,
        visit_id: newVisit.id,
        status: assignmentStatus,
        priority: "medium",
        expected_amount: Number(paid_amount || 0),
        collected_amount: status === "completed" ? Number(paid_amount || 0) : 0,
        notes: notes || null,
        completion_notes: status === "completed" ? notes || null : null,
        needs_additional_items: visitDetails.length > 0 ? true : null,
        review_status: status === "completed" ? "approved" : "pending",
        reviewed_by: status === "completed" ? req.user.id : null,
        reviewed_at: status === "completed" ? new Date() : null,
        started_at: status === "in_progress" ? new Date() : null,
        completed_at: status === "completed" ? new Date() : null,
        created_by: req.user.id
      }, { transaction });
    }

    let itemsCost = 0;
    for (const detail of visitDetails) {
      if (!detail || !["candle", "spare_part"].includes(detail.item_type)) {
        throw new AppError("Each visit detail must be a candle or spare part", 400);
      }
      const createdDetail = await technicalVisitService.createVisitDetailAndCommission(
        newVisit.id,
        { client_id, filter_id, technician_id, ...detail },
        transaction,
        req.user.id
      );
      itemsCost += Number(createdDetail.total_price);
    }

    const laborCost = Number(labor_cost || 0);
    const otherCost = Number(other_cost || 0);
    const discountAmount = Number(discount_amount || 0);
    const paidAmount = Number(paid_amount || 0);
    const totalCost = itemsCost + laborCost + otherCost;
    if (discountAmount > totalCost) throw new AppError("Discount amount cannot exceed total cost", 400);
    if (paidAmount > totalCost - discountAmount) throw new AppError("Paid amount cannot exceed amount due after discount", 400);

    const remainingAfterDiscount = totalCost - discountAmount;
    const remainingAmount = remainingAfterDiscount - paidAmount;
    await newVisit.update({
      total_cost_for_changed_items: itemsCost,
      labor_cost: laborCost,
      other_cost: otherCost,
      total_cost: totalCost,
      discount_amount: discountAmount,
      remaining_after_discount: remainingAfterDiscount,
      paid_amount: paidAmount,
      remaining_amount: remainingAmount
    }, { transaction });

    if (status === "completed" && remainingAmount > 0) {
      const startDate = new Date(visit_date);
      const endDate = new Date(startDate);
      endDate.setMonth(endDate.getMonth() + 1);
      await Installment.create({
        technical_visit_id: newVisit.id,
        client_id,
        filter_id,
        installment_type: "maintenance_remaining",
        total_amount: remainingAmount,
        financed_amount: remainingAmount,
        down_payment: 0,
        monthly_payment: remainingAmount,
        installment_months: 1,
        interest_rate: 0,
        total_interest: 0,
        remaining_amount: remainingAmount,
        paid_amount: 0,
        start_date: startDate,
        end_date: endDate,
        status: "active",
        is_insured: false,
        created_by: req.user.id,
        notes: `Remaining amount for completed technical visit ${newVisit.id}`
      }, { transaction });
    }

    await transaction.commit();
    const createdVisit = await TechnicalVisit.findByPk(newVisit.id, {
      include: [{ model: VisitDetail, include: [{ model: CandleType }, { model: SparePart }] }]
    });

    res.status(201).json({ status: "success", data: createdVisit });
  } catch (error) {
    await transaction.rollback();
    next(error instanceof AppError ? error : new AppError(`An error occurred: ${error.message}`, 500));
  }
});

exports.updateTechnicalVisit = catchAsync(async (req, res, next) => {
  const visitId = Number(req.params.id);
  const transaction = await sequelize.transaction();
  try {
    if (!Number.isInteger(visitId) || visitId <= 0) throw new AppError("Invalid technical visit ID", 400);
    const existingVisit = await TechnicalVisit.findByPk(visitId, { transaction, lock: transaction.LOCK.UPDATE });
    if (!existingVisit) throw new AppError("No technical visit found with that ID", 404);
    if (!req.user) throw new AppError("Authentication is required", 401);

    const {
      client_id, filter_id, technician_id, visit_date, visit_type, status,
      tds, ph, discount_amount, labor_cost, other_cost, paid_amount,
      notes, responsible_employee_id
    } = req.body;

    if (client_id != null && (!Number.isInteger(Number(client_id)) || Number(client_id) <= 0)) throw new AppError("Invalid client_id", 400);
    if (filter_id != null && (!Number.isInteger(Number(filter_id)) || Number(filter_id) <= 0)) throw new AppError("Invalid filter_id", 400);
    if (technician_id != null && (!Number.isInteger(Number(technician_id)) || Number(technician_id) <= 0)) throw new AppError("Invalid technician_id", 400);
    if (responsible_employee_id != null && (!Number.isInteger(Number(responsible_employee_id)) || Number(responsible_employee_id) <= 0)) throw new AppError("Invalid responsible_employee_id", 400);

    const previousTechnicianId = existingVisit.technician_id;
    if (technician_id != null && Number(technician_id) !== Number(previousTechnicianId)) {
      const reassignedTechnician = await Technician.findByPk(Number(technician_id), {
        transaction,
        lock: transaction.LOCK.UPDATE
      });
      if (!reassignedTechnician) throw new AppError("Reassigned technician not found", 404);
      if (!reassignedTechnician.is_active) throw new AppError("Reassigned technician is inactive", 400);
    }
    if (visit_date != null && Number.isNaN(Date.parse(visit_date))) throw new AppError("Invalid visit_date", 400);
    if (visit_type != null && !["installation", "inspection", "maintenance", "repair"].includes(visit_type)) throw new AppError("Invalid visit_type", 400);
    if (status != null && !["scheduled", "completed", "in_progress", "cancelled", "rescheduled"].includes(status)) throw new AppError("Invalid technical visit status", 400);

    for (const [label, value] of [
      ["tds", tds], ["ph", ph], ["discount_amount", discount_amount],
      ["labor_cost", labor_cost], ["other_cost", other_cost], ["paid_amount", paid_amount]
    ]) {
      if (value != null && (!Number.isFinite(Number(value)) || Number(value) < 0)) throw new AppError(`Invalid ${label}`, 400);
    }

    const visitDetails = Array.isArray(req.body.visitDetails) ? req.body.visitDetails : null;
    if (visitDetails) {
      for (const detail of visitDetails) {
        if (!detail || !["candle", "spare_part"].includes(detail.item_type)) {
          throw new AppError("Each visit detail must be a candle or spare part", 400);
        }
        if (detail.id) {
          const existingDetail = await VisitDetail.findOne({
            where: { id: detail.id, visit_id: visitId },
            transaction,
            lock: transaction.LOCK.UPDATE
          });
          if (!existingDetail) throw new AppError("Visit detail not found", 404);
          if (detail.notes != null) {
            existingDetail.notes = detail.notes;
            await existingDetail.save({ transaction });
          }
        } else {
          await technicalVisitService.createVisitDetailAndCommission(
            visitId,
            {
              client_id: client_id == null ? existingVisit.client_id : client_id,
              filter_id: filter_id == null ? existingVisit.filter_id : filter_id,
              technician_id: technician_id == null ? existingVisit.technician_id : technician_id,
              ...detail
            },
            transaction,
            req.user.id
          );
        }
      }
    }

    const nextStatus = status == null ? existingVisit.status : status;
    const nextVisitType = visit_type == null ? existingVisit.visit_type : visit_type;
    const detailRows = await VisitDetail.findAll({ where: { visit_id: visitId }, transaction });
    if (nextStatus === "completed" && ["maintenance", "repair"].includes(nextVisitType) && detailRows.length === 0) {
      throw new AppError("Completed maintenance or repair visits must contain visit details", 400);
    }

    const itemsCost = detailRows.reduce((sum, detail) => sum + Number(detail.total_price || 0), 0);
    const laborCost = labor_cost == null ? Number(existingVisit.labor_cost || 0) : Number(labor_cost);
    const otherCost = other_cost == null ? Number(existingVisit.other_cost || 0) : Number(other_cost);
    const discountAmount = discount_amount == null ? Number(existingVisit.discount_amount || 0) : Number(discount_amount);
    const paidAmount = paid_amount == null ? Number(existingVisit.paid_amount || 0) : Number(paid_amount);
    const totalCost = itemsCost + laborCost + otherCost;

    if (discountAmount > totalCost) throw new AppError("Discount amount cannot exceed total cost", 400);
    if (paidAmount > totalCost - discountAmount) throw new AppError("Paid amount cannot exceed amount due after discount", 400);

    const remainingAfterDiscount = totalCost - discountAmount;
    const remainingAmount = remainingAfterDiscount - paidAmount;

    await existingVisit.update({
      ...(client_id != null && { client_id }),
      ...(filter_id != null && { filter_id }),
      ...(technician_id != null && { technician_id }),
      ...(visit_date != null && { visit_date }),
      ...(visit_type != null && { visit_type }),
      ...(status != null && { status }),
      ...(tds != null && { tds }),
      ...(ph != null && { ph }),
      ...(notes != null && { notes }),
      ...(responsible_employee_id != null && { responsible_employee_id }),
      total_cost_for_changed_items: itemsCost,
      labor_cost: laborCost,
      other_cost: otherCost,
      total_cost: totalCost,
      discount_amount: discountAmount,
      remaining_after_discount: remainingAfterDiscount,
      paid_amount: paidAmount,
      remaining_amount: remainingAmount,
      completed_at: nextStatus === "completed" ? (existingVisit.completed_at || new Date()) : null
    }, { transaction });

    if (technician_id != null && Number(technician_id) !== Number(previousTechnicianId)) {
      await VisitDetail.update(
        { technician_id: Number(technician_id) },
        { where: { visit_id: visitId }, transaction }
      );

      const detailIds = detailRows.map((detail) => detail.id);
      const unpaidCommissions = detailIds.length > 0
        ? await TechnicianCommission.findAll({
            where: { visit_details_id: detailIds, is_paid: false },
            transaction,
            lock: transaction.LOCK.UPDATE
          })
        : [];

      if (unpaidCommissions.length > 0) {
        const oldTechnician = await Technician.findByPk(previousTechnicianId, {
          transaction,
          lock: transaction.LOCK.UPDATE
        });
        const newTechnician = await Technician.findByPk(Number(technician_id), {
          transaction,
          lock: transaction.LOCK.UPDATE
        });
        const commissionTotal = unpaidCommissions.reduce(
          (sum, commission) => sum + Number(commission.commission_amount || 0),
          0
        );

        if (oldTechnician) {
          await oldTechnician.update({
            total_commission: Math.max(0, Number(oldTechnician.total_commission || 0) - commissionTotal)
          }, { transaction });
        }
        if (newTechnician) {
          await newTechnician.update({
            total_commission: Number(newTechnician.total_commission || 0) + commissionTotal
          }, { transaction });
        }

        await TechnicianCommission.update(
          { technician_id: Number(technician_id) },
          { where: { id: unpaidCommissions.map((commission) => commission.id) }, transaction }
        );
      }
    }

    if (["scheduled", "in_progress", "completed", "rescheduled", "cancelled"].includes(nextStatus)) {
      let assignment = await DailyAssignment.findOne({
        where: { visit_id: visitId },
        transaction,
        lock: transaction.LOCK.UPDATE
      });
      const assignmentStatus = nextStatus === "in_progress"
        ? "in_progress"
        : nextStatus === "completed"
          ? "completed"
          : nextStatus === "cancelled"
            ? "cancelled"
            : nextStatus === "rescheduled"
              ? "postponed"
              : "pending";
      const assignmentData = {
        technician_id: technician_id == null ? existingVisit.technician_id : technician_id,
        assignment_date: visit_date == null ? existingVisit.visit_date : visit_date,
        assignment_type: nextVisitType === "maintenance" ? "maintenance" : "technical_visit",
        client_id: client_id == null ? existingVisit.client_id : client_id,
        filter_id: filter_id == null ? existingVisit.filter_id : filter_id,
        status: assignmentStatus,
        notes: notes == null ? existingVisit.notes : notes,
        collected_amount: nextStatus === "completed" ? paidAmount : 0,
        completed_at: nextStatus === "completed" ? (existingVisit.completed_at || new Date()) : null,
        review_status: nextStatus === "completed" ? "approved" : "pending",
        reviewed_by: nextStatus === "completed" ? req.user.id : null,
        reviewed_at: nextStatus === "completed" ? new Date() : null
      };

      if (assignment) {
        await assignment.update(assignmentData, { transaction });
      } else {
        await DailyAssignment.create({
          ...assignmentData,
          visit_id: visitId,
          priority: "medium",
          created_by: req.user.id
        }, { transaction });
      }
    }

    const existingInstallment = await Installment.findOne({
      where: { technical_visit_id: visitId, installment_type: "maintenance_remaining" },
      transaction,
      lock: transaction.LOCK.UPDATE
    });

    if (nextStatus === "completed" && remainingAmount > 0) {
      const startDate = visit_date ? new Date(visit_date) : new Date(existingVisit.visit_date);
      const endDate = new Date(startDate);
      endDate.setMonth(endDate.getMonth() + 1);
      const installmentData = {
        client_id: client_id == null ? existingVisit.client_id : client_id,
        filter_id: filter_id == null ? existingVisit.filter_id : filter_id,
        technical_visit_id: visitId,
        installment_type: "maintenance_remaining",
        total_amount: remainingAmount,
        financed_amount: remainingAmount,
        monthly_payment: remainingAmount,
        installment_months: 1,
        remaining_amount: remainingAmount,
        paid_amount: 0,
        start_date: startDate,
        end_date: endDate,
        status: "active",
        created_by: req.user.id,
        notes: `Remaining amount for technical visit ${visitId}`
      };
      if (existingInstallment) await existingInstallment.update(installmentData, { transaction });
      else await Installment.create(installmentData, { transaction });
    } else if (existingInstallment && remainingAmount === 0) {
      await existingInstallment.update({ status: "completed", remaining_amount: 0 }, { transaction });
    }

    await transaction.commit();
    const updatedVisit = await TechnicalVisit.findByPk(visitId, {
      include: [{ model: VisitDetail, include: [{ model: CandleType }, { model: SparePart }] }]
    });

    res.status(200).json({ status: "success", data: updatedVisit });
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
