'use strict';

const sequelize = require('../config/database');

// Import models
const Governorate = require('./governorate.model');
const Supplier = require('./supplier.model');
const User = require('./user.model');
const Technician = require('./technician.model');
const Client = require('./client.model');
const ClientContractDetails = require('./clientContract.model');
const ClientFilter = require('./clientFilter.model');
const FilterCandle = require('./filterCandle.model');
const FilterGiftCandle = require('./filterGiftCandle.model');
const VisitAttachment = require('./visitAttachment.model');
const Filter = require('./filter.model');
const CandleType = require('./candleType.model');
const SparePart = require('./sparePart.model');
const Product = require('./product.model');
const Warehouse = require('./warehouse.model');
const InventoryStock = require('./inventoryStock.model');
const PurchaseReceipt = require('./purchaseReceipt.model');
const PurchaseReceiptItem = require('./purchaseReceiptItem.model');
const Installment = require('./installment.model');
const InstallmentPayment = require('./installmentPayment.model');
const TechnicalVisit = require('./technicalVisit.model');
const VisitDetail = require('./visitDetail.model');
const Invoice = require('./invoice.model');
const InvoiceItem = require('./invoiceItem.model');
const CommissionSetting = require('./commissionSetting.model');
const TechnicianCommission = require('./technicianCommission.model');
const DailyAssignment = require('./dailyAssignment.model');
const VisitRating = require('./visitRating.model');
const ClientRequest = require('./clientRequest.model');
const TechnicianDailySummary = require('./technicianDailySummary.model');
const AdminActivity = require('./adminActivity.model');
const Notification = require('./notification.model');
const RefreshToken = require('./refreshToken.model');
const SecurityEvent = require('./securityEvent.model');
const InventoryMovement = require('./inventoryMovement.model');
const SalaryPayment = require('./salaryPayment.model');
const CommissionPayment = require('./commissionPayment.model');
const Expense = require('./expense.model');

// Define Associations (Single Source of Truth)

// Governorate
Governorate.hasMany(User, { foreignKey: 'governorate_id' });
Governorate.hasMany(Technician, { foreignKey: 'governorate_id' });
Governorate.hasMany(Client, { foreignKey: 'governorate_id' });
Governorate.hasMany(Supplier, { foreignKey: 'governorate_id' });


// Supplier
Supplier.hasMany(Filter, { foreignKey: 'supplier_id' });
Supplier.hasMany(CandleType, { foreignKey: 'supplier_id' });
Supplier.hasMany(SparePart, { foreignKey: 'supplier_id' });
Supplier.hasMany(Product, { foreignKey: 'supplier_id' });
Supplier.hasMany(PurchaseReceipt, { foreignKey: 'supplier_id', as: 'PurchaseReceipts' });

// User
User.hasMany(Installment, { foreignKey: 'created_by' });
User.hasMany(TechnicalVisit, { foreignKey: 'responsible_employee_id', as: 'ResponsibleForVisits' });
User.hasMany(TechnicalVisit, { foreignKey: 'created_by', as: 'CreatedVisits' });
User.hasMany(Invoice, { foreignKey: 'created_by' });
User.hasMany(InstallmentPayment, { foreignKey: 'employee_id' });
User.hasMany(DailyAssignment, { foreignKey: 'created_by' });
User.hasMany(AdminActivity, { foreignKey: 'admin_id', as: 'AdminActivities' });
User.hasMany(Notification, { foreignKey: 'user_id' });
User.hasMany(RefreshToken, { foreignKey: 'user_id' });
User.hasMany(SecurityEvent, { foreignKey: 'user_id', as: 'SecurityEvents' });
User.hasMany(SecurityEvent, { foreignKey: 'resolved_by', as: 'ResolvedSecurityEvents' });
User.hasMany(InventoryMovement, { foreignKey: 'user_id', as: 'InventoryMovements' });
User.hasMany(SalaryPayment, { foreignKey: 'user_id', as: 'SalaryPayments' });
User.hasMany(CommissionPayment, { foreignKey: 'paid_by', as: 'CommissionPaymentsMade' });
User.hasMany(PurchaseReceipt, { foreignKey: 'received_by_user_id', as: 'ReceivedPurchaseReceipts' });
User.hasMany(VisitAttachment, { foreignKey: 'uploaded_by', as: 'UploadedVisitAttachments' });

// AdminActivity & Notification
AdminActivity.belongsTo(User, { foreignKey: 'admin_id', as: 'Admin' });
Notification.belongsTo(User, { foreignKey: 'user_id' });

