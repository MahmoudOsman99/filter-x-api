const { Installment, InstallmentPayment } = require("../models");

// create installment with transaction and divid the remaining amount in several installment-payments with installment_months number, and default value for status in installment-payment is "pending" and due_date is calculated based on the installment number and the installment_start_date
exports.createInstallment = async (data, t) => {
//   const t = await Installment.sequelize.transaction();
//   try {
    const {
      client_id,
      filter_id,
      product_id,
      total_amount,
      down_payment,
      installment_months,
      installment_start_date,
      notes,
      created_by,
    } = data;

    const remaining_amount = total_amount - down_payment;
    const installment = await Installment.create(
      {
        client_id,
        filter_id,
        product_id,
        total_amount,
        down_payment,
        remaining_amount,
        installment_months,
        installment_start_date,
        notes,
        status: remaining_amount === 0 ? "completed" : "active",
        created_by,
      },
      { transaction: t }
    );

    // create installment payments
    for (let i = 0; i < installment_months; i++) {
      const due_date = new Date(installment_start_date);
      due_date.setMonth(due_date.getMonth() + i);
      await InstallmentPayment.create(
        {
          installment_id: installment.id,
          amount: parseFloat(
            (remaining_amount / installment_months).toFixed(2)
          ),
          due_date,
          status: "pending",
        },
        { transaction: t }
      );
    }

    await t.commit();
    return {
      status: "success",
      data: {
        installment,
      },
    };
//   } catch (error) {
//     await t.rollback();
//     throw error;
//   }
};
