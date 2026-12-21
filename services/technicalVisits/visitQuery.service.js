const { Op } = require("sequelize");

function getTechnicianWhere(query, user) {
  if (query.scope === "mine" && user?.technician_id) {
    return Number(user.technician_id);
  }
  if (query.technician_id) {
    return Number(query.technician_id);
  }
  return null;
}

function addDateRange(where, query) {
  if (!query.from_date && !query.to_date) return;

  where.visit_date = {};
  if (query.from_date) where.visit_date[Op.gte] = query.from_date;
  if (query.to_date) where.visit_date[Op.lte] = query.to_date;
}

function buildStatusWhere(status, query, user) {
  const where = { status };
  const technicianId = getTechnicianWhere(query, user);

  if (technicianId) where.technician_id = technicianId;
  if (query.client_id) where.client_id = Number(query.client_id);
  if (query.filter_id) where.filter_id = Number(query.filter_id);
  if (query.visit_type) where.visit_type = query.visit_type;
  addDateRange(where, query);

  return where;
}

function buildPagination(query) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
  return { page, limit, offset: (page - 1) * limit };
}

async function getVisitsByStatus({
  status,
  query = {},
  user,
  TechnicalVisit,
  includes,
}) {
  const where = buildStatusWhere(status, query, user);
  const pagination = buildPagination(query);
  const { count, rows } = await TechnicalVisit.findAndCountAll({
    where,
    include: includes,
    order: [["visit_date", "DESC"], ["id", "DESC"]],
    limit: pagination.limit,
    offset: pagination.offset,
    distinct: true,
  });

  return {
    rows,
    count,
    page: pagination.page,
    limit: pagination.limit,
  };
}

module.exports = {
  buildStatusWhere,
  buildPagination,
  getVisitsByStatus,
};
