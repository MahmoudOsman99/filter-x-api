
const { Client, TechnicalVisit, Installment, Product, Technician, TechnicianDailySummary, sequelize, Filter, InstallmentPayment } = require("../models");
const AppError = require("../utils/appError");
const catchAsync = require("../utils/catchAsync");
const { Op } = require("sequelize");

// Generate various reports, with basic aggregations, with more complex reports to be handled in the service layer
// with pagination, filtering, and sorting as needed.
exports.generateClientReport = async () => {

  // Fetch clients with their related technical visits and installments with pagination, filtering, and sorting as needed.
  const clients = await Client.findAll({
    include: [{ model: TechnicalVisit }, { model: Installment }],
  });
  // console.log('clients...', clients);

  // Basic aggregation for demonstration
  const reportData = clients.map((client) => ({
    id: client.id,
    card_number: client.cardNumber,
    name: client.name,
    phone: client.phone,
    address: client.address,
    client_grade: client.client_grade,
    is_active_for_visits: client.is_active_for_visits,
    registration_date: client.registration_date,
    total_spent_technical_visit: client.TechnicalVisits ? client.TechnicalVisits.reduce((acc, visit) => acc + parseFloat(visit.total_cost || 0), 0) : 0,
    total_visits: client.TechnicalVisits ? client.TechnicalVisits.length : 0,
    total_installments: client.Installments ? client.Installments.length : 0,
    total_paid_installments: client.Installments ? client.Installments.reduce((acc, inst) => acc + parseFloat(inst.paid_amount || 0), 0) : 0,
    total_remaining_installment_amount: client.Installments ? client.Installments.reduce((acc, inst) => acc + parseFloat(inst.remaining_amount || 0), 0) : 0,
    total_active_installments: client.Installments ? client.Installments.filter(inst => inst.status === 'active').length : 0,
    total_completed_installments: client.Installments ? client.Installments.filter(inst => inst.status === 'completed').length : 0,

  }));
  return reportData;
};

exports.generateTechnicianPerformanceReport = async (startDate, endDate) => {
  // console.log('startDate, endDate', startDate, endDate);
  // Fetch technician daily summaries within the date range
  const summaries = await TechnicianDailySummary.findAll({
    // where: {
    //   summary_date: {
    //     [Op.between]: [startDate, endDate],
    //   },
    // },
    include: [{ model: Technician, attributes: { exclude: ['created_at', 'updated_at', 'salary', 'user_id'] } }],
  });
  // console.log('summaries...', summaries);

  // Basic aggregation for demonstration
  const reportData = summaries.map((summary) => ({
    date: summary.summary_date,
    total_assignments: summary.total_assignments,
    completed_assignments: summary.completed_assignments,
    total_collected: parseFloat(summary.total_collected),
    total_commission: parseFloat(summary.total_commission),
    average_rating: summary.average_rating,
    notes: summary.notes,
    technician: summary.Technician ? summary.Technician : 'N/A',
  }));

  return reportData;
};

exports.generateInstallmentReport = async () => {
  const installments = await Installment.findAll({
    include: [
      { model: Client },
      { model: Product },
      { model: Filter },
      { model: TechnicalVisit },
      { model: Filter },
      { model: InstallmentPayment },
    ],
  });

  const reportData = installments.map((installment) => ({
    id: installment.id,
    client_name: installment.Client ? installment.Client.name : null,
    client_card_number: installment.Client ? installment.Client.cardNumber : null,
    product_name: installment.Product ? installment.Product.name : null,
    product_id: installment.Product ? installment.Product.id : null,
    filter_name: installment.Filter ? installment.Filter.name : null,
    filter_id: installment.Filter ? installment.Filter.id : null,
    technical_visit_id: installment.technical_visit_id,
    installment_type: installment.installment_type,
    selling_price: parseFloat(installment.selling_price),
    total_amount: parseFloat(installment.total_amount),
    paid_amount: installment.InstallmentPayments ? installment.InstallmentPayments.reduce((acc, payment) => acc + parseFloat(payment.payment_amount || 0), 0) : 0,
    remaining_amount: parseFloat(installment.remaining_amount),
    status: installment.status,
    start_date: installment.start_date,
    end_date: installment.end_date,
    payments_history: installment.InstallmentPayments ? installment.InstallmentPayments.map(payment => ({
      id: payment.id,
      payment_date: payment.payment_date,
      payment_method: payment.payment_method,
      payment_amount: parseFloat(payment.payment_amount),
      notes: payment.notes,
    })) : [],
  }));

  return reportData;
};

exports.generateStockReport = async () => {
  const products = await Product.findAll();

  const reportData = products.map((product) => ({
    id: product.id,
    name: product.name,
    category: product.category,
    current_stock: product.current_stock,
    minimum_stock: product.minimum_stock,
    selling_price: parseFloat(product.selling_price),
    purchase_price: parseFloat(product.purchase_price),
    stock_value_selling: product.current_stock * parseFloat(product.selling_price),
    stock_value_purchase: product.current_stock * parseFloat(product.purchase_price),
    needs_restock: product.current_stock <= product.minimum_stock,
  }));

  return reportData;
};


