const { Op } = require('sequelize');

function toDateOnly(input) {
  if (!input) return null;
  const d = new Date(input);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
}

function addMonthsClamped(dateInput, months) {
  const baseStr = toDateOnly(dateInput);
  if (!baseStr) return null;

  const [y, m, day] = baseStr.split('-').map(Number);
  const targetMonthIndex = (m - 1) + Number(months || 0);
  const targetYear = y + Math.floor(targetMonthIndex / 12);
  const normalizedMonth = ((targetMonthIndex % 12) + 12) % 12;

  const lastDayOfTargetMonth = new Date(
    Date.UTC(targetYear, normalizedMonth + 1, 0)
  ).getUTCDate();
  const clampedDay = Math.min(day, lastDayOfTargetMonth);

  return new Date(Date.UTC(targetYear, normalizedMonth, clampedDay))
    .toISOString()
    .slice(0, 10);
}

function diffDays(laterDateStr, earlierDateStr) {
  const a = new Date(`${laterDateStr}T00:00:00Z`);
  const b = new Date(`${earlierDateStr}T00:00:00Z`);
  return Math.floor((a - b) / 86400000);
}

function addDays(dateInput, days) {
  const baseStr = toDateOnly(dateInput);
  if (!baseStr) return null;
  const date = new Date(`${baseStr}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + Number(days || 0));
  return date.toISOString().slice(0, 10);
}

async function resolveClientFilterId(models, clientId, filterId, transaction) {
  const { ClientFilter } = models;
  if (!ClientFilter || !clientId || !filterId) return null;

  const cf = await ClientFilter.findOne({
    where: { client_id: clientId, filter_id: filterId, is_active: true },
    order: [['id', 'DESC']],
    transaction,
  });

  return cf ? cf.id : null;
}

/**
 * مزامنة سجل شمع العميل عند اعتماد زيارة مكتملة.
 * يدعم الزيارات المسبقة (Backdated) دون أن تطغى زيارة أقدم على تاريخ أحدث.
 */
async function syncClientFilterCandleOnApproval({
  models,
  visit,
  detail,
  candleType,
  transaction,
}) {
  const FilterCandleModel = models.FilterCandle || models.ClientFilterCandle;
  if (!FilterCandleModel || !detail.is_replaced || !detail.candle_type_id) {
    return null;
  }

  const changedDateStr =
    toDateOnly(detail.last_changed_date) ||
    toDateOnly(visit.visit_date) ||
    toDateOnly(new Date());
  const resolvedClientFilterId =
    visit.client_filter_id ||
    (await resolveClientFilterId(models, visit.client_id, visit.filter_id, transaction));
  if (!resolvedClientFilterId) return null;

  let record = detail.filter_candle_id
    ? await FilterCandleModel.findByPk(detail.filter_candle_id, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      })
    : await FilterCandleModel.findOne({
        where: {
          client_filter_id: resolvedClientFilterId,
          candle_type_id: detail.candle_type_id,
        },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

  if (!record) {
    record = await FilterCandleModel.create(
      {
        client_filter_id: resolvedClientFilterId,
        candle_type_id: detail.candle_type_id,
        stage_number: candleType?.position || 1,
        status: "active",
      },
      { transaction }
    );
  }

  const months =
    record.custom_replacement_months ??
    candleType?.replacement_months ??
    3;
  const days =
    record.custom_replacement_days ??
    Math.round(Number(months) * 30);
  const computedNextDate =
    record.custom_replacement_days != null
      ? addDays(changedDateStr, days)
      : addMonthsClamped(changedDateStr, months);

  const currentLast = toDateOnly(record.last_replaced_at);
  const isLatestChange = !currentLast || changedDateStr >= currentLast;

  if (isLatestChange) {
    const isEarly = currentLast && computedNextDate < record.next_change_date;
    await record.update(
      {
        last_replaced_at: changedDateStr,
        next_change_date: computedNextDate,
        last_visit_id: visit.id,
        last_visit_detail_id: detail.id,
        replaced_by_type: "technician",
        replaced_by_user_id: visit.reviewed_by || visit.created_by || null,
        change_reason: detail.is_extra ? "other" : "scheduled",
        is_early_replacement: Boolean(isEarly),
        replacement_count: Number(record.replacement_count || 0) + Number(detail.quantity || 1),
        status: "active",
      },
      { transaction }
    );
  }

  if (detail.update) {
    await detail.update(
      {
        filter_candle_id: record.id,
        last_changed_date: changedDateStr,
        next_replace_date: isLatestChange
          ? computedNextDate
          : record.next_change_date,
      },
      { transaction }
    );
  }

  return record;
}

/**
 * تجميع الشمع المستحق حسب فلتر العميل.
 * مع إرفاق آخر زيارة مكتملة وما تم تغييره فيها.
 */
async function buildDueCandlesGrouped(models, filters = {}) {
  const {
    FilterCandle,
    ClientFilter,
    Client,
    Filter,
    CandleType,
    TechnicalVisit,
    VisitDetail,
  } = models;

  const todayStr = toDateOnly(new Date());
  const referenceDate =
    (filters.asOf ? toDateOnly(filters.asOf) : null) || todayStr;
  const includeFuture = Boolean(filters.includeFuture);
  const daysAhead = Math.max(0, Number(filters.daysAhead || 0));
  const futureLimitDate = includeFuture
    ? addDays(referenceDate, daysAhead)
    : referenceDate;
  const fromDate = filters.fromDate ? toDateOnly(filters.fromDate) : null;
  const toDate = filters.toDate ? toDateOnly(filters.toDate) : null;
  const statusFilter = (filters.status || 'due_and_overdue').toLowerCase();

  const whereCandle = { status: "active" };
  if (fromDate && toDate) {
    whereCandle.next_change_date = { [Op.between]: [fromDate, toDate] };
  } else if (fromDate) {
    whereCandle.next_change_date = { [Op.gte]: fromDate };
  } else if (toDate) {
    whereCandle.next_change_date = { [Op.lte]: toDate };
  } else if (statusFilter === 'upcoming') {
    whereCandle.next_change_date = {
      [Op.gt]: referenceDate,
      [Op.lte]: futureLimitDate,
    };
  } else if (statusFilter !== 'all') {
    whereCandle.next_change_date = { [Op.lte]: futureLimitDate };
  }

  const rows = await FilterCandle.findAll({
    where: whereCandle,
    include: [
      {
        model: ClientFilter,
        as: "ClientFilter",
        required: true,
        include: [
          {
            model: Client,
            as: "Client",
            attributes: ["id", "name", "phone", "address"],
            required: true,
          },
          {
            model: Filter,
            as: "Filter",
            attributes: ["id", "name", "stages_count"],
            required: false,
          },
        ],
      },
      {
        model: CandleType,
        as: "CandleType",
        attributes: ['id', 'name', 'position', 'replacement_months', 'selling_price'],
        required: false,
      },
    ],
    order: [['next_change_date', 'ASC'], ['id', 'ASC']],
  });

  const groupsMap = new Map();

  for (const r of rows) {
    const nextDate = toDateOnly(r.next_change_date);
    if (!nextDate) continue;

    let dueStatus = 'upcoming';
    let daysDiff = 0;

    if (nextDate < referenceDate) {
      dueStatus = 'overdue';
      daysDiff = diffDays(referenceDate, nextDate);
    } else if (nextDate === referenceDate) {
      dueStatus = 'due_today';
      daysDiff = 0;
    } else {
      dueStatus = 'upcoming';
      daysDiff = -diffDays(nextDate, referenceDate);
    }

    if (statusFilter === 'overdue' && dueStatus !== 'overdue') continue;
    if (statusFilter === 'due_today' && dueStatus !== 'due_today') continue;
    if (statusFilter === 'upcoming' && dueStatus !== 'upcoming') continue;
    if (
      statusFilter === 'due_and_overdue' &&
      dueStatus !== 'overdue' &&
      dueStatus !== 'due_today' &&
      !(includeFuture && dueStatus === 'upcoming')
    ) {
      continue;
    }

    const clientFilter = r.ClientFilter;
    const client = clientFilter?.Client;
    const filter = clientFilter?.Filter;
    const key = `${clientFilter?.id ?? 0}_${client?.id ?? 0}`;
    if (!groupsMap.has(key)) {
      groupsMap.set(key, {
        client_filter_id: clientFilter?.id || null,
        client_id: client?.id || null,
        filter_id: filter?.id || null,
        client_name: client?.name || '',
        client_phone: client?.phone || null,
        filter_name: filter?.name || '',
        stages_count: filter?.stages_count ?? null,
        earliest_next_change_date: nextDate,
        overdue_count: 0,
        due_today_count: 0,
        upcoming_count: 0,
        estimated_items_total: 0,
        active_visit_id: null,
        active_visit_status: null,
        assigned_technician_id: null,
        last_visit: null,
        candles: [],
      });
    }

    const g = groupsMap.get(key);
    const unitPrice = Number(r.CandleType?.selling_price ?? 0);

    if (nextDate < g.earliest_next_change_date) {
      g.earliest_next_change_date = nextDate;
    }
    if (dueStatus === 'overdue') g.overdue_count += 1;
    else if (dueStatus === 'due_today') g.due_today_count += 1;
    else g.upcoming_count += 1;

    g.estimated_items_total += unitPrice;

    g.candles.push({
      client_filter_candle_id: r.id,
      candle_type_id: r.candle_type_id,
      stage_number: r.stage_number ?? r.CandleType?.position ?? 0,
      candle_name: r.CandleType?.name || '',
      replacement_months:
        r.custom_replacement_months ?? r.CandleType?.replacement_months ?? null,
      unit_price: unitPrice,
      last_replaced_at: toDateOnly(r.last_replaced_at),
      next_change_date: nextDate,
      due_status: dueStatus,
      days_diff: daysDiff,
    });
  }

  for (const g of groupsMap.values()) {
    const activeVisit = await TechnicalVisit.findOne({
      where: {
        client_filter_id: g.client_filter_id,
        status: {
          [Op.in]: [
            'scheduled',
            'in_progress',
            'rescheduled',
            'pending_review',
            'needs_revision',
          ],
        },
      },
      order: [['visit_date', 'DESC'], ['id', 'DESC']],
    });

    if (activeVisit) {
      g.active_visit_id = activeVisit.id;
      g.active_visit_status = activeVisit.status;
      g.assigned_technician_id = activeVisit.technician_id;
    }

    const lastVisit = await TechnicalVisit.findOne({
      where: {
        client_filter_id: g.client_filter_id,
        status: 'completed',
      },
      order: [['visit_date', 'DESC'], ['id', 'DESC']],
      include: VisitDetail ? [{ model: VisitDetail }] : [],
    });

    if (lastVisit) {
      const details = lastVisit.VisitDetails || [];
      g.last_visit = {
        id: lastVisit.id,
        visit_date: toDateOnly(lastVisit.visit_date),
        notes: lastVisit.notes,
        changed_candles: details
          .filter((d) => d.item_type === 'candle' && d.is_replaced)
          .map((d) => d.item_name),
        changed_spare_parts: details
          .filter((d) => d.item_type === 'spare_part' && d.is_replaced)
          .map((d) => d.item_name),
      };
    }
  }

  return Array.from(groupsMap.values());
}

module.exports = {
  toDateOnly,
  addMonthsClamped,
  addDays,
  resolveClientFilterId,
  syncClientFilterCandleOnApproval,
  buildDueCandlesGrouped,
};