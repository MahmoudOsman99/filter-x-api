const { Installment, Client, Product, User, InstallmentPayment, Filter, TechnicalVisit, sequelize } = require("../models");
const factory = require("./handlerFactory");
// installment services
const installmentService = require("../services/installment.service");

exports.getAllInstallments = factory.getAll(Installment, [
  {
    model: Client,
    attributes: ["id", "cardNumber", "name", "phone", "phone2", "address"],
  },
  {
    model: Filter,
    attributes: [
      "id",
      "name",
      "stages_count",
      "is_ro",
      "warranty_in_months",
      "selling_price",
      "country_of_origin",
      "notes",
      "is_active",
    ],
  },
  {
    model: Product,
    attributes: [
      "id",
      "name",
      "category",
      "selling_price",
      "description",
      "country_of_origin",
      "is_active",
    ],
  },
  {
    model: InstallmentPayment,
  },
  {
    model: TechnicalVisit,
    attributes: ["id", "visit_date", "status"],
  },
  {
    model: User,
    attributes: ["id", "full_name", "phone", "role", "is_active"],
  },
]);

exports.getOneInstallment = factory.getOne(Installment, [
  {
    model: Client,
    attributes: ["id", "cardNumber", "name", "phone", "phone2", "address"],
  },
  {
    model: InstallmentPayment,
  },
  {
    model: Filter,
    attributes: [
      "id",
      "name",
      "stages_count",
      "is_ro",
      "warranty_in_months",
      "selling_price",
      "country_of_origin",
      "notes",
      "is_active",
    ],
  },
  {
    model: Product,
    attributes: [
      "id",
      "name",
      "category",
      "selling_price",
      "description",
      "country_of_origin",
      "is_active",
    ],
  },
  {
    model: User,
    attributes: ["id", "full_name", "phone", "role", "is_active"],
  },
]);

// exports.createInstallment = factory.createOne(Installment);
// create installment with transaction and divid the remaining amount in several installment-payments with installment_months number, and default value for status in installment-payment is "pending" and due_date is calculated based on the installment number and the installment_start_date
exports.createInstallment = async (req, res, next) => {
  // using the service function to create installment
  const t = await sequelize.transaction();
  try {
    const result = await installmentService.createInstallment(req.body, t);
    res.status(201).json(result);
  } catch (error) {
    console.log("Error in createInstallment controller:", error);
    next(error);
  }
};
// async (req, res, next) => {
//   const t = await Installment.sequelize.transaction();
//   try {
//     const {
//       client_id,
//       filter_id,
//       product_id,
//       total_amount,
//       down_payment,
//       installment_months,
//       installment_start_date,
//       notes,
//       created_by,
//     } = req.body;

//     const remaining_amount = total_amount - down_payment;
//     const installment = await Installment.create(
//       {
//         client_id,
//         filter_id,
//         product_id,
//         total_amount,
//         down_payment,
//         remaining_amount,
//         installment_months,
//         installment_start_date,
//         notes,
//         status: remaining_amount === 0 ? "completed" : "active",
//         created_by,
//       },
//       { transaction: t }
//     );

//     // create installment payments
//     for (let i = 0; i < installment_months; i++) {
//       const due_date = new Date(installment_start_date);
//       due_date.setMonth(due_date.getMonth() + i);
//       await InstallmentPayment.create(
//         {
//           installment_id: installment.id,
//           amount: parseFloat(
//             (remaining_amount / installment_months).toFixed(2)
//           ),
//           due_date,
//           status: "pending",
//         },
//         { transaction: t }
//       );
//     }

//     await t.commit();
//     res.status(201).json({
//       status: "success",
//       data: {
//         installment,
//       },
//     });
//   } catch (error) {
//     await t.rollback();
//     next(error);
//   }
// }; // end of createInstallment

exports.updateInstallment = factory.updateOne(Installment);

exports.deleteInstallment = factory.deleteOne(Installment);
