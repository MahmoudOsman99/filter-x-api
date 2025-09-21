const {
  TechnicalVisit,
  Client,
  Filter,
  Technician,
  User,
  VisitDetail,
  sequelize,
} = require("../models");
const factory = require("./handlerFactory");
const technicalServices = require("../services/technicalVisitDetails.service");
const catchAsync = require("../utils/catchAsync");
const AppError = require("../utils/appError");
// const { Op } = require("sequelize");


exports.getAllTechnicalVisits = factory.getAll(TechnicalVisit, [
  { model: Client, attributes: ['name', 'cardNumber', 'phone', "phone2", 'address',] },
  { model: Filter, attributes: { exclude: ["purchase_price"] } },
  { model: Technician, attributes: ["id", "name",] },
  { model: VisitDetail },
  {
    model: User,
    as: "ResponsibleEmployee",
    attributes: ["id", "full_name",],
  },
  // { model: User, as: "ResponsibleEmployee", attributes:{ exclude: ["password_hash"] }},
  { model: User, as: "CreatedBy", attributes: ["id", "full_name",] },
]);


// 
exports.getTechnicalVisit = factory.getOne(TechnicalVisit, [
  { model: Client, attributes: ['name', 'cardNumber', 'phone', "phone2", 'address',] },
  { model: Filter, attributes: { exclude: ["purchase_price"] } },
  { model: Technician, attributes: ["id", "name", ,] },
  { model: VisitDetail },
  {
    model: User,
    as: "ResponsibleEmployee",
    attributes: ["id", "full_name",],
  },
  { model: User, as: "CreatedBy", attributes: ["id", "full_name",] },
]);


