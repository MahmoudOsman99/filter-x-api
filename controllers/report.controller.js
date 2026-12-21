const catchAsync = require("../utils/catchAsync");
const AppError = require("../utils/appError");
const reportService = require("../services/report.service");

exports.generateClientReport = catchAsync(async (req, res, next) => {
  console.log('report...');
  const report = await reportService.generateClientReport();
  console.log('report...', report);
  res.status(200).json({
    status: "success",
    data: report,
  });
});

exports.generateTechnicianPerformanceReport = catchAsync(
  async (req, res, next) => {
    let { startDate, endDate } = req.query;
    if (!startDate || !endDate) {
      // set start date to first day of Appril 2020
      startDate = new Date("2020-04-01");
      endDate = new Date();
      //return next(
      //   new AppError(
      //     "Please provide startDate and endDate for the report.",
      //     400
      //   )
      // );
    }

    
    const report = await reportService.generateTechnicianPerformanceReport(
      startDate,
      endDate
    );
    res.status(200).json({
      status: "success",
      data: {
        report,
      },
    });
  }
);

exports.generateInstallmentReport = catchAsync(async (req, res, next) => {
  const report = await reportService.generateInstallmentReport();
  res.status(200).json({
    status: "success",
    data: {
      report,
    },
  });
});

exports.generateStockReport = catchAsync(async (req, res, next) => {
  const report = await reportService.generateStockReport();
  res.status(200).json({
    status: "success",
    data: {
      report,
    },
  });
});

exports.generateFinancialSummary = catchAsync(async (req, res) => {
  const month = req.query.month || new Date().toISOString().slice(0, 7);
  if (!/^\d{4}-\d{2}$/.test(month) || Number(month.slice(5, 7)) < 1 || Number(month.slice(5, 7)) > 12) {
    throw new AppError("Month must use YYYY-MM format", 400);
  }
  const report = await reportService.generateFinancialSummary(month);
  res.status(200).json({
    status: "success",
    data: report,
  });
});
