"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    const columns = await queryInterface.describeTable(
      "technician_commissions"
    );
    if (!columns.visit_id) {
      await queryInterface.addColumn("technician_commissions", "visit_id", {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: "technical_visits", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      });
      await queryInterface.addIndex(
        "technician_commissions",
        ["visit_id"],
        { name: "tech_commissions_visit_id_idx" }
      );
    }
  },

  async down(queryInterface) {
    const columns = await queryInterface.describeTable(
      "technician_commissions"
    );
    if (columns.visit_id) {
      await queryInterface.removeIndex(
        "technician_commissions",
        "tech_commissions_visit_id_idx"
      ).catch(() => {});
      await queryInterface.removeColumn("technician_commissions", "visit_id");
    }
  },
};
