const { TechnicianCommission, CommissionSetting, TechnicalVisit, Technician, User, VisitDetail, CommissionPayment } = require("../models");
const AppError = require("../utils/appError");
const catchAsync = require("../utils/catchAsync");


// convert it to normal function to be used in other services and can use it with transaction if needed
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
    where: { setting_key: "candle_change" || "spare_part_change" },
  });

  let totalCommission = 0;
  if (candleChangeSetting) {
    // Assuming visit details will indicate candle changes
    // This is a placeholder, actual logic depends on visitDetail model implementation
    const visitDetails = await VisitDetail.findAll({
      where: { visit_id: visit.id, },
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

// create a technical visit commission and make it a normal function to be used in other services and can use it with transaction if needed
exports.createCommissionRecordForTechnicalVisits = async (
  technical_visit_id,
  detail,
  transaction,
  user_id = null
) => {
  // Validate input
  if (!detail) {
    throw new AppError("Detail object is required to create commission record", 400);
  }
  if (!technical_visit_id || isNaN(technical_visit_id)) {
    throw new AppError("Invalid technical visit ID", 400);
  }
  if (!detail.technician_id || isNaN(detail.technician_id)) {
    throw new AppError("Invalid technician ID in detail", 400);
  }
  if (detail.commission_amount == null || isNaN(detail.commission_amount)) {
    throw new AppError("Invalid commission amount in detail", 400);
  }
  if (!detail.commission_type) {
    throw new AppError("Commission type is required in detail", 400);
  }
  if (!detail.commission_date || detail.commission_date == "" || isNaN(new Date(detail.commission_date).getTime())) {
    detail.commission_date = new Date();
  }

  // Validate if the technician exists
  let technician = await Technician.findByPk(detail.technician_id);
  if (!technician) {
    throw new AppError("Technician not found", 404);
  }

  // --- Create commission record ---
  const commissionSetting = await CommissionSetting.findOne({
    where: {
      setting_key: detail.item_type === 'candle' ? 'candle_change' : 'spare_part_change'
    },
    transaction
  });

  const commission = await TechnicianCommission.create(
    {
      technician_id: technician.id,
      commission_type: detail.item_type === 'candle' ? 'candle_change' : 'spare_part_change',
      visit_details_id: detail.id,
      commission_amount: commissionSetting ? commissionSetting.setting_value * detail.quantity : 15,
      commission_date: detail.last_changed_date || new Date(),
      description: detail.description,
      is_paid: false,
      payment_date: null,
      paid_amount: 0,
      paid_by: null,
      created_by: user_id,
    },
    { transaction }
  );
  console.log("Created commission record:", commission.id);

  technician.update({ total_commission: technician.total_commission + detail.commission_amount }, { transaction });
  console.log("Updated technician's total commissions");

  return commission;
};

// Create a installment-payment commission record function to be used in other services and can use it with transaction if needed
exports.createCommissionRecordForInstallmentPayment = async (
  installmentPayment,
  transaction,
  user_id = null
) => {
  // Validate input
  if (!installmentPayment) {
    throw new AppError("Installment payment object is required to create commission record", 400);
  }
  if (!installmentPayment.collector_id || isNaN(installmentPayment.collector_id)) {
    throw new AppError("Invalid collector ID in installment payment", 400);
  }
  const commissionTypeSetting = await CommissionSetting.findOne({
    where: {
      setting_key: 'installment_payment_collection'
    },
  });

  // if (installmentPayment.commission_amount == null || isNaN(installmentPayment.commission_amount)) {
  //   throw new AppError("Invalid commission amount in installment payment", 400);
  // }
  // if (!installmentPayment.commission_type) {
  //   throw new AppError("Commission type is required in installment payment", 400);
  // }
  // if (!installmentPayment.commission_date || installmentPayment.commission_date == "" || isNaN(new Date(installmentPayment.commission_date).getTime())) {
  //   installmentPayment.commission_date = new Date();
  // }

  // Validate if the technician exists
  let technician = await Technician.findByPk(installmentPayment.technician_id);
  if (!technician) {
    throw new AppError("Technician not found", 404);
  }

  // --- Create commission record ---
  const commission = await TechnicianCommission.create(
    {
      technician_id: technician.id,
      commission_type: 'installment_payment_collection',
      installment_payment_id: installmentPayment.id,
      commission_amount: commissionTypeSetting ? commissionTypeSetting.setting_value : 15,
      commission_date: installmentPayment.payment_date || new Date(),
      description: installmentPayment.description || `Commission for installment payment ${installmentPayment.id}`,
      is_paid: false,
      payment_date: null,
      paid_amount: 0,
      paid_by: null,
      created_by: user_id,
    },
    { transaction }
  );

  console.log("Created commission record for installment payment:", commission.id);

  // Update technician's total commissions
  
  technician.update({ total_commission: technician.total_commission + commission.commission_amount }, { transaction });   
  console.log("Updated technician's total commissions");


  return commission;
};

// create commission for manual entry
exports.createManualCommissionRecord = catchAsync(async (technician_id, commission_amount, commission_date, description, is_paid, notes, paid_date, paid_amount) => {
  // Validate input
  if (!technician_id || isNaN(technician_id)) {
    throw new AppError("Invalid technician ID", 400);
  }
  if (commission_amount == null || isNaN(commission_amount)) {
    throw new AppError("Invalid commission amount", 400);
  }
  if (!commission_date || commission_date == "" || isNaN(new Date(commission_date).getTime())) {
    commission_date = new Date();
  }
  if (!description) {
    description = "Manual commission entry";
  }
  if (is_paid == null) {
    is_paid = false;
  }
  // validate if user is logged in to continue
  if (!req.user || !req.user.id) {
    throw new AppError("User not authenticated", 401);
  }


  // Validate if the technician exists
  let technician = await Technician.findByPk(technician_id);
  if (!technician) {
    throw new AppError("Technician not found", 404);
  }

  // Create commission record
  const commission = await TechnicianCommission.create({
    technician_id,
    commission_type: "manual",  
    commission_amount,
    commission_date,
    description,
    is_paid,
    notes,
    created_by: req.user.id,
    paid_date: is_paid ? (paid_date || new Date()) : null,
    paid_amount: is_paid ? (paid_amount || commission_amount) : 0,
  });
  console.log("Created manual commission record:", commission.id);

  // Update technician's total commissions
  if (is_paid) {
    technician.total_commission += commission_amount;
  }
  await technician.save();
  console.log("Updated technician's total commissions");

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

exports.recordCommissionPayment = async ({
  commissionId,
  paidByUserId,
  amount,
  paidAt,
  notes,
}) => {
  const paymentDate = paidAt ? new Date(paidAt) : new Date();
  if (Number.isNaN(paymentDate.getTime())) {
    throw new AppError("Invalid payment date", 400);
  }
  if (notes != null && typeof notes !== "string") {
    throw new AppError("Payment notes must be a string", 400);
  }

  return TechnicianCommission.sequelize.transaction(async (transaction) => {
    const paidByUser = await User.findByPk(paidByUserId, { transaction });
    if (!paidByUser) throw new AppError("Paid by user not found", 404);

    const commission = await TechnicianCommission.findByPk(commissionId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!commission) throw new AppError("Commission record not found", 404);

    const totalCents = Math.round(Number(commission.commission_amount) * 100);
    const alreadyPaidCents = Math.round(Number(commission.paid_amount || 0) * 100);
    const remainingCents = totalCents - alreadyPaidCents;
    if (!Number.isSafeInteger(totalCents) || totalCents <= 0
      || !Number.isSafeInteger(alreadyPaidCents) || alreadyPaidCents < 0
      || alreadyPaidCents > totalCents) {
      throw new AppError("Commission has an invalid payment balance", 409);
    }
    const paymentCents = amount == null
      ? remainingCents
      : Math.round(Number(amount) * 100);
    if (!Number.isFinite(Number(amount == null ? remainingCents / 100 : amount))
      || !Number.isSafeInteger(paymentCents)
      || paymentCents <= 0
      || (amount != null && Math.abs(Number(amount) * 100 - paymentCents) > 1e-7)) {
      throw new AppError("Payment amount must be positive and have at most two decimals", 400);
    }
    if (paymentCents > remainingCents) {
      throw new AppError("Payment exceeds the unpaid commission balance", 400);
    }

    const technician = await Technician.findByPk(commission.technician_id, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!technician) throw new AppError("Technician not found", 404);

    const payment = await CommissionPayment.create(
      {
        commission_id: commission.id,
        technician_id: technician.id,
        technician_name: technician.name,
        amount: (paymentCents / 100).toFixed(2),
        paid_at: paymentDate,
        paid_by: paidByUser.id,
        paid_by_name: paidByUser.full_name || paidByUser.username,
        notes: notes || null,
      },
      { transaction }
    );

    const newPaidCents = alreadyPaidCents + paymentCents;
    commission.paid_amount = (newPaidCents / 100).toFixed(2);
    commission.is_paid = newPaidCents >= totalCents;
    commission.paid_date = paymentDate;
    commission.paid_by = paidByUser.id;
    await commission.save({ transaction });

    technician.paid_commission =
      (Math.round(Number(technician.paid_commission || 0) * 100) + paymentCents) / 100;
    await technician.save({ transaction });

    return { commission, payment };
  });
};

exports.markCommissionAsPaid = catchAsync(async (commissionId, paidByUserId) => {
  const { commission } = await exports.recordCommissionPayment({
    commissionId,
    paidByUserId,
    amount: null,
  });
  return commission;
});


