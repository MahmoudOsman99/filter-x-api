"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("installments", "spare_part_id", {
      type: Sequelize.INTEGER,
      allowNull: true,
      references: { model: "spare_parts", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    });

    await queryInterface.changeColumn("installments", "installment_type", {
      type: Sequelize.ENUM(
        "filter",
        "product",
        "spare_part",
        "maintenance_remaining"
      ),
      allowNull: false,
      defaultValue: "filter",
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn("installments", "spare_part_id");
    await queryInterface.changeColumn("installments", "installment_type", {
      type: Sequelize.ENUM(
        "filter",
        "product",
        "maintenance_remaining"
      ),
      allowNull: false,
      defaultValue: "filter",
    });
  },
};
