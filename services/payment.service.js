
const { Installment, InstallmentPayment, Customer } = require("../models");
const AppError = require("../utils/appError");
const catchAsync = require("../utils/catchAsync");
const { sequelize } = require("../models");

exports.recordInstallmentPayment = catchAsync(async (installmentId, paymentAmount, paymentMethod, referenceNumber, receivedByUserId) => {
  const t = await sequelize.transaction();
  try {
    const installment = await Installment.findByPk(installmentId, { transaction: t });

    if (!installment) {
      throw new AppError("Installment not found", 404);
    }

    if (installment.status === "completed") {
      throw new AppError("This installment is already completed.", 400);
    }

    const newPaidAmount = installment.paid_amount + paymentAmount;
    const newRemainingAmount = installment.remaining_amount - paymentAmount;

    if (newRemainingAmount < 0) {
      throw new AppError("Payment amount exceeds remaining installment amount.", 400);
    }

    await InstallmentPayment.create({
      installment_id: installment.id,
      payment_amount: paymentAmount,
      payment_date: new Date(),
      payment_method: paymentMethod,
      reference_number: referenceNumber,
      received_by: receivedByUserId,
    }, { transaction: t });

    await installment.update({
      paid_amount: newPaidAmount,
      remaining_amount: newRemainingAmount,
      status: newRemainingAmount === 0 ? "completed" : "active",
    }, { transaction: t });

    await t.commit();

    return installment;
  } catch (error) {
    await t.rollback();
    throw error;
  }
});

exports.getInstallmentDetails = catchAsync(async (installmentId) => {
  const installment = await Installment.findByPk(installmentId, {
    include: [InstallmentPayment, Customer],
  });

  if (!installment) {
    throw new AppError("Installment not found", 404);
  }

  return installment;
});


