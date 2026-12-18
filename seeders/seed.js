require("dotenv").config();
const invoiceService  = require("../services/invoice.service");
const {
  sequelize,
  User,
  Governorate,
  CommissionSetting,
  Technician,
  Client,
  // ClientContractDetails,
  // ClientContractDetails,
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
const ClientContractDetails = require('../models/clientContract.model');
const { assign } = require("nodemailer/lib/shared");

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
      { name: "السويس", },
      { name: "الاسماعيلية" },
      { name: "المطرية" },
    ]);
    console.log("Governorates created.");

    // Create a Supplier
    const supplier = await Supplier.create({
      name: "Supplier A",
      company_name: "Supplier A Co.",
      phone: "01000249042",
      email: "supplierA@example.com",
      governorate_id: governorates[0].id,
    });
    const supplier2 = await Supplier.create({
      name: "A one",
      company_name: "A one technology",
      phone: "01096826644",
      email: "supplierA@example.com",
      adress: "Banha",
      governorate_id: governorates[0].id,
    });
    console.log("Supplier created.");

    // Create Commission Settings
    await CommissionSetting.bulkCreate([
      {
        setting_key: "candle_change",
        setting_value: 15,
        description: "Commission for each candle change",
        category: "technical",
      },
      {
        setting_key: "spare_part_change",
        setting_value: 20.0,
        description: "Commission for each spare part change",
        category: "technical",
      },
      {
        setting_key: "installment_payment_collection",
        setting_value: 15.0,
        description: "Commission percentage for installment collections",
        category: "financial",
      },
      {
        setting_key: "installation",
        setting_value: 100.0,
        description: "Fixed commission for installation visits",
        category: "technical",
      },
      {
        setting_key: "visit_bonus",
        setting_value: 10.0,
        description: "Fixed bonus for each completed visit",
        category: "technical",
      },
      {
        setting_key: "special_bonus",
        setting_value: 50.0,
        description: "Special bonus for exceptional performance",
        category: "general",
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
      hire_date: new Date("2022-04-15"),
      is_active: true,
    });
    console.log("Technician Osman created.");

    // Create a Technician (linked to a User)
    const technician2User = await User.create({
      full_name: "Abdo Technician",
      username: "tech2",
      email: "tech2@filterx.com",
      password_hash: await bcrypt.hash("tech123", 10), // Corrected field name
      phone: "01552359042",
      role: roles.TECHNICIAN,
      is_active: true,
    });
    const technician2 = await Technician.create({
      user_id: technician2User.id,
      name: technician2User.full_name, // Populate name from user's full_name
      phone: technician2User.phone, // Populate phone from user's phone
      governorate_id: governorates[0].id,
      hire_date: new Date(),
      salary: 3500.0,
      is_active: true,
    });
    console.log("Technician 2 created.");

    // Create an Employee (linked to a User)
    const employeeUser = await User.create({
      full_name: "عبده احمد",
      username: "emp1",
      email: "ahmed@filterx.com",
      password_hash: await bcrypt.hash("ahmed123", 10), // Corrected field name
      phone: "01011234567",
      role: roles.EMPLOYEE,
      is_active: true,
    });
    console.log("Employee Ahmed created.");

    // Create an Manager (linked to a User)
    const managerUser = await User.create({
      full_name: "محمود عثمان",
      username: "osmanManager",
      email: "osmanManager@filterx.com",
      password_hash: await bcrypt.hash("osman123", 10), // Corrected field name
      phone: "01000249042",
      role: roles.MANAGER,
      is_active: true,
    });
    console.log("Manager Osman created.");

    // Create a Client (linked to a User)
    const clientUser = await User.create({
      full_name: "العميل الأول",
      username: "clientA",
      email: "clientA@filterx.com",
      password_hash: await bcrypt.hash("client123", 10), // Corrected field name
      phone: "0111234567",
      role: roles.CLIENT,
      is_active: true,
    });
    const clientUser2 = await User.create({
      full_name: "العميل الثاني",
      username: "clientB",
      email: "clientB@filterx.com",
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
      latitude: 30.0444, // Example latitude
      longitude: 31.2357, // Example longitude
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
    const nonRoFilter = await Filter.create({
      // client_id: client.id,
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
      purchase_price: 1000,
      selling_price: 1800,
      supplier_id: supplier.id,
      model: "FX-5",
      manufacturing_date: new Date("2026-01-01"),
      country_of_origin: "taiwan",
    });
    // Create a Filter for the client
    const roFilter = await Filter.create({
      // client_id: client2.id,
      serial_number: "FX-002",
      installation_date: new Date(),
      last_maintenance_date: new Date(),
      next_maintenance_date: new Date(
        new Date().setMonth(new Date().getMonth() + 3)
      ),
      filter_type: "7-stage RO",
      status: "active",
      name: "Filter-X 7 Stage",
      stages_count: 7,
      is_ro: true,
      warranty_in_months: 24,
      purchase_price: 4000,
      selling_price: 6800,
      supplier_id: supplier.id,
      model: "FX-7",
      country_of_origin: "taiwan",
    });
    console.log("2 Filter created.");

    const clientContractDetails = await ClientContractDetails.create({
      client_id: client.id,
      filter_id: nonRoFilter.id,
      product_id: null,
      is_internal: true,
      notes: "Contract for Filter-X 5 Stage",
      registration_date: new Date(),
      // make last visit date since 4 months 
      last_visit_date: new Date(new Date().setMonth(new Date().getMonth() - 4)),
      next_maintenance_date: new Date(new Date().setMonth(new Date().getMonth() - 1)),
      //total purchases must be calculated from all invoices for this client
      total_purchases: nonRoFilter.selling_price,
    });
    const clientContractDetails2 = await ClientContractDetails.create({
      client_id: client.id,
      filter_id: roFilter.id,
      product_id: null,
      is_internal: true,
      notes: "Contract for Filter-X 7 Stage",
      registration_date: new Date(),
      // make last visit date since 4 months 
      last_visit_date: new Date(new Date().setMonth(new Date().getMonth() - 4)),
      next_maintenance_date: new Date(new Date().setMonth(new Date().getMonth() - 1)),
      //total purchases must be calculated from all invoices for this client
      total_purchases: roFilter.selling_price,
    });

    console.log("2 Client Contract Details created.");

    const clientContractDetails3 = await ClientContractDetails.create({
      client_id: client2.id,
      filter_id: roFilter.id,
      product_id: null,
      is_internal: true,
      notes: "Contract for Filter-X 7 Stage",
      registration_date: new Date(),
      // make last visit date since 4 months 
      last_visit_date: new Date(new Date().setMonth(new Date().getMonth() - 4)),
      next_maintenance_date: new Date(new Date().setMonth(new Date().getMonth() - 1)),
      //total purchases must be calculated from all invoices for this client
      total_purchases: roFilter.selling_price,
    });
    console.log("3 Client Contract Details created.");

    // add product to a client contract details
    // const product = await Product.create({
    //   name: "Water Cooler Dispenser",
    //   client_id: client.id,
    //   description: "Hot and Cold Water Dispenser",
    //   category: "dispenser",
    //   selling_price: 5500,
    //   purchase_price: 4000,
    //   current_stock: 3,
    //   minimum_stock: 1,
    //   supplier_id: supplier.id,
    //   sku: "WCD-001",
    // });

    // clientContractDetails.product_id = product.id;
    // await clientContractDetails.save();
    // console.log("Product created and linked to Client Contract Details.");

    // // Create another Employee (linked to a User)
    // const employeeUser2 = await User.create({
    //   full_name: "Employee Sara",
    //   username: "emp2",
    //   email: "sara@filterx.com",

    // });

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
      purchase_price: 115,
      selling_price: 210,
      supplier_id: supplier.id,
    });
    console.log("Candle Types created.");


    const candle3 = await CandleType.create({
      name: "Membrane lexpure indian",
      description: "ممبرين ليكس بيور هندي ٧٥ جالون لفلاتر او انظمة المعالجة فقط RO",
      position: 4,
      origin_country: "taiwan",
      replacement_months: 18,
      imageUrl: "",
      
      current_stock: 15,
      is_for_ro_only: true,
      purchase_price: 180,
      selling_price: 600,
      country_of_origin: "indian",
      supplier_id: supplier2.id,
    });

    // Create some Spare Parts
    const fourWaySparePart = await SparePart.create({
      name: "four way valve",
      description: "Standard four way valve for water systems",
      purchase_price: 75,
      selling_price: 150,
      current_stock: 20,
      imageUrl: "",
      specifications: "ro",
      description: "this is a description for this part",
      supplier_id: supplier.id,
      category: "four_way",
      country_of_origin: "taiwan",
      warranty_months: 6,
    });
    const pumpSparePart = await SparePart.create({
      name: "Lexpure Pump",
      description: "Lexpure Booster Pump for RO Systems",
      purchase_price: 450,
      selling_price: 900,
      current_stock: 5,
      specifications: "100 GPD, 24V",
      supplier_id: supplier.id,
      category: "pump",
      country_of_origin: "india",
      warranty_months: 12,
    });
    const adaptorSparePart = await SparePart.create({
      name: "RO Adaptor",
      description: "Adaptor for RO System Connections",
      purchase_price: 125,
      selling_price: 250,
      current_stock: 10,
      specifications: "24V",
      supplier_id: supplier.id,
      category: "adaptor",
      country_of_origin: "turky",
      warranty_months: 0,
    });
    const highPressureSparePart = await SparePart.create({
      name: "High Pressure sensor",
      description: "High Pressure sensor for RO Systems",
      purchase_price: 75,
      selling_price: 150,
      current_stock: 20,
      supplier_id: supplier.id,
      category: "high_pressure",
      country_of_origin: "taiwan",
      warranty_months: 6,
    });
    const lowPressureSparePart = await SparePart.create({
      name: "Low Pressure sensor",
      description: "Low Pressure sensor for RO Systems",
      purchase_price: 75,
      selling_price: 150,
      current_stock: 20,
      supplier_id: supplier.id,
      category: "low_pressure",
      country_of_origin: "taiwan",
      warranty_months: 6,
    });
    const tankSparePart = await SparePart.create({
      name: "Tank Pack",
      description: "high quality tank for water systems",
      purchase_price: 1600,
      selling_price: 2200,
      current_stock: 5,
      supplier_id: supplier.id,
      category: "tank",
      country_of_origin: "taiwan",
      warranty_months: 12,
    });
    const faucetSparePart = await SparePart.create({
      name: "Hand mixer faucet",
      description: "high quality faucet for water systems",
      purchase_price: 90,
      selling_price: 200,
      current_stock: 15,
      supplier_id: supplier.id,
      category: "faucet",
      country_of_origin: "china",
      warranty_months: 6,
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

    // // Create a Technical Visit
    // const technicalVisit = await TechnicalVisit.create({
    //   client_id: client2.id,
    //   technician_id: technician.id,
    //   filter_id: nonRoFilter.id,
    //   labor_cost: 100,
    //   other_cost: 200,
    //   total_cost_for_changed_items: 2300,
    //   total_cost: 2600,
    //   discount_amount: 50,
    //   remaining_after_discount: 2550,
    //   paid_amount: 1000,
    //   remaining_amount: 1550,
    //   tds: 90,
    //   ph: 7.2,
    //   visit_date: new Date(),
    //   visit_type: "maintenance",
    //   status: "completed",
    //   notes: "Routine maintenance and filter check.",
    //   responsible_employee_id: employeeUser.id,

    //   created_by: employeeUser.id,
    // });
    // console.log("Technical Visit 1 created.");

    // // Create an Installment for a remaining amount for technical visit
    // const installmentforTechnicalVisit = await Installment.create({
    //   client_id: client2.id,
    //   filter_id: technicalVisit.filter_id,
    //   technical_visit_id: technicalVisit.id,
    //   installment_type: "maintenance_remaining",
    //   selling_price: technicalVisit.remaining_amount,
    //   total_amount: technicalVisit.remaining_amount,
    //   down_payment: 0,
    //   financed_amount: technicalVisit.remaining_amount,
    //   interest_rate: 0,
    //   total_interest: 0,
    //   monthly_payment: technicalVisit.remaining_amount,
    //   installment_months: 1,
    //   remaining_amount: technicalVisit.remaining_amount,
    //   paid_amount: 0,
    //   start_date: new Date(),
    //   end_date: new Date(
    //     new Date().setMonth(new Date().getMonth() + 1)
    //   ),
    //   notes: `Auto-generated installment for technical visit ID: ${technicalVisit.id} ` ,
    //   created_by: employeeUser.id,
    //   status: "active",
    // });

    // console.log("Installment for Technical Visit created.");




    // // Create a Technical Visit
    // const technicalVisit2 = await TechnicalVisit.create({
    //   client_id: client2.id,
    //   technician_id: technician.id,
    //   filter_id: roFilter.id,
    //   visit_date: new Date(),
    //   labor_cost: 150,
    //   other_cost: 30,
    //   total_cost_for_changed_items: 230,
    //   total_cost: 410,
    //   discount_amount: 10,
    //   remaining_after_discount: 400,
    //   paid_amount: 150,
    //   remaining_amount: 250,
    //   tds: 150,
    //   ph: 7.5,
    //   visit_type: "maintenance",
    //   status: "scheduled",
    //   notes: "Routine maintenance and filter check.",
    //   responsible_employee_id: employeeUser.id,
    //   created_by: employeeUser.id,
    // });
    // console.log("Technical Visit 2 created.");

    // // Create an Installment for the remaining amount for technical visit
    // const installmentforTechnicalVisit2 = await Installment.create({
    //   client_id: client2.id,
    //   filter_id: technicalVisit2.filter_id,
    //   technical_visit_id: technicalVisit2.id,
    //   installment_type: "maintenance_remaining",
    //   selling_price: technicalVisit2.remaining_amount,
    //   total_amount: technicalVisit2.remaining_amount,
    //   down_payment: 0,
    //   financed_amount: technicalVisit2.remaining_amount,
    //   interest_rate: 0,
    //   monthly_payment: technicalVisit2.remaining_amount,
    //   installment_months: 1,
    //   remaining_amount: technicalVisit2.remaining_amount,
    //   paid_amount: 0,
    //   start_date: new Date(),
    //   end_date: new Date(
    //     new Date().setMonth(new Date().getMonth() + 1)
    //   ),
    //   notes: `Auto-generated installment for technical visit ID: ${technicalVisit2.id} `,
    //   created_by: employeeUser.id,
    //   status: "active",
    // });

    // // console.log("Installment for Technical Visit 2 created.");

    // // Create Visit Details for the Technical Visit
    // await VisitDetail.bulkCreate([
    //   {
    //     visit_id: technicalVisit.id,
    //     item_type: "candle",
    //     filter_id: roFilter.id,
    //     client_id: client.id,
    //     item_id: candleType1.id,
    //     candle_type_id: candleType1.id,
    //     quantity: 1,
    //     unit_price: 20,
    //     total_price: 20,
    //     item_name: candleType1.name,
    //     last_changed_date: new Date(
    //       new Date().setMonth(new Date().getMonth() - 6)
    //     ),
    //     next_replace_date: new Date(
    //       new Date().setMonth(new Date().getMonth() + 1)
    //     ),
    //     created_at: new Date(),
    //   },
    //   {
    //     visit_id: technicalVisit.id,
    //     filter_id: roFilter.id,
    //     client_id: client.id,
    //     item_type: "candle",
    //     item_id: candleType1.id,
    //     candle_type_id: candleType2.id,
    //     quantity: 2,
    //     unit_price: 180,
    //     total_price: 360,
    //     item_name: candleType2.name,
    //     last_changed_date: new Date(
    //       new Date().setMonth(new Date().getMonth() - 13)
    //     ),
    //     next_replace_date: new Date(
    //       new Date().setMonth(new Date().getMonth() - 4)
    //     ),
    //     created_at: new Date(),
    //   },
    //   {
    //     visit_id: technicalVisit.id,
    //     item_type: "spare_part",
    //     filter_id: roFilter.id,
    //     client_id: client2.id,
    //     item_id: fourWaySparePart.id,
    //     spare_part_id: fourWaySparePart.id,
    //     quantity: 1,
    //     unit_price: 250,
    //     total_price: 250,
    //     item_name: fourWaySparePart.name,
    //     last_changed_date: new Date(
    //       new Date().setMonth(new Date().getMonth() - 12)
    //     ),
    //     next_replace_date: new Date(
    //       new Date().setMonth(new Date().getMonth() - 2)
    //     ),
    //     created_at: new Date(),
    //   },
    //   {
    //     visit_id: technicalVisit2.id,
    //     item_type: "candle",
    //     filter_id: roFilter.id,
    //     client_id: client2.id,
    //     item_id: candleType2.id,
    //     candle_type_id: candleType2.id,
    //     quantity: 1,
    //     unit_price: 220,
    //     total_price: 220,
    //     item_name: candleType2.name,
    //     last_changed_date: new Date(
    //       new Date().setMonth(new Date().getMonth() - 9)
    //     ),
    //     next_replace_date: new Date(
    //       new Date().setMonth(new Date().getMonth() - 1)
    //     ),
    //     created_at: new Date(),
    //   },
    //   {
    //     visit_id: technicalVisit2.id,
    //     item_type: "spare_part",
    //     filter_id: roFilter.id,
    //     client_id: client2.id,
    //     item_id: highPressureSparePart.id,
    //     spare_part_id: highPressureSparePart.id,
    //     quantity: 1,
    //     unit_price: 250,
    //     total_price: 250,
    //     item_name: fourWaySparePart.name,
    //     last_changed_date: new Date(
    //       new Date().setMonth(new Date().getMonth() - 4)
    //     ),
    //     next_replace_date: new Date(
    //       new Date().setMonth(new Date().getMonth()) + 3
    //     ),
    //     created_at: new Date(),
    //   },
    // ]);
    // const visit_details1 = await VisitDetail.create({
    //   visit_id: technicalVisit2.id,
    //   filter_id: roFilter.id,
    //   client_id: client.id,
    //   item_type: "candle",
    //   item_id: candleType2.id,
    //   candle_type_id: candleType2.id,
    //   quantity: 1,
    //   unit_price: 50,
    //   total_price: 50,
    //   item_name: candleType2.name,
    //   last_changed_date: new Date(
    //     new Date().setMonth(new Date().getMonth() - 5)
    //   ),
    //   next_replace_date: new Date(
    //     new Date().setMonth(new Date().getMonth() - 2)
    //   ),
    //   created_at: new Date(),
    // });
    // console.log("Visit Details created.");

    // // Create Technician Commission
    // await TechnicianCommission.create({
    //   technician_id: technician.id,
    //   visit_details_id: visit_details1.id,
    //   commission_type: "visit_bonus",
    //   commission_amount: 15,
    //   commission_date: new Date(
    //     new Date().setMonth(new Date().getMonth() - 5)
    //   ),
    //   description: `Bonus for completing maintenance visit for client: ${client.name} to technician: ${technician.name} for filter: ${roFilter.name} `,
    //   created_by: employeeUser.id,
    // });
    // console.log("Technician Commission created.");


    // Create an Installment
    // const installment = await Installment.create({
    //   client_id: client.id,
    //   product_id: product1.id,
    //   installment_type: "product",
    //   total_amount: 2500,
    //   down_payment: 500,
    //   financed_amount: 2000,
    //   monthly_payment: 400,
    //   installment_months: 5,
    //   remaining_amount: 2000,
    //   is_insured: true,
    //   notes: "Notes for new installments",
    //   start_date: new Date(),
    //   end_date: new Date(new Date().setMonth(new Date().getMonth() + 4)),
    //   status: "active",
    //   created_by: employeeUser.id,
    // });
    // const installment2 = await Installment.create({
    //   client_id: client2.id,
    //   filter_id: roFilter.id,
    //   installment_type: "filter",
    //   selling_price: roFilter.selling_price,
    //   total_amount: 6500,
    //   down_payment: 1000,
    //   financed_amount: 5500,
    //   interest_rate: 30,
    //   total_interest: 1650,
    //   installment_months: 10,
    //   monthly_payment: 550,
    //   remaining_amount: 5500,
    //   start_date: new Date(),
    //   end_date: new Date(new Date().setMonth(new Date().getMonth() + 10)),
    //   status: "active",
    //   created_by: employeeUser.id,
    // });
    // console.log("Installment 2 for filter created.");

    // Create an Installment Payment
    // await InstallmentPayment.create({
    //   installment_id: installment.id,
    //   client_id: installment.client_id,
    //   payment_amount: 500,
    //   payment_date: new Date(),
    //   payment_method: "cash",
    //   reference_number: "PAY-001",
    //   collector_id: technician2.id,
    //   employee_id: employeeUser.id,
    //   created_by: employeeUser.id,
    // });
    // console.log("Installment Payment created.");


    // Create an Installment Payment for installment 2
    // await InstallmentPayment.create({
    //   installment_id: installment2.id,
    //   client_id: installment2.client_id,
    //   payment_amount: 550,
    //   payment_date: new Date(
    //     new Date("2022-04-15").setMonth(new Date("2022-04-15").getMonth() - 2)
    //   ),
    //   payment_method: "bank_transfer",
    //   reference_number: "instapay",
    //   notes: "instapay transfer",
    //   collector_id: technician2.id,
    //   employee_id: employeeUser.id,
    //   created_by: employeeUser.id,
    // });
    // console.log("Installment Payment 2 for installment 2 created.");

    // Create an Invoice
    // invoice number must be year + month + 3 digits number with leading zeros
    // for example 202404001
    // check the last invoice number in the database and increment it by 1
    // const lastInvoice = await Invoice.findOne({
    //   order: [["created_at", "DESC"]],
    // });
    // let newInvoiceNumber = "INV-" + new Date().getFullYear().toString();
    // newInvoiceNumber += (new Date().getMonth() + 1).toString().padStart(2, "0");
    // if (lastInvoice) {
    //   const lastNumber = parseInt(lastInvoice.invoice_number.slice(-3));
    //   const nextNumber = (lastNumber + 1).toString().padStart(3, "0");
    //   newInvoiceNumber += nextNumber;
    // } else {
    //   newInvoiceNumber += "001";
    // }
    // try to create invoice from invoice service
    // try {
    // let invoiceNumber = await invoiceService.generateInvoiceNumber();
    //     const invoice = await invoiceService.createInvoiceWithItems({
    //         client_id: client.id,
    //         invoice_number: invoiceNumber,
    //         invoice_date: new Date(),
    //         subtotal: 270,
    //         total_amount: 270,
    //         paid_amount: 270,
    //         remaining_amount: 0,
    //         status: "paid",
    //         notes: "Invoice for maintenance visit and parts",
    //         created_by: employeeUser.id,
    //         technical_visit_id: technicalVisit.id,
    //     }, [
    //         {
    //             item_type: "candle",
    //             item_id: candleType1.id,
    //             quantity: 2,
    //             unit_price: 20,
    //             total_price: 40,
    //             item_name: candleType1.name,
    //             description: 'PP Sediment Filter - 2 units',
    //         },
    //         {
    //             item_type: "spare_part",
    //             item_id: highPressureSparePart.id,
    //             quantity: 1,
    //             unit_price: 250,
    //             total_price: 250,
    //             item_name: highPressureSparePart.name,
    //             description: 'High Pressure sensor - 1 unit',
    //         },
    //         {
    //             item_type: "service",
    //             quantity: 1,
    //             unit_price: 100,
    //             total_price: 100,
    //             item_name: 'Maintenance Service',
    //             description: 'Maintenance Service for Filter-X 7 Stage',
    //         }
    //     ]);
    //     console.log("Invoice created.");
    // } catch (error) {
    //     console.error("Error creating invoice:", error);
    // }

    
    // console.log("Invoice created.");

    // Create Invoice Items
    // await InvoiceItem.bulkCreate([
    //   {
    //     invoice_id: invoice.id,
    //     item_type: "candle",
    //     item_id: candleType1.id,
    //     quantity: 2,
    //     unit_price: 20,
    //     total_price: 40,
    //     item_name: candleType1.name,
    //   },
    //   {
    //     invoice_id: invoice.id,
    //     item_type: "spare_part",
    //     item_id: highPressureSparePart.id,
    //     quantity: 1,
    //     unit_price: 250,
    //     total_price: 250,
    //     item_name: highPressureSparePart.name,
    //   },
    // ]);
    // console.log("Invoice Items created.");


    // // Create Daily Assignment
    // await DailyAssignment.create({
    //   technician_id: technician.id,
    //   assignment_date: new Date("2022-04-15"),
    //   assignment_time: "10:00",
    //   assignment_type: "technical_visit",
    //   client_id: client.id,
    //   filter_id: nonRoFilter.id,
    //   visit_id: technicalVisit.id,
    //   visit_detail_id: 1, // assuming visit detail ID 1 exists
    //   description: "Maintenance visit for client A",
    //   start_time: "09:00",
    //   end_time: "11:00",
    //   priority: "high",
    //   notes: "Scheduled maintenance for client A",
    //   status: "pending",
    //   collected_amount: 300,
    //   commission_amount: 20,
    //   created_by: employeeUser.id,
    // });
    // console.log("Daily Assignment created.");

    // // Create another Daily Assignment for technician 2
    // await DailyAssignment.create({
    //   technician_id: technician2.id,
    //   assignment_date: new Date("2022-04-15"),
    //   assignment_time: "12:00",
    //   assignment_type: "installment_collection",
    //   client_id: client.id,
    //   filter_id: nonRoFilter.id,
    //   installment_id: installment.id,
    //   description: "Installment collection for client A",
    //   start_time: "12:00",
    //   end_time: "13:00",
    //   priority: "medium",
    //   notes: "Collect installment payment from client A",
    //   status: "pending",
    //   collected_amount: 500,
    //   commission_amount: 7.5, // 1.5% of 500
    //   created_by: employeeUser.id,
    // });
    // DailyAssignment.create({
    //   technician_id: technician2.id,
    //   assignment_date: new Date(),
    //   assignment_time: "14:00",
    //   assignment_type: "installment_collection",
    //   client_id: client2.id,
    //   filter_id: roFilter.id,
    //   installment_id: installment2.id,
    //   description: "Installment collection for client B",
    //   start_time: "14:00",
    //   end_time: "15:00",
    //   priority: "medium",
    //   notes: "Collect installment payment from client B",
    //   status: "pending",
    //   collected_amount: 550,
    //   commission_amount: 8.25, // 1.5% of 550
    //   created_by: employeeUser.id,
    // });
    // DailyAssignment.bulkCreate([
    //   {
    //     technician_id: technician2.id,
    //     assignment_date: new Date(),
    //     assignment_time: "16:00",
    //     assignment_type: "technical_visit",
    //     client_id: client2.id,
    //     filter_id: roFilter.id,
    //     visit_id: technicalVisit2.id,
    //     visit_detail_id: 2, // assuming visit detail ID 2 exists
    //     description: "Maintenance visit for client B",
    //     start_time: "16:00",
    //     end_time: "18:00",
    //     priority: "high",
    //     notes: "Scheduled maintenance for client B",
    //     status: "pending",
    //     collected_amount: 150,
    //     commission_amount: 15,
    //     created_by: employeeUser.id,
    //   },
    //   {
    //     technician_id: technician2.id,
    //     assignment_date: new Date(),
    //     assignment_time: "19:00",
    //     assignment_type: "technical_visit",
    //     client_id: client.id,
    //     filter_id: nonRoFilter.id,
    //     visit_id: technicalVisit.id,
    //     visit_detail_id: 1, // assuming visit detail ID 1 exists
    //     description: "Follow-up visit for client A",
    //     start_time: "19:00",
    //     end_time: "20:00",
    //     priority: "low",
    //     notes: "Follow-up maintenance for client A",
    //     status: "pending",
    //     collected_amount: 0,
    //     commission_amount: 0,
    //     created_by: employeeUser.id,
    //   },
    // ]);
    // console.log("Daily Assignment for technician 2 created.");



    // Create Visit Rating
    // await VisitRating.create({
    //   visit_id: technicalVisit.id,
    //   client_id: client.id,
    //   technician_id: technician.id,
    //   overall_rating: 5,
    //   punctuality_rating: 5,
    //   professionalism_rating: 5,
    //   work_quality_rating: 5,
    //   communication_rating: 5,
    //   client_comments: "Excellent service!",
    //   would_recommend: true,
    //   is_anonymous: false,
    // });
    // console.log("Visit Rating created.");

    // Create client Request
    await ClientRequest.create({
      client_id: client.id,
      request_type: "maintenance",
      subject: "Filter not working",
      description: "My filter stopped working suddenly.",
      preferred_date: new Date(new Date("2022-04-15").setDate(new Date("2022-04-15").getDate() + 2)),
      preferred_time_from: "10:00",
      preferred_time_to: "12:00",
      is_emergency: true,
      status: "pending",
      client_phone: client.phone,
    });
    console.log("client Request created.");

    // Create Technician Daily Summary
    // await TechnicianDailySummary.create({
    //   technician_id: technician.id,
    //   summary_date: new Date("2022-04-15"),
    //   total_assignments: 1,
    //   completed_assignments: 1,
    //   postponed_assignments: 0,
    //   cancelled_assignments: 0,
    //   total_collected: 300,
    //   total_commission: 20,
    //   installment_collections: 0,
    //   technical_visits: 1,
    //   average_rating: 5,
    // });
    // console.log("Technician Daily Summary created.");

    console.log("All seed data inserted successfully!");
  } catch (error) {
    console.error("Error seeding database:", error);
  } finally {
    await sequelize.close();
  }
};

seedDatabase();
