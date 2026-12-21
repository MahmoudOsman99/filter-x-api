require("dotenv").config();

const bcrypt = require("bcryptjs");
const db = require("../models");
const { roles } = require("../config/roles");

const {
  sequelize,
  Governorate,
  User,
  Supplier,
  CommissionSetting,
  Technician,
  Client,
  Filter,
  CandleType,
  SparePart,
  Product,
  ClientContractDetails,
  ClientRequest,
  ClientFilter,
  FilterCandle,
  FilterGiftCandle,
  TechnicalVisit,
  VisitDetail,
  Installment,
  InstallmentPayment,
  Invoice,
  InvoiceItem,
  TechnicianCommission,
  DailyAssignment,
  VisitRating,
  TechnicianDailySummary,
} = db;

const today = new Date();
today.setHours(10, 0, 0, 0);

function offsetDate(days = 0, months = 0) {
  const date = new Date(today);
  date.setDate(date.getDate() + days);
  date.setMonth(date.getMonth() + months);
  return date.toISOString().slice(0, 10);
}

function dateTime(days = 0) {
  return `${offsetDate(days)}T10:00:00.000Z`;
}

function addMonthsClamped(dateString, months) {
  const [year, month, day] = dateString.split("-").map(Number);
  const targetMonth = month - 1 + months;
  const targetYear = year + Math.floor(targetMonth / 12);
  const normalizedMonth = ((targetMonth % 12) + 12) % 12;
  const lastDay = new Date(
    Date.UTC(targetYear, normalizedMonth + 1, 0)
  ).getUTCDate();
  return new Date(
    Date.UTC(targetYear, normalizedMonth, Math.min(day, lastDay))
  )
    .toISOString()
    .slice(0, 10);
}

async function findOrCreateAndUpdate(model, where, defaults, transaction) {
  const [record, created] = await model.findOrCreate({
    where,
    defaults,
    transaction,
  });
  if (!created) {
    await record.update(defaults, { transaction });
  }
  return record;
}