// Technician
Technician.hasMany(TechnicalVisit, { foreignKey: 'technician_id' });
Technician.hasMany(TechnicianCommission, { foreignKey: 'technician_id' });
Technician.hasMany(DailyAssignment, { foreignKey: 'technician_id' });
Technician.hasMany(VisitRating, { foreignKey: 'technician_id' });
Technician.hasMany(ClientRequest, { foreignKey: 'assigned_technician_id' });
Technician.hasMany(TechnicianDailySummary, { foreignKey: 'technician_id' });
Technician.hasMany(Expense, { foreignKey: 'technician_id', as: 'Expenses' });

// Client & Contract
Client.hasMany(Installment, { foreignKey: 'client_id' });
Client.hasMany(TechnicalVisit, { foreignKey: 'client_id' });
Client.hasMany(Invoice, { foreignKey: 'client_id' });
Client.hasMany(DailyAssignment, { foreignKey: 'client_id' });
Client.hasMany(VisitRating, { foreignKey: 'client_id' });
Client.hasMany(ClientRequest, { foreignKey: 'client_id' });
Client.hasMany(ClientContractDetails, { foreignKey: 'client_id' });
ClientContractDetails.belongsTo(Client, { foreignKey: 'client_id' });

// ClientFilter, FilterCandle & FilterGiftCandle
Client.hasMany(ClientFilter, { foreignKey: 'client_id', as: 'ClientFilters' });
ClientFilter.belongsTo(Client, { foreignKey: 'client_id', as: 'Client' });

Filter.hasMany(ClientFilter, { foreignKey: 'filter_id', as: 'ClientFilters' });
ClientFilter.belongsTo(Filter, { foreignKey: 'filter_id', as: 'Filter' });

ClientFilter.hasMany(FilterCandle, { foreignKey: 'client_filter_id', as: 'Candles' });
FilterCandle.belongsTo(ClientFilter, { foreignKey: 'client_filter_id', as: 'ClientFilter' });

ClientFilter.hasMany(FilterGiftCandle, { foreignKey: 'client_filter_id', as: 'GiftCandles' });
FilterGiftCandle.belongsTo(ClientFilter, { foreignKey: 'client_filter_id', as: 'ClientFilter' });

CandleType.hasMany(FilterCandle, { foreignKey: 'candle_type_id', as: 'FilterCandles' });
FilterCandle.belongsTo(CandleType, { foreignKey: 'candle_type_id', as: 'CandleType' });

CandleType.hasMany(FilterGiftCandle, { foreignKey: 'candle_type_id', as: 'GiftCandles' });
FilterGiftCandle.belongsTo(CandleType, { foreignKey: 'candle_type_id', as: 'CandleType' });

TechnicalVisit.hasMany(FilterCandle, { foreignKey: 'last_visit_id', as: 'UpdatedFilterCandles' });
FilterCandle.belongsTo(TechnicalVisit, { foreignKey: 'last_visit_id', as: 'LastVisit' });

VisitDetail.hasMany(FilterCandle, { foreignKey: 'last_visit_detail_id', as: 'ReplacedCandles' });
FilterCandle.belongsTo(VisitDetail, { foreignKey: 'last_visit_detail_id', as: 'LastVisitDetail' });

User.hasMany(FilterCandle, { foreignKey: 'replaced_by_user_id', as: 'ReplacedFilterCandles' });
FilterCandle.belongsTo(User, { foreignKey: 'replaced_by_user_id', as: 'ReplacedByUser' });

// Filter
Filter.hasMany(TechnicalVisit, { foreignKey: 'filter_id' });

// Warehouses, InventoryStock & PurchaseReceipts
Warehouse.hasMany(InventoryStock, { foreignKey: 'warehouse_id', as: 'Stocks' });
InventoryStock.belongsTo(Warehouse, { foreignKey: 'warehouse_id', as: 'Warehouse' });

Warehouse.hasMany(PurchaseReceipt, { foreignKey: 'warehouse_id', as: 'PurchaseReceipts' });
PurchaseReceipt.belongsTo(Warehouse, { foreignKey: 'warehouse_id', as: 'Warehouse' });
PurchaseReceipt.belongsTo(Supplier, { foreignKey: 'supplier_id', as: 'Supplier' });
PurchaseReceipt.belongsTo(User, { foreignKey: 'received_by_user_id', as: 'ReceivedBy' });

