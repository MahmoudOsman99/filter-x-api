'use strict';

const { Op } = require('sequelize');
const {
  Installment,
  InstallmentPayment,
  Client,
  Governorate,
  Filter,
  ClientFilter,
  FilterCandle,
  CandleType,
} = require('../models');
const AppError = require('../utils/appError');
const logger = require('../utils/logger');

const DAY_MS = 1000 * 60 * 60 * 24;

function toDateOnlyString(date) {
  return new Date(date).toISOString().slice(0, 10);
}

function addDays(baseDate, days) {
  const d = new Date(baseDate);
  d.setDate(d.getDate() + Number(days || 0));
  return d;
}

function addMonths(baseDate, months) {
  const d = new Date(baseDate);
  d.setMonth(d.getMonth() + Number(months || 1));
  return d;
}

function calculatePriority(daysOverdue) {
  if (daysOverdue > 7) return 'high';
  if (daysOverdue > 0) return 'medium';
  return 'low';
}

function getCandleDateAttribute() {
  if (FilterCandle?.rawAttributes?.next_change_date) return 'next_change_date';
  if (FilterCandle?.rawAttributes?.next_replace_date) return 'next_replace_date';
  return 'next_change_date';
}

class DueInstallmentVisitsService {
  _groupInstallmentsByClient(items) {
    const groupedMap = new Map();

    for (const item of items) {
      const clientId = item.client_id;
      if (!groupedMap.has(clientId)) {
        groupedMap.set(clientId, {
          client_id: clientId,
          card_number: item.card_number,
          client_name: item.client_name,
          client_phone: item.client_phone,
          client_address: item.client_address,
          client_grade: item.client_grade,
          governorate_name: item.governorate_name,
          total_installments: 0,
          overdue_count: 0,
          total_monthly_payment: 0,
          total_remaining_amount: 0,
          total_overdue_amount: 0,
          priority: 'low',
          installments: [],
        });
      }

      const clientGroup = groupedMap.get(clientId);
      clientGroup.installments.push({
        installment_id: item.installment_id,
        total_amount: item.total_amount,
        monthly_payment: item.monthly_payment,
        remaining_amount: item.remaining_amount,
        start_date: item.start_date,
        last_payment_date: item.last_payment_date,
        next_due_date: item.next_due_date,
        days_overdue: item.days_overdue,
        overdue_amount: item.overdue_amount,
        priority: item.priority,
      });

      clientGroup.total_installments += 1;
      clientGroup.total_monthly_payment += item.monthly_payment;
      clientGroup.total_remaining_amount += item.remaining_amount;
      clientGroup.total_overdue_amount += item.overdue_amount;
      if (item.days_overdue > 0) clientGroup.overdue_count += 1;

      if (
        item.priority === 'high' ||
        (item.priority === 'medium' && clientGroup.priority === 'low')
      ) {
        clientGroup.priority = item.priority;
      }
    }

    const priorityRank = { high: 3, medium: 2, low: 1 };
    return Array.from(groupedMap.values()).sort((a, b) => {
      if (priorityRank[b.priority] !== priorityRank[a.priority]) {
        return priorityRank[b.priority] - priorityRank[a.priority];
      }
      return b.total_overdue_amount - a.total_overdue_amount;
    });
  }

