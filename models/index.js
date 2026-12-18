const sequelize = require("../config/database");
const { DataTypes } = require("sequelize");

// Import models
const Governorate = require("./governorate.model");
const Supplier = require("./supplier.model");
const User = require("./user.model");
const Technician = require("./technician.model");
const Client = require("./client.model");
const Filter = require("./filter.model");
const CandleType = require("./candleType.model");
const SparePart = require("./sparePart.model");
const Product = require("./product.model");
const Installment = require("./installment.model");
const InstallmentPayment = require("./installmentPayment.model");
const TechnicalVisit = require("./technicalVisit.model");
const VisitDetail = require("./visitDetail.model");
const Invoice = require("./invoice.model");
const InvoiceItem = require("./invoiceItem.model");
const CommissionSetting = require("./commissionSetting.model");
const TechnicianCommission = require("./technicianCommission.model");
const DailyAssignment = require("./dailyAssignment.model");
const VisitRating = require("./visitRating.model");
const ClientRequest = require("./clientRequest.model");
const TechnicianDailySummary = require("./technicianDailySummary.model");
const ClientContractDetails = require("./clientContract.model");
const AdminActivity = require("./adminActivity.model");
const Notification = require("./notification.model");
const RefreshToken = require("./refreshToken.model");
const SecurityEvent = require("./securityEvent.model");
const InventoryMovement = require("./inventoryMovement.model");
const SalaryPayment = require("./salaryPayment.model");
const CommissionPayment = require("./commissionPayment.model");
const Expense = require("./expense.model");

// Define Associations
// Governorate associations
Governorate.hasMany(User, { foreignKey: "governorate_id" });
Governorate.hasMany(Technician, { foreignKey: "governorate_id" });
Governorate.hasMany(Client, { foreignKey: "governorate_id" });
Governorate.hasMany(Supplier, { foreignKey: "governorate_id" });

// Supplier associations
Supplier.hasMany(Filter, { foreignKey: "supplier_id" });
Supplier.hasMany(CandleType, { foreignKey: "supplier_id" });
Supplier.hasMany(SparePart, { foreignKey: "supplier_id" });
Supplier.hasMany(Product, { foreignKey: "supplier_id" });

// User associations
User.hasMany(Installment, { foreignKey: "created_by" });
User.hasMany(TechnicalVisit, { foreignKey: "responsible_employee_id", as: "ResponsibleForVisits" });
User.hasMany(TechnicalVisit, { foreignKey: "created_by", as: "CreatedVisits" });
User.hasMany(Invoice, { foreignKey: "created_by" });
User.hasMany(InstallmentPayment, { foreignKey: "employee_id" });
User.hasMany(DailyAssignment, { foreignKey: "created_by" });
User.hasMany(AdminActivity, { foreignKey: "admin_id" });
User.hasMany(Notification, { foreignKey: "user_id" });
User.hasMany(RefreshToken, { foreignKey: "user_id" });
User.hasMany(SecurityEvent, { foreignKey: "user_id", as: "SecurityEvents" });
User.hasMany(SecurityEvent, { foreignKey: "resolved_by", as: "ResolvedSecurityEvents" });
User.hasMany(InventoryMovement, { foreignKey: "user_id", as: "InventoryMovements" });
User.hasMany(SalaryPayment, { foreignKey: "user_id", as: "SalaryPayments" });
User.hasMany(CommissionPayment, { foreignKey: "paid_by", as: "CommissionPaymentsMade" });

// AdminActivity associations
AdminActivity.belongsTo(User, { foreignKey: "admin_id", as: "Admin" });

// Notification associations
Notification.belongsTo(User, { foreignKey: "user_id" });

// Technician associations
Technician.hasMany(TechnicalVisit, { foreignKey: "technician_id" });
Technician.hasMany(TechnicianCommission, { foreignKey: "technician_id" });
Technician.hasMany(DailyAssignment, { foreignKey: "technician_id" });
Technician.hasMany(VisitRating, { foreignKey: "technician_id" });
Technician.hasMany(ClientRequest, { foreignKey: "assigned_technician_id" });
Technician.hasMany(TechnicianDailySummary, { foreignKey: "technician_id" });
Technician.hasMany(Expense, { foreignKey: "technician_id", as: "Expenses" });

