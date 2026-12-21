const {
  TechnicalVisit,
  Technician,
  DailyAssignment,
  VisitDetail,
  TechnicianCommission,
} = require("../../models");
const AppError = require("../../utils/appError");

async function reassignVisitTechnician(visitId, newTechnicianId, userId) {
  return TechnicalVisit.sequelize.transaction(async (transaction) => {
    const visit = await TechnicalVisit.findByPk(visitId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!visit) throw new AppError("Visit not found", 404);

    const newTech = await Technician.findByPk(newTechnicianId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!newTech || !newTech.is_active) {
      throw new AppError("Target technician is invalid or inactive", 400);
    }

    const oldTechId = visit.technician_id;
    await visit.update({ technician_id: newTech.id }, { transaction });
    await DailyAssignment.update(
      { technician_id: newTech.id, updated_by: userId },
      { where: { visit_id: visit.id }, transaction }
    );
    await VisitDetail.update(
      { technician_id: newTech.id },
      { where: { visit_id: visit.id }, transaction }
    );

    const visitDetails = await VisitDetail.findAll({
      where: { visit_id: visit.id },
      attributes: ["id"],
      transaction,
    });
    const unpaidCommissions = await TechnicianCommission.findAll({
      where: {
        visit_details_id: visitDetails.map((detail) => detail.id),
        is_paid: false,
      },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (unpaidCommissions.length > 0) {
      const total = unpaidCommissions.reduce(
        (sum, commission) => sum + Number(commission.commission_amount || 0),
        0
      );
      const oldTech = await Technician.findByPk(oldTechId, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (oldTech) {
        await oldTech.update(
          {
            total_commission: Math.max(
              0,
              Number(oldTech.total_commission || 0) - total
            ),
          },
          { transaction }
        );
      }
      await newTech.update(
        {
          total_commission: Number(newTech.total_commission || 0) + total,
        },
        { transaction }
      );
      await TechnicianCommission.update(
        { technician_id: newTech.id },
        { where: { id: unpaidCommissions.map((item) => item.id) }, transaction }
      );
    }

    return visit;
  });
}

module.exports = {
  reassignVisitTechnician,
};