  /**
   * الأقساط المستحقة أو المتأخرة ضمن نطاق أيام معين
   */
  async getDueInstallments(options = {}) {
    const {
      client_id,
      installment_id,
      governorate_id,
      days_ahead = 0,
      group_by_client = false,
    } = options;

    try {
      const installmentWhere = {
        status: 'active',
        remaining_amount: { [Op.gt]: 0 },
      };
      if (installment_id) installmentWhere.id = Number(installment_id);

      const clientWhere = {};
      if (client_id) clientWhere.id = Number(client_id);

      const governorateInclude = {
        model: Governorate,
        as: 'Governorate',
        attributes: ['id', 'name'],
        required: Boolean(governorate_id),
        ...(governorate_id ? { where: { id: Number(governorate_id) } } : {}),
      };

      const rows = await Installment.findAll({
        where: installmentWhere,
        include: [
          {
            model: Client,
            as: 'Client',
            attributes: ['id', 'card_number', 'name', 'phone', 'phone2', 'address', 'client_grade'],
            where: Object.keys(clientWhere).length ? clientWhere : undefined,
            required: true,
            include: [governorateInclude],
          },
          {
            model: InstallmentPayment,
            as: 'InstallmentPayments',
            attributes: ['id', 'payment_date', 'payment_amount'],
            required: false,
          },
        ],
        attributes: [
          'id',
          'client_id',
          'total_amount',
          'monthly_payment',
          'remaining_amount',
          'start_date',
          'status',
        ],
        order: [['start_date', 'ASC']],
      });

      const now = new Date();
      now.setHours(23, 59, 59, 999);
      const maxDueDate = addDays(now, Number(days_ahead) || 0);

      const items = rows
        .map((inst) => {
          const payments = inst.InstallmentPayments || [];
          const lastPaymentDate =
            payments.length > 0
              ? new Date(Math.max(...payments.map((p) => new Date(p.payment_date))))
              : new Date(inst.start_date);

          const nextDueDate = addMonths(lastPaymentDate, 1);
          if (nextDueDate > maxDueDate) return null;

          const daysOverdue = Math.floor((now - nextDueDate) / DAY_MS);
          const monthlyPayment = parseFloat(inst.monthly_payment || 0);
          const remainingAmount = parseFloat(inst.remaining_amount || 0);
          const overdueAmount = daysOverdue > 0 ? Math.min(monthlyPayment, remainingAmount) : 0;

          return {
            installment_id: inst.id,
            client_id: inst.client_id,
            card_number: inst.Client?.card_number ?? null,
            client_name: inst.Client?.name ?? null,
            client_phone: inst.Client?.phone ?? null,
            client_address: inst.Client?.address ?? null,
            client_grade: inst.Client?.client_grade ?? null,
            governorate_name: inst.Client?.Governorate?.name ?? null,
            total_amount: parseFloat(inst.total_amount || 0),
            monthly_payment: monthlyPayment,
            remaining_amount: remainingAmount,
            start_date: toDateOnlyString(inst.start_date),
            last_payment_date: toDateOnlyString(lastPaymentDate),
            next_due_date: toDateOnlyString(nextDueDate),
            days_overdue: daysOverdue,
            overdue_amount: overdueAmount,
            priority: calculatePriority(daysOverdue),
          };
        })
        .filter(Boolean);

      const uniqueClients = new Set(items.map((item) => item.client_id));
      const totalOverdueAmount = items.reduce((sum, item) => sum + item.overdue_amount, 0);
      const totalRemainingAmount = items.reduce((sum, item) => sum + item.remaining_amount, 0);

      const summary = {
        overdue: items.filter((i) => i.days_overdue > 0).length,
        due_today: items.filter((i) => i.days_overdue === 0).length,
        due_this_week: items.filter((i) => i.days_overdue < 0 && i.days_overdue >= -7).length,
      };

      const isGrouped = group_by_client === true || group_by_client === 'true';
      const groupedByClient = this._groupInstallmentsByClient(items);
      const outputData = isGrouped ? groupedByClient : items;

      return {
        count: items.length,
        total_clients: uniqueClients.size,
        total_overdue_amount: totalOverdueAmount,
        total_remaining_amount: totalRemainingAmount,
        grouped_by_client: isGrouped,
        summary,
        due_installments: outputData,
        data: outputData,
      };
    } catch (error) {
      // logger.error('Error in DueInstallmentVisitsService.getDueInstallments:', error);
      logger.error('Error in DueInstallmentVisitsService.getDueInstallments:', {
    name: error.name,
    message: error.message,
    sql: error.sql,
    stack: error.stack,
  });
      throw new AppError('خطأ في الحصول على الأقساط المستحقة', 500);
    }
  }

