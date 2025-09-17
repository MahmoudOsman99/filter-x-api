require("dotenv").config();
const {
  sequelize,
  User,
  Governorate,
  CommissionSetting,
  Technician,
  Client,
  Filter,
  CandleType,
  SparePart,
  Product,
  Installment,
  InstallmentPayment,
  TechnicalVisit,
  VisitDetail,
  Invoice,
  InvoiceItem,
  TechnicianCommission,
  DailyAssignment,
  VisitRating,
  ClientRequest,
  TechnicianDailySummary,
  Supplier,
} = require("../models");
const bcrypt = require("bcryptjs");
const { roles } = require("../config/roles");
const { date } = require("joi");

const seedDatabase = async () => {
  try {
    console.log("Database synced successfully (via migrations).");

    // Create Admin User
    const hashedPassword = await bcrypt.hash("osman123", 10);
    const osmanUser = await User.create({
      full_name: "Mahmoud Osman",
      username: "osman",
      email: "osman@filterx.com",
      password_hash: hashedPassword, // Corrected field name
      phone: "01000249042",
      role: roles.ADMIN,
      is_active: true,
    });
    console.log("Admin user -Osman- created.");

    // Create some Governorates
    const governorates = await Governorate.bulkCreate([
      { name: "السويس" },
      { name: "الاسماعيلية" },
      { name: "المطرية" },
      { name: "الجيزة" },
      { name: "الإسكندرية" },
      { name: "الشرقية" },
      { name: "الغربية" },
    ]);
    console.log("Governorates created.");

    // Create a Supplier
    const supplier = await Supplier.create({
      name: "Supplier A",
      company_name: "Supplier A Co.",
      phone: "0123456789",
      email: "supplierA@example.com",
      governorate_id: governorates[0].id,
    });
    console.log("Supplier created.");

    // Create Commission Settings
    await CommissionSetting.bulkCreate([
      {
        setting_key: "candle_change_commission",
        setting_value: 15,
        description: "Commission for each candle change",
        category: "technical",
      },
      {
        setting_key: "installation_bonus",
        setting_value: 15,
        description: "Bonus for every installment payment",
        category: "technical",
      },
      {
        setting_key: "technical_visit_bonus",
        setting_value: 20,
        description: "Bonus for technical visit ",
        category: "technical",
      },
    ]);
    console.log("Commission settings created.");

    // Create a Technician (linked to a User)
    const technicianUser = await User.create({
      full_name: "Technician Osman",
      username: "tech1",
      email: "tech1@filterx.com",
      password_hash: await bcrypt.hash("osman123", 10), // Corrected field name
      phone: "01000249042",
      role: roles.TECHNICIAN,
      is_active: true,
    });
    const technician = await Technician.create({
      user_id: technicianUser.id,
      name: technicianUser.full_name, // Populate name from user's full_name
      phone: technicianUser.phone, // Populate phone from user's phone
      governorate_id: governorates[0].id,
      hire_date: new Date(),
      is_active: true,
    });
    console.log("Technician Osman created.");

    // Create a Technician (linked to a User)
    const technician2User = await User.create({
      full_name: "Technician Two",
      username: "tech2",
      email: "tech2@filterx.com",
      password_hash: await bcrypt.hash("tech123", 10), // Corrected field name
      phone: "01552359042",
      role: roles.TECHNICIAN,
      is_active: true,
    });
    const technician2 = await Technician.create({
      user_id: technicianUser.id,
      name: technicianUser.full_name, // Populate name from user's full_name
      phone: technicianUser.phone, // Populate phone from user's phone
      governorate_id: governorates[0].id,
      hire_date: new Date(),
      salary: 4000,
      is_active: true,
    });
    console.log("Technician 2 created.");

    // Create a Client (linked to a User)
    const clientUser = await User.create({
      full_name: "first client",
      username: "clientA",
      email: "clientA@example.com",
      password_hash: await bcrypt.hash("client123", 10), // Corrected field name
      phone: "0111234567",
      role: roles.CLIENT,
      is_active: true,
    });
    const clientUser2 = await User.create({
      full_name: "Second client",
      username: "clientB",
      email: "clientB@example.com",
      password_hash: await bcrypt.hash("client123", 10), // Corrected field name
      phone: "0111234567",
      role: roles.CLIENT,
      is_active: true,
    });
    const client = await Client.create({
      user_id: clientUser.id,
      name: clientUser.full_name, // Corrected: Use clientUser.full_name for the 'name' field
      cardNumber: 1,
      client_grade: "vip",
      phone: "01552359042",
      address: "Suez",
      governorate_id: governorates[0].id,
      registration_date: new Date(),
    });
    const client2 = await Client.create({
      user_id: clientUser2.id,
      name: clientUser2.full_name, // Corrected: Use clientUser.full_name for the 'name' field
      cardNumber: 2,
      client_grade: "not-consist",
      phone: "01000249042",
      address: "123 Main St, Cairo",
      governorate_id: governorates[1].id,
      registration_date: new Date(),
    });
    console.log("Client created.");

    // Create a Filter for the client
    const filter = await Filter.create({
      client_id: client.id,
      serial_number: "FX-001",
      installation_date: new Date("2023-01-01"),
      last_maintenance_date: new Date(),
      next_maintenance_date: new Date(
        new Date().setMonth(new Date().getMonth() + 3)
      ),
      filter_type: "5-stage non-RO",
      status: "active",
      name: "Filter-X 5 Stage",
      stages_count: 5,
      is_ro: false,
      warranty_in_months: 24,
      purchase_price: 500,
      selling_price: 800,
      supplier_id: supplier.id,
      model: "FX-7",
      manufacturing_date: new Date("2023-01-01"),
      country_of_origin: "China",
    });
    // Create a Filter for the client
    const filter2 = await Filter.create({
      client_id: client2.id,
      serial_number: "FX-002",
      installation_date: new Date(),
      last_maintenance_date: new Date(),
      next_maintenance_date: new Date(
        new Date().setMonth(new Date().getMonth() + 6)
      ),
      filter_type: "7-stage RO",
      status: "active",
      name: "Filter-X 7 Stage",
      stages_count: 7,
      is_ro: true,
      warranty_in_months: 24,
      purchase_price: 3050,
      selling_price: 5700,
      supplier_id: supplier.id,
      model: "FX-7",
      country_of_origin: "turky",
    });
    console.log("2 Filter created.");

    // Create some Candle Types
    const candleType1 = await CandleType.create({
      name: "PP Sediment Filter",
      description: "Removes sand, silt, dirt, and rust particles.",
      position: 1,
      origin_country: "taiwan",
      replacement_months: 3,
      is_for_ro_only: false,
      purchase_price: 10,
      selling_price: 20,
      supplier_id: supplier.id,
    });
    const candleType2 = await CandleType.create({
      name: "GAC Carbon Filter",
      description: "Removes chlorine, taste, and odor.",
      position: 2,
      origin_country: "taiwan",
      replacement_months: 6,
      is_for_ro_only: false,
      purchase_price: 85,
      selling_price: 180,
      supplier_id: supplier.id,
    });
    console.log("Candle Types created.");

    // Create some Spare Parts
    const sparePart1 = await SparePart.create({
      name: "RO Membrane",
      description: "Reverse Osmosis Membrane",
      purchase_price: 150,
      selling_price: 250,
      current_stock: 50,
      supplier_id: supplier.id,
      category: "other",
    });
    const sparePart2 = await SparePart.create({
      name: "Faucet",
      description: "Water Dispensing Faucet",
      purchase_price: 75,
      selling_price: 120,
      current_stock: 100,
      supplier_id: supplier.id,
      category: "other",
    });
    console.log("Spare Parts created.");

    // Create some Products
    const product1 = await Product.create({
      name: "Filter-X Home RO System",
      description: "Advanced 7-stage RO system",
      category: "filter",
      selling_price: 2500,
      purchase_price: 1800,
      current_stock: 20,
      minimum_stock: 5,
      supplier_id: supplier.id,
      sku: "FX-RO-7S",
    });
    const product2 = await Product.create({
      name: "Water Cooler",
      description: "Hot and Cold Water Cooler",
      category: "accessory",
      selling_price: 1200,
      purchase_price: 900,
      current_stock: 15,
      minimum_stock: 3,
      supplier_id: supplier.id,
      sku: "WC-HC-001",
    });
    console.log("Products created.");

    // Create a Technical Visit
    const technicalVisit = await TechnicalVisit.create({
      client_id: client.id,
      technician_id: technician.id,
      filter_id: filter.id,
      visit_date: new Date(),
      visit_type: "maintenance",
      status: "completed",
      visit_notes: "Routine maintenance and filter check.",
      responsible_employee_id: osmanUser.id,
      created_by: osmanUser.id,
    });
    // Create a Technical Visit
    const technicalVisit2 = await TechnicalVisit.create({
      client_id: client2.id,
      technician_id: technician.id,
      filter_id: filter2.id,
      visit_date: new Date(),
      visit_type: "maintenance",
      status: "scheduled",
      visit_notes: "Routine maintenance and filter check.",
      responsible_employee_id: osmanUser.id,
      created_by: osmanUser.id,
    });
    console.log("Technical Visit 2 created.");

    // Create Visit Details for the Technical Visit
    await VisitDetail.bulkCreate([
      {
        visit_id: technicalVisit.id,
        item_type: "candle",
        item_id: candleType1.id,
        candle_type_id: candleType1.id,
        quantity: 1,
        unit_price: 20,
        total_price: 20,
        item_name: candleType1.name,
        last_changed_date: new Date(
          new Date().setMonth(new Date().getMonth() - 6)
        ),
        next_replace_date: new Date(
          new Date().setMonth(new Date().getMonth() + 1)
        ),
        created_at: new Date(),
      },
      {
        visit_id: technicalVisit.id,
        item_type: "candle",
        item_id: candleType1.id,
        candle_type_id: candleType2.id,
        quantity: 2,
        unit_price: 180,
        total_price: 360,
        item_name: candleType2.name,
        last_changed_date: new Date(
          new Date().setMonth(new Date().getMonth() - 13)
        ),
        next_replace_date: new Date(
          new Date().setMonth(new Date().getMonth() - 4)
        ),
        created_at: new Date(),
      },
      {
        visit_id: technicalVisit.id,
        item_type: "spare_part",
        item_id: sparePart1.id,
        spare_part_id: sparePart1.id,
        quantity: 1,
        unit_price: 250,
        total_price: 250,
        item_name: sparePart1.name,
        last_changed_date: new Date(
          new Date().setMonth(new Date().getMonth() - 12)
        ),
        next_replace_date: new Date(
          new Date().setMonth(new Date().getMonth() - 2)
        ),
        created_at: new Date(),
      },
      {
        visit_id: technicalVisit2.id,
        item_type: "candle",
        item_id: candleType2.id,
        candle_type_id: candleType2.id,
        quantity: 1,
        unit_price: 220,
        total_price: 220,
        item_name: candleType2.name,
        last_changed_date: new Date(
          new Date().setMonth(new Date().getMonth() - 9)
        ),
        next_replace_date: new Date(
          new Date().setMonth(new Date().getMonth() - 1)
        ),
        created_at: new Date(),
      },
      {
        visit_id: technicalVisit2.id,
        item_type: "spare_part",
        item_id: sparePart2.id,
        spare_part_id: sparePart2.id,
        quantity: 1,
        unit_price: 250,
        total_price: 250,
        item_name: sparePart1.name,
        last_changed_date: new Date(
          new Date().setMonth(new Date().getMonth() - 4)
        ),
        next_replace_date: new Date(
          new Date().setMonth(new Date().getMonth()) + 3
        ),
        created_at: new Date(),
      },
    ]);
    const visit_details1 = await VisitDetail.create({
      visit_id: technicalVisit2.id,
      item_type: "candle",
      item_id: candleType2.id,
      candle_type_id: candleType2.id,
      quantity: 1,
      unit_price: 50,
      total_price: 50,
      item_name: candleType2.name,
      last_changed_date: new Date(
        new Date().setMonth(new Date().getMonth() - 5)
      ),
      next_replace_date: new Date(
        new Date().setMonth(new Date().getMonth() - 2)
      ),
      created_at: new Date(),
    });
    console.log("Visit Details created.");

     // Create Technician Commission
     await TechnicianCommission.create({
      technician_id: technician.id,
      visit_details_id: visit_details1.id,
      commission_type: "visit_bonus",
      commission_amount: 15,
      commission_date: new Date(
        new Date().setMonth(new Date().getMonth() - 5)
      ),
      description: "Bonus for completing maintenance visit",
      created_by: osmanUser.id,
    });
    console.log("Technician Commission created.");


    // Create an Installment
    const installment = await Installment.create({
      client_id: client.id,
      product_id: product1.id,
      total_amount: 2500,
      down_payment: 500,
      financed_amount: 2000,
      monthly_payment: 400,
      installment_months: 5,
      remaining_amount: 2000,
      is_insured: true,
      notes: "Notes for new installments",
      start_date: new Date(),
      end_date: new Date(new Date().setMonth(new Date().getMonth() + 4)),
      status: "active",
      created_by: osmanUser.id,
    });
    const installment2 = await Installment.create({
      client_id: client2.id,
      filter_id: filter.id,
      installment_type: "filter",
      selling_price: filter.selling_price,
      total_amount: 6500,
      down_payment: 1000,
      financed_amount: 5500,
      interest_rate: 30,
      total_interest: 1650,
      installment_months: 10,
      monthly_payment: 550,
      remaining_amount: 5500,
      start_date: new Date(),
      end_date: new Date(new Date().setMonth(new Date().getMonth() + 10)),
      status: "active",
      created_by: osmanUser.id,
    });
    console.log("Installment 2 for filter created.");

    // Create an Installment Payment
    await InstallmentPayment.create({
      installment_id: installment.id,
      payment_amount: 500,
      payment_date: new Date(),
      payment_method: "cash",
      reference_number: "PAY-001",
      user_id: osmanUser.id,
      collector_id: technician.id,
    });
    console.log("Installment Payment created.");


    // Create an Installment Payment for installment 2
    await InstallmentPayment.create({
      installment_id: installment2.id,
      payment_amount: 550,
      payment_date: new Date(
        new Date().setMonth(new Date().getMonth() - 2)
      ),
      payment_method: "bank_transfer",
      reference_number: "instapay",
      notes: "instapay transfer",
      user_id: osmanUser.id,
      collector_id: technician2.id,
    });
    console.log("Installment Payment 2 for installment 2 created.");

    // Create an Invoice
    const invoice = await Invoice.create({
      client_id: client.id,
      invoice_number: "INV-001",
      invoice_date: new Date(),
      subtotal: 270,
      total_amount: 270,
      status: "paid",
      created_by: osmanUser.id,
      technical_visit_id: technicalVisit.id,
    });
    console.log("Invoice created.");

    // Create Invoice Items
    await InvoiceItem.bulkCreate([
      {
        invoice_id: invoice.id,
        item_type: "candle",
        item_id: candleType1.id,
        quantity: 1,
        unit_price: 20,
        total_price: 20,
        item_name: candleType1.name,
      },
      {
        invoice_id: invoice.id,
        item_type: "spare_part",
        item_id: sparePart2.id,
        quantity: 1,
        unit_price: 250,
        total_price: 250,
        item_name: sparePart2.name,
      },
    ]);
    console.log("Invoice Items created.");

   
    // Create Daily Assignment
    await DailyAssignment.create({
      technician_id: technician.id,
      assignment_date: new Date(),
      assignment_type: "technical_visit",
      client_id: client.id,
      priority: "high",
      notes: "Scheduled maintenance for client A",
      status: "completed",
      collected_amount: 300,
      commission_amount: 20,
      created_by: osmanUser.id,
    });
    console.log("Daily Assignment created.");

    // Create Visit Rating
    await VisitRating.create({
      visit_id: technicalVisit.id,
      client_id: client.id,
      technician_id: technician.id,
      overall_rating: 5,
      punctuality_rating: 5,
      professionalism_rating: 5,
      work_quality_rating: 5,
      communication_rating: 5,
      client_comments: "Excellent service!",
      would_recommend: true,
      is_anonymous: false,
    });
    console.log("Visit Rating created.");

    // Create client Request
    await ClientRequest.create({
      client_id: client.id,
      request_type: "maintenance",
      subject: "Filter not working",
      description: "My filter stopped working suddenly.",
      preferred_date: new Date(new Date().setDate(new Date().getDate() + 2)),
      preferred_time_from: "10:00",
      preferred_time_to: "12:00",
      is_emergency: true,
      status: "pending",
      client_phone: client.phone,
    });
    console.log("client Request created.");

    // Create Technician Daily Summary
    await TechnicianDailySummary.create({
      technician_id: technician.id,
      summary_date: new Date(),
      total_assignments: 1,
      completed_assignments: 1,
      postponed_assignments: 0,
      cancelled_assignments: 0,
      total_collected: 300,
      total_commission: 20,
      installment_collections: 0,
      technical_visits: 1,
      average_rating: 5,
    });
    console.log("Technician Daily Summary created.");

    console.log("All seed data inserted successfully!");
  } catch (error) {
    console.error("Error seeding database:", error);
  } finally {
    await sequelize.close();
  }
};

seedDatabase();