async function seed() {
  const transaction = await sequelize.transaction();

  try {
    console.log("Starting unified Filter-X seed...");

    const governorates = {};
    for (const item of [
      ["SUZ", "السويس", 50],
      ["ISM", "الإسماعيلية", 60],
      ["MAT", "المطرية", 40],
      ["CAI", "القاهرة", 70],
      ["GIZ", "الجيزة", 70],
    ]) {
      governorates[item[0]] = await findOrCreateAndUpdate(
        Governorate,
        { code: item[0] },
        { name: item[1], code: item[0], is_active: true, delivery_cost: item[2] },
        transaction
      );
    }

    const passwordAdmin = await bcrypt.hash("osman123", 10);
    const passwordTechnician = await bcrypt.hash("tech123", 10);
    const passwordEmployee = await bcrypt.hash("ahmed123", 10);
    const passwordClient = await bcrypt.hash("client123", 10);

    const users = {};
    const userDefs = [
      ["admin", "Mahmoud Osman", "osman", "osman@filterx.com", "01000249042", roles.ADMIN, passwordAdmin, "SUZ"],
      ["manager", "محمود عثمان - مدير", "osmanManager", "osmanManager@filterx.com", "01000249043", roles.MANAGER, passwordAdmin, "SUZ"],
      ["employee", "عبده احمد", "emp1", "ahmed@filterx.com", "01011234567", roles.EMPLOYEE, passwordEmployee, "SUZ"],
      ["tech1", "Technician Osman", "tech1", "tech1@filterx.com", "01000249042", roles.TECHNICIAN, passwordTechnician, "SUZ"],
      ["tech2", "Abdo Technician", "tech2", "tech2@filterx.com", "01552359042", roles.TECHNICIAN, passwordTechnician, "SUZ"],
      ["client1", "العميل الأول", "clientA", "clientA@filterx.com", "0111234567", roles.CLIENT, passwordClient, "SUZ"],
      ["client2", "العميل الثاني", "clientB", "clientB@filterx.com", "0111234568", roles.CLIENT, passwordClient, "ISM"],
      ["client3", "عميل اختبار 3", "clientC", "clientC@filterx.com", "0111234570", roles.CLIENT, passwordClient, "SUZ"],
      ["client4", "عميل اختبار 4", "clientD", "clientD@filterx.com", "0111234571", roles.CLIENT, passwordClient, "ISM"],
      ["client5", "عميل اختبار 5", "clientE", "clientE@filterx.com", "0111234572", roles.CLIENT, passwordClient, "MAT"],
      ["client6", "عميل اختبار 6", "clientF", "clientF@filterx.com", "0111234573", roles.CLIENT, passwordClient, "CAI"],
      ["client7", "عميل اختبار 7", "clientG", "clientG@filterx.com", "0111234574", roles.CLIENT, passwordClient, "GIZ"],
      ["client8", "عميل اختبار 8", "clientH", "clientH@filterx.com", "0111234575", roles.CLIENT, passwordClient, "SUZ"],
      ["client9", "عميل اختبار 9", "clientI", "clientI@filterx.com", "0111234576", roles.CLIENT, passwordClient, "ISM"],
      ["client10", "عميل اختبار 10", "clientJ", "clientJ@filterx.com", "0111234577", roles.CLIENT, passwordClient, "MAT"],
      ["client11", "عميل اختبار 11", "clientK", "clientK@filterx.com", "0111234578", roles.CLIENT, passwordClient, "CAI"],
      ["client12", "عميل اختبار 12", "clientL", "clientL@filterx.com", "0111234579", roles.CLIENT, passwordClient, "GIZ"],
    ];

    for (const [key, fullName, username, email, phone, role, password, gov] of userDefs) {
      users[key] = await findOrCreateAndUpdate(
        User,
        { username },
        {
          full_name: fullName,
          username,
          email,
          password_hash: password,
          phone,
          role,
          is_active: true,
          governorate_id: governorates[gov].id,
        },
        transaction
      );
    }

    const suppliers = {};
    for (const [key, name, companyName, phone, email, gov] of [
      ["supplier1", "Supplier A", "Supplier A Co.", "01000249042", "supplierA@example.com", "SUZ"],
      ["supplier2", "A one", "A one technology", "01096826644", "supplierA2@example.com", "SUZ"],
    ]) {
      suppliers[key] = await findOrCreateAndUpdate(
        Supplier,
        { name },
        {
          name,
          company_name: companyName,
          contact_person: "Ahmed Supplier",
          phone,
          email,
          address: "Suez Industrial Area",
          governorate_id: governorates[gov].id,
          payment_terms: "Net 30",
          supplier_type: "local",
          is_active: true,
        },
        transaction
      );
    }

    const commissionSettings = [
      ["candle_change", 15, "Commission for each candle change", "technical"],
      ["spare_part_change", 20, "Commission for each spare part change", "technical"],
      ["installment_payment_collection", 15, "Commission percentage for installment collections", "financial"],
      ["installation", 100, "Fixed commission for installation visits", "technical"],
      ["visit_bonus", 10, "Fixed bonus for each completed visit", "technical"],
      ["special_bonus", 50, "Special bonus for exceptional performance", "general"],
    ];
    for (const [settingKey, settingValue, description, category] of commissionSettings) {
      await findOrCreateAndUpdate(
        CommissionSetting,
        { setting_key: settingKey },
        { setting_key: settingKey, setting_value: settingValue, description, category },
        transaction
      );
    }

    const technicians = {};
    for (const [key, userKey, salary, experience, rating] of [
      ["tech1", "tech1", 5000, 5, 4.8],
      ["tech2", "tech2", 3500, 3, 4.5],
    ]) {
      technicians[key] = await findOrCreateAndUpdate(
        Technician,
        { user_id: users[userKey].id },
        {
          user_id: users[userKey].id,
          name: users[userKey].full_name,
          phone: users[userKey].phone,
          governorate_id: governorates.SUZ.id,
          hire_date: key === "tech1" ? "2022-04-15" : "2023-01-10",
          salary,
          experience_years: experience,
          rating,
          is_active: true,
        },
        transaction
      );
    }

    const clients = {};
    for (const [key, cardNumber, userKey, grade, phone, phone2, address, gov] of [
      ["client1", 1, "client1", "vip", "01552359042", "01000249042", "Suez, Egypt", "SUZ"],
      ["client2", 2, "client2", "regular", "01000249042", null, "123 Main St, Cairo", "ISM"],
      ["client3", 3, "client3", "regular", "01000000003", null, "السويس - حي الأربعين", "SUZ"],
      ["client4", 4, "client4", "vip", "01000000004", null, "الإسماعيلية - شارع الجيش", "ISM"],
      ["client5", 5, "client5", "regular", "01000000005", null, "المطرية - منطقة الخدمات", "MAT"],
      ["client6", 6, "client6", "regular", "01000000006", null, "القاهرة - مدينة نصر", "CAI"],
      ["client7", 7, "client7", "vip", "01000000007", null, "الجيزة - المهندسين", "GIZ"],
      ["client8", 8, "client8", "regular", "01000000008", null, "السويس - عتاقة", "SUZ"],
      ["client9", 9, "client9", "regular", "01000000009", null, "الإسماعيلية - فايد", "ISM"],
      ["client10", 10, "client10", "vip", "01000000010", null, "المطرية - أحمد زكي", "MAT"],
      ["client11", 11, "client11", "regular", "01000000011", null, "القاهرة - المعادي", "CAI"],
      ["client12", 12, "client12", "regular", "01000000012", null, "الجيزة - أكتوبر", "GIZ"],
    ]) {
      clients[key] = await findOrCreateAndUpdate(
        Client,
        { card_number: cardNumber },
        {
          user_id: users[userKey].id,
          card_number: cardNumber,
          name: users[userKey].full_name,
          client_grade: grade,
          phone,
          phone2,
          address,
          governorate_id: governorates[gov].id,
          is_internal: false,
          is_active_for_visits: true,
          registration_date: offsetDate(-540),
          client_type: "individual",
        },
        transaction
      );
    }

    const filters = {};
    const filterDefs = [
      ["nonRo", "FX-001", "Filter-X 5 Stage", 5, false, "FX-5", "supplier1", 1800],
      ["ro", "FX-002", "Filter-X 7 Stage", 7, true, "FX-7", "supplier1", 6800],
    ];
    for (const [key, serial, name, stages, isRo, modelName, supplierKey, sellingPrice] of filterDefs) {
      filters[key] = await findOrCreateAndUpdate(
        Filter,
        { serial_number: serial },
        {
          serial_number: serial,
          installation_date: offsetDate(-540),
          name,
          stages_count: stages,
          is_ro: isRo,
          warranty_in_months: 24,
          purchase_price: isRo ? 4000 : 1000,
          selling_price: sellingPrice,
          supplier_id: suppliers[supplierKey].id,
          model: modelName,
          country_of_origin: "taiwan",
          is_active: true,
          description: `${stages}-stage water filter`,
        },
        transaction
      );
    }

    const candleDefs = [
      ["stage1", "PP Sediment Filter", 1, 3, "taiwan", 10, 80, "supplier1"],
      ["stage2", "GAC Carbon Filter", 2, 6, "taiwan", 115, 210, "supplier1"],
      ["stage3", "Carbon Block Filter", 3, 6, "china", 80, 150, "supplier2"],
      ["stage4", "Membrane Lexpure Indian", 4, 18, "taiwan", 180, 600, "supplier2"],
      ["stage5", "Post Carbon Filter", 5, 6, "taiwan", 65, 140, "supplier1"],
      ["stage6", "Alkaline Filter", 6, 12, "taiwan", 120, 260, "supplier1"],
      ["stage7", "Mineral Filter", 7, 12, "taiwan", 130, 280, "supplier1"],
    ];
    const candles = {};
    for (const [key, name, position, replacementMonths, origin, purchase, selling, supplierKey] of candleDefs) {
      candles[key] = await findOrCreateAndUpdate(
        CandleType,
        { name },
        {
          name,
          position,
          origin_country: origin,
          replacement_months: replacementMonths,
          is_for_ro_only: position >= 4,
          purchase_price: purchase,
          selling_price: selling,
          current_stock: 50,
          minimum_stock: 10,
          supplier_id: suppliers[supplierKey].id,
          description: `Seed candle for stage ${position}`,
          is_active: true,
        },
        transaction
      );
    }

    const spareDefs = [
      ["fourWay", "Four Way Valve", "four_way", "taiwan", 75, 150, 20],
      ["pump", "Lexpure Pump", "pump", "india", 450, 900, 5],
      ["adaptor", "RO Adaptor", "adaptor", "turky", 125, 250, 10],
      ["highPressure", "High Pressure Sensor", "high_pressure", "taiwan", 75, 150, 20],
      ["lowPressure", "Low Pressure Sensor", "low_pressure", "taiwan", 75, 150, 20],
      ["tank", "Tank Pack", "tank", "taiwan", 1600, 2200, 5],
      ["faucet", "Hand Mixer Faucet", "faucet", "china", 90, 200, 15],
      ["fitting", "RO Plastic Fitting", "fitting", "taiwan", 20, 50, 30],
    ];
    const spares = {};
    for (const [key, name, category, origin, purchase, selling, stock] of spareDefs) {
      spares[key] = await findOrCreateAndUpdate(
        SparePart,
        { name },
        {
          name,
          category,
          country_of_origin: origin,
          purchase_price: purchase,
          selling_price: selling,
          current_stock: stock,
          minimum_stock: 3,
          supplier_id: suppliers.supplier1.id,
          warranty_months: category === "tank" ? 12 : 6,
          description: `Seed spare part: ${name}`,
          is_active: true,
        },
        transaction
      );
    }

    const products = {};
    for (const [key, name, sku, category, purchase, selling, stock] of [
      ["ro", "Filter-X Home RO System", "FX-RO-7S", "filter", 1800, 2500, 20],
      ["cooler", "Water Cooler", "WC-HC-001", "accessory", 900, 1200, 15],
      ["fiveStage", "Filter-X 5 Stage RO System", "FX-RO-5S", "filter", 1000, 1800, 25],
    ]) {
      products[key] = await findOrCreateAndUpdate(
        Product,
        { sku },
        {
          name,
          sku,
          category,
          purchase_price: purchase,
          selling_price: selling,
          current_stock: stock,
          minimum_stock: 5,
          maximum_stock: 50,
          supplier_id: suppliers.supplier1.id,
          warranty_months: 12,
          description: `Seed product: ${name}`,
        },
        transaction
      );
    }

    const clientFilters = {};
    for (const [key, clientKey, filterKey, label] of [
      ["client1NonRo", "client1", "nonRo", "فلتر 5 مراحل - محل العميل"],
      ["client1Ro", "client1", "ro", "فلتر 7 مراحل - منزل العميل"],
      ["client2Ro", "client2", "ro", "فلتر 7 مراحل - مقر العميل"],
      ["client3NonRo", "client3", "nonRo", "فلتر 5 مراحل - عميل 3"],
      ["client3Ro", "client3", "ro", "فلتر 7 مراحل - عميل 3"],
      ["client4NonRo", "client4", "nonRo", "فلتر 5 مراحل - عميل 4"],
      ["client4Ro", "client4", "ro", "فلتر 7 مراحل - عميل 4"],
      ["client5Ro", "client5", "ro", "فلتر 7 مراحل - عميل 5"],
      ["client6NonRo", "client6", "nonRo", "فلتر 5 مراحل - عميل 6"],
      ["client7Ro", "client7", "ro", "فلتر 7 مراحل - عميل 7"],
      ["client8NonRo", "client8", "nonRo", "فلتر 5 مراحل - عميل 8"],
      ["client9Ro", "client9", "ro", "فلتر 7 مراحل - عميل 9"],
      ["client10Ro", "client10", "ro", "فلتر 7 مراحل - عميل 10"],
      ["client11NonRo", "client11", "nonRo", "فلتر 5 مراحل - عميل 11"],
      ["client12Ro", "client12", "ro", "فلتر 7 مراحل - عميل 12"],
    ]) {
      clientFilters[key] = await findOrCreateAndUpdate(
        ClientFilter,
        {
          client_id: clients[clientKey].id,
          filter_id: filters[filterKey].id,
        },
        {
          client_id: clients[clientKey].id,
          filter_id: filters[filterKey].id,
          ownership_type: "purchased",
          label,
          received_at: offsetDate(-540),
          installation_date: offsetDate(-540),
          next_maintenance_date: offsetDate(5),
          is_active: true,
          notes: `Unified seed client filter: ${label}`,
        },
        transaction
      );
    }

    async function seedFilterCandles(clientFilterKey, stages, schedule) {
      const rows = {};
      for (const stage of stages) {
        const candle = candles[`stage${stage}`];
        const nextDate = schedule[stage]?.next || offsetDate(30);
        const months = candle.replacement_months;
        const lastDate =
          schedule[stage]?.last ||
          addMonthsClamped(nextDate, -months);
        const row = await findOrCreateAndUpdate(
          FilterCandle,
          {
            client_filter_id: clientFilters[clientFilterKey].id,
            stage_number: stage,
          },
          {
            client_filter_id: clientFilters[clientFilterKey].id,
            candle_type_id: candle.id,
            stage_number: stage,
            installed_at: offsetDate(-540),
            last_replaced_at: lastDate,
            next_change_date: nextDate,
            custom_replacement_months: null,
            custom_replacement_days: null,
            replacement_interval_source: "candle_default",
            supply_source: "company_stock",
            gift_delivery_status: "delivered",
            replaced_by_type: "system",
            change_reason: "scheduled",
            replacement_count: 1,
            status: "active",
          },
          transaction
        );
        rows[stage] = row;
      }
      return rows;
    }

    const client1NonRoCandles = await seedFilterCandles(
      "client1NonRo",
      [1, 2, 3, 4, 5],
      {
        1: { next: offsetDate(-1), last: addMonthsClamped(offsetDate(-1), -3) },
        2: { next: offsetDate(0), last: addMonthsClamped(offsetDate(0), -6) },
        3: { next: offsetDate(5), last: addMonthsClamped(offsetDate(5), -6) },
        4: { next: offsetDate(30), last: addMonthsClamped(offsetDate(30), -18) },
        5: { next: offsetDate(90), last: addMonthsClamped(offsetDate(90), -6) },
      }
    );
    const client1RoCandles = await seedFilterCandles(
      "client1Ro",
      [1, 2, 3, 4, 5, 6, 7],
      {
        1: { next: offsetDate(-30), last: addMonthsClamped(offsetDate(-30), -3) },
        2: { next: offsetDate(20), last: addMonthsClamped(offsetDate(20), -6) },
        3: { next: offsetDate(0), last: addMonthsClamped(offsetDate(0), -6) },
      }
    );
    const client2RoCandles = await seedFilterCandles(
      "client2Ro",
      [1, 2, 3, 4, 5, 6, 7],
      {
        1: { next: offsetDate(-7), last: addMonthsClamped(offsetDate(-7), -3) },
        2: { next: offsetDate(15), last: addMonthsClamped(offsetDate(15), -6) },
      }
    );

    const candleRowsByClientFilter = {
      client1NonRo: client1NonRoCandles,
      client1Ro: client1RoCandles,
      client2Ro: client2RoCandles,
    };

    const additionalFilterSchedules = [
      ["client3NonRo", [1, 2, 3, 4, 5], [-20, 0, 7, 35, 70]],
      ["client3Ro", [1, 2, 3, 4, 5, 6, 7], [-10, 12, 0, 40, 90, 130, 170]],
      ["client4NonRo", [1, 2, 3, 4, 5], [-5, 5, 20, 55, 95]],
      ["client4Ro", [1, 2, 3, 4, 5, 6, 7], [-35, -1, 10, 45, 80, 120, 160]],
      ["client5Ro", [1, 2, 3, 4, 5, 6, 7], [-3, 18, 30, 65, 105, 145, 185]],
      ["client6NonRo", [1, 2, 3, 4, 5], [-45, -10, 0, 25, 60]],
      ["client7Ro", [1, 2, 3, 4, 5, 6, 7], [-15, 15, 25, 50, 85, 125, 165]],
      ["client8NonRo", [1, 2, 3, 4, 5], [-2, 6, 14, 42, 75]],
      ["client9Ro", [1, 2, 3, 4, 5, 6, 7], [-25, -4, 8, 38, 72, 110, 150]],
      ["client10Ro", [1, 2, 3, 4, 5, 6, 7], [-8, 22, 35, 70, 110, 150, 190]],
      ["client11NonRo", [1, 2, 3, 4, 5], [-30, -6, 4, 32, 68]],
      ["client12Ro", [1, 2, 3, 4, 5, 6, 7], [-12, 9, 18, 48, 88, 128, 168]],
    ];

    for (const [clientFilterKey, stages, offsets] of additionalFilterSchedules) {
      const schedule = {};
      for (let index = 0; index < stages.length; index += 1) {
        const stage = stages[index];
        const nextDate = offsetDate(offsets[index]);
        schedule[stage] = {
          next: nextDate,
          last: addMonthsClamped(
            nextDate,
            -candles[`stage${stage}`].replacement_months
          ),
        };
      }
      candleRowsByClientFilter[clientFilterKey] =
        await seedFilterCandles(clientFilterKey, stages, schedule);
    }

    await findOrCreateAndUpdate(
      FilterGiftCandle,
      {
        client_filter_id: clientFilters.client1Ro.id,
        candle_type_id: candles.stage1.id,
        stage_number: 1,
      },
      {
        client_filter_id: clientFilters.client1Ro.id,
        candle_type_id: candles.stage1.id,
        stage_number: 1,
        quantity: 2,
        replacement_months: 3,
        delivery_status: "delivered",
        delivered_at: dateTime(-120),
        notes: "هدية 6 شهور - شمعتان أوليان",
      },
      transaction
    );

    await findOrCreateAndUpdate(
      ClientContractDetails,
      { client_id: clients.client1.id, filter_id: filters.nonRo.id },
      {
        client_id: clients.client1.id,
        filter_id: filters.nonRo.id,
        is_internal: true,
        notes: "Contract for 5-stage filter",
        registration_date: offsetDate(-540),
        last_visit_date: offsetDate(-420),
        next_maintenance_date: offsetDate(-1),
        total_purchases: filters.nonRo.selling_price,
      },
      transaction
    );

    const additionalContracts = [
      ["client3", "nonRo", "client3NonRo"],
      ["client3", "ro", "client3Ro"],
      ["client4", "nonRo", "client4NonRo"],
      ["client4", "ro", "client4Ro"],
      ["client5", "ro", "client5Ro"],
      ["client6", "nonRo", "client6NonRo"],
      ["client7", "ro", "client7Ro"],
      ["client8", "nonRo", "client8NonRo"],
      ["client9", "ro", "client9Ro"],
      ["client10", "ro", "client10Ro"],
      ["client11", "nonRo", "client11NonRo"],
      ["client12", "ro", "client12Ro"],
    ];

    for (const [clientKey, filterKey, clientFilterKey] of additionalContracts) {
      await findOrCreateAndUpdate(
        ClientContractDetails,
        {
          client_id: clients[clientKey].id,
          filter_id: filters[filterKey].id,
        },
        {
          client_id: clients[clientKey].id,
          filter_id: filters[filterKey].id,
          is_internal: true,
          notes: `Unified seed contract: ${clientFilterKey}`,
          registration_date: offsetDate(-360),
          last_visit_date: offsetDate(-30),
          next_maintenance_date: offsetDate(15),
          total_purchases: filters[filterKey].selling_price,
        },
        transaction
      );
    }
    await findOrCreateAndUpdate(
      ClientContractDetails,
      { client_id: clients.client1.id, filter_id: filters.ro.id },
      {
        client_id: clients.client1.id,
        filter_id: filters.ro.id,
        is_internal: true,
        notes: "Contract for 7-stage RO filter",
        registration_date: offsetDate(-540),
        last_visit_date: offsetDate(-2),
        next_maintenance_date: offsetDate(5),
        total_purchases: filters.ro.selling_price,
      },
      transaction
    );
    await findOrCreateAndUpdate(
      ClientContractDetails,
      { client_id: clients.client2.id, filter_id: filters.ro.id },
      {
        client_id: clients.client2.id,
        filter_id: filters.ro.id,
        is_internal: true,
        notes: "Contract for client 2 RO filter",
        registration_date: offsetDate(-450),
        last_visit_date: offsetDate(-7),
        next_maintenance_date: offsetDate(15),
        total_purchases: filters.ro.selling_price,
      },
      transaction
    );

    await findOrCreateAndUpdate(
      ClientRequest,
      { subject: "Filter not working - unified seed" },
      {
        client_id: clients.client1.id,
        request_type: "maintenance",
        priority: "high",
        status: "pending",
        subject: "Filter not working - unified seed",
        description: "The filter stopped working suddenly.",
        preferred_date: offsetDate(2),
        preferred_time_from: "10:00",
        preferred_time_to: "12:00",
        is_emergency: true,
        client_phone: clients.client1.phone,
      },
      transaction
    );

    const visitDefs = [
      {
        key: "oldCompleted",
        notes: "[SEED] OLD_COMPLETED_480",
        client: "client1",
        filter: "nonRo",
        clientFilter: "client1NonRo",
        technician: "tech1",
        visitDate: offsetDate(-480),
        status: "completed",
        visitType: "maintenance",
        tds: 145,
        ph: 7.3,
        labor: 120,
        other: 1380,
        discount: 0,
        paid: 420,
        reviewerNotes: "اعتماد زيارة قديمة",
        details: [
          ["candle", 1, 1, 80, "company_stock", false, null],
          ["candle", 2, 1, 100, "company_stock", false, null],
          ["candle", 3, 1, 120, "company_stock", false, null],
        ],
      },
      {
        key: "olderCompleted",
        notes: "[SEED] OLDER_COMPLETED_420",
        client: "client1",
        filter: "nonRo",
        clientFilter: "client1NonRo",
        technician: "tech1",
        visitDate: offsetDate(-420),
        status: "completed",
        visitType: "maintenance",
        tds: 132,
        ph: 7.2,
        labor: 100,
        other: 0,
        discount: 0,
        paid: 280,
        reviewerNotes: "اعتماد زيارة سابقة",
        details: [
          ["candle", 1, 1, 80, "company_stock", false, null],
          ["candle", 2, 1, 100, "company_stock", false, null],
        ],
      },
      {
        key: "overdue",
        notes: "[SEED] OVERDUE_ASSIGNED_14",
        client: "client1",
        filter: "nonRo",
        clientFilter: "client1NonRo",
        technician: "tech1",
        visitDate: offsetDate(-14),
        status: "scheduled",
        visitType: "maintenance",
        tds: null,
        ph: null,
        labor: 100,
        other: 0,
        discount: 0,
        paid: 0,
        reviewerNotes: null,
        details: [
          ["candle", 1, 1, 80, "company_stock", false, "مجدولة ولم تنفذ"],
          ["candle", 2, 1, 100, "company_stock", false, "مجدولة ولم تنفذ"],
          ["candle", 4, 1, 150, "company_stock", false, "مجدولة ولم تنفذ"],
        ],
      },
      {
        key: "pendingReview",
        notes: "[SEED] PENDING_REVIEW_2",
        client: "client1",
        filter: "ro",
        clientFilter: "client1Ro",
        technician: "tech2",
        visitDate: offsetDate(-2),
        status: "pending_review",
        visitType: "repair",
        tds: 162,
        ph: 7.1,
        labor: 150,
        other: 30,
        discount: 20,
        paid: 250,
        reviewerNotes: null,
        details: [
          ["candle", 3, 1, 150, "company_stock", false, null],
          ["spare", "highPressure", 1, 150, "company_stock", true, "حساس ضغط عالي إضافي"],
          ["spare", "fitting", 2, 50, "company_stock", true, "وصلة إضافية"],
        ],
      },
      {
        key: "needsRevision",
        notes: "[SEED] NEEDS_REVISION_4",
        client: "client2",
        filter: "ro",
        clientFilter: "client2Ro",
        technician: "tech1",
        visitDate: offsetDate(-4),
        status: "needs_revision",
        visitType: "inspection",
        tds: 210,
        ph: 6.8,
        labor: 100,
        other: 0,
        discount: 0,
        paid: 0,
        reviewerNotes: "يرجى توضيح سبب عدم تغيير المرحلة 5 وإرفاق قراءة TDS.",
        details: [
          ["candle", 5, 1, 140, "company_stock", false, "العميل رفض التغيير الآن"],
        ],
      },
      {
        key: "today",
        notes: "[SEED] TODAY_IN_PROGRESS",
        client: "client1",
        filter: "ro",
        clientFilter: "client1Ro",
        technician: "tech1",
        visitDate: offsetDate(0),
        status: "in_progress",
        visitType: "maintenance",
        tds: 155,
        ph: 7.2,
        labor: 100,
        other: 0,
        discount: 0,
        paid: 0,
        reviewerNotes: null,
        details: [
          ["candle", 1, 1, 80, "company_stock", false, "قيد التنفيذ"],
          ["candle", 2, 1, 210, "company_stock", false, "قيد التنفيذ"],
        ],
      },
      {
        key: "recentCompleted",
        notes: "[SEED] RECENT_COMPLETED_7",
        client: "client2",
        filter: "ro",
        clientFilter: "client2Ro",
        technician: "tech2",
        visitDate: offsetDate(-7),
        status: "completed",
        visitType: "installation",
        tds: 118,
        ph: 7.4,
        labor: 140,
        other: 0,
        discount: 0,
        paid: 390,
        reviewerNotes: "اعتماد الزيارة",
        details: [
          ["candle", 6, 1, 260, "company_stock", false, null],
          ["spare", "tank", 1, 0, "gift_delivered", true, "تانك هدية تم تسليمه مسبقاً"],
        ],
      },
      {
        key: "client3Completed",
        notes: "[SEED] CLIENT3_COMPLETED_180",
        client: "client3",
        filter: "nonRo",
        clientFilter: "client3NonRo",
        technician: "tech1",
        visitDate: offsetDate(-180),
        status: "completed",
        visitType: "maintenance",
        tds: 140,
        ph: 7.2,
        labor: 110,
        other: 0,
        discount: 10,
        paid: 390,
        reviewerNotes: "زيارة عميل 3 معتمدة",
        details: [
          ["candle", 1, 1, 80, "company_stock", false, null],
          ["candle", 2, 1, 210, "company_stock", false, null],
          ["candle", 3, 1, 150, "company_stock", false, null],
        ],
      },
      {
        key: "client4PendingReview",
        notes: "[SEED] CLIENT4_PENDING_REVIEW_1",
        client: "client4",
        filter: "ro",
        clientFilter: "client4Ro",
        technician: "tech2",
        visitDate: offsetDate(-1),
        status: "pending_review",
        visitType: "repair",
        tds: 170,
        ph: 7.0,
        labor: 160,
        other: 25,
        discount: 20,
        paid: 300,
        reviewerNotes: null,
        details: [
          ["candle", 4, 1, 600, "company_stock", false, null],
          ["spare", "highPressure", 1, 150, "company_stock", true, "استبدال حساس ضغط عالي"],
        ],
      },
      {
        key: "client5Today",
        notes: "[SEED] CLIENT5_TODAY_SCHEDULED",
        client: "client5",
        filter: "ro",
        clientFilter: "client5Ro",
        technician: "tech1",
        visitDate: offsetDate(0),
        status: "scheduled",
        visitType: "maintenance",
        tds: null,
        ph: null,
        labor: 100,
        other: 0,
        discount: 0,
        paid: 0,
        reviewerNotes: null,
        details: [
          ["candle", 1, 1, 80, "company_stock", false, "زيارة اليوم"],
          ["candle", 2, 1, 210, "company_stock", false, "زيارة اليوم"],
        ],
      },
      {
        key: "client6Completed",
        notes: "[SEED] CLIENT6_COMPLETED_60",
        client: "client6",
        filter: "nonRo",
        clientFilter: "client6NonRo",
        technician: "tech2",
        visitDate: offsetDate(-60),
        status: "completed",
        visitType: "maintenance",
        tds: 125,
        ph: 7.3,
        labor: 130,
        other: 0,
        discount: 15,
        paid: 500,
        reviewerNotes: "اعتماد زيارة عميل 6",
        details: [
          ["candle", 1, 1, 80, "company_stock", false, null],
          ["candle", 4, 1, 600, "company_stock", false, null],
          ["spare", "pump", 1, 900, "company_stock", true, "استبدال طلمبة"],
        ],
      },
      {
        key: "upcoming",
        notes: "[SEED] UPCOMING_5",
        client: "client1",
        filter: "ro",
        clientFilter: "client1Ro",
        technician: "tech1",
        visitDate: offsetDate(5),
        status: "scheduled",
        visitType: "maintenance",
        tds: null,
        ph: null,
        labor: 100,
        other: 0,
        discount: 0,
        paid: 0,
        reviewerNotes: null,
        details: [
          ["candle", 7, 1, 280, "company_stock", false, "مجدولة لمستقبل قريب"],
        ],
      },
    ];

    const visits = {};
    const visitDetails = {};
    for (const def of visitDefs) {
      const client = clients[def.client];
      const filter = filters[def.filter];
      const technician = technicians[def.technician];
      const clientFilter = clientFilters[def.clientFilter];
      const visitAgeDays = Math.max(
        0,
        Math.round((today - new Date(def.visitDate)) / 86400000)
      );
      const isCompleted = def.status === "completed";
      const itemsTotal = def.details.reduce((sum, detail) => {
        const [kind, itemKey, qty, unitPrice, supplySource] = detail;
        const billable =
          (def.status === "completed" || def.status === "pending_review") &&
          (kind === "candle" ||
            (kind === "spare" && supplySource === "company_stock"));
        return sum + (billable ? Number(qty) * Number(unitPrice) : 0);
      }, 0);
      const totalCost = itemsTotal + def.labor + def.other - def.discount;
      const remainingAmount = Math.max(0, totalCost - def.paid);

      const visit = await findOrCreateAndUpdate(
        TechnicalVisit,
        { notes: def.notes },
        {
          client_id: client.id,
          filter_id: filter.id,
          client_filter_id: clientFilter.id,
          technician_id: technician.id,
          responsible_employee_id: users.employee.id,
          created_by: users.employee.id,
          visit_date: def.visitDate,
          scheduled_time: "10:00",
          visit_type: def.visitType,
          status: def.status,
          completed_at: isCompleted ? dateTime(-visitAgeDays) : null,
          tds: def.tds,
          ph: def.ph,
          labor_cost: def.labor,
          other_cost: def.other,
          discount_amount: def.discount,
          paid_amount: def.paid,
          total_cost_for_changed_items: itemsTotal,
          total_cost: totalCost,
          remaining_after_discount: totalCost,
          remaining_amount: remainingAmount,
          notes: def.notes,
          reviewer_notes: def.reviewerNotes,
          reviewed_by:
            isCompleted || def.status === "needs_revision"
              ? users.employee.id
              : null,
          reviewed_at:
            def.status === "needs_revision"
              ? dateTime(-4)
              : isCompleted
              ? dateTime(-visitAgeDays)
              : null,
        },
        transaction
      );
      visits[def.key] = visit;
      visitDetails[def.key] = [];

      for (const detailDef of def.details) {
        const [kind, itemKey, quantity, unitPrice, supplySource, isExtra, reason] = detailDef;
        const isCandle = kind === "candle";
        const stage = isCandle ? itemKey : null;
        const candle = isCandle ? candles[`stage${stage}`] : null;
        const spare = !isCandle ? spares[itemKey] : null;
        const item = candle || spare;
        const isExecuted = isCompleted || def.status === "pending_review";
        const executionStatus =
          def.status === "scheduled"
            ? "planned"
            : isExecuted
            ? "executed"
            : "rejected";
        const finalUnitPrice =
          isExecuted && supplySource === "company_stock"
            ? Number(unitPrice)
            : 0;
        const nextReplaceDate =
          isCompleted && isCandle
            ? addMonthsClamped(def.visitDate, candle.replacement_months)
            : null;

        const detail = await findOrCreateAndUpdate(
          VisitDetail,
          {
            visit_id: visit.id,
            item_type: isCandle ? "candle" : "spare_part",
            item_id: item.id,
            notes: reason || def.notes,
          },
          {
            visit_id: visit.id,
            client_id: client.id,
            filter_id: filter.id,
            client_filter_id: clientFilter.id,
            filter_candle_id: isCandle
              ? candleRowsByClientFilter[def.clientFilter][stage].id
              : null,
            technician_id: technician.id,
            item_type: isCandle ? "candle" : "spare_part",
            item_id: item.id,
            candle_type_id: isCandle ? candle.id : null,
            spare_part_id: isCandle ? null : spare.id,
            item_name: item.name,
            description: reason || null,
            last_changed_date: isExecuted ? def.visitDate : null,
            next_replace_date: nextReplaceDate,
            quantity,
            unit_price: finalUnitPrice,
            total_price: Number(finalUnitPrice) * quantity,
            notes: reason || def.notes,
            is_replaced: isExecuted,
            execution_status: executionStatus,
            is_extra: Boolean(isExtra),
            extra_reason: isExtra ? reason : null,
            rejection_reason: executionStatus === "rejected" ? reason : null,
            supply_source: supplySource,
            cost_price_snapshot: item.purchase_price,
            effect_applied_at: isCompleted ? dateTime(-visitAgeDays) : null,
          },
          transaction
        );
        visitDetails[def.key].push(detail);
      }
    }

    for (const key of [
      "oldCompleted",
      "olderCompleted",
      "recentCompleted",
      "client3Completed",
      "client6Completed",
    ]) {
      const visit = visits[key];
      const details = visitDetails[key];
      for (const detail of details) {
        const commissionSettingKey =
          detail.item_type === "candle"
            ? "candle_change"
            : "spare_part_change";
        const settingValue =
          commissionSettingKey === "candle_change" ? 15 : 20;
        await findOrCreateAndUpdate(
          TechnicianCommission,
          {
            technician_id: visit.technician_id,
            visit_details_id: detail.id,
            commission_type: commissionSettingKey,
          },
          {
            technician_id: visit.technician_id,
            visit_details_id: detail.id,
            commission_type: commissionSettingKey,
            commission_amount: Number(detail.quantity) * settingValue,
            commission_date: detail.last_changed_date,
            description: `Unified seed commission for visit ${visit.id}`,
            is_paid: false,
            created_by: users.employee.id,
          },
          transaction
        );
      }
    }

    await technicians.tech1.update(
      {
        total_commission: 45 + 30 + 45,
      },
      { transaction }
    );
    await technicians.tech2.update(
      {
        total_commission:
          15 +
          20 +
          15 +
          15 +
          20,
      },
      { transaction }
    );

    const maintenanceInstallment = await findOrCreateAndUpdate(
      Installment,
      {
        technical_visit_id: visits.oldCompleted.id,
        installment_type: "maintenance_remaining",
      },
      {
        client_id: clients.client1.id,
        filter_id: filters.nonRo.id,
        technical_visit_id: visits.oldCompleted.id,
        installment_type: "maintenance_remaining",
        selling_price: 1800,
        total_amount: 1800,
        down_payment: 420,
        financed_amount: 1380,
        interest_rate: 0,
        total_interest: 0,
        monthly_payment: 1380,
        installment_months: 1,
        remaining_amount: 1380,
        paid_amount: 0,
        start_date: offsetDate(-480),
        end_date: addMonthsClamped(offsetDate(-480), 1),
        status: "active",
        is_insured: false,
        created_by: users.employee.id,
        notes: "Unified seed maintenance remaining",
      },
      transaction
    );

    const recentMaintenanceInstallment = await findOrCreateAndUpdate(
      Installment,
      {
        technical_visit_id: visits.recentCompleted.id,
        installment_type: "maintenance_remaining",
      },
      {
        client_id: clients.client2.id,
        filter_id: filters.ro.id,
        technical_visit_id: visits.recentCompleted.id,
        installment_type: "maintenance_remaining",
        selling_price: 400,
        total_amount: 400,
        down_payment: 390,
        financed_amount: 10,
        interest_rate: 0,
        total_interest: 0,
        monthly_payment: 10,
        installment_months: 1,
        remaining_amount: 10,
        paid_amount: 0,
        start_date: offsetDate(-7),
        end_date: addMonthsClamped(offsetDate(-7), 1),
        status: "active",
        is_insured: false,
        created_by: users.employee.id,
        notes: "Unified seed recent maintenance remaining",
      },
      transaction
    );

    const productInstallment = await findOrCreateAndUpdate(
      Installment,
      { notes: "Unified seed product installment" },
      {
        client_id: clients.client1.id,
        product_id: products.ro.id,
        installment_type: "product",
        selling_price: 2500,
        total_amount: 2500,
        down_payment: 500,
        financed_amount: 2000,
        interest_rate: 0,
        total_interest: 0,
        monthly_payment: 400,
        installment_months: 5,
        remaining_amount: 2000,
        paid_amount: 0,
        start_date: offsetDate(-90),
        end_date: addMonthsClamped(offsetDate(-90), 5),
        status: "active",
        created_by: users.employee.id,
        notes: "Unified seed product installment",
      },
      transaction
    );

    const filterInstallment = await findOrCreateAndUpdate(
      Installment,
      { notes: "Unified seed filter installment" },
      {
        client_id: clients.client2.id,
        filter_id: filters.ro.id,
        installment_type: "filter",
        selling_price: filters.ro.selling_price,
        total_amount: 6500,
        down_payment: 1000,
        financed_amount: 5500,
        interest_rate: 30,
        total_interest: 1650,
        monthly_payment: 550,
        installment_months: 10,
        remaining_amount: 5500,
        paid_amount: 0,
        start_date: offsetDate(-180),
        end_date: addMonthsClamped(offsetDate(-180), 10),
        status: "active",
        created_by: users.employee.id,
        notes: "Unified seed filter installment",
      },
      transaction
    );

    for (const [reference, installment, amount, date, collector] of [
      ["PAY-UNIFIED-001", productInstallment, 500, offsetDate(-60), technicians.tech2],
      ["PAY-UNIFIED-002", filterInstallment, 550, offsetDate(-30), technicians.tech2],
    ]) {
      await findOrCreateAndUpdate(
        InstallmentPayment,
        { reference_number: reference },
        {
          installment_id: installment.id,
          client_id: installment.client_id,
          payment_amount: amount,
          payment_date: date,
          payment_method: "cash",
          reference_number: reference,
          collector_id: collector.id,
          employee_id: users.employee.id,
          created_by: users.employee.id,
          status: "paid",
        },
        transaction
      );
    }

    const invoice = await findOrCreateAndUpdate(
      Invoice,
      {
        technical_visit_id: visits.recentCompleted.id,
        notes: "Unified seed invoice",
      },
      {
        client_id: clients.client2.id,
        technical_visit_id: visits.recentCompleted.id,
        invoice_date: offsetDate(-7),
        due_date: offsetDate(23),
        subtotal: 400,
        tax_rate: 0,
        tax_amount: 0,
        discount_rate: 0,
        discount_amount: 0,
        total_amount: 400,
        paid_amount: 390,
        remaining_amount: 10,
        status: "sent",
        payment_terms: "Cash",
        notes: "Unified seed invoice",
        created_by: users.employee.id,
      },
      transaction
    );

    for (const item of [
      ["candle", candles.stage6.id, candles.stage6.name, 1, 260, 260],
      ["service", 0, "Maintenance Service", 1, 140, 140],
    ]) {
      await findOrCreateAndUpdate(
        InvoiceItem,
        { invoice_id: invoice.id, item_name: item[2] },
        {
          invoice_id: invoice.id,
          item_type: item[0],
          item_id: item[1],
          item_name: item[2],
          quantity: item[3],
          unit_price: item[4],
          total_price: item[5],
          description: item[2],
        },
        transaction
      );
    }

    for (const def of visitDefs) {
      const visit = visits[def.key];
      const detail = visitDetails[def.key][0];
      const status =
        def.status === "completed"
          ? "completed"
          : def.status === "in_progress"
          ? "in_progress"
          : "pending";
      await findOrCreateAndUpdate(
        DailyAssignment,
        { visit_id: visit.id },
        {
          technician_id: visit.technician_id,
          assignment_date: visit.visit_date,
          assignment_time: "10:00",
          assignment_type:
            def.visitType === "maintenance" ? "maintenance" : "technical_visit",
          client_id: visit.client_id,
          filter_id: visit.filter_id,
          visit_id: visit.id,
          visit_detail_id: detail.id,
          priority: def.key === "overdue" ? "high" : "medium",
          status,
          expected_amount: def.paid,
          collected_amount: def.paid,
          commission_amount: 15,
          required_candles: def.details
            .filter((item) => item[0] === "candle")
            .map((item) => item[1]),
          notes: def.notes,
          completion_notes: def.status === "completed" ? "Completed seed visit" : null,
          review_status:
            def.status === "completed"
              ? "approved"
              : def.status === "needs_revision"
              ? "rejected"
              : "pending",
          reviewed_by:
            def.status === "completed" || def.status === "needs_revision"
              ? users.employee.id
              : null,
          reviewed_at:
            def.status === "completed" || def.status === "needs_revision"
              ? visit.reviewed_at
              : null,
          review_notes: def.reviewerNotes,
          completed_at: def.status === "completed" ? visit.completed_at : null,
          created_by: users.employee.id,
        },
        transaction
      );
    }

    await findOrCreateAndUpdate(
      VisitRating,
      { visit_id: visits.recentCompleted.id },
      {
        visit_id: visits.recentCompleted.id,
        client_id: clients.client2.id,
        technician_id: technicians.tech2.id,
        overall_rating: 5,
        punctuality_rating: 5,
        professionalism_rating: 5,
        work_quality_rating: 5,
        communication_rating: 5,
        client_comments: "Excellent service!",
        would_recommend: true,
        is_anonymous: false,
      },
      transaction
    );

    await findOrCreateAndUpdate(
      TechnicianDailySummary,
      {
        technician_id: technicians.tech1.id,
        summary_date: offsetDate(0),
      },
      {
        technician_id: technicians.tech1.id,
        summary_date: offsetDate(0),
        total_assignments: 3,
        completed_assignments: 2,
        postponed_assignments: 0,
        cancelled_assignments: 0,
        total_collected: 420,
        total_commission: 45,
        installment_collections: 0,
        technical_visits: 3,
        average_rating: 4.8,
      },
      transaction
    );

    await transaction.commit();

    console.log("Unified seed completed.");
    console.log({
      governorates: Object.keys(governorates).length,
      users: Object.keys(users).length,
      clients: Object.keys(clients).length,
      filters: Object.keys(filters).length,
      candle_types: Object.keys(candles).length,
      spare_parts: Object.keys(spares).length,
      client_filters: Object.keys(clientFilters).length,
      technical_visits: Object.keys(visits).length,
      visit_details: Object.values(visitDetails).flat().length,
      maintenance_installment_id: maintenanceInstallment.id,
      recent_maintenance_installment_id: recentMaintenanceInstallment.id,
    });
  } catch (error) {
    await transaction.rollback();
    console.error("Unified seed failed; transaction rolled back:", error);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}

seed();