  /**
   * سجل الأقساط المُحصلة
   */
  async getCollectedInstallments(options = {}) {
    const {
      client_id,
      installment_id,
      governorate_id,
      limit = 100,
    } = options;

    try {
      const paymentWhere = {};
      if (installment_id) paymentWhere.installment_id = Number(installment_id);

      const clientWhere = {};
      if (client_id) clientWhere.id = Number(client_id);

      const payments = await InstallmentPayment.findAll({
        where: paymentWhere,
        include: [
          {
            model: Installment,
            as: 'Installment',
            required: true,
            attributes: ['id', 'client_id', 'total_amount', 'monthly_payment', 'remaining_amount', 'status'],
            include: [
              {
                model: Client,
                as: 'Client',
                required: true,
                where: Object.keys(clientWhere).length ? clientWhere : undefined,
                attributes: ['id', 'card_number', 'name', 'phone', 'address'],
                include: [
                  {
                    model: Governorate,
                    as: 'Governorate',
                    attributes: ['id', 'name'],
                    required: Boolean(governorate_id),
                    ...(governorate_id ? { where: { id: Number(governorate_id) } } : {}),
                  },
                ],
              },
            ],
          },
        ],
        order: [['payment_date', 'DESC']],
        limit: Number(limit) || 100,
      });

      const totalCollected = payments.reduce((sum, p) => sum + parseFloat(p.payment_amount || 0), 0);

      return {
        count: payments.length,
        total_collected: totalCollected,
        data: payments,
      };
    } catch (error) {
      logger.error('Error in DueInstallmentVisitsService.getCollectedInstallments:', error);
      throw new AppError('خطأ في الحصول على سجل الأقساط المُحصلة', 500);
    }
  }

  /**
   * الزيارات المستحقة للشمعات (معتمد على ClientFilter + FilterCandle)
   */
  async getDueCandleVisits(options = {}) {
    const {
      client_id,
      client_filter_id,
      governorate_id,
      days_ahead = 0,
    } = options;

    try {
      const dateAttr = getCandleDateAttribute();
      const targetDateStr = toDateOnlyString(addDays(new Date(), Number(days_ahead) || 0));

      const clientWhere = {};
      if (client_id) clientWhere.id = Number(client_id);
      if (governorate_id) clientWhere.governorate_id = Number(governorate_id);

      const clientFilterWhere = { is_active: true };
      if (client_filter_id) clientFilterWhere.id = Number(client_filter_id);

      const rows = await FilterCandle.findAll({
        where: {
          [dateAttr]: { [Op.lte]: targetDateStr },
        },
        include: [
          {
            model: ClientFilter,
            as: 'ClientFilter',
            where: clientFilterWhere,
            required: true,
            include: [
              {
                model: Client,
                as: 'Client',
                where: Object.keys(clientWhere).length ? clientWhere : undefined,
                required: true,
                include: [
                  {
                    model: Governorate,
                    as: 'Governorate',
                    attributes: ['id', 'name'],
                    required: false,
                  },
                ],
              },
              {
                model: Filter,
                as: 'Filter',
                attributes: ['id', 'name', 'stages_count', 'is_ro'],
                required: false,
              },
            ],
          },
          {
            model: CandleType,
            as: 'CandleType',
            required: false,
          },
        ],
        order: [
          [dateAttr, 'ASC'],
          ['stage_number', 'ASC'],
        ],
      });

      const todayStr = toDateOnlyString(new Date());
      const groupedMap = new Map();

      for (const row of rows) {
        const cf = row.ClientFilter;
        const client = cf?.Client;
        const dueDateStr = row[dateAttr];
        const daysOverdue = Math.floor((new Date(todayStr) - new Date(dueDateStr)) / DAY_MS);
        const priority = calculatePriority(daysOverdue);

        const groupKey = `${client?.id ?? 'unknown'}:${cf?.id ?? 'unknown'}`;
        if (!groupedMap.has(groupKey)) {
          groupedMap.set(groupKey, {
            client_id: client?.id ?? null,
            card_number: client?.card_number ?? null,
            client_name: client?.name ?? null,
            client_phone: client?.phone ?? null,
            client_address: client?.address ?? null,
            governorate_name: client?.Governorate?.name ?? null,
            client_filter_id: cf?.id ?? null,
            filter_name: cf?.Filter?.name ?? null,
            due_candles: [],
            total_due_candles: 0,
            priority: 'low',
          });
        }

        const entry = groupedMap.get(groupKey);
        entry.due_candles.push({
          id: row.id,
          stage_number: row.stage_number,
          candle_type_id: row.candle_type_id,
          candle_name: row.CandleType?.name ?? null,
          due_date: dueDateStr,
          days_overdue: daysOverdue,
          selling_price: parseFloat(row.CandleType?.selling_price || 0),
        });
        entry.total_due_candles += 1;

        if (
          priority === 'high' ||
          (priority === 'medium' && entry.priority === 'low')
        ) {
          entry.priority = priority;
        }
      }

      const dueVisits = Array.from(groupedMap.values());
      const summary = {
        overdue: dueVisits.filter((v) => v.due_candles.some((c) => c.days_overdue > 0)).length,
        due_today: dueVisits.filter((v) => v.due_candles.some((c) => c.days_overdue === 0)).length,
        due_this_week: dueVisits.filter((v) =>
          v.due_candles.some((c) => c.days_overdue < 0 && c.days_overdue >= -7)
        ).length,
      };

      return {
        count: rows.length,
        total_clients: dueVisits.length,
        summary,
        due_visits: dueVisits,
        data: rows,
      };
    } catch (error) {
      logger.error('Error in DueInstallmentVisitsService.getDueCandleVisits:', error);
      throw new AppError('خطأ في الحصول على الزيارات المستحقة للشمعات', 500);
    }
  }