PurchaseReceipt.hasMany(PurchaseReceiptItem, { foreignKey: 'purchase_receipt_id', as: 'Items' });
PurchaseReceiptItem.belongsTo(PurchaseReceipt, { foreignKey: 'purchase_receipt_id', as: 'Receipt' });

// Installment

Installment.hasMany(InstallmentPayment, { foreignKey: 'installment_id', as: 'InstallmentPayments' });
Installment.hasMany(DailyAssignment, { foreignKey: 'installment_id' });

// TechnicalVisit & ClientFilter linkage
TechnicalVisit.belongsTo(ClientFilter, { foreignKey: 'client_filter_id', as: 'ClientFilter' });
ClientFilter.hasMany(TechnicalVisit, { foreignKey: 'client_filter_id', as: 'TechnicalVisits' });

TechnicalVisit.hasMany(VisitDetail, { foreignKey: 'visit_id' });
TechnicalVisit.hasMany(Invoice, { foreignKey: 'technical_visit_id' });
TechnicalVisit.hasMany(TechnicianCommission, { foreignKey: 'visit_id' });
TechnicalVisit.hasMany(DailyAssignment, { foreignKey: 'visit_id' });
TechnicalVisit.hasOne(VisitRating, { foreignKey: 'visit_id' });
TechnicalVisit.hasMany(ClientRequest, { foreignKey: 'visit_id' });
TechnicalVisit.hasMany(VisitAttachment, { foreignKey: 'visit_id', as: 'Attachments' });

// DailyAssignment linkage
DailyAssignment.belongsTo(ClientFilter, { foreignKey: 'client_filter_id', as: 'ClientFilter' });
ClientFilter.hasMany(DailyAssignment, { foreignKey: 'client_filter_id', as: 'DailyAssignments' });
DailyAssignment.hasMany(VisitAttachment, { foreignKey: 'assignment_id', as: 'Attachments' });

// VisitAttachment
VisitAttachment.belongsTo(TechnicalVisit, { foreignKey: 'visit_id', as: 'TechnicalVisit' });
VisitAttachment.belongsTo(DailyAssignment, { foreignKey: 'assignment_id', as: 'DailyAssignment' });
VisitAttachment.belongsTo(User, { foreignKey: 'uploaded_by', as: 'UploadedBy' });

// VisitDetail
VisitDetail.belongsTo(SparePart, { foreignKey: 'spare_part_id' });
VisitDetail.belongsTo(Product, { foreignKey: 'product_id' });
VisitDetail.belongsTo(FilterCandle, { foreignKey: 'filter_candle_id', as: 'FilterCandle' });

// CandleType, SparePart, Product
CandleType.hasMany(VisitDetail, { foreignKey: 'candle_type_id' });
SparePart.hasMany(VisitDetail, { foreignKey: 'spare_part_id' });
Product.hasMany(VisitDetail, { foreignKey: 'product_id' });
Product.hasMany(Installment, { foreignKey: 'product_id' });

// Invoice & InvoiceItem
Invoice.hasMany(InvoiceItem, { foreignKey: 'invoice_id' });
Product.hasMany(InvoiceItem, {
  foreignKey: 'item_id',
  constraints: false,
  scope: { item_type: 'product' },
});

// InventoryMovements, DailyAssignment review, CommissionPayment
InventoryMovement.belongsTo(User, { foreignKey: 'user_id', as: 'User' });
InventoryMovement.belongsTo(TechnicalVisit, { foreignKey: 'technical_visit_id', as: 'TechnicalVisit' });
InventoryMovement.belongsTo(VisitDetail, { foreignKey: 'visit_detail_id', as: 'VisitDetail' });

DailyAssignment.belongsTo(User, { foreignKey: 'reviewed_by', as: 'ReviewedBy' });
TechnicianCommission.hasMany(CommissionPayment, { foreignKey: 'commission_id', as: 'Payments' });

const syncDatabase = async () => {
  try {
    await sequelize.authenticate();
    console.log('Connection to the database has been established successfully.');

    if (process.env.DB_SYNC_ALTER === 'true') {
      await sequelize.sync({ alter: true });
      console.log('Database schema synced with alter: true.');
    } else {
      console.log('Using Sequelize migrations for schema management (alter disabled).');
    }
  } catch (error) {
    console.error('Unable to connect to the database:', error);
    throw error;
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
  ClientContractDetails,
  ClientFilter,
  FilterCandle,
  FilterGiftCandle,
  VisitAttachment,
  Filter,
  CandleType,
  SparePart,
  Product,
  Warehouse,
  InventoryStock,
  PurchaseReceipt,
  PurchaseReceiptItem,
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