require("dotenv").config();
const { sequelize, User, Governorate, Technician, Customer } = require("./models");

const testDatabase = async () => {
  try {
    console.log("Testing database connection...");
    
    // Test connection
    await sequelize.authenticate();
    console.log("✅ Database connection established successfully.");
    
    // Test basic query
    console.log("\nTesting basic queries...");
    
    // Test Users table
    try {
      const userCount = await User.count();
      console.log(`✅ Users table accessible. Count: ${userCount}`);
      
      if (userCount > 0) {
        const users = await User.findAll({ limit: 2 });
        console.log("Sample users:", users.map(u => ({ id: u.id, username: u.username, email: u.email })));
      }
    } catch (error) {
      console.log("❌ Error accessing Users table:", error.message);
    }
    
    // Test Governorates table
    try {
      const govCount = await Governorate.count();
      console.log(`✅ Governorates table accessible. Count: ${govCount}`);
      
      if (govCount > 0) {
        const govs = await Governorate.findAll({ limit: 2 });
        console.log("Sample governorates:", govs.map(g => ({ id: g.id, name: g.name })));
      }
    } catch (error) {
      console.log("❌ Error accessing Governorates table:", error.message);
    }
    
    // Test Technicians table
    try {
      const techCount = await Technician.count();
      console.log(`✅ Technicians table accessible. Count: ${techCount}`);
      
      if (techCount > 0) {
        const techs = await Technician.findAll({ limit: 2 });
        console.log("Sample technicians:", techs.map(t => ({ id: t.id, name: t.name })));
      }
    } catch (error) {
      console.log("❌ Error accessing Technicians table:", error.message);
    }
    
    // Test Customers table
    try {
      const custCount = await Customer.count();
      console.log(`✅ Customers table accessible. Count: ${custCount}`);
      
      if (custCount > 0) {
        const customers = await Customer.findAll({ limit: 2 });
        console.log("Sample customers:", customers.map(c => ({ id: c.id, name: c.name })));
      }
    } catch (error) {
      console.log("❌ Error accessing Customers table:", error.message);
    }
    
    // Test raw query
    try {
      const [results] = await sequelize.query("SHOW TABLES");
      console.log("\n✅ Raw query successful. Tables in database:");
      results.forEach(table => {
        console.log(`  - ${Object.values(table)[0]}`);
      });
    } catch (error) {
      console.log("❌ Error with raw query:", error.message);
    }
    
  } catch (error) {
    console.error("❌ Database test failed:", error);
  } finally {
    await sequelize.close();
    console.log("\n🔒 Database connection closed.");
  }
};

testDatabase();

