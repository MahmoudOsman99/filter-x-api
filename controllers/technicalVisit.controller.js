// const { TechnicalVisit, Customer, Filter, Technician, User } = require("../models");
// const factory = require("./handlerFactory");

// exports.getAllTechnicalVisits = factory.getAll(TechnicalVisit, [
//   { model: Customer },
//   { model: Filter },
//   { model: Technician },
//   { model: User, as: "ResponsibleEmployee" ,exclude: ['password_hash'] },
//   { model: User, as: "CreatedBy" },
// ]);
// exports.getTechnicalVisit = factory.getOne(TechnicalVisit, [
//   { model: Customer },
//   { model: Filter },
//   { model: Technician },
//   { model: User, as: "ResponsibleEmployee", exclude: ['password_hash'] },
//   { model: User, as: "CreatedBy" },
// ]);
// exports.createTechnicalVisit = factory.createOne(TechnicalVisit);
// exports.updateTechnicalVisit = factory.updateOne(TechnicalVisit);
// exports.deleteTechnicalVisit = factory.deleteOne(TechnicalVisit);

// const { TechnicalVisit, Customer, Filter, Technician, User } = require("../models");
// const factory = require("./handlerFactory");

// exports.getAllTechnicalVisits = factory.getAll(TechnicalVisit, [
//   { model: Customer },
//   { model: Filter },
//   { model: Technician },
//   { model: User, as: "ResponsibleEmployee" ,exclude: ["password_hash"] },
//   { model: User, as: "CreatedBy", exclude: ["password_hash"] },
// ]);
// exports.getTechnicalVisit = factory.getOne(TechnicalVisit, [
//   { model: Customer },
//   { model: Filter, exclude: ['purchase_price']},
//   { model: Technician },
//   { model: User, as: "ResponsibleEmployee", exclude: ["password_hash"] },
//   { model: User, as: "CreatedBy", exclude: ["password_hash"] },
// ]);
// exports.createTechnicalVisit = factory.createOne(TechnicalVisit);
// exports.updateTechnicalVisit = factory.updateOne(TechnicalVisit);
// exports.deleteTechnicalVisit = factory.deleteOne(TechnicalVisit);

const {
  TechnicalVisit,
  Customer,
  Filter,
  Technician,
  User,
  VisitDetail,
} = require("../models");
const factory = require("./handlerFactory");

exports.getAllTechnicalVisits = factory.getAll(TechnicalVisit, [
  { model: Customer },
  { model: Filter, attributes: { exclude: ["purchase_price"] } },
  { model: Technician, attributes: ["id", "name", "phone"] },
  { model: VisitDetail },
  {
    model: User,
    as: "ResponsibleEmployee",
    attributes: ["id", "full_name", "phone"],
  },
  // { model: User, as: "ResponsibleEmployee", attributes:{ exclude: ["password_hash"] }},
  { model: User, as: "CreatedBy", attributes: ["id", "full_name", "phone"] },
]);
exports.getTechnicalVisit = factory.getOne(TechnicalVisit, [
  { model: Customer, attributes: ['name', 'cardNumber', 'phone', 'address', ]},
  { model: Filter, attributes: { exclude: ["purchase_price"] } },
  { model: Technician, attributes: ["id", "name", "phone",] },
  { model: VisitDetail },
  {
    model: User,
    as: "ResponsibleEmployee",
    attributes: ["id", "full_name", "phone"],
  },
  { model: User, as: "CreatedBy", attributes: ["id", "full_name", "phone"] },
]);
exports.createTechnicalVisit = factory.createOne(TechnicalVisit);
exports.updateTechnicalVisit = factory.updateOne(TechnicalVisit);
exports.deleteTechnicalVisit = factory.deleteOne(TechnicalVisit);
