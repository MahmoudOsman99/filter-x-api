
const { Client, TechnicalVisit, Installment, Product, Technician, TechnicianDailySummary, sequelize, Filter, InstallmentPayment, Expense, SalaryPayment, CommissionPayment } = require("../models");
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
      {
        model: InstallmentPayment,
        as: "InstallmentPayments",
      },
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

exports.generateFinancialSummary = async (month) => {
  const start = `${month}-01`;
  const endDate = new Date(`${start}T00:00:00.000Z`);
  endDate.setUTCMonth(endDate.getUTCMonth() + 1);
  const end = endDate.toISOString().slice(0, 10);

  const [visitRows, installmentRows, expenseRows, salaryRows, commissionRows] = await Promise.all([
    TechnicalVisit.findAll({
      attributes: ["paid_amount"],
      where: {
        visit_date: { [Op.gte]: start, [Op.lt]: end },
      },
    }),
    InstallmentPayment.findAll({
      attributes: ["payment_amount"],
      where: {
        payment_date: { [Op.gte]: start, [Op.lt]: end },
        status: "paid",
      },
    }),
    Expense.findAll({
      attributes: ["category", "amount", "status"],
      where: {
        expense_date: { [Op.gte]: start, [Op.lt]: end },
        status: { [Op.in]: ["approved", "paid"] },
      },
    }),
    SalaryPayment.findAll({
      attributes: ["amount"],
      where: {
        paid_at: { [Op.gte]: `${start} 00:00:00`, [Op.lt]: `${end} 00:00:00` },
      },
    }),
    CommissionPayment.findAll({
      attributes: ["amount"],
      where: {
        paid_at: { [Op.gte]: `${start} 00:00:00`, [Op.lt]: `${end} 00:00:00` },
      },
    }),
  ]);

  const sum = (rows, field) =>
    rows.reduce((total, row) => total + Number(row[field] || 0), 0);

  const visitIncome = sum(visitRows, "paid_amount");
  const installmentIncome = sum(installmentRows, "payment_amount");
  const salaryExpenses = sum(salaryRows, "amount");
  const commissionExpenses = sum(commissionRows, "amount");
  const categoryValue = (categoryNames) =>
    expenseRows
      .filter((expense) =>
        categoryNames.includes(String(expense.category || "").toLowerCase())
      )
      .reduce(
        (total, expense) => total + Number(expense.amount || 0),
        0
      );

  const rentExpenses = categoryValue([
    "rent",
    "inventory_rent",
    "rent_for_inventory",
  ]);
  const giftExpenses = categoryValue(["gift", "gifts", "gift_expense"]);
  const invoiceExpenses = categoryValue([
    "invoice",
    "invoices",
    "invoice_expense",
  ]);
  const operationalExpenses = expenseRows
    .filter((expense) => {
      const category = String(expense.category || "").toLowerCase();
      return ![
        "rent",
        "inventory_rent",
        "rent_for_inventory",
        "gift",
        "gifts",
        "gift_expense",
        "invoice",
        "invoices",
        "invoice_expense",
      ].includes(category);
    })
    .reduce(
      (total, expense) => total + Number(expense.amount || 0),
      0
    );

  const expenseBreakdown = {};
  expenseRows.forEach((expense) => {
    expenseBreakdown[expense.category] =
      (expenseBreakdown[expense.category] || 0) + Number(expense.amount || 0);
  });

  const totalExpenses =
    rentExpenses +
    giftExpenses +
    invoiceExpenses +
    operationalExpenses +
    salaryExpenses +
    commissionExpenses;
  const totalIncome = visitIncome + installmentIncome;

  return {
    month,
    period: { start_date: start, end_date: end },
    income: {
      technical_visits: visitIncome,
      installment_payments: installmentIncome,
      total: totalIncome,
    },
    expenses: {
      operational: operationalExpenses,
      salaries: salaryExpenses,
      commissions: commissionExpenses,
      total: totalExpenses,
      by_category: expenseBreakdown,
    },
    discounts: {
      rent: rentExpenses,
      salaries: salaryExpenses,
      gifts: giftExpenses,
      operating: operationalExpenses,
      invoices: invoiceExpenses,
      commissions: commissionExpenses,
      total: totalExpenses,
    },
    profit: totalIncome - totalExpenses,
    net: totalIncome - totalExpenses,
  };
};