  /**
   * ملخص شامل للشمعات والأقساط المستحقة
   */
  async getDueSummary(options = {}) {
    const [candleVisits, installments] = await Promise.all([
      this.getDueCandleVisits(options),
      this.getDueInstallments({ ...options, group_by_client: false }),
    ]);

    const highPriorityClients = new Set([
      ...candleVisits.due_visits.filter((v) => v.priority === 'high').map((v) => v.client_id),
      ...installments.due_installments.filter((i) => i.priority === 'high').map((i) => i.client_id),
    ]);

    return {
      due_candle_visits: candleVisits.due_visits,
      due_installments: installments.due_installments,
      summary: {
        total_due_visits: candleVisits.total_clients,
        total_due_installments: installments.total_clients,
        total_overdue_amount: installments.total_overdue_amount,
        high_priority_customers: highPriorityClients.size,
      },
    };
  }

  /**
   * إنشاء تذكير لقسط مستحق
   */
  async createInstallmentReminder(options = {}) {
    const installmentId = Number(options.installment_id);
    if (!Number.isInteger(installmentId) || installmentId <= 0) {
      throw new AppError('installment_id يجب أن يكون رقم صحيح موجب', 400);
    }

    const installment = await Installment.findByPk(installmentId, {
      include: [
        {
          model: Client,
          as: 'Client',
          attributes: ['id', 'name', 'phone'],
        },
      ],
    });

    if (!installment) {
      throw new AppError('القسط غير موجود', 404);
    }

    const reminder = {
      installment_id: installment.id,
      client_id: installment.client_id,
      client_name: installment.Client?.name ?? null,
      client_phone: installment.Client?.phone ?? null,
      reminder_date: new Date().toISOString(),
      type: 'payment_due',
      message: `تذكير: لديك قسط مستحق بقيمة ${installment.monthly_payment} جنيه`,
      status: 'pending',
    };

    logger.info(`Prepared installment reminder for client ${installment.client_id}`);
    return reminder;
  }
}

module.exports = new DueInstallmentVisitsService();