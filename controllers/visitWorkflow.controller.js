const db = require("../models");
const catchAsync = require("../utils/catchAsync");
const {
  submitVisitForReview,
} = require("../services/technicalVisits/visitSubmission.service");
const {
  approveVisit,
} = require("../services/technicalVisits/visitApproval.service");

const {
  TechnicalVisit,
  VisitDetail,
  CandleType,
  SparePart,
  Client,
  Filter,
  Technician,
  User,
  sequelize,
} = db;

const visitIncludes = [
  { model: Client, attributes: ["id", "name", "card_number", "phone", "phone2", "address"] },
  { model: Filter, attributes: { exclude: ["purchase_price"] } },
  { model: Technician, attributes: ["id", "name", "phone"] },
  { model: VisitDetail, include: [{ model: CandleType }, { model: SparePart }] },
  { model: User, as: "ResponsibleEmployee", attributes: ["id", "full_name"] },
  { model: User, as: "CreatedBy", attributes: ["id", "full_name"] },
];

exports.submitVisitForReview = catchAsync(async (req, res, next) => {
  const transaction = await sequelize.transaction();
  try {
    await submitVisitForReview({
      visitId: req.params.id,
      payload: req.body,
      userId: req.user.id,
      transaction,
    });
    await transaction.commit();

    const updated = await TechnicalVisit.findByPk(req.params.id, {
      include: visitIncludes,
    });
    res.status(200).json({ status: "success", data: updated });
  } catch (error) {
    await transaction.rollback();
    next(error);
  }
});

exports.reviewAndApproveVisit = catchAsync(async (req, res, next) => {
  const transaction = await sequelize.transaction();
  try {
    await approveVisit({
      visitId: req.params.id,
      payload: req.body,
      userId: req.user.id,
      transaction,
    });
    await transaction.commit();

    const updated = await TechnicalVisit.findByPk(req.params.id, {
      include: visitIncludes,
    });
    res.status(200).json({ status: "success", data: updated });
  } catch (error) {
    await transaction.rollback();
    next(error);
  }
});
