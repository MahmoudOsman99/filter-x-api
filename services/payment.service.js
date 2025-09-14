const { Installment, InstallmentPayment, Client, CommissionSetting } = require("../models");
const AppError = require("../utils/appError");
const catchAsync = require("../utils/catchAsync");
const { sequelize } = require("../models");

exports.recordInstallmentPayment = catchAsync(async (req, res, next) => {
  const t = await sequelize.transaction();
  const {
    installment_id,
    payment_amount,
    payment_method,
    reference_number,
    payment_notes,
    collector_id,
    user_id,
  } = req.body;
  if(!collector_id || !user_id){
    res.status(400).json({
      status: "failed",
      message: "Please send the responsible employee_id and collector_id"
    });
    return;
  }else if(!installment_id){ 
    res.status(400).json({
      status: "failed",
      message: "Please send installment_id"
    });
    return;
    
  }
  try {
    console.log(installment_id);
    const installment = await Installment.findByPk(installment_id, {
      transaction: t,
    });

    if (!installment) {
      throw new AppError("Installment not found", 404);
    }

    if (installment.status === "completed") {
      throw new AppError("This installment is already completed.", 400);
    }

    const newPaidAmount = installment.paid_amount + payment_amount;
    const newRemainingAmount = installment.remaining_amount - payment_amount;

    if (newRemainingAmount < 0) {
      throw new AppError(
        "Payment amount exceeds remaining installment amount.",
        400
      );
    }

    await InstallmentPayment.create(
      {
        installment_id: installment.id,
        payment_amount: payment_amount,
        payment_date: new Date(),
        payment_method: payment_method,
        reference_number: reference_number,
        notes: payment_notes,
        collector_id: collector_id,
        employee_id: user_id,
      },
      { transaction: t }
    );

    await installment.update(
      {
        paid_amount: newPaidAmount,
        remaining_amount: newRemainingAmount,
        status: newRemainingAmount === 0 ? "completed" : "active",
      },
      { transaction: t }
    );
    // await 
    // console.log(`After installment updated ${installment.remaining_amount}`);

    await t.commit();

    // return installment;
    res.status(201).json({
      status: "success",
      data: installment,
    });
  } catch (error) {
    await t.rollback();
    throw error;
  }
});

exports.getInstallmentDetails = catchAsync(async (installment_id) => {
  const installment = await Installment.findByPk(installment_id, {
    include: [InstallmentPayment, Client],
  });

  if (!installment) {
    throw new AppError("Installment not found", 404);
  }

  return installment;
});
