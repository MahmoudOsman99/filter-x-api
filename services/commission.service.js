const { TechnicianCommission, CommissionSetting, TechnicalVisit, Technician, User, VisitDetail } = require("../models");
const AppError = require("../utils/appError");
const catchAsync = require("../utils/catchAsync");

exports.calculateCommissionForVisit = catchAsync(async (visitId, commission_type) => {
  if (!visitId || isNaN(visitId)) {
    throw new AppError("Invalid visit ID", 400);
  }
  
  const visit = await TechnicalVisit.findByPk(visitId, {
    include: [
      { model: Technician },
      { model: User, as: "ResponsibleEmployee" },
    ],
  });

  if (!visit) {
    throw new AppError("Technical visit not found", 404);
  }

  // Example: Commission for each candle change
  const candleChangeSetting = await CommissionSetting.findOne({
    where: { setting_key:  "candle_change" ||  "spare_part_change" },
  });

  let totalCommission = 0;
  if (candleChangeSetting) {
    // Assuming visit details will indicate candle changes
    // This is a placeholder, actual logic depends on visitDetail model implementation
    const visitDetails = await VisitDetail.findAll({
      where: { visit_id: visit.id,  },
    });
    // For simplicity, assuming each visit detail represents one candle change
    // In real scenario, you might have a quantity field or similar
    const candlesChanged = visitDetails.length;

    totalCommission += candlesChanged * candleChangeSetting.setting_value;
  }

  // Example: Bonus for specific visit types
  if (visit.visit_type === "installation") {
    const installationBonusSetting = await CommissionSetting.findOne({
      where: { setting_key: "installation_bonus" },
    });
    if (installationBonusSetting) {
      totalCommission += installationBonusSetting.setting_value;
    }
  }

  // Create a new commission record
  const commission = await TechnicianCommission.create({
    technician_id: visit.technician_id,
    visit_details_id: visit.id,
    commission_type: "visit_bonus", // Or more specific type based on calculation
    commission_amount: totalCommission,
    commission_date: new Date(),
    description: `Commission for technical visit ${visit.id}`,
    created_by: visit.responsible_employee_id || null, // Assuming responsible employee creates it
  });

  return commission;
});


// // Create a srvice function to get total commissions for a technician within a date range
// exports.getAllTechnicianCommissions = catchAsync(async (technicianId, startDate, endDate) => {
//   if (!technicianId || isNaN(technicianId)) {
//     throw new AppError("Invalid technician ID", 400);
//   }
//   if (!startDate || !endDate) {
//     throw new AppError("Start date and end date are required", 400);
//   }

//   // Validate technician exists
//   const technician = await Technician.findByPk(technicianId);
//   if (!technician) {
//     throw new AppError("Technician not found", 404);
//   }

//   // Sum up unpaid commissions within the date range
//   const { Op } = require("sequelize");
//   const totalCommission = await TechnicianCommission.findAll({
//     where: {
//       technician_id: technicianId,
//       commission_date: {
//         [Op.between]: [startDate, endDate],
//       },
//       // is_paid: false, // Only unpaid commissions
//     },
//   });
//   // sum up the commission amounts
//   const totalAmount = totalCommission.reduce((sum, record) => sum + parseFloat(record.commission_amount), 0); 

//   console.log("Total Commission:", totalAmount);
//   return totalAmount || 0; // return 0 if no commissions found
// });



// exports.getAllTechnicianCommissions = catchAsync(async (technicianId, startDate, endDate) => {
//   if (!technicianId || isNaN(technicianId)) {
//     throw new AppError("Invalid technician ID", 400);
//   }
//   if (!startDate || !endDate) {
//     throw new AppError("Start date and end date are required", 400);
//   }

//   // Validate technician exists
//   const technician = await Technician.findByPk(technicianId);
//   if (!technician) {
//     throw new AppError("Technician not found", 404);
//   }

//   // Sum up unpaid commissions within the date range
//   const { Op } = require("sequelize");
//   const totalCommission = await TechnicianCommission.sum("commission_amount", {
//     where: {
//       technician_id: technicianId,
//       commission_date: {
//         [Op.between]: [startDate, endDate],
//       },
//       // is_paid: false, // Only unpaid commissions
//     },
//   });
//   console.log("Total Commission:", totalCommission);
//   return totalCommission || 0;
// });

exports.markCommissionAsPaid = catchAsync(async (commissionId, paidByUserId) => {

  
 if (!paidByUserId || isNaN(paidByUserId)) {
    throw new AppError("Invalid paid by user ID", 400);
  }

  // Validate paidByUserId exists
  const paidByUser = await User.findByPk(paidByUserId);
  if (!paidByUser) {
    throw new AppError("Paid by user not found", 404);
  }

  // Find the commission record

  const commission = await TechnicianCommission.findByPk(commissionId);

  if (!commission) {
    throw new AppError("Commission record not found", 404);
  }
  if (commission.is_paid) {
    throw new AppError("Commission is already marked as paid", 400);
  }

  // Mark as paid
  commission.is_paid = true;
  commission.paid_date = new Date();
  commission.paid_amount = commission.commission_amount;
  commission.paid_by = paidByUserId;


  await commission.save();

  return commission;
});


