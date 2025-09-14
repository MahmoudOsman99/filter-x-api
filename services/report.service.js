
const { Client, TechnicalVisit, Installment, Product, Technician, TechnicianDailySummary, sequelize } = require("../models");
const AppError = require("../utils/appError");
const catchAsync = require("../utils/catchAsync");
const { Op } = require("sequelize");

exports.generateClientReport = catchAsync(async () => {
  const clients = await Client.findAll({
    include: [{ model: TechnicalVisit }, { model: Installment }],
  });

  // Basic aggregation for demonstration
  const reportData = clients.map((client) => ({
    id: client.id,
    full_name: client.full_name,
    phone: client.phone,
    address: client.address,
    total_visits: client.TechnicalVisits ? client.TechnicalVisits.length : 0,
    total_installments: client.Installments ? client.Installments.length : 0,
    total_paid_installments: client.Installments ? client.Installments.filter(inst => inst.status === 'completed').length : 0,
    total_remaining_installment_amount: client.Installments ? client.Installments.reduce((acc, inst) => acc + parseFloat(inst.remaining_amount), 0) : 0,
  }));

  return reportData;
});

exports.generateTechnicianPerformanceReport = catchAsync(async (startDate, endDate) => {
  const summaries = await TechnicianDailySummary.findAll({
    where: {
      summary_date: {
        [Op.between]: [startDate, endDate],
      },
    },
    include: [{ model: Technician }],
  });

  const reportData = summaries.map((summary) => ({
    date: summary.summary_date,
    technician_name: summary.Technician ? summary.Technician.full_name : 'N/A',
    total_assignments: summary.total_assignments,
    completed_assignments: summary.completed_assignments,
    total_collected: parseFloat(summary.total_collected),
    total_commission: parseFloat(summary.total_commission),
    average_rating: summary.average_rating,
  }));

  return reportData;
});

exports.generateInstallmentReport = catchAsync(async () => {
  const installments = await Installment.findAll({
    include: [{ model: Client }, { model: Product }],
  });

  const reportData = installments.map((installment) => ({
    id: installment.id,
    client_name: installment.Client ? installment.Client.full_name : 'N/A',
    product_name: installment.Product ? installment.Product.name : 'N/A',
    total_amount: parseFloat(installment.total_amount),
    paid_amount: parseFloat(installment.paid_amount),
    remaining_amount: parseFloat(installment.remaining_amount),
    status: installment.status,
    start_date: installment.start_date,
    end_date: installment.end_date,
  }));

  return reportData;
});

exports.generateStockReport = catchAsync(async () => {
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
});


