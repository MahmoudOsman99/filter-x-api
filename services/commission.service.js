const { TechnicianCommission, CommissionSetting, TechnicalVisit, Technician, User } = require("../models");
const AppError = require("../utils/appError");
const catchAsync = require("../utils/catchAsync");

exports.calculateCommissionForVisit = catchAsync(async (visitId) => {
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
    where: { setting_key: "candle_change_commission" },
  });

  let totalCommission = 0;
  if (candleChangeSetting) {
    // Assuming visit details will indicate candle changes
    // This is a placeholder, actual logic depends on visitDetail model implementation
    const candlesChanged = 0; // Placeholder: need to get this from visit details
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

exports.getTechnicianTotalCommission = catchAsync(async (technicianId, startDate, endDate) => {
  const totalCommission = await TechnicianCommission.sum("commission_amount", {
    where: {
      technician_id: technicianId,
      commission_date: {
        [Op.between]: [startDate, endDate],
      },
      is_paid: false, // Only unpaid commissions
    },
  });

  return totalCommission || 0;
});

exports.markCommissionAsPaid = catchAsync(async (commissionId, paidByUserId) => {
  const commission = await TechnicianCommission.findByPk(commissionId);

  if (!commission) {
    throw new AppError("Commission record not found", 404);
  }

  commission.is_paid = true;
  commission.paid_date = new Date();
  commission.paid_amount = commission.commission_amount;
  // You might want to add who paid it
  // commission.paid_by = paidByUserId;
  await commission.save();

  return commission;
});


