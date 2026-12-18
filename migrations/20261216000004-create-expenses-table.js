"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const tableExists = await queryInterface.tableExists("expenses");
    if (!tableExists) {
      await queryInterface.createTable("expenses", {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      name: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      category: {
        type: Sequelize.STRING(50),
        allowNull: false,
        defaultValue: "other",
      },
      amount: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: false,
      },
      expense_date: {
        type: Sequelize.DATEONLY,
        allowNull: false,
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      technician_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: "technicians", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      // technical_visit_id: {
      //   type: Sequelize.INTEGER,
      //   allowNull: true,
      //   references: { model: "technical_visits", key: "id" },
      //   onUpdate: "CASCADE",
      //   onDelete: "SET NULL",
      // },
      receipt_url: {
        type: Sequelize.STRING(500),
        allowNull: true,
      },
      status: {
        type: Sequelize.STRING(20),
        allowNull: false,
        defaultValue: "pending",
      },
      approved_by: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: "users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      approved_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      created_by: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: "users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
      },
      updated_by: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: "users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
      });
    }

    const indexes = [
      ["expense_date"],
      ["category"],
      ["status"],
      ["technician_id"],
      // ["technical_visit_id"],
      ["created_by"],
    ];
    const existingIndexes = await queryInterface.showIndex("expenses");
    for (const fields of indexes) {
      const alreadyExists = existingIndexes.some(
        (index) =>
          index.fields.length === fields.length &&
          index.fields.every((field, position) => field.attribute === fields[position])
      );
      if (!alreadyExists) await queryInterface.addIndex("expenses", fields);
    }
  },

  async down(queryInterface) {
    await queryInterface.dropTable("expenses");
  },
};