// Client associations
Client.hasMany(Installment, { foreignKey: "client_id" });
Client.hasMany(TechnicalVisit, { foreignKey: "client_id" });
Client.hasMany(Invoice, { foreignKey: "client_id" });
Client.hasMany(DailyAssignment, { foreignKey: "client_id" });
Client.hasMany(VisitRating, { foreignKey: "client_id" });
Client.hasMany(ClientRequest, { foreignKey: "client_id" });
// try to add ClientContractDetails association
// In index.js or wherever you define associations
Client.hasMany(ClientContractDetails, { foreignKey: "client_id" });
ClientContractDetails.belongsTo(Client, { foreignKey: "client_id" });

// Filter associations
Filter.hasMany(TechnicalVisit, { foreignKey: "filter_id" });
// Client.belongsTo(Filter, { foreignKey: "filter_id" }); // Client has one filter

// Installment associations
Installment.hasMany(InstallmentPayment, { foreignKey: "installment_id" });
Installment.hasMany(DailyAssignment, { foreignKey: "installment_id" });

// TechnicalVisit associations
TechnicalVisit.hasMany(VisitDetail, { foreignKey: "visit_id" });
TechnicalVisit.hasMany(Invoice, { foreignKey: "technical_visit_id" });
TechnicalVisit.hasMany(TechnicianCommission, { foreignKey: "visit_id" });
TechnicalVisit.hasMany(DailyAssignment, { foreignKey: "visit_id" });
TechnicalVisit.hasOne(VisitRating, { foreignKey: "visit_id" });
TechnicalVisit.hasMany(ClientRequest, { foreignKey: "visit_id" });
TechnicalVisit.hasMany(Expense, { foreignKey: "technical_visit_id", as: "Expenses" });

// // VisitDetail associations
// VisitDetail.belongsTo(TechnicalVisit, { foreignKey: "visit_id", as: "TechnicalVisit" });
// VisitDetail.belongsTo(CandleType, { foreignKey: "candle_type_id", as: "CandleType" });
// VisitDetail.belongsTo(SparePart, { foreignKey: "spare_part_id", as: "SparePart" });
// VisitDetail.belongsTo(Product, { foreignKey: "product_id", as: "Product" });
// VisitDetail associations
VisitDetail.belongsTo(TechnicalVisit, { foreignKey: "visit_id" });
VisitDetail.belongsTo(CandleType, { foreignKey: "candle_type_id" });
VisitDetail.belongsTo(SparePart, { foreignKey: "spare_part_id" });
VisitDetail.belongsTo(Product, { foreignKey: "product_id" });

// CandleType associations
CandleType.hasMany(VisitDetail, { foreignKey: "candle_type_id" });

// SparePart associations  
SparePart.hasMany(VisitDetail, { foreignKey: "spare_part_id" });

// Product associations (additional)
Product.hasMany(VisitDetail, { foreignKey: "product_id" });

// Invoice associations
Invoice.hasMany(InvoiceItem, { foreignKey: "invoice_id" });

// Product associations
Product.hasMany(Installment, { foreignKey: "product_id" });
Product.hasMany(InvoiceItem, { foreignKey: "item_id", constraints: false, scope: { item_type: 'product' } });
InventoryMovement.belongsTo(User, { foreignKey: "user_id", as: "User" });
DailyAssignment.belongsTo(User, { foreignKey: "reviewed_by", as: "ReviewedBy" });
TechnicianCommission.hasMany(CommissionPayment, { foreignKey: "commission_id", as: "Payments" });

// Sync all models with the database
const syncDatabase = async () => {
  try {
    await sequelize.authenticate();
    console.log("Connection to the database has been established successfully.");
    // Use force: true only in development to drop and re-create tables
    // await sequelize.sync({ force: true }); 
    await sequelize.sync({ alter: true }); // Re-enable sync with alter: true for development
    console.log("Database connection established. Using migrations for schema management.");
  } catch (error) {
    console.error("Unable to connect to the database:", error);
  }
};

module.exports = {
  sequelize,
  syncDatabase,
  Governorate,
  Supplier,
  User,
  Technician,
  Client,
  Filter,
  CandleType,
  SparePart,
  Product,
  Installment,
  InstallmentPayment,
  TechnicalVisit,
  VisitDetail,
  Invoice,
  InvoiceItem,
  CommissionSetting,
  TechnicianCommission,
  DailyAssignment,
  VisitRating,
  ClientRequest,
  TechnicianDailySummary,
  AdminActivity,
  Notification,
  RefreshToken,
  SecurityEvent,
  InventoryMovement,
  SalaryPayment,
  CommissionPayment,
  Expense,
};


