const { Installment, InstallmentPayment, Client, CommissionSetting, TechnicianCommission, User, Technician } = require("../models");
const AppError = require("../utils/appError");
const catchAsync = require("../utils/catchAsync");
const { sequelize } = require("../models");

exports.recordInstallmentPayment = catchAsync(async (req, res, next) => {
  const t = await sequelize.transaction();

  const {
    installment_id,
    client_id,
    payment_amount,
    payment_method,
    reference_number,
    payment_date,
    payment_notes,
    collector_id,
    employee_id,
    user_id = req.user ? req.user.id : null,
    // user_id,
  } = req.body;
  // const responsiableEmployee = await Technician.findOne({ where: { user_id: req.user.id } });
  if (!employee_id) {
    res.status(400).json({
      status: "failed",
      message: "Please send the responsible employee_id"
    });
    return;
  }
  if (!collector_id) {
    res.status(400).json({
      status: "failed",
      message: "Please send the collector_id"
    });
    return;
  } else if (!installment_id) {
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
    isClientMatched = installment.client_id === client_id;
    if (!isClientMatched) {
      throw new AppError(`Client ID ${client_id} does not match the installment record client_id: ${installment.client_id}`, 400);
    }

    // Validation for collector (technician), then record the collection commission
    let collector = await Technician.findByPk(collector_id);
    if (!collector) {
      throw new AppError("Collector (technician) not found", 404);
    }

    // Validation for user (creator)
    let user = await User.findByPk(user_id);
    if (!user) {
      throw new AppError("User (creator) not found", 404);
    }




    const client = await Client.findByPk(client_id);
    if (!client) {
      throw new AppError("Client not found", 404);
    }

    // Validation for installment status

    if (installment.status === "completed") {
      throw new AppError("This installment is already completed.", 400);
    }

    // Validation for payment amount
    if (payment_amount <= 0) {
      throw new AppError("Payment amount must be greater than zero.", 400);
    }

    if (payment_amount > installment.remaining_amount) {
      throw new AppError(
        `Payment amount exceeds remaining installment amount: ${installment.remaining_amount}`,
        400
      );
    }

    // Validation for payment method
    const validPaymentMethods = ["cash", "credit_card", "bank_transfer", "check", "mobile_payment"];
    if (!validPaymentMethods.includes(payment_method)) {
      throw new AppError(
        `Invalid payment method. Valid methods are: ${validPaymentMethods.join(", ")}`,
        400
      );
    }


    console.log(`Before installment updated ${installment.remaining_amount}`);
    console.log(`Payment amount is ${payment_amount}`);
    console.log(`Paid amount is ${installment.paid_amount}`);

    // Update installment record
    // Calculate new paid and remaining amounts and convert it to 2 decimal places
    const newPaidAmount = (Number(installment.paid_amount) + Number(payment_amount)).toFixed(2);
    const newRemainingAmount = (Number(installment.remaining_amount) - Number(payment_amount)).toFixed(2);

    if (newRemainingAmount < 0) {
      throw new AppError(
        `Payment amount exceeds remaining installment amount: ${installment.remaining_amount}`,
        400
      );
    }

    const installPayment = await InstallmentPayment.create(
      {
        installment_id: installment.id,
        client_id: client_id,
        payment_amount: payment_amount,
        payment_date: payment_date || new Date(),
        payment_method: payment_method,
        reference_number: reference_number,
        notes: payment_notes,
        status: "paid",
        collector_id: collector_id,
        employee_id: employee_id,
        // created_by: user_id || 1,
        created_by: user_id,
        //
        user_id: user_id,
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

    console.log(`After installment updated ${installment.remaining_amount}`);

    // Fetch commission setting for installment payment collection
    const commissionTypeSetting = await CommissionSetting.findOne({
      where: { setting_key: 'installment_payment_collection' },
    });

    // Create a technician commission record for the collector
    const technicianCommissionRecord = await TechnicianCommission.create({
      technician_id: collector_id,
      installment_payment_id: installPayment.id,
      commission_type: 'installment_payment_collection',
      commission_amount: commissionTypeSetting ? commissionTypeSetting.setting_value : 15.00,
      commission_date: installPayment.payment_date,
      description: `This is a commission to collect the installment payment for technician ${collector.name} for the amount of ${installPayment.payment_amount} on ${installPayment.payment_date}`,
      is_paid: false,
      notes: installPayment.payment_notes,
      created_by: user_id,
    },
      { transaction: t }
    );

    console.log(`collector total commission: ${collector.total_commission}`);


    // Update the technician total commission amount and convert it to 2 decimal places
    collector.total_commission = (parseFloat(collector.total_commission) + parseFloat(technicianCommissionRecord.commission_amount)).toFixed(2);
    await collector.save({ transaction: t });

    console.log(`Technician ${collector.name} total commission updated to ${collector.total_commission}`);

    console.log("Installment payment recorded successfully");
    console.log(installPayment.id);

    // If everything is successful, commit the transaction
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
  if (!installment_id) {
    throw new AppError("Please provide installment_id", 400);
  }
  const installment = await Installment.findByPk(installment_id, {
    include: [InstallmentPayment, Client],
  });

  if (!installment) {
    throw new AppError("Installment not found", 404);
  }

  return installment;
});