// exports.createTechnicalVisit = factory.createOne(TechnicalVisit);
exports.createTechnicalVisit = catchAsync(async (req, res, next) => {
  const { client_id, filter_id, technician_id, visit_date, visit_type, status, tds, ph, total_cost, discount_amount, paid_amount, remaining_amount, notes } = req.body;

  const transaction = await sequelize.transaction();

  // Basic validation
  if (!client_id || !filter_id || !technician_id || !visit_date || !visit_type) {
    return next(new AppError("Missing required fields", 400));
  }
  if (!["installation", "inspection", "maintenance", "repair"].includes(visit_type)) {
    return next(new AppError("Invalid visit type", 400));
  }
  if (status && !["scheduled", "completed", "in_progress", "canceled"].includes(status)) {
    return next(new AppError("Invalid status value", 400));
  }
  if (tds && (isNaN(tds) || tds < 0)) {
    return next(new AppError("Invalid TDS value", 400));
  }
  if (ph && (isNaN(ph) || ph < 0 || ph > 14)) {
    return next(new AppError("Invalid pH value", 400));
  }
  if (total_cost && (isNaN(total_cost) || total_cost < 0)) {
    return next(new AppError("Invalid total cost", 400));
  }
  if (paid_amount && (isNaN(paid_amount) || paid_amount < 0)) {
    return next(new AppError("Invalid amount paid", 400));
  }
  if (remaining_amount && (isNaN(remaining_amount) || remaining_amount < 0)) {
    return next(new AppError("Invalid remaining amount", 400));
  }
  // Additional validations can be added here (e.g., check if client, filter, technician exist) 
  if (isNaN(Date.parse(visit_date))) {
    return next(new AppError("Invalid date format", 400));
  }

  // If the user is logged in, set the created_by field to the user's ID
  if (req.user) {
    req.body.created_by = req.user.id;
  }

  // check if there is a discount_amount and calculate moneys and remaining_after_discount and make calculation on it
  if (discount_amount && !isNaN(discount_amount) && discount_amount > 0) {
    {
      if (!total_cost || isNaN(total_cost) || total_cost <= 0) {
        return next(new AppError("Total cost must be provided and greater than 0 when discount is applied", 400));
      }
      if (discount_amount > total_cost) {
        return next(new AppError("Discount amount cannot be greater than total cost", 400));
      }
      req.body.remaining_after_discount = total_cost - discount_amount;
      // if there is a paid_amount, calculate remaining_amount based on remaining_after_discount
      if (paid_amount && !isNaN(paid_amount) && paid_amount > 0) {
        if (paid_amount > req.body.remaining_after_discount) {
          return next(new AppError("Paid amount cannot be greater than remaining amount after discount", 400));
        }
        req.body.remaining_amount = req.body.remaining_after_discount - paid_amount;
      } else {
        req.body.remaining_amount = req.body.remaining_after_discount;
      }
    }

    var totalVisitCost = 0;
    (req.body.visitDetails || []).forEach(detail => {
      if (!detail.item_id || !detail.candle_type_id || !detail.total_price || isNaN(detail.total_price) || detail.total_price < 0) {
        return next(new AppError("Invalid visit detail entry", 400));
      }
      totalVisitCost += parseFloat(detail.total_price);
    });
    if (totalVisitCost > 0) {
      req.body.total_cost = totalVisitCost;
      req.body.remaining_amount = totalVisitCost - (req.body.amount_paid || 0);
    }



    // check if filter needs maintenance after this visit
    const filter = await Filter.findByPk(filter_id);
    if (!filter) {
      return next(new AppError("No filter found with that ID", 404));
    }
    const client = await Client.findByPk(client_id);
    if (!client) {
      return next(new AppError("No client found with that ID", 404));
    }
    const technician = await Technician.findByPk(technician_id);
    if (!technician) {
      return next(new AppError("No technician found with that ID", 404));
    }


    // Create the technical visit
    const newVisit = await TechnicalVisit.create(req.body, { transaction: transaction });
    // If there are visit details, create them and associate with the visit
    if (req.body.visitDetails && req.body.visitDetails.length > 0) {
      await technicalServices.createCandleChangeLog(
        newVisit.id,
        req.body.visitDetails || []
      );
    }
    // // check if filter needs maintenance after this visit
    // const filter = await Filter.findByPk(filter_id);
    // console.log(filter);
    // return ;

    // Update filter's last_maintenance_date and next_maintenance_date based on visit_type
    if (filter) {
      if (visit_type === "maintenance") {
        filter.last_maintenance_date = visit_date;
        // Assuming maintenance is needed every 3 months
        const nextMaintenance = new Date(visit_date);
        nextMaintenance.setMonth(nextMaintenance.getMonth() + 3);
        filter.next_maintenance_date = nextMaintenance;
        await filter.save();
      } else if (visit_type === "installation") {
        filter.installation_date = visit_date;
        // Set next maintenance date 3 months after installation
        const nextMaintenance = new Date(visit_date);
        nextMaintenance.setMonth(nextMaintenance.getMonth() + 3);
        filter.next_maintenance_date = nextMaintenance;
        await filter.save();
      }
    }

    // Send response
    res.status(201).json({
      status: "success",
      data: newVisit,
    });

  }
});
// exports.updateTechnicalVisit = factory.updateOne(TechnicalVisit);
exports.updateTechnicalVisit = catchAsync(async (req, res, next) => {
  const visitId = req.params.id;
  const visit = await TechnicalVisit.findByPk(visitId);
  if (!visit) {
    return next(new AppError("No technical visit found with that ID", 404));
  }

  const { client_id, filter_id, technician_id, visit_date, visit_type, status, tds, ph, total_cost, amount_paid, remaining_amount, notes } = req.body;

  // Basic validation
  if (visit_type && !["installation", "maintenance", "repair"].includes(visit_type)) {
    return next(new AppError("Invalid visit type", 400));
  }
  if (status && !["scheduled", "completed", "canceled"].includes(status)) {
    return next(new AppError("Invalid status value", 400));
  }
  if (tds && (isNaN(tds) || tds < 0)) {
    return next(new AppError("Invalid TDS value", 400));
  }
  if (ph && (isNaN(ph) || ph < 0 || ph > 14)) {
    return next(new AppError("Invalid pH value", 400));
  }
  if (total_cost && (isNaN(total_cost) || total_cost < 0)) {
    return next(new AppError("Invalid total cost", 400));
  }
  if (amount_paid && (isNaN(amount_paid) || amount_paid < 0)) {
    return next(new AppError("Invalid amount paid", 400));
  }
  if (remaining_amount && (isNaN(remaining_amount) || remaining_amount < 0)) {
    return next(new AppError("Invalid remaining amount", 400));
  }
  if (visit_date && isNaN(Date.parse(visit_date))) {
    return next(new AppError("Invalid date format", 400));
  }

  // If the user is logged in, set the created_by field to the user's ID
  if (req.user) {
    req.body.created_by = req.user.id;
  }
  var totalVisitCost = 0;
  (req.body.visitDetails || []).forEach(detail => {
    if (!detail.description || !detail.total_price || isNaN(detail.total_price) || detail.total_price < 0) {
      return next(new AppError("Invalid visit detail entry", 400));
    }
    totalVisitCost += parseFloat(detail.total_price);
  });
  if (totalVisitCost > 0) {
    req.body.total_cost = totalVisitCost;
    req.body.remaining_amount = totalVisitCost - (req.body.amount_paid || visit.amount_paid || 0);
  }

  await visit.update(req.body);

  // If there are visit details, create them and associate with the visit
  if (req.body.visitDetails && req.body.visitDetails.length > 0) {
    await technicalServices.createVisitDetail(visit.id, req.body.visitDetails || []);
  }

  res.status(200).json({
    status: "success",
    data: visit,
  });
});
exports.deleteTechnicalVisit = factory.deleteOne(TechnicalVisit);
