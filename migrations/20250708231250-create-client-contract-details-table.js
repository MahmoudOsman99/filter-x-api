"use strict";
const sequelize = require("../config/database");

const { DataTypes } = require("sequelize");
/** @type {import('sequelize-cli').Migration} */

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable(
      "client_contract_details",
      {
        id: {
          type: DataTypes.INTEGER,
          primaryKey: true,
          autoIncrement: true,
        },
        client_id: {
          type: DataTypes.INTEGER,
          allowNull: false,
          defaultValue: 1,
          comment: "This for client id",
          references: {
            model: "clients", // Reference table name
            key: "id",
          },
        },
        product_id: {
          type: DataTypes.INTEGER,
          allowNull: false,
          defaultValue: 1,
          comment: "This for every product that client is contracted for",
          references: {
            model: "products", // Reference table name
            key: "id",
          },
        },
        filter_id: {
          type: DataTypes.INTEGER,
          allowNull: false,
          defaultValue: 1,
          comment:
            "This for every filter that client is registered for technical visit",
          references: {
            model: "filters", // Reference table name
            key: "id",
          },
        },
        is_internal: {
          type: DataTypes.BOOLEAN,
          defaultValue: false,
          comment: "هل العميل داخلي",
        },
        notes: {
          type: DataTypes.TEXT,
          comment: "ملاحظات",
        },
        registration_date: {
          type: DataTypes.DATEONLY,
          defaultValue: DataTypes.NOW,
          comment: "تاريخ التسجيل",
        },
        last_visit_date: {
          type: DataTypes.DATEONLY,
          comment: "تاريخ آخر زيارة",
        },
        next_maintenance_date: {
          type: DataTypes.DATEONLY,
          comment: "تاريخ الصيانة القادمة",
        },
        total_purchases: {
          type: DataTypes.DECIMAL(10, 2), // Increased precision to 10,2
          defaultValue: 0,
          comment: "إجمالي المشتريات",
        },
        client_type: {
          type: DataTypes.ENUM("individual", "company"),
          defaultValue: "individual",
          comment: "نوع العميل",
        },
        created_at: {
          type: DataTypes.DATE,
          defaultValue: DataTypes.NOW,
        },
        updated_at: {
          type: DataTypes.DATE,
          defaultValue: DataTypes.NOW,
        },
      },
      {
        tableName: "client_contract_details",
        timestamps: false, // Disable Sequelize's automatic timestamps
        underscored: true, // Use snake_case for automatically added fields
        indexes: [
          {
            fields: ["client_id"],
          },
          {
            fields: ["filter_id"],
          },
          {
            fields: ["product_id"],
          },
        ],
      }
    );
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.dropTable('client_contract_details');
  }
};

// const ClientContractDetails = sequelize.define(
//   "ClientContractDetails",
//   {
//     id: {
//       type: DataTypes.INTEGER,
//       primaryKey: true,
//       autoIncrement: true,
//     },
//     client_id: {
//       type: DataTypes.INTEGER,
//       allowNull: false,
//       defaultValue: 1,
//       comment: "This for client id",
//       references: {
//         model: "clients", // Reference table name
//         key: "id",
//       },
//     },
//     product_id: {
//       type: DataTypes.INTEGER,
//       allowNull: false,
//       defaultValue: 1,
//       comment: "This for every product that client is contracted for",
//       references: {
//         model: "products", // Reference table name
//         key: "id",
//       },
//     },
//     filter_id: {
//       type: DataTypes.INTEGER,
//       allowNull: false,
//       defaultValue: 1,
//       comment: "This for every filter that client is registered for technical visit",
//       references: {
//         model: "filters", // Reference table name
//         key: "id",
//       },
//     },
//     is_internal: {
//       type: DataTypes.BOOLEAN,
//       defaultValue: false,
//       comment: "هل العميل داخلي",
//     },
//     notes: {
//       type: DataTypes.TEXT,
//       comment: "ملاحظات",
//     },
//     registration_date: {
//       type: DataTypes.DATEONLY,
//       defaultValue: DataTypes.NOW,
//       comment: "تاريخ التسجيل",
//     },
//     last_visit_date: {
//       type: DataTypes.DATEONLY,
//       comment: "تاريخ آخر زيارة",
//     },
//     next_maintenance_date: {
//       type: DataTypes.DATEONLY,
//       comment: "تاريخ الصيانة القادمة",
//     },
//     total_purchases: {
//       type: DataTypes.DECIMAL(10, 2), // Increased precision to 10,2
//       defaultValue: 0,
//       comment: "إجمالي المشتريات",
//     },
//     client_type: {
//       type: DataTypes.ENUM("individual", "company"),
//       defaultValue: "individual",
//       comment: "نوع العميل",
//     },
//     created_at: {
//       type: DataTypes.DATE,
//       defaultValue: DataTypes.NOW,
//     },
//     updated_at: {
//       type: DataTypes.DATE,
//       defaultValue: DataTypes.NOW,
//     },
//   },
//   {
//     tableName: "client_contract_details",
//     timestamps: false, // Disable Sequelize's automatic timestamps
//     underscored: true, // Use snake_case for automatically added fields
//     indexes: [
//       {
//         fields: ["client_id"]
//       },
//       {
//         fields: ["filter_id"]
//       },
//       {
//         fields: ["product_id"]
//       },
//     ],
//   }
// );

// // Associations should be defined in a separate file or after all models are imported
// // These lines should be placed after all models are defined
// // ClientContractDetails.belongsTo(models.Client, { foreignKey: "client_id" });
// // ClientContractDetails.belongsTo(models.Product, { foreignKey: "product_id" });
// // ClientContractDetails.belongsTo(models.Filter, { foreignKey: "filter_id" });

// module.exports = ClientContractDetails;
