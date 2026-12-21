const { Op } = require("sequelize");
const {
  sequelize,
  ClientFilter,
  FilterCandle,
  CandleType,
  TechnicalVisit,
  VisitDetail,
  Technician,
} = require("../../models");
const AppError = require("../../utils/appError");

function parseDate(value) {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) {
    throw new AppError("Invalid scheduled date", 400);
  }
  return date.toISOString().slice(0, 10);
}

async function createVisitFromDueCandles({
  clientFilterId,
  scheduledDate,
  technicianId = null,
  visitType = "maintenance",
  notes = null,
  candleIds = null,
  userId,
}) {
  return sequelize.transaction(async (transaction) => {
    const clientFilter = await ClientFilter.findByPk(clientFilterId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!clientFilter || !clientFilter.is_active) {
      throw new AppError("Client filter not found", 404);
    }

    const targetDate = parseDate(scheduledDate);
    const candleWhere = {
      client_filter_id: clientFilter.id,
      status: "active",
      next_change_date: { [Op.lte]: targetDate },
    };
    if (Array.isArray(candleIds) && candleIds.length > 0) {
      candleWhere.id = { [Op.in]: candleIds };
    }

    const candles = await FilterCandle.findAll({
      where: candleWhere,
      include: [{ model: CandleType, as: "CandleType", required: false }],
      order: [["stage_number", "ASC"]],
      transaction,
    });
    if (candles.length === 0) {
      throw new AppError("No due candles found for this client filter", 400);
    }

    if (technicianId) {
      const technician = await Technician.findByPk(technicianId, {
        transaction,
      });
      if (!technician || !technician.is_active) {
        throw new AppError("Technician not found or inactive", 400);
      }
    }

    const visit = await TechnicalVisit.create(
      {
        client_id: clientFilter.client_id,
        filter_id: clientFilter.filter_id,
        client_filter_id: clientFilter.id,
        technician_id: technicianId || null,
        responsible_employee_id: userId || null,
        created_by: userId || null,
        visit_date: targetDate,
        visit_type: visitType,
        status: "scheduled",
        notes,
      },
      { transaction }
    );

    for (const candle of candles) {
      const candleType = candle.CandleType;
      await VisitDetail.create(
        {
          visit_id: visit.id,
          client_id: clientFilter.client_id,
          filter_id: clientFilter.filter_id,
          client_filter_id: clientFilter.id,
          filter_candle_id: candle.id,
          technician_id: technicianId || null,
          item_type: "candle",
          item_id: candle.candle_type_id,
          candle_type_id: candle.candle_type_id,
          item_name:
            candleType?.name || `شمعة مرحلة ${candle.stage_number || ""}`,
          quantity: 1,
          unit_price: Number(candleType?.selling_price || 0),
          total_price: 0,
          is_replaced: false,
          execution_status: "planned",
          supply_source: candle.supply_source || "company_stock",
          notes: "مخطط للتغيير",
        },
        { transaction }
      );
    }

    return {
      visit,
      planned_candles_count: candles.length,
    };
  });
}

async function assignVisitTechnician({
  visitId,
  technicianId,
  userId,
}) {
  return sequelize.transaction(async (transaction) => {
    const visit = await TechnicalVisit.findByPk(visitId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!visit) throw new AppError("Visit not found", 404);

    if (technicianId) {
      const technician = await Technician.findByPk(technicianId, {
        transaction,
      });
      if (!technician || !technician.is_active) {
        throw new AppError("Technician not found or inactive", 400);
      }
    }

    await visit.update(
      {
        technician_id: technicianId || null,
        responsible_employee_id:
          visit.responsible_employee_id || userId || null,
        status: "scheduled",
      },
      { transaction }
    );

    return visit;
  });
}

async function bulkAssignVisits({ assignments, userId }) {
  if (!Array.isArray(assignments) || assignments.length === 0) {
    throw new AppError("Assignments list is required", 400);
  }

  return sequelize.transaction(async (transaction) => {
    const updatedIds = [];
    for (const row of assignments) {
      const visit = await TechnicalVisit.findByPk(row.visit_id, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!visit) continue;

      if (row.technician_id) {
        const technician = await Technician.findByPk(row.technician_id, {
          transaction,
        });
        if (!technician || !technician.is_active) {
          throw new AppError(
            `Technician ${row.technician_id} not found or inactive`,
            400
          );
        }
      }

      await visit.update(
        {
          technician_id: row.technician_id || null,
          responsible_employee_id:
            visit.responsible_employee_id || userId || null,
          status: "scheduled",
        },
        { transaction }
      );
      updatedIds.push(visit.id);
    }

    return updatedIds;
  });
}

module.exports = {
  createVisitFromDueCandles,
  assignVisitTechnician,
  bulkAssignVisits,
};
